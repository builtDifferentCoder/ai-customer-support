import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const currentUserRole = (session.user as { role?: string })?.role || 'agent';
    if (currentUserRole !== 'admin') {
      return NextResponse.json(
        { error: 'Forbidden: Administrator privileges required for bulk actions.' },
        { status: 403 }
      );
    }

    const { ticketIds, action, userId, resolution } = await request.json();

    if (!ticketIds || !Array.isArray(ticketIds) || ticketIds.length === 0) {
      return NextResponse.json(
        { error: 'A list of ticketIds is required.' },
        { status: 400 }
      );
    }

    if (action === 'assign') {
      // If assigning, optional check for assignee existence
      if (userId) {
        const targetAgent = await prisma.user.findUnique({
          where: { id: userId },
        });
        if (!targetAgent) {
          return NextResponse.json({ error: 'Assignee agent not found.' }, { status: 404 });
        }
      }

      // Perform bulk update
      await prisma.ticket.updateMany({
        where: { id: { in: ticketIds } },
        data: {
          assignedToUserId: userId || null,
          // If assigning open tickets, progress them to in-progress
          status: userId ? 'in-progress' : undefined,
        },
      });

      // (Optional) We could send multiple emails or log system events if required,
      // but updateMany updates all at once. Let's create system messages for each:
      for (const id of ticketIds) {
        await prisma.message.create({
          data: {
            content: `[System Action] Ticket bulk ${userId ? 'assigned' : 'unassigned'} by Admin.`,
            sender: 'admin',
            ticketId: id,
          },
        });
      }

      return NextResponse.json({
        message: `Successfully bulk assigned ${ticketIds.length} tickets.`,
      });
    }

    if (action === 'resolve') {
      const summary = resolution?.trim() || 'Bulk resolved by administrator.';

      await prisma.ticket.updateMany({
        where: { id: { in: ticketIds } },
        data: {
          status: 'resolved',
          resolution: summary,
          resolvedAt: new Date(),
        },
      });

      // Create system messages
      for (const id of ticketIds) {
        await prisma.message.create({
          data: {
            content: `[System Action] Ticket bulk resolved by Admin. Summary: ${summary}`,
            sender: 'admin',
            ticketId: id,
          },
        });
      }

      return NextResponse.json({
        message: `Successfully bulk resolved ${ticketIds.length} tickets.`,
      });
    }

    return NextResponse.json({ error: 'Invalid action type.' }, { status: 400 });
  } catch (error) {
    console.error('Bulk action error:', error);
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
