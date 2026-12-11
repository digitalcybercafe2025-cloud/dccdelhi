import React, { useState, useEffect, useRef, useMemo } from 'react';
import { CAROUSEL_IMAGES } from '../constants';
import { ChevronRight, ChevronLeft, BellRing, Sparkles, ShieldCheck, Zap, AlertTriangle, Briefcase, Megaphone, CreditCard, Info, Clock, X, ExternalLink } from 'lucide-react';
import { getMediaUrl } from '../src/api/axios';
import api from '../src/api/axios';

interface HeroProps {
  messages?: any[];
  slides?: any[];
}

interface NoticeSettings {
  visibleCount: number;
  autoAnimation: boolean;
  animationType: 'scroll' | 'fade' | 'slide' | 'fade-slide' | 'instant';
  animationDirection: 'up' | 'down' | 'left' | 'right';
  animationSpeed: 'slow' | 'normal' | 'fast' | 'custom';
  animationDuration: number;
  pauseInterval: number;
  autoRotation: boolean;
  hoverPause: boolean;
  resumeAfterHover: boolean;
  touchPause: boolean;
  infiniteLoop: boolean;
}

const DEFAULT_SETTINGS: NoticeSettings = {
  visibleCount: 2,
  autoAnimation: true,
  animationType: 'scroll',
  animationDirection: 'up',
  animationSpeed: 'normal',
  animationDuration: 600,
  pauseInterval: 4,
  autoRotation: true,
  hoverPause: true,
  resumeAfterHover: true,
  touchPause: true,
  infiniteLoop: true,
};

interface CarouselSettings {
  heroAutoplay: boolean;
  heroInterval: number;
  heroShowIndicators: boolean;
  heroShowArrows: boolean;
  heroTransition: string;
}

const DEFAULT_CAROUSEL_SETTINGS: CarouselSettings = {
  heroAutoplay: true,
  heroInterval: 5,
  heroShowIndicators: true,
  heroShowArrows: true,
  heroTransition: 'fade'
};

const hasValidText = (val: any): boolean => {
  return typeof val === 'string' && val.trim().length > 0;
};

export const Hero: React.FC<HeroProps> = ({ messages = [], slides = [] }) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [carouselSettings, setCarouselSettings] = useState<CarouselSettings>(DEFAULT_CAROUSEL_SETTINGS);
  const [startIndex, setStartIndex] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [expandedNoticeId, setExpandedNoticeId] = useState<string | null>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [isTouched, setIsTouched] = useState(false);
  const [carouselHovered, setCarouselHovered] = useState(false);
  const [dotsVisible, setDotsVisible] = useState(true);
  const [currentTime, setCurrentTime] = useState<number>(Date.now());
  const [settings, setSettings] = useState<NoticeSettings>(DEFAULT_SETTINGS);
  const dotsHideTimerRef = useRef<number | null>(null);

  // Fetch live notice animation settings from backend
  useEffect(() => {
    let isMounted = true;
    const fetchSettings = async () => {
      try {
        const res = await api.get('/hero/notices/settings');
        if (res.data?.success && res.data.data && isMounted) {
          setSettings({
            ...DEFAULT_SETTINGS,
            ...res.data.data,
            visibleCount: Math.min(6, Math.max(2, Number(res.data.data.visibleCount) || 2))
          });
        }
      } catch (err) {
        // Silently use defaults if offline
      }
    };
    fetchSettings();
    return () => { isMounted = false; };
  }, []);

  // Fetch Hero Carousel playback and display settings
  useEffect(() => {
    let isMounted = true;
    const fetchCarouselConfig = async () => {
      try {
        const res = await api.get('/settings');
        if (res.data?.success && res.data.data && isMounted) {
          const d = res.data.data;
          setCarouselSettings({
            heroAutoplay: d.heroAutoplay !== undefined ? Boolean(d.heroAutoplay) : true,
            heroInterval: Number(d.heroInterval) || 5,
            heroShowIndicators: d.heroShowIndicators !== undefined ? Boolean(d.heroShowIndicators) : true,
            heroShowArrows: d.heroShowArrows !== undefined ? Boolean(d.heroShowArrows) : true,
            heroTransition: d.heroTransition || 'fade'
          });
        }
      } catch (e) {
        // Fallback to default
      }
    };
    fetchCarouselConfig();
    return () => { isMounted = false; };
  }, []);

  // Periodic timer for client-side auto-expiry filtering
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  const displaySlides = Array.isArray(slides) && slides.length > 0 ? slides : CAROUSEL_IMAGES.map(img => ({
    image: img,
    title: 'Gateway to Secure Digital Seva.',
    subtitle: 'Advanced processing for government and academic documentation with end-to-end security.',
    badge: 'Official Gateway'
  }));

  // Real-time unexpired and scheduled notices filter
  const allActiveMessages = useMemo(() => {
    const list = Array.isArray(messages) ? messages : [];
    return list.filter(m => {
      if (!m || typeof m !== 'object') return false;
      if (m.status === false) return false;

      // Start date check
      if (m.startDate) {
        const start = new Date(m.startDate).getTime();
        if (!isNaN(start) && start > currentTime) return false;
      }

      // Expiry check
      if (m.isLifetime === true) return true;
      if (m.expiryDate) {
        const exp = new Date(m.expiryDate).getTime();
        if (!isNaN(exp) && exp <= currentTime) return false;
      }
      return true;
    }).sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
  }, [messages, currentTime]);

  const totalNotices = allActiveMessages.length;
  const visibleCount = Math.min(settings.visibleCount || 2, Math.max(1, totalNotices));

  // Determine currently visible notices slice
  const displayMessages = useMemo(() => {
    if (totalNotices === 0) return [];
    if (totalNotices <= visibleCount) return allActiveMessages;

    const items: any[] = [];
    for (let i = 0; i < visibleCount; i++) {
      const idx = (startIndex + i) % totalNotices;
      items.push(allActiveMessages[idx]);
    }
    return items;
  }, [allActiveMessages, startIndex, visibleCount, totalNotices]);

  // Animation controller
  useEffect(() => {
    if (!settings.autoAnimation || !settings.autoRotation) return;
    if (totalNotices <= visibleCount) return;
    if (expandedNoticeId !== null) return; // Pause when notice is expanded
    if (isHovered && settings.hoverPause) return; // Pause on hover
    if (isTouched && settings.touchPause) return; // Pause on mobile touch

    const intervalMs = Math.max(2, settings.pauseInterval || 4) * 1000;
    const durationMs = Math.max(200, settings.animationDuration || 600);

    const timer = setInterval(() => {
      if (settings.animationType === 'instant') {
        setStartIndex(prev => {
          const step = visibleCount;
          return settings.animationDirection === 'down'
            ? (prev - step + totalNotices) % totalNotices
            : (prev + step) % totalNotices;
        });
      } else {
        setIsAnimating(true);
        setTimeout(() => {
          setStartIndex(prev => {
            const step = visibleCount;
            return settings.animationDirection === 'down'
              ? (prev - step + totalNotices) % totalNotices
              : (prev + step) % totalNotices;
          });
          setIsAnimating(false);
        }, durationMs);
      }
    }, intervalMs);

    return () => clearInterval(timer);
  }, [
    totalNotices,
    visibleCount,
    expandedNoticeId,
    isHovered,
    isTouched,
    settings.autoAnimation,
    settings.autoRotation,
    settings.hoverPause,
    settings.touchPause,
    settings.pauseInterval,
    settings.animationDuration,
    settings.animationType,
    settings.animationDirection,
  ]);

  // Slide Carousel interval
  useEffect(() => {
    if (displaySlides.length <= 1 || !carouselSettings.heroAutoplay) return;
    const intervalMs = Math.max(2, carouselSettings.heroInterval || 5) * 1000;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % displaySlides.length);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [displaySlides.length, carouselSettings.heroAutoplay, carouselSettings.heroInterval]);

  // Auto-hide carousel dots after 3.2s of inactivity; show on hover or slide change
  useEffect(() => {
    setDotsVisible(true);
    if (dotsHideTimerRef.current) window.clearTimeout(dotsHideTimerRef.current);
    if (!carouselHovered) {
      dotsHideTimerRef.current = window.setTimeout(() => {
        setDotsVisible(false);
      }, 3200);
    }
    return () => {
      if (dotsHideTimerRef.current) window.clearTimeout(dotsHideTimerRef.current);
    };
  }, [activeSlide, carouselHovered]);

  // Modal lock body
  useEffect(() => {
    if (isModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isModalOpen]);

  const renderHighlightedText = (text: any) => {
    if (!text || typeof text !== 'string') return text || null;
    const parts = text.split(/(\[.*?\]|\[\/.*?\])/);
    let currentColorClass = '';

    return parts.map((part, i) => {
      if (part === '[blue]') { currentColorClass = 'text-blue-600'; return null; }
      if (part === '[green]') { currentColorClass = 'text-emerald-600'; return null; }
      if (part === '[orange]') { currentColorClass = 'text-orange-600'; return null; }
      if (part === '[red]') { currentColorClass = 'text-rose-600'; return null; }
      if (part.startsWith('[/')) { currentColorClass = ''; return null; }

      return currentColorClass ? (
        <span key={i} className={`${currentColorClass} font-black`}>{part}</span>
      ) : part;
    });
  };

  // Helper to render category badge with letter gradient
  const renderCategoryBadge = (categoryType: string) => {
    if (!categoryType) return null;
    const type = categoryType.toLowerCase();
    let grad = 'from-blue-600 to-indigo-600';
    let border = 'border-blue-200/80 dark:border-blue-800/50 bg-blue-50/70 dark:bg-blue-950/30';
    let dot = 'bg-blue-500';

    if (type.includes('important')) {
      grad = 'from-red-600 via-rose-500 to-amber-500';
      border = 'border-red-200/80 dark:border-red-800/50 bg-red-50/70 dark:bg-red-950/30';
      dot = 'bg-red-500';
    } else if (type.includes('special')) {
      grad = 'from-purple-600 via-fuchsia-500 to-pink-500';
      border = 'border-purple-200/80 dark:border-purple-800/50 bg-purple-50/70 dark:bg-purple-950/30';
      dot = 'bg-purple-500';
    } else if (type.includes('alert')) {
      grad = 'from-rose-600 via-red-600 to-orange-500';
      border = 'border-rose-200/80 dark:border-rose-800/50 bg-rose-50/70 dark:bg-rose-950/30';
      dot = 'bg-rose-500';
    } else if (type.includes('festival')) {
      grad = 'from-amber-500 via-orange-500 to-rose-500';
      border = 'border-amber-200/80 dark:border-amber-800/50 bg-amber-50/70 dark:bg-amber-950/30';
      dot = 'bg-amber-500';
    } else if (type.includes('scheme')) {
      grad = 'from-blue-600 via-cyan-500 to-teal-500';
      border = 'border-blue-200/80 dark:border-blue-800/50 bg-blue-50/70 dark:bg-blue-950/30';
      dot = 'bg-cyan-500';
    } else if (type.includes('offer')) {
      grad = 'from-emerald-600 via-teal-500 to-cyan-500';
      border = 'border-emerald-200/80 dark:border-emerald-800/50 bg-emerald-50/70 dark:bg-emerald-950/30';
      dot = 'bg-emerald-500';
    }

    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border shadow-xs ${border}`}>
        <span className={`w-1 h-1 rounded-full ${dot} shrink-0`} />
        <span className={`bg-gradient-to-r ${grad} bg-clip-text text-transparent font-black`}>
          {categoryType}
        </span>
      </span>
    );
  };

  // Helper to render action button (Solid Blue or Multicolor Gradient)
  const renderActionButton = (msg: any, isModal = false) => {
    if (!msg.actionUrl) return null;
    const isGradient = msg.actionButtonStyle === 'gradient';
    const btnClass = isGradient
      ? 'bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-md shadow-indigo-500/20'
      : 'bg-blue-600 hover:bg-blue-700 text-white shadow-sm';

    const padding = isModal
      ? 'px-3.5 py-1.5 text-[11px]'
      : 'px-3 py-1 text-[10px] sm:text-[11px]';

    return (
      <a
        href={msg.actionUrl}
        target={msg.actionUrl.startsWith('http') ? '_blank' : '_self'}
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        className={`inline-flex items-center gap-1.5 ${padding} rounded-lg font-black uppercase tracking-wider transition-all hover:scale-105 active:scale-95 group/btn ${btnClass}`}
      >
        <span>{msg.actionText || 'Apply Now / View Details'}</span>
        <ExternalLink className="w-3 h-3 group-hover/btn:translate-x-0.5 transition-transform" />
      </a>
    );
  };

  // Helper to render icon (custom upload, emoji, or Lucide fallback with safe image error handling)
  const renderNoticeIcon = (msg: any) => {
    if (msg.iconImage) {
      return (
        <img
          src={getMediaUrl(msg.iconImage)}
          alt={msg.title || 'Notice'}
          className="w-7 h-7 object-contain rounded-lg"
          onError={(e) => {
            (e.currentTarget as HTMLElement).style.display = 'none';
          }}
        />
      );
    }

    const iconStr = (msg.icon || '').trim();
    // Check if it's an emoji (character length / unicode match)
    if (/\p{Emoji}/u.test(iconStr)) {
      return <span className="text-2xl leading-none select-none">{iconStr}</span>;
    }

    // Keyword heuristics for automatic contextual emoji
    const titleLower = (msg.title || '').toLowerCase();
    if (titleLower.includes('diwali')) return <span className="text-2xl leading-none select-none">🪔</span>;
    if (titleLower.includes('pan card') || titleLower.includes('pan')) return <span className="text-2xl leading-none select-none">🪪</span>;
    if (titleLower.includes('birthday') || titleLower.includes('bday')) return <span className="text-2xl leading-none select-none">🎂</span>;
    if (titleLower.includes('festival') || titleLower.includes('holi')) return <span className="text-2xl leading-none select-none">🎉</span>;
    if (titleLower.includes('offer') || titleLower.includes('discount')) return <span className="text-2xl leading-none select-none">🎁</span>;
    if (titleLower.includes('alert') || titleLower.includes('urgent')) return <span className="text-2xl leading-none select-none">⚡</span>;

    // Lucide Icon Fallback
    switch (iconStr) {
      case 'Briefcase': return <Briefcase className="w-5 h-5 text-orange-500" />;
      case 'Megaphone': return <Megaphone className="w-5 h-5 text-blue-500" />;
      case 'CreditCard': return <CreditCard className="w-5 h-5 text-emerald-500" />;
      case 'AlertTriangle': return <AlertTriangle className="w-5 h-5 text-red-500" />;
      default: return <Info className="w-5 h-5 text-slate-600 dark:text-slate-300" />;
    }
  };

  // Dynamic animation transition class based on configured animationType & direction
  const getAnimationClasses = () => {
    if (!isAnimating || settings.animationType === 'instant') return 'opacity-100 transform-none';

    switch (settings.animationType) {
      case 'fade':
        return 'opacity-0 transition-opacity';
      case 'slide':
        if (settings.animationDirection === 'up') return '-translate-y-6 opacity-80';
        if (settings.animationDirection === 'down') return 'translate-y-6 opacity-80';
        if (settings.animationDirection === 'left') return '-translate-x-6 opacity-80';
        if (settings.animationDirection === 'right') return 'translate-x-6 opacity-80';
        return '-translate-y-6 opacity-80';
      case 'fade-slide':
        if (settings.animationDirection === 'up') return '-translate-y-5 opacity-0';
        if (settings.animationDirection === 'down') return 'translate-y-5 opacity-0';
        if (settings.animationDirection === 'left') return '-translate-x-5 opacity-0';
        if (settings.animationDirection === 'right') return 'translate-x-5 opacity-0';
        return '-translate-y-5 opacity-0';
      case 'scroll':
      default:
        return settings.animationDirection === 'down'
          ? 'translate-y-6 opacity-0'
          : '-translate-y-6 opacity-0';
    }
  };

  const getCardHeightClass = () => {
    if (visibleCount <= 2) return 'p-3.5 sm:p-4 min-h-[95px]';
    if (visibleCount === 3) return 'p-2.5 sm:p-3 min-h-[72px]';
    return 'p-2 sm:p-2.5 min-h-[58px]';
  };

  // Compute capped window of max 5 dots centered around activeSlide
  const MAX_VISIBLE_DOTS = 5;
  const dotWindow = useMemo(() => {
    const total = displaySlides.length;
    if (total <= MAX_VISIBLE_DOTS) {
      return { start: 0, indices: displaySlides.map((_, i) => i) };
    }
    const half = Math.floor(MAX_VISIBLE_DOTS / 2);
    let start = Math.max(0, activeSlide - half);
    if (start + MAX_VISIBLE_DOTS > total) {
      start = total - MAX_VISIBLE_DOTS;
    }
    const indices = Array.from({ length: MAX_VISIBLE_DOTS }, (_, k) => start + k);
    return { start, indices };
  }, [displaySlides, activeSlide]);

  return (
    <section className="relative pt-2 md:pt-4 pb-6 md:pb-10 px-3 sm:px-4 md:px-8 max-w-[1500px] mx-auto">
      <div className="flex flex-col lg:flex-row gap-5 md:gap-6 relative z-10">

        {/* CAROUSEL CONTAINER (LEFT 60%) */}
        <div
          onMouseEnter={() => setCarouselHovered(true)}
          onMouseLeave={() => setCarouselHovered(false)}
          className="w-full lg:w-[60%] relative aspect-[17/10] lg:aspect-auto lg:h-[425px] rounded-2xl md:rounded-[28px] p-[1px] bg-gradient-to-br from-blue-300/70 via-slate-200/80 to-amber-300/60 dark:from-blue-500/35 dark:via-white/10 dark:to-emerald-500/25 shadow-[0_14px_40px_-12px_rgba(15,23,42,0.12)] flex flex-col group transition-all duration-500"
        >
          <div className="w-full h-full bg-white dark:bg-slate-900 rounded-[15px] md:rounded-[27px] relative overflow-hidden">
            {displaySlides.map((slide, idx) => {
              const isCurrent = idx === activeSlide;
              let transitionClass = 'transition-all duration-[1500ms] ease-in-out ';
              if (carouselSettings.heroTransition === 'zoom') {
                transitionClass += isCurrent ? 'opacity-100 scale-100 z-10' : 'opacity-0 scale-105 z-0 pointer-events-none';
              } else if (carouselSettings.heroTransition === 'slide') {
                transitionClass += isCurrent ? 'opacity-100 translate-x-0 z-10' : 'opacity-0 translate-x-10 z-0 pointer-events-none';
              } else {
                transitionClass += isCurrent ? 'opacity-100 scale-100 z-10' : 'opacity-0 scale-[1.02] z-0 pointer-events-none';
              }

              return (
              <div
                key={idx}
                className={`absolute inset-0 ${transitionClass}`}
              >
                <div className="w-full h-full relative rounded-[15px] md:rounded-[27px] overflow-hidden bg-slate-50/70 dark:bg-slate-900/60">
                  <img
                    src={getMediaUrl(slide.image)}
                    alt={slide.title || 'Slide'}
                    className="w-full h-full object-contain brightness-[1.01]"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = CAROUSEL_IMAGES[idx % CAROUSEL_IMAGES.length];
                    }}
                  />
                  {(hasValidText(slide.title) || hasValidText(slide.subtitle) || hasValidText(slide.buttonText)) && (
                    <div className="absolute inset-0 bg-gradient-to-t from-white via-white/60 via-white/10 to-transparent dark:from-slate-950 dark:via-slate-900/60 dark:to-transparent flex items-end p-5 md:p-9 lg:p-10 pointer-events-none">
                      <div className="text-slate-900 dark:text-white max-w-2xl animate-in slide-in-from-bottom-8 duration-1000 pointer-events-auto">
                        {hasValidText(slide.badge) && (
                          <div className="flex items-center gap-3 mb-2.5 md:mb-4 bg-brand/5 dark:bg-white/10 backdrop-blur-3xl w-fit px-3.5 py-1.5 rounded-2xl border border-brand/10 dark:border-white/10 shadow-sm">
                            <ShieldCheck className="w-3.5 md:w-4 h-3.5 md:h-4 text-brand dark:text-emerald-400 verified-badge-glow" />
                            <span className="text-[9px] md:text-[10px] font-black uppercase tracking-[0.2em] text-brand dark:text-white">{slide.badge}</span>
                          </div>
                        )}
                        {hasValidText(slide.title) && (
                          <h2 className="text-2xl md:text-4xl lg:text-5xl font-black mb-2 md:mb-3 tracking-tighter leading-[1.08] text-brand dark:text-white">
                            {renderHighlightedText(slide.title)}
                          </h2>
                        )}
                        {hasValidText(slide.subtitle) && (
                          <p className="text-slate-600 dark:text-slate-300 text-xs md:text-sm lg:text-base font-bold leading-relaxed opacity-90 max-w-lg">
                            {slide.subtitle}
                          </p>
                        )}
                        {hasValidText(slide.buttonText) && (
                          <a href={slide.buttonLink || '#'} className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 bg-brand text-white rounded-xl font-black text-xs hover:opacity-90 transition-all">
                            {slide.buttonText} <ChevronRight size={14} />
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
              );
            })}

            {/* CHEVRON NAVIGATION ARROWS */}
            {carouselSettings.heroShowArrows && displaySlides.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveSlide((prev) => (prev - 1 + displaySlides.length) % displaySlides.length)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 md:w-9 md:h-9 rounded-full bg-slate-900/35 hover:bg-slate-900/75 text-white backdrop-blur-md flex items-center justify-center transition-all opacity-75 sm:opacity-0 group-hover:opacity-100 shadow-md hover:scale-105 active:scale-95 cursor-pointer"
                  aria-label="Previous Slide"
                >
                  <ChevronLeft className="w-4 h-4 -translate-x-0.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSlide((prev) => (prev + 1) % displaySlides.length)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 md:w-9 md:h-9 rounded-full bg-slate-900/35 hover:bg-slate-900/75 text-white backdrop-blur-md flex items-center justify-center transition-all opacity-75 sm:opacity-0 group-hover:opacity-100 shadow-md hover:scale-105 active:scale-95 cursor-pointer"
                  aria-label="Next Slide"
                >
                  <ChevronRight className="w-4 h-4 translate-x-0.5" />
                </button>
              </>
            )}

            {/* BOTTOM CENTERED SMART DOTS (Capped at max 5 + auto-fade after idle) */}
            {carouselSettings.heroShowIndicators && displaySlides.length > 1 && (
              <div
                className={`absolute bottom-3 md:bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200/70 dark:border-white/10 shadow-sm transition-opacity duration-700 ${
                  dotsVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
                }`}
              >
                {dotWindow.indices.map((idx) => {
                  const isEdge =
                    displaySlides.length > MAX_VISIBLE_DOTS &&
                    (idx === dotWindow.indices[0] || idx === dotWindow.indices[dotWindow.indices.length - 1]) &&
                    idx !== activeSlide;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveSlide(idx)}
                      aria-label={`Go to slide ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all duration-500 cursor-pointer ${
                        idx === activeSlide
                          ? 'bg-[#1d64f2] dark:bg-emerald-400 w-5 shadow-xs'
                          : isEdge
                          ? 'bg-slate-300/75 dark:bg-white/25 w-1.5 scale-75 hover:bg-slate-400'
                          : 'bg-slate-300 dark:bg-white/40 w-1.5 hover:bg-slate-400'
                      }`}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* IMPORTANT LIVE NOTICES BOX (RIGHT 40%) */}
        <div
          className="lg:w-[40%] min-h-[340px] md:h-[425px] rounded-2xl md:rounded-[28px] p-[1px] bg-gradient-to-br from-rose-200/75 via-slate-200/80 to-sky-300/70 dark:from-rose-500/25 dark:via-white/10 dark:to-sky-500/25 shadow-[0_14px_40px_-12px_rgba(15,23,42,0.12)] flex flex-col relative group transition-all duration-500"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onTouchStart={() => setIsTouched(true)}
          onTouchEnd={() => setIsTouched(false)}
        >
          <div className="w-full h-full bg-white/95 dark:bg-slate-900 rounded-[15px] md:rounded-[27px] flex flex-col p-4 md:p-5 relative overflow-hidden flex-1">

            {/* 1. HEADER AREA */}
            <div className="flex items-center justify-between mb-3.5 shrink-0 relative z-10 px-0.5">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-rose-50 dark:bg-rose-500/15 rounded-xl text-rose-500 border border-rose-100/80 dark:border-rose-500/20 shadow-2xs">
                  <Megaphone className="w-5 h-5 text-rose-500" strokeWidth={2.2} />
                </div>
                <h3 className="font-black text-[#031338] dark:text-white text-lg sm:text-[21px] tracking-tight leading-none">
                  Live Notices
                </h3>
              </div>

              <div className="relative">
                <BellRing className="w-7 h-7 text-amber-500 drop-shadow-sm animate-bounce" strokeWidth={2.2} />
                {totalNotices > 0 && (
                  <div className="absolute -top-1 -right-1 bg-[#ef4444] text-white text-[10px] font-black w-[19px] h-[19px] flex items-center justify-center rounded-full border-2 border-white dark:border-slate-900 shadow-sm">
                    {totalNotices}
                  </div>
                )}
              </div>
            </div>

            {/* 2. NOTICE CARDS AREA (ANIMATED / EXPANDABLE) */}
            <div
              className={`flex-1 flex flex-col gap-2.5 overflow-hidden relative z-10 pb-1 px-0.5 transition-all duration-500 ease-out ${getAnimationClasses()}`}
              style={{ transitionDuration: `${settings.animationDuration || 600}ms` }}
            >
              {displayMessages.length > 0 ? (
                displayMessages.map((msg, idx) => {
                  const noticeId = msg._id || msg.id || String(idx);
                  const isExpanded = expandedNoticeId === noticeId;
                  const noticeTitle = msg.title || (msg.text?.includes(':') ? msg.text.split(':')[0] : msg.text) || 'OFFICIAL NOTICE';
                  const descriptionText = msg.description || msg.shortDescription || (msg.text?.includes(':') ? msg.text.split(':')[1] : msg.text) || '';

                  return (
                    <div
                      key={noticeId}
                      className={`${getCardHeightClass()} rounded-2xl bg-white dark:bg-slate-800/90 shadow-[0_3px_16px_rgba(15,23,42,0.04)] border border-slate-100 dark:border-slate-700/80 flex gap-3 items-start relative overflow-hidden transition-all duration-300 ${msg.actionUrl ? 'cursor-pointer hover:border-blue-200 dark:hover:border-blue-500/30' : ''}`}
                      onClick={() => {
                        if (msg.actionUrl) {
                          window.open(msg.actionUrl, msg.actionUrl.startsWith('http') ? '_blank' : '_self');
                        }
                      }}
                    >
                      {/* Soft ambient left-side tint matching reference */}
                      <div
                        className={`absolute left-0 top-0 bottom-0 w-24 bg-gradient-to-r pointer-events-none ${
                          idx % 2 === 0
                            ? 'from-amber-100/55 via-orange-50/20'
                            : 'from-purple-100/55 via-sky-50/20'
                        } dark:from-blue-500/10 to-transparent z-0`}
                      />

                      {/* Icon Container */}
                      <div className="shrink-0 w-10 h-10 sm:w-11 sm:h-11 bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-slate-200/70 dark:border-slate-700 flex items-center justify-center z-10 mt-0.5">
                        {renderNoticeIcon(msg)}
                      </div>

                      {/* Notice Content */}
                      <div className="flex-1 min-w-0 z-10 flex flex-col justify-center">
                        <div className="flex items-start justify-between gap-2">
                          <h4
                            style={{ color: msg.titleColor || undefined }}
                            className="text-[#031338] dark:text-white font-extrabold text-[12.5px] sm:text-[13.5px] uppercase tracking-tight line-clamp-2 leading-snug"
                          >
                            {noticeTitle}
                          </h4>
                          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        </div>

                        <div className="flex items-center gap-1.5 my-1 flex-wrap">
                          <span className="inline-flex items-center gap-1 bg-[#fff1f2] dark:bg-rose-500/15 text-[#f43f5e] dark:text-rose-400 text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                            <span className="w-1 h-1 rounded-full bg-rose-500 animate-pulse" />
                            <span>{msg.badge || 'LIVE'}</span>
                          </span>
                          {renderCategoryBadge(msg.type || 'Important')}
                        </div>

                        <div className="flex flex-col gap-1">
                          <p
                            style={{ color: msg.descriptionColor || undefined }}
                            className={`text-[11.5px] sm:text-[12.5px] text-slate-600 dark:text-slate-300 font-medium leading-relaxed ${
                              isExpanded ? 'max-h-36 overflow-y-auto pr-1 custom-scroll' : 'line-clamp-2'
                            }`}
                          >
                            {renderHighlightedText(descriptionText)}
                          </p>

                          {(msg.actionUrl || descriptionText.length > 50) && (
                            <div className="flex items-center justify-between gap-2 pt-0.5 flex-wrap">
                              {renderActionButton(msg, false)}

                              {descriptionText.length > 50 && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setExpandedNoticeId(isExpanded ? null : noticeId);
                                  }}
                                  className="text-blue-600 hover:text-blue-700 dark:text-sky-400 font-bold text-[11px] inline-flex items-center gap-0.5 shrink-0 whitespace-nowrap cursor-pointer select-none transition-colors ml-auto pl-1"
                                >
                                  {isExpanded ? 'See Less <' : 'See More >'}
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-6">
                  <Sparkles className="w-9 h-9 text-slate-300 dark:text-slate-600 mb-2" />
                  <p className="text-slate-400 dark:text-slate-500 font-bold text-xs">All services operational. No alerts.</p>
                </div>
              )}
            </div>

            {/* 3. SLEEK ACTION BUTTON: "See All Notices →" */}
            <div className="mt-auto pt-2.5 z-10">
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="w-full py-3 rounded-full font-extrabold text-white text-sm shadow-[0_8px_22px_-6px_rgba(37,99,235,0.4)] flex items-center justify-center gap-2 relative overflow-hidden group/btn transition-all hover:scale-[1.015] active:scale-98 cursor-pointer"
                style={{ background: 'linear-gradient(90deg, #0052cc 0%, #2563eb 38%, #10b981 68%, #f59e0b 86%, #ec4899 100%)' }}
              >
                <div className="absolute inset-0 bg-white/15 opacity-0 group-hover/btn:opacity-100 transition-opacity pointer-events-none" />
                <span>See All Notices</span>
                <ChevronRight className="w-4 h-4 group-hover/btn:translate-x-0.5 transition-transform" strokeWidth={2.5} />
              </button>
            </div>

          </div>
        </div>

      </div>

      {/* ALL NOTICES MODAL (FULL VIEW) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 text-slate-900 dark:text-white">
          <div
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
            onClick={() => setIsModalOpen(false)}
          />
          <div className="relative w-full max-w-2xl bg-[#fcfdfd] dark:bg-slate-900 rounded-[28px] md:rounded-[32px] shadow-2xl flex flex-col max-h-[85vh] overflow-hidden border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-300">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 md:p-6 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-red-50 dark:bg-red-500/10 rounded-2xl shadow-sm text-red-500">
                  <AlertTriangle className="w-6 h-6 text-red-500" strokeWidth={2.2} />
                </div>
                <div>
                  <h3 className="font-extrabold text-[22px] tracking-tight leading-none">Active Notices</h3>
                  <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-1">
                    {totalNotices} official broadcast{totalNotices !== 1 ? 's' : ''} currently live
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5 text-slate-600 dark:text-slate-300" />
              </button>
            </div>

            {/* Modal Content - Scrollable with shrink-0 non-collapsing cards */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col gap-3.5 custom-scroll">
              {allActiveMessages.length > 0 ? (
                allActiveMessages.map((msg, idx) => {
                  const noticeTitle = msg.title || (msg.text?.includes(':') ? msg.text.split(':')[0] : msg.text) || 'OFFICIAL NOTICE';
                  const descriptionText = msg.description || msg.shortDescription || (msg.text?.includes(':') ? msg.text.split(':')[1] : msg.text) || '';

                  return (
                    <div
                      key={msg._id || msg.id || idx}
                      className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-800 shadow-[0_4px_20px_rgba(0,0,0,0.04)] border border-slate-100 dark:border-slate-700/80 flex gap-3.5 sm:gap-4 items-start relative shrink-0 transition-all hover:border-blue-200 dark:hover:border-blue-500/30"
                    >
                      <div className="shrink-0 w-11 h-11 sm:w-12 sm:h-12 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-700/80 shadow-sm flex items-center justify-center z-10">
                        {renderNoticeIcon(msg)}
                      </div>

                      <div className="flex-1 min-w-0 z-10">
                        <div className="flex items-center justify-between mb-1.5 flex-wrap gap-2">
                          <h4
                            style={{ color: msg.titleColor || undefined }}
                            className="text-[#0f172a] dark:text-white font-extrabold text-[14px] sm:text-[15px] uppercase tracking-tight"
                          >
                            {noticeTitle}
                          </h4>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="bg-[#fff1f2] dark:bg-rose-500/15 text-[#f43f5e] dark:text-rose-400 text-[9px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                              {msg.badge || 'LIVE'}
                            </span>
                            {renderCategoryBadge(msg.type || 'Important')}
                          </div>
                        </div>

                        <p
                          style={{ color: msg.descriptionColor || undefined }}
                          className="text-[12px] sm:text-[13px] font-medium text-slate-600 dark:text-slate-300 leading-relaxed mb-3"
                        >
                          {renderHighlightedText(descriptionText)}
                        </p>

                        <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 dark:border-slate-700/60 flex-wrap gap-2 text-[11px] text-slate-400 font-semibold">
                          <div className="flex items-center gap-2">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            {msg.isLifetime ? (
                              <span className="text-emerald-600 dark:text-emerald-400 font-bold">Lifetime Active</span>
                            ) : msg.expiryDate ? (
                              <span>Expires: {new Date(msg.expiryDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                            ) : (
                              <span>Active</span>
                            )}
                          </div>

                          {renderActionButton(msg, true)}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="flex flex-col items-center justify-center text-center p-8 opacity-60">
                  <Info className="w-12 h-12 text-slate-400 mb-4" />
                  <p className="text-base font-bold">No active notices at this moment.</p>
                </div>
              )}
            </div>

            {/* Modal Bottom gradient decoration */}
            <div className="h-1.5 w-full bg-gradient-to-r from-[#f43f5e] via-[#f97316] to-[#0ea5e9]" />
          </div>
        </div>
      )}
    </section>
  );
};
