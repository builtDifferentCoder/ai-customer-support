import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { planId } = await request.json();
    if (!planId || !['free', 'pro', 'business'].includes(planId)) {
      return NextResponse.json({ error: 'Invalid planId' }, { status: 400 });
    }

    const userId = (session.user as { id: string }).id;

    // Simulate 1.5 second payment processing
    await new Promise((resolve) => setTimeout(resolve, 1500));

    const invoiceNumber = `INV-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const planPrice = planId === 'pro' ? 29.0 : planId === 'business' ? 99.0 : 0.0;

    const currentPeriodStart = new Date();
    const currentPeriodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days period

    // Upsert subscription record
    const subscription = await prisma.subscription.upsert({
      where: { userId },
      create: {
        userId,
        planId,
        status: 'active',
        currentPeriodStart,
        currentPeriodEnd,
        cancelAtPeriodEnd: false,
      },
      update: {
        planId,
        status: 'active',
        currentPeriodStart,
        currentPeriodEnd,
        cancelAtPeriodEnd: false,
      },
    });

    // Update user's plan field in database
    await prisma.user.update({
      where: { id: userId },
      data: { plan: planId },
    });

    // Create paid invoice record
    const invoice = await prisma.invoice.create({
      data: {
        userId,
        amount: planPrice,
        currency: 'USD',
        status: 'paid',
        description: `PinkSupport Autopilot ${planId.toUpperCase()} Plan Subscription`,
        invoiceNumber,
        paidAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      message: `Successfully subscribed to ${planId}`,
      subscription,
      invoice,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
