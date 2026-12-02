import React from 'react';
import { Home, LayoutGrid, User, History } from 'lucide-react';

interface MobileNavProps {
  onNavigate: (view: string) => void;
  currentView: string;
}

export const MobileNav: React.FC<MobileNavProps> = ({ onNavigate, currentView }) => {
  const navItems = [
    { name: 'Home', view: 'home', icon: Home },
    { name: 'Services', view: 'services', icon: LayoutGrid },
    { name: 'About', view: 'about', icon: User },
    { name: 'Tracker', view: 'tracker', icon: History }
  ];

  return (
    <div className="md:hidden fixed bottom-2.5 left-3 right-3 z-[100] pointer-events-none">
      <div className="pointer-events-auto rounded-full p-[1.25px] bg-gradient-to-r from-rose-400/60 via-amber-400/50 via-emerald-400/50 to-sky-400/60 dark:from-blue-500/40 dark:via-emerald-500/35 dark:to-purple-500/40 shadow-[0_10px_32px_-6px_rgba(15,23,42,0.18)]">
        <nav
          aria-label="Mobile Navigation"
          className="rounded-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl px-2 py-1.5 grid grid-cols-4 items-center gap-1"
        >
          {navItems.map((item) => {
            const isActive = currentView === item.view;
            const Icon = item.icon;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => onNavigate(item.view)}
                className={`flex flex-col items-center justify-center py-1.5 px-2 rounded-full transition-all duration-300 cursor-pointer ${
                  isActive
                    ? 'bg-rose-50/90 dark:bg-emerald-500/15 text-rose-600 dark:text-emerald-400 shadow-2xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Icon
                  className={`w-5 h-5 transition-transform duration-300 ${
                    isActive ? 'scale-105 stroke-[2.3]' : 'stroke-[1.9]'
                  }`}
                />
                <span className="text-[9.5px] font-black uppercase tracking-wider mt-0.5 leading-none">
                  {item.name}
                </span>
                <span
                  className={`w-1 h-1 rounded-full mt-0.5 transition-all duration-300 ${
                    isActive
                      ? 'bg-rose-500 dark:bg-emerald-400 opacity-100 scale-100'
                      : 'opacity-0 scale-0'
                  }`}
                />
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
