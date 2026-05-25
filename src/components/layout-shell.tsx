'use client';

import { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Sidebar from './sidebar';
import Navbar from './navbar';
import { ErrorBoundary } from '@/components/error-boundary';
import { Loader2 } from 'lucide-react';

export default function LayoutShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { status } = useSession();

  const isAuthPage = [
    '/login',
    '/register',
    '/verify-email',
    '/forgot-password',
    '/reset-password',
  ].includes(pathname);

  const isProtectedRoute = [
    '/dashboard',
    '/tickets',
    '/analytics',
    '/knowledge-base',
    '/settings',
  ].some((path) => pathname === path || pathname.startsWith(path + '/'));

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (status === 'unauthenticated' && isProtectedRoute) {
      router.push('/login');
    }
  }, [status, isProtectedRoute, router]);

  if (isAuthPage) {
    return <div className="min-h-screen w-full bg-background">{children}</div>;
  }

  if (status === 'loading' && isProtectedRoute) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen flex w-full">
      {/* Sidebar navigation */}
      <Sidebar isOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
      
      {/* Main content container */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen">
        {/* Top Navbar */}
        <Navbar onMenuClick={() => setMobileMenuOpen(true)} />
        
        {/* Content Panel */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto">
          <ErrorBoundary sectionName="Dashboard Area">
            {children}
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
