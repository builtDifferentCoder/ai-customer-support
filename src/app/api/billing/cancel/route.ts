import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function POST() {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = (session.user as { id: string }).id;

    // Check if subscription exists
    const sub = await prisma.subscription.findUnique({
      where: { userId },
    });

    if (!sub) {
      return NextResponse.json({ error: 'No active subscription found' }, { status: 404 });
    }

    // Set subscription status to canceled and cancelAtPeriodEnd to true
    const updatedSub = await prisma.subscription.update({
      where: { userId },
      data: {
        status: 'canceled',
        cancelAtPeriodEnd: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Subscription cancellation scheduled. Plan remains active until period end.',
      subscription: updatedSub,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
