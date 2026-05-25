import { useQuery } from '@tanstack/react-query';
import { PRICING_PLANS } from '@/lib/billing/plans';

export interface BillingStatus {
  plan: 'free' | 'pro' | 'business';
  subscription: {
    id: string;
    planId: string;
    status: string;
    currentPeriodStart: string;
    currentPeriodEnd: string;
    cancelAtPeriodEnd: boolean;
  } | null;
  invoices: {
    id: string;
    amount: number;
    currency: string;
    status: string;
    description: string;
    invoiceNumber: string;
    createdAt: string;
    paidAt: string | null;
  }[];
  ticketCountThisMonth: number;
  teamCount: number;
}

export function useFeature() {
  const { data: status, isLoading, refetch } = useQuery<BillingStatus>({
    queryKey: ['billing-status'],
    queryFn: async () => {
      const res = await fetch('/api/billing/status');
      if (!res.ok) throw new Error('Failed to fetch billing status');
      return res.json();
    },
    staleTime: 30000, // 30 seconds cache
  });

  const planId = status?.plan || 'free';
  const planDetails = PRICING_PLANS.find((p) => p.id === planId) || PRICING_PLANS[0];

  const ticketsLimit = planDetails.ticketsLimit;
  const teamLimit = planDetails.teamLimit;

  const currentTickets = status?.ticketCountThisMonth || 0;
  const currentTeam = status?.teamCount || 0;

  const isOverTicketLimit = currentTickets >= ticketsLimit;
  const isOverTeamLimit = currentTeam >= teamLimit;

  // Usage percentage of ticket limit
  const ticketUsagePercent = ticketsLimit === Infinity 
    ? 0 
    : Math.min(100, Math.round((currentTickets / ticketsLimit) * 100));

  const isNearingTicketLimit = ticketsLimit !== Infinity && ticketUsagePercent >= 80;

  const hasAccess = (feature: 'analytics' | 'advanced-ai' | 'sso') => {
    if (feature === 'analytics') {
      return planId === 'pro' || planId === 'business';
    }
    if (feature === 'advanced-ai') {
      return planId === 'pro' || planId === 'business';
    }
    if (feature === 'sso') {
      return planId === 'business';
    }
    return false;
  };

  return {
    plan: planId,
    planDetails,
    subscription: status?.subscription || null,
    invoices: status?.invoices || [],
    ticketCountThisMonth: currentTickets,
    teamCount: currentTeam,
    ticketsLimit,
    teamLimit,
    isOverTicketLimit,
    isOverTeamLimit,
    ticketUsagePercent,
    isNearingTicketLimit,
    hasAccess,
    isLoading,
    refetch,
  };
}
