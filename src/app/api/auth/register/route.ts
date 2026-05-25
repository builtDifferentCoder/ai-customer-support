import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { registerSchema } from '@/lib/validations';
import bcrypt from 'bcryptjs';
import { sendVerificationEmail } from '@/lib/email';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const result = registerSchema.safeParse(body);

    if (!result.success) {
      const errorMsg = result.error.issues[0]?.message || 'Invalid input';
      return NextResponse.json({ error: errorMsg }, { status: 400 });
    }

    const { email: rawEmail, name, password } = result.data;
    const email = rawEmail.toLowerCase().trim();

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: 'User with this email already exists' },
        { status: 400 }
      );
    }

    // Rate Limiting Check: max 3 verification emails per hour per email
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const sentTokensCount = await prisma.verificationToken.count({
      where: {
        email,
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

    // First user to register becomes admin (check if any verified users exist)
    const verifiedUserExists = await prisma.user.findFirst({
      where: { emailVerified: { not: null } },
    });
    const role = verifiedUserExists ? 'agent' : 'admin';

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create User (emailVerified = null)
    const newUser = await prisma.user.create({
      data: {
        email,
        name,
        password: hashedPassword,
        role,
        emailVerified: null,
      },
    });

    // Generate 6-digit verification code
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Store token in VerificationToken table
    await prisma.verificationToken.create({
      data: {
        email,
        token: code,
        expires,
        type: 'email_verification',
      },
    });

    // Send verification email
    await sendVerificationEmail(email, name, code);

    return NextResponse.json(
      {
        message: 'Registration successful. Please check your email for the verification code.',
        userId: newUser.id,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Registration error:', error);
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
