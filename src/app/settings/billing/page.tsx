'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  CreditCard, 
  Calendar, 
  Clock, 
  Download, 
  ArrowRight, 
  ShieldAlert, 
  XCircle, 
  Loader2,
  AlertTriangle
} from 'lucide-react';
import { useFeature } from '@/hooks/useFeature';
import { toast } from 'sonner';
import Link from 'next/link';

export default function BillingSettingsPage() {
  const { update } = useSession();
  const { plan, subscription, invoices, isLoading, refetch } = useFeature();

  const [isCanceling, setIsCanceling] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [isUpdatingCard, setIsUpdatingCard] = useState(false);

  const handleCancelSubscription = async () => {
    setIsCanceling(true);
    const toastId = toast.loading('Canceling your subscription...');
    try {
      const res = await fetch('/api/billing/cancel', {
        method: 'POST',
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to cancel subscription');
      }
      toast.success('Subscription canceled successfully. Plan remains active until period end.', { id: toastId });
      
      await update();
      await refetch();
      setCancelModalOpen(false);
    } catch (error) {
      console.error(error);
      const message = error instanceof Error ? error.message : 'Error canceling subscription';
      toast.error(message, { id: toastId });
    } finally {
      setIsCanceling(false);
    }
  };

  const handleUpdatePaymentMethod = () => {
    setIsUpdatingCard(true);
    const toastId = toast.loading('Simulating payment method update...');
    setTimeout(() => {
      setIsUpdatingCard(false);
      toast.success('Sandbox card details updated successfully!', { id: toastId });
    }, 1200);
  };

  const handleDownloadInvoice = (invoiceNumber: string) => {
    toast.info(`Generating receipt for ${invoiceNumber}...`);
    setTimeout(() => {
      toast.success(`Mock PDF ${invoiceNumber} downloaded successfully!`);
    }, 1000);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-3">
        <Loader2 className="h-8 w-8 text-primary animate-spin" />
        <span className="text-sm text-muted-foreground font-semibold">Loading billing configuration...</span>
      </div>
    );
  }

  const upcomingAmount = subscription && subscription.status !== 'canceled' && !subscription.cancelAtPeriodEnd
    ? plan === 'pro' ? 29.0 : plan === 'business' ? 99.0 : 0.0
    : 0.0;

  const nextBillingDate = subscription?.currentPeriodEnd 
    ? new Date(subscription.currentPeriodEnd).toLocaleDateString()
    : 'N/A';

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-500 py-6 px-4">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground">Billing Portal</h2>
        <p className="text-muted-foreground text-sm">
          Manage your subscription plans, upcoming renewals, payment card details, and billing receipts.
        </p>
      </div>

      {/* Sandbox Alert */}
      <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 dark:bg-amber-950/10 p-4 flex items-center justify-between text-xs text-amber-700 dark:text-amber-400">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 shrink-0 animate-pulse text-amber-500" />
          <span>**Sandbox Environment Mode** — No real credit cards or gateway connections are executed.</span>
        </div>
        <span className="font-bold border border-amber-500/30 px-2 py-0.5 rounded bg-amber-500/10 uppercase tracking-wider text-[9px]">Demo</span>
      </div>

      {/* Current plan stats grid */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Current Plan Card */}
        <Card className="border border-muted bg-card md:col-span-2">
          <CardHeader className="pb-3 flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                <CreditCard className="h-4 w-4 text-primary" />
                Active Subscription
              </CardTitle>
              <CardDescription className="text-xs">Your workspace plan status</CardDescription>
            </div>
            <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider ${
              plan === 'free' 
                ? 'bg-secondary text-muted-foreground' 
                : plan === 'pro' 
                  ? 'bg-primary/10 text-primary border-primary/20' 
                  : 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20'
            }`}>
              {plan} plan
            </span>
          </CardHeader>
          <CardContent className="space-y-4 pt-1">
            {plan !== 'free' && subscription ? (
              <div className="space-y-3.5">
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wide">Subscription Period</span>
                    <span className="font-semibold text-foreground flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-primary" />
                      {new Date(subscription.currentPeriodStart).toLocaleDateString()} - {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wide">Auto Renew status</span>
                    <span className={`font-semibold flex items-center gap-1.5 ${
                      subscription.cancelAtPeriodEnd ? 'text-rose-500' : 'text-emerald-500'
                    }`}>
                      <Clock className="h-3.5 w-3.5" />
                      {subscription.cancelAtPeriodEnd ? 'Canceling at end of period' : 'Auto-renewing active'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-muted">
                  <Link href="/pricing">
                    <Button size="sm" className="bg-primary hover:bg-primary/95 text-primary-foreground text-xs font-bold h-8.5 rounded-lg flex items-center gap-1 shadow-sm">
                      Change Plan
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>

                  {subscription.status !== 'canceled' && !subscription.cancelAtPeriodEnd ? (
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => setCancelModalOpen(true)}
                      className="h-8.5 text-xs font-bold border-muted text-destructive hover:bg-destructive/10 rounded-lg cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5 mr-1" />
                      Cancel Subscription
                    </Button>
                  ) : null}

                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={handleUpdatePaymentMethod}
                    disabled={isUpdatingCard}
                    className="h-8.5 text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-secondary/50 rounded-lg cursor-pointer"
                  >
                    Update Payment Method
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Your workspace is currently on the **Free Tier**. You are limited to 50 tickets/month, 1 team member, and basic AI features. Upgrade to unlock analytics, team seats, and advanced AI.
                </p>
                <Link href="/pricing">
                  <Button size="sm" className="bg-primary hover:bg-primary/95 text-primary-foreground text-xs font-bold h-8.5 rounded-lg shadow-sm flex items-center gap-1">
                    Upgrade to Premium
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Invoice Summary Card */}
        <Card className="border border-muted bg-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-primary" />
              Upcoming Invoice
            </CardTitle>
            <CardDescription className="text-xs">Next scheduled sandbox renewal</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3.5 pt-1">
            <div className="flex flex-col gap-1">
              <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wide">Upcoming Amount</span>
              <span className="text-3xl font-extrabold tracking-tight text-foreground">
                ${upcomingAmount.toFixed(2)}
              </span>
            </div>
            
            <div className="flex flex-col gap-1 border-t pt-3 border-muted">
              <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wide">Renewal Date</span>
              <span className="text-xs font-semibold text-foreground">{nextBillingDate}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Invoices List */}
      <Card className="border border-muted bg-card">
        <CardHeader>
          <CardTitle className="text-base font-bold">Billing Receipts</CardTitle>
          <CardDescription className="text-xs">Download history invoices generated during sandbox checkout trials</CardDescription>
        </CardHeader>
        <CardContent className="px-6 pb-6 pt-1">
          {invoices.length > 0 ? (
            <div className="overflow-x-auto border border-muted rounded-xl bg-secondary/10">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b bg-secondary/40 text-[10px] uppercase tracking-wider font-extrabold text-muted-foreground">
                    <th className="p-3">Invoice Number</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Plan</th>
                    <th className="p-3">Amount</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-muted/50">
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-secondary/20 transition-colors">
                      <td className="p-3 font-mono font-bold">{inv.invoiceNumber}</td>
                      <td className="p-3 text-muted-foreground">
                        {new Date(inv.createdAt).toLocaleDateString()}
                      </td>
                      <td className="p-3 font-medium">{inv.description.split('Autopilot ')[1]?.split(' Plan')[0] || 'Plan'}</td>
                      <td className="p-3 font-bold text-foreground">
                        ${inv.amount.toFixed(2)} {inv.currency}
                      </td>
                      <td className="p-3">
                        <span className="inline-flex items-center rounded bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-emerald-600 dark:text-emerald-400">
                          {inv.status}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-7 w-7 rounded hover:bg-secondary hover:text-primary cursor-pointer text-muted-foreground"
                          onClick={() => handleDownloadInvoice(inv.invoiceNumber)}
                          title="Download Receipt"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-6 text-center border border-dashed rounded-xl bg-secondary/5 text-xs text-muted-foreground">
              No past invoices logged. Upgrade your plan to log sandbox receipts.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Confirmation Dialog Modal */}
      {cancelModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <Card className="w-full max-w-md border border-muted bg-card shadow-2xl animate-in zoom-in-95 duration-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold flex items-center gap-2 text-destructive">
                <AlertTriangle className="h-5 w-5 animate-bounce text-rose-500" />
                Cancel Active Subscription?
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-xs text-muted-foreground leading-relaxed">
                Are you sure you want to cancel your Premium Plan? 
                Your workspace will retain all premium features (unlocked ticket limits, team seats, analytics charts) **until the current billing cycle ends on {nextBillingDate}**.
              </p>
              
              <div className="flex items-center gap-3 justify-end pt-2 border-t">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setCancelModalOpen(false)}
                  disabled={isCanceling}
                  className="text-xs h-9 border-muted rounded-lg cursor-pointer"
                >
                  Cancel
                </Button>
                <Button 
                  size="sm"
                  onClick={handleCancelSubscription}
                  disabled={isCanceling}
                  className="text-xs h-9 bg-destructive hover:bg-destructive/90 text-white font-semibold rounded-lg flex items-center gap-1 cursor-pointer"
                >
                  {isCanceling ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Confirm Cancellation
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
