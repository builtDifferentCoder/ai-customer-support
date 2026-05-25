import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { geminiFlashModel } from '@/lib/ai/gemini-client';
import { prompts } from '@/lib/ai/prompts';
import { aiConfig } from '@/lib/ai/config';

interface MessageInput {
  sender?: string;
  content?: string;
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { title, description, messages = [] } = await request.json();

    if (!title || !description) {
      return NextResponse.json({ error: 'Title and description are required' }, { status: 400 });
    }

    if (!aiConfig.apiKey) {
      const fallback = runFallbackAnalysis(title, description, messages);
      return NextResponse.json(fallback);
    }

    try {
      const messagesText = messages
        .map((m: MessageInput | string) => {
          if (typeof m === 'string') return `USER: ${m}`;
          return `${m.sender?.toUpperCase() || 'USER'}: ${m.content || ''}`;
        })
        .join('\n');

      const prompt = prompts.sentimentAndPriority(title, description, messagesText);
      const result = await geminiFlashModel.generateContent(prompt);
      let text = result.response.text().trim();

      if (text.startsWith('```')) {
        text = text.replace(/^```json\s*/, '').replace(/```$/, '').trim();
      }

      const analysis = JSON.parse(text);
      return NextResponse.json(analysis);
    } catch (apiError) {
      console.error('Gemini sentiment error, falling back:', apiError);
      const fallback = runFallbackAnalysis(title, description, messages);
      return NextResponse.json(fallback);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

function runFallbackAnalysis(
  title: string,
  description: string,
  messages: Array<MessageInput | string>
): { sentiment: string; suggestedPriority: string; reason: string } {
  const allText = `${title} ${description} ${messages.map((m) => typeof m === 'string' ? m : (m.content || '')).join(' ')}`.toLowerCase();

  let sentiment = 'neutral';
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

  let suggestedPriority = 'medium';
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
