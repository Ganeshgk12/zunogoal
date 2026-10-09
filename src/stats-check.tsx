import React from 'react';
import { createRoot } from 'react-dom/client';
import { StatsView } from './components/StatsView';
import './index.css';
const root = document.getElementById('root');
if (root) createRoot(root).render(<div className="bg-background p-4 sm:p-8"><StatsView /></div>);
