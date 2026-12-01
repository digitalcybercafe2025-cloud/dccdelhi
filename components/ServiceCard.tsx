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
    borderGrad: 'from-blue-400/75 via-sky-300/60 to-amber-300/75 dark:from-blue-500/45 dark:via-sky-500/35 dark:to-amber-400/35',
    badgeBg: 'bg-[#1d4ed8]',
    btnGrad: 'bg-gradient-to-r from-[#1e40af] to-[#38bdf8] hover:from-[#1e3a8a] hover:to-[#0284c7]',
    glowShadow: 'hover:shadow-[0_16px_38px_-10px_rgba(37,99,235,0.32)]',
    ringHover: 'group-hover:ring-2 group-hover:ring-blue-400/45'
  },
  green: {
    borderGrad: 'from-emerald-400/75 via-teal-300/60 to-sky-300/75 dark:from-emerald-500/45 dark:via-teal-500/35 dark:to-sky-400/35',
    badgeBg: 'bg-[#059669]',
    btnGrad: 'bg-gradient-to-r from-[#059669] to-[#22c55e] hover:from-[#047857] hover:to-[#16a34a]',
    glowShadow: 'hover:shadow-[0_16px_38px_-10px_rgba(16,185,129,0.32)]',
    ringHover: 'group-hover:ring-2 group-hover:ring-emerald-400/45'
  },
  orange: {
    borderGrad: 'from-rose-300/75 via-orange-400/65 to-amber-300/75 dark:from-rose-500/40 dark:via-orange-500/45 dark:to-amber-400/35',
    badgeBg: 'bg-[#ea580c]',
    btnGrad: 'bg-gradient-to-r from-[#ea580c] to-[#f59e0b] hover:from-[#c2410c] hover:to-[#d97706]',
    glowShadow: 'hover:shadow-[0_16px_38px_-10px_rgba(249,115,22,0.32)]',
    ringHover: 'group-hover:ring-2 group-hover:ring-orange-400/45'
  },
  red: {
    borderGrad: 'from-rose-400/75 via-pink-300/60 to-amber-300/75 dark:from-rose-500/45 dark:via-pink-500/35 dark:to-amber-400/35',
    badgeBg: 'bg-[#be123c]',
    btnGrad: 'bg-gradient-to-r from-[#9f1239] to-[#e11d48] hover:from-[#881337] hover:to-[#be123c]',
    glowShadow: 'hover:shadow-[0_16px_38px_-10px_rgba(225,29,72,0.32)]',
    ringHover: 'group-hover:ring-2 group-hover:ring-rose-400/45'
  },
  purple: {
    borderGrad: 'from-violet-400/75 via-indigo-300/60 to-amber-300/75 dark:from-violet-500/45 dark:via-indigo-500/35 dark:to-amber-400/35',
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
      className={`group relative rounded-2xl p-[1.5px] bg-gradient-to-br ${palette.borderGrad} shadow-[0_6px_24px_-8px_rgba(15,23,42,0.1)] transition-all duration-400 ease-out flex flex-col overflow-hidden ${wrapperHoverClass}`}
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
      <div className="relative z-10 bg-white dark:bg-slate-900 rounded-[14.5px] overflow-hidden flex flex-col flex-1">
        {/* Diagonal Glass Shine Beam (for glass-shine hover mode) */}
        {hoverEffect === 'glass-shine' && (
          <div className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-[180%] transition-transform duration-700 ease-out z-20 bg-gradient-to-r from-transparent via-white/45 dark:via-white/15 to-transparent skew-x-[-22deg]" />
        )}

        {/* ── Top Image Area ── */}
        <div className="relative h-28 md:h-40 p-1.5 md:p-2 overflow-hidden shrink-0">
          <div className="w-full h-full rounded-xl overflow-hidden bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-white/5">
            <img
              src={getMediaUrl(service.image)}
              alt={service.title}
              className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
              onError={(e) =>
                (e.currentTarget.src = 'https://placehold.co/400x200/f8fafc/94a3b8?text=Load+Error')
              }
            />
          </div>

          {/* Colored Category Pill Badge */}
          <div
            className={`absolute top-3 left-3 ${palette.badgeBg} text-white px-2 py-0.5 md:px-2.5 md:py-1 rounded-full inline-flex items-center gap-1.5 shadow-md`}
          >
            <span className="w-4 h-4 rounded-full bg-white text-slate-800 flex items-center justify-center shrink-0">
              <CategoryIcon className="w-2.5 h-2.5" />
            </span>
            <span className="text-[9px] md:text-[10px] font-extrabold tracking-tight pr-0.5">
              {service.category}
            </span>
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
