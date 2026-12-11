import React, { useState, useEffect } from 'react';
import {
  Phone,
  MapPin,
  Code,
  Smartphone,
  BarChart3,
  Cpu,
  Briefcase,
  Layers,
  X,
  Send,
  CheckCircle2,
  Loader2,
  User,
  Target,
  Eye,
  Users,
  Trophy,
  Award,
  Rocket,
  Video,
  Check
} from 'lucide-react';
import api, { getMediaUrl } from '../src/api/axios';
import { AboutContent, Enquiry } from '../types';

let cachedAboutData: AboutContent | null = null;
let cachedHappyCustomers: number | null = null;

interface AboutUsProps {
  content?: AboutContent;
  onSendEnquiry: (enquiry: Omit<Enquiry, 'id' | 'timestamp' | 'isRead' | 'status'>) => Promise<boolean>;
}

const EXPERTISE_THEMES = [
  { icon: Code, boxBg: 'bg-blue-50 dark:bg-blue-500/15', iconColor: 'text-blue-600 dark:text-sky-400' },
  { icon: Smartphone, boxBg: 'bg-emerald-50 dark:bg-emerald-500/15', iconColor: 'text-emerald-600 dark:text-emerald-400' },
  { icon: BarChart3, boxBg: 'bg-purple-50 dark:bg-purple-500/15', iconColor: 'text-purple-600 dark:text-purple-400' },
  { icon: Cpu, boxBg: 'bg-amber-50 dark:bg-amber-500/15', iconColor: 'text-amber-600 dark:text-amber-400' },
  { icon: Briefcase, boxBg: 'bg-rose-50 dark:bg-rose-500/15', iconColor: 'text-rose-600 dark:text-rose-400' },
  { icon: Video, boxBg: 'bg-indigo-50 dark:bg-indigo-500/15', iconColor: 'text-indigo-600 dark:text-indigo-400' }
];

const getExpertiseStyle = (title: string, idx: number) => {
  const lower = title.toLowerCase();
  if (lower.includes('web')) return EXPERTISE_THEMES[0];
  if (lower.includes('app') || lower.includes('mobile')) return EXPERTISE_THEMES[1];
  if (lower.includes('analy') || lower.includes('data')) return EXPERTISE_THEMES[2];
  if (lower.includes('ai') || lower.includes('ml')) return EXPERTISE_THEMES[3];
  if (lower.includes('portfolio')) return EXPERTISE_THEMES[4];
  if (lower.includes('video') || lower.includes('edit')) return EXPERTISE_THEMES[5];
  return EXPERTISE_THEMES[idx % EXPERTISE_THEMES.length];
};

export const AboutUs: React.FC<AboutUsProps> = ({ content, onSendEnquiry }) => {
  const [showEnquiryModal, setShowEnquiryModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
    email: '',
    message: ''
  });
  const [fetchedContent, setFetchedContent] = useState<AboutContent | null>(cachedAboutData);
  const [happyCount, setHappyCount] = useState<number | null>(cachedHappyCustomers);

  useEffect(() => {
    let isMounted = true;
    Promise.allSettled([api.get('/about'), api.get('/stats/public')])
      .then(([aboutRes, statsRes]) => {
        if (!isMounted) return;
        if (aboutRes.status === 'fulfilled' && aboutRes.value?.data?.data) {
          cachedAboutData = aboutRes.value.data.data;
          setFetchedContent(aboutRes.value.data.data);
        }
        if (statsRes.status === 'fulfilled' && statsRes.value?.data?.data?.display?.happyCustomers) {
          const val = Number(statsRes.value.data.data.display.happyCustomers);
          if (val > 0) {
            cachedHappyCustomers = val;
            setHappyCount(val);
          }
        }
      })
      .catch(console.error);
    return () => {
      isMounted = false;
    };
  }, []);

  const defaultContent: AboutContent = {
    title: 'Pawan Gautam',
    subtitle: 'Full-Stack Developer & Tech Innovator',
    description:
      'I am a passionate developer and technology enthusiast dedicated to building high-quality, impactful digital solutions. With a strong foundation in modern web and mobile technologies, I help businesses and individuals achieve their goals through innovation and expertise.',
    missionTitle: 'Our Mission',
    mission:
      'To bridge the gap between community and technology through transparent, rapid, and authorized digital service delivery.',
    visionTitle: 'Our Vision',
    vision:
      "To be Delhi's most trusted digital gateway, recognized for absolute security and unmatched community empowerment.",
    experience: 'Over 12 Years of Professional Integrity',
    imageUrl:
      'https://img.freepik.com/free-photo/handsome-young-man-with-new-hairstyle-wearing-blue-shirt-feeling-confident-isolated-white-background_176532-8097.jpg',
    address: 'Mangolpuri, Delhi',
    phone: '9911423881',
    expertise: [
      'Web Development',
      'App Development',
      'Data Analytics',
      'AI / Machine Learning',
      'Portfolio Solutions',
      'Video Editing'
    ],
    isVisible: true
  };

  const activeContent = fetchedContent || content || defaultContent;

  if (activeContent.isVisible === false) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const mobileRegex = /^[6-9]\d{9}$/;
    if (!mobileRegex.test(formData.mobile)) {
      setError('Please enter a valid 10-digit mobile number starting with 6-9.');
      return;
    }

    if (formData.name.trim().length < 2) {
      setError('Please enter a valid name.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    setIsSubmitting(true);
    try {
      const success = await onSendEnquiry(formData);
      if (success) {
        setIsSuccess(true);
        setFormData({ name: '', mobile: '', email: '', message: '' });
        setTimeout(() => {
          setIsSuccess(false);
          setShowEnquiryModal(false);
        }, 3000);
      } else {
        setError('Something went wrong. Please try again.');
      }
    } catch {
      setError('Failed to submit enquiry.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const expertiseList =
    activeContent.expertise && activeContent.expertise.length > 0
      ? activeContent.expertise
      : defaultContent.expertise || [];

  return (
    <div
      className="relative min-h-screen py-6 md:py-10 px-3 sm:px-6 lg:px-8 flex items-center justify-center overflow-hidden transition-colors duration-500"
      style={{ backgroundColor: 'var(--app-bg)' }}
    >
      {/* Subtle Ambient Background Aura */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-blue-300/20 dark:bg-blue-600/10 blur-3xl" />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-amber-200/25 dark:bg-emerald-500/10 blur-3xl" />
      </div>

      <div className="relative z-10 max-w-6xl w-full rounded-3xl bg-white dark:bg-slate-900 shadow-[0_20px_60px_-15px_rgba(15,23,42,0.12)] border border-slate-200/80 dark:border-white/10 overflow-hidden flex flex-col lg:flex-row">
        {/* ── LEFT COLUMN: Profile, Info, CTA & Mini Stats ── */}
        <div className="lg:w-[34%] relative overflow-hidden p-6 sm:p-7 flex flex-col items-center text-center border-b lg:border-b-0 lg:border-r border-slate-200/70 dark:border-white/10 bg-gradient-to-b from-blue-50/70 via-slate-50/50 to-white dark:from-slate-800/70 dark:via-slate-900 dark:to-slate-900">
          {/* Soft pastel corner highlights */}
          <div className="pointer-events-none absolute -top-10 -right-10 w-44 h-44 rounded-full bg-rose-200/30 dark:bg-blue-500/10 blur-2xl" />
          <div className="pointer-events-none absolute -top-8 -left-8 w-40 h-40 rounded-full bg-sky-200/35 dark:bg-sky-500/10 blur-2xl" />

          {/* Circular Profile Photo with Rainbow Ring & Verified Check Badge */}
          <div className="relative mb-4 group cursor-pointer z-10">
            <div
              className="p-[3.5px] rounded-full transition-all duration-500 shadow-lg group-hover:scale-[1.02] group-hover:shadow-[0_12px_28px_rgba(37,99,235,0.28)]"
              style={{
                background:
                  'conic-gradient(from 45deg, #2563eb 0deg, #10b981 95deg, #f59e0b 195deg, #ec4899 285deg, #2563eb 360deg)'
              }}
            >
              <div
                onContextMenu={(e) => e.preventDefault()}
                style={{ WebkitTouchCallout: 'none', WebkitUserSelect: 'none', userSelect: 'none' }}
                className="relative w-36 h-36 sm:w-44 sm:h-44 rounded-full border-[3px] border-white dark:border-slate-900 overflow-hidden bg-slate-100 dark:bg-slate-800 select-none"
              >
                <img
                  src={getMediaUrl(activeContent.imageUrl) || defaultContent.imageUrl}
                  alt={activeContent.title}
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 pointer-events-none select-none"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = defaultContent.imageUrl;
                  }}
                />
                <div
                  aria-hidden="true"
                  onContextMenu={(e) => e.preventDefault()}
                  className="absolute inset-0 z-10"
                />
              </div>
            </div>

            {/* Verified Blue Checkmark Badge */}
            <div
              title="Verified Official Admin"
              className="absolute bottom-1.5 right-2 w-8 h-8 rounded-full bg-[#1d64f2] text-white border-[2.5px] border-white dark:border-slate-900 flex items-center justify-center shadow-md"
            >
              <Check className="w-4 h-4 stroke-[3]" />
            </div>
          </div>

          {/* Name & Soft Website-Matched Role Pill */}
          <h1 className="relative z-10 text-2xl sm:text-[26px] font-black text-[#031338] dark:text-white tracking-tight leading-tight">
            {activeContent.title}
          </h1>

          <div className="relative z-10 mt-2 mb-5 inline-flex items-center px-3.5 py-1 rounded-full bg-blue-50/90 dark:bg-blue-500/15 border border-blue-200/80 dark:border-blue-400/25 shadow-xs">
            <span className="text-[11px] font-extrabold text-[#003380] dark:text-sky-300 tracking-wide">
              {activeContent.subtitle}
            </span>
          </div>

          {/* 3 Clean Info Cards */}
          <div className="relative z-10 w-full space-y-2.5 mb-5">
            <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200/70 dark:border-white/10 shadow-xs">
              <span className="w-7 h-7 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-500 flex items-center justify-center shrink-0">
                <MapPin className="w-3.5 h-3.5" />
              </span>
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">
                {activeContent.address || defaultContent.address}
              </span>
            </div>

            <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200/70 dark:border-white/10 shadow-xs">
              <span className="w-7 h-7 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Phone className="w-3.5 h-3.5" />
              </span>
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">
                {activeContent.phone || defaultContent.phone}
              </span>
            </div>

            <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200/70 dark:border-white/10 shadow-xs text-left">
              <span className="w-7 h-7 rounded-full bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                <Briefcase className="w-3.5 h-3.5" />
              </span>
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200 leading-snug">
                {activeContent.experience || defaultContent.experience}
              </span>
            </div>
          </div>

          {/* Soft Classy Get In Touch Button (Toned down to match website theme) */}
          <button
            type="button"
            onClick={() => setShowEnquiryModal(true)}
            className="relative z-10 w-full py-3 rounded-full bg-gradient-to-r from-[#003380] to-[#1d64f2] dark:from-emerald-600 dark:to-teal-500 text-white font-extrabold text-xs sm:text-sm tracking-wide shadow-[0_8px_22px_-6px_rgba(29,100,242,0.45)] hover:opacity-95 hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Get In Touch</span>
            <Send className="w-3.5 h-3.5" />
          </button>

          {/* 3 Mini Stat Cards Below CTA */}
          <div className="relative z-10 grid grid-cols-3 gap-2 w-full mt-4">
            <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200/70 dark:border-white/10 shadow-xs flex flex-col items-center">
              <span className="w-6 h-6 rounded-lg bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-sky-400 flex items-center justify-center mb-1">
                <Code className="w-3.5 h-3.5" />
              </span>
              <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-none">12+</p>
              <p className="text-[9px] font-bold text-slate-500 dark:text-slate-400 mt-1 leading-tight">
                Years Experience
              </p>
            </div>

            <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200/70 dark:border-white/10 shadow-xs flex flex-col items-center">
              <span className="w-6 h-6 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-1">
                <Users className="w-3.5 h-3.5" />
              </span>
              <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-none">
                {happyCount && happyCount >= 100 ? `${happyCount.toLocaleString('en-IN')}+` : '1000+'}
              </p>
              <p className="text-[9px] font-bold text-slate-500 dark:text-slate-400 mt-1 leading-tight">
                Happy Customers
              </p>
            </div>

            <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200/70 dark:border-white/10 shadow-xs flex flex-col items-center">
              <span className="w-6 h-6 rounded-lg bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-1">
                <Trophy className="w-3.5 h-3.5" />
              </span>
              <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-none">50+</p>
              <p className="text-[9px] font-bold text-slate-500 dark:text-slate-400 mt-1 leading-tight">
                Digital Solutions
              </p>
            </div>
          </div>
        </div>

        {/* ── RIGHT COLUMN: About Me, Mission/Vision, Expertise & Commitment ── */}
        <div className="lg:w-[66%] p-5 sm:p-8 flex flex-col justify-between gap-6">
          {/* Top Header Row: About Me + Top-Right About Us Pill */}
          <div>
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <div className="flex items-center gap-2">
                  <User className="w-5 h-5 text-rose-500 dark:text-sky-400" />
                  <h2 className="text-xl sm:text-2xl font-black text-[#031338] dark:text-white tracking-tight">
                    About Me
                  </h2>
                </div>
                <div className="w-14 h-[2.5px] rounded-full bg-gradient-to-r from-rose-500 via-amber-400 to-blue-500 mt-1.5" />
              </div>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-500/15 border border-blue-200/80 dark:border-blue-400/25 text-[#003380] dark:text-sky-300 text-[11px] font-extrabold shadow-xs shrink-0">
                <Rocket className="w-3.5 h-3.5 text-[#1d64f2] dark:text-sky-400" />
                <span>About Us</span>
              </span>
            </div>

            <p className="text-slate-600 dark:text-slate-300 font-medium text-xs sm:text-sm leading-relaxed">
              {activeContent.description}
            </p>
          </div>

          {/* Mission & Vision 2-Column Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-blue-50/90 to-sky-50/50 dark:from-blue-950/40 dark:to-slate-800/50 border border-blue-200/70 dark:border-blue-500/25 border-l-4 border-l-blue-600 dark:border-l-sky-400">
              <div className="flex items-center gap-2 mb-2">
                <span className="w-7 h-7 rounded-full bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-sky-400 flex items-center justify-center shrink-0">
                  <Target className="w-4 h-4" />
                </span>
                <h3 className="font-black text-sm text-[#031338] dark:text-blue-100">
                  {activeContent.missionTitle || 'Our Mission'}
                </h3>
              </div>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
                {activeContent.mission}
              </p>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-emerald-50/90 to-teal-50/50 dark:from-emerald-950/40 dark:to-slate-800/50 border border-emerald-200/70 dark:border-emerald-500/25 border-l-4 border-l-emerald-600 dark:border-l-emerald-400">
              <div className="flex items-center gap-2 mb-2">
                <span className="w-7 h-7 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Eye className="w-4 h-4" />
                </span>
                <h3 className="font-black text-sm text-[#031338] dark:text-emerald-100">
                  {activeContent.visionTitle || 'Our Vision'}
                </h3>
              </div>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
                {activeContent.vision}
              </p>
            </div>
          </div>

          {/* My Expertise Section */}
          <div>
            <div className="mb-3.5">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-rose-500 dark:text-sky-400" />
                <h2 className="text-lg sm:text-xl font-black text-[#031338] dark:text-white tracking-tight">
                  My Expertise
                </h2>
              </div>
              <div className="w-14 h-[2.5px] rounded-full bg-gradient-to-r from-rose-500 via-amber-400 to-blue-500 mt-1" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
              {expertiseList.map((ext, i) => {
                const style = getExpertiseStyle(ext, i);
                const Icon = style.icon;
                return (
                  <div
                    key={i}
                    className="flex items-center gap-3 p-2.5 sm:p-3 bg-slate-50/70 dark:bg-slate-800/60 rounded-xl border border-slate-200/70 dark:border-white/10 hover:border-blue-300 dark:hover:border-sky-500/40 hover:bg-white dark:hover:bg-slate-800 transition-all shadow-2xs"
                  >
                    <span className={`w-8 h-8 rounded-lg ${style.boxBg} ${style.iconColor} flex items-center justify-center shrink-0`}>
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200 truncate">
                      {ext}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Our Commitment Gold Banner */}
          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-amber-50/90 via-orange-50/35 to-amber-100/70 dark:from-amber-500/10 dark:via-slate-800/70 dark:to-amber-500/10 border border-amber-200/70 dark:border-amber-400/20 flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-md shadow-amber-500/25 shrink-0">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-[#031338] dark:text-white">
                Our Commitment
              </h3>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300 leading-relaxed mt-0.5">
                To deliver reliable, secure and user-friendly digital solutions with a focus on community service, innovation and long-term trust.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Compact Enquiry Modal */}
      {showEnquiryModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-8 w-full max-w-md shadow-2xl border border-slate-100 dark:border-white/10 relative overflow-hidden animate-in zoom-in-95 duration-300">
            <button
              onClick={() => setShowEnquiryModal(false)}
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
            >
              <X className="w-5 h-5 text-slate-400" />
            </button>

            {isSuccess ? (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
                </div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white">Received!</h3>
                <p className="text-sm text-slate-500 font-medium mt-2">We will contact you shortly.</p>
              </div>
            ) : (
              <>
                <div className="text-center mb-6">
                  <h3 className="text-2xl font-black text-slate-900 dark:text-white">Get In Touch</h3>
                  <p className="text-xs font-bold text-slate-400 mt-1 uppercase tracking-wide">Start your digital journey</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  {error && (
                    <p className="text-xs font-bold text-red-500 text-center bg-red-50 dark:bg-red-500/10 p-2 rounded-lg">
                      {error}
                    </p>
                  )}

                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-400">Name</label>
                    <input
                      required
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800 border-none outline-none text-sm font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand dark:focus:ring-emerald-500"
                      placeholder="Your Name"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase text-slate-400">Mobile</label>
                      <input
                        required
                        type="tel"
                        maxLength={10}
                        value={formData.mobile}
                        onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800 border-none outline-none text-sm font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand dark:focus:ring-emerald-500"
                        placeholder="9876543210"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase text-slate-400">Email *</label>
                      <input
                        required
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800 border-none outline-none text-sm font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand dark:focus:ring-emerald-500"
                        placeholder="you@email.com"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-400">Message</label>
                    <textarea
                      rows={3}
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800 border-none outline-none text-sm font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand dark:focus:ring-emerald-500 resize-none"
                      placeholder="How can we help?"
                    />
                  </div>

                  <button
                    disabled={isSubmitting}
                    type="submit"
                    className="w-full py-3 bg-brand dark:bg-emerald-600 text-white rounded-xl font-black text-sm uppercase tracking-widest hover:opacity-90 shadow-lg active:scale-95 transition-all flex items-center justify-center gap-2"
                  >
                    {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Send Request'}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
