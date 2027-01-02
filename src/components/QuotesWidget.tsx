import React, { useState, useEffect } from 'react';
import { Quote, RefreshCw } from 'lucide-react';

const QUOTES = [
  { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
  { text: "It always seems impossible until it's done.", author: "Nelson Mandela" },
  { text: "Don't watch the clock; do what it does. Keep going.", author: "Sam Levenson" },
  { text: "The only way to do great work is to love what you do.", author: "Steve Jobs" },
  { text: "Success is not final, failure is not fatal.", author: "Winston Churchill" },
  { text: "Your time is limited, don't waste it living someone else's life.", author: "Steve Jobs" },
  { text: "Focus on being productive instead of busy.", author: "Tim Ferriss" },
  { text: "The way to get started is to quit talking and begin doing.", author: "Walt Disney" },
  { text: "You don't have to be great to start, but you have to start to be great.", author: "Zig Ziglar" },
  { text: "Start where you are. Use what you have. Do what you can.", author: "Arthur Ashe" },
];

export function QuotesWidget() {
  const [quote, setQuote] = useState(QUOTES[0]);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    setQuote(QUOTES[Math.floor(Math.random() * QUOTES.length)]);
  }, []);

  const getNewQuote = () => {
    setIsAnimating(true);
    setTimeout(() => {
      let newQuote = QUOTES[Math.floor(Math.random() * QUOTES.length)];
      while (newQuote.text === quote.text) {
        newQuote = QUOTES[Math.floor(Math.random() * QUOTES.length)];
      }
      setQuote(newQuote);
      setIsAnimating(false);
    }, 300);
  };

  return (
    <div className="ios-card p-4 sm:p-6 animate-fade-in">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Quote className="w-5 h-5 text-ios-purple" />
          <h3 className="font-semibold text-foreground">Daily Inspiration</h3>
        </div>
        <button aria-label="Show another quote"
          onClick={getNewQuote}
          className="p-1.5 rounded-lg hover:bg-accent transition-colors"
        >
          <RefreshCw className={`w-4 h-4 text-muted-foreground ${isAnimating ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className={`transition-opacity duration-300 ${isAnimating ? 'opacity-0' : 'opacity-100'}`}>
        <p className="text-foreground italic leading-relaxed">"{quote.text}"</p>
        <p className="text-sm text-muted-foreground mt-2">— {quote.author}</p>
      </div>
    </div>
  );
}