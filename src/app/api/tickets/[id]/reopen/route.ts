import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { sendReopenEmail } from '@/lib/email';

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = params;
    const { reason } = await request.json();

    // Load ticket to check details
    const ticket = await prisma.ticket.findUnique({
      where: { id },
      include: { assignedTo: true },
    });

    if (!ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    }

    const currentUserRole = (session.user as { role?: string })?.role || 'agent';
    const currentUserId = (session.user as { id?: string })?.id;
    const userName = (session.user as { name?: string | null })?.name || 'Staff';

    // Permissions: Admins and Agents can reopen
    if (currentUserRole !== 'admin' && currentUserRole !== 'agent') {
      return NextResponse.json({ error: 'Forbidden: Insufficient privileges.' }, { status: 403 });
    }

    // Update status and clear resolution data
    const reopenedTicket = await prisma.ticket.update({
      where: { id },
      data: {
        status: 'open',
        resolvedAt: null,
        resolution: null,
      },
    });

    // Create a system message in message log
    await prisma.message.create({
      data: {
        content: `[System Action] Ticket reopened by ${userName}.${reason ? ` Reason: ${reason}` : ''}`,
        sender: currentUserRole,
        ticketId: id,
      },
    });

    // Notify the assigned agent (if exists and is not the current user who reopened it)
    if (ticket.assignedTo && ticket.assignedToUserId !== currentUserId) {
      await sendReopenEmail(
        ticket.assignedTo.email,
        ticket.assignedTo.name || 'Agent',
        id,
        ticket.title,
        reason
      );
    }

    return NextResponse.json(reopenedTicket);
  } catch (error) {
    console.error('Ticket reopening error:', error);
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
