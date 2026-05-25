import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { analyzeTicketSentiment } from '@/lib/ai/sentiment-analysis';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Fetch all active, unresolved tickets
    const tickets = await prisma.ticket.findMany({
      where: {
        status: {
          in: ['open', 'in-progress'],
        },
      },
      include: {
        assignedTo: {
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
          },
        },
        messages: {
          orderBy: {
            createdAt: 'asc',
          },
        },
      },
    });

    const smartQueue = [];

    for (const ticket of tickets) {
      // Form message history string for sentiment prompt matching
      const messagesText = ticket.messages
        .map((m) => `${m.sender.toUpperCase()}: ${m.content}`)
        .join('\n');

      // Run AI sentiment analysis on ticket overview + discussion logs
      const analysis = await analyzeTicketSentiment(ticket.title, ticket.description, messagesText);

      // Urgency Scoring Calculation
      // 1. SLA Priority Points
      let priorityScore = 30; // Medium default
      if (ticket.priority.toLowerCase() === 'high') priorityScore = 60;
      else if (ticket.priority.toLowerCase() === 'low') priorityScore = 10;

      // 2. Customer Tone Points
      let sentimentScore = 15; // Neutral default
      if (analysis.sentiment === 'negative') sentimentScore = 40;
      else if (analysis.sentiment === 'positive') sentimentScore = 0;

      // 3. Ticket Age Points (Accumulates +2 pts per hour, capped at 30 pts)
      const ageHours = (Date.now() - new Date(ticket.createdAt).getTime()) / (1000 * 60 * 60);
      const ageScore = Math.min(Math.round(ageHours * 2), 30);

      // 4. Status Multiplier Points
      const statusScore = ticket.status === 'open' ? 20 : 10;

      // Total Urgency Score out of 150 points max
      const urgencyScore = priorityScore + sentimentScore + ageScore + statusScore;

      smartQueue.push({
        ...ticket,
        sentiment: analysis.sentiment,
        suggestedPriority: analysis.suggestedPriority,
        sentimentReason: analysis.reason,
        urgencyScore,
      });
    }

    // Sort tickets descending by urgency score
    smartQueue.sort((a, b) => b.urgencyScore - a.urgencyScore);

    return NextResponse.json(smartQueue);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
