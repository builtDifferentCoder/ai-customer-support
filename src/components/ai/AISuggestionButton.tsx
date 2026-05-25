'use client';

import React from 'react';
import { Sparkles, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface AISuggestionButtonProps {
  onClick: () => void;
  isLoading: boolean;
  disabled?: boolean;
  className?: string;
}

export function AISuggestionButton({
  onClick,
  isLoading,
  disabled,
  className,
}: AISuggestionButtonProps) {
  return (
    <Button
      type="button"
      onClick={onClick}
      disabled={isLoading || disabled}
      className={cn(
        "relative overflow-hidden group/ai transition-all duration-300 font-semibold rounded-xl text-xs px-4 h-9 shadow-md flex items-center justify-center gap-2",
        "bg-gradient-to-r from-amber-500/10 via-amber-600/15 to-orange-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/30 hover:border-amber-500/60 dark:hover:border-amber-400/80 hover:bg-gradient-to-r hover:from-amber-500/20 hover:to-orange-500/20 hover:shadow-amber-500/15 dark:hover:shadow-amber-400/10 dark:bg-card/40 backdrop-blur-md cursor-pointer",
        className
      )}
    >
      {/* Light sweep background animation */}
      <span className="absolute inset-0 w-[200%] h-full bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover/ai:animate-[shimmer_1.5s_infinite] pointer-events-none" />

      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin text-amber-500 dark:text-amber-400 shrink-0" />
      ) : (
        <Sparkles className="h-4 w-4 text-amber-500 dark:text-amber-400 fill-amber-500/10 group-hover/ai:scale-110 group-hover/ai:rotate-[15deg] transition-transform duration-300 shrink-0" />
      )}
      <span className="relative z-10">
        {isLoading ? 'Drafting Response...' : 'Generate AI Response'}
      </span>
    </Button>
  );
}
