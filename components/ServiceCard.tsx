import React from 'react';
import { Service } from '../types';
import { ArrowRight, Star, Landmark, GraduationCap, Monitor } from 'lucide-react';
import { getMediaUrl } from '../src/api/axios';

export type ServiceCardHoverEffect =
  | 'lift-glow'
  | 'rainbow-border'
  | 'glass-shine'
  | 'tilt-3d'
  | 'border-pulse';

interface ServiceCardProps {
  service: Service;
  onApply: (service: Service) => void;
  hoverEffect?: ServiceCardHoverEffect;
}

const COLOR_STYLES: Record<
  string,
  {
    borderGrad: string;
    badgeBg: string;
    btnGrad: string;
    glowShadow: string;
    ringHover: string;
  }
> = {
  blue: {
    borderGrad: 'from-blue-400/55 via-sky-300/40 to-amber-300/50 dark:from-blue-500/35 dark:via-sky-500/25 dark:to-amber-400/25',
    badgeBg: 'bg-[#1d4ed8]',
    btnGrad: 'bg-gradient-to-r from-[#1e40af] to-[#38bdf8] hover:from-[#1e3a8a] hover:to-[#0284c7]',
    glowShadow: 'hover:shadow-[0_16px_38px_-10px_rgba(37,99,235,0.32)]',
    ringHover: 'group-hover:ring-2 group-hover:ring-blue-400/45'
  },
  green: {
    borderGrad: 'from-emerald-400/55 via-teal-300/40 to-sky-300/50 dark:from-emerald-500/35 dark:via-teal-500/25 dark:to-sky-400/25',
    badgeBg: 'bg-[#059669]',
    btnGrad: 'bg-gradient-to-r from-[#059669] to-[#22c55e] hover:from-[#047857] hover:to-[#16a34a]',
    glowShadow: 'hover:shadow-[0_16px_38px_-10px_rgba(16,185,129,0.32)]',
    ringHover: 'group-hover:ring-2 group-hover:ring-emerald-400/45'
  },
  orange: {
    borderGrad: 'from-rose-300/55 via-orange-400/45 to-amber-300/50 dark:from-rose-500/30 dark:via-orange-500/35 dark:to-amber-400/25',
    badgeBg: 'bg-[#ea580c]',
    btnGrad: 'bg-gradient-to-r from-[#ea580c] to-[#f59e0b] hover:from-[#c2410c] hover:to-[#d97706]',
    glowShadow: 'hover:shadow-[0_16px_38px_-10px_rgba(249,115,22,0.32)]',
    ringHover: 'group-hover:ring-2 group-hover:ring-orange-400/45'
  },
  red: {
    borderGrad: 'from-rose-400/55 via-pink-300/40 to-amber-300/50 dark:from-rose-500/35 dark:via-pink-500/25 dark:to-amber-400/25',
    badgeBg: 'bg-[#be123c]',
    btnGrad: 'bg-gradient-to-r from-[#9f1239] to-[#e11d48] hover:from-[#881337] hover:to-[#be123c]',
    glowShadow: 'hover:shadow-[0_16px_38px_-10px_rgba(225,29,72,0.32)]',
    ringHover: 'group-hover:ring-2 group-hover:ring-rose-400/45'
  },
  purple: {
    borderGrad: 'from-violet-400/55 via-indigo-300/40 to-amber-300/50 dark:from-violet-500/35 dark:via-indigo-500/25 dark:to-amber-400/25',
    badgeBg: 'bg-[#6d28d9]',
    btnGrad: 'bg-gradient-to-r from-[#6d28d9] to-[#8b5cf6] hover:from-[#5b21b6] hover:to-[#7c3aed]',
    glowShadow: 'hover:shadow-[0_16px_38px_-10px_rgba(124,58,237,0.32)]',
    ringHover: 'group-hover:ring-2 group-hover:ring-violet-400/45'
  }
};

const getCategoryIcon = (category?: string) => {
  const cat = (category || '').toLowerCase();
  if (cat.includes('acad') || cat.includes('edu') || cat.includes('student')) return GraduationCap;
  if (cat.includes('dig') || cat.includes('tech') || cat.includes('online')) return Monitor;
  return Landmark;
};

export const ServiceCard: React.FC<ServiceCardProps> = ({
  service,
  onApply,
  hoverEffect = 'lift-glow'
}) => {
  const palette = COLOR_STYLES[service.color] ?? COLOR_STYLES.blue;
  const CategoryIcon = getCategoryIcon(service.category);

  const handleClick = () => {
    if (service.externalLink) {
      window.open(service.externalLink, '_blank', 'noopener,noreferrer');
    } else {
      onApply(service);
    }
  };

  const wrapperHoverClass =
    hoverEffect === 'lift-glow'
      ? `hover:-translate-y-2 ${palette.glowShadow}`
      : hoverEffect === 'rainbow-border'
      ? 'dcc-svc-rainbow hover:-translate-y-1.5 hover:shadow-[0_14px_34px_-10px_rgba(59,130,246,0.28)]'
      : hoverEffect === 'glass-shine'
      ? `hover:-translate-y-1.5 ${palette.glowShadow}`
      : hoverEffect === 'tilt-3d'
      ? `hover:[transform:perspective(900px)_rotateX(3deg)_rotateY(-3deg)_translateY(-6px)_scale(1.015)] ${palette.glowShadow}`
      : `hover:scale-[1.025] ${palette.ringHover} ${palette.glowShadow}`;

  return (
    <div
      className={`group relative rounded-xl p-[1px] bg-gradient-to-br ${palette.borderGrad} shadow-[0_4px_18px_-6px_rgba(15,23,42,0.08)] transition-all duration-400 ease-out flex flex-col overflow-hidden ${wrapperHoverClass}`}
    >
      {/* Rainbow Border Sweep Overlay (for rainbow-border hover mode) */}
      {hoverEffect === 'rainbow-border' && (
        <div
          className="pointer-events-none absolute -inset-[80%] opacity-0 group-hover:opacity-100 transition-opacity duration-300 group-hover:animate-[spin_2.6s_linear_infinite]"
          style={{
            background:
              'conic-gradient(from 0deg, #ef4444, #f59e0b, #10b981, #06b6d4, #3b82f6, #8b5cf6, #ec4899, #ef4444)'
          }}
        />
      )}

      {/* Inner Card Surface */}
      <div className="relative z-10 bg-white dark:bg-slate-900 rounded-[11px] overflow-hidden flex flex-col flex-1">
        {/* Diagonal Glass Shine Beam (for glass-shine hover mode) */}
        {hoverEffect === 'glass-shine' && (
          <div className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-[180%] transition-transform duration-700 ease-out z-20 bg-gradient-to-r from-transparent via-white/45 dark:via-white/15 to-transparent skew-x-[-22deg]" />
        )}

        {/* ── Top Image Area ── */}
        <div className="relative p-1.5 md:p-2 overflow-hidden shrink-0">
          <div className="w-full aspect-[16/10] rounded-lg overflow-hidden bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-white/5">
            <img
              src={getMediaUrl(service.image)}
              alt={service.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain transition-transform duration-500 ease-out group-hover:scale-105"
              onError={(e) =>
                (e.currentTarget.src = 'https://placehold.co/400x200/f8fafc/94a3b8?text=Load+Error')
              }
            />
          </div>

          {/* Small Icon-Only Category Badge */}
          <div
            title={service.category}
            aria-label={service.category}
            className={`absolute top-2.5 left-2.5 md:top-3 md:left-3 ${palette.badgeBg} text-white w-6 h-6 md:w-7 md:h-7 rounded-full flex items-center justify-center shadow-md ring-2 ring-white/90 dark:ring-slate-900/90`}
          >
            <CategoryIcon className="w-3 h-3 md:w-3.5 md:h-3.5" />
          </div>
        </div>

        {/* ── Card Body ── */}
        <div className="px-2.5 pt-1.5 pb-2.5 md:px-4 md:pt-2 md:pb-4 flex flex-col flex-1">
          {/* Title + Golden Star */}
          <div className="flex items-start justify-between gap-2 mb-1">
            <h3 className="text-[12px] md:text-[15px] font-black text-slate-900 dark:text-white leading-snug tracking-tight line-clamp-1">
              {service.title}
            </h3>
            <Star className="w-4 h-4 text-amber-400 fill-amber-100/80 dark:fill-amber-400/20 shrink-0 mt-0.5 group-hover:scale-110 transition-transform" />
          </div>

          {/* Description */}
          <p className="text-[10px] md:text-[12px] text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2 mb-2.5 md:mb-3.5 font-medium">
            {service.description}
          </p>

          {/* ── Footer: Fee | Gradient Apply Button ── */}
          <div className="mt-auto pt-1 flex items-center justify-between gap-1.5 md:gap-2">
            <div className="flex items-center gap-2 md:gap-3 min-w-0">
              <div>
                <p className="text-[8px] md:text-[9px] font-extrabold uppercase tracking-widest text-slate-400 dark:text-slate-500 leading-none">
                  Fee Starts
                </p>
                <p className="text-[13px] md:text-[17px] mt-0.5 font-black text-slate-900 dark:text-white leading-none">
                  ₹{service.fee}
                </p>
              </div>
              <div className="hidden sm:block w-px h-6 bg-slate-200 dark:bg-white/10" />
            </div>

            <button
              type="button"
              onClick={handleClick}
              className={`${palette.btnGrad} text-white flex items-center gap-1 md:gap-1.5 px-2.5 py-1.5 md:px-4 md:py-2 rounded-full text-[9px] md:text-[11px] font-black uppercase tracking-wide transition-all duration-300 group-hover:scale-105 active:scale-95 shadow-md whitespace-nowrap cursor-pointer`}
            >
              <span>{service.externalLink ? 'Visit Site' : 'Apply Now'}</span>
              <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
