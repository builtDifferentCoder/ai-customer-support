'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Ticket as TicketIcon, Loader2, Sparkles, AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { CategoryBadge } from '@/components/ui/CategoryBadge';
import { SentimentMeter } from '@/components/ai/SentimentMeter';

interface SmartTicket {
  id: string;
  title: string;
  status: string;
  priority: string;
  category: string;
  customerEmail: string;
  createdAt: string;
  assignedToUserId: string | null;
  urgencyScore: number;
  sentiment: string;
  sentimentReason: string;
}

interface SmartTicketListProps {
  currentUserId?: string;
  isAdmin?: boolean;
}

export function SmartTicketList({ currentUserId, isAdmin }: SmartTicketListProps) {
  const queryClient = useQueryClient();
  const [filterMode, setFilterMode] = useState<'all' | 'my'>('all');

  // Fetch the smart prioritised queue (polls every 15 seconds)
  const { data: tickets = [], isLoading, error } = useQuery<SmartTicket[]>({
    queryKey: ['smart-queue'],
    queryFn: async () => {
      const res = await fetch('/api/tickets/smart-queue');
      if (!res.ok) throw new Error('Failed to load smart queue');
      return res.json();
    },
    refetchInterval: 15000,
  });

  // Claim unassigned ticket mutation
  const claimMutation = useMutation({
    mutationFn: async (ticketId: string) => {
      const res = await fetch(`/api/tickets/${ticketId}/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUserId }),
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to claim ticket');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['smart-queue'] });
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      toast.success('Ticket claimed successfully!');
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Error claiming ticket.');
    },
  });

  // Filter based on selected tab
  const displayTickets = tickets.filter((t) => {
    if (filterMode === 'my') {
      return t.assignedToUserId === currentUserId;
    }
    return true; // Shows all in the smart queue
  });

  const getUrgencyBadgeStyle = (score: number) => {
    if (score >= 90) {
      return 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/30 animate-[pulse_2s_infinite]';
    }
    if (score >= 60) {
      return 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30';
    }
    return 'bg-secondary/40 text-muted-foreground border-transparent';
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
        <Loader2 className="h-7 w-7 text-primary animate-spin mb-2" />
        <span className="text-xs font-semibold">Loading smart urgency queue...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-destructive border border-dashed rounded-xl p-4 bg-destructive/5">
        <AlertTriangle className="h-8 w-8 mb-2" />
        <span className="text-xs font-bold">Failed to load smart queue</span>
        <span className="text-[10px] text-muted-foreground mt-1">{(error as Error).message}</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Toggles and Info */}
      <div className="flex items-center justify-between border-b pb-3.5">
        <div className="flex border rounded-lg bg-secondary/15 p-0.5">
          <button
            onClick={() => setFilterMode('all')}
            className={cn(
              "px-3 py-1.5 text-xs font-bold rounded-md transition-all cursor-pointer",
              filterMode === 'all'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            All Open ({tickets.length})
          </button>
          <button
            onClick={() => setFilterMode('my')}
            className={cn(
              "px-3 py-1.5 text-xs font-bold rounded-md transition-all cursor-pointer",
              filterMode === 'my'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            Assigned to Me ({tickets.filter((t) => t.assignedToUserId === currentUserId).length})
          </button>
        </div>

        <div className="text-[10px] text-muted-foreground flex items-center gap-1">
          <Sparkles className="h-3.5 w-3.5 text-primary fill-primary/5" />
          Sorted by AI Urgency Score
        </div>
      </div>

      {/* Ticket List mapping */}
      {displayTickets.length > 0 ? (
        <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1.5">
          {displayTickets.map((ticket) => {
            const isUnassigned = !ticket.assignedToUserId;
            
            return (
              <div 
                key={ticket.id} 
                className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-xl border bg-secondary/5 dark:bg-card/20 hover:bg-primary/5 dark:hover:bg-primary/5 transition-all duration-300 gap-3 relative overflow-hidden group border-border/60 hover:border-primary/20"
              >
                {/* Visual Glow for highly urgent tickets */}
                {ticket.urgencyScore >= 90 && (
                  <div className="absolute top-0 left-0 w-1.5 h-full bg-rose-500 animate-pulse" />
                )}

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Urgency Badge */}
                    <span 
                      className={cn(
                        "inline-flex items-center rounded-full border px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide",
                        getUrgencyBadgeStyle(ticket.urgencyScore)
                      )}
                      title={`Urgency rating calculated dynamically by Autopilot`}
                    >
                      Urgency {ticket.urgencyScore}
                    </span>

                    {/* Category Badge */}
                    <CategoryBadge category={ticket.category} />

                    {/* Sentiment Meter */}
                    <SentimentMeter sentiment={ticket.sentiment} showText={false} />
                  </div>

                  <div>
                    <Link 
                      href={`/tickets/${ticket.id}`} 
                      className="text-xs font-bold text-foreground hover:text-primary transition-colors truncate block"
                    >
                      {ticket.title}
                    </Link>
                    <span className="text-[10px] text-muted-foreground mt-0.5 block">
                      Customer: {ticket.customerEmail} • Created: {new Date(ticket.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                {/* Actions Block */}
                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  {isUnassigned && !isAdmin && currentUserId && (
                    <Button 
                      onClick={() => claimMutation.mutate(ticket.id)}
                      disabled={claimMutation.isPending}
                      variant="outline" 
                      size="xs" 
                      className="h-8 text-[10px] font-bold text-primary border-primary/20 hover:bg-primary/10 rounded-lg shadow-sm"
                    >
                      {claimMutation.isPending ? 'Claiming...' : 'Claim'}
                    </Button>
                  )}

                  <Link href={`/tickets/${ticket.id}`}>
                    <Button variant="ghost" size="xs" className="h-8 w-8 p-0 rounded-lg hover:bg-secondary border border-transparent hover:border-border">
                      <ArrowRight className="h-4.5 w-4.5 text-muted-foreground group-hover:text-primary transition-colors" />
                    </Button>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
          <TicketIcon className="h-8 w-8 mb-2 opacity-50 text-foreground" />
          <p className="text-xs font-medium text-foreground">No active tickets found</p>
          <p className="text-[10px] opacity-70 mt-1">There are currently no tickets matching this smart queue filter.</p>
        </div>
      )}
    </div>
  );
}
