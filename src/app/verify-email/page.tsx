'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { verifyEmailSchema } from '@/lib/validations';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Sparkles, Mail, Key, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

type VerifyInput = typeof verifyEmailSchema._input;

function VerifyEmailForm() {
  const searchParams = useSearchParams();
  const emailParam = searchParams.get('email') || '';
  const tokenParam = searchParams.get('token') || '';

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [verified, setVerified] = useState(false);

  // Resend code countdown timer
  const [countdown, setCountdown] = useState(0);
  const [resending, setResending] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
    getValues,
  } = useForm<VerifyInput>({
    resolver: zodResolver(verifyEmailSchema),
    defaultValues: {
      email: emailParam,
      code: tokenParam,
    },
  });

  // Set values if query parameters are present
  useEffect(() => {
    if (emailParam) {
      setValue('email', emailParam);
    }
    if (tokenParam) {
      setValue('code', tokenParam);
    }
  }, [emailParam, tokenParam, setValue]);

  // Handle auto-verify if both are present in URL
  useEffect(() => {
    if (emailParam && tokenParam) {
      const autoVerify = async () => {
        setLoading(true);
        setError('');
        try {
          const res = await fetch('/api/auth/verify-email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: emailParam, code: tokenParam }),
          });
          const result = await res.json();
          if (!res.ok) throw new Error(result.error || 'Verification failed');

          setVerified(true);
          toast.success('Email verified successfully!');
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Auto-verification failed.');
          toast.error(err instanceof Error ? err.message : 'Verification failed.');
        } finally {
          setLoading(false);
        }
      };
      autoVerify();
    }
  }, [emailParam, tokenParam]);

  // Countdown effect
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const onSubmit = async (data: VerifyInput) => {
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: data.email,
          code: data.code,
        }),
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.error || 'Verification failed');
      }

      setVerified(true);
      toast.success('Email verified successfully! You can now log in.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid code or verification error.');
      toast.error(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    const email = getValues('email');
    if (!email) {
      setError('Please enter your email address to request a new code.');
      return;
    }

    setResending(true);
    setError('');

    try {
      const res = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.error || 'Failed to resend verification code');
      }

      toast.success('A new verification code has been sent!');
      setCountdown(60); // Start 60s cooldown
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to resend code.');
      toast.error(err instanceof Error ? err.message : 'Resend failed.');
    } finally {
      setResending(false);
    }
  };

  if (verified) {
    return (
      <div className="relative flex min-h-screen items-center justify-center bg-background px-4 py-12">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/10 via-background to-background pointer-events-none" />
        <Card className="w-full max-w-md border-border bg-card/60 backdrop-blur-md shadow-2xl relative z-10 text-center">
          <CardHeader>
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <CardTitle className="text-2xl font-bold tracking-tight text-foreground">
              Email Verified!
            </CardTitle>
            <CardDescription>
              Your account has been successfully verified and is ready to use.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/login" className="w-full block">
              <Button className="w-full h-10 font-semibold bg-primary text-primary-foreground hover:bg-primary/95 transition-all">
                Proceed to Log In
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-background px-4 py-12 overflow-hidden">
      {/* Background aesthetics */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/10 via-background to-background pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[120px] pointer-events-none" />

      <Card className="w-full max-w-md border-border bg-card/60 backdrop-blur-md shadow-2xl relative z-10">
        <CardHeader className="text-center pb-2">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Sparkles className="h-6 w-6 animate-pulse" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight text-foreground">
            Verify Your Email
          </CardTitle>
          <CardDescription>
            Enter the 6-digit code sent to your email to verify your account
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {error && (
            <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive border border-destructive/20">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Email Input */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground" htmlFor="email">
                Email Address
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
                  <Mail className="h-4 w-4" />
                </span>
                <Input
                  id="email"
                  type="email"
                  placeholder="name@example.com"
                  {...register('email')}
                  disabled={loading}
                  className="pl-9 h-10"
                />
              </div>
              {errors.email && (
                <p className="text-xs text-destructive mt-0.5">{errors.email.message}</p>
              )}
            </div>

            {/* Verification Code */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground" htmlFor="code">
                Verification Code
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
                  <Key className="h-4 w-4" />
                </span>
                <Input
                  id="code"
                  type="text"
                  placeholder="123456"
                  maxLength={6}
                  {...register('code')}
                  disabled={loading}
                  className="pl-9 h-10 text-center tracking-widest font-mono text-lg"
                />
              </div>
              {errors.code && (
                <p className="text-xs text-destructive mt-0.5">{errors.code.message}</p>
              )}
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-10 bg-primary text-primary-foreground hover:bg-primary/95 mt-2 transition-all font-semibold rounded-lg shadow-md hover:shadow-primary/20"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" /> Verifying...
                </span>
              ) : (
                'Verify Account'
              )}
            </Button>
          </form>

          <div className="flex flex-col gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={resending || countdown > 0}
              onClick={handleResendCode}
              className="w-full text-xs font-semibold h-10"
            >
              {countdown > 0
                ? `Resend Code in ${countdown}s`
                : resending
                ? 'Sending code...'
                : 'Resend Verification Code'}
            </Button>
          </div>
        </CardContent>

        <CardFooter className="flex justify-center border-t border-border bg-muted/20 py-3 text-xs text-muted-foreground">
          <p>
            Back to{' '}
            <Link href="/login" className="font-semibold text-primary hover:underline">
              Sign In
            </Link>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 text-primary animate-spin" />
      </div>
    }>
      <VerifyEmailForm />
    </Suspense>
  );
}
