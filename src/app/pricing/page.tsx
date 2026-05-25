'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Check, Sparkles, ShieldAlert, ShieldCheck, Loader2 } from 'lucide-react';
import { PRICING_PLANS } from '@/lib/billing/plans';
import { useFeature } from '@/hooks/useFeature';
import { toast } from 'sonner';

export default function PricingPage() {
  const { data: session, update } = useSession();
  const { plan: currentPlan, refetch } = useFeature();
  const router = useRouter();
  const [upgradingPlanId, setUpgradingPlanId] = useState<string | null>(null);

  const handleSubscribe = async (planId: string) => {
    if (!session) {
      toast.error('Please log in to manage your subscription');
      router.push('/login');
      return;
    }

    setUpgradingPlanId(planId);
    const toastId = toast.loading(`Processing your sandbox upgrade to ${planId.toUpperCase()}...`);

    try {
      const res = await fetch('/api/billing/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to process subscription');
      }

      toast.success(`Success! You are now subscribed to ${planId.toUpperCase()}`, { id: toastId });
      
      // Update next-auth session and query refetch
      await update();
      await refetch();
      
      router.push('/settings/billing');
    } catch (error) {
      console.error(error);
      const message = error instanceof Error ? error.message : 'Error upgrading subscription';
      toast.error(message, { id: toastId });
    } finally {
      setUpgradingPlanId(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500 py-6 px-4">
      {/* Sandbox disclaimer header */}
      <div className="relative overflow-hidden rounded-2xl border border-amber-500/20 bg-amber-500/5 dark:bg-amber-950/10 p-5 flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm">
        <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full blur-2xl pointer-events-none" />
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20">
            <ShieldAlert className="h-5 w-5 animate-pulse" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
              Sandbox Mode Active
              <span className="inline-flex h-2 w-2 rounded-full bg-green-500 animate-pulse" />
            </h3>
            <p className="text-xs text-amber-600/80 dark:text-amber-500/70 mt-1 max-w-xl">
              This application is running in **Demo Sandbox Mode**. You can upgrade, downgrade, or cancel any subscription instantly. **No credit cards required.**
            </p>
          </div>
        </div>
        <div className="text-[10px] uppercase font-bold text-amber-600 border border-amber-500/30 px-2 py-0.5 rounded bg-amber-500/10 shrink-0">
          Demo: No actual charges
        </div>
      </div>

      {/* Main headings */}
      <div className="text-center space-y-3">
        <h2 className="text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl">Pricing Plans</h2>
        <p className="text-muted-foreground text-sm max-w-xl mx-auto">
          Scale your customer autopilot operations with dedicated ticket limits, advanced AI, and team features.
        </p>
      </div>

      {/* Pricing Cards Grid */}
      <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto pt-4">
        {PRICING_PLANS.map((plan) => {
          const isCurrent = currentPlan === plan.id;
          const isUpgrading = upgradingPlanId === plan.id;
          
          return (
            <Card 
              key={plan.id} 
              className={`flex flex-col relative overflow-hidden border transition-all duration-300 hover:shadow-xl ${
                plan.popular 
                  ? 'border-primary shadow-lg shadow-primary/5 md:-translate-y-2' 
                  : isCurrent 
                    ? 'border-emerald-500 shadow-emerald-500/5'
                    : 'border-muted'
              }`}
            >
              {plan.popular && (
                <div className="absolute top-3.5 right-3.5 flex items-center gap-1 bg-primary text-primary-foreground text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm">
                  <Sparkles className="h-3 w-3 fill-primary-foreground" />
                  Most Popular
                </div>
              )}
              {isCurrent && (
                <div className="absolute top-3.5 right-3.5 flex items-center gap-1 bg-emerald-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm">
                  <ShieldCheck className="h-3 w-3" />
                  Active Plan
                </div>
              )}

              <CardHeader className="pb-4">
                <span className="text-xs uppercase font-extrabold tracking-wider text-muted-foreground">{plan.name}</span>
                <div className="mt-2.5 flex items-baseline gap-1 text-foreground">
                  <span className="text-4xl font-extrabold tracking-tight">${plan.price}</span>
                  <span className="text-xs text-muted-foreground font-semibold">/ month</span>
                </div>
                <CardDescription className="text-xs mt-2 min-h-[32px]">
                  {plan.description}
                </CardDescription>
              </CardHeader>

              <CardContent className="flex-1 flex flex-col justify-between pt-2 space-y-6">
                {/* Feature checklist */}
                <div className="space-y-3">
                  <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider border-b pb-1">Includes</div>
                  <ul className="space-y-2.5 text-xs text-foreground/80">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Upgrade trigger button */}
                <div className="pt-4">
                  {isCurrent ? (
                    <Button 
                      className="w-full h-10 border-emerald-500 text-emerald-600 bg-emerald-500/5 hover:bg-emerald-500/10 cursor-not-allowed text-xs font-bold rounded-lg border flex items-center gap-1.5"
                      variant="outline"
                      disabled
                    >
                      <ShieldCheck className="h-4 w-4" />
                      Current Plan
                    </Button>
                  ) : (
                    <Button 
                      onClick={() => handleSubscribe(plan.id)}
                      disabled={isUpgrading}
                      className={`w-full h-10 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 shadow-sm transition-all duration-300 ${
                        plan.popular 
                          ? 'bg-primary hover:bg-primary/95 text-primary-foreground hover:scale-[1.01]' 
                          : 'bg-secondary hover:bg-secondary/80 text-foreground border border-muted'
                      }`}
                    >
                      {isUpgrading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Processing Sandbox Payment...
                        </>
                      ) : (
                        <>
                          {plan.price === 0 ? 'Downgrade to Free' : `Upgrade to ${plan.name}`}
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
