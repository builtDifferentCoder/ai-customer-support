'use client';

import React from 'react';
import { Smile, Meh, Frown, Loader2, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SentimentIndicatorProps {
  sentiment?: 'positive' | 'neutral' | 'negative' | string;
  isAnalyzing: boolean;
  error?: boolean;
  reason?: string;
  className?: string;
}

export function SentimentIndicator({
  sentiment,
  isAnalyzing,
  error,
  reason,
  className,
}: SentimentIndicatorProps) {
  
  if (isAnalyzing) {
    return (
      <div className={cn("space-y-3 p-4 rounded-xl border border-dashed bg-secondary/15 animate-pulse", className)}>
        <div className="flex items-center gap-2">
          <Loader2 className="h-4 w-4 text-amber-500 animate-spin" />
          <span className="text-xs text-muted-foreground font-semibold">Running sentiment analysis...</span>
        </div>
        <div className="h-2 w-full bg-muted rounded-full" />
      </div>
    );
  }

  if (error || !sentiment) {
    return (
      <div className={cn("flex items-center gap-2 p-3 bg-muted/40 rounded-xl text-xs text-muted-foreground border border-border/60", className)}>
        <AlertTriangle className="h-4.5 w-4.5 text-amber-500 shrink-0" />
        <span>Sentiment classification unavailable.</span>
      </div>
    );
  }

  const normalized = sentiment.toLowerCase();
  
  // Choose config based on sentiment
  const config = {
    positive: {
      label: 'Positive',
      color: 'text-emerald-500 dark:text-emerald-400',
      bgColor: 'bg-emerald-500/10 border-emerald-500/20',
      icon: Smile,
      emoji: '😊',
      positionClass: 'left-[85%]',
      colorHex: 'currentColor',
    },
    negative: {
      label: 'Negative',
      color: 'text-rose-500 dark:text-rose-400',
      bgColor: 'bg-rose-500/10 border-rose-500/20',
      icon: Frown,
      emoji: '😢',
      positionClass: 'left-[15%]',
      colorHex: 'currentColor',
    },
    neutral: {
      label: 'Neutral',
      color: 'text-amber-500 dark:text-amber-400',
      bgColor: 'bg-amber-500/10 border-amber-500/20',
      icon: Meh,
      emoji: '😐',
      positionClass: 'left-[50%]',
      colorHex: 'currentColor',
    },
  }[normalized === 'positive' || normalized === 'negative' || normalized === 'neutral' ? normalized : 'neutral'];

  const IconComponent = config.icon;

  return (
    <div className={cn("space-y-4 p-4 rounded-xl border bg-card/50 dark:bg-card/30 backdrop-blur-sm shadow-sm transition-all duration-300", config.bgColor, className)}>
      {/* Header Info */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <IconComponent className={cn("h-5 w-5 animate-[bounce_3s_infinite_ease-in-out]", config.color)} />
          <div>
            <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider block leading-none">Customer Sentiment</span>
            <span className={cn("text-sm font-bold uppercase tracking-wider mt-1 block", config.color)}>
              {config.label} Tone
            </span>
          </div>
        </div>
        <span className="text-2xl leading-none select-none">{config.emoji}</span>
      </div>

      {/* Visual Slider Bar Gauge */}
      <div className="space-y-1.5 pt-1">
        <div className="h-2 w-full rounded-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-500 relative overflow-visible shadow-inner">
          {/* Slider needle with glow effect */}
          <div 
            className={cn(
              "absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4.5 h-4.5 rounded-full border-2 border-white dark:border-zinc-950 bg-background shadow-md flex items-center justify-center transition-all duration-1000 ease-out",
              config.positionClass
            )}
          >
            <div className={cn("w-2 h-2 rounded-full bg-current", config.color)} />
            <div className={cn("absolute -inset-1.5 rounded-full bg-current opacity-25 animate-ping", config.color)} />
          </div>
        </div>
        
        {/* Gauge Labels */}
        <div className="flex justify-between text-[9px] uppercase font-bold text-muted-foreground/60 tracking-wider px-1">
          <span>Negative</span>
          <span>Neutral</span>
          <span>Positive</span>
        </div>
      </div>

      {/* Explanation Quote */}
      {reason && (
        <div className="text-xs text-foreground/80 leading-relaxed border-t border-current/10 pt-2.5 italic">
          &ldquo;{reason}&rdquo;
        </div>
      )}
    </div>
  );
}
