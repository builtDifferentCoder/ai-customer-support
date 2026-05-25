import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { geminiFlashModel } from '@/lib/ai/gemini-client';

async function getCategoryFromAI(title: string, description: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return getFallbackCategory(title, description);
  }

  try {
    const model = geminiFlashModel;

    const prompt = `Classify this customer support ticket into exactly one of the following categories:
- Technical
- Billing
- Feature Request
- Bug Report

Ticket Title: "${title}"
Ticket Description: "${description}"

Respond with ONLY the category name from the list above and nothing else. No markdown, no punctuation.`;

    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    
    const validCategories = ['Technical', 'Billing', 'Feature Request', 'Bug Report'];
    const matched = validCategories.find(c => text.toLowerCase().includes(c.toLowerCase()));
    
    return matched || 'Technical';
  } catch (error) {
    console.error('Gemini classification error, falling back:', error);
    return getFallbackCategory(title, description);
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

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');

    const filter: { status?: string } = {};
    if (status && status !== 'all') {
      filter.status = status;
    }

    const tickets = await prisma.ticket.findMany({
      where: filter,
      include: {
        assignedTo: {
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json(tickets);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { title, description, priority, category, customerEmail, assignedToUserId } = await request.json();

    if (!title || !description || !priority || !category || !customerEmail) {
      return NextResponse.json(
        { error: 'Title, description, priority, category, and customerEmail are required' },
        { status: 400 }
      );
    }

    // AI Auto Categorization
    let finalCategory = category;
    if (category === 'auto') {
      finalCategory = await getCategoryFromAI(title, description);
    }

    const ticket = await prisma.ticket.create({
      data: {
        title,
        description,
        status: 'open',
        priority,
        category: finalCategory,
        customerEmail,
        assignedToUserId: assignedToUserId || null,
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
      },
    });

    return NextResponse.json(ticket, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
