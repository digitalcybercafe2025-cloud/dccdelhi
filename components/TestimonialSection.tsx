import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Star, BadgeCheck, Users, ShieldCheck } from 'lucide-react';
import { Testimonial } from '../types';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Navigation, Pagination } from 'swiper/modules';
import { getMediaUrl } from '../src/api/axios';

export type TestimonialAnimationMode = 'slide' | 'fade-pop' | 'zoom' | 'flip' | 'cascade' | 'mixed';
export type TestimonialAnimationSpeed = 'slow' | 'normal' | 'fast';

export interface TestimonialDisplaySettings {
  autoplay?: boolean;
  interval?: number;
  minRating?: number;
  showAvatar?: boolean;
  cardsDesktop?: number;
  animation?: TestimonialAnimationMode;
  animationSpeed?: TestimonialAnimationSpeed;
  stagger?: boolean;
}

export interface TestimonialSummaryStats {
  happyCustomers?: number;
  avgRating?: number;
  servicesCompleted?: number;
}

interface TestimonialSectionProps {
  testimonials: Testimonial[];
  settings?: TestimonialDisplaySettings;
  summaryStats?: TestimonialSummaryStats;
}

const CARD_ACCENTS = [
  {
    wave: 'from-blue-500/20 via-sky-400/11 to-transparent dark:from-blue-500/24 dark:via-sky-500/14',
    quote: 'text-blue-400 dark:text-sky-400',
    border: 'border-blue-200/75 dark:border-blue-500/20'
  },
  {
    wave: 'from-purple-500/20 via-fuchsia-400/11 to-transparent dark:from-purple-500/24 dark:via-fuchsia-500/14',
    quote: 'text-purple-400 dark:text-purple-400',
    border: 'border-purple-200/75 dark:border-purple-500/20'
  },
  {
    wave: 'from-amber-500/20 via-orange-400/11 to-transparent dark:from-amber-500/24 dark:via-orange-500/14',
    quote: 'text-amber-400 dark:text-amber-400',
    border: 'border-amber-200/75 dark:border-amber-500/20'
  },
  {
    wave: 'from-emerald-500/20 via-teal-400/11 to-transparent dark:from-emerald-500/24 dark:via-teal-500/14',
    quote: 'text-emerald-400 dark:text-emerald-400',
    border: 'border-emerald-200/75 dark:border-emerald-500/20'
  },
  {
    wave: 'from-rose-500/20 via-pink-400/11 to-transparent dark:from-rose-500/24 dark:via-pink-500/14',
    quote: 'text-rose-400 dark:text-rose-400',
    border: 'border-rose-200/75 dark:border-rose-500/20'
  },
  {
    wave: 'from-cyan-500/20 via-sky-400/11 to-transparent dark:from-cyan-500/24 dark:via-sky-500/14',
    quote: 'text-cyan-400 dark:text-cyan-400',
    border: 'border-cyan-200/75 dark:border-cyan-500/20'
  }
];

const SPEED_CONFIG: Record<TestimonialAnimationSpeed, { enterMs: number; exitMs: number; staggerMs: number }> = {
  slow: { enterMs: 750, exitMs: 460, staggerMs: 90 },
  normal: { enterMs: 520, exitMs: 320, staggerMs: 60 },
  fast: { enterMs: 340, exitMs: 220, staggerMs: 35 }
};

const MIXED_POOL: Array<'fade-pop' | 'zoom' | 'flip' | 'cascade'> = ['fade-pop', 'zoom', 'flip', 'cascade'];

const getCardsPerSlide = (width: number, desktopTarget: number) => {
  if (width < 640) return 2; // Compact 2 stacked cards on Mobile
  if (width < 1024) return 4; // 2x2 grid on Tablet
  if (width < 1280) return 6; // 3x2 grid on Laptop
  return desktopTarget === 4 ? 4 : 8; // 4x2 grid on Large Screen (or 4 if configured)
};

export const TestimonialSection: React.FC<TestimonialSectionProps> = ({
  testimonials,
  settings,
  summaryStats
}) => {
  const autoplayEnabled = settings?.autoplay !== undefined ? settings.autoplay : true;
  const autoplayDelayMs = Math.max(2, Number(settings?.interval) || 5) * 1000;
  const minRating = Number(settings?.minRating) || 1;
  const showAvatar = settings?.showAvatar !== undefined ? settings.showAvatar : true;
  const desktopTarget = Number(settings?.cardsDesktop) === 4 ? 4 : 8;
  const animationMode: TestimonialAnimationMode = settings?.animation || 'fade-pop';
  const animationSpeed: TestimonialAnimationSpeed = settings?.animationSpeed || 'normal';
  const staggerEnabled = settings?.stagger !== undefined ? settings.stagger : true;

  const speedCfg = SPEED_CONFIG[animationSpeed] || SPEED_CONFIG.normal;

  const [cardsPerSlide, setCardsPerSlide] = useState<number>(() =>
    typeof window !== 'undefined' ? getCardsPerSlide(window.innerWidth, desktopTarget) : 8
  );
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [rotationOffset, setRotationOffset] = useState(0);
  const [phase, setPhase] = useState<'enter' | 'exit'>('enter');
  const [cycleCount, setCycleCount] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const exitTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const handleResize = () => {
      setCardsPerSlide(getCardsPerSlide(window.innerWidth, desktopTarget));
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [desktopTarget]);

  const activeTestimonials = useMemo(() => {
    const list = (testimonials || [])
      .filter((t) => {
        const isActive = (t as any).status !== undefined ? (t as any).status : (t as any).active !== false;
        const rating = Number(t.rating) || 5;
        return isActive && rating >= minRating;
      })
      .sort(
        (a, b) =>
          ((a as any).display_order ?? (a as any).order ?? 0) -
          ((b as any).display_order ?? (b as any).order ?? 0)
      );

    if (list.length > 0) return list;
    return (testimonials || []).filter((t) =>
      (t as any).status !== undefined ? (t as any).status : (t as any).active !== false
    );
  }, [testimonials, minRating]);

  const slides = useMemo(() => {
    if (activeTestimonials.length === 0) return [];
    const chunks: Testimonial[][] = [];
    for (let i = 0; i < activeTestimonials.length; i += cardsPerSlide) {
      chunks.push(activeTestimonials.slice(i, i + cardsPerSlide));
    }
    return chunks;
  }, [activeTestimonials, cardsPerSlide]);

  useEffect(() => {
    if (activeSlideIdx >= slides.length) {
      setActiveSlideIdx(0);
    }
  }, [slides.length, activeSlideIdx]);

  const triggerAnimatedTransition = useCallback(
    (nextIndexFn: (prev: number) => number, shouldRotateSinglePage = false) => {
      if (phase === 'exit') return;
      if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);

      setPhase('exit');
      const totalStaggerWait = staggerEnabled
        ? Math.min(cardsPerSlide, activeTestimonials.length) * (speedCfg.staggerMs * 0.5)
        : 0;

      exitTimerRef.current = window.setTimeout(() => {
        if (shouldRotateSinglePage && slides.length <= 1 && activeTestimonials.length > 1) {
          setRotationOffset((prev) => (prev + 1) % activeTestimonials.length);
        } else {
          setActiveSlideIdx(nextIndexFn);
        }
        setCycleCount((c) => c + 1);
        setPhase('enter');
      }, speedCfg.exitMs + totalStaggerWait);
    },
    [phase, staggerEnabled, cardsPerSlide, activeTestimonials.length, speedCfg, slides.length]
  );

  useEffect(() => {
    return () => {
      if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
    };
  }, []);

  // Auto-play timer for non-slide (card-level animation) modes
  useEffect(() => {
    if (animationMode === 'slide' || !autoplayEnabled || isHovered || activeTestimonials.length <= 1) {
      return;
    }

    const timer = window.setInterval(() => {
      if (slides.length > 1) {
        triggerAnimatedTransition((prev) => (prev + 1) % slides.length, false);
      } else {
        triggerAnimatedTransition((prev) => prev, true);
      }
    }, autoplayDelayMs);

    return () => window.clearInterval(timer);
  }, [animationMode, autoplayEnabled, autoplayDelayMs, isHovered, slides.length, activeTestimonials.length, triggerAnimatedTransition]);

  const displayedAnimatedCards = useMemo(() => {
    if (slides.length > 1) {
      return slides[activeSlideIdx] || slides[0] || [];
    }
    if (activeTestimonials.length <= 1 || rotationOffset === 0) {
      return activeTestimonials;
    }
    return [
      ...activeTestimonials.slice(rotationOffset),
      ...activeTestimonials.slice(0, rotationOffset)
    ];
  }, [slides, activeSlideIdx, activeTestimonials, rotationOffset]);

  const computedAvgRating = useMemo(() => {
    if (summaryStats?.avgRating && summaryStats.avgRating > 0) {
      return summaryStats.avgRating.toFixed(1);
    }
    if (activeTestimonials.length === 0) return '4.8';
    const avg =
      activeTestimonials.reduce((acc, t) => acc + (Number(t.rating) || 5), 0) /
      activeTestimonials.length;
    return avg.toFixed(1);
  }, [activeTestimonials, summaryStats?.avgRating]);

  if (activeTestimonials.length === 0) return null;

  const happyCountLabel =
    summaryStats?.happyCustomers && summaryStats.happyCustomers > 0
      ? `${summaryStats.happyCustomers.toLocaleString('en-IN')}+`
      : `${Math.max(500, activeTestimonials.length)}+`;

  const servicesCountLabel =
    summaryStats?.servicesCompleted && summaryStats.servicesCompleted > 0
      ? `${summaryStats.servicesCompleted.toLocaleString('en-IN')}+`
      : '1000+';

  const getGridColsClass = () => {
    if (cardsPerSlide <= 2) return 'grid-cols-1';
    if (cardsPerSlide === 4) return 'grid-cols-2 lg:grid-cols-4';
    if (cardsPerSlide === 6) return 'grid-cols-3';
    return 'grid-cols-4';
  };

  const renderCard = (t: Testimonial, idx: number, globalOffset: number, animated: boolean) => {
    const accent = CARD_ACCENTS[(globalOffset + idx) % CARD_ACCENTS.length];
    const photoSrc = (t as any).photo_url || (t as any).image || (t as any).photo;
    const ratingVal = Math.min(5, Math.max(1, Number(t.rating) || 5));

    const effectiveMode =
      animationMode === 'mixed'
        ? MIXED_POOL[(cycleCount + idx) % MIXED_POOL.length]
        : animationMode;

    const cardDelay = staggerEnabled ? `${idx * speedCfg.staggerMs}ms` : '0ms';
    const exitDelay = staggerEnabled ? `${idx * Math.round(speedCfg.staggerMs * 0.5)}ms` : '0ms';

    const animClass = animated
      ? phase === 'exit'
        ? `dcc-card-exit-${effectiveMode === 'slide' ? 'fade-pop' : effectiveMode}`
        : `dcc-card-enter-${effectiveMode === 'slide' ? 'fade-pop' : effectiveMode}`
      : '';

    const animStyle: React.CSSProperties = animated
      ? {
          animationDuration: `${phase === 'exit' ? speedCfg.exitMs : speedCfg.enterMs}ms`,
          animationDelay: phase === 'exit' ? exitDelay : cardDelay,
          animationFillMode: 'both'
        }
      : {};

    return (
      <article
        key={`${t.id || (t as any)._id || idx}-${animated ? cycleCount : 'static'}`}
        style={animStyle}
        className={`relative overflow-hidden rounded-xl sm:rounded-2xl bg-white dark:bg-slate-900/95 border ${accent.border} p-3 sm:p-3.5 md:p-4 shadow-[0_4px_18px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_28px_rgba(29,100,242,0.09)] transition-shadow duration-300 flex flex-col justify-between min-h-[135px] sm:min-h-[155px] md:min-h-[168px] ${animClass}`}
      >
        {/* Pastel Corner Wave Accent (slightly richer opacity) */}
        <div
          className={`pointer-events-none absolute -bottom-8 -right-8 w-44 h-36 rounded-tl-[80px] bg-gradient-to-tl ${accent.wave} blur-[2px]`}
        />

        {/* Header: Photo + Name + Verified Badge + Role + Stars */}
        <div className="relative z-10 flex items-start gap-2.5 sm:gap-3">
          {showAvatar && (
            <div
              onContextMenu={(e) => e.preventDefault()}
              style={{ WebkitTouchCallout: 'none', WebkitUserSelect: 'none', userSelect: 'none' }}
              className="relative w-11 h-11 sm:w-12 sm:h-12 md:w-[50px] md:h-[50px] rounded-full overflow-hidden shadow-sm shrink-0 select-none"
            >
              {/* Thin moving 4-color ring (Red, Yellow, Green, Blue) matching Navbar style */}
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-full animate-[spin_3.6s_linear_infinite]"
                style={{
                  background: 'conic-gradient(#ef4444 0deg, #f59e0b 90deg, #10b981 180deg, #3b82f6 270deg, #ef4444 360deg)'
                }}
              />
              <div className="absolute inset-[1.5px] rounded-full bg-white dark:bg-slate-900 p-[1px] overflow-hidden">
                <img
                  src={
                    photoSrc
                      ? getMediaUrl(photoSrc)
                      : `https://ui-avatars.com/api/?name=${encodeURIComponent(
                          t.name || 'Customer'
                        )}&background=e0e7ff&color=1d4ed8`
                  }
                  alt={t.name}
                  loading="lazy"
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  onError={(e) => {
                    e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(
                      t.name || 'Customer'
                    )}&background=e0e7ff&color=1d4ed8`;
                  }}
                  className="w-full h-full rounded-full object-cover pointer-events-none select-none"
                />
                <div
                  aria-hidden="true"
                  onContextMenu={(e) => e.preventDefault()}
                  className="absolute inset-0 z-10"
                />
              </div>
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1">
              <h4 className="text-xs sm:text-[13px] md:text-sm font-extrabold text-slate-900 dark:text-white truncate">
                {t.name}
              </h4>
              <BadgeCheck className="w-4 h-4 text-white fill-[#1d9bf0] shrink-0" aria-label="Verified Customer" />
            </div>
            <p className="text-[10px] sm:text-[11px] font-bold text-[#1d64f2] dark:text-sky-400 truncate leading-tight">
              {t.designation || (t as any).role || 'Verified Customer'}
            </p>
            <div className="flex items-center gap-0.5 mt-1">
              {[...Array(5)].map((_, sIdx) => (
                <Star
                  key={sIdx}
                  className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${
                    sIdx < ratingVal
                      ? 'text-amber-400 fill-amber-400'
                      : 'text-slate-200 dark:text-slate-700 fill-slate-200 dark:fill-slate-700'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Quote Text */}
        <div className="relative z-10 mt-2.5 flex items-start gap-1.5">
          <span
            className={`text-lg sm:text-xl font-serif font-black leading-none select-none shrink-0 -mt-0.5 ${accent.quote}`}
            aria-hidden="true"
          >
            “
          </span>
          <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 leading-snug sm:leading-relaxed italic line-clamp-3">
            {t.comment || (t as any).message}
            <span
              className={`inline-block ml-1 font-serif font-black not-italic leading-none ${accent.quote}`}
              aria-hidden="true"
            >
              ”
            </span>
          </p>
        </div>
      </article>
    );
  };

  return (
    <section
      id="testimonials"
      className="relative py-8 sm:py-10 md:py-12 px-3 sm:px-6 lg:px-8 transition-colors duration-500 overflow-hidden"
      style={{ backgroundColor: 'var(--section-bg)' }}
    >
      {/* Soft ambient background wave glow */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-blue-400/10 dark:bg-blue-500/5 blur-3xl" />
        <div className="absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-sky-400/10 dark:bg-emerald-500/5 blur-3xl" />
      </div>

      <style>{`
        .test-pagination-dots {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 6px;
          margin-top: 16px;
          min-height: 12px;
        }
        .test-pagination-dots .swiper-pagination-bullet,
        .dcc-dot-btn {
          width: 7px;
          height: 7px;
          border-radius: 9999px;
          background: #cbd5e1 !important;
          opacity: 0.7;
          margin: 0 !important;
          cursor: pointer;
          transition: all 0.3s ease;
          border: none;
          padding: 0;
        }
        .dark .test-pagination-dots .swiper-pagination-bullet,
        .dark .dcc-dot-btn {
          background: #475569 !important;
        }
        .test-pagination-dots .swiper-pagination-bullet-active,
        .dcc-dot-btn-active {
          background: #1d64f2 !important;
          width: 18px;
          opacity: 1;
        }
        .dark .test-pagination-dots .swiper-pagination-bullet-active,
        .dark .dcc-dot-btn-active {
          background: #38bdf8 !important;
        }

        /* Card Entrance & Exit Keyframes */
        @keyframes dccEnterFadePop {
          0% { opacity: 0; transform: scale(0.86) translateY(14px); }
          70% { opacity: 1; transform: scale(1.025) translateY(-2px); }
          100% { opacity: 1; transform: scale(1) translateY(0); }
        }
        @keyframes dccExitFadePop {
          0% { opacity: 1; transform: scale(1) translateY(0); }
          100% { opacity: 0; transform: scale(0.86) translateY(-10px); }
        }

        @keyframes dccEnterZoom {
          0% { opacity: 0; transform: scale(0.65); }
          75% { opacity: 1; transform: scale(1.04); }
          100% { opacity: 1; transform: scale(1); }
        }
        @keyframes dccExitZoom {
          0% { opacity: 1; transform: scale(1); }
          100% { opacity: 0; transform: scale(0.68); }
        }

        @keyframes dccEnterFlip {
          0% { opacity: 0; transform: perspective(900px) rotateX(28deg) scale(0.92); }
          100% { opacity: 1; transform: perspective(900px) rotateX(0deg) scale(1); }
        }
        @keyframes dccExitFlip {
          0% { opacity: 1; transform: perspective(900px) rotateX(0deg) scale(1); }
          100% { opacity: 0; transform: perspective(900px) rotateX(-24deg) scale(0.92); }
        }

        @keyframes dccEnterCascade {
          0% { opacity: 0; transform: translateY(26px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes dccExitCascade {
          0% { opacity: 1; transform: translateY(0); }
          100% { opacity: 0; transform: translateY(-20px); }
        }

        .dcc-card-enter-fade-pop { animation-name: dccEnterFadePop; animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1); }
        .dcc-card-exit-fade-pop { animation-name: dccExitFadePop; animation-timing-function: ease-in; }

        .dcc-card-enter-zoom { animation-name: dccEnterZoom; animation-timing-function: cubic-bezier(0.22, 1.25, 0.36, 1); }
        .dcc-card-exit-zoom { animation-name: dccExitZoom; animation-timing-function: ease-in; }

        .dcc-card-enter-flip { animation-name: dccEnterFlip; animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1); }
        .dcc-card-exit-flip { animation-name: dccExitFlip; animation-timing-function: ease-in; }

        .dcc-card-enter-cascade { animation-name: dccEnterCascade; animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1); }
        .dcc-card-exit-cascade { animation-name: dccExitCascade; animation-timing-function: ease-in; }
      `}</style>

      <div className="relative max-w-[1400px] mx-auto">
        {/* Compact Header (No top pill badge) */}
        <div className="text-center mb-5 sm:mb-7">
          <div className="inline-flex items-center justify-center gap-2 sm:gap-3">
            <svg
              viewBox="0 0 28 36"
              fill="none"
              className="w-5 h-6 sm:w-6 sm:h-7 text-amber-500 shrink-0"
              aria-hidden="true"
            >
              <path
                d="M19 32C11 26 8 16 11 4M15 26C10 24 7 20 7 16M13 19C9 17 7 13 8 9M17 30C14 29 11 27 9 24"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <ellipse cx="8" cy="14" rx="2.5" ry="1.4" transform="rotate(-25 8 14)" fill="currentColor" />
              <ellipse cx="9" cy="21" rx="2.5" ry="1.4" transform="rotate(-15 9 21)" fill="currentColor" />
              <ellipse cx="12" cy="27" rx="2.4" ry="1.3" transform="rotate(-5 12 27)" fill="currentColor" />
              <ellipse cx="10" cy="8" rx="2.2" ry="1.3" transform="rotate(-40 10 8)" fill="currentColor" />
            </svg>

            <h2 className="text-xl sm:text-2xl md:text-3xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
              What Our <span className="text-[#1d64f2] dark:text-sky-400">Customers</span> Say
            </h2>

            <svg
              viewBox="0 0 28 36"
              fill="none"
              className="w-5 h-6 sm:w-6 sm:h-7 text-amber-500 shrink-0 scale-x-[-1]"
              aria-hidden="true"
            >
              <path
                d="M19 32C11 26 8 16 11 4M15 26C10 24 7 20 7 16M13 19C9 17 7 13 8 9M17 30C14 29 11 27 9 24"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <ellipse cx="8" cy="14" rx="2.5" ry="1.4" transform="rotate(-25 8 14)" fill="currentColor" />
              <ellipse cx="9" cy="21" rx="2.5" ry="1.4" transform="rotate(-15 9 21)" fill="currentColor" />
              <ellipse cx="12" cy="27" rx="2.4" ry="1.3" transform="rotate(-5 12 27)" fill="currentColor" />
              <ellipse cx="10" cy="8" rx="2.2" ry="1.3" transform="rotate(-40 10 8)" fill="currentColor" />
            </svg>
          </div>

          <p className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 max-w-xl mx-auto mt-1">
            Real experiences from our happy customers who have used our digital services.
          </p>
          <div className="w-9 h-0.5 bg-[#1d64f2] dark:bg-sky-400 rounded-full mx-auto mt-2" />

          {/* Premium Glassmorphic Trust Summary Pill */}
          <div className="mt-3.5 inline-flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 p-1.5 rounded-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-[0_8px_28px_-6px_rgba(15,23,42,0.1)]">
            <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-gradient-to-r from-amber-50 to-orange-50/80 dark:from-amber-500/15 dark:to-orange-500/10 border border-amber-200/70 dark:border-amber-400/20 text-[10px] sm:text-xs font-black text-amber-800 dark:text-amber-300">
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400 drop-shadow-[0_1px_3px_rgba(245,158,11,0.45)]" />
              <span>{computedAvgRating} / 5</span>
            </span>

            <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-gradient-to-r from-emerald-50 to-teal-50/80 dark:from-emerald-500/15 dark:to-teal-500/10 border border-emerald-200/75 dark:border-emerald-400/25 text-[10px] sm:text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{happyCountLabel} Happy Customers</span>
            </span>

            <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-gradient-to-r from-blue-50 to-indigo-50/80 dark:from-blue-500/15 dark:to-indigo-500/10 border border-blue-200/75 dark:border-blue-400/25 text-[10px] sm:text-xs font-extrabold text-blue-700 dark:text-sky-300">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 shrink-0" />
              <span>{servicesCountLabel} Services Completed</span>
            </span>
          </div>
        </div>

        {/* Display Area: Slide Mode vs Stylish Per-Card Animated Modes */}
        {animationMode === 'slide' ? (
          <div className="relative px-0 sm:px-8 md:px-10">
            <Swiper
              key={`slide-${autoplayEnabled}-${autoplayDelayMs}-${cardsPerSlide}-${slides.length}`}
              modules={[Autoplay, Navigation, Pagination]}
              spaceBetween={20}
              slidesPerView={1}
              loop={slides.length > 1}
              speed={speedCfg.enterMs + 150}
              autoplay={
                autoplayEnabled && slides.length > 1
                  ? {
                      delay: autoplayDelayMs,
                      disableOnInteraction: false,
                      pauseOnMouseEnter: true
                    }
                  : false
              }
              navigation={{
                prevEl: '.dcc-test-prev',
                nextEl: '.dcc-test-next'
              }}
              pagination={{
                clickable: true,
                el: '.test-pagination-dots'
              }}
            >
              {slides.map((group, slideIdx) => (
                <SwiperSlide key={`slide-${slideIdx}`}>
                  <div className={`grid gap-2.5 sm:gap-3.5 md:gap-4 ${getGridColsClass()}`}>
                    {group.map((t, idx) => renderCard(t, idx, slideIdx * cardsPerSlide, false))}
                  </div>
                </SwiperSlide>
              ))}
            </Swiper>

            {slides.length > 1 && (
              <>
                <button
                  type="button"
                  className="dcc-test-prev hidden sm:flex absolute left-0 top-1/2 -translate-y-1/2 z-20 w-8 h-8 md:w-9 md:h-9 rounded-full bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-white/10 shadow-md items-center justify-center text-slate-600 dark:text-slate-200 hover:text-blue-600 dark:hover:text-sky-400 hover:scale-105 transition-all cursor-pointer"
                  aria-label="Previous testimonials"
                >
                  <ChevronLeft className="w-4 h-4 md:w-5 md:h-5" />
                </button>
                <button
                  type="button"
                  className="dcc-test-next hidden sm:flex absolute right-0 top-1/2 -translate-y-1/2 z-20 w-8 h-8 md:w-9 md:h-9 rounded-full bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-white/10 shadow-md items-center justify-center text-slate-600 dark:text-slate-200 hover:text-blue-600 dark:hover:text-sky-400 hover:scale-105 transition-all cursor-pointer"
                  aria-label="Next testimonials"
                >
                  <ChevronRight className="w-4 h-4 md:w-5 md:h-5" />
                </button>
              </>
            )}

            <div className="test-pagination-dots" />
          </div>
        ) : (
          <div
            className="relative px-0 sm:px-8 md:px-10"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
          >
            <div className={`grid gap-2.5 sm:gap-3.5 md:gap-4 ${getGridColsClass()}`}>
              {displayedAnimatedCards.map((t, idx) =>
                renderCard(t, idx, activeSlideIdx * cardsPerSlide + rotationOffset, true)
              )}
            </div>

            {activeTestimonials.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    slides.length > 1
                      ? triggerAnimatedTransition((prev) => (prev - 1 + slides.length) % slides.length, false)
                      : triggerAnimatedTransition((prev) => prev, true)
                  }
                  className="hidden sm:flex absolute left-0 top-1/2 -translate-y-1/2 z-20 w-8 h-8 md:w-9 md:h-9 rounded-full bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-white/10 shadow-md items-center justify-center text-slate-600 dark:text-slate-200 hover:text-blue-600 dark:hover:text-sky-400 hover:scale-105 transition-all cursor-pointer"
                  aria-label="Previous testimonials"
                >
                  <ChevronLeft className="w-4 h-4 md:w-5 md:h-5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    slides.length > 1
                      ? triggerAnimatedTransition((prev) => (prev + 1) % slides.length, false)
                      : triggerAnimatedTransition((prev) => prev, true)
                  }
                  className="hidden sm:flex absolute right-0 top-1/2 -translate-y-1/2 z-20 w-8 h-8 md:w-9 md:h-9 rounded-full bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-white/10 shadow-md items-center justify-center text-slate-600 dark:text-slate-200 hover:text-blue-600 dark:hover:text-sky-400 hover:scale-105 transition-all cursor-pointer"
                  aria-label="Next testimonials"
                >
                  <ChevronRight className="w-4 h-4 md:w-5 md:h-5" />
                </button>
              </>
            )}

            {/* Dots Pagination */}
            <div className="test-pagination-dots">
              {(slides.length > 1 ? slides : [0]).map((_, dotIdx) => (
                <button
                  key={dotIdx}
                  type="button"
                  aria-label={`Show testimonial page ${dotIdx + 1}`}
                  onClick={() => {
                    if (slides.length > 1 && dotIdx !== activeSlideIdx) {
                      triggerAnimatedTransition(() => dotIdx, false);
                    }
                  }}
                  className={`dcc-dot-btn ${dotIdx === activeSlideIdx ? 'dcc-dot-btn-active' : ''}`}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
