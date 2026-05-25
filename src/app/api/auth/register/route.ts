import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { registerSchema } from '@/lib/validations';
import bcrypt from 'bcryptjs';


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

    // First user to register becomes admin (check if any users exist)
    const userExists = await prisma.user.findFirst();
    const role = userExists ? 'agent' : 'admin';

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create User (emailVerified = auto-verified)
    const newUser = await prisma.user.create({
      data: {
        email,
        name,
        password: hashedPassword,
        role,
        emailVerified: new Date(),
      },
    });

    return NextResponse.json(
      {
        message: 'Registration successful. You can now log in.',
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

