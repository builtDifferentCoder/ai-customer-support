import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendVerificationEmail } from '@/lib/email';

export async function POST(request: Request) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json(
        { error: 'Email is required.' },
        { status: 400 }
      );
    }

    const targetEmail = email.toLowerCase().trim();

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { email: targetEmail },
    });

    if (!user) {
      return NextResponse.json(
        { error: 'No user registered with this email address.' },
        { status: 400 }
      );
    }

    // Check if already verified
    if (user.emailVerified) {
      return NextResponse.json(
        { error: 'Email is already verified.' },
        { status: 400 }
      );
    }

    // Rate Limiting Check: max 3 verification emails per hour per email
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const sentTokensCount = await prisma.verificationToken.count({
      where: {
        email: targetEmail,
        type: 'email_verification',
        createdAt: { gte: oneHourAgo },
      },
    });

    if (sentTokensCount >= 3) {
      return NextResponse.json(
        { error: 'Rate limit exceeded: Max 3 verification emails per hour. Please try again later.' },
        { status: 429 }
      );
    }

    // Delete old verification tokens for this user
    await prisma.verificationToken.deleteMany({
      where: {
        email: targetEmail,
        type: 'email_verification',
      },
    });

    // Generate new code
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    await prisma.verificationToken.create({
      data: {
        email: targetEmail,
        token: code,
        expires,
        type: 'email_verification',
      },
    });

    await sendVerificationEmail(targetEmail, user.name || 'User', code);

    return NextResponse.json({
      message: 'Verification code has been resent to your email.',
    });
  } catch (error) {
    console.error('Resend verification error:', error);
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
