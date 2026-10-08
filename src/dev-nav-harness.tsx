import React from 'react';
import { createRoot } from 'react-dom/client';
import { AppProvider } from '@/contexts/AppContext';
import { SideNav } from '@/components/SideNav';
import '@/index.css';

const e = React.createElement;
createRoot(document.getElementById('root')!).render(
  e(AppProvider, null,
    e('div', { className: 'wallpaper fixed inset-0' },
      e(SideNav)
    )
  )
);
