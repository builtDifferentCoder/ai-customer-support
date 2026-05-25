'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { 
  TrendingUp, 
  Download,
  Loader2,
  Smile,
  Clock,
  CheckCircle2,
  Users,
  Lock
} from 'lucide-react';
import { useAnalytics } from '@/hooks/useAnalytics';
import { useFeature } from '@/hooks/useFeature';
import Link from 'next/link';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';

export default function AnalyticsPage() {
  const { plan } = useFeature();
  const isFreePlan = plan === 'free';
  const [days, setDays] = useState<number>(30);
  const { 
    dailyVolume, 
    agentPerformance, 
    csatTrends, 
    exportToCSV, 
    isLoading: isQueryLoading,
    isRefetching 
  } = useAnalytics(days);

  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const isLoading = isQueryLoading || !isMounted;

  const getCsatColor = (score: number) => {
    if (score >= 4.5) return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20';
    if (score >= 3.8) return 'text-primary bg-primary/10 border-primary/20';
    return 'text-amber-500 bg-amber-500/10 border-amber-500/20';
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 relative">
      {/* Background sync loader indicator */}
      {isRefetching && (
        <div className="absolute top-0 right-0 flex items-center gap-1.5 text-xs text-primary font-medium bg-primary/5 px-2.5 py-1 rounded-full border border-primary/10 animate-pulse">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Refreshing metrics...
        </div>
      )}

      {/* Header Panel */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground">Analytics Hub</h2>
          <p className="text-muted-foreground">
            Track performance metrics, customer satisfaction trends, and agent response efficiencies.
          </p>
        </div>
        
        {/* Date Selector and CSV Exporter */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border bg-card p-1 shadow-sm">
            <button
              onClick={() => setDays(7)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${
                days === 7 
                  ? 'bg-primary text-primary-foreground shadow-sm' 
                  : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
              }`}
            >
              7 Days
            </button>
            <button
              onClick={() => setDays(30)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${
                days === 30 
                  ? 'bg-primary text-primary-foreground shadow-sm' 
                  : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
              }`}
            >
              30 Days
            </button>
            <button
              onClick={() => setDays(90)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${
                days === 90 
                  ? 'bg-primary text-primary-foreground shadow-sm' 
                  : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
              }`}
            >
              90 Days
            </button>
          </div>

          <Button 
            onClick={() => {
              if (isFreePlan) {
                toast.error("Exporting CSV is a Pro feature. Please upgrade your plan.");
                return;
              }
              exportToCSV();
            }}
            variant="outline" 
            size="sm" 
            className="gap-1.5 border-muted text-xs font-bold rounded-lg shadow-sm"
          >
            {isFreePlan ? <Lock className="h-4 w-4 text-amber-400" /> : <Download className="h-4 w-4" />}
            Export CSV
          </Button>
        </div>
      </div>

      <div className="relative animate-in fade-in duration-500">
        {isFreePlan && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-background/30 backdrop-blur-md rounded-2xl border border-muted/50 p-6 text-center animate-in fade-in duration-500 min-h-[480px]">
            <div className="max-w-md bg-card/90 border border-border p-8 rounded-2xl shadow-2xl space-y-6">
              <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto border border-primary/20 text-primary animate-bounce">
                <Lock className="h-6 w-6" />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-extrabold tracking-tight">Unlock Advanced Analytics</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Real-time ticket volume trends, customer satisfaction tracking, and detailed agent performance matrixes are exclusive to Pro and Business plans.
                </p>
              </div>
              <div className="bg-secondary/40 border rounded-xl p-3.5 text-left space-y-2">
                <h4 className="text-[10px] uppercase font-bold tracking-wider text-primary">Pro Plan Analytics include:</h4>
                <ul className="text-xs space-y-1.5 text-foreground/80">
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                    Interactive 30/90 days ticket volume trends
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                    Customer satisfaction (CSAT) trend graphs
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                    Agent performance workload comparison matrices
                  </li>
                </ul>
              </div>
              <Link href="/pricing" className="block">
                <Button className="w-full bg-primary hover:bg-primary/95 text-primary-foreground font-bold shadow-md rounded-lg py-5 text-sm gap-2">
                  Upgrade Workspace
                </Button>
              </Link>
            </div>
          </div>
        )}

        <div className={isFreePlan ? 'blur-[3px] pointer-events-none select-none' : ''}>
          {/* Primary Analytics Charts */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Support Volume Trend */}
            <Card className="border border-muted bg-card">
              <CardHeader>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  Ticket Volume Trends
                </CardTitle>
                <CardDescription>Daily ticket creation counts over the last {days} days</CardDescription>
              </CardHeader>
              <CardContent className="h-[280px]">
                {isLoading ? (
                  <div className="w-full h-full bg-muted/20 animate-pulse rounded-lg flex items-center justify-center">
                    <Loader2 className="h-8 w-8 text-primary animate-spin" />
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={dailyVolume} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="date" stroke="#94a3b8" fontSize={10} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} allowDecimals={false} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))', 
                          borderColor: 'rgba(255,255,255,0.1)', 
                          borderRadius: '8px'
                        }} 
                      />
                      <Line 
                        type="monotone" 
                        dataKey="count" 
                        stroke="var(--primary)" 
                        strokeWidth={3} 
                        dot={days <= 30 ? { r: 3, stroke: 'var(--primary)', strokeWidth: 1 } : false} 
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* CSAT Score Trend */}
            <Card className="border border-muted bg-card">
              <CardHeader>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Smile className="h-5 w-5 text-primary" />
                  Customer Satisfaction Trend (CSAT)
                </CardTitle>
                <CardDescription>Average CSAT percentage trend lines (target 90%+)</CardDescription>
              </CardHeader>
              <CardContent className="h-[280px]">
                {isLoading ? (
                  <div className="w-full h-full bg-muted/20 animate-pulse rounded-lg flex items-center justify-center">
                    <Loader2 className="h-8 w-8 text-primary animate-spin" />
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={csatTrends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="date" stroke="#94a3b8" fontSize={10} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} domain={[60, 100]} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))', 
                          borderColor: 'rgba(255,255,255,0.1)', 
                          borderRadius: '8px'
                        }} 
                      />
                      <Line 
                        type="monotone" 
                        dataKey="csat" 
                        stroke="#10b981" 
                        strokeWidth={3} 
                        dot={days <= 30 ? { r: 3, stroke: '#10b981', strokeWidth: 1 } : false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Team performance metrics grid */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Tickets resolved per agent */}
            <Card className="border border-muted bg-card">
              <CardHeader>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-primary" />
                  Tickets Resolved by Agent
                </CardTitle>
                <CardDescription>Compare resolved workload distributions across agents</CardDescription>
              </CardHeader>
              <CardContent className="h-[280px]">
                {isLoading ? (
                  <div className="w-full h-full bg-muted/20 animate-pulse rounded-lg flex items-center justify-center">
                    <Loader2 className="h-8 w-8 text-primary animate-spin" />
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={agentPerformance} margin={{ top: 10, right: 5, left: -25, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} allowDecimals={false} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))', 
                          borderColor: 'rgba(255,255,255,0.1)', 
                          borderRadius: '8px'
                        }} 
                      />
                      <Bar dataKey="resolved" fill="var(--primary)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* Avg Response Time by Agent */}
            <Card className="border border-muted bg-card">
              <CardHeader>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Clock className="h-5 w-5 text-primary" />
                  Average Response Time by Agent (Hours)
                </CardTitle>
                <CardDescription>First response times aggregated from agent message logs (lower is better)</CardDescription>
              </CardHeader>
              <CardContent className="h-[280px]">
                {isLoading ? (
                  <div className="w-full h-full bg-muted/20 animate-pulse rounded-lg flex items-center justify-center">
                    <Loader2 className="h-8 w-8 text-primary animate-spin" />
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={agentPerformance} margin={{ top: 10, right: 5, left: -25, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))', 
                          borderColor: 'rgba(255,255,255,0.1)', 
                          borderRadius: '8px'
                        }} 
                      />
                      <Bar dataKey="avgResponseTime" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Grid containing agent performance detail list */}
          <Card className="border border-muted bg-card">
            <CardHeader>
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                Agent Performance Detail Matrix
              </CardTitle>
              <CardDescription>Individual agent stats including resolution rates and customer ratings</CardDescription>
            </CardHeader>
            <CardContent className="pb-6">
              {isLoading ? (
                <div className="space-y-4">
                  {Array.from({ length: 3 }).map((_, idx) => (
                    <div key={idx} className="flex items-center gap-4 animate-pulse">
                      <div className="h-10 w-10 bg-muted rounded-full" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 w-32 bg-muted rounded" />
                        <div className="h-3.5 w-64 bg-muted rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr className="border-b text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider bg-secondary/20">
                        <th className="py-3 px-4 rounded-l-lg">Agent Name</th>
                        <th className="py-3 px-4">Resolved Workload</th>
                        <th className="py-3 px-4">Avg Response Time</th>
                        <th className="py-3 px-4 rounded-r-lg">Agent CSAT Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {agentPerformance.map((agent) => (
                        <tr key={agent.id} className="hover:bg-secondary/15 transition-colors">
                          {/* Name */}
                          <td className="py-3 px-4 font-semibold text-foreground flex items-center gap-2.5">
                            <div className="h-8 w-8 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center uppercase shrink-0">
                              {agent.name.substring(0, 2)}
                            </div>
                            {agent.name}
                          </td>

                          {/* Resolved workload */}
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-foreground">{agent.resolved} tickets</span>
                              <span className="text-xs text-muted-foreground">(last {days} days)</span>
                            </div>
                          </td>

                          {/* Avg Response Time */}
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <Clock className="h-4 w-4 text-blue-500 shrink-0" />
                              <span className="font-semibold text-foreground">{agent.avgResponseTime}h</span>
                            </div>
                          </td>

                          {/* Agent CSAT Rating */}
                          <td className="py-3 px-4">
                            <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold gap-1 ${getCsatColor(agent.avgCsat * 20)}`}>
                              <Smile className="h-3.5 w-3.5" />
                              {agent.avgCsat.toFixed(1)} / 5.0
                            </span>
                          </td>
                        </tr>
                      ))}
                      {agentPerformance.length === 0 && (
                        <tr>
                          <td colSpan={4} className="py-8 text-center text-muted-foreground">
                            No team metrics compiled for the current period.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
