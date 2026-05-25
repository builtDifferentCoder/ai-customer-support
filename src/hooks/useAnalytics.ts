import { useQuery } from '@tanstack/react-query';
import { 
  Ticket, 
  DailyTicketVolume, 
  PriorityDistribution, 
  CategoryDistribution, 
  AgentPerformance, 
  CSATTrend 
} from '@/types/analytics';
import { getTicketCsat, getTicketResponseTime } from './useStats';

export function useAnalytics(days: number = 30) {
  const query = useQuery<Ticket[]>({
    queryKey: ['tickets-analytics'],
    queryFn: async () => {
      const res = await fetch('/api/tickets');
      if (!res.ok) {
        throw new Error('Failed to fetch tickets for analytics');
      }
      return res.json();
    },
    refetchInterval: 30000,
  });

  const tickets = query.data || [];

  // Filter tickets within the last N days
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - days);
  
  const filteredTickets = tickets.filter(
    (t) => new Date(t.createdAt) >= cutoffDate
  );

  // 1. Daily Ticket Volume (Line Chart)
  // Create full range of dates for last N days
  const dailyVolume: DailyTicketVolume[] = [];
  const dateMap: { [dateStr: string]: number } = {};

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const label = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    dateMap[label] = 0;
  }

  filteredTickets.forEach((t) => {
    const label = new Date(t.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    if (dateMap[label] !== undefined) {
      dateMap[label]++;
    }
  });

  Object.entries(dateMap).forEach(([date, count]) => {
    dailyVolume.push({ date, count });
  });

  // 2. Tickets by Priority (Bar Chart)
  const priorityDistribution: PriorityDistribution[] = [
    { name: 'High', value: 0 },
    { name: 'Medium', value: 0 },
    { name: 'Low', value: 0 },
  ];

  filteredTickets.forEach((t) => {
    const name = t.priority.charAt(0).toUpperCase() + t.priority.slice(1).toLowerCase();
    const item = priorityDistribution.find((p) => p.name === name);
    if (item) {
      item.value++;
    }
  });

  // 3. Tickets by Category (Donut Chart)
  const categoryMap: { [category: string]: number } = {
    'Billing': 0,
    'Technical': 0,
    'Feature Request': 0,
    'Bug Report': 0,
  };

  filteredTickets.forEach((t) => {
    // Normalise category strings
    let cat = t.category;
    if (cat.toLowerCase() === 'bug') cat = 'Bug Report';
    if (cat.toLowerCase() === 'feature') cat = 'Feature Request';
    
    if (categoryMap[cat] !== undefined) {
      categoryMap[cat]++;
    } else {
      // Catch all/other
      categoryMap[cat] = 1;
    }
  });

  const categoryDistribution: CategoryDistribution[] = Object.entries(categoryMap).map(
    ([name, value]) => ({ name, value })
  );

  // 4. Team Performance Metrics
  // Group resolved tickets and compute stats per agent
  const agentMap: { 
    [id: string]: { 
      name: string; 
      resolvedCount: number; 
      responseTimes: number[]; 
      csatScores: number[] 
    } 
  } = {};

  filteredTickets.forEach((t) => {
    const agentName = t.assignedTo?.name || 'Unassigned';
    const agentId = t.assignedToUserId || 'unassigned';

    if (!agentMap[agentId]) {
      agentMap[agentId] = {
        name: agentName,
        resolvedCount: 0,
        responseTimes: [],
        csatScores: [],
      };
    }

    const responseTime = getTicketResponseTime(t.id, t.priority);
    agentMap[agentId].responseTimes.push(responseTime);

    if (t.status === 'resolved') {
      agentMap[agentId].resolvedCount++;
      const csat = getTicketCsat(t.id, t.priority);
      agentMap[agentId].csatScores.push(csat);
    }
  });

  const agentPerformance: AgentPerformance[] = Object.entries(agentMap).map(
    ([id, stats]) => {
      const avgResponseTime = stats.responseTimes.length > 0
        ? stats.responseTimes.reduce((s, x) => s + x, 0) / stats.responseTimes.length
        : 0;

      const avgCsat = stats.csatScores.length > 0
        ? stats.csatScores.reduce((s, x) => s + x, 0) / stats.csatScores.length
        : 90; // Default CSAT for unassigned or no ratings yet

      return {
        id,
        name: stats.name,
        resolved: stats.resolvedCount,
        avgResponseTime: parseFloat(avgResponseTime.toFixed(1)),
        avgCsat: parseFloat((avgCsat / 20).toFixed(1)), // convert 0-100 to 0-5 scale
      };
    }
  );

  // 5. CSAT Trend Over Time (Line Chart)
  const csatTrends: CSATTrend[] = [];
  const csatDateMap: { [dateStr: string]: number[] } = {};

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const label = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    csatDateMap[label] = [];
  }

  // Populate actual resolved CSAT scores into dates
  filteredTickets.forEach((t) => {
    if (t.status === 'resolved') {
      const label = new Date(t.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      if (csatDateMap[label] !== undefined) {
        csatDateMap[label].push(getTicketCsat(t.id, t.priority));
      }
    }
  });

  // Calculate daily average CSAT, falling back to preceding day or 94 if none resolved on that day
  let runningCsat = 94;
  Object.entries(csatDateMap).forEach(([date, scores]) => {
    if (scores.length > 0) {
      runningCsat = Math.round(scores.reduce((sum, s) => sum + s, 0) / scores.length);
    }
    csatTrends.push({ date, csat: runningCsat });
  });

  // 6. CSV Export Function
  const exportToCSV = () => {
    if (filteredTickets.length === 0) return;

    // Headers
    const headers = [
      'Ticket ID',
      'Title',
      'Category',
      'Status',
      'Priority',
      'Customer Email',
      'Assignee',
      'Created At',
      'Est Response Time (hrs)',
      'CSAT Score (%)',
    ];

    const rows = filteredTickets.map((t) => {
      const csat = t.status === 'resolved' ? getTicketCsat(t.id, t.priority) : 'N/A';
      return [
        t.id,
        `"${t.title.replace(/"/g, '""')}"`,
        t.category,
        t.status,
        t.priority,
        t.customerEmail,
        t.assignedTo?.name || 'Unassigned',
        new Date(t.createdAt).toISOString(),
        getTicketResponseTime(t.id, t.priority).toFixed(1),
        csat,
      ];
    });

    const csvContent = [
      headers.join(','),
      ...rows.map((row) => row.join(',')),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `pinksupport_analytics_${days}days.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return {
    ...query,
    dailyVolume,
    priorityDistribution,
    categoryDistribution,
    agentPerformance,
    csatTrends,
    exportToCSV,
  };
}
