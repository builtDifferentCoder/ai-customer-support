'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTickets } from '@/hooks/useTickets';
import { 
  Table, 
  TableHeader, 
  TableBody, 
  TableRow, 
  TableHead, 
  TableCell 
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, CardDescription } from '@/components/ui/card';
import { 
  Search, 
  Plus, 
  ExternalLink,
  X,
  AlertCircle,
  Loader2,
  UserCheck,
  UserX,
  CheckCircle,
  ShieldAlert
} from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { CategoryBadge } from '@/components/ui/CategoryBadge';
import { useFeature } from '@/hooks/useFeature';

interface User {
  id: string;
  email: string;
  name: string | null;
  role: string;
}

export default function TicketsPage() {
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const { isOverTicketLimit, ticketCountThisMonth, ticketsLimit } = useFeature();
  const currentUserId = (session?.user as { id?: string })?.id;
  const currentUserRole = (session?.user as { role?: string })?.role || 'agent';
  const isAdmin = currentUserRole === 'admin';

  // Filters State
  const [search, setSearch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedPriority, setSelectedPriority] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedAssignment, setSelectedAssignment] = useState<string>('all'); // 'all' | 'my' | 'unassigned'

  // Modals State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [isResolveModalOpen, setIsResolveModalOpen] = useState(false);
  const [isBulkResolveModalOpen, setIsBulkResolveModalOpen] = useState(false);

  // Active Target for Single Mutations
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);

  // Bulk Selection State
  const [selectedTicketIds, setSelectedTicketIds] = useState<string[]>([]);

  // Create Ticket Form State
  const [formTitle, setFormTitle] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formCategory, setFormCategory] = useState('auto');
  const [formPriority, setFormPriority] = useState('medium');
  const [formDescription, setFormDescription] = useState('');
  const [formError, setFormError] = useState('');

  // Single Action Form State
  const [resolutionText, setResolutionText] = useState('');
  const [bulkResolutionText, setBulkResolutionText] = useState('');

  // Agent Search State inside Assignment Modal
  const [agentSearch, setAgentSearch] = useState('');

  // Fetch Tickets
  const { tickets: filteredTickets, rawTickets, isLoading, error } = useTickets({
    status: selectedStatus,
    priority: selectedPriority,
    category: selectedCategory,
    search: search,
    assignment: selectedAssignment,
  });

  // Fetch Users/Agents for Assignment Modal
  const { data: users = [], isLoading: isUsersLoading } = useQuery<User[]>({
    queryKey: ['users'],
    queryFn: async () => {
      const res = await fetch('/api/users');
      if (!res.ok) throw new Error('Failed to fetch team directory');
      return res.json();
    },
    enabled: isAssignModalOpen,
  });

  const agents = users.filter((u) => u.role === 'agent' || u.role === 'admin');

  // Compute workloads (active open tickets count) client-side
  const workloads = rawTickets.reduce((acc, ticket) => {
    if (ticket.assignedToUserId && ticket.status !== 'resolved') {
      acc[ticket.assignedToUserId] = (acc[ticket.assignedToUserId] || 0) + 1;
    }
    return acc;
  }, {} as Record<string, number>);

  // 1. Create Ticket Mutation
  const createMutation = useMutation({
    mutationFn: async (newTicket: {
      title: string;
      customerEmail: string;
      category: string;
      priority: string;
      description: string;
    }) => {
      const url = newTicket.category === 'auto' ? '/api/tickets/with-ai' : '/api/tickets';
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newTicket),
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to create ticket');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      toast.success('Support ticket created successfully!');
      setFormTitle('');
      setFormEmail('');
      setFormCategory('auto');
      setFormPriority('medium');
      setFormDescription('');
      setFormError('');
      setIsCreateModalOpen(false);
    },
    onError: (err: Error) => {
      setFormError(err.message);
    }
  });

  // 2. Assign Ticket Mutation
  const assignMutation = useMutation({
    mutationFn: async ({ ticketId, userId }: { ticketId: string; userId: string | null }) => {
      const res = await fetch(`/api/tickets/${ticketId}/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to assign ticket');
      }
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      if (variables.userId) {
        toast.success('Ticket successfully assigned!');
      } else {
        toast.success('Ticket successfully unassigned.');
      }
      setIsAssignModalOpen(false);
      setActiveTicketId(null);
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Error assigning ticket.');
    }
  });

  // 3. Resolve Ticket Mutation
  const resolveMutation = useMutation({
    mutationFn: async ({ ticketId, resolution }: { ticketId: string; resolution: string }) => {
      const res = await fetch(`/api/tickets/${ticketId}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resolution }),
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to resolve ticket');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      toast.success('Ticket resolved successfully!');
      setIsResolveModalOpen(false);
      setResolutionText('');
      setActiveTicketId(null);
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Error resolving ticket.');
    }
  });

  // 4. Bulk Mutation (Assign or Resolve)
  const bulkMutation = useMutation({
    mutationFn: async (payload: {
      ticketIds: string[];
      action: 'assign' | 'resolve';
      userId?: string | null;
      resolution?: string;
    }) => {
      const res = await fetch('/api/tickets/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Bulk operation failed');
      }
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      toast.success(data.message || 'Bulk operation completed successfully!');
      setSelectedTicketIds([]);
      setIsBulkResolveModalOpen(false);
      setBulkResolutionText('');
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Bulk operation failed.');
    }
  });

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isOverTicketLimit) {
      setFormError('Monthly ticket limit reached. Please upgrade to create tickets.');
      return;
    }
    if (!formTitle.trim() || !formEmail.trim() || !formDescription.trim()) {
      setFormError('Subject, customer email, and description are required.');
      return;
    }
    createMutation.mutate({
      title: formTitle,
      customerEmail: formEmail,
      category: formCategory,
      priority: formPriority,
      description: formDescription,
    });
  };

  const handleClaimTicket = (ticketId: string) => {
    if (!currentUserId) return;
    assignMutation.mutate({ ticketId, userId: currentUserId });
  };

  const handleUnassignTicket = (ticketId: string) => {
    assignMutation.mutate({ ticketId, userId: null });
  };

  const handleResolveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicketId || !resolutionText.trim()) return;
    resolveMutation.mutate({ ticketId: activeTicketId, resolution: resolutionText });
  };

  const handleBulkResolveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedTicketIds.length === 0 || !bulkResolutionText.trim()) return;
    bulkMutation.mutate({
      ticketIds: selectedTicketIds,
      action: 'resolve',
      resolution: bulkResolutionText,
    });
  };

  const handleBulkAssign = (userId: string | null) => {
    if (selectedTicketIds.length === 0) return;
    bulkMutation.mutate({
      ticketIds: selectedTicketIds,
      action: 'assign',
      userId,
    });
  };

  // Checkbox Selection Helpers
  const handleToggleSelectTicket = (id: string) => {
    setSelectedTicketIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAll = () => {
    const visibleIds = filteredTickets.map((t) => t.id);
    const allSelected = visibleIds.every((id) => selectedTicketIds.includes(id));

    if (allSelected) {
      setSelectedTicketIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedTicketIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'open':
        return 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20';
      case 'in-progress':
        return 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20';
      case 'resolved':
        return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20';
      default:
        return 'bg-secondary/40 text-muted-foreground border-transparent';
    }
  };

  const getPriorityStyle = (priority: string) => {
    switch (priority.toLowerCase()) {
      case 'high':
        return 'bg-rose-500 text-rose-50 border-transparent';
      case 'medium':
        return 'bg-primary/20 text-primary-foreground dark:text-primary border-primary/30';
      case 'low':
        return 'bg-muted text-muted-foreground border-transparent';
      default:
        return 'bg-muted text-muted-foreground border-transparent';
    }
  };



  return (
    <div className="space-y-6 animate-in fade-in duration-500 relative">
      {/* Header Panel */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground">Tickets Database</h2>
          <p className="text-muted-foreground">
            Manage incoming inquiries, assign support workflows, or review automatic AI responses.
          </p>
        </div>
        <Button 
          onClick={() => setIsCreateModalOpen(true)}
          className="bg-primary hover:bg-primary/95 text-primary-foreground gap-1.5 shadow-sm rounded-lg"
        >
          <Plus className="h-4 w-4" />
          Create Ticket
        </Button>
      </div>

      {/* Bulk Actions Alert overlay */}
      {selectedTicketIds.length > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-primary/10 border border-primary/20 p-3 rounded-lg animate-in slide-in-from-top-4 duration-300">
          <div className="text-xs font-semibold text-primary">
            Selected <span className="font-bold">{selectedTicketIds.length}</span> tickets
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {isAdmin && (
              <>
                <Button
                  onClick={() => {
                    setActiveTicketId('bulk');
                    setIsAssignModalOpen(true);
                  }}
                  variant="outline"
                  size="xs"
                  className="text-xs border-primary/30 hover:bg-primary/20 text-primary gap-1"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  Bulk Assign
                </Button>
                <Button
                  onClick={() => handleBulkAssign(null)}
                  variant="outline"
                  size="xs"
                  className="text-xs border-primary/30 hover:bg-primary/20 text-primary gap-1"
                >
                  <UserX className="h-3.5 w-3.5" />
                  Bulk Unassign
                </Button>
              </>
            )}
            <Button
              onClick={() => setIsBulkResolveModalOpen(true)}
              variant="outline"
              size="xs"
              className="text-xs bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 gap-1"
            >
              <CheckCircle className="h-3.5 w-3.5" />
              Bulk Resolve
            </Button>
            <Button
              onClick={() => setSelectedTicketIds([])}
              variant="ghost"
              size="xs"
              className="text-xs text-muted-foreground"
            >
              Cancel Selection
            </Button>
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-4 bg-card p-4 rounded-xl border">
        {/* Search & Select Filters */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row">
            {/* Search Field */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input 
                placeholder="Search by ID, email, or subject..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 bg-secondary/20 border-muted focus-visible:ring-primary/50 text-sm h-10"
              />
            </div>

            {/* Status Filter */}
            <select 
              value={selectedStatus} 
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="h-10 rounded-lg border border-input bg-secondary/20 px-3 py-1 text-sm text-foreground focus-visible:ring-primary/50 outline-none cursor-pointer"
            >
              <option value="all" className="bg-background dark:bg-zinc-900 text-foreground">All Statuses</option>
              <option value="open" className="bg-background dark:bg-zinc-900 text-foreground">Open</option>
              <option value="in-progress" className="bg-background dark:bg-zinc-900 text-foreground">In Progress</option>
              <option value="resolved" className="bg-background dark:bg-zinc-900 text-foreground">Resolved</option>
            </select>

            {/* Priority Filter */}
            <select 
              value={selectedPriority} 
              onChange={(e) => setSelectedPriority(e.target.value)}
              className="h-10 rounded-lg border border-input bg-secondary/20 px-3 py-1 text-sm text-foreground focus-visible:ring-primary/50 outline-none cursor-pointer"
            >
              <option value="all" className="bg-background dark:bg-zinc-900 text-foreground">All Priorities</option>
              <option value="high" className="bg-background dark:bg-zinc-900 text-foreground">High</option>
              <option value="medium" className="bg-background dark:bg-zinc-900 text-foreground">Medium</option>
              <option value="low" className="bg-background dark:bg-zinc-900 text-foreground">Low</option>
            </select>

            {/* Category Filter */}
            <select 
              value={selectedCategory} 
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="h-10 rounded-lg border border-input bg-secondary/20 px-3 py-1 text-sm text-foreground focus-visible:ring-primary/50 outline-none cursor-pointer"
            >
              <option value="all" className="bg-background dark:bg-zinc-900 text-foreground">All Categories</option>
              <option value="Billing" className="bg-background dark:bg-zinc-900 text-foreground">Billing</option>
              <option value="Technical" className="bg-background dark:bg-zinc-900 text-foreground">Technical</option>
              <option value="Feature" className="bg-background dark:bg-zinc-900 text-foreground">Feature</option>
              <option value="Account" className="bg-background dark:bg-zinc-900 text-foreground">Account</option>
              <option value="Other" className="bg-background dark:bg-zinc-900 text-foreground">Other</option>
            </select>
          </div>
        </div>

        {/* Assignment Queue Tabs */}
        <div className="flex flex-col sm:flex-row items-center justify-between border-t pt-3 gap-3">
          <div className="flex border rounded-lg bg-secondary/10 p-0.5 self-start">
            <button
              onClick={() => setSelectedAssignment('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                selectedAssignment === 'all'
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              All Tickets
            </button>
            <button
              onClick={() => setSelectedAssignment('my')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                selectedAssignment === 'my'
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              My Tickets
            </button>
            <button
              onClick={() => setSelectedAssignment('unassigned')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                selectedAssignment === 'unassigned'
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Unassigned
            </button>
          </div>

          <div className="text-xs text-muted-foreground font-medium pl-1">
            Showing <span className="font-semibold text-foreground">{filteredTickets.length}</span> of <span className="font-semibold text-foreground">{rawTickets.length}</span> tickets
          </div>
        </div>
      </div>

      {/* Loading state */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center h-64 bg-card rounded-xl border">
          <Loader2 className="h-8 w-8 text-primary animate-spin mb-2" />
          <span className="text-sm text-muted-foreground">Loading tickets...</span>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center h-64 bg-card rounded-xl border text-destructive">
          <AlertCircle className="h-8 w-8 mb-2" />
          <span className="text-sm font-semibold">Error Loading Tickets</span>
          <span className="text-xs text-muted-foreground mt-1">{(error as Error).message || 'Something went wrong.'}</span>
        </div>
      ) : (
        /* Tickets Table */
        <div className="rounded-xl border bg-card overflow-hidden">
          <Table>
            <TableHeader className="bg-secondary/45">
              <TableRow>
                <TableHead className="w-[45px]">
                  <input
                    type="checkbox"
                    checked={
                      filteredTickets.length > 0 &&
                      filteredTickets.every((t) => selectedTicketIds.includes(t.id))
                    }
                    onChange={handleToggleSelectAll}
                    className="h-3.5 w-3.5 accent-primary cursor-pointer"
                  />
                </TableHead>
                <TableHead className="w-[100px] font-semibold">ID</TableHead>
                <TableHead className="font-semibold max-w-[280px]">Subject</TableHead>
                <TableHead className="font-semibold w-[160px]">Assigned To</TableHead>
                <TableHead className="font-semibold text-center w-[110px]">Status</TableHead>
                <TableHead className="font-semibold text-center w-[100px]">Priority</TableHead>
                <TableHead className="font-semibold w-[120px]">Date</TableHead>
                <TableHead className="w-[120px] text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTickets.length > 0 ? (
                filteredTickets.map((ticket) => {
                  const isAssignedToMe = ticket.assignedToUserId === currentUserId;
                  const isUnassigned = !ticket.assignedToUserId;

                  return (
                    <TableRow key={ticket.id} className="hover:bg-secondary/20 transition-colors">
                      {/* Checkbox */}
                      <TableCell>
                        <input
                          type="checkbox"
                          checked={selectedTicketIds.includes(ticket.id)}
                          onChange={() => handleToggleSelectTicket(ticket.id)}
                          className="h-3.5 w-3.5 accent-primary cursor-pointer"
                        />
                      </TableCell>

                      {/* ID */}
                      <TableCell className="font-mono text-xs font-semibold text-primary">
                        {ticket.id.substring(0, 8)}...
                      </TableCell>
                      
                      {/* Subject & Category */}
                      <TableCell className="font-medium max-w-[280px] truncate">
                        <div className="flex flex-col gap-0.5 truncate">
                          <span className="truncate text-sm text-foreground font-semibold">{ticket.title}</span>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] text-muted-foreground">{ticket.customerEmail}</span>
                            <CategoryBadge category={ticket.category} className="text-[9px] px-1.5 py-0.2" />
                          </div>
                        </div>
                      </TableCell>

                      {/* Assigned Agent */}
                      <TableCell>
                        {ticket.assignedTo ? (
                          <div className="flex items-center gap-2">
                            <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center font-bold text-[10px] text-primary uppercase border border-primary/20 shrink-0">
                              {ticket.assignedTo.name
                                ?.split(' ')
                                .map((n) => n[0])
                                .join('')
                                .substring(0, 2) || 'A'}
                            </div>
                            <span className="text-xs text-foreground truncate max-w-[100px] font-medium">
                              {ticket.assignedTo.name || 'Agent'}
                            </span>
                          </div>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-pink-500/10 dark:bg-pink-500/20 border border-pink-500/25 px-2 py-0.5 text-[10px] font-bold text-primary dark:text-pink-400">
                            Unassigned
                          </span>
                        )}
                      </TableCell>
                      
                      {/* Status Badge */}
                      <TableCell className="text-center">
                        <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold uppercase ${getStatusStyle(ticket.status)}`}>
                          {ticket.status.replace('-', ' ')}
                        </span>
                      </TableCell>
                      
                      {/* Priority Badge */}
                      <TableCell className="text-center">
                        <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold uppercase ${getPriorityStyle(ticket.priority)}`}>
                          {ticket.priority}
                        </span>
                      </TableCell>
                      
                      {/* Date */}
                      <TableCell className="text-xs text-muted-foreground">
                        {new Date(ticket.createdAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </TableCell>

                      {/* Action buttons */}
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Claim (Assign to me) Button */}
                          {isUnassigned && !isAdmin && (
                            <Button
                              onClick={() => handleClaimTicket(ticket.id)}
                              variant="outline"
                              size="xs"
                              className="text-[10px] h-7 font-bold text-primary border-primary/20 hover:bg-primary/10"
                            >
                              Claim
                            </Button>
                          )}

                          {/* Admin Assignment Trigger */}
                          {isAdmin && (
                            <Button
                              onClick={() => {
                                setActiveTicketId(ticket.id);
                                setIsAssignModalOpen(true);
                              }}
                              variant="outline"
                              size="xs"
                              className="text-[10px] h-7 font-bold border-muted"
                            >
                              Assign
                            </Button>
                          )}

                          {/* Quick Resolve Action */}
                          {ticket.status !== 'resolved' && (isAssignedToMe || isAdmin) && (
                            <Button
                              onClick={() => {
                                setActiveTicketId(ticket.id);
                                setIsResolveModalOpen(true);
                              }}
                              variant="outline"
                              size="xs"
                              className="text-[10px] h-7 font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20"
                            >
                              Resolve
                            </Button>
                          )}

                          <Link href={`/tickets/${ticket.id}`} passHref>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-foreground">
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Button>
                          </Link>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                    No tickets found matching current filters.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Modal Dialog Overlay for "Create Ticket" */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div 
            className="w-full max-w-lg bg-card border border-border rounded-xl shadow-2xl p-6 relative animate-in scale-in duration-200 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b">
              <div>
                <h3 className="text-lg font-semibold text-foreground">Create Support Ticket</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Submit a new customer support ticket details</p>
              </div>
              <button 
                onClick={() => {
                  setIsCreateModalOpen(false);
                  setFormError('');
                }}
                className="rounded-lg p-1 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Error Message */}
            {formError && (
              <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive border border-destructive/20 mt-4">
                <AlertCircle className="h-4 w-4 shrink-0 animate-bounce" />
                <span>{formError}</span>
              </div>
            )}

            {/* Warning Banner if Over Ticket Limit */}
            {isOverTicketLimit && (
              <div className="flex flex-col gap-3 rounded-lg border border-rose-500/30 bg-rose-500/5 p-4 text-rose-800 dark:text-rose-400 mt-4 animate-in fade-in slide-in-from-top-2 duration-300">
                <div className="flex items-start gap-2.5">
                  <ShieldAlert className="h-5 w-5 shrink-0 text-rose-500 mt-0.5 animate-pulse" />
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider">Ticket Limit Reached</h4>
                    <p className="text-xs opacity-90 mt-1">
                      You have used {ticketCountThisMonth} of your {ticketsLimit} monthly tickets. Upgrade your workspace to continue submitting customer tickets.
                    </p>
                  </div>
                </div>
                <Link href="/pricing" onClick={() => setIsCreateModalOpen(false)}>
                  <Button size="sm" className="w-full text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white rounded-lg shadow-sm">
                    Upgrade Workspace
                  </Button>
                </Link>
              </div>
            )}

            {/* Modal Form */}
            <form onSubmit={handleCreateSubmit} className="space-y-4 mt-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground" htmlFor="ticket-title">
                  Ticket Title / Subject
                </label>
                <Input
                  id="ticket-title"
                  placeholder="e.g. Database connection timeouts in production"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  disabled={isOverTicketLimit}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground" htmlFor="ticket-email">
                    Customer Email
                  </label>
                  <Input
                    id="ticket-email"
                    type="email"
                    placeholder="customer@domain.com"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    disabled={isOverTicketLimit}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground" htmlFor="ticket-category">
                    Category
                  </label>
                  <select
                    id="ticket-category"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    disabled={isOverTicketLimit}
                    className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm transition-colors outline-none cursor-pointer focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30 disabled:opacity-50"
                  >
                    <option value="auto" className="bg-background dark:bg-zinc-900 text-foreground">Auto (AI Categorized)</option>
                    <option value="Technical" className="bg-background dark:bg-zinc-900 text-foreground">Technical</option>
                    <option value="Billing" className="bg-background dark:bg-zinc-900 text-foreground">Billing</option>
                    <option value="Feature" className="bg-background dark:bg-zinc-900 text-foreground">Feature</option>
                    <option value="Account" className="bg-background dark:bg-zinc-900 text-foreground">Account</option>
                    <option value="Other" className="bg-background dark:bg-zinc-900 text-foreground">Other</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground" htmlFor="ticket-priority">
                  Priority
                </label>
                <select
                  id="ticket-priority"
                  value={formPriority}
                  onChange={(e) => setFormPriority(e.target.value)}
                  disabled={isOverTicketLimit}
                  className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm transition-colors outline-none cursor-pointer focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30 disabled:opacity-50"
                >
                  <option value="low" className="bg-background dark:bg-zinc-900 text-foreground">Low</option>
                  <option value="medium" className="bg-background dark:bg-zinc-900 text-foreground">Medium</option>
                  <option value="high" className="bg-background dark:bg-zinc-900 text-foreground">High</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground" htmlFor="ticket-desc">
                  Issue Description
                </label>
                <textarea
                  id="ticket-desc"
                  rows={4}
                  placeholder="Provide a detailed description of the customer's inquiry or bug details..."
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  disabled={isOverTicketLimit}
                  className="w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30 disabled:opacity-50"
                  required
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t mt-6">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => {
                    setIsCreateModalOpen(false);
                    setFormError('');
                  }}
                  disabled={createMutation.isPending}
                  className="rounded-lg"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={createMutation.isPending || isOverTicketLimit}
                  className="bg-primary text-primary-foreground hover:bg-primary/95 rounded-lg shadow-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {createMutation.isPending ? 'Creating...' : isOverTicketLimit ? 'Locked' : 'Submit Ticket'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Ticket Modal */}
      {isAssignModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
          <Card className="w-full max-w-md border border-border bg-card shadow-2xl p-6 relative animate-in scale-in duration-200">
            <div className="flex items-center justify-between pb-3 border-b">
              <div>
                <CardTitle className="text-lg font-bold text-foreground">
                  {activeTicketId === 'bulk' ? 'Bulk Assign Tickets' : 'Assign Support Ticket'}
                </CardTitle>
                <CardDescription>
                  {activeTicketId === 'bulk'
                    ? `Assign all ${selectedTicketIds.length} selected tickets to an agent`
                    : 'Choose a team member to assign to this ticket'}
                </CardDescription>
              </div>
              <button 
                onClick={() => {
                  setIsAssignModalOpen(false);
                  setActiveTicketId(null);
                  setAgentSearch('');
                }}
                className="rounded-lg p-1 hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 mt-4">
              {/* Agent Search input */}
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search agents by name..."
                  value={agentSearch}
                  onChange={(e) => setAgentSearch(e.target.value)}
                  className="pl-8 bg-secondary/10 border-muted text-xs h-8"
                />
              </div>

              {/* Agents List Container */}
              <div className="max-h-[220px] overflow-y-auto space-y-1.5 border p-2 rounded-lg bg-secondary/5">
                {isUsersLoading ? (
                  <div className="flex items-center justify-center py-8 text-xs text-muted-foreground gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" /> Loading agents directory...
                  </div>
                ) : (
                  <>
                    {/* Unassign button option */}
                    <button
                      onClick={() => {
                        if (activeTicketId === 'bulk') {
                          handleBulkAssign(null);
                        } else if (activeTicketId) {
                          handleUnassignTicket(activeTicketId);
                        }
                      }}
                      className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-muted transition-colors text-left text-xs font-semibold text-rose-500 hover:text-rose-600 border border-transparent hover:border-rose-500/20"
                    >
                      <span>Leave Unassigned</span>
                      <span className="text-[10px] uppercase font-bold tracking-wider">Unassign</span>
                    </button>

                    {agents
                      .filter((agent) =>
                        agent.name?.toLowerCase().includes(agentSearch.toLowerCase()) ||
                        agent.email.toLowerCase().includes(agentSearch.toLowerCase())
                      )
                      .map((agent) => {
                        const openCount = workloads[agent.id] || 0;
                        const isSelf = agent.id === currentUserId;

                        return (
                          <button
                            key={agent.id}
                            onClick={() => {
                              if (activeTicketId === 'bulk') {
                                handleBulkAssign(agent.id);
                              } else if (activeTicketId) {
                                assignMutation.mutate({ ticketId: activeTicketId, userId: agent.id });
                              }
                            }}
                            className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-muted transition-colors text-left border border-transparent"
                          >
                            <div className="flex items-center gap-2">
                              <div className="h-6 w-6 rounded-full bg-primary/15 flex items-center justify-center font-bold text-[9px] text-primary uppercase shrink-0">
                                {agent.name
                                  ?.split(' ')
                                  .map((n) => n[0])
                                  .join('')
                                  .substring(0, 2) || 'A'}
                              </div>
                              <div className="flex flex-col">
                                <span className="text-xs font-bold text-foreground flex items-center gap-1">
                                  {agent.name || 'Staff'}
                                  {isSelf && <span className="text-[8px] bg-primary/10 text-primary px-1 rounded uppercase font-semibold">You</span>}
                                </span>
                                <span className="text-[10px] text-muted-foreground">{agent.email}</span>
                              </div>
                            </div>
                            <span className="text-[10px] font-bold text-muted-foreground flex items-center gap-1.5">
                              Workload:
                              <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                                openCount >= 5
                                  ? 'bg-rose-500/10 text-rose-600'
                                  : openCount >= 2
                                  ? 'bg-amber-500/10 text-amber-600'
                                  : 'bg-emerald-500/10 text-emerald-600'
                              }`}>
                                {openCount} Open
                              </span>
                            </span>
                          </button>
                        );
                      })}
                  </>
                )}
              </div>

              <div className="flex items-center justify-end pt-2">
                <Button
                  onClick={() => {
                    setIsAssignModalOpen(false);
                    setActiveTicketId(null);
                    setAgentSearch('');
                  }}
                  variant="outline"
                  size="xs"
                  className="text-xs h-8 border-muted"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Resolve Ticket Modal */}
      {isResolveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
          <Card className="w-full max-w-md border border-border bg-card shadow-2xl p-6 relative animate-in scale-in duration-200">
            <div className="flex items-center justify-between pb-3 border-b">
              <CardTitle className="text-lg font-bold text-foreground">Resolve Ticket</CardTitle>
              <button 
                onClick={() => {
                  setIsResolveModalOpen(false);
                  setActiveTicketId(null);
                  setResolutionText('');
                }}
                className="rounded-lg p-1 hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleResolveSubmit} className="space-y-4 mt-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground" htmlFor="resolution-summary">
                  Resolution Summary (Required)
                </label>
                <textarea
                  id="resolution-summary"
                  rows={4}
                  placeholder="Explain how the issue was resolved (e.g. Cleared cached logs, processed subscription refund...)"
                  value={resolutionText}
                  onChange={(e) => setResolutionText(e.target.value)}
                  className="w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-xs text-foreground focus-visible:ring-primary/50 outline-none focus:border-primary resize-y dark:bg-input/30"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 border-t pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsResolveModalOpen(false);
                    setActiveTicketId(null);
                    setResolutionText('');
                  }}
                  disabled={resolveMutation.isPending}
                  className="text-xs h-9 border-muted"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={resolveMutation.isPending || !resolutionText.trim()}
                  className="bg-emerald-500 hover:bg-emerald-600 text-white text-xs h-9 font-semibold"
                >
                  {resolveMutation.isPending ? 'Resolving...' : 'Confirm Resolve'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Bulk Resolve Modal */}
      {isBulkResolveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
          <Card className="w-full max-w-md border border-border bg-card shadow-2xl p-6 relative animate-in scale-in duration-200">
            <div className="flex items-center justify-between pb-3 border-b">
              <CardTitle className="text-lg font-bold text-foreground">Bulk Resolve Tickets</CardTitle>
              <button 
                onClick={() => {
                  setIsBulkResolveModalOpen(false);
                  setBulkResolutionText('');
                }}
                className="rounded-lg p-1 hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleBulkResolveSubmit} className="space-y-4 mt-4">
              <p className="text-xs text-muted-foreground">
                You are about to mark <span className="font-bold text-primary">{selectedTicketIds.length}</span> tickets as resolved. Please provide a resolution summary.
              </p>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground" htmlFor="bulk-resolution">
                  Resolution Summary (Required)
                </label>
                <textarea
                  id="bulk-resolution"
                  rows={4}
                  placeholder="Explain how these tickets were resolved in bulk..."
                  value={bulkResolutionText}
                  onChange={(e) => setBulkResolutionText(e.target.value)}
                  className="w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-xs text-foreground focus-visible:ring-primary/50 outline-none focus:border-primary resize-y dark:bg-input/30"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 border-t pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsBulkResolveModalOpen(false);
                    setBulkResolutionText('');
                  }}
                  disabled={bulkMutation.isPending}
                  className="text-xs h-9 border-muted"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={bulkMutation.isPending || !bulkResolutionText.trim()}
                  className="bg-emerald-500 hover:bg-emerald-600 text-white text-xs h-9 font-semibold"
                >
                  {bulkMutation.isPending ? 'Resolving all...' : 'Confirm Bulk Resolve'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
