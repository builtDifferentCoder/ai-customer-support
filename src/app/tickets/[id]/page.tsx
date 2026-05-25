'use client';

import { useState, useRef, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { 
  ArrowLeft, 
  Send, 
  Sparkles, 
  Brain, 
  Loader2, 
  AlertCircle,
  CheckCircle,
  Clock,
  User,
  Mail,
  Calendar,
  AlertTriangle,
  ChevronRight,
  TrendingUp,
  Eye,
  Plus,
  X,
  BookMarked
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { AISuggestionButton } from '@/components/ai/AISuggestionButton';
import { AICategorizationBadge } from '@/components/ai/AICategorizationBadge';
import { SentimentIndicator } from '@/components/ai/SentimentIndicator';
import { TicketSummary } from '@/components/ai/TicketSummary';
import { ResponseTemplateLibrary } from '@/components/ai/ResponseTemplateLibrary';
import { SimilarTickets } from '@/components/tickets/SimilarTickets';
import { Languages } from 'lucide-react';

interface UserType {
  id: string;
  email: string;
  name: string | null;
  role: string;
}

interface Message {
  id: string;
  content: string;
  sender: string; // 'customer' | 'agent' | 'admin'
  createdAt: string;
}

interface Ticket {
  id: string;
  title: string;
  description: string;
  status: string; // 'open' | 'in-progress' | 'resolved'
  priority: string; // 'low' | 'medium' | 'high'
  category: string;
  customerEmail: string;
  createdAt: string;
  assignedToUserId: string | null;
  assignedTo?: UserType | null;
  messages: Message[];
  resolution?: string | null;
  resolvedAt?: string | null;
}

interface AIAnalysis {
  sentiment: 'positive' | 'neutral' | 'negative';
  suggestedPriority: 'low' | 'medium' | 'high';
  reason: string;
}

interface Article {
  id: string;
  title: string;
  content: string;
  category: string;
  views: number;
  createdAt: string;
  updatedAt: string;
}

export default function TicketDetailPage() {
  const params = useParams();
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const ticketId = params.id as string;
  const isAdmin = (session?.user as { role?: string })?.role === 'admin';
  const currentUserId = (session?.user as { id?: string })?.id;

  const [responseContent, setResponseContent] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Related Article Viewer State
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);

  // Generate KB Article Modal State
  const [kbModalOpen, setKbModalOpen] = useState(false);
  const [kbTitle, setKbTitle] = useState('');
  const [kbCategory, setKbCategory] = useState('Getting Started');
  const [kbContent, setKbContent] = useState('');
  const [kbError, setKbError] = useState('');

  // Resolution and Assignment State
  const [resolutionContent, setResolutionContent] = useState('');
  const [isResolvingMode, setIsResolvingMode] = useState(false);
  const [isReopenModalOpen, setIsReopenModalOpen] = useState(false);
  const [reopenReason, setReopenReason] = useState('');

  // Translation State
  const [translatedMessages, setTranslatedMessages] = useState<{[key: string]: string}>({});
  const [translatingMessageId, setTranslatingMessageId] = useState<string | null>(null);

  const translateMessage = async (msgId: string, content: string, targetLanguage: string) => {
    setTranslatingMessageId(msgId);
    try {
      const res = await fetch('/api/ai/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: content, targetLanguage }),
      });
      if (!res.ok) throw new Error('Translation failed');
      const data = await res.json();
      setTranslatedMessages(prev => ({
        ...prev,
        [msgId]: data.translatedText
      }));
      toast.success(`Translated to ${targetLanguage}`);
    } catch (err) {
      console.error(err);
      toast.error('Failed to translate message');
    } finally {
      setTranslatingMessageId(null);
    }
  };

  // Fetch Ticket details & messages
  const { data: ticket, isLoading, error } = useQuery<Ticket>({
    queryKey: ['ticket', ticketId],
    queryFn: async () => {
      const res = await fetch(`/api/tickets/${ticketId}`);
      if (!res.ok) {
        throw new Error('Failed to load ticket details');
      }
      return res.json();
    }
  });

  // Fetch users/agents for assignment (only for admins)
  const { data: users } = useQuery<UserType[]>({
    queryKey: ['users'],
    queryFn: async () => {
      const res = await fetch('/api/users');
      if (!res.ok) throw new Error('Failed to load agents');
      return res.json();
    },
    enabled: isAdmin,
  });

  // Assign Ticket Mutation
  const assignTicketMutation = useMutation({
    mutationFn: async (userId: string | null) => {
      const res = await fetch(`/api/tickets/${ticketId}/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to assign ticket');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ticket', ticketId] });
      toast.success('Ticket assignment updated successfully!');
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Error assigning ticket.');
    }
  });

  // Resolve Ticket Mutation
  const resolveTicketMutation = useMutation({
    mutationFn: async (resolutionText: string) => {
      const res = await fetch(`/api/tickets/${ticketId}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resolution: resolutionText }),
      });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to resolve ticket');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ticket', ticketId] });
      toast.success('Ticket resolved successfully!');
      setResolutionContent('');
      setIsResolvingMode(false);
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Error resolving ticket.');
    }
  });

  // Reopen Ticket Mutation
  const reopenTicketMutation = useMutation({
    mutationFn: async (reopenReason?: string) => {
      const res = await fetch(`/api/tickets/${ticketId}/reopen`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: reopenReason }),
      });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to reopen ticket');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ticket', ticketId] });
      toast.success('Ticket reopened successfully!');
      setReopenReason('');
      setIsReopenModalOpen(false);
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Error reopening ticket.');
    }
  });

  // Fetch AI Sentiment & Priority Analysis
  const { data: aiAnalysis, isLoading: isAnalyzing, error: analysisError, refetch: refetchAnalysis } = useQuery<AIAnalysis>({
    queryKey: ['ticket-analysis', ticketId],
    queryFn: async () => {
      const res = await fetch(`/api/tickets/${ticketId}/analysis`);
      if (!res.ok) {
        throw new Error('Failed to analyze ticket');
      }
      return res.json();
    },
    enabled: !!ticket,
    staleTime: 60000,
  });

  // Fetch Related Articles
  const { data: relatedArticles, isLoading: isLoadingRelated } = useQuery<Article[]>({
    queryKey: ['related-articles', ticketId],
    queryFn: async () => {
      const res = await fetch(`/api/tickets/${ticketId}/related-articles`);
      if (!res.ok) {
        throw new Error('Failed to load related articles');
      }
      return res.json();
    },
    enabled: !!ticket,
  });

  // Fetch opened related article detail (increments views count)
  const { data: activeArticle, isLoading: isActiveLoading } = useQuery<Article>({
    queryKey: ['article-detail', selectedArticleId],
    queryFn: async () => {
      const res = await fetch(`/api/articles/${selectedArticleId}`);
      if (!res.ok) throw new Error('Failed to load article detail');
      const data = await res.json();
      queryClient.invalidateQueries({ queryKey: ['related-articles', ticketId] });
      return data;
    },
    enabled: !!selectedArticleId,
  });

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [ticket?.messages]);

  // Post Message Mutation
  const addMessageMutation = useMutation({
    mutationFn: async (newMsg: { content: string; sender: string }) => {
      const res = await fetch(`/api/tickets/${ticketId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newMsg),
      });
      if (!res.ok) {
        throw new Error('Failed to send message');
      }
      return res.json();
    },
    onSuccess: () => {
      setResponseContent('');
      setErrorMessage('');
      queryClient.invalidateQueries({ queryKey: ['ticket', ticketId] });
      toast.success('Message sent successfully!');
      setTimeout(() => refetchAnalysis(), 1000);
    },
    onError: (err: Error) => {
      setErrorMessage(err.message || 'Error sending response.');
    }
  });

  // Update Ticket Status/Priority Mutation
  const updateTicketMutation = useMutation({
    mutationFn: async (updates: { status?: string; priority?: string; category?: string }) => {
      const res = await fetch(`/api/tickets/${ticketId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      if (!res.ok) {
        throw new Error('Failed to update ticket settings');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ticket', ticketId] });
      toast.success(`Ticket updated successfully!`);
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Error updating ticket.');
    }
  });

  // Generate AI Response Draft Mutation
  const generateAIDraftMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/ai/suggest-response`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticketId }),
      });
      if (!res.ok) {
        throw new Error('Failed to generate AI response draft');
      }
      const data = await res.json();
      return data.suggestion as string;
    },
    onSuccess: (draft) => {
      setResponseContent(draft);
      setErrorMessage('');
      toast.success('AI Draft suggested successfully!');
    },
    onError: (err: Error) => {
      setErrorMessage(err.message || 'Error generating AI draft.');
    }
  });

  // Generate KB Article Draft Mutation
  const generateKbDraftMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/ai/suggest-article', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticketId }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to generate KB article suggestion');
      }
      return res.json();
    },
    onSuccess: (draft) => {
      setKbTitle(draft.title || '');
      setKbCategory(draft.category || 'Getting Started');
      setKbContent(draft.content || '');
      setKbError('');
      setKbModalOpen(true);
      toast.success('AI draft article generated!');
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to generate KB article.');
    }
  });

  // Publish Generated KB Article Mutation
  const publishArticleMutation = useMutation({
    mutationFn: async (newArticle: { title: string; category: string; content: string }) => {
      const res = await fetch('/api/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newArticle)
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to create article');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['related-articles', ticketId] });
      toast.success('Knowledge Base article published successfully!');
      setKbModalOpen(false);
      setKbTitle('');
      setKbContent('');
      setKbError('');
    },
    onError: (err: Error) => {
      setKbError(err.message || 'Error publishing article.');
    }
  });

  const handleSendResponse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!responseContent.trim()) return;

    const senderRole = (session?.user as { role?: string })?.role || 'agent';
    addMessageMutation.mutate({
      content: responseContent,
      sender: senderRole,
    });
  };

  const handleStatusChange = (newStatus: string) => {
    if (newStatus === 'resolved') {
      setIsResolvingMode(true);
      toast.info('Please enter a resolution summary to resolve the ticket.');
      return;
    }
    updateTicketMutation.mutate({ status: newStatus });
  };

  const handlePriorityChange = (newPriority: string) => {
    updateTicketMutation.mutate({ priority: newPriority });
  };

  const handlePublishKbSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!kbTitle.trim() || !kbContent.trim()) {
      setKbError('Title and content are required.');
      return;
    }
    publishArticleMutation.mutate({
      title: kbTitle,
      category: kbCategory,
      content: kbContent
    });
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh]">
        <Loader2 className="h-10 w-10 text-primary animate-spin mb-3" />
        <p className="text-sm text-muted-foreground font-semibold">Loading ticket data...</p>
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] text-destructive">
        <AlertCircle className="h-12 w-12 mb-3" />
        <h3 className="text-lg font-bold">Ticket Error</h3>
        <p className="text-sm text-muted-foreground mt-1">
          {(error as Error)?.message || 'We could not fetch details for this ticket.'}
        </p>
        <Link href="/tickets" className="mt-4">
          <Button variant="outline" className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Back to database
          </Button>
        </Link>
      </div>
    );
  }



  const getPriorityStyle = (p: string) => {
    switch (p.toLowerCase()) {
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

;

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-12">
      {/* Header and Back Link */}
      <div className="flex flex-col gap-2">
        <Link href="/tickets" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors font-medium">
          <ArrowLeft className="h-4 w-4" />
          Back to Tickets Database
        </Link>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mt-2">
          <div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono font-bold text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded">
                #{ticket.id.substring(0, 8)}
              </span>
              <AICategorizationBadge
                ticketId={ticket.id}
                currentCategory={ticket.category}
                ticketTitle={ticket.title}
                ticketDescription={ticket.description}
              />
            </div>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight mt-2 text-foreground">{ticket.title}</h2>
          </div>
          
          {/* Action Quick Selects */}
          <div className="flex items-center gap-3">
            <div className="flex flex-col gap-1">
              <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wide pl-1">Status</span>
              <select
                value={ticket.status}
                onChange={(e) => handleStatusChange(e.target.value)}
                disabled={updateTicketMutation.isPending}
                className="h-9 rounded-lg border border-input bg-card px-2.5 py-1 text-xs text-foreground focus-visible:ring-primary/50 outline-none cursor-pointer"
              >
                <option value="open" className="bg-background dark:bg-zinc-900 text-foreground">Open</option>
                <option value="in-progress" className="bg-background dark:bg-zinc-900 text-foreground">In Progress</option>
                <option value="resolved" className="bg-background dark:bg-zinc-900 text-foreground">Resolved</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wide pl-1">Priority</span>
              <select
                value={ticket.priority}
                onChange={(e) => handlePriorityChange(e.target.value)}
                disabled={updateTicketMutation.isPending}
                className="h-9 rounded-lg border border-input bg-card px-2.5 py-1 text-xs text-foreground focus-visible:ring-primary/50 outline-none cursor-pointer"
              >
                <option value="low" className="bg-background dark:bg-zinc-900 text-foreground">Low</option>
                <option value="medium" className="bg-background dark:bg-zinc-900 text-foreground">Medium</option>
                <option value="high" className="bg-background dark:bg-zinc-900 text-foreground">High</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid splitting Chat and Sidebar */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main Conversation & Details */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Issue Overview Card */}
          <Card className="border border-muted bg-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <User className="h-4.5 w-4.5 text-primary" />
                Customer Inquiry Overview
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Description */}
              <div className="rounded-lg bg-secondary/20 p-4 border text-sm text-foreground leading-relaxed whitespace-pre-wrap">
                {ticket.description}
              </div>

              {/* Metadata details */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2 text-xs border-t">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Mail className="h-4 w-4 shrink-0 text-primary" />
                  <span className="truncate" title={ticket.customerEmail}>{ticket.customerEmail}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Calendar className="h-4 w-4 shrink-0 text-primary" />
                  <span>
                    {new Date(ticket.createdAt).toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground col-span-2 sm:col-span-1">
                  <CheckCircle className="h-4 w-4 shrink-0 text-primary" />
                  <span>Assignee: <strong className="text-foreground">{ticket.assignedTo?.name || 'Unassigned'}</strong></span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Conversation History */}
          <Card className="border border-muted bg-card flex flex-col min-h-[350px]">
            <CardHeader className="border-b bg-secondary/15 py-3">
              <CardTitle className="text-sm font-bold flex items-center gap-2 text-foreground">
                <Clock className="h-4 w-4 text-primary" />
                Conversation History ({ticket.messages.length} messages)
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 overflow-y-auto p-4 max-h-[380px] space-y-4">
              {ticket.messages.length > 0 ? (
                ticket.messages.map((msg) => {
                  const isAgentSide = msg.sender === 'agent' || msg.sender === 'admin';
                  
                  return (
                    <div 
                      key={msg.id} 
                      className={`flex flex-col ${isAgentSide ? 'items-end' : 'items-start'}`}
                    >
                      <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground mb-1 font-semibold uppercase px-1">
                        {isAgentSide ? (
                          <>
                            <span className="bg-primary/20 text-primary px-1 rounded-sm text-[8px] font-bold">STAFF</span>
                            <span>{msg.sender}</span>
                          </>
                        ) : (
                          <>
                            <span className="bg-blue-500/20 text-blue-700 dark:text-blue-300 px-1 rounded-sm text-[8px] font-bold">CLIENT</span>
                            <span>Customer</span>
                          </>
                        )}
                        <span>•</span>
                        <span>
                          {new Date(msg.createdAt).toLocaleTimeString(undefined, {
                            hour: 'numeric',
                            minute: '2-digit'
                          })}
                        </span>
                        {!isAgentSide && (
                          <>
                            <span>•</span>
                            <div className="flex items-center gap-1">
                              {translatingMessageId === msg.id ? (
                                <Loader2 className="h-3 w-3 animate-spin text-primary" />
                              ) : (
                                <Languages className="h-3 w-3 text-muted-foreground" />
                              )}
                              <select
                                onChange={(e) => {
                                  if (e.target.value) {
                                    translateMessage(msg.id, msg.content, e.target.value);
                                    e.target.value = '';
                                  }
                                }}
                                className="bg-transparent border-none text-[10px] font-bold text-primary hover:text-primary/80 outline-none cursor-pointer p-0"
                                defaultValue=""
                              >
                                <option value="" disabled className="bg-background dark:bg-zinc-900 text-foreground text-[10px]">Translate</option>
                                <option value="English" className="bg-background dark:bg-zinc-900 text-foreground text-[10px]">English</option>
                                <option value="Spanish" className="bg-background dark:bg-zinc-900 text-foreground text-[10px]">Spanish</option>
                                <option value="French" className="bg-background dark:bg-zinc-900 text-foreground text-[10px]">French</option>
                                <option value="German" className="bg-background dark:bg-zinc-900 text-foreground text-[10px]">German</option>
                                <option value="Arabic" className="bg-background dark:bg-zinc-900 text-foreground text-[10px]">Arabic</option>
                                <option value="Japanese" className="bg-background dark:bg-zinc-900 text-foreground text-[10px]">Japanese</option>
                              </select>
                            </div>
                          </>
                        )}
                      </div>
                      
                      <div className={`rounded-xl px-4 py-2.5 text-sm max-w-[85%] whitespace-pre-wrap leading-relaxed shadow-sm border ${
                        isAgentSide 
                          ? 'bg-primary text-primary-foreground border-transparent rounded-tr-none' 
                          : 'bg-card text-foreground border-border rounded-tl-none'
                      }`}>
                        <div>{msg.content}</div>
                        {translatedMessages[msg.id] && (
                          <div className="mt-2 pt-2 border-t border-muted/40 text-xs text-muted-foreground dark:text-muted-foreground/80 italic leading-relaxed whitespace-pre-wrap">
                            <span className="not-italic font-bold text-[9px] uppercase tracking-wide text-primary block mb-1">Translation:</span>
                            {translatedMessages[msg.id]}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
                  <Mail className="h-8 w-8 mb-2 opacity-50" />
                  <span className="text-xs">No response threads initiated yet.</span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </CardContent>
          </Card>

          {/* Response Composer */}
          <Card className="border border-muted bg-card">
            <CardContent className="p-4 space-y-4">
              {errorMessage && (
                <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive border border-destructive/20">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <form onSubmit={handleSendResponse} className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground" htmlFor="response-editor">
                    Write a reply
                  </label>
                  
                  {/* AI Smart Draft Button */}
                  <AISuggestionButton
                    onClick={() => generateAIDraftMutation.mutate()}
                    isLoading={generateAIDraftMutation.isPending}
                  />
                </div>

                <textarea
                  id="response-editor"
                  rows={5}
                  value={responseContent}
                  onChange={(e) => setResponseContent(e.target.value)}
                  placeholder="Draft your reply to the customer here... Or click 'Generate AI Response' for a pre-written support recommendation."
                  className="w-full rounded-xl border border-input bg-transparent px-3.5 py-2.5 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
                  required
                />

                <div className="flex items-center justify-end gap-3 pt-2">
                  <Button
                    type="submit"
                    disabled={addMessageMutation.isPending || !responseContent.trim()}
                    className="bg-primary text-primary-foreground hover:bg-primary/95 rounded-lg shadow-sm font-semibold gap-1.5"
                  >
                    {addMessageMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    Send Response
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Reply Templates Library */}
          <ResponseTemplateLibrary 
            ticketId={ticketId} 
            onSelectTemplate={(text) => setResponseContent(text)} 
          />
        </div>

        {/* AI Sidebar panel */}
        <div className="lg:col-span-4 space-y-6">
          {/* Ticket Assignment Card */}
          <Card className="border border-muted bg-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <User className="h-4.5 w-4.5 text-primary" />
                Ticket Assignment
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {ticket.assignedTo ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3 p-3 bg-secondary/15 rounded-xl border">
                    <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                      {ticket.assignedTo.name?.[0]?.toUpperCase() || 'A'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-foreground truncate">{ticket.assignedTo.name || 'Unnamed Agent'}</p>
                      <p className="text-[10px] text-muted-foreground truncate">{ticket.assignedTo.email}</p>
                      <p className="text-[9px] bg-primary/20 text-primary-foreground dark:text-primary font-semibold w-max px-1.5 py-0.5 rounded-md mt-1 uppercase">{ticket.assignedTo.role}</p>
                    </div>
                  </div>
                  
                  {/* Actions */}
                  <div className="flex flex-col gap-2">
                    {session?.user && (session.user as { id?: string }).id === ticket.assignedToUserId ? (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={assignTicketMutation.isPending}
                        onClick={() => assignTicketMutation.mutate(null)}
                        className="w-full text-xs font-semibold h-9 rounded-lg border-muted text-destructive hover:bg-destructive/10 hover:text-destructive"
                      >
                        {assignTicketMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : null}
                        Unassign Me
                      </Button>
                    ) : session?.user && (session.user as { role?: string }).role === 'agent' ? (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={assignTicketMutation.isPending}
                        onClick={() => assignTicketMutation.mutate((session.user as { id?: string }).id || '')}
                        className="w-full text-xs font-semibold h-9 rounded-lg border-primary/30 text-primary hover:bg-primary/5"
                      >
                        {assignTicketMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : null}
                        Claim Ticket (Assign to Me)
                      </Button>
                    ) : null}

                    {session?.user && (session.user as { role?: string }).role === 'admin' && (
                      <div className="space-y-1.5 pt-2 border-t">
                        <label className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block">Reassign Agent (Admin)</label>
                        <select
                          value={ticket.assignedToUserId || ''}
                          onChange={(e) => assignTicketMutation.mutate(e.target.value || null)}
                          disabled={assignTicketMutation.isPending}
                          className="h-9 w-full rounded-lg border border-input bg-card px-2.5 py-1 text-xs text-foreground focus-visible:ring-primary/50 outline-none cursor-pointer"
                        >
                          <option value="" className="bg-background dark:bg-zinc-900 text-foreground">Unassigned</option>
                          {users?.map((u) => (
                            <option key={u.id} value={u.id} className="bg-background dark:bg-zinc-900 text-foreground">
                              {u.name || u.email} ({u.role})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-3 border border-dashed rounded-xl text-center">
                    <p className="text-xs text-muted-foreground">This ticket is currently unassigned.</p>
                  </div>
                  
                  {session?.user && (
                    <Button
                      onClick={() => assignTicketMutation.mutate((session.user as { id?: string }).id || '')}
                      disabled={assignTicketMutation.isPending}
                      className="w-full text-xs font-semibold bg-primary hover:bg-primary/95 text-primary-foreground rounded-lg h-9 flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      {assignTicketMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : null}
                      Claim Ticket (Assign to Me)
                    </Button>
                  )}

                  {session?.user && (session.user as { role?: string }).role === 'admin' && (
                    <div className="space-y-1.5 pt-2 border-t">
                      <label className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block">Assign Agent (Admin)</label>
                      <select
                        value={ticket.assignedToUserId || ''}
                        onChange={(e) => assignTicketMutation.mutate(e.target.value || null)}
                        disabled={assignTicketMutation.isPending}
                        className="h-9 w-full rounded-lg border border-input bg-card px-2.5 py-1 text-xs text-foreground focus-visible:ring-primary/50 outline-none cursor-pointer"
                      >
                        <option value="" className="bg-background dark:bg-zinc-900 text-foreground">Unassigned</option>
                        {users?.map((u) => (
                          <option key={u.id} value={u.id} className="bg-background dark:bg-zinc-900 text-foreground">
                            {u.name || u.email} ({u.role})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Ticket Workflow/Resolution Card */}
          {ticket.status === 'resolved' ? (
            <Card className="border border-emerald-500/20 bg-card overflow-hidden shadow-sm">
              <div className="bg-emerald-500/10 border-b border-emerald-500/20 p-3 flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle className="h-4 w-4" />
                  Ticket Resolved
                </span>
                {ticket.resolvedAt && (
                  <span className="text-[10px] text-muted-foreground">
                    {new Date(ticket.resolvedAt).toLocaleDateString()}
                  </span>
                )}
              </div>
              <CardContent className="p-4 space-y-3">
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block">Resolution Summary</span>
                  <p className="text-xs text-foreground bg-secondary/10 p-3 rounded-lg border leading-relaxed whitespace-pre-wrap">
                    {ticket.resolution || 'No summary text provided.'}
                  </p>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsReopenModalOpen(true)}
                  className="w-full text-xs font-semibold h-9 rounded-lg border-muted text-destructive hover:bg-destructive/10"
                >
                  Reopen Ticket
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Card className="border border-muted bg-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <CheckCircle className="h-4.5 w-4.5 text-primary" />
                  Ticket Resolution
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {!isResolvingMode ? (
                  <Button
                    onClick={() => setIsResolvingMode(true)}
                    disabled={!isAdmin && ticket.assignedToUserId !== currentUserId}
                    title={!isAdmin && ticket.assignedToUserId !== currentUserId ? "Only the assigned agent or admin can resolve this ticket" : ""}
                    className="w-full text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg h-9 flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <CheckCircle className="h-3.5 w-3.5" />
                    Mark as Resolved
                  </Button>
                ) : (
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block" htmlFor="resolution-input">
                        Resolution Summary *
                      </label>
                      <textarea
                        id="resolution-input"
                        rows={4}
                        value={resolutionContent}
                        onChange={(e) => setResolutionContent(e.target.value)}
                        placeholder="Explain how this issue was resolved. The customer will receive this text via email."
                        className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-xs transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30 text-foreground"
                        required
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setIsResolvingMode(false);
                          setResolutionContent('');
                        }}
                        className="flex-1 text-xs h-8 border-muted"
                      >
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        disabled={resolveTicketMutation.isPending || !resolutionContent.trim()}
                        onClick={() => resolveTicketMutation.mutate(resolutionContent)}
                        className="flex-1 text-xs h-8 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
                      >
                        {resolveTicketMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : null}
                        Submit
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* KB Article Generation (CTA for Resolved Tickets) */}
          {ticket.status === 'resolved' && (
            <Card className="border border-emerald-500/20 bg-emerald-500/5 relative overflow-hidden shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                  <BookMarked className="h-4.5 w-4.5" />
                  Ticket Resolved
                </CardTitle>
                <CardDescription className="text-xs">
                  Create a Knowledge Base article from this resolution to help future users.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <Button
                  onClick={() => generateKbDraftMutation.mutate()}
                  disabled={generateKbDraftMutation.isPending}
                  className="w-full text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg h-9 flex items-center justify-center gap-1.5 shadow-sm"
                >
                  {generateKbDraftMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                  {generateKbDraftMutation.isPending ? 'Analyzing resolution...' : 'Generate KB Article'}
                </Button>
              </CardContent>
            </Card>
          )}

          <Card className="border border-primary/20 bg-card overflow-hidden shadow-md shadow-primary/5 relative">
            <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-full blur-2xl pointer-events-none" />
            
            <CardHeader className="bg-primary/5 border-b border-border/80 pb-4">
              <CardTitle className="text-base font-bold flex items-center gap-2 text-foreground">
                <Brain className="h-5 w-5 text-primary animate-pulse" />
                Pinky AI Copilot
              </CardTitle>
              <CardDescription>Real-time ticket analysis powered by Google Gemini</CardDescription>
            </CardHeader>
            
            <CardContent className="p-5 space-y-5">
              {/* Sentiment Analyzer */}
              <SentimentIndicator
                sentiment={aiAnalysis?.sentiment}
                isAnalyzing={isAnalyzing}
                error={!!analysisError}
                reason={aiAnalysis?.reason}
              />

              {/* Priority Recommendation */}
              <div className="space-y-2.5">
                <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block">Suggested Priority</span>
                {isAnalyzing ? (
                  <div className="space-y-2 bg-secondary/20 p-4 rounded-xl border border-dashed animate-pulse">
                    <div className="h-4.5 w-20 bg-muted rounded" />
                    <div className="h-3 w-full bg-muted rounded" />
                  </div>
                ) : analysisError || !aiAnalysis ? (
                  <div className="flex items-center gap-1.5 p-3 bg-muted/40 rounded-xl text-[11px] text-muted-foreground border">
                    <AlertTriangle className="h-4.5 w-4.5 text-amber-500" />
                    <span>Failed to extract recommended priority.</span>
                  </div>
                ) : (
                  <div className="bg-secondary/25 p-4 rounded-xl border space-y-3">
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-bold uppercase ${getPriorityStyle(aiAnalysis.suggestedPriority)}`}>
                        {aiAnalysis.suggestedPriority}
                      </span>
                      {aiAnalysis.suggestedPriority.toLowerCase() !== ticket.priority.toLowerCase() && (
                        <span className="text-[10px] text-primary font-semibold animate-pulse flex items-center gap-0.5">
                          <TrendingUp className="h-3 w-3" />
                          Recommended Action
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-foreground/90 leading-relaxed italic">
                      &ldquo;{aiAnalysis.reason}&rdquo;
                    </p>

                    {/* Apply Priority Suggestion button */}
                    {aiAnalysis.suggestedPriority.toLowerCase() !== ticket.priority.toLowerCase() && (
                      <Button
                        onClick={() => handlePriorityChange(aiAnalysis.suggestedPriority)}
                        disabled={updateTicketMutation.isPending}
                        size="xs"
                        className="w-full text-xs font-semibold bg-primary hover:bg-primary/95 text-primary-foreground rounded-lg h-8 shadow-sm flex items-center justify-center gap-1.5"
                      >
                        Apply AI Suggested Priority
                      </Button>
                    )}
                  </div>
                )}
              </div>

              {/* Related Help Documents (Knowledge Base Matching) */}
              <div className="space-y-2">
                <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block">Related Help Documents</span>
                {isLoadingRelated ? (
                  <div className="space-y-2 py-1 animate-pulse">
                    <div className="h-8 bg-secondary/20 rounded-lg" />
                    <div className="h-8 bg-secondary/20 rounded-lg" />
                  </div>
                ) : relatedArticles && relatedArticles.length > 0 ? (
                  <div className="space-y-2">
                    {relatedArticles.map((art) => (
                      <div 
                        key={art.id}
                        onClick={() => setSelectedArticleId(art.id)}
                        className="flex items-center justify-between p-2.5 rounded-lg border bg-secondary/10 hover:bg-primary/5 hover:border-primary/30 transition-all cursor-pointer group"
                      >
                        <div className="flex flex-col min-w-0 pr-2">
                          <span className="text-xs font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                            {art.title}
                          </span>
                          <span className="text-[9px] text-muted-foreground mt-0.5">{art.category}</span>
                        </div>
                        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground shrink-0 group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-3 text-center border rounded-lg bg-secondary/5 text-xs text-muted-foreground">
                    No related articles found.
                  </div>
                )}
              </div>

              {/* AI Auto-Pilot Summary Box */}
              <div className="rounded-xl border bg-secondary/15 p-4 space-y-2.5">
                <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5 text-primary fill-primary/10" />
                  AI Suggested Resolution Steps
                </span>
                <ul className="text-xs text-foreground/80 space-y-2 pl-1 list-none">
                  {ticket.category.toLowerCase().includes('billing') ? (
                    <>
                      <li className="flex items-start gap-1.5">
                        <ChevronRight className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
                        Verify double charges inside Stripe panel or billing db.
                      </li>
                      <li className="flex items-start gap-1.5">
                        <ChevronRight className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
                        Draft a refund confirmation and submit invoice cancellation.
                      </li>
                    </>
                  ) : ticket.category.toLowerCase().includes('bug') ? (
                    <>
                      <li className="flex items-start gap-1.5">
                        <ChevronRight className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
                        Check Sentry console logs around customer email.
                      </li>
                      <li className="flex items-start gap-1.5">
                        <ChevronRight className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
                        Duplicate local build and verify error 500 triggers.
                      </li>
                    </>
                  ) : (
                    <>
                      <li className="flex items-start gap-1.5">
                        <ChevronRight className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
                        Reply to customer to gather reproduction specs.
                      </li>
                      <li className="flex items-start gap-1.5">
                        <ChevronRight className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
                        Draft a friendly, descriptive greeting with support ticket reference.
                      </li>
                    </>
                  )}
                </ul>
              </div>

            </CardContent>
          </Card>

          {/* AI Summarization Widget */}
          <TicketSummary ticketId={ticketId} />

          {/* Similar Tickets Recommendations */}
          <SimilarTickets ticketId={ticketId} />
        </div>
      </div>

      {/* Related Article Reader Modal */}
      {selectedArticleId && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/60 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-2xl h-full sm:h-[90vh] bg-card border border-muted shadow-2xl flex flex-col sm:rounded-xl animate-in slide-in-from-right duration-300">
            {isActiveLoading ? (
              <div className="flex flex-col items-center justify-center flex-1">
                <Loader2 className="h-8 w-8 text-primary animate-spin mb-2" />
                <span className="text-xs text-muted-foreground font-semibold">Loading article content...</span>
              </div>
            ) : activeArticle ? (
              <>
                <div className="flex items-center justify-between p-4 border-b">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded uppercase w-max">
                      {activeArticle.category}
                    </span>
                    <h3 className="text-lg font-bold text-foreground mt-2">{activeArticle.title}</h3>
                  </div>
                  <button 
                    onClick={() => setSelectedArticleId(null)}
                    className="text-muted-foreground hover:text-foreground p-1.5 rounded-lg hover:bg-secondary transition-colors"
                  >
                    <X className="h-4.5 w-4.5" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                  <div className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
                    {activeArticle.content}
                  </div>
                </div>

                <div className="p-4 border-t bg-secondary/10 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Eye className="h-4 w-4" />
                    <span>{activeArticle.views} views</span>
                  </span>
                  <Button 
                    variant="outline"
                    onClick={() => setSelectedArticleId(null)}
                    className="text-xs h-8 border-muted"
                  >
                    Close Reader
                  </Button>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center flex-1 text-destructive">
                <AlertCircle className="h-8 w-8 mb-2" />
                <span className="text-xs">Failed to load article detail.</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Generate KB Article Editor Modal */}
      {kbModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <Card className="w-full max-w-2xl border border-muted bg-card shadow-2xl animate-in zoom-in-95 duration-200">
            <CardHeader className="flex flex-row items-center justify-between pb-3 border-b">
              <div>
                <CardTitle className="text-lg font-bold flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                  <Plus className="h-5 w-5" />
                  Convert to KB Article Draft
                </CardTitle>
                <CardDescription>Review and edit the AI-generated help document before publishing.</CardDescription>
              </div>
              <button 
                onClick={() => setKbModalOpen(false)}
                className="text-muted-foreground hover:text-foreground p-1 rounded-lg hover:bg-secondary transition-colors"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </CardHeader>

            <form onSubmit={handlePublishKbSubmit}>
              <CardContent className="space-y-4 pt-4">
                {kbError && (
                  <div className="flex items-start gap-2 rounded-lg bg-destructive/10 p-3 text-xs text-destructive border border-destructive/20">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{kbError}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">Article Title</label>
                  <Input 
                    placeholder="e.g. How to resolve..." 
                    value={kbTitle} 
                    onChange={(e) => setKbTitle(e.target.value)}
                    required
                    className="bg-secondary/20 border-muted focus-visible:ring-primary/50 text-sm" 
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">Category</label>
                  <select 
                    value={kbCategory}
                    onChange={(e) => setKbCategory(e.target.value)}
                    className="h-10 w-full rounded-lg border border-input bg-secondary/20 px-3 py-1 text-sm text-foreground focus-visible:ring-primary/50 outline-none cursor-pointer"
                  >
                    <option value="Getting Started">Getting Started</option>
                    <option value="Troubleshooting & Errors">Troubleshooting & Errors</option>
                    <option value="API & Developer Tools">API & Developer Tools</option>
                    <option value="Billing & Subscriptions">Billing & Subscriptions</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">Content (Markdown supported)</label>
                  <textarea 
                    rows={10}
                    value={kbContent} 
                    onChange={(e) => setKbContent(e.target.value)}
                    placeholder="Review and polish the article content..." 
                    required
                    className="w-full rounded-lg border border-input bg-secondary/20 p-3 text-sm text-foreground focus-visible:ring-primary/50 outline-none focus:border-primary resize-y font-mono" 
                  />
                </div>
              </CardContent>

              <div className="flex items-center justify-end gap-3 p-4 border-t bg-secondary/10">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setKbModalOpen(false)}
                  className="text-xs h-9 border-muted"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={publishArticleMutation.isPending}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs h-9 font-semibold gap-1.5"
                >
                  {publishArticleMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Publish to KB
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Reopen Ticket Modal */}
      {isReopenModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <Card className="w-full max-w-md border border-muted bg-card shadow-2xl animate-in zoom-in-95 duration-200">
            <CardHeader className="flex flex-row items-center justify-between pb-3 border-b">
              <div>
                <CardTitle className="text-lg font-bold flex items-center gap-2 text-destructive">
                  <AlertTriangle className="h-5 w-5" />
                  Reopen Ticket
                </CardTitle>
                <CardDescription>Are you sure you want to reopen this ticket? Status will revert to open.</CardDescription>
              </div>
              <button 
                onClick={() => setIsReopenModalOpen(false)}
                className="text-muted-foreground hover:text-foreground p-1 rounded-lg hover:bg-secondary transition-colors"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </CardHeader>

            <div className="space-y-4 p-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">Reason for Reopening (Optional)</label>
                <textarea 
                  rows={3}
                  value={reopenReason} 
                  onChange={(e) => setReopenReason(e.target.value)}
                  placeholder="Explain why this ticket is being reopened..." 
                  className="w-full rounded-lg border border-input bg-secondary/20 p-3 text-sm text-foreground focus-visible:ring-primary/50 outline-none resize-none text-foreground" 
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 p-4 border-t bg-secondary/10">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setIsReopenModalOpen(false)}
                className="text-xs h-9 border-muted"
              >
                Cancel
              </Button>
              <Button 
                onClick={() => reopenTicketMutation.mutate(reopenReason)}
                disabled={reopenTicketMutation.isPending}
                className="bg-destructive hover:bg-destructive/95 text-white text-xs h-9 font-semibold gap-1.5"
              >
                {reopenTicketMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Reopen Ticket
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
