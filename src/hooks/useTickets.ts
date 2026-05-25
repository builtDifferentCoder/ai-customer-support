import { useQuery } from '@tanstack/react-query';
import { useSession } from 'next-auth/react';
import { Ticket } from '@/types/analytics';

interface UseTicketsFilters {
  status?: string;
  priority?: string;
  category?: string;
  search?: string;
  assignment?: string; // 'all' | 'my' | 'unassigned'
}

export function useTickets(filters?: UseTicketsFilters) {
  const { data: session } = useSession();
  const currentUserId = (session?.user as { id?: string })?.id;

  const statusFilter = filters?.status || 'all';
  const priorityFilter = filters?.priority || 'all';
  const categoryFilter = filters?.category || 'all';
  const searchFilter = filters?.search || '';
  const assignmentFilter = filters?.assignment || 'all';

  const query = useQuery<Ticket[]>({
    queryKey: ['tickets', statusFilter],
    queryFn: async () => {
      const url = statusFilter === 'all' 
        ? '/api/tickets' 
        : `/api/tickets?status=${statusFilter}`;
      
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error('Failed to fetch tickets');
      }
      return res.json();
    },
    refetchInterval: 10000, // Poll every 10 seconds for real-time updates
  });

  // Filter client-side
  const filteredData = (query.data || []).filter((ticket) => {
    // 1. Assignment Filter
    if (assignmentFilter === 'my') {
      if (ticket.assignedToUserId !== currentUserId) return false;
    } else if (assignmentFilter === 'unassigned') {
      if (ticket.assignedToUserId !== null && ticket.assignedToUserId !== undefined) return false;
    }

    // 2. Priority Filter
    const matchesPriority = priorityFilter === 'all' || ticket.priority.toLowerCase() === priorityFilter.toLowerCase();
    
    // 2.5 Category Filter
    const matchesCategory = categoryFilter === 'all' || ticket.category.toLowerCase() === categoryFilter.toLowerCase();
    
    // 3. Search Filter
    const matchesSearch = 
      !searchFilter ||
      ticket.id.toLowerCase().includes(searchFilter.toLowerCase()) ||
      ticket.customerEmail.toLowerCase().includes(searchFilter.toLowerCase()) ||
      ticket.title.toLowerCase().includes(searchFilter.toLowerCase()) ||
      ticket.description.toLowerCase().includes(searchFilter.toLowerCase());

    return matchesPriority && matchesSearch && matchesCategory;
  });

  return {
    ...query,
    tickets: filteredData,
    rawTickets: query.data || [],
  };
}
