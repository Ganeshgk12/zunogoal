import React, { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Sparkles } from 'lucide-react';

export function WelcomeScreen() {
  const [name, setName] = useState('');
  const { setUserName } = useApp();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      setUserName(name.trim());
    }
  };

  return (
    <div className="fixed inset-0 wallpaper flex items-center justify-center p-4">
      <div className="glass-panel p-8 sm:p-12 max-w-md w-full animate-scale-in">
        <div className="text-center mb-8">
          <div className="w-20 h-20 mx-auto mb-6 rounded-3xl bg-gradient-to-br from-primary to-ios-purple flex items-center justify-center shadow-glow">
            <Sparkles className="w-10 h-10 text-primary-foreground" />
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-2">Welcome</h1>
          <p className="text-muted-foreground">
            Your personal productivity companion
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-foreground mb-2">
              What should I call you?
            </label>
            <input
              type="text"
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name"
              className="w-full px-4 py-3 rounded-xl bg-secondary/50 border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-foreground placeholder:text-muted-foreground"
              autoFocus
            />
          </div>

          <button
            type="submit"
            disabled={!name.trim()}
            className="w-full py-3 px-6 rounded-xl bg-primary text-primary-foreground font-semibold transition-all duration-200 hover:opacity-90 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Get Started
          </button>
        </form>

        <p className="text-xs text-muted-foreground text-center mt-6">
          Your data is stored locally on your device
        </p>
      </div>
    </div>
  );
}
