import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { categorizeTicketWithAI } from '@/lib/ai/categorization';

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { title, description, priority, customerEmail, assignedToUserId } = await request.json();

    if (!title || !description || !priority || !customerEmail) {
      return NextResponse.json(
        { error: 'Title, description, priority, and customerEmail are required' },
        { status: 400 }
      );
    }

    // Run AI categorization using the custom helper
    const category = await categorizeTicketWithAI(title, description);

    const ticket = await prisma.ticket.create({
      data: {
        title,
        description,
        status: 'open',
        priority,
        category,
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
