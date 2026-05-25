'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { AlertOctagon, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  sectionName?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error in ErrorBoundary:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="flex flex-col items-center justify-center p-6 border border-rose-500/20 bg-rose-500/5 rounded-xl text-center space-y-4 max-w-lg mx-auto my-6 animate-in fade-in duration-300">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/10 text-rose-500">
            <AlertOctagon className="h-6 w-6" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-foreground">
              Something went wrong {this.props.sectionName ? `in ${this.props.sectionName}` : ''}
            </h3>
            <p className="text-xs text-muted-foreground max-w-sm leading-normal">
              An unexpected error occurred while loading this interface component.
            </p>
            {this.state.error && (
              <pre className="mt-2 p-2 bg-secondary/50 rounded text-[10px] text-rose-400 font-mono text-left overflow-auto max-h-[100px] max-w-full">
                {this.state.error.message}
              </pre>
            )}
          </div>
          <Button 
            onClick={this.handleReset} 
            size="sm" 
            variant="outline" 
            className="border-rose-500/20 hover:bg-rose-500/10 hover:text-rose-500 gap-1.5 text-xs font-semibold"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Try Again
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
