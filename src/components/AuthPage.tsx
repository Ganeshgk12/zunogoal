import React, { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { z } from 'zod';
import { requestPasswordResetCode, resetPasswordWithCode, sendVerificationCode, verifyEmailWithCode } from '@/lib/emailCodes';
import appIcon from '@/assets/zuno/logo-black.png.asset.json';

const emailSchema = z.string().email('Please enter a valid email address');
// Sign-in only needs a password; the length rule is for choosing a new one.
const passwordSchema = z.string().min(1, 'Enter your password');
// Neon Auth requires at least 8 characters for a new password.
const newPasswordSchema = z.string().min(8, 'Password must be at least 8 characters');
const nameSchema = z.string().min(1, 'Name is required').max(50, 'Name is too long');

type AuthMode = 'login' | 'signup' | 'forgot' | 'reset' | 'verify';

const COPY: Record<AuthMode, { kicker: string; title: string; intro: string; submit: string }> = {
  login: {
    kicker: 'Returning',
    title: 'Welcome back.',
    intro: 'Sign in to pick up where you left off.',
    submit: 'Sign in',
  },
  signup: {
    kicker: 'New here',
    title: 'Create your account.',
    intro: 'A few details and your first page is ready.',
    submit: 'Create account',
  },
  forgot: {
    kicker: 'Password',
    title: 'Reset your password.',
    intro: 'Enter your email address and we will send you a code to choose a new password.',
    submit: 'Send code',
  },
  reset: {
    kicker: 'Password',
    title: 'Choose a new password.',
    intro: 'Enter the code from the email we sent you, and a new password of at least 8 characters.',
    submit: 'Save new password',
  },
  verify: {
    kicker: 'One last step',
    title: 'Confirm your email.',
    intro: 'Enter the code we sent to your email address. If nothing arrives, check your spam folder, or sign in if you already have an account.',
    submit: 'Confirm email',
  },
};

interface AuthPageProps {
  /** Opens the app. Resolves to false when the account has no session yet. */
  onAuthSuccess: () => Promise<boolean>;
}

export function AuthPage({ onAuthSuccess }: AuthPageProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; name?: string; code?: string }>({});

  const validateInputs = (): boolean => {
    const newErrors: { email?: string; password?: string; name?: string; code?: string } = {};

    const emailResult = emailSchema.safeParse(email);
    if (!emailResult.success) {
      newErrors.email = emailResult.error.errors[0].message;
    }

    if ((mode === 'reset' || mode === 'verify') && !/^\d{4,10}$/.test(code.trim())) {
      newErrors.code = 'Enter the code from the email';
    }

    if (mode !== 'forgot' && mode !== 'verify') {
      const passwordResult = (mode === 'login' ? passwordSchema : newPasswordSchema).safeParse(password);
      if (!passwordResult.success) {
        newErrors.password = passwordResult.error.errors[0].message;
      }
    }

    if (mode === 'signup') {
      const nameResult = nameSchema.safeParse(name);
      if (!nameResult.success) {
        newErrors.name = nameResult.error.errors[0].message;
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateInputs()) return;

    setIsSubmitting(true);

    try {
      if (mode === 'forgot') {
        const error = await requestPasswordResetCode(email);
        if (error) {
          toast.error('Could not send the code', { description: error });
          return;
        }
        toast.success('Check your email', {
          description: 'If an account exists for that address, a code is on its way.',
        });
        setCode('');
        setPassword('');
        setMode('reset');
      } else if (mode === 'reset') {
        const error = await resetPasswordWithCode(email, code, password);
        if (error) {
          toast.error('Could not change the password', { description: error });
          return;
        }
        setCode('');
        setPassword('');
        setMode('login');
        toast.success('Password changed', {
          description: 'You have been signed out on all devices. Sign in with your new password.',
        });
      } else if (mode === 'verify') {
        const error = await verifyEmailWithCode(email, code);
        if (error) {
          toast.error('Could not confirm your email', { description: error });
          return;
        }
        toast.success('Email confirmed');
        // Neon Auth signs the user in after confirming; otherwise they sign in themselves.
        if (!(await onAuthSuccess())) switchMode('login');
      } else if (mode === 'signup') {
        const redirectUrl = `${window.location.origin}/`;

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: redirectUrl,
            data: {
              // Neon Auth stores the account name from `displayName`.
              displayName: name.trim(),
              name: name.trim(),
            },
          },
        });

        // The account exists but has no session yet: the email address must be confirmed first.
        if (error?.code === 'session_not_found') {
          switchMode('verify');
          return;
        }

        if (error) {
          if (/already/i.test(error.message)) {
            toast.error('Account already exists', {
              description: 'Please login instead or use a different email.',
            });
            setMode('login');
          } else {
            toast.error('Signup failed', {
              description: error.message,
            });
          }
          return;
        }

        if (data.user) {
          if (await onAuthSuccess()) {
            toast.success('Account created!', {
              description: 'You are now logged in.',
            });
          } else {
            toast.success('Account created!', {
              description: 'Confirm your email address if we sent you a message, then sign in.',
            });
            switchMode('login');
          }
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) {
          if (error.code === 'email_not_confirmed') {
            const sendError = await sendVerificationCode(email);
            switchMode('verify');
            if (sendError) toast.error('Could not send the code', { description: sendError });
          } else if (error.message.includes('Invalid login credentials')) {
            toast.error('Invalid credentials', {
              description: 'Please check your email and password.',
            });
          } else {
            toast.error('Login failed', {
              description: error.message,
            });
          }
          return;
        }

        if (data.user) {
          if (await onAuthSuccess()) {
            toast.success('Welcome back!');
          } else {
            toast.error('Could not open your account', {
              description: 'You were signed in, but the session did not start. Please try again.',
            });
          }
        }
      }
    } catch (error) {
      console.error('Auth error:', error);
      toast.error('Something went wrong', {
        description: 'Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setPassword('');
    setCode('');
    setErrors({});
  };

  const resendCode = async () => {
    setIsSubmitting(true);
    try {
      const error = await sendVerificationCode(email);
      if (error) toast.error('Could not send the code', { description: error });
      else toast.success('A new code is on its way');
    } catch {
      toast.error('Could not send the code', { description: 'Check your connection and try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    'w-full border-b border-border bg-transparent px-0 py-3 text-base text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-foreground disabled:opacity-50';
  const labelClass =
    'mb-1 block font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground';

  return (
    <div className="paper-ink fixed inset-0 overflow-auto">
      <div className="grid min-h-full lg:grid-cols-[1.05fr_1fr]">
        {/* Editorial panel */}
        <aside className="relative hidden flex-col justify-between bg-foreground p-12 text-background lg:flex">
          <div className="flex items-center gap-3">
            <img src={appIcon.url} alt="Zuno Goal app icon" width={40} height={40} className="h-9 w-9 rounded-lg" />
            <span className="font-display text-lg font-semibold tracking-tight">Zuno Goal</span>
          </div>

          <div>
            <p className="mb-6 font-mono text-[11px] uppercase tracking-[0.32em] opacity-60">
              Plan · Focus · Repeat
            </p>
            <h2 className="font-display text-5xl font-semibold leading-[1.02] xl:text-6xl">
              A quiet place
              <br />
              for loud
              <br />
              ambitions.
            </h2>
            <p className="mt-6 max-w-sm text-sm leading-relaxed opacity-70">
              Calendar, tasks, habits, focus timer and long-term goal maps — set on one clean page.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-6 border-t border-background/20 pt-6 font-mono text-[11px] uppercase tracking-[0.2em] opacity-70">
            <span>Plan days</span>
            <span>Build habits</span>
            <span>Stay focused</span>
          </div>
        </aside>

        {/* Form */}
        <main className="rule-grid flex items-center justify-center px-5 py-12 sm:px-10">
          <div className="w-full max-w-md">
            <div className="mb-10 flex items-center gap-3 lg:hidden">
              <img src={appIcon.url} alt="Zuno Goal app icon" width={40} height={40} className="h-9 w-9 rounded-lg" />
              <span className="font-display text-lg font-semibold tracking-tight">Zuno Goal</span>
            </div>

            <p className="font-mono text-[11px] uppercase tracking-[0.32em] text-muted-foreground">
              {COPY[mode].kicker}
            </p>
            <h1 className="mt-3 font-display text-4xl font-semibold leading-tight sm:text-5xl">
              {COPY[mode].title}
            </h1>
            <p className="mt-3 text-sm text-muted-foreground">
              {COPY[mode].intro}
            </p>

            <form onSubmit={handleSubmit} className="mt-8 space-y-6">
              {mode === 'signup' && (
                <div>
                  <label htmlFor="name" className={labelClass}>
                    Your name
                  </label>
                  <input
                    type="text"
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jane Doe"
                    className={inputClass}
                    disabled={isSubmitting}
                  />
                  {errors.name && <p className="mt-2 text-xs text-destructive">{errors.name}</p>}
                </div>
              )}

              <div>
                <label htmlFor="email" className={labelClass}>
                  Email address
                </label>
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={inputClass}
                  autoFocus={mode === 'login'}
                  disabled={isSubmitting}
                />
                {errors.email && <p className="mt-2 text-xs text-destructive">{errors.email}</p>}
              </div>

              {(mode === 'reset' || mode === 'verify') && (
                <div>
                  <label htmlFor="code" className={labelClass}>
                    Code from email
                  </label>
                  <input
                    type="text"
                    id="code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="123456"
                    className={inputClass}
                    disabled={isSubmitting}
                  />
                  {errors.code && <p className="mt-2 text-xs text-destructive">{errors.code}</p>}
                  {mode === 'verify' && (
                    <button
                      type="button"
                      onClick={resendCode}
                      disabled={isSubmitting}
                      className="mt-3 text-sm text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
                    >
                      Send a new code
                    </button>
                  )}
                </div>
              )}

              {mode !== 'forgot' && mode !== 'verify' && (
              <div>
                <label htmlFor="password" className={labelClass}>
                  {mode === 'reset' ? 'New password' : 'Password'}
                </label>
                <input
                  type="password"
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'reset' || mode === 'signup' ? 'At least 8 characters' : 'Enter your password'}
                  className={inputClass}
                  disabled={isSubmitting}
                />
                {errors.password && (
                  <p className="mt-2 text-xs text-destructive">{errors.password}</p>
                )}
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="mt-3 text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-full bg-foreground px-6 py-4 text-sm font-semibold uppercase tracking-[0.14em] text-background transition-transform active:scale-[0.98] disabled:opacity-50"
              >
                {isSubmitting ? 'Please wait…' : COPY[mode].submit}
              </button>
            </form>

            <div className="mt-8 flex flex-col gap-2 border-t border-border pt-6">
              <button
                type="button"
                onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')}
                className="text-left text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                {mode === 'login'
                  ? "Don't have an account? Sign up →"
                  : mode === 'signup'
                    ? 'Already have an account? Sign in →'
                    : 'Back to sign in →'}
              </button>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                Your data is stored securely and encrypted
              </p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
