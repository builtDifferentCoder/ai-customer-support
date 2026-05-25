'use client';

import { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { useTheme } from 'next-themes';
import { Sun, Moon, Search, Bell, Menu } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { useTickets } from '@/hooks/useTickets';

interface NavbarProps {
  onMenuClick?: () => void;
}

export default function Navbar({ onMenuClick }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const { data: session } = useSession();

  // Poll for tickets to detect new incoming tickets
  const { rawTickets } = useTickets({ status: 'all' });
  const [prevTicketsCount, setPrevTicketsCount] = useState<number | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (rawTickets && rawTickets.length > 0) {
      if (prevTicketsCount !== null && rawTickets.length > prevTicketsCount) {
        // Get the latest ticket (sorted by desc, so index 0)
        const newTicket = rawTickets[0];
        if (newTicket) {
          toast.info('New Ticket Created', {
            description: `"${newTicket.title}" by ${newTicket.customerEmail}`,
            action: {
              label: 'View',
              onClick: () => router.push(`/tickets/${newTicket.id}`),
            },
          });
        }
      }
      setPrevTicketsCount(rawTickets.length);
    } else if (rawTickets && rawTickets.length === 0 && prevTicketsCount === null) {
      setPrevTicketsCount(0);
    }
  }, [rawTickets, prevTicketsCount, router]);

  const getPageTitle = (path: string) => {
    if (path === '/' || path === '/dashboard') return 'Dashboard';
    const segment = path.split('/')[1] || '';
    if (segment === 'tickets' && path.split('/')[2]) {
      return 'Ticket Detail';
    }
    return segment
      .split('-')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const userName = session?.user?.name || 'Support Agent';
  const userRole = (session?.user as { role?: string })?.role || 'agent';
  const initials = userName
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .substring(0, 2);

  return (
    <header className="sticky top-0 z-10 flex h-16 w-full items-center justify-between border-b bg-background/80 px-6 backdrop-blur-md">
      <div className="flex items-center gap-4">
        {/* Mobile menu trigger */}
        <Button 
          onClick={onMenuClick}
          variant="ghost" 
          size="icon" 
          className="md:hidden text-muted-foreground hover:text-foreground"
        >
          <Menu className="h-5 w-5" />
        </Button>
        
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            {getPageTitle(pathname)}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-4">
        {/* Global Search */}
        <div className="relative hidden w-64 sm:block">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input 
            placeholder="Search tickets, articles..." 
            className="pl-9 bg-secondary/30 border-muted focus-visible:ring-primary/50 text-sm h-9"
          />
        </div>

        {/* Theme Toggle */}
        <Button
          variant="outline"
          size="icon"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="h-9 w-9 rounded-lg border-muted text-muted-foreground hover:bg-secondary hover:text-foreground"
          aria-label="Toggle theme"
        >
          {mounted && (theme === 'dark' ? <Sun className="h-4 w-4 text-primary" /> : <Moon className="h-4 w-4 text-primary" />)}
          {!mounted && <Sun className="h-4 w-4" />}
        </Button>

        {/* Notifications */}
        <Button
          variant="outline"
          size="icon"
          className="h-9 w-9 rounded-lg border-muted text-muted-foreground hover:bg-secondary hover:text-foreground relative"
        >
          <Bell className="h-4 w-4" />
          {rawTickets.filter(t => !t.assignedToUserId && t.status === 'open').length > 0 && (
            <span className="absolute top-1 right-1 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
            </span>
          )}
        </Button>

        {/* User profile dropdown */}
        <div className="flex items-center gap-2 border-l pl-4">
          <div className="h-8 w-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center font-bold text-xs text-primary uppercase">
            {initials}
          </div>
          <div className="hidden flex-col text-left md:flex">
            <span className="text-xs font-semibold text-foreground truncate max-w-[100px]">{userName}</span>
            <span className="text-[10px] text-muted-foreground uppercase">{userRole}</span>
          </div>
          <Button 
            variant="ghost"
            size="xs"
            onClick={async () => {
              await signOut({ redirect: false });
              toast.success('Logged out successfully');
              router.push('/login');
              router.refresh();
            }}
            className="text-[10px] text-muted-foreground hover:text-destructive hover:bg-destructive/10 px-1.5 h-6 rounded border border-transparent hover:border-destructive/20 ml-2"
          >
            Logout
          </Button>
        </div>
      </div>
    </header>
  );
}

