'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X, ArrowRight, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

interface UrgentTicket {
  id: string;
  title: string;
  customerEmail: string;
  urgencyScore: number;
}

export function NegativeSentimentAlert() {
  const [isDismissed, setIsDismissed] = useState(false);

  // Poll urgent negative tickets every 15 seconds
  const { data: urgentTickets = [] } = useQuery<UrgentTicket[]>({
    queryKey: ['urgent-tickets'],
    queryFn: async () => {
      const res = await fetch('/api/tickets/urgent');
      if (!res.ok) throw new Error('Failed to fetch urgent tickets');
      return res.json();
    },
    refetchInterval: 15000,
  });

  if (isDismissed || urgentTickets.length === 0) {
    return null;
  }

  return (
    <div className="relative overflow-hidden rounded-xl border border-rose-500/30 bg-rose-500/5 dark:bg-rose-950/10 backdrop-blur-md p-4 pr-10 shadow-lg shadow-rose-500/5 animate-in fade-in slide-in-from-top-4 duration-500">
      {/* Absolute decorative glow */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header Block */}
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-500">
          <ShieldAlert className="h-5 w-5 animate-pulse" />
        </div>
        
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-bold text-rose-800 dark:text-rose-400 flex items-center gap-2">
            Critical Customer Sentiment Alert
            <span className="inline-flex items-center rounded-full bg-rose-500/20 px-2 py-0.5 text-xs font-bold text-rose-600 dark:text-rose-300 animate-bounce">
              {urgentTickets.length} active
            </span>
          </h3>
          <p className="text-xs text-rose-700/80 dark:text-rose-400/70 mt-1 leading-relaxed">
            Pinky AI has flagged the following unresolved tickets with high priority and severe negative tone. Immediate interception is advised:
          </p>

          {/* List of Urgent Tickets */}
          <div className="mt-3.5 space-y-2.5 max-h-[160px] overflow-y-auto pr-2">
            {urgentTickets.map((ticket) => (
              <div 
                key={ticket.id} 
                className="flex items-center justify-between p-2 rounded-lg bg-rose-500/10 dark:bg-rose-950/20 border border-rose-500/20 hover:bg-rose-500/15 transition-all group"
              >
                <div className="min-w-0 pr-3">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono font-bold text-rose-600 dark:text-rose-400">
                      #{ticket.id.substring(0, 8)}
                    </span>
                    <span className="text-xs font-bold text-foreground truncate block max-w-[280px]">
                      {ticket.title}
                    </span>
                  </div>
                  <span className="text-[10px] text-muted-foreground mt-0.5 block">
                    Customer: {ticket.customerEmail}
                  </span>
                </div>

                <Link href={`/tickets/${ticket.id}`} className="shrink-0">
                  <Button 
                    variant="ghost" 
                    size="xs" 
                    className="h-7 text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-500/20 gap-1 rounded-lg"
                  >
                    Respond
                    <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Dismiss Button */}
      <button
        onClick={() => setIsDismissed(true)}
        className="absolute top-3 right-3 rounded-lg p-1 text-rose-600/50 hover:text-rose-600 hover:bg-rose-500/10 transition-all cursor-pointer"
        title="Dismiss Alert"
      >
        <X className="h-4.5 w-4.5" />
      </button>
    </div>
  );
}
