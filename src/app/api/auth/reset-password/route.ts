import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { resetPasswordSchema } from '@/lib/validations';

export async function POST(request: Request) {
  try {
    const { token, password, confirmPassword } = await request.json();

    if (!token) {
      return NextResponse.json(
        { error: 'Password reset token is required.' },
        { status: 400 }
      );
    }

    // Validate the passwords match and meet strength requirements
    const result = resetPasswordSchema.safeParse({ password, confirmPassword });
    if (!result.success) {
      const errorMsg = result.error.issues[0]?.message || 'Invalid input';
      return NextResponse.json({ error: errorMsg }, { status: 400 });
    }

    const { password: newPassword } = result.data;

    // Find the reset token
    const resetTokenRecord = await prisma.verificationToken.findFirst({
      where: {
        token,
        type: 'password_reset',
      },
    });

    if (!resetTokenRecord) {
      return NextResponse.json(
        { error: 'Invalid or expired password reset link.' },
        { status: 400 }
      );
    }

    // Check expiration
    if (new Date() > resetTokenRecord.expires) {
      return NextResponse.json(
        { error: 'The password reset link has expired. Please request a new one.' },
        { status: 400 }
      );
    }

    // Hash the new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update user password
    await prisma.user.update({
      where: { email: resetTokenRecord.email },
      data: { password: hashedPassword },
    });

    // Delete used verification token
    await prisma.verificationToken.delete({
      where: { id: resetTokenRecord.id },
    });

    return NextResponse.json({
      message: 'Password reset successfully. You can now log in with your new password.',
    });
  } catch (error) {
    console.error('Reset password error:', error);
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
