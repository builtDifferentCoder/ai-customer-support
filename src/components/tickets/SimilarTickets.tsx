'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Sparkles, ArrowUpRight, BookOpen } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import Link from 'next/link';
import { CategoryBadge } from '@/components/ui/CategoryBadge';

interface SimilarTicket {
  id: string;
  title: string;
  status: string;
  priority: string;
  category: string;
  createdAt: string;
  similarity: number; // percentage
}

interface SimilarTicketsProps {
  ticketId: string;
}

export function SimilarTickets({ ticketId }: SimilarTicketsProps) {
  const { data = [], isLoading, error } = useQuery<SimilarTicket[]>({
    queryKey: ['similar-tickets', ticketId],
    queryFn: async () => {
      const res = await fetch(`/api/tickets/similar/${ticketId}`);
      if (!res.ok) throw new Error('Failed to fetch similar tickets');
      return res.json();
    },
    staleTime: 60000,
  });

  const getScoreColor = (score: number) => {
    if (score >= 85) return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20';
    if (score >= 60) return 'text-amber-500 bg-amber-500/10 border-amber-500/20';
    return 'text-slate-500 bg-slate-500/10 border-slate-500/20';
  };

  return (
    <Card className="border border-muted bg-card overflow-hidden hover:shadow-md transition-shadow duration-200">
      <CardHeader className="pb-2">
        <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
          <BookOpen className="h-4 w-4 text-primary" />
          Similar Tickets
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-2">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-6 space-y-2">
            <Sparkles className="h-5 w-5 text-primary animate-pulse" />
            <p className="text-[10px] text-muted-foreground animate-pulse">Analyzing vector similarities...</p>
          </div>
        ) : error ? (
          <p className="text-xs text-rose-500">Failed to load similar tickets</p>
        ) : data.length === 0 ? (
          <p className="text-xs text-muted-foreground italic text-center py-2">No similar tickets found.</p>
        ) : (
          <div className="space-y-2.5">
            {data.map((ticket) => (
              <div 
                key={ticket.id} 
                className="flex flex-col gap-1.5 p-2 rounded-lg bg-secondary/10 border border-muted/50 hover:bg-secondary/35 transition-all group"
              >
                <div className="flex items-start justify-between gap-2">
                  <Link 
                    href={`/tickets/${ticket.id}`} 
                    target="_blank"
                    className="text-xs font-bold text-foreground hover:text-primary transition-colors flex-1 line-clamp-1 flex items-center gap-1"
                    title={ticket.title}
                  >
                    {ticket.title}
                    <ArrowUpRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-primary shrink-0" />
                  </Link>
                  <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-full border ${getScoreColor(ticket.similarity)}`}>
                    {ticket.similarity}% Match
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-muted-foreground font-mono">
                    #{ticket.id.substring(0, 8)}
                  </span>
                  <div className="flex items-center gap-1">
                    <span className="text-[9px] uppercase font-bold text-muted-foreground mr-1">
                      {ticket.status}
                    </span>
                    <CategoryBadge category={ticket.category} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
