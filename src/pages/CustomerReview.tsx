import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import api from '../api/axios';
import {
  Star,
  CheckCircle2,
  Camera,
  X,
  Send,
  ShieldCheck,
  Sparkles,
  Globe,
  Lock,
  ArrowLeft,
  ArrowRight,
  AlertCircle
} from 'lucide-react';

interface FeedbackQuestion {
  id: string;
  label: string;
  type: 'chips' | 'text' | 'rating';
  options?: string[];
  required?: boolean;
  placeholder?: string;
}

interface FeedbackFormConfig {
  title: string;
  subtitle: string;
  questions: FeedbackQuestion[];
  allowPhotoUpload: boolean;
  askWebsitePermission: boolean;
  link?: {
    token: string;
    label: string;
    prefillName?: string;
    prefillService?: string;
  } | null;
}

const RATING_LABELS: Record<number, { text: string; color: string }> = {
  1: { text: 'Bahut Kharab (Needs Improvement)', color: 'text-rose-500' },
  2: { text: 'Theek Nahi Laga (Fair)', color: 'text-orange-500' },
  3: { text: 'Theek-Thaak (Good)', color: 'text-amber-500' },
  4: { text: 'Bahut Accha (Very Good)', color: 'text-blue-600 dark:text-sky-400' },
  5: { text: 'Shandaar Experience! (Excellent)', color: 'text-emerald-600 dark:text-emerald-400' }
};

export const CustomerReview: React.FC = () => {
  const { token } = useParams<{ token?: string }>();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [linkError, setLinkError] = useState('');
  const [formConfig, setFormConfig] = useState<FeedbackFormConfig | null>(null);

  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showOnWebsite, setShowOnWebsite] = useState<boolean>(true);
  const [customerName, setCustomerName] = useState('');
  const [customerRole, setCustomerRole] = useState('');
  const [remark, setRemark] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedResult, setSubmittedResult] = useState<{ status: string; message: string } | null>(null);

  useEffect(() => {
    let active = true;
    const loadForm = async () => {
      setLoading(true);
      setLinkError('');
      try {
        const endpoint = token ? `/feedback/form/${encodeURIComponent(token)}` : '/feedback/form';
        const res = await api.get(endpoint);
        if (!active) return;
        const cfg: FeedbackFormConfig = res.data?.data;
        setFormConfig(cfg);
        if (cfg?.link?.prefillName) {
          setCustomerName(cfg.link.prefillName);
        }
        if (cfg?.link?.prefillService) {
          setAnswers((prev) => ({ ...prev, service_used: cfg.link?.prefillService || '' }));
          setCustomerRole(`${cfg.link.prefillService} Customer`);
        }
        if (cfg && cfg.askWebsitePermission === false) {
          setShowOnWebsite(false);
        }
      } catch (err: any) {
        if (!active) return;
        setLinkError(err?.response?.data?.message || 'Unable to load review form.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadForm();
    return () => {
      active = false;
    };
  }, [token]);

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setSubmitError('Photo size must be under 5MB.');
      return;
    }
    setSubmitError('');
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setPhotoPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleAnswerChange = (qId: string, val: string) => {
    setAnswers((prev) => ({ ...prev, [qId]: val }));
    if (qId === 'service_used' && !customerRole.trim()) {
      setCustomerRole(val === 'Other' ? 'Customer' : `${val} Customer`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formConfig) return;
    setSubmitError('');

    for (const q of formConfig.questions) {
      if (q.required && !String(answers[q.id] || '').trim()) {
        setSubmitError(`Please answer: "${q.label}"`);
        return;
      }
    }

    if (showOnWebsite) {
      if (!customerName.trim()) {
        setSubmitError('Website par dikhane ke liye kripya apna naam darj karein.');
        return;
      }
      if (!remark.trim()) {
        setSubmitError('Kripya apna review / experience likhein jo aapne kaam karwaya.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const formattedAnswers = formConfig.questions.map((q) => ({
        questionId: q.id,
        label: q.label,
        answer: answers[q.id] || ''
      }));

      const fd = new FormData();
      fd.append('rating', String(rating));
      fd.append('answers', JSON.stringify(formattedAnswers));
      fd.append('showOnWebsite', String(showOnWebsite));
      fd.append('customerName', customerName.trim() || 'Verified Customer');
      fd.append('customerRole', customerRole.trim() || 'Customer');
      fd.append('remark', remark.trim());
      if (token) fd.append('token', token);
      if (photoFile) fd.append('photo', photoFile);

      const res = await api.post('/feedback/submit', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setSubmittedResult({
        status: res.data?.data?.status || 'private',
        message: res.data?.message || 'Thank you for your valuable feedback!'
      });
    } catch (err: any) {
      setSubmitError(err?.response?.data?.message || 'Submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center px-4">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
            Loading Feedback Form...
          </p>
        </div>
      </div>
    );
  }

  if (linkError || !formConfig) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-white/10 p-8 text-center shadow-xl">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white">Link Inactive or Invalid</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
            {linkError || 'This review link is no longer active.'}
          </p>
          <button
            onClick={() => navigate('/')}
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold uppercase tracking-wider hover:bg-blue-700 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </button>
        </div>
      </div>
    );
  }

  if (submittedResult) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4 py-10 bg-gradient-to-b from-blue-50/70 via-slate-50 to-white dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="max-w-lg w-full bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-white/10 p-7 sm:p-9 text-center shadow-2xl relative overflow-hidden"
        >
          <div className="absolute -top-16 -right-16 w-40 h-40 rounded-full bg-blue-500/10 blur-2xl pointer-events-none" />
          <div className="absolute -bottom-16 -left-16 w-40 h-40 rounded-full bg-emerald-500/10 blur-2xl pointer-events-none" />

          <motion.div
            initial={{ scale: 0, rotate: -20 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.1 }}
            className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-4 shadow-sm"
          >
            <CheckCircle2 className="w-9 h-9" />
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.35 }}
            className="text-2xl font-black text-slate-900 dark:text-white tracking-tight"
          >
            Thank You{customerName ? `, ${customerName}` : ''}!
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.28, duration: 0.35 }}
            className="text-sm font-medium text-slate-600 dark:text-slate-300 mt-2 leading-relaxed"
          >
            {submittedResult.message}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.35, duration: 0.3 }}
            className="mt-4 p-3 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 flex items-center justify-center gap-1.5"
          >
            {[...Array(5)].map((_, idx) => (
              <Star
                key={idx}
                className={`w-5 h-5 ${
                  idx < rating ? 'text-amber-400 fill-amber-400' : 'text-slate-300 dark:text-slate-700'
                }`}
              />
            ))}
          </motion.div>

          {submittedResult.status === 'published' && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.42 }}
              className="mt-3 text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              <span>Aapka review website ke Testimonials section par live ho gaya hai!</span>
            </motion.p>
          )}

          {/* Animated Website Visit Reveal Card */}
          <motion.div
            initial={{ opacity: 0, y: 18, clipPath: 'inset(0 0 100% 0 round 16px)' }}
            animate={{ opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0 round 16px)' }}
            transition={{ delay: 0.48, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="mt-6 p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-blue-50 via-indigo-50/80 to-sky-50 dark:from-blue-950/40 dark:via-indigo-950/30 dark:to-slate-900 border border-blue-200/70 dark:border-blue-500/20 text-left relative overflow-hidden"
          >
            <div className="flex items-center gap-2 text-blue-700 dark:text-sky-300 font-black text-xs uppercase tracking-wider mb-1.5">
              <Sparkles className="w-4 h-4 text-amber-500 animate-pulse shrink-0" />
              <span>Hamari Website Zaroor Visit Karein!</span>
            </div>
            <p className="text-xs sm:text-[13px] font-semibold text-slate-700 dark:text-slate-200 leading-relaxed">
              Ab aap hamari website par visit karke dekh sakte hain — hum <span className="text-[#003380] dark:text-sky-400 font-extrabold">bahut anek prakar ki digital services</span> dete hain!
            </p>
            <div className="flex flex-wrap gap-1.5 mt-3">
              {['PAN & Aadhaar', 'Govt Job Forms', 'Certificates', 'Printing & Design'].map((tag, i) => (
                <motion.span
                  key={tag}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.72 + i * 0.08 }}
                  className="px-2.5 py-1 rounded-full bg-white/90 dark:bg-white/10 border border-blue-200/60 dark:border-white/10 text-[10px] font-extrabold text-slate-700 dark:text-slate-200 shadow-2xs"
                >
                  {tag}
                </motion.span>
              ))}
            </div>
          </motion.div>

          <motion.button
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.85, duration: 0.35 }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate('/')}
            className="mt-5 w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-[#003380] via-[#1d64f2] to-[#0ea5e9] text-white font-black text-xs uppercase tracking-widest shadow-lg shadow-blue-600/25 hover:brightness-105 transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <Globe className="w-4 h-4" />
            <span>Visit Website Home Page</span>
            <ArrowRight className="w-4 h-4" />
          </motion.button>
        </motion.div>
      </div>
    );
  }

  const activeRating = hoverRating || rating;
  const ratingMeta = RATING_LABELS[activeRating] || RATING_LABELS[5];

  return (
    <div className="min-h-screen py-6 sm:py-10 px-3 sm:px-6 bg-gradient-to-b from-blue-50/70 via-slate-50 to-white dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <div className="max-w-xl mx-auto">
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-white/10 shadow-[0_20px_60px_-15px_rgba(15,23,42,0.12)] overflow-hidden">
          {/* Google-Review Style Top Brand Banner */}
          <div className="bg-gradient-to-r from-[#021238] via-[#072668] to-[#0044cc] px-5 sm:px-7 py-5 text-white relative overflow-hidden">
            <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-amber-400/15 blur-xl pointer-events-none" />
            <div className="flex items-center gap-3.5 relative z-10">
              <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center font-black text-xl text-white shrink-0 relative">
                D
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-[#072668] flex items-center justify-center">
                  <ShieldCheck className="w-2.5 h-2.5 text-white" />
                </span>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h1 className="text-base sm:text-lg font-black tracking-tight truncate">
                    Digital Cyber Cafe
                  </h1>
                  <span className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[9px] font-extrabold uppercase tracking-wider">
                    Verified
                  </span>
                </div>
                <p className="text-xs text-blue-100/90 font-medium truncate mt-0.5">
                  {formConfig.subtitle || 'Official Seva Gateway • Quick Review'}
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-5 sm:p-7 space-y-6">
            {/* Step 1: Google-Style Star Rating */}
            <div className="text-center pb-5 border-b border-slate-100 dark:border-white/10">
              <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                {formConfig.title || 'Rate Your Experience'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Stars par tap karke apni rating dein
              </p>

              <div className="flex items-center justify-center gap-2 sm:gap-3 mt-4">
                {[1, 2, 3, 4, 5].map((starVal) => (
                  <button
                    key={starVal}
                    type="button"
                    onMouseEnter={() => setHoverRating(starVal)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setRating(starVal)}
                    className="p-1.5 rounded-xl hover:scale-115 active:scale-95 transition-transform cursor-pointer focus:outline-none"
                    aria-label={`${starVal} star`}
                  >
                    <Star
                      className={`w-9 h-9 sm:w-10 sm:h-10 transition-colors ${
                        starVal <= activeRating
                          ? 'text-amber-400 fill-amber-400 drop-shadow-[0_2px_6px_rgba(251,191,36,0.45)]'
                          : 'text-slate-200 dark:text-slate-700 fill-slate-100 dark:fill-slate-800'
                      }`}
                    />
                  </button>
                ))}
              </div>

              <p className={`text-xs font-extrabold mt-2.5 ${ratingMeta.color}`}>
                {ratingMeta.text}
              </p>
            </div>

            {/* Step 2: Simple Dynamic Questions (2-4 questions) */}
            <div className="space-y-4">
              {formConfig.questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="p-4 rounded-2xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/10"
                >
                  <label className="block text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 mb-2.5">
                    <span className="text-blue-600 dark:text-sky-400 mr-1.5">{idx + 1}.</span>
                    {q.label}
                    {q.required && <span className="text-rose-500 ml-1">*</span>}
                  </label>

                  {q.type === 'chips' && Array.isArray(q.options) && q.options.length > 0 ? (
                    <div className="space-y-2">
                      <div className="flex flex-wrap gap-2">
                        {q.options.map((opt) => {
                          const selected = answers[q.id] === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => handleAnswerChange(q.id, opt)}
                              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                                selected
                                  ? 'bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-600/25'
                                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:border-blue-400'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {answers[q.id] === 'Other' && (
                        <input
                          type="text"
                          placeholder={q.placeholder || 'Apni service likhein...'}
                          onChange={(e) => handleAnswerChange(q.id, e.target.value || 'Other')}
                          className="w-full mt-2 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-800 dark:text-white outline-none focus:border-blue-500"
                        />
                      )}
                    </div>
                  ) : q.type === 'rating' ? (
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((v) => {
                        const current = Number(answers[q.id] || 0);
                        return (
                          <button
                            key={v}
                            type="button"
                            onClick={() => handleAnswerChange(q.id, String(v))}
                            className="p-1 cursor-pointer"
                          >
                            <Star
                              className={`w-6 h-6 ${
                                v <= current ? 'text-amber-400 fill-amber-400' : 'text-slate-300 dark:text-slate-700'
                              }`}
                            />
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={answers[q.id] || ''}
                      onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                      placeholder={q.placeholder || 'Yahan likhein...'}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-xs sm:text-sm font-medium text-slate-800 dark:text-white outline-none focus:border-blue-500"
                    />
                  )}
                </div>
              ))}
            </div>

            {/* Step 3: Ask Permission to Show on Website */}
            {formConfig.askWebsitePermission && (
              <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-blue-50/80 to-indigo-50/50 dark:from-blue-950/30 dark:to-slate-900 border border-blue-200/70 dark:border-blue-500/20 space-y-4">
                <div>
                  <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                    Kya aap chahte hain ki aapka review hamari website par dikhe?
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    "Yes" chunne par aap apni photo aur review message website par publish kar sakte hain.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowOnWebsite(true)}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                      showOnWebsite
                        ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-600/20'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10'
                    }`}
                  >
                    <Globe className="w-4 h-4" />
                    <span>Yes, Show on Website</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowOnWebsite(false)}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                      !showOnWebsite
                        ? 'bg-slate-800 dark:bg-slate-700 text-white border-slate-800 shadow-md'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10'
                    }`}
                  >
                    <Lock className="w-4 h-4" />
                    <span>No, Keep Private</span>
                  </button>
                </div>

                {/* Conditional Fields when YES */}
                {showOnWebsite && (
                  <div className="pt-2 space-y-3.5 animate-in fade-in duration-300">
                    {/* Optional Photo Upload */}
                    {formConfig.allowPhotoUpload && (
                      <div className="flex items-center gap-3.5 p-3 rounded-xl bg-white/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-white/10">
                        <div className="relative w-14 h-14 rounded-full bg-blue-50 dark:bg-slate-700 border-2 border-dashed border-blue-300 dark:border-slate-500 flex items-center justify-center overflow-hidden shrink-0">
                          {photoPreview ? (
                            <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                          ) : (
                            <Camera className="w-5 h-5 text-blue-500 dark:text-sky-400" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-800 dark:text-white">
                            Apni Photo Lagayein (Optional)
                          </p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">
                            Website card par avatar ke roop me dikhegi (Max 5MB)
                          </p>
                          <div className="flex items-center gap-2 mt-1.5">
                            <label className="px-3 py-1 rounded-lg bg-blue-600 text-white text-[11px] font-bold cursor-pointer hover:bg-blue-700 transition-colors">
                              {photoPreview ? 'Change Photo' : 'Choose Photo'}
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                className="hidden"
                                onChange={handlePhotoSelect}
                              />
                            </label>
                            {photoPreview && (
                              <button
                                type="button"
                                onClick={() => {
                                  setPhotoFile(null);
                                  setPhotoPreview(null);
                                }}
                                className="p-1 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
                                title="Remove photo"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                          Aapka Naam *
                        </label>
                        <input
                          type="text"
                          required={showOnWebsite}
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="e.g. Rohit Sharma"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-xs sm:text-sm font-semibold text-slate-800 dark:text-white outline-none focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                          Profession / Service (Optional)
                        </label>
                        <input
                          type="text"
                          value={customerRole}
                          onChange={(e) => setCustomerRole(e.target.value)}
                          placeholder="e.g. Student / PAN Customer"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-xs sm:text-sm font-semibold text-slate-800 dark:text-white outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                        Aapka Review / Remark (Jo kaam karwaya uska experience) *
                      </label>
                      <textarea
                        required={showOnWebsite}
                        rows={3}
                        value={remark}
                        onChange={(e) => setRemark(e.target.value)}
                        placeholder="Jaise: Maine apna Aadhaar update aur PAN card banwaya, kaam bahut fast aur staff helpful tha..."
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-xs sm:text-sm font-medium text-slate-800 dark:text-white outline-none focus:border-blue-500 resize-none"
                      />
                    </div>
                  </div>
                )}

                {!showOnWebsite && (
                  <div className="pt-1 space-y-2.5 animate-in fade-in duration-200">
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Aapka Naam (Optional)"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-800 dark:text-white outline-none focus:border-blue-500"
                    />
                    <textarea
                      rows={2}
                      value={remark}
                      onChange={(e) => setRemark(e.target.value)}
                      placeholder="Koi sujhav ya feedback likhna chahein to (Optional)..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-xs font-medium text-slate-800 dark:text-white outline-none focus:border-blue-500 resize-none"
                    />
                  </div>
                )}
              </div>
            )}

            {submitError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-xs font-bold text-rose-600 dark:text-rose-400">
                {submitError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#003380] via-[#0044cc] to-[#1d64f2] text-white font-black text-xs sm:text-sm uppercase tracking-widest shadow-xl shadow-blue-600/25 hover:opacity-95 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Submitting...' : 'Submit My Review'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CustomerReview;
