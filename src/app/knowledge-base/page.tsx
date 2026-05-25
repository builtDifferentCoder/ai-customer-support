'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { 
  BookOpen, 
  Search, 
  Plus, 
  HelpCircle,
  FileText,
  Key,
  CreditCard,
  ChevronRight,
  Eye,
  X,
  Edit,
  Trash2,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { toast } from 'sonner';

interface Article {
  id: string;
  title: string;
  content: string;
  category: string;
  views: number;
  createdAt: string;
  updatedAt: string;
}

const categories = [
  {
    title: 'Getting Started',
    description: 'Basic setup, configurations, and general onboarding guides.',
    icon: HelpCircle,
    color: 'text-primary bg-primary/10 border-primary/20',
  },
  {
    title: 'Troubleshooting & Errors',
    description: 'Resolve account locks, connection dropouts, and login errors.',
    icon: FileText,
    color: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
  },
  {
    title: 'API & Developer Tools',
    description: 'Integrations, webhook triggers, and code references.',
    icon: Key,
    color: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
  },
  {
    title: 'Billing & Subscriptions',
    description: 'Plan upgrades, payment details, and refunds workflows.',
    icon: CreditCard,
    color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
  },
];

export default function KnowledgeBasePage() {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const isAdmin = (session?.user as { role?: string })?.role === 'admin';

  // State
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  
  // Modals state
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);

  // Form states
  const [formTitle, setFormTitle] = useState('');
  const [formCategory, setFormCategory] = useState('Getting Started');
  const [formContent, setFormContent] = useState('');
  const [formError, setFormError] = useState('');

  // 1. Fetch articles list
  const { data: articles, isLoading: isListLoading } = useQuery<Article[]>({
    queryKey: ['articles', search, selectedCategory],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (selectedCategory !== 'all') params.append('category', selectedCategory);
      
      const res = await fetch(`/api/articles?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to fetch articles');
      return res.json();
    }
  });

  // 2. Fetch specific article detail (increments view count on backend)
  const { data: activeArticle, isLoading: isActiveLoading } = useQuery<Article>({
    queryKey: ['article-detail', selectedArticleId],
    queryFn: async () => {
      const res = await fetch(`/api/articles/${selectedArticleId}`);
      if (!res.ok) throw new Error('Failed to load article detail');
      const data = await res.json();
      queryClient.invalidateQueries({ queryKey: ['articles'] });
      return data;
    },
    enabled: !!selectedArticleId,
  });

  // Create Article Mutation
  const createArticleMutation = useMutation({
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
      queryClient.invalidateQueries({ queryKey: ['articles'] });
      toast.success('Knowledge base article created!');
      closeCreateForm();
    },
    onError: (err: Error) => {
      setFormError(err.message || 'Error creating article.');
    }
  });

  // Edit Article Mutation
  const editArticleMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: { title: string; category: string; content: string } }) => {
      const res = await fetch(`/api/articles/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to edit article');
      }
      return res.json();
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['articles'] });
      queryClient.invalidateQueries({ queryKey: ['article-detail', updated.id] });
      toast.success('Knowledge base article updated!');
      closeEditForm();
    },
    onError: (err: Error) => {
      setFormError(err.message || 'Error updating article.');
    }
  });

  // Delete Article Mutation
  const deleteArticleMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/articles/${id}`, {
        method: 'DELETE'
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to delete article');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['articles'] });
      toast.success('Article deleted successfully.');
      setSelectedArticleId(null);
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Error deleting article.');
    }
  });

  const closeCreateForm = () => {
    setIsCreateModalOpen(false);
    setFormTitle('');
    setFormCategory('Getting Started');
    setFormContent('');
    setFormError('');
  };

  const closeEditForm = () => {
    setEditingArticle(null);
    setFormTitle('');
    setFormCategory('Getting Started');
    setFormContent('');
    setFormError('');
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formContent.trim()) {
      setFormError('Title and content are required.');
      return;
    }
    createArticleMutation.mutate({
      title: formTitle,
      category: formCategory,
      content: formContent
    });
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingArticle) return;
    if (!formTitle.trim() || !formContent.trim()) {
      setFormError('Title and content are required.');
      return;
    }
    editArticleMutation.mutate({
      id: editingArticle.id,
      data: {
        title: formTitle,
        category: formCategory,
        content: formContent
      }
    });
  };

  const handleDeleteArticle = (id: string, title: string) => {
    if (!isAdmin) return;
    if (confirm(`Are you sure you want to delete the article: "${title}"?`)) {
      deleteArticleMutation.mutate(id);
    }
  };

  const startEditArticle = (art: Article) => {
    setEditingArticle(art);
    setFormTitle(art.title);
    setFormCategory(art.category);
    setFormContent(art.content);
    setFormError('');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-12">
      {/* Header Panel */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground">Knowledge Base</h2>
          <p className="text-muted-foreground">
            Author and manage help documentation utilized by the AI Agent and your team.
          </p>
        </div>
        {isAdmin && (
          <Button 
            onClick={() => setIsCreateModalOpen(true)}
            className="bg-primary hover:bg-primary/95 text-primary-foreground gap-1.5 shadow-sm font-semibold text-xs h-9"
          >
            <Plus className="h-4 w-4" />
            Create Article
          </Button>
        )}
      </div>

      {/* Main Search Panel */}
      <div className="bg-primary/5 rounded-2xl border border-primary/10 p-8 text-center space-y-4 max-w-4xl mx-auto">
        <h3 className="text-lg font-bold text-foreground">What article are you looking for today?</h3>
        <div className="relative max-w-xl mx-auto flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-muted-foreground" />
            <Input 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search docs, endpoints, troubleshooting steps..." 
              className="pl-10 pr-4 bg-background border-muted focus-visible:ring-primary/50 text-sm h-11 rounded-xl"
            />
          </div>
          {selectedCategory !== 'all' && (
            <Button 
              variant="outline"
              onClick={() => setSelectedCategory('all')}
              className="text-xs h-11 border-muted hover:bg-secondary"
            >
              Clear Category Filter
            </Button>
          )}
        </div>
      </div>

      {/* Grid of Categories */}
      <div className="space-y-3">
        <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Browse Categories</h4>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((cat, idx) => {
            const Icon = cat.icon;
            const isFilterActive = selectedCategory === cat.title;
            return (
              <Card 
                key={idx} 
                onClick={() => setSelectedCategory(isFilterActive ? 'all' : cat.title)}
                className={`hover:shadow-md transition-all duration-200 cursor-pointer group border bg-card ${
                  isFilterActive ? 'border-primary ring-2 ring-primary/20' : 'border-muted'
                }`}
              >
                <CardHeader className="pb-2">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-lg border ${cat.color} group-hover:scale-105 transition-transform`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-base font-bold mt-3 group-hover:text-primary transition-colors">{cat.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground leading-normal">{cat.description}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Grid: Popular Articles */}
      <Card className="border border-muted bg-card">
        <CardHeader>
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-primary" />
            {selectedCategory === 'all' ? 'All Articles' : `${selectedCategory} Articles`}
          </CardTitle>
          <CardDescription>Guides that resolved the highest number of customer inquiries.</CardDescription>
        </CardHeader>
        <CardContent className="divide-y p-2 sm:p-6">
          {isListLoading ? (
            <div className="space-y-3 py-4">
              <div className="h-10 bg-secondary/20 rounded-lg animate-pulse" />
              <div className="h-10 bg-secondary/20 rounded-lg animate-pulse" />
              <div className="h-10 bg-secondary/20 rounded-lg animate-pulse" />
            </div>
          ) : articles && articles.length > 0 ? (
            articles.map((art) => (
              <div 
                key={art.id} 
                className="flex items-center justify-between py-3 hover:bg-secondary/15 px-3 rounded-lg transition-colors cursor-pointer group"
              >
                <div 
                  onClick={() => setSelectedArticleId(art.id)}
                  className="flex flex-col pr-4 overflow-hidden flex-1"
                >
                  <span className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                    {art.title}
                  </span>
                  <span className="text-[10px] text-muted-foreground mt-0.5">{art.category}</span>
                </div>
                
                <div className="flex items-center gap-4 text-xs text-muted-foreground shrink-0">
                  <span className="flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5" />
                    {art.views}
                  </span>
                  
                  {isAdmin && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          startEditArticle(art);
                        }}
                        className="p-1 hover:text-foreground hover:bg-secondary rounded transition-colors"
                        title="Edit article"
                      >
                        <Edit className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteArticle(art.id, art.title);
                        }}
                        className="p-1 hover:text-destructive hover:bg-destructive/10 rounded transition-colors"
                        title="Delete article"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                  <ChevronRight 
                    onClick={() => setSelectedArticleId(art.id)}
                    className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" 
                  />
                </div>
              </div>
            ))
          ) : (
            <div className="p-8 text-center text-muted-foreground">
              <FileText className="h-8 w-8 mx-auto opacity-50 mb-2" />
              <p className="text-xs">No articles match your criteria.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Article Detail Drawer/Modal */}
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

                  {isAdmin && (
                    <div className="flex items-center gap-2">
                      <Button 
                        variant="outline"
                        size="xs"
                        onClick={() => startEditArticle(activeArticle)}
                        className="text-xs h-8 border-muted gap-1 font-semibold"
                      >
                        <Edit className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button 
                        variant="destructive"
                        size="xs"
                        onClick={() => handleDeleteArticle(activeArticle.id, activeArticle.title)}
                        className="animate-pulse text-xs h-8 gap-1 font-semibold"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </Button>
                    </div>
                  )}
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

      {/* Create Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <Card className="w-full max-w-xl border border-muted bg-card shadow-2xl animate-in zoom-in-95 duration-200">
            <CardHeader className="flex flex-row items-center justify-between pb-3 border-b">
              <div>
                <CardTitle className="text-lg font-bold">Create KB Article</CardTitle>
                <CardDescription>Publish a new helper document to the customer knowledge base.</CardDescription>
              </div>
              <button 
                onClick={closeCreateForm}
                className="text-muted-foreground hover:text-foreground p-1 rounded-lg hover:bg-secondary transition-colors"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </CardHeader>

            <form onSubmit={handleCreateSubmit}>
              <CardContent className="space-y-4 pt-4">
                {formError && (
                  <div className="flex items-start gap-2 rounded-lg bg-destructive/10 p-3 text-xs text-destructive border border-destructive/20">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">Article Title</label>
                  <Input 
                    placeholder="e.g. How to recover login passwords" 
                    value={formTitle} 
                    onChange={(e) => setFormTitle(e.target.value)}
                    required
                    className="bg-secondary/20 border-muted focus-visible:ring-primary/50 text-sm" 
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">Category</label>
                  <select 
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="h-10 w-full rounded-lg border border-input bg-secondary/20 px-3 py-1 text-sm text-foreground focus-visible:ring-primary/50 outline-none cursor-pointer"
                  >
                    <option value="Getting Started" className="bg-background dark:bg-zinc-900 text-foreground">Getting Started</option>
                    <option value="Troubleshooting & Errors" className="bg-background dark:bg-zinc-900 text-foreground">Troubleshooting & Errors</option>
                    <option value="API & Developer Tools" className="bg-background dark:bg-zinc-900 text-foreground">API & Developer Tools</option>
                    <option value="Billing & Subscriptions" className="bg-background dark:bg-zinc-900 text-foreground">Billing & Subscriptions</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">Content (Markdown supported)</label>
                  <textarea 
                    rows={8}
                    value={formContent} 
                    onChange={(e) => setFormContent(e.target.value)}
                    placeholder="Provide detailed instructions, list troubleshooting steps, or add API codes..." 
                    required
                    className="w-full rounded-lg border border-input bg-secondary/20 p-3 text-sm text-foreground focus-visible:ring-primary/50 outline-none focus:border-primary resize-y" 
                  />
                </div>
              </CardContent>

              <div className="flex items-center justify-end gap-3 p-4 border-t bg-secondary/10">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={closeCreateForm}
                  className="text-xs h-9 border-muted"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={createArticleMutation.isPending}
                  className="bg-primary hover:bg-primary/95 text-primary-foreground text-xs h-9 font-semibold gap-1.5"
                >
                  {createArticleMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Publish Article
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Edit Modal */}
      {editingArticle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <Card className="w-full max-w-xl border border-muted bg-card shadow-2xl animate-in zoom-in-95 duration-200">
            <CardHeader className="flex flex-row items-center justify-between pb-3 border-b">
              <div>
                <CardTitle className="text-lg font-bold">Edit Article</CardTitle>
                <CardDescription>Modify article title, category, or content details.</CardDescription>
              </div>
              <button 
                onClick={closeEditForm}
                className="text-muted-foreground hover:text-foreground p-1 rounded-lg hover:bg-secondary transition-colors"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </CardHeader>

            <form onSubmit={handleEditSubmit}>
              <CardContent className="space-y-4 pt-4">
                {formError && (
                  <div className="flex items-start gap-2 rounded-lg bg-destructive/10 p-3 text-xs text-destructive border border-destructive/20">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">Article Title</label>
                  <Input 
                    placeholder="e.g. How to recover login passwords" 
                    value={formTitle} 
                    onChange={(e) => setFormTitle(e.target.value)}
                    required
                    className="bg-secondary/20 border-muted focus-visible:ring-primary/50 text-sm" 
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">Category</label>
                  <select 
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="h-10 w-full rounded-lg border border-input bg-secondary/20 px-3 py-1 text-sm text-foreground focus-visible:ring-primary/50 outline-none cursor-pointer"
                  >
                    <option value="Getting Started" className="bg-background dark:bg-zinc-900 text-foreground">Getting Started</option>
                    <option value="Troubleshooting & Errors" className="bg-background dark:bg-zinc-900 text-foreground">Troubleshooting & Errors</option>
                    <option value="API & Developer Tools" className="bg-background dark:bg-zinc-900 text-foreground">API & Developer Tools</option>
                    <option value="Billing & Subscriptions" className="bg-background dark:bg-zinc-900 text-foreground">Billing & Subscriptions</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">Content (Markdown supported)</label>
                  <textarea 
                    rows={8}
                    value={formContent} 
                    onChange={(e) => setFormContent(e.target.value)}
                    placeholder="Provide detailed instructions, list troubleshooting steps, or add API codes..." 
                    required
                    className="w-full rounded-lg border border-input bg-secondary/20 p-3 text-sm text-foreground focus-visible:ring-primary/50 outline-none focus:border-primary resize-y" 
                  />
                </div>
              </CardContent>

              <div className="flex items-center justify-end gap-3 p-4 border-t bg-secondary/10">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={closeEditForm}
                  className="text-xs h-9 border-muted"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={editArticleMutation.isPending}
                  className="bg-primary hover:bg-primary/95 text-primary-foreground text-xs h-9 font-semibold gap-1.5"
                >
                  {editArticleMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Save Changes
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
