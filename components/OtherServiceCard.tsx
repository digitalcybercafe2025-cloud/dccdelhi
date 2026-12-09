import React, { useEffect, useState } from 'react';
import { OtherService, OtherServiceCategoryItem } from '../types';
import {
  ArrowRight,
  PenTool,
  Printer,
  IdCard,
  Calendar,
  Frame,
  Award,
  Sparkles,
  Globe,
  Layers,
  Crown,
  Star,
  Shield,
  Zap,
  Gem,
  Palette,
  Briefcase,
  CheckCircle
} from 'lucide-react';
import { getMediaUrl } from '../src/api/axios';

interface OtherServiceCardProps {
  service: OtherService;
  categories?: OtherServiceCategoryItem[];
  onOrder: (service: OtherService) => void;
}

const DEFAULT_CATEGORY_META: OtherServiceCategoryItem[] = [
  { key: 'basic', name: 'Basic', subtitle: 'Simple & Essential', icon: 'layers', color: 'blue', badge: '' },
  { key: 'professional', name: 'Professional', subtitle: 'Most Popular Choice', icon: 'crown', color: 'orange', badge: 'Popular' },
  { key: 'premium', name: 'Premium', subtitle: 'Advanced & Custom', icon: 'star', color: 'amber', badge: '' }
];

const CATEGORY_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  layers: Layers,
  crown: Crown,
  star: Star,
  sparkles: Sparkles,
  award: Award,
  shield: Shield,
  zap: Zap,
  gem: Gem,
  palette: Palette,
  printer: Printer,
  briefcase: Briefcase,
  check: CheckCircle
};

const CATEGORY_COLOR_STYLES: Record<string, { box: string; icon: string }> = {
  blue: { box: 'bg-blue-50 dark:bg-blue-950/60', icon: 'text-blue-600 dark:text-blue-400' },
  orange: { box: 'bg-orange-50 dark:bg-orange-950/60', icon: 'text-orange-500 dark:text-orange-400' },
  amber: { box: 'bg-amber-50 dark:bg-amber-950/60', icon: 'text-amber-500 dark:text-amber-400' },
  purple: { box: 'bg-purple-50 dark:bg-purple-950/60', icon: 'text-purple-600 dark:text-purple-400' },
  pink: { box: 'bg-pink-50 dark:bg-pink-950/60', icon: 'text-pink-600 dark:text-pink-400' },
  emerald: { box: 'bg-emerald-50 dark:bg-emerald-950/60', icon: 'text-emerald-600 dark:text-emerald-400' },
  rose: { box: 'bg-rose-50 dark:bg-rose-950/60', icon: 'text-rose-600 dark:text-rose-400' },
  sky: { box: 'bg-sky-50 dark:bg-sky-950/60', icon: 'text-sky-600 dark:text-sky-400' }
};

const COLOR_MAP: Record<
  string,
  {
    borderGrad: string;
    pillGrad: string;
    btnGrad: string;
    glowShadow: string;
    fallbackBg: string;
    fallbackIcon: string;
  }
> = {
  blue: {
    borderGrad: 'from-blue-400/50 via-sky-300/35 to-indigo-300/45 dark:from-blue-500/35 dark:via-sky-500/25 dark:to-indigo-500/25',
    pillGrad: 'bg-gradient-to-r from-[#2563eb] to-[#1d4ed8]',
    btnGrad: 'bg-gradient-to-r from-[#2563eb] to-[#0284c7] hover:from-[#1d4ed8] hover:to-[#0369a1]',
    glowShadow: 'hover:shadow-[0_16px_38px_-10px_rgba(37,99,235,0.28)]',
    fallbackBg: 'from-blue-50 via-sky-50 to-indigo-100/70 dark:from-blue-950/60 dark:via-sky-900/40 dark:to-indigo-950/60',
    fallbackIcon: 'text-blue-600 dark:text-sky-400'
  },
  pink: {
    borderGrad: 'from-pink-400/50 via-rose-300/35 to-fuchsia-300/45 dark:from-pink-500/35 dark:via-rose-500/25 dark:to-fuchsia-500/25',
    pillGrad: 'bg-gradient-to-r from-[#ec4899] to-[#db2777]',
    btnGrad: 'bg-gradient-to-r from-[#ec4899] to-[#e11d48] hover:from-[#db2777] hover:to-[#be123c]',
    glowShadow: 'hover:shadow-[0_16px_38px_-10px_rgba(236,72,153,0.28)]',
    fallbackBg: 'from-pink-50 via-rose-50 to-fuchsia-100/70 dark:from-pink-950/60 dark:via-rose-900/40 dark:to-fuchsia-950/60',
    fallbackIcon: 'text-pink-600 dark:text-pink-400'
  },
  green: {
    borderGrad: 'from-emerald-400/50 via-green-300/35 to-teal-300/45 dark:from-emerald-500/35 dark:via-green-500/25 dark:to-teal-500/25',
    pillGrad: 'bg-gradient-to-r from-[#16a34a] to-[#059669]',
    btnGrad: 'bg-gradient-to-r from-[#16a34a] to-[#22c55e] hover:from-[#15803d] hover:to-[#16a34a]',
    glowShadow: 'hover:shadow-[0_16px_38px_-10px_rgba(22,163,74,0.28)]',
    fallbackBg: 'from-emerald-50 via-green-50 to-teal-100/70 dark:from-emerald-950/60 dark:via-green-900/40 dark:to-teal-950/60',
    fallbackIcon: 'text-emerald-600 dark:text-emerald-400'
  },
  orange: {
    borderGrad: 'from-orange-400/50 via-amber-300/35 to-yellow-300/45 dark:from-orange-500/35 dark:via-amber-500/25 dark:to-yellow-500/25',
    pillGrad: 'bg-gradient-to-r from-[#f97316] to-[#ea580c]',
    btnGrad: 'bg-gradient-to-r from-[#f97316] to-[#f59e0b] hover:from-[#ea580c] hover:to-[#d97706]',
    glowShadow: 'hover:shadow-[0_16px_38px_-10px_rgba(249,115,22,0.28)]',
    fallbackBg: 'from-orange-50 via-amber-50 to-yellow-100/70 dark:from-orange-950/60 dark:via-amber-900/40 dark:to-yellow-950/60',
    fallbackIcon: 'text-orange-600 dark:text-amber-400'
  },
  purple: {
    borderGrad: 'from-purple-400/50 via-violet-300/35 to-indigo-300/45 dark:from-purple-500/35 dark:via-violet-500/25 dark:to-indigo-500/25',
    pillGrad: 'bg-gradient-to-r from-[#7c3aed] to-[#6d28d9]',
    btnGrad: 'bg-gradient-to-r from-[#7c3aed] to-[#9333ea] hover:from-[#6d28d9] hover:to-[#7e22ce]',
    glowShadow: 'hover:shadow-[0_16px_38px_-10px_rgba(124,58,237,0.28)]',
    fallbackBg: 'from-purple-50 via-violet-50 to-indigo-100/70 dark:from-purple-950/60 dark:via-violet-900/40 dark:to-indigo-950/60',
    fallbackIcon: 'text-purple-600 dark:text-violet-400'
  },
  amber: {
    borderGrad: 'from-amber-400/55 via-yellow-300/35 to-orange-300/45 dark:from-amber-500/35 dark:via-yellow-500/25 dark:to-orange-500/25',
    pillGrad: 'bg-gradient-to-r from-[#f59e0b] to-[#d97706]',
    btnGrad: 'bg-gradient-to-r from-[#f59e0b] to-[#ea580c] hover:from-[#d97706] hover:to-[#c2410c]',
    glowShadow: 'hover:shadow-[0_16px_38px_-10px_rgba(245,158,11,0.28)]',
    fallbackBg: 'from-amber-50 via-yellow-50 to-orange-100/70 dark:from-amber-950/60 dark:via-yellow-900/40 dark:to-orange-950/60',
    fallbackIcon: 'text-amber-600 dark:text-amber-400'
  },
  rose: {
    borderGrad: 'from-rose-400/50 via-pink-300/35 to-red-300/45 dark:from-rose-500/35 dark:via-pink-500/25 dark:to-red-500/25',
    pillGrad: 'bg-gradient-to-r from-[#e11d48] to-[#ec4899]',
    btnGrad: 'bg-gradient-to-r from-[#e11d48] to-[#ec4899] hover:from-[#be123c] hover:to-[#db2777]',
    glowShadow: 'hover:shadow-[0_16px_38px_-10px_rgba(225,29,72,0.28)]',
    fallbackBg: 'from-rose-50 via-pink-50 to-red-100/70 dark:from-rose-950/60 dark:via-pink-900/40 dark:to-red-950/60',
    fallbackIcon: 'text-rose-600 dark:text-rose-400'
  },
  sky: {
    borderGrad: 'from-sky-400/50 via-blue-300/35 to-cyan-300/45 dark:from-sky-500/35 dark:via-blue-500/25 dark:to-cyan-500/25',
    pillGrad: 'bg-gradient-to-r from-[#0284c7] to-[#2563eb]',
    btnGrad: 'bg-gradient-to-r from-[#0284c7] to-[#2563eb] hover:from-[#0369a1] hover:to-[#1d4ed8]',
    glowShadow: 'hover:shadow-[0_16px_38px_-10px_rgba(2,132,199,0.28)]',
    fallbackBg: 'from-sky-50 via-cyan-50 to-blue-100/70 dark:from-sky-950/60 dark:via-cyan-900/40 dark:to-blue-950/60',
    fallbackIcon: 'text-sky-600 dark:text-sky-400'
  }
};

const getTagIcon = (tag: string, title: string) => {
  const key = `${tag} ${title}`.toLowerCase();
  if (key.includes('id card') || key.includes('pvc')) return IdCard;
  if (key.includes('calendar')) return Calendar;
  if (key.includes('fram') || key.includes('photo')) return Frame;
  if (key.includes('badge') || key.includes('tag')) return Award;
  if (key.includes('logo')) return Sparkles;
  if (key.includes('online') || key.includes('apply') || key.includes('form')) return Globe;
  if (key.includes('print') || key.includes('visiting')) return Printer;
  if (key.includes('design') || key.includes('poster') || key.includes('banner')) return PenTool;
  return Layers;
};

export const OtherServiceCard: React.FC<OtherServiceCardProps> = ({ service, categories, onOrder }) => {
  const palette = COLOR_MAP[service.color] || COLOR_MAP.blue;
  const TagIcon = getTagIcon(service.categoryTag || '', service.title || '');
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [service.image]);

  const catList = categories && categories.length > 0 ? categories : DEFAULT_CATEGORY_META;
  const categoryMeta =
    catList.find((c) => c.key === (service.serviceCategory || 'professional')) || catList[0];
  const CategoryIcon = CATEGORY_ICON_MAP[categoryMeta?.icon || 'crown'] || Crown;
  const catColor = CATEGORY_COLOR_STYLES[categoryMeta?.color || 'orange'] || CATEGORY_COLOR_STYLES.orange;

  const hasImage = Boolean(service.image && service.image.trim() && !imgFailed);

  return (
    <div
      className={`group relative rounded-2xl p-[1px] bg-gradient-to-br ${palette.borderGrad} shadow-[0_4px_18px_-6px_rgba(15,23,42,0.08)] transition-all duration-300 ease-out hover:-translate-y-1.5 ${palette.glowShadow} flex flex-col overflow-hidden`}
    >
      <div className="relative z-10 bg-white dark:bg-slate-900 rounded-[15px] overflow-hidden flex flex-col flex-1">
        {/* Top Mockup Image Area + Floating Colored Tag */}
        <div className="relative h-28 md:h-40 p-1.5 md:p-2 overflow-hidden shrink-0">
          {/* Colored Category Pill Badge overlapping top-left */}
          <div
            className={`absolute top-2.5 left-2.5 md:top-3 md:left-3 z-20 ${palette.pillGrad} text-white px-2.5 py-1 rounded-full flex items-center gap-1.5 shadow-md ring-2 ring-white/95 dark:ring-slate-900/95`}
          >
            <TagIcon className="w-3 h-3 shrink-0" />
            <span className="text-[10px] md:text-[11px] font-bold tracking-tight leading-none">
              {service.categoryTag || 'Service'}
            </span>
          </div>

          <div className="w-full h-full rounded-xl overflow-hidden bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-white/5 flex items-center justify-center relative">
            {hasImage ? (
              <img
                src={getMediaUrl(service.image)}
                alt={service.title}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
              />
            ) : (
              <div
                className={`w-full h-full bg-gradient-to-br ${palette.fallbackBg} flex flex-col items-center justify-center p-3 text-center relative overflow-hidden`}
              >
                <div className="absolute -right-5 -bottom-5 w-20 h-20 rounded-full bg-white/45 dark:bg-white/5 blur-sm" />
                <div className="absolute -left-4 top-2 w-14 h-14 rounded-full bg-white/40 dark:bg-white/5 blur-sm" />
                <div className="w-11 h-11 md:w-14 md:h-14 rounded-2xl bg-white/90 dark:bg-slate-900/80 shadow-sm border border-white/70 dark:border-white/10 flex items-center justify-center mb-1.5 transition-transform duration-300 group-hover:scale-110">
                  <TagIcon className={`w-5 h-5 md:w-7 md:h-7 ${palette.fallbackIcon}`} />
                </div>
                <span className="text-[9px] md:text-[10px] font-extrabold uppercase tracking-wider text-slate-600/85 dark:text-slate-300/85 line-clamp-1">
                  {service.categoryTag} Studio
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Card Body */}
        <div className="px-2.5 pt-1.5 pb-2.5 md:px-4 md:pt-2 md:pb-4 flex flex-col flex-1">
          <div className="flex items-center justify-between gap-2 mb-1">
            <h3 className="text-[12px] md:text-[15px] font-black text-slate-900 dark:text-white leading-snug tracking-tight line-clamp-1">
              {service.title}
            </h3>
            <span
              title={categoryMeta?.name || 'Professional'}
              className={`w-6 h-6 md:w-7 md:h-7 rounded-lg flex items-center justify-center shrink-0 ${catColor.box}`}
            >
              <CategoryIcon className={`w-3.5 h-3.5 md:w-4 md:h-4 ${catColor.icon}`} />
            </span>
          </div>

          <p className="text-[10px] md:text-[12px] text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2 mb-2.5 md:mb-3.5 font-medium">
            {service.description}
          </p>

          {/* Footer: Starting Price | Order Now Pill Button */}
          <div className="mt-auto pt-1.5 border-t border-slate-100/90 dark:border-white/5 flex items-center justify-between gap-1.5 md:gap-2">
            <div className="min-w-0">
              <p className="text-[9px] md:text-[10px] font-bold text-slate-500 dark:text-slate-400 leading-none">
                Starting at
              </p>
              <p className="text-[14px] md:text-[18px] mt-0.5 font-black text-slate-900 dark:text-white leading-none">
                ₹{service.startingPrice}/-
              </p>
            </div>

            <button
              type="button"
              onClick={() => onOrder(service)}
              className={`${palette.btnGrad} text-white flex items-center gap-1 md:gap-1.5 px-2.5 py-1.5 md:px-4 md:py-2 rounded-full text-[9px] md:text-[11px] font-black tracking-wide transition-all duration-300 group-hover:scale-105 active:scale-95 shadow-md whitespace-nowrap cursor-pointer`}
            >
              <span>Order Now</span>
              <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
