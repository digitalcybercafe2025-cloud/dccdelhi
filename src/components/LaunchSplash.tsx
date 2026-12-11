import React, { useEffect, useState } from 'react';
import { Check, Printer, CreditCard, Globe, FileCheck2, ShieldCheck, BookOpen, Fingerprint } from 'lucide-react';

interface LaunchSplashProps {
  onComplete: () => void;
}

const ORBIT_ITEMS = [
  { label: 'Print', icon: Printer, color: 'text-blue-600', bg: 'bg-blue-50', pos: 'left-[4%] bottom-[22%] sm:left-[8%] sm:bottom-[20%]' },
  { label: 'ID Card', icon: CreditCard, color: 'text-sky-600', bg: 'bg-sky-50', pos: 'left-[10%] top-[36%] sm:left-[14%] sm:top-[34%]' },
  { label: 'PAN', icon: ShieldCheck, color: 'text-indigo-600', bg: 'bg-indigo-50', pos: 'left-[24%] top-[12%] sm:left-[26%] sm:top-[12%]' },
  { label: 'Aadhaar', icon: Fingerprint, color: 'text-amber-600', bg: 'bg-amber-50', pos: 'left-1/2 -translate-x-1/2 top-[2%]' },
  { label: 'Passport', icon: BookOpen, color: 'text-slate-700', bg: 'bg-slate-100', pos: 'right-[24%] top-[12%] sm:right-[26%] sm:top-[12%]' },
  { label: 'Docs', icon: FileCheck2, color: 'text-amber-600', bg: 'bg-amber-50', pos: 'right-[10%] top-[36%] sm:right-[14%] sm:top-[34%]' },
  { label: 'Online', icon: Globe, color: 'text-blue-600', bg: 'bg-blue-50', pos: 'right-[4%] bottom-[22%] sm:right-[8%] sm:bottom-[20%]' },
];

const STEPS = [
  { label: 'Connecting', threshold: 15, status: 'Connecting Digital Services...' },
  { label: 'Loading', threshold: 40, status: 'Loading Your Documents...' },
  { label: 'Preparing', threshold: 70, status: 'Preparing Your Experience...' },
  { label: 'Almost Ready', threshold: 95, status: 'Almost Ready...' },
];

export const LaunchSplash: React.FC<LaunchSplashProps> = ({ onComplete }) => {
  const [progress, setProgress] = useState(0);
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    const start = performance.now();
    const duration = 1250; // Fast 1.25s total progress animation
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const ratio = Math.min(elapsed / duration, 1);
      // Smooth ease-out curve so it feels snappy and responsive
      const eased = 1 - Math.pow(1 - ratio, 2.2);
      const pct = Math.round(eased * 100);
      setProgress(pct);

      if (ratio < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setTimeout(() => {
          setFadingOut(true);
          setTimeout(onComplete, 260);
        }, 120);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [onComplete]);

  const currentStatus =
    progress < 30
      ? STEPS[0].status
      : progress < 60
        ? STEPS[1].status
        : progress < 88
          ? STEPS[2].status
          : STEPS[3].status;

  return (
    <div
      onClick={() => {
        setFadingOut(true);
        setTimeout(onComplete, 180);
      }}
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden select-none transition-opacity duration-300 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        background: 'radial-gradient(circle at 50% 40%, #ffffff 0%, #eef4ff 60%, #e2ecff 100%)',
      }}
    >
      {/* Top-Left Navy & Gold Wave Ribbon */}
      <svg
        viewBox="0 0 360 220"
        fill="none"
        className="pointer-events-none absolute top-0 left-0 w-56 sm:w-80 md:w-96 opacity-95"
      >
        <path d="M0 0 H320 C220 35, 130 105, 0 185 Z" fill="#0f295c" />
        <path
          d="M0 175 C120 100, 210 35, 345 0"
          stroke="url(#goldTop)"
          strokeWidth="6"
          fill="none"
        />
        <defs>
          <linearGradient id="goldTop" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#d97706" />
            <stop offset="50%" stopColor="#fcd34d" />
            <stop offset="100%" stopColor="#f59e0b" />
          </linearGradient>
        </defs>
      </svg>

      {/* Bottom-Right Navy & Gold Wave Ribbon */}
      <svg
        viewBox="0 0 360 220"
        fill="none"
        className="pointer-events-none absolute bottom-0 right-0 w-56 sm:w-80 md:w-96 opacity-95"
      >
        <path d="M360 220 H40 C140 185, 230 115, 360 35 Z" fill="#0f295c" />
        <path
          d="M360 45 C240 120, 150 185, 15 220"
          stroke="url(#goldBot)"
          strokeWidth="6"
          fill="none"
        />
        <defs>
          <linearGradient id="goldBot" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#f59e0b" />
            <stop offset="50%" stopColor="#fcd34d" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>
        </defs>
      </svg>

      {/* Main Content Wrapper */}
      <div className="relative z-10 w-full max-w-xl px-5 flex flex-col items-center">
        {/* Orbiting Service Cards + Center Laptop Portal */}
        <div className="relative w-full max-w-[460px] h-[220px] sm:h-[250px] flex items-end justify-center mb-3">
          {/* Glowing Golden Arc */}
          <svg
            viewBox="0 0 420 200"
            fill="none"
            className="pointer-events-none absolute inset-x-0 top-3 w-full h-44 opacity-75"
          >
            <path
              d="M35 170 A 175 145 0 0 1 385 170"
              stroke="url(#arcGold)"
              strokeWidth="2.5"
              strokeDasharray="6 6"
            />
            <defs>
              <linearGradient id="arcGold" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#93c5fd" stopOpacity="0.2" />
                <stop offset="50%" stopColor="#f59e0b" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#93c5fd" stopOpacity="0.2" />
              </linearGradient>
            </defs>
          </svg>

          {/* Floating Service Mini-Cards */}
          {ORBIT_ITEMS.map((item, idx) => {
            const Icon = item.icon;
            const active = progress >= idx * 12;
            return (
              <div
                key={item.label}
                style={{ transitionDelay: `${idx * 45}ms` }}
                className={`absolute ${item.pos} w-11 h-11 sm:w-13 sm:h-13 rounded-2xl bg-white border border-slate-100 shadow-[0_8px_22px_-6px_rgba(37,99,235,0.2)] flex flex-col items-center justify-center gap-0.5 transition-all duration-300 ${
                  active ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-75 translate-y-3'
                }`}
              >
                <div className={`w-6 h-6 sm:w-7 sm:h-7 rounded-lg ${item.bg} ${item.color} flex items-center justify-center`}>
                  <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </div>
                <span className="text-[8px] sm:text-[9px] font-extrabold text-slate-600 leading-none">{item.label}</span>
              </div>
            );
          })}

          {/* Center Laptop Shop Portal Icon */}
          <div className="relative z-10 mb-2 flex flex-col items-center animate-in zoom-in-90 duration-300">
            <div className="absolute -inset-4 rounded-full bg-gradient-to-tr from-blue-400/25 via-sky-300/20 to-amber-300/25 blur-xl" />
            <div className="relative w-28 sm:w-32">
              {/* Striped Shop Awning */}
              <div className="mx-auto w-24 sm:w-28 h-4 rounded-t-lg bg-gradient-to-r from-blue-600 via-sky-400 to-blue-600 border-b-2 border-blue-700 shadow-sm flex overflow-hidden">
                {[0, 1, 2, 3, 4, 5].map((stripe) => (
                  <div
                    key={stripe}
                    className={`flex-1 h-full ${stripe % 2 === 0 ? 'bg-blue-600' : 'bg-white/95'}`}
                  />
                ))}
              </div>
              {/* Laptop Screen */}
              <div className="mx-auto w-22 sm:w-24 h-16 sm:h-18 bg-gradient-to-b from-slate-800 to-slate-900 rounded-b-lg p-1.5 shadow-lg border border-slate-700 flex items-center justify-center">
                <div className="w-full h-full rounded bg-gradient-to-br from-sky-100 to-blue-50 flex items-center justify-center relative">
                  <div className="w-9 h-10 rounded bg-white shadow-xs border border-blue-100 flex flex-col items-center justify-center p-1 gap-1">
                    <div className="w-5 h-1 rounded-full bg-blue-400" />
                    <div className="w-6 h-0.5 rounded-full bg-slate-200" />
                    <div className="w-5 h-0.5 rounded-full bg-slate-200" />
                  </div>
                  <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-sm ring-2 ring-white">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </div>
                </div>
              </div>
              {/* Laptop Base */}
              <div className="mx-auto w-28 sm:w-32 h-2 rounded-b-full bg-gradient-to-r from-slate-300 via-slate-100 to-slate-300 shadow-md border-t border-white" />
            </div>
          </div>
        </div>

        {/* Brand Title */}
        <h1 className="text-2xl sm:text-3xl font-black text-[#0f295c] tracking-tight text-center">
          Digital Cyber Cafe
        </h1>

        {/* Status Spinner + Text */}
        <div className="mt-1.5 flex items-center justify-center gap-2 text-xs sm:text-sm font-bold text-slate-600">
          <span className="w-3.5 h-3.5 rounded-full border-2 border-blue-200 border-t-blue-600 animate-spin" />
          <span>{currentStatus}</span>
        </div>

        {/* Progress Bar + Percentage */}
        <div className="mt-4 w-full max-w-md flex items-center gap-3">
          <div className="flex-1 h-2.5 rounded-full bg-slate-200/80 overflow-hidden shadow-inner">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-600 via-sky-500 to-indigo-600 transition-all duration-75"
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="text-xs font-black text-[#0f295c] tabular-nums w-10 text-right">
            {progress}%
          </span>
        </div>

        {/* 4 Step Checkmarks */}
        <div className="mt-3.5 flex flex-wrap items-center justify-center gap-3 sm:gap-5">
          {STEPS.map((step) => {
            const done = progress >= step.threshold;
            return (
              <div
                key={step.label}
                className={`flex items-center gap-1.5 text-[11px] font-bold transition-colors duration-200 ${
                  done ? 'text-[#0f295c]' : 'text-slate-400'
                }`}
              >
                <span
                  className={`w-4 h-4 rounded-full flex items-center justify-center transition-all duration-200 ${
                    done
                      ? 'bg-blue-600 text-white shadow-xs shadow-blue-500/30 scale-100'
                      : 'bg-slate-200 text-slate-400 scale-90'
                  }`}
                >
                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                </span>
                <span>{step.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
