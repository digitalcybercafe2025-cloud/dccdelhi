import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { CAROUSEL_IMAGES } from '../constants';
import { ChevronRight, ChevronLeft, ChevronDown, ChevronUp, ArrowRight, BellRing, Sparkles, ShieldCheck, Zap, AlertTriangle, Briefcase, Megaphone, CreditCard, Info, Clock, X, ExternalLink, Layers, Star, FileText, GraduationCap, Award, Users, Calendar, Link2 } from 'lucide-react';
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
  visibleCount: 3,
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
  const [selectedNotice, setSelectedNotice] = useState<any | null>(null);
  const [expandedNotices, setExpandedNotices] = useState<Record<string, boolean>>({});
  const [isAnimating, setIsAnimating] = useState(false);
  const [expandedNoticeId, setExpandedNoticeId] = useState<string | null>(null);
  const navigate = useNavigate();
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
            visibleCount: Math.min(6, Math.max(3, Number(res.data.data.visibleCount) || 3))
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
  const visibleCount = Math.min(settings.visibleCount || 3, Math.max(1, totalNotices));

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
  const renderOfficialNoticeEmblem = (msg: any) => {
    if (msg.iconImage) {
      return (
        <img
          src={getMediaUrl(msg.iconImage)}
          alt={msg.title || 'Notice'}
          className="w-10 h-10 object-contain rounded-full"
        />
      );
    }

    const hay = `${msg.title || ''} ${msg.shortDescription || ''} ${msg.noticeCategory || ''} ${msg.metaKeywords || ''}`.toLowerCase();

    if (/\b(rrb|railway|railways)\b/.test(hay)) {
      return (
        <div className="w-11 h-11 rounded-full bg-gradient-to-br from-red-600 to-rose-700 text-white flex flex-col items-center justify-center shadow-sm border-2 border-red-200 select-none">
          <span className="text-[7px] font-black tracking-tighter leading-none">INDIAN</span>
          <span className="text-[6.5px] font-black tracking-tighter leading-none mt-0.5">RAILWAYS</span>
        </div>
      );
    }

    if (/\b(ssc|staff selection)\b/.test(hay)) {
      return (
        <div className="w-11 h-11 rounded-full bg-gradient-to-br from-amber-100 to-rose-100 border-2 border-amber-500 flex flex-col items-center justify-center shadow-sm select-none">
          <span className="text-[11px] font-black text-rose-800 leading-none">SSC</span>
          <span className="text-[6px] font-extrabold text-amber-800 uppercase tracking-wider mt-0.5">INDIA</span>
        </div>
      );
    }

    if (/\b(civil judge|judiciary|pcs j|high court|supreme court|court|law)\b/.test(hay)) {
      return (
        <div className="w-11 h-11 rounded-full bg-gradient-to-br from-amber-50 to-orange-50 border-2 border-amber-300 flex items-center justify-center shadow-sm select-none">
          <span className="text-2xl leading-none" aria-hidden="true">⚖️</span>
        </div>
      );
    }

    if (/\b(upsc|uppsc|bpsc|mppsc|rpsc|ias|pcs)\b/.test(hay)) {
      return (
        <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#072668] to-[#1255cb] text-amber-300 border-2 border-amber-300/80 flex flex-col items-center justify-center shadow-sm select-none">
          <Award className="w-4 h-4 text-amber-300" />
          <span className="text-[7px] font-black tracking-wider text-white leading-none mt-0.5">
            {/\bupsc\b/.test(hay) ? 'UPSC' : /\buppsc\b/.test(hay) ? 'UPPSC' : 'PSC'}
          </span>
        </div>
      );
    }

    if (/\b(upessc|uptet|ctet|teacher|shikshak)\b/.test(hay)) {
      return (
        <div className="w-11 h-11 rounded-full bg-slate-100 border-2 border-slate-400 text-slate-800 flex flex-col items-center justify-center shadow-sm select-none">
          <GraduationCap className="w-4.5 h-4.5 text-slate-800" />
          <span className="text-[6px] font-black tracking-wider uppercase leading-none mt-0.5">EDU</span>
        </div>
      );
    }

    if (/\b(police|upprpb|constable|army|bsf|crpf|defence)\b/.test(hay)) {
      return (
        <div className="w-11 h-11 rounded-full bg-gradient-to-br from-blue-900 to-indigo-800 text-amber-300 border-2 border-amber-400 flex items-center justify-center shadow-sm select-none">
          <ShieldCheck className="w-5 h-5 text-amber-300" />
        </div>
      );
    }

    return renderNoticeIcon(msg);
  };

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
    if (visibleCount <= 2) return 'py-3 px-3 sm:py-3.5 sm:px-3.5';
    if (visibleCount === 3) return 'py-2 px-2.5 sm:py-2.5 sm:px-3';
    return 'py-1.5 px-2.5';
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
                  {(hasValidText(slide.title) || hasValidText(slide.subtitle)) && (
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
                      </div>
                    </div>
                  )}
                  {hasValidText(slide.buttonLink) && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        const target = String(slide.buttonLink).trim();
                        if (/^https?:\/\//i.test(target)) {
                          window.open(target, '_blank', 'noopener,noreferrer');
                        } else {
                          navigate(target.startsWith('/') ? target : `/${target}`);
                        }
                      }}
                      className="absolute bottom-5 right-4 md:bottom-7 md:right-7 z-20 inline-flex items-center gap-2 px-4 py-2 md:px-5 md:py-2.5 rounded-full bg-gradient-to-r from-blue-600/90 via-indigo-600/90 to-violet-600/90 hover:brightness-110 backdrop-blur-md text-white text-xs md:text-sm font-black tracking-wide border border-white/35 shadow-xl shadow-blue-950/30 opacity-95 sm:opacity-0 sm:translate-y-2 sm:scale-95 group-hover:opacity-100 group-hover:translate-y-0 group-hover:scale-100 transition-all duration-300 cursor-pointer active:scale-95"
                    >
                      <span>{hasValidText(slide.buttonText) ? slide.buttonText : 'Explore Now'}</span>
                      <ArrowRight className="w-3.5 h-3.5 md:w-4 md:h-4" />
                    </button>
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
          className="lg:w-[40%] min-h-[360px] md:h-[425px] rounded-2xl md:rounded-[28px] p-[1.5px] bg-gradient-to-br from-amber-300/85 via-blue-200/75 to-amber-300/85 dark:from-amber-400/35 dark:via-white/10 dark:to-sky-500/25 shadow-[0_14px_40px_-12px_rgba(15,23,42,0.14)] flex flex-col relative group transition-all duration-500"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onTouchStart={() => setIsTouched(true)}
          onTouchEnd={() => setIsTouched(false)}
        >
          <div className="w-full h-full bg-white/95 dark:bg-slate-900 rounded-[14.5px] md:rounded-[26.5px] flex flex-col relative overflow-hidden flex-1">

            {/* 1. NAVY & GOLD CURVED HEADER BANNER (Matching Screenshot) */}
            <div className="relative shrink-0 bg-gradient-to-r from-[#062466] via-[#0b3b99] to-[#082c75] px-4 py-3 border-b-[2.5px] border-amber-400/90 flex items-center justify-between gap-2 overflow-hidden">
              {/* Subtle highlight sheen */}
              <div className="pointer-events-none absolute -top-6 -left-6 w-32 h-20 rounded-full bg-sky-400/20 blur-xl" />

              <div className="flex items-center gap-2.5 min-w-0 relative z-10">
                <div className="w-9 h-9 rounded-xl bg-white/12 border border-white/20 flex items-center justify-center shrink-0 shadow-inner">
                  <Megaphone className="w-5 h-5 text-amber-300 -rotate-12" strokeWidth={2.2} />
                </div>
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="leading-none">
                    <h3 className="font-black text-base sm:text-lg tracking-tight text-white">
                      Live <span className="text-amber-300">Notices</span>
                    </h3>
                    <div className="h-[2px] w-16 mt-1 rounded-full bg-gradient-to-r from-pink-500 via-amber-400 to-transparent" />
                  </div>
                  <span className="hidden sm:inline-block h-6 w-px bg-white/25 shrink-0" />
                  <p className="hidden sm:block text-[10px] font-semibold text-blue-100/90 leading-tight">
                    Latest Updates<br />&amp; Announcements
                  </p>
                </div>
              </div>

              <div className="relative z-10 w-10 h-10 rounded-xl bg-[#041a4d]/80 border border-white/15 flex items-center justify-center shrink-0 shadow-inner">
                <BellRing className="w-5 h-5 text-amber-300 animate-bounce" strokeWidth={2.2} />
                {totalNotices > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-[#ef4444] text-white text-[10px] font-black min-w-[19px] h-[19px] px-1 flex items-center justify-center rounded-full border-2 border-[#082c75] shadow-sm">
                    {totalNotices}
                  </span>
                )}
              </div>
            </div>

            {/* 2. NOTICE CARDS AREA */}
            <div
              className={`flex-1 flex flex-col gap-2.5 overflow-hidden relative z-10 px-3.5 pt-3 pb-1 transition-all duration-500 ease-out ${getAnimationClasses()}`}
              style={{ transitionDuration: `${settings.animationDuration || 600}ms` }}
            >
              {displayMessages.length > 0 ? (
                displayMessages.map((msg, idx) => {
                  const noticeId = msg._id || msg.id || String(idx);
                  const noticeTitle = msg.title || (msg.text?.includes(':') ? msg.text.split(':')[0] : msg.text) || 'OFFICIAL NOTICE';
                  const descriptionText = msg.description || msg.shortDescription || (msg.text?.includes(':') ? msg.text.split(':')[1] : msg.text) || '';
                  const isPinkVariant = idx % 2 === 0;

                  return (
                    <div
                      key={noticeId}
                      onClick={() => setSelectedNotice(msg)}
                      className={`${getCardHeightClass()} rounded-2xl bg-white dark:bg-slate-800/95 shadow-[0_4px_18px_rgba(15,23,42,0.06)] border border-slate-100 dark:border-slate-700/80 flex items-center gap-3 relative overflow-hidden transition-all duration-300 cursor-pointer hover:shadow-md hover:border-blue-200 dark:hover:border-blue-500/40 group/card`}
                    >
                      {/* Left Colored Accent Strip */}
                      <div
                        className={`absolute left-0 top-0 bottom-0 w-1.5 ${
                          isPinkVariant
                            ? 'bg-gradient-to-b from-pink-500 via-rose-500 to-amber-500'
                            : 'bg-gradient-to-b from-blue-600 via-indigo-600 to-sky-500'
                        }`}
                      />

                      {/* Icon Box */}
                      <div
                        className={`ml-1.5 shrink-0 w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center border ${
                          isPinkVariant
                            ? 'bg-pink-50 dark:bg-pink-500/10 border-pink-100 dark:border-pink-500/20 text-pink-600'
                            : 'bg-blue-50 dark:bg-blue-500/10 border-blue-100 dark:border-blue-500/20 text-blue-600'
                        }`}
                      >
                        {msg.iconType === 'image' && msg.iconImage ? (
                          renderNoticeIcon(msg)
                        ) : (
                          <FileText className="w-5 h-5" />
                        )}
                      </div>

                      {/* Notice Content */}
                      <div className="flex-1 min-w-0 flex flex-col justify-center">
                        <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                          <span className="inline-flex items-center gap-1 bg-rose-500 text-white text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider shadow-2xs">
                            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                            <span>{msg.badge || 'LIVE'}</span>
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider text-white ${
                              isPinkVariant
                                ? 'bg-gradient-to-r from-purple-600 to-fuchsia-600'
                                : 'bg-gradient-to-r from-blue-600 to-indigo-600'
                            }`}
                          >
                            <Star className="w-2.5 h-2.5 fill-white" />
                            <span>{msg.type || 'SPECIAL'}</span>
                          </span>
                        </div>

                        <h4
                          style={{ color: msg.titleColor || undefined }}
                          className={`text-[#0f172a] dark:text-white font-extrabold text-[13px] sm:text-[14px] tracking-tight leading-snug ${
                            visibleCount >= 3 ? 'line-clamp-1' : 'line-clamp-2'
                          }`}
                        >
                          {noticeTitle}
                        </h4>

                        <p
                          style={{ color: msg.descriptionColor || undefined }}
                          className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-300 font-medium line-clamp-1 mt-0.5"
                        >
                          {descriptionText}
                        </p>
                      </div>

                      {/* Right Divider + Circular Arrow Button */}
                      <div className="shrink-0 pl-2.5 border-l border-slate-100 dark:border-slate-700/70 flex items-center justify-center">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedNotice(msg);
                          }}
                          aria-label="View Notice Details"
                          className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full text-white flex items-center justify-center shadow-md transition-transform group-hover/card:scale-105 active:scale-95 cursor-pointer ${
                            isPinkVariant
                              ? 'bg-gradient-to-br from-pink-500 to-orange-500 shadow-pink-500/30'
                              : 'bg-gradient-to-br from-blue-600 to-indigo-600 shadow-blue-500/30'
                          }`}
                        >
                          <ArrowRight className="w-4 h-4" strokeWidth={2.5} />
                        </button>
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
            <div className="mt-auto px-3.5 pb-3.5 pt-2 z-10 flex items-center justify-center gap-2.5">
              {/* Left decorative speed lines */}
              <div className="hidden sm:flex flex-col items-end gap-1 shrink-0 opacity-75">
                <span className="w-6 h-0.5 rounded-full bg-gradient-to-r from-transparent to-purple-500" />
                <span className="w-9 h-0.5 rounded-full bg-gradient-to-r from-transparent to-blue-500" />
                <span className="w-5 h-0.5 rounded-full bg-gradient-to-r from-transparent to-amber-400" />
              </div>

              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="flex-1 py-2.5 px-4 rounded-full font-extrabold text-white text-sm shadow-[0_8px_22px_-6px_rgba(37,99,235,0.45)] flex items-center justify-center gap-2.5 relative overflow-hidden group/btn transition-all hover:scale-[1.015] active:scale-98 cursor-pointer border border-white/30"
                style={{ background: 'linear-gradient(90deg, #0052cc 0%, #2563eb 28%, #10b981 55%, #f59e0b 78%, #ec4899 100%)' }}
              >
                <div className="absolute inset-0 bg-white/15 opacity-0 group-hover/btn:opacity-100 transition-opacity pointer-events-none" />
                <Layers className="w-4 h-4 shrink-0" />
                <span>See All Notices</span>
                <span className="w-5 h-5 rounded-full bg-white text-rose-500 flex items-center justify-center shrink-0 shadow-xs group-hover/btn:translate-x-0.5 transition-transform">
                  <ArrowRight className="w-3 h-3" strokeWidth={3} />
                </span>
              </button>

              {/* Right decorative speed lines */}
              <div className="hidden sm:flex flex-col items-start gap-1 shrink-0 opacity-75">
                <span className="w-6 h-0.5 rounded-full bg-gradient-to-l from-transparent to-pink-500" />
                <span className="w-9 h-0.5 rounded-full bg-gradient-to-l from-transparent to-amber-500" />
                <span className="w-5 h-0.5 rounded-full bg-gradient-to-l from-transparent to-purple-500" />
              </div>
            </div>

          </div>
        </div>

      </div>

      {/* SINGLE NOTICE DETAIL POPUP (Opens on Arrow/Card Click; Click Outside Closes) */}
      {selectedNotice && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-6 text-slate-900 dark:text-white"
          onClick={() => setSelectedNotice(null)}
        >
          <div className="absolute inset-0 bg-slate-900/65 backdrop-blur-sm transition-opacity" />
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl bg-[#fcfdfd] dark:bg-slate-900 rounded-[26px] shadow-2xl flex flex-col max-h-[88vh] overflow-hidden border-2 border-white/80 dark:border-slate-700 animate-in fade-in zoom-in-95 duration-200"
          >
            {/* Header (Navy Blue + Yellow Bottom Accent Line) */}
            <div className="bg-gradient-to-r from-[#062466] via-[#0b3b99] to-[#082c75] px-4 sm:px-6 py-3.5 border-b-[3px] border-amber-400 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-500/40 to-blue-700/60 border border-white/25 flex items-center justify-center shrink-0 text-amber-300 shadow-inner">
                  {renderNoticeIcon(selectedNotice)}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap mb-1">
                    {(Array.isArray(selectedNotice.badges) && selectedNotice.badges.length > 0
                      ? selectedNotice.badges
                      : [selectedNotice.badge || 'LIVE', selectedNotice.type || 'IMPORTANT']
                    ).map((b: string, idx: number) => {
                      const upper = String(b || '').toUpperCase();
                      if (upper === 'LIVE' || idx === 0 && upper === 'LIVE') {
                        return (
                          <span key={b + idx} className="inline-flex items-center gap-1 bg-rose-600 text-white text-[9px] font-black px-2.5 py-0.5 rounded-full uppercase shadow-xs">
                            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                            {upper}
                          </span>
                        );
                      }
                      return (
                        <span key={b + idx} className="bg-[#082a6b] text-amber-300 border border-amber-400/70 text-[9px] font-black px-2.5 py-0.5 rounded-full uppercase">
                          {upper}
                        </span>
                      );
                    })}
                  </div>
                  <p className="text-sm sm:text-base font-black text-white tracking-tight truncate">
                    {selectedNotice.noticeCategory ? `${selectedNotice.noticeCategory} Notice` : 'Official Notice'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="hidden sm:flex items-center gap-2.5 pl-4 border-l border-white/20 text-white/95">
                  <Briefcase className="w-5 h-5 text-blue-200" />
                  <div className="text-left leading-tight">
                    <p className="text-[11px] font-extrabold">{selectedNotice.noticeCategory || 'Official'}</p>
                    <p className="text-[10px] font-semibold text-blue-200">Notification</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedNotice(null)}
                  className="w-8 h-8 bg-white/15 hover:bg-white/25 text-white rounded-full transition-colors cursor-pointer flex items-center justify-center shrink-0"
                  aria-label="Close notice detail"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-4 custom-scroll">
              {/* Highlighted Title Bar */}
              <div className="bg-blue-50/90 dark:bg-blue-950/35 border-l-4 border-amber-400 rounded-r-2xl px-4 py-2.5">
                <h3
                  style={{ color: selectedNotice.titleColor || undefined }}
                  className="text-base sm:text-xl font-black text-slate-900 dark:text-white leading-snug"
                >
                  {selectedNotice.title || (selectedNotice.text?.includes(':') ? selectedNotice.text.split(':')[0] : selectedNotice.text) || 'OFFICIAL NOTICE'}
                </h3>
              </div>

              {/* Description */}
              <p
                style={{ color: selectedNotice.descriptionColor || undefined }}
                className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line"
              >
                {renderHighlightedText(
                  selectedNotice.description ||
                  selectedNotice.shortDescription ||
                  (selectedNotice.text?.includes(':') ? selectedNotice.text.split(':')[1] : selectedNotice.text) ||
                  ''
                )}
              </p>

              {/* 6-Card Key Information & Dates Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {selectedNotice.postName && (
                  <div className="rounded-2xl bg-slate-100/80 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700 px-3.5 py-2.5 flex items-center gap-2.5">
                    <Users className="w-5 h-5 text-indigo-500 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400">Post Name</p>
                      <p className="text-xs font-black text-slate-900 dark:text-white truncate">{selectedNotice.postName}</p>
                    </div>
                  </div>
                )}

                {selectedNotice.totalPosts && (
                  <div className="rounded-2xl bg-amber-50/85 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-700/40 px-3.5 py-2.5 flex items-center gap-2.5">
                    <Briefcase className="w-5 h-5 text-amber-500 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400">Total Posts</p>
                      <p className="text-xs font-black text-slate-900 dark:text-white truncate">{selectedNotice.totalPosts}</p>
                    </div>
                  </div>
                )}

                {selectedNotice.qualification && (
                  <div className="rounded-2xl bg-sky-50/85 dark:bg-sky-950/30 border border-sky-200/70 dark:border-sky-700/40 px-3.5 py-2.5 flex items-center gap-2.5">
                    <GraduationCap className="w-5 h-5 text-blue-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400">Qualification</p>
                      <p className="text-xs font-black text-slate-900 dark:text-white truncate">{selectedNotice.qualification}</p>
                    </div>
                  </div>
                )}

                {selectedNotice.highestQualification && (
                  <div className="rounded-2xl bg-slate-100/80 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700 px-3.5 py-2.5 flex items-center gap-2.5">
                    <Award className="w-5 h-5 text-amber-500 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400">Highest Qualification</p>
                      <p className="text-xs font-black text-slate-900 dark:text-white truncate">{selectedNotice.highestQualification}</p>
                    </div>
                  </div>
                )}

                <div className="rounded-2xl bg-emerald-50/85 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-700/40 px-3.5 py-2.5 flex items-center gap-2.5">
                  <Calendar className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400">Application Start Date</p>
                    <p className="text-xs font-black text-slate-900 dark:text-white truncate">
                      {selectedNotice.startDate
                        ? new Date(selectedNotice.startDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
                        : 'Active Now'}
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-rose-50/85 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-700/40 px-3.5 py-2.5 flex items-center gap-2.5">
                  <Calendar className="w-5 h-5 text-rose-600 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold text-rose-600 dark:text-rose-400">Last Date to Apply</p>
                    <p className="text-xs font-black text-rose-700 dark:text-rose-300 truncate">
                      {selectedNotice.isLifetime
                        ? 'Lifetime Active'
                        : selectedNotice.expiryDate
                          ? new Date(selectedNotice.expiryDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
                          : 'Active Broadcast'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Bottom Centered Action CTA */}
              {selectedNotice.actionUrl && (
                <div className="pt-2 flex items-center gap-3">
                  <span className="hidden sm:block flex-1 h-px bg-blue-200/70 dark:bg-slate-700" />
                  <button
                    type="button"
                    onClick={() => {
                      const url = String(selectedNotice.actionUrl).trim();
                      setSelectedNotice(null);
                      if (/^https?:\/\//i.test(url)) {
                        window.open(url, '_blank', 'noopener,noreferrer');
                      } else {
                        navigate(url.startsWith('/') ? url : `/${url}`);
                      }
                    }}
                    className={`px-6 py-3 rounded-full text-white font-black text-xs sm:text-sm tracking-wide shadow-lg shadow-blue-600/25 hover:brightness-105 transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      selectedNotice.actionButtonStyle === 'gradient'
                        ? ''
                        : 'bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600'
                    }`}
                    style={
                      selectedNotice.actionButtonStyle === 'gradient'
                        ? { background: 'linear-gradient(90deg, #06b6d4 0%, #2563eb 40%, #7c3aed 80%, #ec4899 100%)' }
                        : undefined
                    }
                  >
                    <Link2 className="w-4 h-4" />
                    <span>{selectedNotice.actionText || 'For More Details, Visit Official Website'}</span>
                    <ExternalLink className="w-4 h-4" />
                  </button>
                  <span className="hidden sm:block flex-1 h-px bg-blue-200/70 dark:bg-slate-700" />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ALL NOTICES MODAL (FULL VIEW WITH EXPANDABLE ACCORDION CARDS) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 text-slate-900 dark:text-white">
          <div
            className="absolute inset-0 bg-slate-900/65 backdrop-blur-sm transition-opacity"
            onClick={() => setIsModalOpen(false)}
          />
          <div className="relative w-full max-w-3xl bg-[#eef4fc] dark:bg-slate-900 rounded-[28px] shadow-2xl flex flex-col max-h-[88vh] overflow-hidden border-2 border-white/80 dark:border-slate-700 animate-in fade-in zoom-in-95 duration-300">

            {/* Deep Navy Blue Header (Matching Screenshot) */}
            <div className="bg-gradient-to-r from-[#062466] via-[#0b3b99] to-[#082c75] px-5 py-3.5 text-white flex items-center justify-between gap-3 shrink-0 shadow-md">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                  <Megaphone className="w-5 h-5 text-white" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-black text-lg sm:text-xl tracking-tight leading-none">Active Notices</h3>
                    <span className="bg-rose-600 text-white text-[9px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider shadow-xs">
                      LIVE
                    </span>
                  </div>
                  <p className="text-[11px] font-semibold text-blue-100/90 mt-1 truncate">
                    {totalNotices} Official Notification{totalNotices !== 1 ? 's' : ''} Currently Live
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-3.5 py-1.5 bg-white hover:bg-blue-50 text-slate-800 rounded-full text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 shadow-sm"
                aria-label="Close modal"
              >
                <span>Close</span>
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Modal Content - Accordion Cards */}
            <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 flex flex-col gap-3 custom-scroll">
              {allActiveMessages.length > 0 ? (
                allActiveMessages.map((msg, idx) => {
                  const cardKey = String(msg._id || msg.id || idx);
                  const isExpanded = expandedNotices[cardKey] !== undefined ? expandedNotices[cardKey] : idx === 0;
                  const noticeTitle = msg.title || (msg.text?.includes(':') ? msg.text.split(':')[0] : msg.text) || 'OFFICIAL NOTICE';
                  const descriptionText = msg.description || msg.shortDescription || (msg.text?.includes(':') ? msg.text.split(':')[1] : msg.text) || '';
                  const badgesToShow: string[] = Array.isArray(msg.badges) && msg.badges.length > 0
                    ? msg.badges
                    : [msg.badge || 'LIVE', msg.type || 'SPECIAL'];

                  return (
                    <div
                      key={cardKey}
                      className={`rounded-2xl bg-white dark:bg-slate-800 shadow-[0_4px_18px_rgba(15,23,42,0.06)] border transition-all shrink-0 overflow-hidden ${
                        isExpanded
                          ? 'border-blue-300 dark:border-blue-500/40'
                          : 'border-slate-200/80 dark:border-slate-700/80 hover:border-blue-200'
                      }`}
                    >
                      {/* Top Card Summary Header */}
                      <div className="p-3.5 sm:p-4 flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <div className="shrink-0 w-11 h-11 rounded-full bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center">
                            {renderOfficialNoticeEmblem(msg)}
                          </div>

                          <div className="min-w-0 flex-1">
                            <h4
                              style={{ color: msg.titleColor || undefined }}
                              className="text-slate-900 dark:text-white font-black text-sm sm:text-[15px] leading-snug"
                            >
                              {noticeTitle}
                            </h4>

                            <div className="flex items-center gap-1.5 flex-wrap mt-1">
                              {badgesToShow.map((b: string, bIdx: number) => {
                                const upper = String(b || '').toUpperCase();
                                const badgeCls =
                                  upper === 'LIVE' ? 'bg-rose-600 text-white' :
                                  upper === 'SPECIAL' ? 'bg-purple-600 text-white' :
                                  upper === 'IMPORTANT' ? 'bg-amber-500 text-slate-950' :
                                  upper === 'ALERT' ? 'bg-red-600 text-white' :
                                  upper === 'SCHEME' ? 'bg-blue-600 text-white' :
                                  'bg-indigo-600 text-white';
                                return (
                                  <span key={b + bIdx} className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider ${badgeCls}`}>
                                    {upper}
                                  </span>
                                );
                              })}
                              {msg.totalPosts && (
                                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                                  | {msg.totalPosts} Posts
                                </span>
                              )}
                              {msg.noticeCategory && (
                                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                                  | {msg.noticeCategory}
                                </span>
                              )}
                            </div>

                            {!isExpanded && (
                              <p
                                style={{ color: msg.descriptionColor || undefined }}
                                className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate mt-1.5"
                              >
                                {msg.shortDescription || descriptionText}
                              </p>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setExpandedNotices((prev) => ({ ...prev, [cardKey]: !isExpanded }))}
                          className={`shrink-0 px-3 py-1.5 rounded-xl text-[11px] font-extrabold flex items-center gap-1 transition-all cursor-pointer ${
                            isExpanded
                              ? 'bg-blue-600 text-white shadow-sm hover:bg-blue-700'
                              : 'bg-slate-50 dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600 hover:bg-blue-50 hover:text-blue-700'
                          }`}
                        >
                          <span>{isExpanded ? 'Hide Details' : 'View Details'}</span>
                          {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        </button>
                      </div>

                      {/* Expanded Details Body */}
                      {isExpanded && (
                        <div className="px-3.5 sm:px-4 pb-4 pt-0 space-y-3 animate-in fade-in duration-200">
                          <div className="rounded-xl bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-700 p-3">
                            <p
                              style={{ color: msg.descriptionColor || undefined }}
                              className="text-xs font-medium text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line"
                            >
                              {renderHighlightedText(descriptionText)}
                            </p>
                          </div>

                          {(msg.postName || msg.totalPosts || msg.qualification || msg.highestQualification) && (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              {msg.postName && (
                                <div className="rounded-xl bg-slate-100/80 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-700 p-2.5 flex items-center gap-2">
                                  <Users className="w-4 h-4 text-blue-600 shrink-0" />
                                  <div className="min-w-0">
                                    <p className="text-[9px] font-bold text-slate-500">Post</p>
                                    <p className="text-[11px] font-black text-slate-900 dark:text-white truncate">{msg.postName}</p>
                                  </div>
                                </div>
                              )}
                              {msg.totalPosts && (
                                <div className="rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-700/40 p-2.5 flex items-center gap-2">
                                  <Briefcase className="w-4 h-4 text-amber-500 shrink-0" />
                                  <div className="min-w-0">
                                    <p className="text-[9px] font-bold text-slate-500">Total Posts</p>
                                    <p className="text-[11px] font-black text-slate-900 dark:text-white truncate">{msg.totalPosts}</p>
                                  </div>
                                </div>
                              )}
                              {msg.qualification && (
                                <div className="rounded-xl bg-sky-50/90 dark:bg-sky-950/30 border border-sky-200/60 dark:border-sky-700/40 p-2.5 flex items-center gap-2">
                                  <GraduationCap className="w-4 h-4 text-blue-600 shrink-0" />
                                  <div className="min-w-0">
                                    <p className="text-[9px] font-bold text-slate-500">Qualification</p>
                                    <p className="text-[11px] font-black text-slate-900 dark:text-white truncate">{msg.qualification}</p>
                                  </div>
                                </div>
                              )}
                              {msg.highestQualification && (
                                <div className="rounded-xl bg-slate-100/80 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-700 p-2.5 flex items-center gap-2">
                                  <Award className="w-4 h-4 text-amber-500 shrink-0" />
                                  <div className="min-w-0">
                                    <p className="text-[9px] font-bold text-slate-500">Highest Qual.</p>
                                    <p className="text-[11px] font-black text-slate-900 dark:text-white truncate">{msg.highestQualification}</p>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                            <div className="rounded-xl bg-emerald-50/90 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-700/40 px-3 py-2 flex items-center gap-2">
                              <Calendar className="w-4 h-4 text-emerald-600 shrink-0" />
                              <div className="min-w-0">
                                <p className="text-[9px] font-bold text-slate-500">Application Start</p>
                                <p className="text-[11px] font-black text-slate-900 dark:text-white truncate">
                                  {msg.startDate
                                    ? new Date(msg.startDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
                                    : 'Active Now'}
                                </p>
                              </div>
                            </div>

                            <div className="rounded-xl bg-rose-50/90 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-700/40 px-3 py-2 flex items-center gap-2">
                              <Calendar className="w-4 h-4 text-rose-600 shrink-0" />
                              <div className="min-w-0">
                                <p className="text-[9px] font-bold text-rose-600">Last Date to Apply</p>
                                <p className="text-[11px] font-black text-rose-700 dark:text-rose-300 truncate">
                                  {msg.isLifetime
                                    ? 'Lifetime Active'
                                    : msg.expiryDate
                                      ? new Date(msg.expiryDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
                                      : 'Active'}
                                </p>
                              </div>
                            </div>

                            {msg.actionUrl ? (
                              <button
                                type="button"
                                onClick={() => {
                                  const url = String(msg.actionUrl).trim();
                                  setIsModalOpen(false);
                                  if (/^https?:\/\//i.test(url)) {
                                    window.open(url, '_blank', 'noopener,noreferrer');
                                  } else {
                                    navigate(url.startsWith('/') ? url : `/${url}`);
                                  }
                                }}
                                className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:brightness-105 text-white font-black text-[11px] flex items-center justify-center gap-1.5 shadow-md shadow-blue-600/20 cursor-pointer"
                              >
                                <Link2 className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{msg.actionText || 'View Full Details'}</span>
                                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                              </button>
                            ) : (
                              <div className="text-[11px] font-bold text-slate-400 text-center">Official Broadcast</div>
                            )}
                          </div>
                        </div>
                      )}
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
          </div>
        </div>
      )}
    </section>
  );
};
