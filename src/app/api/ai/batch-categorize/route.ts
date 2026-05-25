import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { categorizeTicketWithAI } from '@/lib/ai/categorization';

export async function POST() {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user || (session.user as { role?: string }).role !== 'admin') {
      return NextResponse.json(
        { error: 'Unauthorized. Admin privilege required.' },
        { status: 401 }
      );
    }

    const tickets = await prisma.ticket.findMany();
    let updatedCount = 0;
    const results = [];

    for (const ticket of tickets) {
      const newCategory = await categorizeTicketWithAI(ticket.title, ticket.description);
      
      if (ticket.category !== newCategory) {
        await prisma.ticket.update({
          where: { id: ticket.id },
          data: { category: newCategory },
        });
        
        updatedCount++;
        results.push({
          id: ticket.id,
          title: ticket.title,
          oldCategory: ticket.category,
          newCategory,
        });
      }
    }

    return NextResponse.json({
      message: `Successfully updated ${updatedCount} out of ${tickets.length} tickets.`,
      updatedCount,
      results,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
