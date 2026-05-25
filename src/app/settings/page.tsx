'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useFeature } from '@/hooks/useFeature';
import Link from 'next/link';
import { 
  Bot, 
  Save, 
  Sparkles,
  Users,
  UserPlus,
  Trash2,
  Lock,
  Clock,
  ShieldAlert,
  Loader2,
  X
} from 'lucide-react';
import { toast } from 'sonner';

interface SystemSettings {
  id: string;
  aiEnabled: boolean;
  aiMockMode: boolean;
  businessHours: string;
}

interface User {
  id: string;
  email: string;
  name: string | null;
  role: string;
  createdAt: string;
}

const hoursOptions = [
  '00:00', '01:00', '02:00', '03:00', '04:00', '05:00', '06:00', '07:00', '08:00', '09:00', '10:00', '11:00', '12:00',
  '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00', '22:00', '23:00'
];

export default function SettingsPage() {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const { isOverTeamLimit, teamLimit } = useFeature();
  const isAdmin = (session?.user as { role?: string })?.role === 'admin';

  // Invite Agent modal state
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('agent');
  const [inviteError, setInviteError] = useState('');

  // Settings form states
  const [aiEnabled, setAiEnabled] = useState(true);
  const [aiMockMode, setAiMockMode] = useState(false);
  const [startHour, setStartHour] = useState('09:00');
  const [endHour, setEndHour] = useState('17:00');

  // Active tab state
  const [activeTab, setActiveTab] = useState<'system' | 'team'>('system');

  // 1. Fetch system settings
  const { data: settings, isLoading: settingsLoading } = useQuery<SystemSettings>({
    queryKey: ['settings'],
    queryFn: async () => {
      const res = await fetch('/api/settings');
      if (!res.ok) throw new Error('Failed to fetch settings');
      return res.json();
    }
  });

  // 2. Fetch users (team)
  const { data: users, isLoading: usersLoading } = useQuery<User[]>({
    queryKey: ['users'],
    queryFn: async () => {
      const res = await fetch('/api/users');
      if (!res.ok) throw new Error('Failed to fetch team members');
      return res.json();
    }
  });

  // Sync state with query result
  useEffect(() => {
    if (settings) {
      setAiEnabled(settings.aiEnabled);
      setAiMockMode(settings.aiMockMode);
      if (settings.businessHours && settings.businessHours.includes(' - ')) {
        const [start, end] = settings.businessHours.split(' - ');
        setStartHour(start || '09:00');
        setEndHour(end || '17:00');
      }
    }
  }, [settings]);

  // Mutations
  const saveSettingsMutation = useMutation({
    mutationFn: async (updated: Partial<SystemSettings>) => {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to save settings');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] });
      toast.success('System settings saved successfully!');
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Error saving settings.');
    }
  });

  const inviteUserMutation = useMutation({
    mutationFn: async (newUser: { name: string; email: string; role: string }) => {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newUser),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to invite team member');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success(`Successfully invited ${inviteName}! Password is set to password123.`);
      setInviteModalOpen(false);
      setInviteName('');
      setInviteEmail('');
      setInviteRole('agent');
      setInviteError('');
    },
    onError: (err: Error) => {
      setInviteError(err.message || 'Error sending invitation.');
    }
  });

  const removeUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      const res = await fetch(`/api/users/${userId}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to delete user');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Team member removed successfully.');
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Error removing team member.');
    }
  });

  const handleSaveSettings = () => {
    if (!isAdmin) return;
    saveSettingsMutation.mutate({
      aiEnabled,
      aiMockMode,
      businessHours: `${startHour} - ${endHour}`
    });
  };

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isOverTeamLimit) {
      setInviteError('Team limit reached. Please upgrade to invite team members.');
      return;
    }
    if (!inviteName.trim() || !inviteEmail.trim()) {
      setInviteError('Please fill in all fields.');
      return;
    }
    inviteUserMutation.mutate({
      name: inviteName,
      email: inviteEmail,
      role: inviteRole,
    });
  };

  const handleRemoveUser = (userId: string, userName: string | null) => {
    if (!isAdmin) return;
    if (confirm(`Are you sure you want to remove ${userName || 'this user'}? This will delete their account.`)) {
      removeUserMutation.mutate(userId);
    }
  };

  const isPending = saveSettingsMutation.isPending || inviteUserMutation.isPending || removeUserMutation.isPending;

  return (
    <div className="space-y-6 max-w-5xl animate-in fade-in duration-500 pb-12">
      {/* Header Panel */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground">Settings</h2>
          <p className="text-muted-foreground">
            Configure customer support workflows, AI Agent rules, and team privileges.
          </p>
        </div>
        
        {activeTab === 'system' && (
          <Button 
            onClick={handleSaveSettings} 
            disabled={isPending || !isAdmin}
            className="bg-primary hover:bg-primary/95 text-primary-foreground gap-1.5 shadow-sm"
          >
            {saveSettingsMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {saveSettingsMutation.isPending ? 'Saving...' : 'Save Changes'}
          </Button>
        )}
      </div>

      {/* Tabs Switcher */}
      <div className="flex border-b border-muted">
        <button
          onClick={() => setActiveTab('system')}
          className={`px-5 py-2.5 text-sm font-semibold border-b-2 transition-all ${
            activeTab === 'system' 
              ? 'border-primary text-primary font-bold' 
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          System Config & AI
        </button>
        <button
          onClick={() => setActiveTab('team')}
          className={`px-5 py-2.5 text-sm font-semibold border-b-2 transition-all ${
            activeTab === 'team' 
              ? 'border-primary text-primary font-bold' 
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          Team Management
        </button>
      </div>

      {/* Security Banner for Agents */}
      {!isAdmin && (
        <div className="flex items-start gap-3 p-4 rounded-xl border border-amber-500/20 bg-amber-500/5 text-amber-500 text-sm">
          <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Read-Only Session</span>
            <p className="text-xs opacity-90 mt-0.5">
              Your account has the agent role. You can inspect configuration, but only system administrators can save settings or manage the team directory.
            </p>
          </div>
        </div>
      )}

      {settingsLoading || usersLoading ? (
        <div className="space-y-6">
          <div className="h-32 bg-card border border-muted rounded-xl animate-pulse" />
          <div className="h-32 bg-card border border-muted rounded-xl animate-pulse" />
        </div>
      ) : (
        <div className="grid gap-6">
          {activeTab === 'system' ? (
            <>
              {/* AI Agent Configuration */}
              <Card className="border border-muted bg-card">
                <CardHeader>
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <Bot className="h-5 w-5 text-primary" />
                    AI Agent Autopilot
                  </CardTitle>
                  <CardDescription>Configure automation limits and simulation behaviors.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="flex items-center justify-between p-3 rounded-lg border bg-secondary/15 hover:bg-secondary/30 transition-colors">
                    <div className="flex flex-col pr-4">
                      <span className="text-xs font-bold text-foreground">Enable AI Categorization & Suggestions</span>
                      <span className="text-[10px] text-muted-foreground">Run Gemini AI to auto-classify tags and suggest response drafts.</span>
                    </div>
                    <input 
                      type="checkbox" 
                      checked={aiEnabled} 
                      disabled={!isAdmin}
                      onChange={(e) => setAiEnabled(e.target.checked)}
                      className="h-4 w-4 rounded accent-primary cursor-pointer disabled:opacity-50" 
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-lg border bg-secondary/15 hover:bg-secondary/30 transition-colors">
                    <div className="flex flex-col pr-4">
                      <span className="text-xs font-bold text-foreground">Developer Mock Mode (Simulate Keyless Runs)</span>
                      <span className="text-[10px] text-muted-foreground">Ignore the active Gemini SDK key and use fallback heuristics. Useful for testing UI.</span>
                    </div>
                    <input 
                      type="checkbox" 
                      checked={aiMockMode} 
                      disabled={!isAdmin}
                      onChange={(e) => setAiMockMode(e.target.checked)}
                      className="h-4 w-4 rounded accent-primary cursor-pointer disabled:opacity-50" 
                    />
                  </div>

                  <div className="flex items-center gap-2 rounded-lg bg-primary/5 border border-primary/10 p-3 text-xs text-primary font-medium">
                    <Sparkles className="h-4 w-4 shrink-0 fill-primary/10" />
                    <span>Autopilot respects active mock toggling instantly upon saving config.</span>
                  </div>
                </CardContent>
              </Card>

              {/* Business Hours Settings */}
              <Card className="border border-muted bg-card">
                <CardHeader>
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <Clock className="h-5 w-5 text-primary" />
                    Business Operations Window
                  </CardTitle>
                  <CardDescription>Determine operational hours used by the system analytics and automation schedules.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-foreground">Operation Hours Start</label>
                      <select 
                        value={startHour}
                        disabled={!isAdmin}
                        onChange={(e) => setStartHour(e.target.value)}
                        className="h-10 w-full rounded-lg border border-input bg-secondary/20 px-3 py-1 text-sm text-foreground focus-visible:ring-primary/50 outline-none cursor-pointer disabled:opacity-50"
                      >
                        {hoursOptions.map((h) => (
                          <option key={h} value={h} className="bg-background dark:bg-zinc-900 text-foreground">{h}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-foreground">Operation Hours End</label>
                      <select 
                        value={endHour}
                        disabled={!isAdmin}
                        onChange={(e) => setEndHour(e.target.value)}
                        className="h-10 w-full rounded-lg border border-input bg-secondary/20 px-3 py-1 text-sm text-foreground focus-visible:ring-primary/50 outline-none cursor-pointer disabled:opacity-50"
                      >
                        {hoursOptions.map((h) => (
                          <option key={h} value={h} className="bg-background dark:bg-zinc-900 text-foreground">{h}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          ) : (
            /* Team Management Panel */
            <Card className="border border-muted bg-card">
              <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b">
                <div>
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <Users className="h-5 w-5 text-primary" />
                    Team Directory
                  </CardTitle>
                  <CardDescription>List existing team members and invite new customer agents.</CardDescription>
                </div>
                {isAdmin && (
                  isOverTeamLimit ? (
                    <Link href="/pricing">
                      <Button 
                        className="bg-amber-600 hover:bg-amber-500 text-white gap-1.5 text-xs h-9 mt-2 sm:mt-0 font-semibold shadow-sm"
                      >
                        <Lock className="h-4 w-4" />
                        Upgrade to Invite
                      </Button>
                    </Link>
                  ) : (
                    <Button 
                      onClick={() => setInviteModalOpen(true)}
                      className="bg-primary hover:bg-primary/95 text-primary-foreground gap-1.5 text-xs h-9 mt-2 sm:mt-0 font-semibold shadow-sm"
                    >
                      <UserPlus className="h-4 w-4" />
                      Invite Agent
                    </Button>
                  )
                )}
              </CardHeader>
              <CardContent className="p-0 divide-y">
                {isOverTeamLimit && (
                  <div className="mx-6 my-4 p-3 rounded-lg border border-amber-500/30 bg-amber-500/5 text-amber-800 dark:text-amber-400 text-xs flex items-center justify-between gap-3 animate-in fade-in duration-300">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="h-4 w-4 text-amber-500 shrink-0 animate-pulse" />
                      <span>You have reached the limit of <strong>{teamLimit}</strong> team member(s) allowed on your plan.</span>
                    </div>
                    <Link href="/pricing" className="shrink-0">
                      <Button size="xs" className="text-[10px] font-bold bg-amber-600 hover:bg-amber-500 text-white h-7 px-2.5 rounded">
                        Upgrade Plan
                      </Button>
                    </Link>
                  </div>
                )}
                {users && users.length > 0 ? (
                  users.map((u) => {
                    const isSelf = u.email === session?.user?.email;
                    return (
                      <div key={u.id} className="flex items-center justify-between p-4 hover:bg-secondary/5 transition-colors">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center font-bold text-primary">
                            {(u.name || u.email).substring(0, 2).toUpperCase()}
                          </div>
                          <div className="flex flex-col">
                            <span className="text-sm font-bold text-foreground">
                              {u.name || 'Anonymous User'} 
                              {isSelf && (
                                <span className="ml-2 text-[10px] font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded uppercase">
                                  You
                                </span>
                              )}
                            </span>
                            <span className="text-xs text-muted-foreground">{u.email}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase border ${
                            u.role === 'admin' 
                              ? 'text-primary bg-primary/5 border-primary/10' 
                              : 'text-blue-500 bg-blue-500/5 border-blue-500/10'
                          }`}>
                            {u.role}
                          </span>
                          
                          {isAdmin && !isSelf && (
                            <button
                              onClick={() => handleRemoveUser(u.id, u.name)}
                              disabled={isPending}
                              className="text-muted-foreground hover:text-destructive p-1.5 rounded-lg hover:bg-destructive/10 transition-colors disabled:opacity-50"
                              title="Delete agent"
                            >
                              <Trash2 className="h-4.5 w-4.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="p-8 text-center text-muted-foreground">
                    <Users className="h-8 w-8 mx-auto opacity-50 mb-2" />
                    <p className="text-xs">No team directory list found.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Invite Agent Modal */}
      {inviteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <Card className="w-full max-w-md border border-muted bg-card shadow-2xl animate-in zoom-in-95 duration-200">
            <CardHeader className="flex flex-row items-center justify-between pb-3 border-b">
              <div>
                <CardTitle className="text-lg font-bold">Invite Team Member</CardTitle>
                <CardDescription>Add a new agent or admin to your help desk.</CardDescription>
              </div>
              <button 
                onClick={() => {
                  setInviteModalOpen(false);
                  setInviteError('');
                }}
                className="text-muted-foreground hover:text-foreground p-1 rounded-lg hover:bg-secondary transition-colors"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </CardHeader>

            <form onSubmit={handleInviteSubmit}>
              <CardContent className="space-y-4 pt-4">
                {inviteError && (
                  <div className="flex items-start gap-2 rounded-lg bg-destructive/10 p-3 text-xs text-destructive border border-destructive/20">
                    <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{inviteError}</span>
                  </div>
                )}

                {isOverTeamLimit && (
                  <div className="flex flex-col gap-2 rounded-lg bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-400 border border-amber-500/20 animate-in fade-in duration-300">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="h-4 w-4 shrink-0 animate-pulse text-amber-500" />
                      <span className="font-bold">Team Limit Reached</span>
                    </div>
                    <span>You have reached the maximum allowed team members ({teamLimit}) on your current plan. Please upgrade to invite additional team members.</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">Full Name</label>
                  <Input 
                    placeholder="e.g. Sarah Connor" 
                    value={inviteName} 
                    onChange={(e) => setInviteName(e.target.value)}
                    disabled={isOverTeamLimit}
                    required
                    className="bg-secondary/20 border-muted focus-visible:ring-primary/50 text-sm disabled:opacity-50" 
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">Email Address</label>
                  <Input 
                    type="email"
                    placeholder="e.g. sarah@company.com" 
                    value={inviteEmail} 
                    onChange={(e) => setInviteEmail(e.target.value)}
                    disabled={isOverTeamLimit}
                    required
                    className="bg-secondary/20 border-muted focus-visible:ring-primary/50 text-sm disabled:opacity-50" 
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">Access Role</label>
                  <select 
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value)}
                    disabled={isOverTeamLimit}
                    className="h-10 w-full rounded-lg border border-input bg-secondary/20 px-3 py-1 text-sm text-foreground focus-visible:ring-primary/50 outline-none cursor-pointer disabled:opacity-50"
                  >
                    <option value="agent" className="bg-background dark:bg-zinc-900 text-foreground">Agent (Standard access)</option>
                    <option value="admin" className="bg-background dark:bg-zinc-900 text-foreground">Administrator (Full control)</option>
                  </select>
                </div>

                <div className="flex items-center gap-1.5 bg-secondary/15 rounded-lg p-2.5 text-[10px] text-muted-foreground border">
                  <Lock className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span>The invited member will receive a temporary password set to <strong className="text-foreground font-bold">password123</strong>.</span>
                </div>
              </CardContent>

              <div className="flex items-center justify-end gap-3 p-4 border-t bg-secondary/10">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => {
                    setInviteModalOpen(false);
                    setInviteError('');
                  }}
                  className="text-xs h-9 border-muted"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={inviteUserMutation.isPending || isOverTeamLimit}
                  className="bg-primary hover:bg-primary/95 text-primary-foreground text-xs h-9 font-semibold gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {inviteUserMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {isOverTeamLimit ? 'Locked' : 'Send Invitation'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
