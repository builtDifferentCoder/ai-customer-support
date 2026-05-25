import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

export async function middleware(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET || 'secret123' });
  const { pathname } = req.nextUrl;

  console.log(`[Middleware] Path: ${pathname} | Has Token: ${!!token}`);

  const isAuthPage = [
    '/login',
    '/register',
    '/verify-email',
    '/forgot-password',
    '/reset-password',
  ].some((path) => pathname === path || pathname.startsWith(path + '/'));

  const isProtectedRoute = [
    '/dashboard',
    '/tickets',
    '/analytics',
    '/knowledge-base',
    '/settings',
  ].some((path) => pathname === path || pathname.startsWith(path + '/'));

  // Redirect authenticated users away from auth pages to dashboard
  if (isAuthPage) {
    if (token) {
      console.log(`[Middleware] Authenticated user on auth page, redirecting to /dashboard`);
      return NextResponse.redirect(new URL('/dashboard', req.url));
    }
    return NextResponse.next();
  }

  // Redirect unauthenticated users trying to access protected paths to login
  if (isProtectedRoute) {
    if (!token) {
      console.log(`[Middleware] Unauthenticated user on protected path, redirecting to /login`);
      return NextResponse.redirect(new URL('/login', req.url));
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};
