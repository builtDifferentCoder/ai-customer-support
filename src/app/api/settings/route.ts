import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let settings = await prisma.systemSettings.findUnique({
      where: { id: 'default' },
    });

    if (!settings) {
      settings = await prisma.systemSettings.create({
        data: {
          id: 'default',
          aiEnabled: true,
          aiMockMode: false,
          businessHours: '09:00 - 17:00',
        },
      });
    }

    return NextResponse.json(settings);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userRole = (session.user as { role?: string })?.role || 'agent';
    if (userRole !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    const { aiEnabled, aiMockMode, businessHours } = await request.json();

    const settings = await prisma.systemSettings.upsert({
      where: { id: 'default' },
      update: {
        aiEnabled: aiEnabled ?? true,
        aiMockMode: aiMockMode ?? false,
        businessHours: businessHours ?? '09:00 - 17:00',
      },
      create: {
        id: 'default',
        aiEnabled: aiEnabled ?? true,
        aiMockMode: aiMockMode ?? false,
        businessHours: businessHours ?? '09:00 - 17:00',
      },
    });

    return NextResponse.json(settings);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
