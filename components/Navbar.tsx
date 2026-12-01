
import React from 'react';
import { ThemeToggle } from './ThemeToggle';
import { Home, LayoutGrid, Users, MapPin } from 'lucide-react';

import { ThemeColor } from '../types';

interface NavbarProps {
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
  themeColor: ThemeColor;
  setThemeColor: (color: ThemeColor) => void;
  onNavigate: (view: string) => void;
  currentView: string;
}

export const Navbar: React.FC<NavbarProps> = ({ darkMode, setDarkMode, themeColor, setThemeColor, onNavigate, currentView }) => {
  const navItems = [
    { name: 'Home', view: 'home', icon: Home },
    { name: 'Services', view: 'services', icon: LayoutGrid },
    { name: 'About Us', view: 'about', icon: Users },
    { name: 'Tracker', view: 'tracker', icon: MapPin },
  ];

  return (
    <nav className="sticky top-0 z-50 glass-nav px-3 sm:px-4 md:px-8 py-2.5 md:py-3 transition-all duration-500">
      <style>{`
        @property --dcc-draw {
          syntax: '<angle>';
          initial-value: 0deg;
          inherits: false;
        }
        @property --dcc-flow {
          syntax: '<angle>';
          initial-value: 0deg;
          inherits: false;
        }
        @keyframes dccFlowSpin {
          0% {
            --dcc-flow: 0deg;
          }
          100% {
            --dcc-flow: 360deg;
          }
        }
        .dcc-nav-pill {
          position: relative;
          display: inline-flex;
          border-radius: 9999px;
          padding: 1.25px;
          background: rgba(203, 213, 225, 0.8);
          overflow: hidden;
          transition: transform 0.25s ease, box-shadow 0.3s ease;
        }
        .dark .dcc-nav-pill {
          background: rgba(255, 255, 255, 0.14);
        }
        .dcc-nav-pill::before {
          content: '';
          position: absolute;
          inset: 0;
          border-radius: 9999px;
          --dcc-draw: 0deg;
          --dcc-flow: 0deg;
          background: conic-gradient(
            from var(--dcc-flow),
            #ef4444 0deg,
            #f59e0b 65deg,
            #10b981 135deg,
            #06b6d4 205deg,
            #3b82f6 275deg,
            #ec4899 330deg,
            #ef4444 360deg
          );
          -webkit-mask-image: conic-gradient(
            from 270deg,
            #000 0deg,
            #000 var(--dcc-draw),
            transparent var(--dcc-draw)
          );
          mask-image: conic-gradient(
            from 270deg,
            #000 0deg,
            #000 var(--dcc-draw),
            transparent var(--dcc-draw)
          );
          opacity: 0;
          transition: --dcc-draw 0.7s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease;
          pointer-events: none;
        }
        .dcc-nav-pill:hover::before,
        .dcc-nav-pill.dcc-pill-active::before {
          --dcc-draw: 360deg;
          opacity: 1;
          animation: dccFlowSpin 2.8s linear infinite;
        }
        .dcc-nav-pill:hover,
        .dcc-nav-pill.dcc-pill-active {
          box-shadow: 0 3px 12px -2px rgba(59, 130, 246, 0.16);
        }
      `}</style>
      <div className="max-w-[1500px] mx-auto flex items-center justify-between gap-4 md:gap-8">
        {/* Left Brand Emblem + Title + Gateway Pill */}
        <div
          className="flex items-center gap-2 sm:gap-3 cursor-pointer group select-none shrink-0"
          onClick={() => onNavigate('home')}
        >
          {/* 3D Blue Square Emblem with D, Laptop, Pixels, Gold Swoosh & Green Shield */}
          <div className="relative w-10 h-10 sm:w-12 sm:h-12 md:w-[54px] md:h-[54px] shrink-0 group-hover:scale-105 transition-transform duration-500">
            <svg
              viewBox="0 0 120 120"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-full h-full drop-shadow-[0_6px_12px_rgba(0,45,140,0.3)]"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="dcc-blue-bg" x1="12" y1="8" x2="96" y2="108" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#1d74ff" />
                  <stop offset="45%" stopColor="#0044cc" />
                  <stop offset="100%" stopColor="#001b66" />
                </linearGradient>
                <linearGradient id="dcc-inner-gloss" x1="56" y1="12" x2="56" y2="62" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="dcc-gold-ring" x1="8" y1="95" x2="105" y2="48" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#b45309" />
                  <stop offset="28%" stopColor="#fde047" />
                  <stop offset="58%" stopColor="#f59e0b" />
                  <stop offset="85%" stopColor="#fef08a" />
                  <stop offset="100%" stopColor="#b45309" />
                </linearGradient>
                <linearGradient id="dcc-shield-grad" x1="82" y1="6" x2="108" y2="42" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#4ade80" />
                  <stop offset="55%" stopColor="#16a34a" />
                  <stop offset="100%" stopColor="#14532d" />
                </linearGradient>
                <linearGradient id="dcc-screen-grad" x1="40" y1="56" x2="78" y2="82" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#1e40af" />
                  <stop offset="100%" stopColor="#020b2d" />
                </linearGradient>
                <filter id="dcc-soft-shadow" x="-15%" y="-15%" width="130%" height="130%">
                  <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#000b29" floodOpacity="0.4" />
                </filter>
              </defs>

              {/* Rounded 3D Blue Base */}
              <rect x="10" y="14" width="90" height="90" rx="22" fill="url(#dcc-blue-bg)" />
              <rect x="11.5" y="15.5" width="87" height="87" rx="20.5" stroke="#60a5fa" strokeOpacity="0.4" strokeWidth="1.5" />
              <rect x="14" y="17" width="82" height="40" rx="18" fill="url(#dcc-inner-gloss)" />

              {/* Back thin gold orbit tail behind top-right of D */}
              <path
                d="M78 46 C98 52 106 64 98 76"
                stroke="url(#dcc-gold-ring)"
                strokeWidth="3.2"
                strokeLinecap="round"
                opacity="0.8"
              />

              {/* Bold Stylized White "D" */}
              <path
                d="M32 30 H58 C78 30 89 41 86 60 C83 79 70 89 50 89 H25 L32 30 Z M44 42 L40 77 H51 C63 77 71 70 73 59 C75 48 68 42 56 42 H44 Z"
                fill="#ffffff"
                filter="url(#dcc-soft-shadow)"
              />

              {/* Digital Pixel Cubes */}
              <rect x="75" y="27" width="6.5" height="6.5" rx="1.2" fill="#ffffff" />
              <rect x="84" y="25" width="4.5" height="4.5" rx="1" fill="#dbeafe" />
              <rect x="82" y="34" width="5.5" height="5.5" rx="1" fill="#eff6ff" opacity="0.9" />

              {/* Mini Laptop Inside D */}
              <g filter="url(#dcc-soft-shadow)">
                <rect x="38" y="54" width="40" height="27" rx="3.5" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" />
                <rect x="41.5" y="57.5" width="33" height="20" rx="1.5" fill="url(#dcc-screen-grad)" />
                {/* Screen glow highlight */}
                <path d="M41.5 57.5 H74.5 L62 77.5 H41.5 Z" fill="#3b82f6" fillOpacity="0.22" />
                {/* Laptop Base */}
                <path d="M33 82.5 H83 L80 86.5 H36 Z" fill="#e2e8f0" />
                <rect x="52" y="82.5" width="12" height="1.8" rx="0.9" fill="#64748b" />
                {/* Cursor Arrow on Laptop Screen */}
                <path
                  d="M55 62 L55 74 L58.5 70.8 L61.2 75.5 L63.5 74.3 L60.8 69.5 L65 69 Z"
                  fill="#ffffff"
                  stroke="#020b2d"
                  strokeWidth="0.9"
                  strokeLinejoin="round"
                />
              </g>

              {/* Foreground 3D Golden Swoosh Ring */}
              <path
                d="M15 62 C3 78 13 98 44 100 C74 102 104 83 103 61 C102 53 96 47 86 44 C94 49 97 56 95 63 C90 80 65 92 41 90 C19 88 11 75 18 61 Z"
                fill="url(#dcc-gold-ring)"
                filter="url(#dcc-soft-shadow)"
              />

              {/* Top-Right Emerald Green Verified Shield */}
              <g filter="url(#dcc-soft-shadow)">
                <path
                  d="M94 6 L110 11.5 V23.5 C110 34 103 41.5 94 45 C85 41.5 78 34 78 23.5 V11.5 L94 6 Z"
                  fill="url(#dcc-shield-grad)"
                  stroke="#ffffff"
                  strokeWidth="2.8"
                  strokeLinejoin="round"
                />
                <path
                  d="M87.5 24.5 L92 29 L101 19.5"
                  stroke="#ffffff"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            </svg>
          </div>

          {/* Thin Glowing Vertical Blue Divider */}
          <div className="hidden sm:block w-[1.5px] h-9 md:h-11 bg-gradient-to-b from-transparent via-blue-600/75 dark:via-sky-400/70 to-transparent rounded-full shrink-0" />

          {/* Brand Title + Golden Arc + Official Seva Gateway Pill */}
          <div className="flex flex-col items-start justify-center relative">
            {/* Golden Curved Arc above "Cyber Cafe" */}
            <div className="relative leading-none">
              <svg
                viewBox="0 0 180 18"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="hidden sm:block absolute -top-2.5 right-0 w-[62%] h-3 pointer-events-none"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="dcc-arc-gold" x1="0" y1="15" x2="180" y2="15" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#d97706" stopOpacity="0.2" />
                    <stop offset="25%" stopColor="#fde047" />
                    <stop offset="55%" stopColor="#eab308" />
                    <stop offset="85%" stopColor="#fef08a" />
                    <stop offset="100%" stopColor="#b45309" stopOpacity="0.25" />
                  </linearGradient>
                </defs>
                <path
                  d="M4 15 C45 1 135 1 176 14 C135 5.5 45 5.5 4 15 Z"
                  fill="url(#dcc-arc-gold)"
                />
              </svg>

              <span className="font-black text-[15px] sm:text-[20px] md:text-[23px] tracking-tight leading-none flex items-baseline gap-1">
                <span className="text-[#031338] dark:text-white transition-colors">Digital</span>
                <span className="text-[#0044cc] dark:text-sky-400 transition-colors">Cyber</span>
                <span className="text-[#031338] dark:text-white transition-colors">Cafe</span>
              </span>
            </div>

            {/* Bottom Gold-Bordered Navy Pill Row */}
            <div className="flex items-center gap-1.5 mt-1 w-full">
              <span className="hidden sm:block h-[1.5px] w-3 md:w-4 bg-gradient-to-r from-transparent to-amber-500 rounded-full" />

              <div className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-[2.5px] rounded-full bg-gradient-to-b from-[#072668] to-[#021238] border border-amber-400/90 shadow-[0_2px_8px_rgba(234,179,8,0.22)]">
                <span className="text-[7px] sm:text-[8.5px] md:text-[9px] font-extrabold text-white uppercase tracking-[0.16em] whitespace-nowrap leading-none">
                  Official Seva Gateway
                </span>
                {/* Hand Click Icon with Click Rays */}
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0 text-white"
                  aria-hidden="true"
                >
                  {/* Click burst rays */}
                  <path d="M9 2.5V5M5 4.5L6.8 6.3M13 4.5L11.2 6.3" stroke="#fde047" strokeWidth="1.8" strokeLinecap="round" />
                  {/* Pointer hand */}
                  <path
                    d="M9 7.5V14.2L7.2 12.6C6.5 12 5.4 12.1 4.9 12.8C4.4 13.5 4.5 14.4 5.1 15L9.4 19.6C10.1 20.4 11.1 20.8 12.2 20.8H16C17.8 20.8 19.2 19.4 19.2 17.6V12.5C19.2 11.6 18.5 10.9 17.6 10.9C17.2 10.9 16.8 11.1 16.5 11.3C16.3 10.5 15.6 9.9 14.7 9.9C14.3 9.9 13.9 10.1 13.6 10.3C13.4 9.5 12.7 9 11.9 9C11.5 9 11.1 9.1 10.8 9.4V7.5C10.8 6.7 10.2 6 9.9 6C9.3 6 9 6.7 9 7.5Z"
                    fill="#ffffff"
                    stroke="#021238"
                    strokeWidth="0.9"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              <span className="hidden sm:block h-[1.5px] w-3 md:w-4 bg-gradient-to-l from-transparent to-amber-500 rounded-full" />
            </div>
          </div>
        </div>

        {/* Right Side: Navigation Pills + Divider + Dark Mode Pill */}
        <div className="flex items-center gap-3 lg:gap-4 ml-auto">
          {/* Desktop Navigation Pills (hidden on mobile; MobileNav handles bottom links) */}
          <div className="hidden md:flex items-center gap-2.5 lg:gap-3.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.view;
              return (
                <button
                  key={item.view}
                  type="button"
                  onClick={() => onNavigate(item.view)}
                  className={`dcc-nav-pill group cursor-pointer active:scale-95 ${
                    isActive ? 'dcc-pill-active' : ''
                  }`}
                >
                  <span
                    className={`relative z-10 inline-flex items-center gap-2 px-3.5 lg:px-4 py-1.5 rounded-full bg-white dark:bg-slate-900 text-xs lg:text-[13px] font-extrabold tracking-tight transition-colors ${
                      isActive
                        ? 'text-slate-900 dark:text-white'
                        : 'text-slate-700 dark:text-slate-200 group-hover:text-slate-900 dark:group-hover:text-white'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 transition-colors ${
                        isActive
                          ? 'text-rose-500 dark:text-sky-400'
                          : 'text-slate-700 dark:text-slate-300 group-hover:text-blue-600 dark:group-hover:text-sky-400'
                      }`}
                    />
                    <span className="whitespace-nowrap">{item.name}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="hidden md:block w-px h-6 bg-slate-200 dark:bg-white/10" />

          <ThemeToggle
            darkMode={darkMode}
            setDarkMode={setDarkMode}
            themeColor={themeColor}
            setThemeColor={setThemeColor}
          />
        </div>
      </div>
    </nav>
  );
};
