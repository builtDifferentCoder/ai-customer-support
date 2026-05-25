import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error('Missing email or password');
        }

        const email = credentials.email.toLowerCase().trim();

        const user = await prisma.user.findUnique({
          where: { email },
        });

        if (!user) {
          throw new Error('Invalid email or password');
        }

        const isPasswordValid = await bcrypt.compare(
          credentials.password,
          user.password
        );

        if (!isPasswordValid) {
          throw new Error('Invalid email or password');
        }

        // Enforce email verification
        if (!user.emailVerified) {
          throw new Error('Please verify your email first');
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        };
      },
    }),
  ],
  session: {
    strategy: 'jwt',
  },
  pages: {
    signIn: '/login',
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role?: string }).role;
        token.plan = (user as { plan?: string }).plan || 'free';
      } else if (token?.id) {
        // If the database was reset, verify the user still exists in the database
        const dbUser = await prisma.user.findUnique({
          where: { id: token.id as string },
          select: { id: true, role: true, plan: true },
        });
        if (!dbUser) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          return null as any;
        }
        token.role = dbUser.role;
        token.plan = dbUser.plan;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token) {
        const customUser = session.user as {
          id?: string;
          role?: string;
          plan?: string;
          name?: string | null;
          email?: string | null;
        };
        customUser.id = token.id as string;
        customUser.role = token.role as string;
        customUser.plan = token.plan as string;
      } else if (!token) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return null as any;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET || 'secret123',
};
