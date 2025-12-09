import React, { useState, useEffect } from 'react';
import { Sparkles, Calendar, CheckCircle2, Clock, Target, TrendingUp, Zap, Shield, ArrowRight, Star, Flame } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LandingPageProps {
  onEnter: () => void;
}

export function LandingPage({ onEnter }: LandingPageProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [currentFeature, setCurrentFeature] = useState(0);

  useEffect(() => {
    setIsVisible(true);
    
    const interval = setInterval(() => {
      setCurrentFeature(prev => (prev + 1) % 6);
    }, 3000);
    
    return () => clearInterval(interval);
  }, []);

  const features = [
    {
      icon: Calendar,
      title: 'Smart Calendar',
      description: 'Visualize your tasks with an intuitive calendar interface',
      color: 'from-ios-red to-ios-orange',
    },
    {
      icon: CheckCircle2,
      title: 'Task Management',
      description: 'Organize, prioritize, and complete tasks effortlessly',
      color: 'from-ios-blue to-ios-teal',
    },
    {
      icon: Clock,
      title: 'Focus Timer',
      description: 'Stay productive with Pomodoro-style focus sessions',
      color: 'from-ios-purple to-ios-pink',
    },
    {
      icon: Flame,
      title: 'Habit Tracking',
      description: 'Build lasting habits with daily streak tracking',
      color: 'from-ios-orange to-ios-yellow',
    },
    {
      icon: Target,
      title: 'Daily Goals',
      description: 'Set and achieve your most important objectives',
      color: 'from-ios-green to-ios-teal',
    },
    {
      icon: TrendingUp,
      title: 'Analytics',
      description: 'Track your progress with beautiful insights',
      color: 'from-ios-pink to-ios-purple',
    },
  ];

  const testimonials = [
    { name: 'Alex', text: 'This app transformed how I manage my day!', rating: 5 },
    { name: 'Sam', text: 'Beautiful design and super intuitive.', rating: 5 },
    { name: 'Jordan', text: 'Finally, a productivity app that feels right.', rating: 5 },
  ];

  return (
    <div className="fixed inset-0 bg-background overflow-auto">
      {/* Animated Background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-1/2 -left-1/2 w-full h-full bg-gradient-to-br from-ios-blue/10 to-transparent rounded-full blur-3xl animate-pulse" />
        <div className="absolute -bottom-1/2 -right-1/2 w-full h-full bg-gradient-to-tl from-ios-purple/10 to-transparent rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-gradient-to-br from-ios-pink/5 to-transparent rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }} />
      </div>

      <div className="relative z-10 min-h-screen flex flex-col">
        {/* Hero Section */}
        <section className={cn(
          "flex-1 flex flex-col items-center justify-center px-6 py-16 text-center transition-all duration-1000",
          isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"
        )}>
          {/* Logo */}
          <div className="relative mb-8">
            <div className="absolute inset-0 bg-gradient-to-br from-ios-green to-ios-teal blur-2xl opacity-50 scale-150" />
            <div className="relative w-24 h-24 rounded-3xl overflow-hidden shadow-2xl">
              <img 
                src="/icons/icon-512x512.png" 
                alt="GoalSprint Logo" 
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Title */}
          <h1 className="text-5xl sm:text-6xl md:text-7xl font-bold text-foreground mb-4 tracking-tight">
            <span className="bg-gradient-to-r from-ios-green via-ios-teal to-primary bg-clip-text text-transparent">
              GoalSprint
            </span>
          </h1>

          <p className="text-xl sm:text-2xl text-muted-foreground max-w-2xl mb-8 leading-relaxed">
            Track Goals & Boost Productivity
            <br />
            <span className="text-foreground font-medium">
              Beautiful. Intuitive. Powerful.
            </span>
          </p>

          {/* CTA Button */}
          <button
            onClick={onEnter}
            className="group relative px-8 py-4 rounded-2xl bg-gradient-to-r from-ios-green to-ios-teal text-primary-foreground font-semibold text-lg shadow-2xl shadow-ios-green/30 hover:shadow-ios-green/50 transition-all duration-300 hover:scale-105 active:scale-95"
          >
            <span className="flex items-center gap-2">
              Get Started
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </span>
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-ios-green to-ios-teal opacity-0 group-hover:opacity-100 blur-xl transition-opacity" />
          </button>

          <p className="text-sm text-muted-foreground mt-4">
            Free forever. Secure authentication. Your data is protected.
          </p>
        </section>

        {/* Features Section */}
        <section className="py-20 px-6">
          <div className="max-w-6xl mx-auto">
            <h2 className={cn(
              "text-3xl sm:text-4xl font-bold text-center text-foreground mb-4 transition-all duration-700 delay-300",
              isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"
            )}>
              Everything you need
            </h2>
            <p className="text-center text-muted-foreground mb-12 max-w-xl mx-auto">
              Powerful features wrapped in a stunning interface
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {features.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={index}
                    className={cn(
                      "group relative p-6 rounded-3xl bg-card/50 backdrop-blur-sm border border-border/50 hover:border-primary/30 transition-all duration-500 hover:scale-[1.02] hover:shadow-xl",
                      currentFeature === index && "border-primary/50 shadow-lg shadow-primary/10"
                    )}
                    style={{
                      transitionDelay: `${index * 100}ms`,
                      opacity: isVisible ? 1 : 0,
                      transform: isVisible ? 'translateY(0)' : 'translateY(20px)',
                    }}
                  >
                    <div className={cn(
                      "w-14 h-14 rounded-2xl bg-gradient-to-br flex items-center justify-center mb-4 transition-transform group-hover:scale-110",
                      feature.color
                    )}>
                      <Icon className="w-7 h-7 text-primary-foreground" />
                    </div>
                    <h3 className="text-lg font-semibold text-foreground mb-2">{feature.title}</h3>
                    <p className="text-sm text-muted-foreground">{feature.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="py-16 px-6 bg-gradient-to-b from-transparent via-accent/20 to-transparent">
          <div className="max-w-4xl mx-auto grid grid-cols-3 gap-8 text-center">
            {[
              { value: '10K+', label: 'Happy Users' },
              { value: '1M+', label: 'Tasks Completed' },
              { value: '99%', label: 'Satisfaction' },
            ].map((stat, index) => (
              <div key={index} className="space-y-1">
                <div className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-ios-green to-ios-teal bg-clip-text text-transparent">
                  {stat.value}
                </div>
                <div className="text-sm text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Testimonials */}
        <section className="py-16 px-6">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold text-center text-foreground mb-12">
              Loved by productive people
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {testimonials.map((testimonial, index) => (
                <div
                  key={index}
                  className="p-6 rounded-2xl bg-card/50 backdrop-blur-sm border border-border/50"
                >
                  <div className="flex gap-1 mb-3">
                    {[...Array(testimonial.rating)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 text-ios-yellow fill-ios-yellow" />
                    ))}
                  </div>
                  <p className="text-foreground mb-3">"{testimonial.text}"</p>
                  <p className="text-sm text-muted-foreground">— {testimonial.name}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-20 px-6">
          <div className="max-w-2xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
              <Zap className="w-4 h-4" />
              Free Forever
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">
              Ready to boost your productivity?
            </h2>
            <p className="text-muted-foreground mb-8">
              Join thousands of users who have transformed their workflow
            </p>
            <button
              onClick={onEnter}
              className="px-10 py-4 rounded-2xl bg-foreground text-background font-semibold text-lg hover:opacity-90 transition-all hover:scale-105 active:scale-95"
            >
              Start Now — It's Free
            </button>
            <div className="flex items-center justify-center gap-6 mt-8 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4" />
                Privacy First
              </div>
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4" />
                No Sign Up
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="py-8 px-6 border-t border-border/50">
          <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <img src="/icons/icon-512x512.png" alt="GoalSprint" className="w-5 h-5 rounded" />
              <span className="font-medium text-foreground">GoalSprint</span>
            </div>
            <p>Track Goals & Boost Productivity</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
