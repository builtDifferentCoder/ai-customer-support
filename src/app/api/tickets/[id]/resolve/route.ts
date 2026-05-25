import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { sendResolutionEmail } from '@/lib/email';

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
    const { resolution } = await request.json();

    if (!resolution || !resolution.trim()) {
      return NextResponse.json({ error: 'Resolution summary is required.' }, { status: 400 });
    }

    // Load ticket to check permissions
    const ticket = await prisma.ticket.findUnique({
      where: { id },
    });

    if (!ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    }

    const currentUserRole = (session.user as { role?: string })?.role || 'agent';
    const currentUserId = (session.user as { id?: string })?.id;

    // Permissions: Admin or the assigned agent can resolve
    if (currentUserRole !== 'admin' && ticket.assignedToUserId !== currentUserId) {
      return NextResponse.json(
        { error: 'Forbidden: Only the assigned agent or an administrator can resolve this ticket.' },
        { status: 403 }
      );
    }

    // Update status, resolution, and resolvedAt timestamp
    const resolvedTicket = await prisma.ticket.update({
      where: { id },
      data: {
        status: 'resolved',
        resolution: resolution.trim(),
        resolvedAt: new Date(),
      },
    });

    // Notify the customer
    await sendResolutionEmail(ticket.customerEmail, id, ticket.title, resolution.trim());

    return NextResponse.json(resolvedTicket);
  } catch (error) {
    console.error('Ticket resolution error:', error);
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
