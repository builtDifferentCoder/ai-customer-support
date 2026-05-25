import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { geminiFlashModel } from '@/lib/ai/gemini-client';
import { buildTicketContext, TicketContext } from '@/lib/ai/context-builder';
import { aiConfig } from '@/lib/ai/config';

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { ticketId } = await request.json();
    if (!ticketId) {
      return NextResponse.json({ error: 'Ticket ID is required' }, { status: 400 });
    }

    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' }
        },
        assignedTo: true
      }
    });

    if (!ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    }

    if (!aiConfig.apiKey) {
      return NextResponse.json({ summary: generateFallbackSummary(ticket) });
    }

    try {
      const ticketContext = buildTicketContext(ticket);
      const prompt = `You are a senior support lead. Generate a concise, bulleted summary of this customer support ticket.
Focus on:
1. The customer's primary issue.
2. Key steps or details from the message thread (if any).
3. The next action required to resolve it.

Keep it brief, clear, and action-oriented. Do not write a long essay. Limit to 3-4 bullets.

Ticket Context:
"""
${ticketContext}
"""`;

      const result = await geminiFlashModel.generateContent(prompt);
      const summary = result.response.text().trim();
      return NextResponse.json({ summary });
    } catch (apiError) {
      console.error('Gemini summarize error, using fallback:', apiError);
      return NextResponse.json({ summary: generateFallbackSummary(ticket) });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

function generateFallbackSummary(ticket: TicketContext): string {
  const messageCount = ticket.messages?.length || 0;
  const statusLabel = ticket.status === 'open' 
    ? 'Open (Awaiting attention)' 
    : ticket.status === 'in-progress' 
      ? 'In Progress (Active investigation)' 
      : 'Resolved';
  
  return `• **Core Issue**: Customer reports a ${ticket.category.toLowerCase()} inquiry regarding "${ticket.title}".
• **Current Status**: Marked as **${statusLabel}** with **${ticket.priority}** priority.
• **Interaction History**: Total of ${messageCount} message(s) exchanged in this ticket thread.
• **Next Action**: Assignee (${ticket.assignedTo?.name || 'Unassigned'}) needs to review details and draft the appropriate response.`;
}
