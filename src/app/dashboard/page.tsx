'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button, buttonVariants } from '@/components/ui/button';
import { 
  Ticket, 
  Clock, 
  Smile, 
  CheckCircle2, 
  TrendingUp, 
  Sparkles, 
  ArrowRight,
  MessageSquare,
  Zap,
  Loader2
} from 'lucide-react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { useStats } from '@/hooks/useStats';
import { useAnalytics } from '@/hooks/useAnalytics';
import { NegativeSentimentAlert } from '@/components/ai/NegativeSentimentAlert';
import { SmartTicketList } from '@/components/tickets/SmartTicketList';
import { getDeterministicSentiment } from '@/lib/ai/sentiment-analysis';
import { useFeature } from '@/hooks/useFeature';
import { ShieldAlert } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';

export default function DashboardPage() {
  const { data: session } = useSession();
  const userName = session?.user?.name || 'Hamza';
  const [selectedSentimentFilter, setSelectedSentimentFilter] = useState<string>('all');
  const { ticketCountThisMonth, ticketsLimit, ticketUsagePercent, isNearingTicketLimit } = useFeature();

  const { stats, data: tickets, isLoading: isStatsLoading, isRefetching: isStatsRefetching } = useStats();
  const { 
    dailyVolume, 
    priorityDistribution, 
    categoryDistribution, 
    isLoading: isAnalyticsLoading 
  } = useAnalytics(7); // Last 7 days for the dashboard

  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const isLoading = isStatsLoading || isAnalyticsLoading || !isMounted;

  const currentUserId = (session?.user as { id?: string })?.id;
  const isAdmin = (session?.user as { role?: string })?.role === 'admin';

  // Filter tickets by sentiment
  const filteredTicketsForStats = tickets
    ? tickets.filter((t) => {
        if (selectedSentimentFilter === 'all') return true;
        return getDeterministicSentiment(t.id, t.title, t.description) === selectedSentimentFilter;
      })
    : [];


  // Workload by Agent aggregation
  const agentsWorkload: { name: string; count: number }[] = [];
  if (tickets) {
    const counts: { [key: string]: number } = {};
    filteredTicketsForStats.forEach((t) => {
      if (t.status === 'open' || t.status === 'in-progress') {
        const agentName = t.assignedTo?.name || 'Unassigned';
        counts[agentName] = (counts[agentName] || 0) + 1;
      }
    });
    Object.entries(counts).forEach(([name, count]) => {
      agentsWorkload.push({ name, count });
    });
    agentsWorkload.sort((a, b) => b.count - a.count);
  }
  const maxWorkload = agentsWorkload.reduce((max, a) => Math.max(max, a.count), 1);

  // Colors mapping for charts to match PinkSupport aesthetics
  const PRIORITY_COLORS: { [key: string]: string } = {
    High: '#f43f5e',   // Rose
    Medium: '#ec4899', // Primary Pink
    Low: '#94a3b8'     // Slate/Gray
  };

  const CATEGORY_COLORS: { [key: string]: string } = {
    'Billing': '#10b981',          // Emerald
    'Technical': '#3b82f6',        // Blue
    'Feature Request': '#8b5cf6',  // Purple
    'Bug Report': '#f43f5e',       // Rose
    'Feature': '#8b5cf6',          // Purple
    'Account': '#f59e0b',          // Amber
    'Other': '#94a3b8'             // Slate
  };

  const SENTIMENT_COLORS: { [key: string]: string } = {
    Positive: '#10b981', // Emerald
    Neutral: '#f59e0b',  // Amber
    Negative: '#f43f5e'  // Rose
  };

  // Calculate Sentiment Distribution from all tickets
  let positiveCount = 0;
  let neutralCount = 0;
  let negativeCount = 0;

  if (tickets) {
    tickets.forEach((t) => {
      const s = getDeterministicSentiment(t.id, t.title, t.description);
      if (s === 'positive') positiveCount++;
      else if (s === 'negative') negativeCount++;
      else neutralCount++;
    });
  }

  const sentimentDistribution = [
    { name: 'Positive', value: positiveCount },
    { name: 'Neutral', value: neutralCount },
    { name: 'Negative', value: negativeCount }
  ];

  // Dynamic filtered counts for cards
  const openTicketsCount = filteredTicketsForStats.filter(
    (t) => t.status === 'open' || t.status === 'in-progress'
  ).length;

  const unassignedTicketsCount = filteredTicketsForStats.filter(
    (t) => !t.assignedToUserId && t.status !== 'resolved'
  ).length;

  const todayStr = new Date().toDateString();
  const resolvedTodayCount = filteredTicketsForStats.filter(
    (t) => t.status === 'resolved' && new Date(t.createdAt).toDateString() === todayStr
  ).length;

  const mockActivities = [
    { id: 1, type: 'resolution', message: 'AI resolved billing query for client #4029', time: '5m ago' },
    { id: 2, type: 'assignment', message: 'Ticket #3911 assigned to Support Lead (High priority)', time: '14m ago' },
    { id: 3, type: 'feedback', message: 'Customer rated response on ticket #3890 with 5 stars', time: '32m ago' },
    { id: 4, type: 'intake', message: 'New ticket: "API error 500 when creating draft" from Sarah Connor', time: '1h ago' },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-500 relative">
      {/* Background sync loader indicator */}
      {isStatsRefetching && (
        <div className="absolute top-0 right-0 flex items-center gap-1.5 text-xs text-primary font-medium bg-primary/5 px-2.5 py-1 rounded-full border border-primary/10 animate-pulse">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Updating live feed...
        </div>
      )}

      {/* Usage Gating Banner Alert */}
      {isNearingTicketLimit && (
        <div className={`relative overflow-hidden rounded-xl border p-4 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-in fade-in slide-in-from-top-4 duration-500 ${
          ticketUsagePercent >= 100 
            ? 'border-rose-500/30 bg-rose-500/5 text-rose-800 dark:text-rose-400' 
            : 'border-amber-500/30 bg-amber-500/5 text-amber-800 dark:text-amber-400'
        }`}>
          <div className="flex items-start gap-3">
            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
              ticketUsagePercent >= 100 
                ? 'border-rose-500/30 bg-rose-500/10 text-rose-500' 
                : 'border-amber-500/30 bg-amber-500/10 text-amber-500'
            }`}>
              <ShieldAlert className={`h-5 w-5 ${ticketUsagePercent >= 100 ? 'animate-bounce' : 'animate-pulse'}`} />
            </div>
            <div>
              <h4 className="text-xs font-extrabold uppercase tracking-wider">
                {ticketUsagePercent >= 100 ? 'Monthly Ticket Limit Exceeded' : 'Approaching Ticket Capacity'}
              </h4>
              <p className="text-xs opacity-90 mt-1 leading-relaxed">
                {ticketUsagePercent >= 100 
                  ? 'Your workspace has reached its ticket capacity for this month. Ticket creation is temporarily locked.'
                  : `You have consumed ${ticketCountThisMonth} of your ${ticketsLimit} monthly tickets (${ticketUsagePercent}%). Upgrade your plan to prevent service interruption.`}
              </p>
            </div>
          </div>
          <Link href="/pricing" className="shrink-0 w-full sm:w-auto">
            <Button 
              size="sm" 
              className={`text-xs font-bold h-8.5 rounded-lg shadow-sm w-full sm:w-auto ${
                ticketUsagePercent >= 100 
                  ? 'bg-rose-600 hover:bg-rose-500 text-white' 
                  : 'bg-amber-600 hover:bg-amber-500 text-white'
              }`}
            >
              Upgrade Now
            </Button>
          </Link>
        </div>
      )}

      {/* Negative Sentiment Alert banner */}
      <NegativeSentimentAlert />

      {/* Header section with greetings */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mt-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground">Welcome back, {userName}</h2>
          <p className="text-muted-foreground">
            Here is what is happening with your customer support agents and tickets today.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Sentiment Filter Dropdown */}
          <div className="flex flex-col gap-1 shrink-0">
            <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-wide pl-1">Autopilot Tone</span>
            <select
              value={selectedSentimentFilter}
              onChange={(e) => setSelectedSentimentFilter(e.target.value)}
              className="h-8 rounded-lg border border-input bg-card px-2.5 py-1 text-xs text-foreground focus-visible:ring-primary/50 outline-none cursor-pointer"
            >
              <option value="all" className="bg-background dark:bg-zinc-900 text-foreground">All Sentiments</option>
              <option value="positive" className="bg-background dark:bg-zinc-900 text-foreground">Positive</option>
              <option value="neutral" className="bg-background dark:bg-zinc-900 text-foreground">Neutral</option>
              <option value="negative" className="bg-background dark:bg-zinc-900 text-foreground">Negative</option>
            </select>
          </div>

          <Link href="/tickets" className={buttonVariants({ variant: "outline", size: "sm" })}>
            View Tickets
          </Link>
          <Link href="/analytics">
            <Button size="sm" className="bg-primary hover:bg-primary/95 text-primary-foreground gap-1.5 shadow-sm">
              <Sparkles className="h-4.5 w-4.5" />
              Analytics
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats Cards Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {isLoading ? (
          // Loading Skeletons for cards
          Array.from({ length: 6 }).map((_, idx) => (
            <Card key={idx} className="overflow-hidden border border-muted bg-card animate-pulse">
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <div className="h-4 w-24 bg-muted rounded" />
                <div className="h-8 w-8 bg-muted rounded-lg" />
              </CardHeader>
              <CardContent className="pt-2 space-y-3">
                <div className="h-8 w-16 bg-muted rounded" />
                <div className="h-3 w-32 bg-muted rounded" />
              </CardContent>
            </Card>
          ))
        ) : (
          <>
            {/* Open Tickets Card */}
            <Card className="overflow-hidden border border-muted bg-card hover:shadow-md transition-shadow duration-200">
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Open Tickets</span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border text-primary bg-primary/10 border-primary/20">
                  <Ticket className="h-4.5 w-4.5" />
                </div>
              </CardHeader>
              <CardContent className="pt-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-3xl font-extrabold tracking-tight text-foreground">{openTicketsCount}</span>
                  <span className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    Active
                  </span>
                </div>
                <p className="mt-1 text-[10px] text-muted-foreground">Awaiting response</p>
              </CardContent>
            </Card>

            {/* Unassigned Tickets Card */}
            <Card className="overflow-hidden border border-muted bg-card hover:shadow-md transition-shadow duration-200">
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Unassigned</span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border text-amber-500 bg-amber-500/10 border-amber-500/20">
                  <Zap className="h-4.5 w-4.5" />
                </div>
              </CardHeader>
              <CardContent className="pt-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-3xl font-extrabold tracking-tight text-foreground">{unassignedTicketsCount}</span>
                  {stats.unassignedTickets > 0 ? (
                    <span className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold bg-rose-500/10 text-rose-600 dark:text-rose-400 animate-pulse">
                      Pending
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                      Clear
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[10px] text-muted-foreground">Ready to claim</p>
              </CardContent>
            </Card>

            {/* Response Time Card */}
            <Card className="overflow-hidden border border-muted bg-card hover:shadow-md transition-shadow duration-200">
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Avg Response</span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border text-emerald-500 bg-emerald-500/10 border-emerald-500/20">
                  <Clock className="h-4.5 w-4.5" />
                </div>
              </CardHeader>
              <CardContent className="pt-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-3xl font-extrabold tracking-tight text-foreground">{stats.avgResponseTime}</span>
                  <span className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    Optimal
                  </span>
                </div>
                <p className="mt-1 text-[10px] text-muted-foreground">Across active</p>
              </CardContent>
            </Card>

            {/* Avg Resolution Time Card */}
            <Card className="overflow-hidden border border-muted bg-card hover:shadow-md transition-shadow duration-200">
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Avg Resolve</span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border text-purple-500 bg-purple-500/10 border-purple-500/20">
                  <CheckCircle2 className="h-4.5 w-4.5" />
                </div>
              </CardHeader>
              <CardContent className="pt-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-3xl font-extrabold tracking-tight text-foreground">{stats.avgResolutionTime}</span>
                  <span className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold bg-purple-500/10 text-purple-600 dark:text-purple-400">
                    Close Rate
                  </span>
                </div>
                <p className="mt-1 text-[10px] text-muted-foreground">Time to resolve</p>
              </CardContent>
            </Card>

            {/* CSAT Score Card */}
            <Card className="overflow-hidden border border-muted bg-card hover:shadow-md transition-shadow duration-200">
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Satisfaction</span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border text-rose-500 bg-rose-500/10 border-rose-500/20">
                  <Smile className="h-4.5 w-4.5" />
                </div>
              </CardHeader>
              <CardContent className="pt-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-3xl font-extrabold tracking-tight text-foreground">{stats.csatScore}</span>
                  <span className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    Target 90%
                  </span>
                </div>
                <p className="mt-1 text-[10px] text-muted-foreground">Based on ratings</p>
              </CardContent>
            </Card>

            {/* Resolved Today Card */}
            <Card className="overflow-hidden border border-muted bg-card hover:shadow-md transition-shadow duration-200">
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Resolved Today</span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border text-blue-500 bg-blue-500/10 border-blue-500/20">
                  <CheckCircle2 className="h-4.5 w-4.5" />
                </div>
              </CardHeader>
              <CardContent className="pt-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-3xl font-extrabold tracking-tight text-foreground">{resolvedTodayCount}</span>
                  <span className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400">
                    Goal
                  </span>
                </div>
                <p className="mt-1 text-[10px] text-muted-foreground">Closed cases today</p>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {/* Visual Analytics Charts Section */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Ticket Volume Line Chart */}
        <Card className="border border-muted bg-card lg:col-span-8">
          <CardHeader>
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              Ticket Volume Trends (Last 7 Days)
            </CardTitle>
            <CardDescription>Daily ticket frequency matching creation log timestamps</CardDescription>
          </CardHeader>
          <CardContent className="h-[280px]">
            {isLoading ? (
              <div className="w-full h-full bg-muted/20 animate-pulse rounded-lg flex items-center justify-center">
                <Loader2 className="h-8 w-8 text-primary animate-spin" />
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dailyVolume} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} allowDecimals={false} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      borderColor: 'rgba(255,255,255,0.1)', 
                      borderRadius: '8px',
                      color: 'hsl(var(--foreground))'
                    }} 
                  />
                  <Line 
                    type="monotone" 
                    dataKey="count" 
                    stroke="var(--primary)" 
                    strokeWidth={3} 
                    dot={{ r: 4, stroke: 'var(--primary)', strokeWidth: 2 }} 
                    activeDot={{ r: 6 }} 
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Priority breakdown bar chart */}
        <Card className="border border-muted bg-card lg:col-span-4">
          <CardHeader>
            <CardTitle className="text-base font-bold">Tickets by Priority</CardTitle>
            <CardDescription>Task load categorized by SLA urgency</CardDescription>
          </CardHeader>
          <CardContent className="h-[280px]">
            {isLoading ? (
              <div className="w-full h-full bg-muted/20 animate-pulse rounded-lg flex items-center justify-center">
                <Loader2 className="h-8 w-8 text-primary animate-spin" />
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={priorityDistribution} margin={{ top: 10, right: 5, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} allowDecimals={false} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      borderColor: 'rgba(255,255,255,0.1)', 
                      borderRadius: '8px'
                    }} 
                  />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                    {priorityDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={PRIORITY_COLORS[entry.name] || '#ec4899'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Category distribution donut chart */}
        <Card className="border border-muted bg-card lg:col-span-4">
          <CardHeader>
            <CardTitle className="text-base font-bold">Tickets by Category</CardTitle>
            <CardDescription>Topic distributions across active queues</CardDescription>
          </CardHeader>
          <CardContent className="h-[280px] flex items-center justify-center">
            {isLoading ? (
              <div className="w-full h-full bg-muted/20 animate-pulse rounded-lg flex items-center justify-center">
                <Loader2 className="h-8 w-8 text-primary animate-spin" />
              </div>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-4">
                <div className="w-full h-[180px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryDistribution}
                        innerRadius={45}
                        outerRadius={65}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {categoryDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={CATEGORY_COLORS[entry.name] || '#ec4899'} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))', 
                          borderColor: 'rgba(255,255,255,0.1)', 
                          borderRadius: '8px'
                        }} 
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 text-[11px] max-h-[60px] overflow-y-auto w-full">
                  {categoryDistribution.map((entry) => (
                    <div key={entry.name} className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: CATEGORY_COLORS[entry.name] }} />
                      <span className="font-semibold text-foreground/80">{entry.name}:</span>
                      <span className="font-bold text-foreground">{entry.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Sentiment distribution donut chart */}
        <Card className="border border-muted bg-card lg:col-span-4">
          <CardHeader>
            <CardTitle className="text-base font-bold">Tickets by Sentiment</CardTitle>
            <CardDescription>Tone classifications analyzed by Gemini</CardDescription>
          </CardHeader>
          <CardContent className="h-[280px] flex items-center justify-center">
            {isLoading ? (
              <div className="w-full h-full bg-muted/20 animate-pulse rounded-lg flex items-center justify-center">
                <Loader2 className="h-8 w-8 text-primary animate-spin" />
              </div>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-4">
                <div className="w-full h-[180px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={sentimentDistribution}
                        innerRadius={45}
                        outerRadius={65}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {sentimentDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={SENTIMENT_COLORS[entry.name] || '#ec4899'} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))', 
                          borderColor: 'rgba(255,255,255,0.1)', 
                          borderRadius: '8px'
                        }} 
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 text-[11px] w-full">
                  {sentimentDistribution.map((entry) => (
                    <div key={entry.name} className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: SENTIMENT_COLORS[entry.name] }} />
                      <span className="font-semibold text-foreground/80">{entry.name}:</span>
                      <span className="font-bold text-foreground">{entry.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Live feed & AI deflection statistics */}
        <Card className="border border-muted bg-card lg:col-span-4">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Zap className="h-4.5 w-4.5 text-primary fill-primary/10" />
                AI Autopilot deflection
              </CardTitle>
            </div>
            <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse shrink-0" title="Active" />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-2 rounded-lg bg-secondary/30 p-2.5 border border-muted/50 text-center">
              <div className="flex flex-col">
                <span className="text-lg font-bold text-foreground">82%</span>
                <span className="text-[9px] text-muted-foreground font-medium uppercase mt-0.5">Deflected</span>
              </div>
              <div className="flex flex-col border-x">
                <span className="text-lg font-bold text-foreground">1.5m</span>
                <span className="text-[9px] text-muted-foreground font-medium uppercase mt-0.5">Time</span>
              </div>
              <div className="flex flex-col">
                <span className="text-lg font-bold text-foreground">42</span>
                <span className="text-[9px] text-muted-foreground font-medium uppercase mt-0.5">Resolved</span>
              </div>
            </div>

            <div className="space-y-3 pt-1">
              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px] font-medium">
                  <span>Reset & Account</span>
                  <span className="text-primary font-semibold">92%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
                  <div className="h-full bg-primary rounded-full" style={{ width: '92%' }} />
                </div>
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px] font-medium">
                  <span>Refund & Billing</span>
                  <span className="text-primary font-semibold">78%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
                  <div className="h-full bg-primary rounded-full" style={{ width: '78%' }} />
                </div>
              </div>
            </div>

            {/* Monthly Ticket Usage Progress Meter */}
            <div className="border-t border-muted/50 pt-4 mt-2 space-y-2">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-foreground flex items-center gap-1.5">
                  <Ticket className="h-3.5 w-3.5 text-primary" />
                  Monthly Ticket Usage
                </span>
                <span className="text-primary">{ticketCountThisMonth} / {ticketsLimit === Infinity ? '∞' : ticketsLimit}</span>
              </div>
              <div className="h-2 w-full rounded-full bg-secondary overflow-hidden relative">
                <div 
                  className={`h-full rounded-full transition-all duration-500 ${
                    ticketUsagePercent >= 100 
                      ? 'bg-rose-500 animate-pulse' 
                      : ticketUsagePercent >= 80 
                      ? 'bg-amber-500' 
                      : 'bg-primary'
                  }`}
                  style={{ width: `${ticketsLimit === Infinity ? 0 : ticketUsagePercent}%` }} 
                />
              </div>
              {ticketsLimit !== Infinity && (
                <div className="flex justify-between text-[10px] text-muted-foreground font-semibold">
                  <span>{ticketUsagePercent}% used</span>
                  <span>{Math.max(0, ticketsLimit - ticketCountThisMonth)} remaining</span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Agent Workspace and Workload Breakdown */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Smart prioritized queue list */}
        <Card className="border border-muted bg-card lg:col-span-6 flex flex-col min-h-[300px]">
          <CardHeader>
            <CardTitle className="text-base font-bold flex items-center gap-2 text-foreground">
              <Ticket className="h-5 w-5 text-primary" />
              Smart Prioritized Queue
            </CardTitle>
            <CardDescription>Urgency-prioritized and sentiment-analyzed tickets</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto px-6 pb-6">
            <SmartTicketList currentUserId={currentUserId} isAdmin={isAdmin} />
          </CardContent>
        </Card>

        {/* Workload by Agent Card */}
        <Card className="border border-muted bg-card lg:col-span-6 flex flex-col min-h-[300px]">
          <CardHeader>
            <CardTitle className="text-base font-bold flex items-center gap-2 text-foreground">
              <Clock className="h-5 w-5 text-primary" />
              Workload by Agent
            </CardTitle>
            <CardDescription>Active ticket load breakdown across all team members</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto px-6 pb-6">
            {agentsWorkload.length > 0 ? (
              <div className="space-y-4 max-h-[220px] overflow-y-auto pr-1">
                {agentsWorkload.map((agent) => (
                  <div key={agent.name} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-foreground">{agent.name}</span>
                      <span className="text-primary">{agent.count} active</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
                      <div 
                        className="h-full bg-primary rounded-full transition-all duration-500" 
                        style={{ width: `${(agent.count / maxWorkload) * 100}%` }} 
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-[200px] text-muted-foreground text-center">
                <Ticket className="h-8 w-8 mb-2 opacity-50 text-foreground" />
                <p className="text-xs text-foreground">No active agent workloads to show.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Activity Feed and secondary stats */}
      <div className="grid gap-6 md:grid-cols-12">
        <Card className="border border-muted bg-card md:col-span-12">
          <CardHeader>
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-primary" />
              Live Activity Feed
            </CardTitle>
            <CardDescription>
              Recent events, customer registrations, and agent assignments
            </CardDescription>
          </CardHeader>
          <CardContent className="px-6 pb-6">
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-4 relative before:absolute before:inset-y-0 before:left-3.5 before:w-0.5 before:bg-muted">
                {mockActivities.slice(0, 2).map((act) => (
                  <div key={act.id} className="relative pl-8 text-sm group">
                    <div className={`absolute left-2.5 top-1.5 h-2.5 w-2.5 rounded-full border bg-background group-hover:scale-110 transition-transform ${
                      act.type === 'resolution' 
                        ? 'border-emerald-500' 
                        : 'border-primary'
                    }`} />
                    <div className="flex flex-col">
                      <p className="text-foreground font-medium leading-normal">{act.message}</p>
                      <span className="text-[10px] text-muted-foreground mt-0.5">{act.time}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="space-y-4 relative before:absolute before:inset-y-0 before:left-3.5 before:w-0.5 before:bg-muted">
                {mockActivities.slice(2).map((act) => (
                  <div key={act.id} className="relative pl-8 text-sm group">
                    <div className={`absolute left-2.5 top-1.5 h-2.5 w-2.5 rounded-full border bg-background group-hover:scale-110 transition-transform ${
                      act.type === 'feedback' 
                        ? 'border-rose-500' 
                        : 'border-blue-500'
                    }`} />
                    <div className="flex flex-col">
                      <p className="text-foreground font-medium leading-normal">{act.message}</p>
                      <span className="text-[10px] text-muted-foreground mt-0.5">{act.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            <Link 
              href="/tickets" 
              className={buttonVariants({ 
                variant: "ghost", 
                size: "sm", 
                className: "w-full mt-6 text-xs hover:bg-secondary text-primary font-semibold gap-1 justify-center" 
              })}
            >
              View all tickets & activity
              <ArrowRight className="h-3 w-3" />
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
