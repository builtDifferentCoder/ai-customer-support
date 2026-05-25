import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function POST() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const currentUserRole = (session.user as { role?: string })?.role || 'agent';
    if (currentUserRole !== 'admin') {
      return NextResponse.json(
        { error: 'Forbidden: Only administrators can rebalance workloads.' },
        { status: 403 }
      );
    }

    // 1. Get all agents and admins
    const users = await prisma.user.findMany({
      where: {
        role: { in: ['admin', 'agent'] },
      },
      select: {
        id: true,
        name: true,
        email: true,
      },
    });

    if (users.length === 0) {
      return NextResponse.json({ error: 'No support agents found to assign tickets to.' }, { status: 400 });
    }

    // 2. Get all open and in-progress tickets
    const activeTickets = await prisma.ticket.findMany({
      where: {
        status: { in: ['open', 'in-progress'] },
      },
      select: {
        id: true,
        assignedToUserId: true,
      },
    });

    // 3. Calculate current workload for each user
    const userWorkloads: { [userId: string]: number } = {};
    users.forEach((u) => {
      userWorkloads[u.id] = 0;
    });

    activeTickets.forEach((t) => {
      if (t.assignedToUserId && userWorkloads[t.assignedToUserId] !== undefined) {
        userWorkloads[t.assignedToUserId]++;
      }
    });

    // 4. Get all unassigned open/in-progress tickets
    const unassignedTickets = await prisma.ticket.findMany({
      where: {
        status: { in: ['open', 'in-progress'] },
        assignedToUserId: null,
      },
    });

    if (unassignedTickets.length === 0) {
      return NextResponse.json({ message: 'No unassigned tickets to rebalance.', count: 0 });
    }

    const assignments = [];

    // 5. Greedy distribution to user with minimum workload
    for (const ticket of unassignedTickets) {
      // Find user with min workload
      let minUser = users[0];
      let minVal = userWorkloads[minUser.id];

      for (const u of users) {
        if (userWorkloads[u.id] < minVal) {
          minUser = u;
          minVal = userWorkloads[u.id];
        }
      }

      // Assign ticket to minUser
      assignments.push(
        prisma.ticket.update({
          where: { id: ticket.id },
          data: {
            assignedToUserId: minUser.id,
            status: 'in-progress', // Move to in-progress when assigned
          },
        })
      );

      // Increment workload
      userWorkloads[minUser.id]++;
    }

    // Run updates in a Prisma transaction
    await prisma.$transaction(assignments);

    return NextResponse.json({
      message: `Successfully rebalanced workload. Assigned ${unassignedTickets.length} tickets.`,
      count: unassignedTickets.length,
    });
  } catch (error) {
    console.error('Workload rebalancing error:', error);
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
