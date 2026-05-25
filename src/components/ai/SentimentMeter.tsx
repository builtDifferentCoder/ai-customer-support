'use client';

import React from 'react';
import { Smile, Meh, Frown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SentimentMeterProps {
  sentiment: 'positive' | 'neutral' | 'negative' | string;
  className?: string;
  showText?: boolean;
}

export function SentimentMeter({
  sentiment,
  className,
  showText = true,
}: SentimentMeterProps) {
  const normalized = sentiment?.toLowerCase() || 'neutral';

  const config = {
    positive: {
      color: 'text-emerald-500 dark:text-emerald-400',
      bgColor: 'bg-emerald-500/10 border-emerald-500/20',
      progressBg: 'bg-emerald-500/20',
      fillClass: 'w-[85%] bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]',
      icon: Smile,
      label: 'Positive',
    },
    negative: {
      color: 'text-rose-500 dark:text-rose-400',
      bgColor: 'bg-rose-500/10 border-rose-500/20',
      progressBg: 'bg-rose-500/20',
      fillClass: 'w-[20%] bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.5)] animate-pulse',
      icon: Frown,
      label: 'Negative',
    },
    neutral: {
      color: 'text-amber-500 dark:text-amber-400',
      bgColor: 'bg-amber-500/10 border-amber-500/20',
      progressBg: 'bg-amber-500/20',
      fillClass: 'w-[50%] bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]',
      icon: Meh,
      label: 'Neutral',
    },
  }[normalized === 'positive' || normalized === 'negative' || normalized === 'neutral' ? normalized : 'neutral'];

  const IconComponent = config.icon;

  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 px-2.5 py-1 rounded-xl border text-xs font-semibold select-none transition-all duration-300 hover:shadow-sm",
        config.bgColor,
        className
      )}
      title={`Customer sentiment classified as: ${config.label}`}
    >
      <IconComponent className={cn("h-4 w-4 shrink-0 transition-transform duration-300 hover:scale-115", config.color)} />
      
      {/* Compact progress bar */}
      <div className={cn("w-10 h-1.5 rounded-full overflow-hidden shrink-0", config.progressBg)}>
        <div className={cn("h-full rounded-full transition-all duration-1000 ease-out", config.fillClass)} />
      </div>

      {showText && (
        <span className={cn("font-bold tracking-wide uppercase text-[9px]", config.color)}>
          {config.label}
        </span>
      )}
    </div>
  );
}
