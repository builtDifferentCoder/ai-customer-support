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

    // Fetch active unresolved tickets
    const tickets = await prisma.ticket.findMany({
      where: {
        status: {
          in: ['open', 'in-progress'],
        },
      },
      include: {
        messages: {
          orderBy: {
            createdAt: 'asc',
          },
        },
      },
    });

    const urgentTickets = [];

    for (const ticket of tickets) {
      const messagesText = ticket.messages
        .map((m) => `${m.sender.toUpperCase()}: ${m.content}`)
        .join('\n');

      const analysis = await analyzeTicketSentiment(ticket.title, ticket.description, messagesText);

      // Urgency Scoring
      let priorityScore = 30;
      if (ticket.priority.toLowerCase() === 'high') priorityScore = 60;
      else if (ticket.priority.toLowerCase() === 'low') priorityScore = 10;

      let sentimentScore = 15;
      if (analysis.sentiment === 'negative') sentimentScore = 40;
      else if (analysis.sentiment === 'positive') sentimentScore = 0;

      const ageHours = (Date.now() - new Date(ticket.createdAt).getTime()) / (1000 * 60 * 60);
      const ageScore = Math.min(Math.round(ageHours * 2), 30);
      const statusScore = ticket.status === 'open' ? 20 : 10;

      const urgencyScore = priorityScore + sentimentScore + ageScore + statusScore;

      // Filter: Unresolved + Negative sentiment AND (High priority OR Urgency >= 80)
      if (analysis.sentiment === 'negative' && (ticket.priority.toLowerCase() === 'high' || urgencyScore >= 80)) {
        urgentTickets.push({
          ...ticket,
          sentiment: analysis.sentiment,
          urgencyScore,
          sentimentReason: analysis.reason,
        });
      }
    }

    return NextResponse.json(urgentTickets);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
