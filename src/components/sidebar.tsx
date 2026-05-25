'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  Ticket, 
  BarChart3, 
  BookOpen, 
  Settings, 
  Sparkles,
  MessageSquareCode,
  X,
  Users,
  CreditCard
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTickets } from '@/hooks/useTickets';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/tickets', label: 'Tickets', icon: Ticket },
  { href: '/team', label: 'Team', icon: Users },
  { href: '/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/knowledge-base', label: 'Knowledge Base', icon: BookOpen },
  { href: '/settings', label: 'Settings', icon: Settings },
  { href: '/settings/billing', label: 'Billing Portal', icon: CreditCard },
  { href: '/pricing', label: 'Pricing Plans', icon: Sparkles },
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { rawTickets } = useTickets({ status: 'all' });

  // Filter unassigned tickets: status is open and no assigned user
  const unassignedCount = rawTickets.filter(
    (t) => t.status === 'open' && !t.assignedToUserId
  ).length;

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div 
          onClick={onClose}
          className="fixed inset-0 z-20 bg-background/80 backdrop-blur-sm md:hidden animate-in fade-in duration-200"
        />
      )}

      <aside className={cn(
        "fixed inset-y-0 left-0 z-30 flex w-64 border-r bg-card/95 backdrop-blur-md flex-col transition-transform duration-300 md:translate-x-0 md:bg-card/65",
        isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
      )}>
        <div className="flex h-16 items-center justify-between border-b px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <MessageSquareCode className="h-5 w-5" />
            </div>
            <div className="flex flex-col">
              <span className="font-semibold tracking-tight text-foreground flex items-center gap-1.5">
                PinkSupport
                <Sparkles className="h-3.5 w-3.5 text-primary fill-primary animate-pulse" />
              </span>
              <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">AI Support</span>
            </div>
          </div>
          {/* Close button on mobile */}
          <button 
            onClick={onClose}
            className="md:hidden text-muted-foreground hover:text-foreground p-1.5 rounded-lg hover:bg-secondary/80 transition-colors"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1.5 p-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
            
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-all duration-200 group relative",
                  isActive 
                    ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20" 
                    : "text-muted-foreground hover:bg-secondary hover:text-secondary-foreground"
                )}
              >
                <Icon className={cn(
                  "h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-105", 
                  isActive ? "text-primary-foreground" : "text-muted-foreground group-hover:text-primary"
                )} />
                <span className="flex-1">{item.label}</span>
                {item.label === 'Tickets' && unassignedCount > 0 && (
                  <span className={cn(
                    "inline-flex h-5 items-center justify-center rounded-full px-2 text-[10px] font-bold shrink-0 animate-pulse border",
                    isActive 
                      ? "bg-primary-foreground/20 text-primary-foreground border-primary-foreground/10" 
                      : "bg-rose-500/10 text-rose-500 border-rose-500/20"
                  )}>
                    {unassignedCount}
                  </span>
                )}
                {isActive && (
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 h-1.5 w-1.5 rounded-full bg-primary-foreground" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t p-4">
          <div className="flex items-center gap-3 rounded-lg bg-secondary/50 p-3">
            <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center font-bold text-xs text-primary uppercase">
              AI
            </div>
            <div className="flex flex-col overflow-hidden">
              <span className="text-xs font-semibold text-foreground truncate">Pinky Agent v1.0</span>
              <span className="text-[10px] text-green-500 font-medium flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-ping" />
                Agent online
              </span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

