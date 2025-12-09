import React, { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Sparkles, LogIn, UserPlus } from 'lucide-react';
import { toast } from 'sonner';

export function WelcomeScreen() {
  const [name, setName] = useState('');
  const [isLogin, setIsLogin] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { setUserName, loginWithUsername } = useApp();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    
    setIsSubmitting(true);
    
    try {
      if (isLogin) {
        const success = await loginWithUsername(name.trim());
        if (!success) {
          toast.error('User not found', {
            description: 'No account exists with that name. Try signing up instead.',
          });
        }
      } else {
        await setUserName(name.trim());
        toast.success('Welcome!', {
          description: 'Your account has been created.',
        });
      }
    } catch (error) {
      toast.error('Something went wrong', {
        description: 'Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 wallpaper flex items-center justify-center p-4">
      <div className="glass-panel p-8 sm:p-12 max-w-md w-full animate-scale-in">
        <div className="text-center mb-8">
          <div className="w-20 h-20 mx-auto mb-6 rounded-3xl bg-gradient-to-br from-primary to-ios-purple flex items-center justify-center shadow-glow">
            <Sparkles className="w-10 h-10 text-primary-foreground" />
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-2">
            {isLogin ? 'Welcome Back' : 'Welcome'}
          </h1>
          <p className="text-muted-foreground">
            {isLogin ? 'Sign in to continue' : 'Your personal productivity companion'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-foreground mb-2">
              {isLogin ? 'Your username' : 'What should I call you?'}
            </label>
            <input
              type="text"
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name"
              className="w-full px-4 py-3 rounded-xl bg-secondary/50 border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-foreground placeholder:text-muted-foreground"
              autoFocus
              disabled={isSubmitting}
            />
          </div>

          <button
            type="submit"
            disabled={!name.trim() || isSubmitting}
            className="w-full py-3 px-6 rounded-xl bg-primary text-primary-foreground font-semibold transition-all duration-200 hover:opacity-90 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <span>Please wait...</span>
            ) : isLogin ? (
              <>
                <LogIn className="w-5 h-5" />
                Sign In
              </>
            ) : (
              <>
                <UserPlus className="w-5 h-5" />
                Get Started
              </>
            )}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={() => setIsLogin(!isLogin)}
            className="text-sm text-primary hover:underline"
            disabled={isSubmitting}
          >
            {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
          </button>
        </div>

        <p className="text-xs text-muted-foreground text-center mt-6">
          Your data is securely stored in the cloud
        </p>
      </div>
    </div>
  );
}
