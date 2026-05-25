import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { geminiFlashModel } from '@/lib/ai/gemini-client';
import { prompts } from '@/lib/ai/prompts';
import { aiConfig } from '@/lib/ai/config';
import { buildTicketContext } from '@/lib/ai/context-builder';

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { ticketId, templateBody } = await request.json();

    if (!ticketId) {
      return NextResponse.json({ error: 'Ticket ID is required' }, { status: 400 });
    }

    // Load ticket and messages from DB
    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        messages: {
          orderBy: {
            createdAt: 'asc',
          },
        },
      },
    });

    if (!ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    }

    const agentName = session.user?.name || 'Support Agent';

    if (!aiConfig.apiKey) {
      const suggestion = templateBody 
        ? fillTemplateMock(templateBody, ticket, agentName)
        : generateFallbackSuggestion(ticket.title, ticket.category);
      return NextResponse.json({ suggestion });
    }

    try {
      let prompt = '';
      
      if (templateBody) {
        const ticketContext = buildTicketContext(ticket);
        prompt = `You are Pinky, an expert AI customer support assistant for PinkSupport.
We have a pre-defined support reply template. Please personalize this template using the details from the current ticket and conversation history.

Ticket Context:
${ticketContext}

Pre-defined Template:
"""
${templateBody}
"""

Instructions:
- Fill in any bracketed placeholders like [Agent Name], [Customer Name], [Date], [Details] with actual values from the ticket.
- Adapt the text slightly if needed to make it highly relevant and natural for this specific customer issue, but keep the general structure of the template.
- Do not keep any unresolved placeholder brackets. Replace "[Agent Name]" with "${agentName}".
- Output ONLY the personalized response message. No markdown wrappers or explanation preamble.`;
      } else {
        const messagesText = ticket.messages
          .map((m) => `${m.sender.toUpperCase()}: ${m.content}`)
          .join('\n');

        prompt = prompts.suggestResponse(
          ticket.title,
          ticket.description,
          ticket.category,
          ticket.priority,
          messagesText
        );
      }

      const result = await geminiFlashModel.generateContent(prompt);
      const suggestion = result.response.text().trim();
      return NextResponse.json({ suggestion });
    } catch (apiError) {
      console.error('Gemini suggest-response error, falling back:', apiError);
      const suggestion = templateBody 
        ? fillTemplateMock(templateBody, ticket, agentName)
        : generateFallbackSuggestion(ticket.title, ticket.category);
      return NextResponse.json({ suggestion });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}

function generateFallbackSuggestion(title: string, category: string): string {
  const normalizedCategory = category.toLowerCase();
  
  if (normalizedCategory.includes('billing')) {
    return `Hello,\n\nThank you for reaching out. I have reviewed the billing issue regarding "${title}". I am initiating a refund process for the double charge, which should reflect in your account within 3-5 business days. Please let us know if you need further help.`;
  }
  if (normalizedCategory.includes('bug') || normalizedCategory.includes('report')) {
    return `Hello,\n\nThank you for reporting this error regarding "${title}". I have logged the details and forwarded them to our engineering team to investigate. We will update you here as soon as a fix is deployed. We appreciate your patience.`;
  }
  if (normalizedCategory.includes('feature') || normalizedCategory.includes('request')) {
    return `Hello,\n\nThank you for your feedback regarding "${title}". This feature suggestion has been added to our product roadmap. We constantly refine PinkSupport based on user input and will notify you if this gets scheduled for release.`;
  }
  
  return `Hello,\n\nThank you for reaching out to customer support. Regarding "${title}", I am currently investigating the technical details and working to resolve it. I will get back to you with additional updates shortly.`;
}

interface TicketTemplateData {
  title: string;
  customerEmail: string;
}

function fillTemplateMock(templateBody: string, ticket: TicketTemplateData, agentName: string): string {
  let filled = templateBody;
  filled = filled.replace(/\[Agent Name\]/g, agentName);
  const customerName = ticket.customerEmail ? ticket.customerEmail.split('@')[0] : 'Customer';
  filled = filled.replace(/\[Customer Name\]/g, customerName.charAt(0).toUpperCase() + customerName.slice(1));
  filled = filled.replace(/\[Details\]/g, `regarding "${ticket.title}"`);
  return filled;
}
