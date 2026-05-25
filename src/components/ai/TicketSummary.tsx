'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Sparkles, RefreshCw, Copy, Check, FileText } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface TicketSummaryProps {
  ticketId: string;
}

export function TicketSummary({ ticketId }: TicketSummaryProps) {
  const [copied, setCopied] = React.useState(false);

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ['ticket-summary', ticketId],
    queryFn: async () => {
      const res = await fetch('/api/ai/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticketId }),
      });
      if (!res.ok) throw new Error('Failed to generate summary');
      const json = await res.json();
      return json.summary as string;
    },
    refetchOnWindowFocus: false,
    staleTime: 60000, // 1 minute cache
  });

  const handleCopy = () => {
    if (!data) return;
    // Strip markdown bolding for plain clipboard text
    const plainText = data.replace(/\*\*/g, '');
    navigator.clipboard.writeText(plainText);
    setCopied(true);
    toast.success('Summary copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card className="border border-muted bg-card overflow-hidden hover:shadow-md transition-shadow duration-200">
      <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
        <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
          <FileText className="h-4 w-4 text-primary" />
          AI Ticket Summary
        </CardTitle>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 rounded-lg text-muted-foreground hover:text-primary hover:bg-secondary cursor-pointer"
          onClick={() => refetch()}
          disabled={isLoading || isFetching}
          title="Regenerate Summary"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
        </Button>
      </CardHeader>
      <CardContent className="pt-2">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-6 space-y-2">
            <Sparkles className="h-5 w-5 text-primary animate-pulse" />
            <p className="text-[10px] text-muted-foreground">Summarizing ticket context...</p>
          </div>
        ) : error ? (
          <p className="text-xs text-rose-500">Failed to load summary</p>
        ) : (
          <div className="space-y-3">
            <div className="text-xs text-foreground/90 space-y-1.5 leading-relaxed bg-primary/5 p-3 rounded-lg border border-primary/10">
              {data ? (
                data.split('\n').map((line, idx) => {
                  const cleaned = line.replace(/^[•*\-\s]+/, '').trim();
                  if (!cleaned) return null;
                  
                  // Simple parser for **bold** text in bullets
                  const parts = cleaned.split('**');
                  return (
                    <div key={idx} className="flex items-start gap-1.5">
                      <span className="text-primary mt-1 font-bold shrink-0">•</span>
                      <span>
                        {parts.map((part, pidx) => 
                          pidx % 2 === 1 ? <strong key={pidx} className="font-bold text-foreground">{part}</strong> : part
                        )}
                      </span>
                    </div>
                  );
                })
              ) : (
                <p className="text-muted-foreground italic">No summary available.</p>
              )}
            </div>
            
            {data && (
              <div className="flex justify-end">
                <Button
                  variant="ghost"
                  size="xs"
                  className="h-6 text-[10px] font-bold text-muted-foreground hover:text-primary gap-1"
                  onClick={handleCopy}
                >
                  {copied ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-500" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Copy Summary
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
