import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { sendAssignmentEmail } from '@/lib/email';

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
    const { userId } = await request.json(); // userId can be string (assign) or null (unassign)

    // Load ticket to verify exists and check current state
    const ticket = await prisma.ticket.findUnique({
      where: { id },
      include: { assignedTo: true },
    });

    if (!ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    }

    const currentUserRole = (session.user as { role?: string })?.role || 'agent';
    const currentUserId = (session.user as { id?: string })?.id;

    // Permissions check:
    // - Admin: can assign to anyone
    // - Agent: can only assign to themselves, or unassign if assigned to them
    if (currentUserRole !== 'admin') {
      if (userId !== null && userId !== currentUserId) {
        return NextResponse.json(
          { error: 'Forbidden: Agents can only assign tickets to themselves.' },
          { status: 403 }
        );
      }
      if (userId === null && ticket.assignedToUserId !== currentUserId) {
        return NextResponse.json(
          { error: 'Forbidden: Agents can only unassign tickets assigned to themselves.' },
          { status: 403 }
        );
      }
    }

    // If assigning, verify that target user exists and has a support role (admin/agent)
    let targetUser = null;
    if (userId) {
      targetUser = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!targetUser) {
        return NextResponse.json({ error: 'Assignee agent not found' }, { status: 404 });
      }
    }

    // Update ticket assignedToUserId
    const updatedTicket = await prisma.ticket.update({
      where: { id },
      data: {
        assignedToUserId: userId,
        status: userId && ticket.status === 'open' ? 'in-progress' : ticket.status, // Auto-move open tickets to in-progress when assigned
      },
      include: {
        assignedTo: {
          select: { id: true, name: true, email: true, role: true },
        },
      },
    });

    // Send email alert to the assigned agent if newly assigned
    if (targetUser && targetUser.id !== ticket.assignedToUserId) {
      await sendAssignmentEmail(targetUser.email, targetUser.name || 'Agent', id, ticket.title);
    }

    return NextResponse.json(updatedTicket);
  } catch (error) {
    console.error('Ticket assignment error:', error);
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
