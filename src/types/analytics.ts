export interface User {
  id: string;
  email: string;
  name: string | null;
  role: string;
}

export interface Ticket {
  id: string;
  title: string;
  description: string;
  status: string; // 'open' | 'in-progress' | 'resolved'
  priority: string; // 'high' | 'medium' | 'low'
  category: string;
  customerEmail: string;
  resolution?: string | null;
  resolvedAt?: string | null;
  createdAt: string;
  assignedToUserId: string | null;
  assignedTo?: User | null;
}

export interface DailyTicketVolume {
  date: string;
  count: number;
}

export interface PriorityDistribution {
  name: string; // 'High' | 'Medium' | 'Low'
  value: number;
}

export interface CategoryDistribution {
  name: string;
  value: number;
}

export interface AgentPerformance {
  id: string;
  name: string;
  resolved: number;
  avgResponseTime: number; // in hours
  avgCsat: number; // 0 to 5 rating
}

export interface CSATTrend {
  date: string;
  csat: number; // 0 to 100 percentage
}

export interface DashboardStats {
  openTickets: number;
  avgResponseTime: string; // e.g. "2.4h"
  csatScore: string; // e.g. "94%"
  resolvedToday: number;
  unassignedTickets: number;
  avgResolutionTime: string;
}
