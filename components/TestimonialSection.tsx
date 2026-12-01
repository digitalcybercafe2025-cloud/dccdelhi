import React, { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Star, CheckCircle2, Users, ShieldCheck } from 'lucide-react';
import { Testimonial } from '../types';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Navigation, Pagination } from 'swiper/modules';
import { getMediaUrl } from '../src/api/axios';

export interface TestimonialDisplaySettings {
  autoplay?: boolean;
  interval?: number;
  minRating?: number;
  showAvatar?: boolean;
  cardsDesktop?: number;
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
    wave: 'from-blue-500/15 via-sky-400/10 to-transparent dark:from-blue-500/20 dark:via-sky-500/10',
    quote: 'text-blue-400 dark:text-sky-400',
    border: 'border-blue-100/80 dark:border-blue-500/15'
  },
  {
    wave: 'from-purple-500/15 via-fuchsia-400/10 to-transparent dark:from-purple-500/20 dark:via-fuchsia-500/10',
    quote: 'text-purple-400 dark:text-purple-400',
    border: 'border-purple-100/80 dark:border-purple-500/15'
  },
  {
    wave: 'from-amber-500/15 via-orange-400/10 to-transparent dark:from-amber-500/20 dark:via-orange-500/10',
    quote: 'text-amber-400 dark:text-amber-400',
    border: 'border-amber-100/80 dark:border-amber-500/15'
  },
  {
    wave: 'from-emerald-500/15 via-teal-400/10 to-transparent dark:from-emerald-500/20 dark:via-teal-500/10',
    quote: 'text-emerald-400 dark:text-emerald-400',
    border: 'border-emerald-100/80 dark:border-emerald-500/15'
  },
  {
    wave: 'from-rose-500/15 via-pink-400/10 to-transparent dark:from-rose-500/20 dark:via-pink-500/10',
    quote: 'text-rose-400 dark:text-rose-400',
    border: 'border-rose-100/80 dark:border-rose-500/15'
  },
  {
    wave: 'from-cyan-500/15 via-sky-400/10 to-transparent dark:from-cyan-500/20 dark:via-sky-500/10',
    quote: 'text-cyan-400 dark:text-cyan-400',
    border: 'border-cyan-100/80 dark:border-cyan-500/15'
  }
];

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

  const [cardsPerSlide, setCardsPerSlide] = useState<number>(() =>
    typeof window !== 'undefined' ? getCardsPerSlide(window.innerWidth, desktopTarget) : 8
  );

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
        .test-pagination-dots .swiper-pagination-bullet {
          width: 7px;
          height: 7px;
          border-radius: 9999px;
          background: #cbd5e1 !important;
          opacity: 0.7;
          margin: 0 !important;
          cursor: pointer;
          transition: all 0.3s ease;
        }
        .dark .test-pagination-dots .swiper-pagination-bullet {
          background: #475569 !important;
        }
        .test-pagination-dots .swiper-pagination-bullet-active {
          background: #1d64f2 !important;
          width: 18px;
          opacity: 1;
        }
        .dark .test-pagination-dots .swiper-pagination-bullet-active {
          background: #38bdf8 !important;
        }
      `}</style>

      <div className="relative max-w-[1400px] mx-auto">
        {/* Compact Header (No top pill badge as requested) */}
        <div className="text-center mb-5 sm:mb-7">
          <div className="inline-flex items-center justify-center gap-2 sm:gap-3">
            {/* Left Golden Laurel */}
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

            {/* Right Golden Laurel */}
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
            {/* Rating Pill (Gold/Amber) */}
            <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-gradient-to-r from-amber-50 to-orange-50/80 dark:from-amber-500/15 dark:to-orange-500/10 border border-amber-200/70 dark:border-amber-400/20 text-[10px] sm:text-xs font-black text-amber-800 dark:text-amber-300">
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400 drop-shadow-[0_1px_3px_rgba(245,158,11,0.45)]" />
              <span>{computedAvgRating} / 5</span>
            </span>

            {/* Happy Customers Pill (Emerald Green) */}
            <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-gradient-to-r from-emerald-50 to-teal-50/80 dark:from-emerald-500/15 dark:to-teal-500/10 border border-emerald-200/75 dark:border-emerald-400/25 text-[10px] sm:text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{happyCountLabel} Happy Customers</span>
            </span>

            {/* Services Completed Pill (Royal Blue) */}
            <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-gradient-to-r from-blue-50 to-indigo-50/80 dark:from-blue-500/15 dark:to-indigo-500/10 border border-blue-200/75 dark:border-blue-400/25 text-[10px] sm:text-xs font-extrabold text-blue-700 dark:text-sky-300">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 shrink-0" />
              <span>{servicesCountLabel} Services Completed</span>
            </span>
          </div>
        </div>

        {/* Slider Wrapper with Side Arrows */}
        <div className="relative px-0 sm:px-8 md:px-10">
          <Swiper
            key={`${autoplayEnabled}-${autoplayDelayMs}-${cardsPerSlide}-${slides.length}`}
            modules={[Autoplay, Navigation, Pagination]}
            spaceBetween={20}
            slidesPerView={1}
            loop={slides.length > 1}
            speed={700}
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
                <div
                  className={`grid gap-2.5 sm:gap-3.5 md:gap-4 ${
                    cardsPerSlide <= 2
                      ? 'grid-cols-1'
                      : cardsPerSlide === 4
                      ? 'grid-cols-2 lg:grid-cols-4'
                      : cardsPerSlide === 6
                      ? 'grid-cols-3'
                      : 'grid-cols-4'
                  }`}
                >
                  {group.map((t, idx) => {
                    const accent = CARD_ACCENTS[(slideIdx * cardsPerSlide + idx) % CARD_ACCENTS.length];
                    const photoSrc =
                      (t as any).photo_url || (t as any).image || (t as any).photo;
                    const ratingVal = Math.min(5, Math.max(1, Number(t.rating) || 5));

                    return (
                      <article
                        key={t.id || (t as any)._id || `${slideIdx}-${idx}`}
                        className={`relative overflow-hidden rounded-xl sm:rounded-2xl bg-white dark:bg-slate-900/95 border ${accent.border} p-3 sm:p-3.5 md:p-4 shadow-[0_4px_18px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_28px_rgba(29,100,242,0.09)] transition-all duration-300 flex flex-col justify-between min-h-[135px] sm:min-h-[155px] md:min-h-[168px]`}
                      >
                        {/* Pastel Corner Wave Accent */}
                        <div
                          className={`pointer-events-none absolute -bottom-6 -right-6 w-32 h-24 rounded-tl-[60px] bg-gradient-to-tl ${accent.wave} blur-[1px]`}
                        />

                        {/* Header: Photo + Name + Verified Badge + Role + Stars */}
                        <div className="relative z-10 flex items-start gap-2.5 sm:gap-3">
                          {showAvatar && (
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
                              onError={(e) => {
                                e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(
                                  t.name || 'Customer'
                                )}&background=e0e7ff&color=1d4ed8`;
                              }}
                              className="w-10 h-10 sm:w-11 sm:h-11 md:w-12 md:h-12 rounded-full object-cover ring-2 ring-white dark:ring-slate-800 shadow-sm shrink-0"
                            />
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1">
                              <h4 className="text-xs sm:text-[13px] md:text-sm font-extrabold text-slate-900 dark:text-white truncate">
                                {t.name}
                              </h4>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 fill-emerald-500/15 shrink-0" />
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
                  })}
                </div>
              </SwiperSlide>
            ))}
          </Swiper>

          {/* Left / Right Circular Navigation Arrows */}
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

          {/* Bottom Dots ONLY (No Auto-Play button on website; controlled via Admin Panel) */}
          <div className="test-pagination-dots" />
        </div>
      </div>
    </section>
  );
};
