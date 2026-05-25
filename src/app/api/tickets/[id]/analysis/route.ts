import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { geminiFlashModel } from '@/lib/ai/gemini-client';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: ticketId } = params;

    // Load ticket and messages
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

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      const fallback = runFallbackAnalysis(ticket.title, ticket.description, ticket.messages);
      return NextResponse.json(fallback);
    }

    try {
      const model = geminiFlashModel;

      const messagesText = ticket.messages
        .map((m) => `${m.sender.toUpperCase()}: ${m.content}`)
        .join('\n');

      const prompt = `Analyze this customer support ticket and the message log to determine the overall customer sentiment (positive, neutral, or negative) and recommend a priority level (low, medium, or high) with a concise, 1-sentence reason.

Ticket Title: "${ticket.title}"
Ticket Description: "${ticket.description}"
Messages:
${messagesText}

You must return your response in raw JSON format matching this structure, with no markdown code blocks:
{
  "sentiment": "positive" | "neutral" | "negative",
  "suggestedPriority": "low" | "medium" | "high",
  "reason": "1-sentence explanation for the sentiment and priority suggestion"
}`;

      const result = await model.generateContent(prompt);
      let text = result.response.text().trim();
      
      // Clean up markdown markers if any are returned
      if (text.startsWith('```')) {
        text = text.replace(/^```json\s*/, '').replace(/```$/, '').trim();
      }

      const analysis = JSON.parse(text);
      return NextResponse.json(analysis);
    } catch (apiError) {
      console.error('Gemini analysis error, falling back:', apiError);
      const fallback = runFallbackAnalysis(ticket.title, ticket.description, ticket.messages);
      return NextResponse.json(fallback);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}

interface FallbackAnalysis {
  sentiment: 'positive' | 'neutral' | 'negative';
  suggestedPriority: 'low' | 'medium' | 'high';
  reason: string;
}

function runFallbackAnalysis(
  title: string,
  description: string,
  messages: Array<{ content: string; sender: string }>
): FallbackAnalysis {
  const allText = `${title} ${description} ${messages.map((m) => m.content).join(' ')}`.toLowerCase();

  // Sentiment Analysis
  let sentiment: 'positive' | 'neutral' | 'negative' = 'neutral';
  const negativeWords = ['error', 'broken', 'fail', 'terrible', 'bad', 'angry', 'cannot', 'refund', 'overcharged', 'issue', 'crash', 'timeout'];
  const positiveWords = ['thank', 'great', 'awesome', 'resolved', 'perfect', 'good', 'happy', 'solved', 'helpful'];

  let negCount = 0;
  let posCount = 0;
  negativeWords.forEach(w => { if (allText.includes(w)) negCount++; });
  positiveWords.forEach(w => { if (allText.includes(w)) posCount++; });

  if (negCount > posCount) {
    sentiment = 'negative';
  } else if (posCount > negCount) {
    sentiment = 'positive';
  }

  // Suggested Priority
  let suggestedPriority: 'low' | 'medium' | 'high' = 'medium';
  if (allText.includes('urgent') || allText.includes('blocker') || allText.includes('production') || allText.includes('down') || allText.includes('security') || allText.includes('overcharge')) {
    suggestedPriority = 'high';
  } else if (allText.includes('question') || allText.includes('how to') || allText.includes('feedback') || allText.includes('suggestion')) {
    suggestedPriority = 'low';
  }

  return {
    sentiment,
    suggestedPriority,
    reason: `Analyzed via localized rules based on keywords (Demo Mode). Found ${negCount} critical indicators.`,
  };
}
