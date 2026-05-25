'use client';

import React, { useState } from 'react';
import { Sparkles, Loader2, RefreshCw } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface AICategorizationBadgeProps {
  ticketId: string;
  currentCategory: string;
  ticketTitle: string;
  ticketDescription: string;
  className?: string;
}

export function AICategorizationBadge({
  ticketId,
  currentCategory,
  ticketTitle,
  ticketDescription,
  className,
}: AICategorizationBadgeProps) {
  const queryClient = useQueryClient();
  const [isHovered, setIsHovered] = useState(false);

  // Mutation to run AI categorization
  const categorizeMutation = useMutation({
    mutationFn: async () => {
      // 1. Get recommendation from Gemini endpoint
      const aiRes = await fetch('/api/ai/categorize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: ticketTitle, description: ticketDescription }),
      });

      if (!aiRes.ok) {
        throw new Error('Failed to run AI categorization');
      }

      const { category: suggestedCategory } = await aiRes.json();
      
      if (!suggestedCategory) {
        throw new Error('No category returned from AI');
      }

      // 2. If it differs or we want to verify, update the ticket
      if (suggestedCategory.toLowerCase() !== currentCategory.toLowerCase()) {
        const updateRes = await fetch(`/api/tickets/${ticketId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ category: suggestedCategory }),
        });

        if (!updateRes.ok) {
          throw new Error('Failed to update ticket category');
        }

        const updatedTicket = await updateRes.json();
        return { suggestedCategory, updated: true, updatedTicket };
      }

      return { suggestedCategory, updated: false };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['ticket', ticketId] });
      if (data.updated) {
        toast.success(`AI re-classified ticket as "${data.suggestedCategory}"!`, {
          icon: <Sparkles className="h-4 w-4 text-amber-500 fill-amber-500/10" />,
        });
      } else {
        toast.info(`AI verified that "${currentCategory}" is the optimal category.`);
      }
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Error running AI categorization.');
    },
  });

  const getCategoryStyle = (cat: string) => {
    switch (cat.toLowerCase()) {
      case 'bug report':
      case 'bug':
        return 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20';
      case 'billing':
        return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20';
      case 'technical':
        return 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20';
      case 'feature request':
      case 'feature':
        return 'bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20';
      default:
        return 'bg-secondary/40 text-muted-foreground border-transparent';
    }
  };

  const isLoading = categorizeMutation.isPending;

  return (
    <div
      className="relative inline-flex items-center"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <button
        onClick={() => !isLoading && categorizeMutation.mutate()}
        disabled={isLoading}
        className={cn(
          "inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold uppercase transition-all duration-300 gap-1.5 focus:outline-none focus:ring-2 focus:ring-amber-500/30 cursor-pointer select-none",
          getCategoryStyle(currentCategory),
          isLoading && "opacity-75 cursor-not-allowed",
          !isLoading && "hover:shadow-sm hover:-translate-y-px",
          className
        )}
        title="Click to run AI auto-categorization"
      >
        {isLoading ? (
          <Loader2 className="h-3 w-3 animate-spin text-current" />
        ) : (
          <Sparkles className="h-3 w-3 text-current fill-current/5" />
        )}
        <span>{currentCategory}</span>

        {/* Refresh icon overlay showing it can be triggered on hover */}
        {isHovered && !isLoading && (
          <span className="ml-0.5 border-l pl-1.5 border-current/20 flex items-center opacity-80 group-hover:opacity-100 transition-opacity">
            <RefreshCw className="h-3 w-3 animate-[spin_4s_infinite_linear]" />
          </span>
        )}
      </button>
    </div>
  );
}
