import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { ThemeColor } from '../types';

interface ThemeToggleProps {
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
  themeColor?: ThemeColor;
  setThemeColor?: (color: ThemeColor) => void;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ darkMode, setDarkMode }) => {
  return (
    <button
      type="button"
      onClick={() => setDarkMode(!darkMode)}
      className="group relative inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-white/15 shadow-[0_2px_10px_rgba(15,23,42,0.04)] hover:shadow-[0_4px_16px_rgba(99,102,241,0.16)] hover:border-indigo-300 dark:hover:border-amber-400/40 transition-all duration-300 active:scale-95 cursor-pointer shrink-0"
      aria-label="Toggle Dark Mode"
    >
      {darkMode ? (
        <>
          <Sun className="w-4 h-4 text-amber-400 group-hover:rotate-45 transition-transform duration-500 shrink-0" />
          <span className="text-[11px] sm:text-xs font-extrabold text-slate-800 dark:text-white whitespace-nowrap">
            Light Mode
          </span>
        </>
      ) : (
        <>
          <Moon className="w-4 h-4 text-indigo-600 group-hover:-rotate-12 transition-transform duration-500 shrink-0" />
          <span className="text-[11px] sm:text-xs font-extrabold text-slate-800 dark:text-white whitespace-nowrap">
            Dark Mode
          </span>
        </>
      )}
    </button>
  );
};
