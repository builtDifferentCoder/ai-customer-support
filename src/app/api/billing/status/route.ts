import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = (session.user as { id: string }).id;

    // Fetch user, subscription, and invoices
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        subscription: true,
        invoices: {
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Calculate ticket count for the current calendar month
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    const ticketCountThisMonth = await prisma.ticket.count({
      where: {
        createdAt: {
          gte: startOfMonth,
        },
      },
    });

    // Count team members in the database
    const teamCount = await prisma.user.count();

    return NextResponse.json({
      plan: user.plan,
      subscription: user.subscription,
      invoices: user.invoices,
      ticketCountThisMonth,
      teamCount,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
