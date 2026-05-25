import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { geminiFlashModel } from '@/lib/ai/gemini-client';
import { prompts } from '@/lib/ai/prompts';
import { aiConfig } from '@/lib/ai/config';

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { title, description } = await request.json();

    if (!title || !description) {
      return NextResponse.json({ error: 'Title and description are required' }, { status: 400 });
    }

    if (!aiConfig.apiKey) {
      const category = getFallbackCategory(title, description);
      return NextResponse.json({ category });
    }

    try {
      const prompt = prompts.categorize(title, description);
      const result = await geminiFlashModel.generateContent(prompt);
      const category = result.response.text().trim();
      return NextResponse.json({ category });
    } catch (apiError) {
      console.error('Gemini categorization error, falling back:', apiError);
      const category = getFallbackCategory(title, description);
      return NextResponse.json({ category });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

function getFallbackCategory(title: string, description: string): string {
  const content = `${title} ${description}`.toLowerCase();
  if (content.includes('refund') || content.includes('charge') || content.includes('billing') || content.includes('invoice') || content.includes('payment') || content.includes('subscription')) {
    return 'Billing';
  }
  if (content.includes('bug') || content.includes('error') || content.includes('crash') || content.includes('broken') || content.includes('timeout') || content.includes('fail') || content.includes('defect')) {
    return 'Bug Report';
  }
  if (content.includes('feature') || content.includes('request') || content.includes('add support') || content.includes('would be nice') || content.includes('suggestion') || content.includes('want')) {
    return 'Feature Request';
  }
  return 'Technical';
}
