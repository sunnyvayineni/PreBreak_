'use client';

import React from 'react';
import { Moon, Sun } from 'lucide-react';

export const ThemeButton: React.FC = () => (
  <button
    onClick={() => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      localStorage.setItem('prebreak_theme', next);
    }}
    aria-label="Switch between light and dark"
    className="btn-quiet !px-2.5"
  >
    <Moon className="h-4 w-4 dark:hidden" aria-hidden />
    <Sun className="hidden h-4 w-4 dark:block" aria-hidden />
  </button>
);
