import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import crypto from 'crypto';
import { sendPasswordResetEmail } from '@/lib/email';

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

    // Generate password reset token (valid for 1 hour)
    const token = crypto.randomUUID();
    const expires = new Date(Date.now() + 1 * 60 * 60 * 1000); // 1 hour

    // Delete any old password reset tokens for this user first
    await prisma.verificationToken.deleteMany({
      where: {
        email: targetEmail,
        type: 'password_reset',
      },
    });

    // Store in VerificationToken table
    await prisma.verificationToken.create({
      data: {
        email: targetEmail,
        token,
        expires,
        type: 'password_reset',
      },
    });

    // Send reset email with magic link
    await sendPasswordResetEmail(targetEmail, user.name || 'User', token);

    return NextResponse.json({
      message: 'If a user is registered with this email, a password reset link has been sent.',
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
