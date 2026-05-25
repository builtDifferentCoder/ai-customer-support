'use client';

import { useSession } from 'next-auth/react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Users, 
  Scale, 
  Ticket, 
  Loader2, 
  AlertCircle,
  Mail,
  Shield
} from 'lucide-react';
import { toast } from 'sonner';

interface UserType {
  id: string;
  email: string;
  name: string | null;
  role: string;
  createdAt: string;
}

interface TicketType {
  id: string;
  title: string;
  status: string;
  priority: string;
  assignedToUserId: string | null;
}

export default function TeamWorkloadPage() {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const isAdmin = (session?.user as { role?: string })?.role === 'admin';

  // 1. Fetch all agents/users
  const { data: users, isLoading: isUsersLoading, error: usersError } = useQuery<UserType[]>({
    queryKey: ['users-list'],
    queryFn: async () => {
      const res = await fetch('/api/users');
      if (!res.ok) throw new Error('Failed to load team users');
      return res.json();
    }
  });

  // 2. Fetch all tickets for workload calculation
  const { data: tickets, isLoading: isTicketsLoading, error: ticketsError } = useQuery<TicketType[]>({
    queryKey: ['tickets-workload'],
    queryFn: async () => {
      const res = await fetch('/api/tickets');
      if (!res.ok) throw new Error('Failed to load tickets');
      return res.json();
    }
  });

  // 3. Rebalance Workload mutation
  const rebalanceMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/tickets/rebalance', {
        method: 'POST',
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to rebalance workloads');
      }
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['tickets-workload'] });
      queryClient.invalidateQueries({ queryKey: ['tickets-all-stats'] });
      toast.success(data.message || `Workloads rebalanced successfully!`);
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Error rebalancing workloads.');
    }
  });

  const isLoading = isUsersLoading || isTicketsLoading;
  const hasError = usersError || ticketsError;

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh]">
        <Loader2 className="h-10 w-10 text-primary animate-spin mb-3" />
        <p className="text-sm text-muted-foreground font-semibold">Loading team statistics...</p>
      </div>
    );
  }

  if (hasError) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] text-destructive">
        <AlertCircle className="h-12 w-12 mb-3" />
        <h3 className="text-lg font-bold">Error Loading Team Data</h3>
        <p className="text-sm text-muted-foreground mt-1">
          {((usersError || ticketsError) as Error)?.message || 'Something went wrong.'}
        </p>
      </div>
    );
  }

  // Filter support team users (admin and agent roles)
  const teamMembers = (users || []).filter(u => u.role === 'admin' || u.role === 'agent');

  // Compute metrics per agent
  const agentStats = teamMembers.map(agent => {
    const agentTickets = (tickets || []).filter(t => t.assignedToUserId === agent.id);
    const activeCount = agentTickets.filter(t => t.status === 'open' || t.status === 'in-progress').length;
    const resolvedCount = agentTickets.filter(t => t.status === 'resolved').length;
    
    return {
      agent,
      activeCount,
      resolvedCount,
      totalCount: agentTickets.length
    };
  });

  const unassignedCount = (tickets || []).filter(t => !t.assignedToUserId && t.status !== 'resolved').length;
  const maxActiveWorkload = agentStats.reduce((max, stat) => Math.max(max, stat.activeCount), 1);

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-12">
      {/* Header and Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <Users className="h-8 w-8 text-primary" />
            Team Workload Management
          </h2>
          <p className="text-muted-foreground mt-1">
            Monitor agent ticket distribution, active caseloads, and rebalance queues.
          </p>
        </div>

        {isAdmin && (
          <div className="flex items-center gap-3">
            {unassignedCount > 0 && (
              <span className="text-xs bg-amber-500/10 text-amber-500 font-semibold border border-amber-500/20 px-2.5 py-1.5 rounded-lg animate-pulse">
                {unassignedCount} Unassigned Tickets
              </span>
            )}
            <Button
              onClick={() => rebalanceMutation.mutate()}
              disabled={rebalanceMutation.isPending || unassignedCount === 0}
              className="bg-primary hover:bg-primary/95 text-primary-foreground font-semibold gap-1.5 shadow-md shadow-primary/10 h-10 px-4 rounded-xl"
            >
              {rebalanceMutation.isPending ? (
                <Loader2 className="h-4.5 w-4.5 animate-spin" />
              ) : (
                <Scale className="h-4.5 w-4.5" />
              )}
              Rebalance Workload
            </Button>
          </div>
        )}
      </div>

      {/* Overview Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="border border-muted bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Support Staff</span>
            <div className="h-7 w-7 rounded-lg bg-primary/10 border border-primary/20 text-primary flex items-center justify-center">
              <Users className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            <span className="text-2xl font-extrabold text-foreground">{teamMembers.length}</span>
            <p className="text-[10px] text-muted-foreground mt-1">Active agents and admins</p>
          </CardContent>
        </Card>

        <Card className="border border-muted bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Unassigned Queue</span>
            <div className="h-7 w-7 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-center">
              <Ticket className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            <span className="text-2xl font-extrabold text-foreground">{unassignedCount}</span>
            <p className="text-[10px] text-muted-foreground mt-1">Tickets waiting for assignment</p>
          </CardContent>
        </Card>

        <Card className="border border-muted bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Max Workload</span>
            <div className="h-7 w-7 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-500 flex items-center justify-center">
              <Scale className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            <span className="text-2xl font-extrabold text-foreground">{maxActiveWorkload}</span>
            <p className="text-[10px] text-muted-foreground mt-1">Highest active ticket load on single agent</p>
          </CardContent>
        </Card>
      </div>

      {/* Agents Caseloads Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {agentStats.map(({ agent, activeCount, resolvedCount }) => {
          const loadPercentage = (activeCount / maxActiveWorkload) * 100;
          
          return (
            <Card key={agent.id} className="border border-muted bg-card overflow-hidden hover:shadow-md transition-shadow relative">
              <div className="absolute top-0 right-0 w-16 h-16 bg-primary/5 rounded-full blur-xl pointer-events-none" />
              
              <CardHeader className="pb-3 border-b">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm shrink-0">
                    {agent.name?.[0]?.toUpperCase() || 'A'}
                  </div>
                  <div className="min-w-0">
                    <CardTitle className="text-sm font-bold text-foreground truncate">{agent.name || 'Unnamed Agent'}</CardTitle>
                    <CardDescription className="text-xs text-muted-foreground truncate flex items-center gap-1">
                      <Mail className="h-3.5 w-3.5" />
                      {agent.email}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-5 space-y-4">
                {/* Stats Breakdown */}
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div className="bg-secondary/20 p-2.5 rounded-lg border">
                    <span className="text-lg font-bold text-foreground block">{activeCount}</span>
                    <span className="text-[9px] uppercase tracking-wider font-semibold text-muted-foreground">Active Cases</span>
                  </div>
                  <div className="bg-secondary/20 p-2.5 rounded-lg border">
                    <span className="text-lg font-bold text-foreground block">{resolvedCount}</span>
                    <span className="text-[9px] uppercase tracking-wider font-semibold text-muted-foreground">Resolved</span>
                  </div>
                </div>

                {/* Caseload Bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[10px] font-semibold text-muted-foreground">
                    <span>Caseload Stress</span>
                    <span className={activeCount === maxActiveWorkload ? "text-rose-500 font-bold" : "text-primary"}>
                      {activeCount} active
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-500 ${
                        activeCount === maxActiveWorkload && activeCount > 2
                          ? "bg-rose-500" 
                          : activeCount > 0 
                            ? "bg-primary" 
                            : "bg-muted"
                      }`}
                      style={{ width: `${loadPercentage}%` }} 
                    />
                  </div>
                </div>

                {/* Role badge and extra info */}
                <div className="flex items-center justify-between text-[10px] text-muted-foreground border-t pt-3">
                  <span className="flex items-center gap-1">
                    <Shield className="h-3.5 w-3.5 text-primary" />
                    <span className="font-semibold capitalize text-foreground">{agent.role}</span>
                  </span>
                  <span>Joined {new Date(agent.createdAt).toLocaleDateString()}</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
