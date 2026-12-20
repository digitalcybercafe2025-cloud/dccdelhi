import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Plus, Trash2, Edit3, Save, X, MoveUp, MoveDown, Zap, AlertTriangle,
  Megaphone, CreditCard, Loader2, Calendar, Copy, Eye, Sliders, RefreshCw,
  Clock, CheckCircle, Image as ImageIcon, Sparkles, ExternalLink, Play, Pause, ChevronRight, BellRing,
  Layers, Search, LayoutGrid, List, ArrowUpDown, FileText, Palette, Link2, Tag, RotateCcw,
  Briefcase, GraduationCap, Award, Radio, Globe, Check, Users, User
} from 'lucide-react';
import api, { getMediaUrl } from '../../api/axios';

interface Notice {
  _id: string;
  title: string;
  description: string;
  shortDescription?: string;
  type: string;
  noticeCategory?: string;
  badge: string;
  badges?: string[];
  icon: string;
  iconType: 'emoji' | 'lucide' | 'image';
  iconImage?: string;
  status: boolean;
  order: number;
  priority: 'High' | 'Normal' | 'Low';
  startDate?: string;
  expiryDate?: string;
  isLifetime: boolean;
  actionText?: string;
  actionUrl?: string;
  titleColor?: string;
  descriptionColor?: string;
  actionButtonStyle?: 'blue' | 'gradient';
  postName?: string;
  totalPosts?: string;
  qualification?: string;
  highestQualification?: string;
  metaKeywords?: string;
  createdAt?: string;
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

const EMOJI_PRESETS = [
  { emoji: '🪔', label: 'Diwali' },
  { emoji: '🪪', label: 'PAN/ID' },
  { emoji: '🎂', label: 'Birthday' },
  { emoji: '🎉', label: 'Festival' },
  { emoji: '🎁', label: 'Offer' },
  { emoji: '📢', label: 'Notice' },
  { emoji: '📄', label: 'Govt Form' },
  { emoji: '⚡', label: 'Urgent' },
  { emoji: '🚗', label: 'DL/RC' },
  { emoji: '🇮🇳', label: 'Digital India' },
];

const BADGE_OPTIONS = [
  { id: 'LIVE', label: 'LIVE', gradient: 'from-emerald-600 via-teal-500 to-green-500', box: 'border-emerald-300 bg-emerald-50/80', check: 'bg-emerald-600 border-emerald-600' },
  { id: 'SPECIAL', label: 'SPECIAL', gradient: 'from-purple-600 via-fuchsia-500 to-pink-500', box: 'border-purple-300 bg-purple-50/80', check: 'bg-purple-600 border-purple-600' },
  { id: 'ALERT', label: 'ALERT', gradient: 'from-rose-600 via-red-600 to-orange-500', box: 'border-rose-300 bg-rose-50/80', check: 'bg-rose-600 border-rose-600' },
  { id: 'IMPORTANT', label: 'IMPORTANT', gradient: 'from-amber-600 via-orange-500 to-red-500', box: 'border-amber-300 bg-amber-50/80', check: 'bg-amber-600 border-amber-600' },
  { id: 'SCHEME', label: 'SCHEME', gradient: 'from-blue-600 via-cyan-500 to-teal-500', box: 'border-blue-300 bg-blue-50/80', check: 'bg-blue-600 border-blue-600' },
  { id: 'OFFER', label: 'OFFER', gradient: 'from-teal-600 via-emerald-500 to-cyan-500', box: 'border-teal-300 bg-teal-50/80', check: 'bg-teal-600 border-teal-600' },
];

const QUICK_ICON_CARDS = [
  { key: '💼', label: 'Job' },
  { key: '📄', label: 'Govt Form' },
  { key: '👥', label: 'Scheme' },
  { key: '🏆', label: 'Result' },
  { key: '🪪', label: 'Admit Card' },
  { key: '⋯', label: 'Other' },
];

const CATEGORIES = ['Important', 'Special', 'Alert', 'Festival', 'Scheme', 'Offer'];

export const getCategoryGradient = (type: string) => {
  switch (type?.toLowerCase()) {
    case 'important':
      return {
        textGradient: 'bg-gradient-to-r from-red-600 via-rose-500 to-amber-500 bg-clip-text text-transparent font-black',
        border: 'border-red-200 dark:border-red-800/40 bg-red-50/60 dark:bg-red-950/20',
        dot: 'bg-red-500'
      };
    case 'special':
      return {
        textGradient: 'bg-gradient-to-r from-purple-600 via-fuchsia-500 to-pink-500 bg-clip-text text-transparent font-black',
        border: 'border-purple-200 dark:border-purple-800/40 bg-purple-50/60 dark:bg-purple-950/20',
        dot: 'bg-purple-500'
      };
    case 'alert':
      return {
        textGradient: 'bg-gradient-to-r from-rose-600 via-red-600 to-orange-500 bg-clip-text text-transparent font-black',
        border: 'border-rose-200 dark:border-rose-800/40 bg-rose-50/60 dark:bg-rose-950/20',
        dot: 'bg-rose-500'
      };
    case 'festival':
      return {
        textGradient: 'bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 bg-clip-text text-transparent font-black',
        border: 'border-amber-200 dark:border-amber-800/40 bg-amber-50/60 dark:bg-amber-950/20',
        dot: 'bg-amber-500'
      };
    case 'scheme':
      return {
        textGradient: 'bg-gradient-to-r from-blue-600 via-cyan-500 to-teal-500 bg-clip-text text-transparent font-black',
        border: 'border-blue-200 dark:border-blue-800/40 bg-blue-50/60 dark:bg-blue-950/20',
        dot: 'bg-blue-500'
      };
    case 'offer':
      return {
        textGradient: 'bg-gradient-to-r from-emerald-600 via-teal-500 to-cyan-500 bg-clip-text text-transparent font-black',
        border: 'border-emerald-200 dark:border-emerald-800/40 bg-emerald-50/60 dark:bg-emerald-950/20',
        dot: 'bg-emerald-500'
      };
    default:
      return {
        textGradient: 'bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent font-black',
        border: 'border-blue-200 dark:border-blue-800/40 bg-blue-50/60 dark:bg-blue-950/20',
        dot: 'bg-blue-500'
      };
  }
};

const LiveNoticesManager: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'notices' | 'animation' | 'preview'>('notices');
  const [notices, setNotices] = useState<Notice[]>([]);
  const [settings, setSettings] = useState<NoticeSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingNotice, setEditingNotice] = useState<Notice | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [showModalPreview, setShowModalPreview] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'live' | 'scheduled' | 'expired' | 'inactive'>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'latest' | 'order' | 'oldest'>('order');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Form State
  const [formData, setFormData] = useState<any>({
    title: '',
    shortDescription: '',
    description: '',
    type: 'Important',
    noticeCategory: 'Job Vacancy',
    badge: 'LIVE',
    badges: ['LIVE'],
    icon: '💼',
    iconType: 'emoji',
    priority: 'Normal',
    startDate: '',
    expiryDate: '',
    isLifetime: false,
    actionText: '',
    actionUrl: '',
    titleColor: '',
    descriptionColor: '',
    actionButtonStyle: 'blue',
    postName: '',
    totalPosts: '',
    qualification: '',
    highestQualification: '',
    metaKeywords: '',
    status: true,
    order: 0,
  });

  // Preview tab state
  const [previewIndex, setPreviewIndex] = useState(0);
  const [previewAnimating, setPreviewAnimating] = useState(false);
  const [previewPaused, setPreviewPaused] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [noticesRes, settingsRes] = await Promise.allSettled([
        api.get('/hero/notices'),
        api.get('/hero/notices/settings/admin'),
      ]);

      if (noticesRes.status === 'fulfilled' && noticesRes.value.data?.success) {
        setNotices(noticesRes.value.data.data || []);
      }
      if (settingsRes.status === 'fulfilled' && settingsRes.value.data?.success) {
        setSettings({ ...DEFAULT_SETTINGS, ...settingsRes.value.data.data });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const showSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 3500);
  };

  // ── Notice CRUD ─────────────────────────────────────────────────────────────

  const resetForm = () => {
    setEditingNotice(null);
    setSelectedFile(null);
    setFilePreview(null);
    setShowModalPreview(false);
    setFormData({
      title: '',
      shortDescription: '',
      description: '',
      type: 'Important',
      noticeCategory: 'Job Vacancy',
      badge: 'LIVE',
      badges: ['LIVE'],
      icon: '💼',
      iconType: 'emoji',
      priority: 'Normal',
      startDate: '',
      expiryDate: '',
      isLifetime: false,
      actionText: '',
      actionUrl: '',
      titleColor: '',
      descriptionColor: '',
      actionButtonStyle: 'blue',
      postName: '',
      totalPosts: '',
      qualification: '',
      highestQualification: '',
      metaKeywords: '',
      status: true,
      order: notices.length,
    });
  };

  const openEdit = (notice: Notice) => {
    setEditingNotice(notice);
    setSelectedFile(null);
    setFilePreview(notice.iconImage ? getMediaUrl(notice.iconImage) : null);
    setShowModalPreview(false);
    const initialBadges = Array.isArray(notice.badges) && notice.badges.length > 0
      ? notice.badges
      : (notice.badge ? [notice.badge.toUpperCase()] : ['LIVE']);
    setFormData({
      title: notice.title || '',
      shortDescription: notice.shortDescription || '',
      description: notice.description || '',
      type: notice.type || 'Important',
      noticeCategory: notice.noticeCategory || 'Job Vacancy',
      badge: notice.badge || initialBadges[0] || 'LIVE',
      badges: initialBadges,
      icon: notice.icon || '💼',
      iconType: notice.iconType || 'emoji',
      priority: notice.priority || 'Normal',
      startDate: notice.startDate ? notice.startDate.slice(0, 16) : '',
      expiryDate: notice.expiryDate ? notice.expiryDate.slice(0, 16) : '',
      isLifetime: notice.isLifetime || false,
      actionText: notice.actionText || '',
      actionUrl: notice.actionUrl || '',
      titleColor: notice.titleColor || '',
      descriptionColor: notice.descriptionColor || '',
      actionButtonStyle: notice.actionButtonStyle || 'blue',
      postName: notice.postName || '',
      totalPosts: notice.totalPosts || '',
      qualification: notice.qualification || '',
      highestQualification: notice.highestQualification || '',
      metaKeywords: notice.metaKeywords || '',
      status: notice.status !== false,
      order: notice.order || 0,
    });
    setIsModalOpen(true);
  };

  const toggleBadgeOption = (badgeId: string) => {
    setFormData((prev: any) => {
      const current: string[] = Array.isArray(prev.badges) ? prev.badges : [];
      const exists = current.includes(badgeId);
      const next = exists ? current.filter((b) => b !== badgeId) : [...current, badgeId];
      return {
        ...prev,
        badges: next.length > 0 ? next : [badgeId],
        badge: (next.length > 0 ? next[0] : badgeId),
      };
    });
  };

  const submitWithStatus = async (overrideStatus?: boolean) => {
    setSubmitting(true);
    const payload = {
      ...formData,
      status: overrideStatus !== undefined ? overrideStatus : formData.status,
    };
    if (payload.actionUrl?.trim() && !payload.actionText?.trim()) {
      payload.actionText = 'View Full Details';
    }
    try {
      if (selectedFile) {
        const data = new FormData();
        Object.keys(payload).forEach((key) => {
          if (payload[key] !== undefined && payload[key] !== null) {
            data.append(key, Array.isArray(payload[key]) ? JSON.stringify(payload[key]) : payload[key]);
          }
        });
        data.append('iconImage', selectedFile);

        if (editingNotice) {
          await api.put(`/hero/notices/${editingNotice._id}`, data);
          showSuccess('Notice updated successfully!');
        } else {
          await api.post('/hero/notices', data);
          showSuccess('New notice broadcasted live!');
        }
      } else {
        if (editingNotice) {
          await api.put(`/hero/notices/${editingNotice._id}`, payload);
          showSuccess('Notice updated successfully!');
        } else {
          await api.post('/hero/notices', payload);
          showSuccess('New notice broadcasted live!');
        }
      }

      await fetchData();
      setIsModalOpen(false);
      resetForm();
    } catch (err: any) {
      console.error('Save Notice Error:', err);
      const errMsg = err.response?.data?.message || err.message || 'Failed to save notice';
      alert(errMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitWithStatus();
  };

  const deleteNotice = async (id: string) => {
    if (!window.confirm('Delete this notice? This action cannot be undone.')) return;
    try {
      await api.delete(`/hero/notices/${id}`);
      showSuccess('Notice removed.');
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const duplicateNotice = async (id: string) => {
    try {
      await api.post(`/hero/notices/${id}/duplicate`);
      showSuccess('Notice duplicated.');
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const toggleNoticeStatus = async (notice: Notice) => {
    try {
      await api.put(`/hero/notices/${notice._id}`, { status: !notice.status });
      showSuccess(`Notice is now ${!notice.status ? 'LIVE' : 'DISABLED'}`);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const moveNotice = async (id: string, direction: 'up' | 'down') => {
    const index = notices.findIndex((n) => n._id === id);
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === notices.length - 1) return;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const currentNotice = notices[index];
    const targetNotice = notices[targetIndex];

    try {
      await Promise.all([
        api.put(`/hero/notices/${currentNotice._id}`, { order: targetNotice.order }),
        api.put(`/hero/notices/${targetNotice._id}`, { order: currentNotice.order }),
      ]);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  // ── Settings Save ──────────────────────────────────────────────────────────

  const handleSaveSettings = async () => {
    try {
      setSettingsSaving(true);
      await api.put('/hero/notices/settings', settings);
      showSuccess('Animation & Display settings saved and published!');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update settings');
    } finally {
      setSettingsSaving(false);
    }
  };

  const handleRestoreDefaults = async () => {
    if (!window.confirm('Restore default animation and display settings?')) return;
    try {
      setSettingsSaving(true);
      setSettings(DEFAULT_SETTINGS);
      await api.put('/hero/notices/settings', DEFAULT_SETTINGS);
      showSuccess('Default settings restored.');
    } catch (err) {
      console.error(err);
    } finally {
      setSettingsSaving(false);
    }
  };

  // ── Live Animation Preview Controller ──────────────────────────────────────

  const activeNoticesList = useMemo(() => {
    const now = Date.now();
    return notices.filter((n) => {
      if (!n.status) return false;
      if (n.startDate && new Date(n.startDate).getTime() > now) return false;
      if (n.isLifetime) return true;
      if (n.expiryDate && new Date(n.expiryDate).getTime() <= now) return false;
      return true;
    });
  }, [notices]);

  useEffect(() => {
    if (activeTab !== 'preview' || previewPaused || !settings.autoAnimation) return;
    const count = activeNoticesList.length;
    const visible = Math.min(settings.visibleCount || 2, Math.max(1, count));
    if (count <= visible) return;

    const intervalMs = Math.max(2, settings.pauseInterval || 4) * 1000;
    const durationMs = Math.max(200, settings.animationDuration || 600);

    const timer = setInterval(() => {
      if (settings.animationType === 'instant') {
        setPreviewIndex((prev) => (prev + visible) % count);
      } else {
        setPreviewAnimating(true);
        setTimeout(() => {
          setPreviewIndex((prev) => (prev + visible) % count);
          setPreviewAnimating(false);
        }, durationMs);
      }
    }, intervalMs);

    return () => clearInterval(timer);
  }, [activeTab, previewPaused, activeNoticesList.length, settings]);

  const previewDisplayItems = useMemo(() => {
    const count = activeNoticesList.length;
    if (count === 0) return [];
    const visible = Math.min(settings.visibleCount || 2, count);
    const items: Notice[] = [];
    for (let i = 0; i < visible; i++) {
      items.push(activeNoticesList[(previewIndex + i) % count]);
    }
    return items;
  }, [activeNoticesList, previewIndex, settings.visibleCount]);

  // Helper render icon
  const renderNoticeIcon = (n: Notice) => {
    if (n.iconImage) {
      return (
        <img
          src={getMediaUrl(n.iconImage)}
          alt={n.title}
          className="w-6 h-6 object-contain rounded"
          onError={(e) => {
            const target = e.currentTarget;
            target.style.display = 'none';
            if (target.parentElement) {
              const fallback = document.createElement('span');
              fallback.className = 'text-xl leading-none select-none';
              fallback.textContent = '📢';
              target.parentElement.appendChild(fallback);
            }
          }}
        />
      );
    }
    if (n.icon && /\p{Emoji}/u.test(n.icon)) {
      return <span className="text-xl leading-none select-none">{n.icon}</span>;
    }
    return <Zap className="w-5 h-5 text-amber-500" />;
  };

  const noticeStats = useMemo(() => {
    const now = Date.now();
    let live = 0;
    let scheduled = 0;
    let expired = 0;
    notices.forEach((n) => {
      const isExp = Boolean(n.expiryDate && !n.isLifetime && new Date(n.expiryDate).getTime() < now);
      const isSched = Boolean(n.startDate && new Date(n.startDate).getTime() > now);
      if (isExp || !n.status) expired++;
      else if (isSched) scheduled++;
      else live++;
    });
    return { total: notices.length, live, scheduled, expired };
  }, [notices]);

  const categoriesList = useMemo(
    () => Array.from(new Set(notices.map((n) => n.type).filter(Boolean))),
    [notices]
  );

  const filteredNotices = useMemo(() => {
    const now = Date.now();
    return notices
      .filter((n) => {
        const q = searchQuery.trim().toLowerCase();
        if (q) {
          const matchTitle = n.title?.toLowerCase().includes(q);
          const matchDesc = n.description?.toLowerCase().includes(q);
          const matchType = n.type?.toLowerCase().includes(q);
          if (!matchTitle && !matchDesc && !matchType) return false;
        }
        if (categoryFilter !== 'all' && n.type !== categoryFilter) return false;

        if (statusFilter !== 'all') {
          const isExp = Boolean(n.expiryDate && !n.isLifetime && new Date(n.expiryDate).getTime() < now);
          const isSched = Boolean(n.startDate && new Date(n.startDate).getTime() > now);
          if (statusFilter === 'expired' && !isExp) return false;
          if (statusFilter === 'scheduled' && !isSched) return false;
          if (statusFilter === 'inactive' && n.status) return false;
          if (statusFilter === 'live' && (!n.status || isExp || isSched)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'latest') {
          return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
        }
        if (sortBy === 'oldest') {
          return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
        }
        return (a.order || 0) - (b.order || 0);
      });
  }, [notices, searchQuery, statusFilter, categoryFilter, sortBy]);

  return (
    <div className="space-y-4 max-w-7xl mx-auto pb-12">
      
      {/* SUCCESS NOTIFICATION TOAST */}
      {successMsg && (
        <div className="fixed top-6 right-6 z-50 bg-emerald-600 text-white px-5 py-3 rounded-2xl shadow-xl flex items-center gap-3 animate-in slide-in-from-top-4 duration-300">
          <CheckCircle className="w-5 h-5" />
          <span className="text-sm font-bold">{successMsg}</span>
        </div>
      )}

      {/* TOP HEADER (Matching Screenshot) */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/25 shrink-0">
            <Megaphone className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-800 dark:text-white tracking-tight leading-tight">
              Live Notices Manager
            </h2>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
              Real-time alert broadcasting, visual animations &amp; scheduling control
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-white/90 hover:bg-white border border-white/90 text-slate-700 rounded-full font-bold text-xs transition-all shadow-xs active:scale-95 cursor-pointer"
          >
            <Eye className="w-4 h-4 text-slate-600" />
            <span>Preview Widget</span>
          </button>
          <button
            onClick={() => { resetForm(); setIsModalOpen(true); }}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 text-white rounded-full font-bold text-xs transition-all shadow-md shadow-blue-500/25 active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Broadcast New Notice
          </button>
        </div>
      </div>

      {/* 4 SUMMARY STAT CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="admin-glass-card bg-white/90 rounded-2xl p-3.5 border border-white/90 shadow-sm flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-500 leading-none">Total Notices</p>
            <p className="text-xl font-black text-slate-900 mt-1 leading-none tabular-nums">{noticeStats.total}</p>
          </div>
        </div>
        <div className="admin-glass-card bg-white/90 rounded-2xl p-3.5 border border-white/90 shadow-sm flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Play className="w-5 h-5 fill-emerald-600" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-500 leading-none">Live on Site</p>
            <p className="text-xl font-black text-slate-900 mt-1 leading-none tabular-nums">{noticeStats.live}</p>
          </div>
        </div>
        <div className="admin-glass-card bg-white/90 rounded-2xl p-3.5 border border-white/90 shadow-sm flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-500 leading-none">Scheduled</p>
            <p className="text-xl font-black text-slate-900 mt-1 leading-none tabular-nums">{noticeStats.scheduled}</p>
          </div>
        </div>
        <div className="admin-glass-card bg-white/90 rounded-2xl p-3.5 border border-white/90 shadow-sm flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center shrink-0">
            <Pause className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-500 leading-none">Expired</p>
            <p className="text-xl font-black text-slate-900 mt-1 leading-none tabular-nums">{noticeStats.expired}</p>
          </div>
        </div>
      </div>

      {/* TAB NAVIGATION */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setActiveTab('notices')}
          className={`flex items-center gap-2 px-4 py-2 rounded-full font-bold text-xs transition-all cursor-pointer ${
            activeTab === 'notices'
              ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-md shadow-blue-500/25'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Notices Management ({notices.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('animation')}
          className={`flex items-center gap-2 px-4 py-2 rounded-full font-bold text-xs transition-all cursor-pointer ${
            activeTab === 'animation'
              ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-md shadow-blue-500/25'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Animation &amp; Display Settings</span>
        </button>

        <button
          onClick={() => setActiveTab('preview')}
          className={`flex items-center gap-2 px-4 py-2 rounded-full font-bold text-xs transition-all cursor-pointer ${
            activeTab === 'preview'
              ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-md shadow-blue-500/25'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Live Animation Preview</span>
        </button>
      </div>

      {/* ──────────────── TAB 1: NOTICES MANAGEMENT ──────────────── */}
      {activeTab === 'notices' && (
        <div className="space-y-4">
          {/* Search + Filter + Sort + Grid/List Toolbar */}
          <div className="admin-glass-card bg-white/90 rounded-2xl p-3 border border-white/90 shadow-sm flex flex-wrap items-center justify-between gap-2.5">
            <div className="relative flex-1 min-w-[200px] max-w-md flex items-center bg-slate-50/90 border border-slate-200/80 rounded-full px-3.5 py-2 focus-within:bg-white focus-within:border-blue-400 transition-colors">
              <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notices (title, keyword...)"
                className="w-full bg-transparent text-xs font-semibold text-slate-700 placeholder:text-slate-400 outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 outline-none cursor-pointer"
              >
                <option value="all">All Status</option>
                <option value="live">Live on Site</option>
                <option value="scheduled">Scheduled</option>
                <option value="expired">Expired</option>
                <option value="inactive">Inactive</option>
              </select>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 outline-none cursor-pointer"
              >
                <option value="all">All Category</option>
                {categoriesList.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>

              <div className="flex items-center gap-1 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700">
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="bg-transparent outline-none cursor-pointer"
                >
                  <option value="order">Order Priority</option>
                  <option value="latest">Latest First</option>
                  <option value="oldest">Oldest First</option>
                </select>
              </div>

              <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/70">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`p-1.5 rounded-lg transition-all ${viewMode === 'grid' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
                  title="Grid View"
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`p-1.5 rounded-lg transition-all ${viewMode === 'list' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
                  title="List View"
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="w-10 h-10 animate-spin text-blue-600" />
            </div>
          ) : filteredNotices.length === 0 ? (
            <div className="admin-glass-card bg-white/90 p-12 rounded-3xl text-center border border-white/90">
              <Sparkles className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-lg font-black text-slate-700 dark:text-white">
                {notices.length === 0 ? 'No notices created yet' : 'No matching notices found'}
              </h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                {notices.length === 0
                  ? 'Click "Broadcast New Notice" to create your first announcement with custom icons, timing, and animations.'
                  : 'Try clearing your search or status/category filters.'}
              </p>
            </div>
          ) : (
            <div className={`grid gap-4 ${viewMode === 'grid' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'}`}>
              {filteredNotices.map((notice, idx) => {
                const isExpired = Boolean(notice.expiryDate && !notice.isLifetime && new Date(notice.expiryDate).getTime() < Date.now());
                const isUpcoming = Boolean(notice.startDate && new Date(notice.startDate).getTime() > Date.now());
                const catStyle = getCategoryGradient(notice.type);

                const statusBanner = !notice.status
                  ? { label: 'INACTIVE', pill: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400', borderTop: 'border-t-slate-300' }
                  : isExpired
                    ? { label: 'EXPIRED', pill: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400', borderTop: 'border-t-rose-400' }
                    : isUpcoming
                      ? { label: 'SCHEDULED', pill: 'bg-amber-100 text-amber-800', dot: 'bg-amber-500', borderTop: 'border-t-amber-400' }
                      : { label: 'LIVE ON SITE', pill: 'bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500', borderTop: 'border-t-emerald-400' };

                const dateRangeText = notice.isLifetime
                  ? 'Lifetime Active'
                  : (notice.startDate || notice.expiryDate)
                    ? `${notice.startDate ? new Date(notice.startDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Now'} – ${notice.expiryDate ? new Date(notice.expiryDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'No Expiry'}`
                    : 'Always Active';

                return (
                  <div
                    key={notice._id}
                    className={`admin-glass-card bg-white/95 rounded-2xl p-4 border border-white/90 border-t-[3px] ${statusBanner.borderTop} shadow-sm transition-all hover:shadow-lg flex flex-col justify-between group`}
                  >
                    <div>
                      {/* Top status bar */}
                      <div className="flex items-center justify-between gap-2 mb-3 pb-2.5 border-b border-slate-100">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${statusBanner.pill}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${statusBanner.dot}`} />
                            {statusBanner.label}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-500 inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            {dateRangeText}
                          </span>
                        </div>

                        {/* Order Reorder */}
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => moveNotice(notice._id, 'up')}
                            disabled={idx === 0}
                            title="Move Up"
                            className="p-1 text-slate-400 hover:text-blue-600 disabled:opacity-30 rounded hover:bg-slate-50"
                          >
                            <MoveUp size={14} />
                          </button>
                          <button
                            onClick={() => moveNotice(notice._id, 'down')}
                            disabled={idx === filteredNotices.length - 1}
                            title="Move Down"
                            className="p-1 text-slate-400 hover:text-blue-600 disabled:opacity-30 rounded hover:bg-slate-50"
                          >
                            <MoveDown size={14} />
                          </button>
                        </div>
                      </div>

                      {/* Main card info */}
                      <div className="flex items-start gap-3.5">
                        <div className="shrink-0 w-11 h-11 rounded-full bg-slate-900/95 border border-slate-200 flex items-center justify-center shadow-xs overflow-hidden text-white">
                          {renderNoticeIcon(notice)}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <h3
                              className="font-extrabold text-slate-900 text-sm tracking-tight line-clamp-1"
                              style={{ color: notice.titleColor || undefined }}
                            >
                              {notice.title}
                            </h3>
                            <button
                              type="button"
                              onClick={() => toggleNoticeStatus(notice)}
                              title="Click to toggle Live / Inactive"
                              className={`shrink-0 text-[10px] font-black px-2.5 py-0.5 rounded-md uppercase cursor-pointer transition-colors ${
                                !notice.status || isExpired
                                  ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                  : isUpcoming
                                    ? 'bg-blue-50 text-blue-600 border border-blue-100'
                                    : 'bg-rose-50 text-rose-600 hover:bg-rose-100'
                              }`}
                            >
                              {!notice.status ? 'OFF' : isExpired ? 'EXPIRED' : isUpcoming ? 'SCHEDULED' : (notice.badge || 'LIVE')}
                            </button>
                          </div>

                          <p
                            className="text-xs text-slate-500 line-clamp-2 mt-1 leading-relaxed"
                            style={{ color: notice.descriptionColor || undefined }}
                          >
                            {notice.description}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Bottom Action Footer */}
                    <div className="flex items-center justify-between gap-2 pt-3 mt-3 border-t border-slate-100">
                      <div className="flex items-center gap-3 flex-wrap">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold border ${catStyle.border}`}>
                          <Megaphone className="w-3 h-3 text-indigo-500" />
                          <span className={catStyle.textGradient}>{notice.type}</span>
                        </span>
                        {notice.createdAt && (
                          <span className="text-[11px] font-semibold text-slate-400 inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            Updated: {new Date(notice.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => duplicateNotice(notice._id)}
                          title="Duplicate Notice"
                          className="w-8 h-8 border border-slate-200/80 bg-white hover:bg-blue-50 text-slate-500 hover:text-blue-600 rounded-xl flex items-center justify-center transition-all cursor-pointer"
                        >
                          <Copy size={14} />
                        </button>
                        <button
                          onClick={() => openEdit(notice)}
                          title="Edit Notice"
                          className="w-8 h-8 border border-slate-200/80 bg-white hover:bg-blue-50 text-slate-500 hover:text-blue-600 rounded-xl flex items-center justify-center transition-all cursor-pointer"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          onClick={() => deleteNotice(notice._id)}
                          title="Delete Notice"
                          className="w-8 h-8 border border-rose-100 bg-rose-50 hover:bg-rose-500 text-rose-500 hover:text-white rounded-xl flex items-center justify-center transition-all cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ──────────────── TAB 2: ANIMATION & DISPLAY SETTINGS ──────────────── */}
      {activeTab === 'animation' && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 border border-slate-100 dark:border-slate-700/80 shadow-sm space-y-8">
          <div>
            <h3 className="text-xl font-black text-slate-800 dark:text-white">
              Live Notices Animation Engine
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Configure how notices rotate, scroll, transition, and pause on the public website.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            
            {/* 1. Visible Count */}
            <div className="space-y-2 p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800">
              <label className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Visible Notices Count (Default: 2)
              </label>
              <div className="grid grid-cols-5 gap-2 pt-1">
                {[2, 3, 4, 5, 6].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setSettings({ ...settings, visibleCount: num })}
                    className={`py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                      settings.visibleCount === num
                        ? 'bg-blue-600 text-white shadow-md'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-slate-400 pt-1">
                Controls how many notices are shown simultaneously in the hero widget.
              </p>
            </div>

            {/* 2. Animation Mode */}
            <div className="space-y-2 p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800">
              <label className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Animation Mode
              </label>
              <select
                value={settings.animationType}
                onChange={(e) => setSettings({ ...settings, animationType: e.target.value as any })}
                className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="scroll">Vertical Scrolling</option>
                <option value="fade">Fade (Fade In / Out)</option>
                <option value="slide">Slide Transition</option>
                <option value="fade-slide">Fade + Slide (Combined)</option>
                <option value="instant">Instant Switching (No Animation)</option>
              </select>
              <p className="text-[10px] text-slate-400 pt-1">
                Visual style used to transition between notice groups.
              </p>
            </div>

            {/* 3. Animation Direction */}
            <div className="space-y-2 p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800">
              <label className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Animation Direction
              </label>
              <div className="grid grid-cols-4 gap-2 pt-1">
                {(['up', 'down', 'left', 'right'] as const).map((dir) => (
                  <button
                    key={dir}
                    type="button"
                    onClick={() => setSettings({ ...settings, animationDirection: dir })}
                    className={`py-2 rounded-xl text-xs font-black uppercase transition-all cursor-pointer ${
                      settings.animationDirection === dir
                        ? 'bg-blue-600 text-white shadow-md'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {dir}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-slate-400 pt-1">
                Direction the notices travel during scroll and slide.
              </p>
            </div>

            {/* 4. Pause Between Groups */}
            <div className="space-y-2 p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800">
              <label className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Pause Interval: {settings.pauseInterval}s
              </label>
              <input
                type="range"
                min="2"
                max="15"
                step="1"
                value={settings.pauseInterval}
                onChange={(e) => setSettings({ ...settings, pauseInterval: Number(e.target.value) })}
                className="w-full accent-blue-600"
              />
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>Fast (2s)</span>
                <span>Normal (4s)</span>
                <span>Slow (15s)</span>
              </div>
            </div>

            {/* 5. Animation Duration */}
            <div className="space-y-2 p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800">
              <label className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Transition Speed / Duration: {settings.animationDuration}ms
              </label>
              <input
                type="range"
                min="200"
                max="1500"
                step="50"
                value={settings.animationDuration}
                onChange={(e) => setSettings({ ...settings, animationDuration: Number(e.target.value) })}
                className="w-full accent-blue-600"
              />
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>Fast (200ms)</span>
                <span>Normal (600ms)</span>
                <span>Smooth (1500ms)</span>
              </div>
            </div>

            {/* 6. Auto Animation Toggle */}
            <div className="space-y-2 p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800">
              <label className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Auto Rotation / Animation
              </label>
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSettings({ ...settings, autoAnimation: !settings.autoAnimation, autoRotation: !settings.autoAnimation })}
                  className={`flex-1 py-2.5 rounded-xl font-black text-xs transition-all cursor-pointer ${
                    settings.autoAnimation
                      ? 'bg-emerald-600 text-white shadow-md'
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-500'
                  }`}
                >
                  {settings.autoAnimation ? 'ENABLED (ROTATING)' : 'PAUSED (STATIC)'}
                </button>
              </div>
              <p className="text-[10px] text-slate-400 pt-1">
                When enabled, notices cycle automatically.
              </p>
            </div>

          </div>

          {/* ADVANCED TOGGLES */}
          <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-700/80">
            <h4 className="text-sm font-black text-slate-700 dark:text-slate-300">
              Interactive Behaviors & Controls
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <label className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.hoverPause}
                  onChange={(e) => setSettings({ ...settings, hoverPause: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <div>
                  <div className="text-xs font-bold text-slate-800 dark:text-white">Hover Pause</div>
                  <div className="text-[10px] text-slate-400">Pause rotation on mouse hover</div>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.resumeAfterHover}
                  onChange={(e) => setSettings({ ...settings, resumeAfterHover: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <div>
                  <div className="text-xs font-bold text-slate-800 dark:text-white">Resume After Hover</div>
                  <div className="text-[10px] text-slate-400">Restart rotation when cursor leaves</div>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.touchPause}
                  onChange={(e) => setSettings({ ...settings, touchPause: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <div>
                  <div className="text-xs font-bold text-slate-800 dark:text-white">Touch Pause (Mobile)</div>
                  <div className="text-[10px] text-slate-400">Pause rotation during touch/scroll</div>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.infiniteLoop}
                  onChange={(e) => setSettings({ ...settings, infiniteLoop: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <div>
                  <div className="text-xs font-bold text-slate-800 dark:text-white">Infinite Loop</div>
                  <div className="text-[10px] text-slate-400">Seamless continuous repeat</div>
                </div>
              </label>
            </div>
          </div>

          {/* SAVE AND RESTORE BUTTONS */}
          <div className="flex items-center justify-between pt-6 border-t border-slate-100 dark:border-slate-700/80 flex-wrap gap-4">
            <button
              type="button"
              onClick={handleRestoreDefaults}
              className="flex items-center gap-2 px-5 py-3 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white text-xs font-black transition-all cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" /> Restore Default Settings
            </button>

            <button
              onClick={handleSaveSettings}
              disabled={settingsSaving}
              className="flex items-center gap-2 px-8 py-3.5 bg-blue-600 text-white rounded-2xl font-black text-xs hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/20 disabled:opacity-50 cursor-pointer hover:scale-[1.02] active:scale-95"
            >
              {settingsSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              SAVE & APPLY ANIMATION SETTINGS
            </button>
          </div>
        </div>
      )}

      {/* ──────────────── TAB 3: LIVE ANIMATION PREVIEW ──────────────── */}
      {activeTab === 'preview' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-3xl border border-slate-100 dark:border-slate-700/80 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-black text-slate-800 dark:text-white">
                Interactive Hero Box Preview
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Test and observe your chosen animation mode ({settings.animationType}, direction: {settings.animationDirection}, speed: {settings.animationDuration}ms, visible: {settings.visibleCount})
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setPreviewPaused(!previewPaused)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  previewPaused
                    ? 'bg-emerald-600 text-white'
                    : 'bg-amber-500 text-white'
                }`}
              >
                {previewPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                {previewPaused ? 'Resume Playback' : 'Pause Playback'}
              </button>

              <button
                onClick={() => setPreviewIndex((prev) => (prev + 1) % Math.max(1, activeNoticesList.length))}
                className="flex items-center gap-1.5 px-4 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-black cursor-pointer"
              >
                Next Group <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* SIMULATED WIDGET */}
          <div className="flex justify-center p-4">
            <div
              className="w-full max-w-[440px] min-h-[380px] md:h-[440px] rounded-[32px] p-[1.5px] shadow-2xl flex flex-col relative transition-all duration-700"
              style={{ background: 'linear-gradient(135deg, rgba(255,75,75,0.7), rgba(234,179,8,0.7), rgba(34,197,94,0.7), rgba(59,130,246,0.7))' }}
            >
              <div className="w-full h-full bg-[#fcfdfd] dark:bg-slate-900 rounded-[30px] flex flex-col p-5 relative overflow-hidden shadow-inner flex-1">
                
                {/* Header */}
                <div className="flex items-center justify-between mb-4 shrink-0 px-1">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-red-50 dark:bg-red-500/10 rounded-2xl text-red-500 border border-red-100 dark:border-red-500/20 shadow-sm">
                      <AlertTriangle className="w-6 h-6 text-red-500" strokeWidth={2.2} />
                    </div>
                    <h3 className="font-extrabold text-[#1e293b] dark:text-white text-[22px] tracking-tight leading-none">
                      Live Notices
                    </h3>
                  </div>

                  <div className="relative">
                    <BellRing className="w-8 h-8 text-amber-500 drop-shadow-sm animate-bounce" strokeWidth={2.2} />
                    {activeNoticesList.length > 0 && (
                      <div className="absolute -top-1 -right-1 bg-[#ef4444] text-white text-[11px] font-black w-[20px] h-[20px] flex items-center justify-center rounded-full border-2 border-white dark:border-slate-900 shadow-sm">
                        {activeNoticesList.length}
                      </div>
                    )}
                  </div>
                </div>

                {/* Cards Container */}
                <div
                  className={`flex-1 flex flex-col gap-3 overflow-hidden transition-all duration-500 ${
                    previewAnimating
                      ? settings.animationType === 'fade'
                        ? 'opacity-0'
                        : settings.animationDirection === 'down'
                        ? 'translate-y-6 opacity-0'
                        : '-translate-y-6 opacity-0'
                      : 'opacity-100 transform-none'
                  }`}
                  style={{ transitionDuration: `${settings.animationDuration || 600}ms` }}
                >
                  {previewDisplayItems.length > 0 ? (
                    previewDisplayItems.map((msg, idx) => (
                      <div
                        key={msg._id || idx}
                        className="p-3.5 rounded-[20px] bg-white dark:bg-slate-800 shadow-[0_4px_20px_rgba(0,0,0,0.04)] border border-slate-100 dark:border-slate-700/80 flex gap-3 items-center relative overflow-hidden"
                      >
                        <div
                          className={`absolute left-0 top-0 bottom-0 w-28 bg-gradient-to-r pointer-events-none ${
                            idx % 2 === 0
                              ? 'from-amber-100/50 via-emerald-100/20'
                              : 'from-sky-100/50 via-teal-100/20'
                          } to-transparent z-0`}
                        />

                        <div className="shrink-0 w-12 h-12 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 flex items-center justify-center z-10">
                          {renderNoticeIcon(msg)}
                        </div>

                        <div className="h-8 w-[1.5px] bg-slate-200 dark:bg-slate-700 shrink-0 z-10" />

                        <div className="flex-1 min-w-0 z-10">
                          <h4
                            className="font-extrabold text-[14px] uppercase tracking-tight truncate text-[#0f172a] dark:text-white"
                            style={{ color: msg.titleColor || undefined }}
                          >
                            {msg.title}
                          </h4>
                          <div className="flex items-center gap-1.5 flex-wrap my-0.5">
                            <span className="bg-[#fff1f2] dark:bg-rose-500/15 text-[#f43f5e] dark:text-rose-400 text-[9px] font-black px-2 py-0.5 rounded-full uppercase inline-block">
                              {msg.badge || 'LIVE'}
                            </span>
                            {(() => {
                              const catStyle = getCategoryGradient(msg.type);
                              return (
                                <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider border ${catStyle.border}`}>
                                  <span className={catStyle.textGradient}>
                                    {msg.type}
                                  </span>
                                </span>
                              );
                            })()}
                          </div>
                          <p
                            className="text-[12px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-snug"
                            style={{ color: msg.descriptionColor || undefined }}
                          >
                            {msg.description}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="flex-1 flex items-center justify-center text-center p-6 text-slate-400 text-xs">
                      No live notices active to preview.
                    </div>
                  )}
                </div>

                {/* Bottom Rainbow button */}
                <div className="mt-auto pt-3 z-10">
                  <div
                    className="w-full py-[13px] rounded-full font-bold text-white text-[15px] shadow-[0_8px_20px_rgba(251,113,133,0.25)] flex items-center justify-center gap-2 cursor-pointer"
                    style={{ background: 'linear-gradient(to right, #f43f5e, #f97316, #eab308, #10b981, #0ea5e9)' }}
                  >
                    See All Notices <ChevronRight className="w-5 h-5" strokeWidth={2.5} />
                  </div>
                </div>

              </div>
            </div>
          </div>
        </div>
      )}

      {/* ──────────────── MODAL: CREATE / EDIT NOTICE (2-Column Glassmorphic Layout) ──────────────── */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-gradient-to-b from-[#f3f7ff] to-[#ebf2ff] border-2 border-[#0b3b99]/25 rounded-[1.5rem] w-full max-w-6xl shadow-[0_28px_70px_-12px_rgba(7,38,104,0.45)] overflow-hidden animate-in zoom-in-95 duration-300 max-h-[94vh] flex flex-col">

            {/* ── DEEP NAVY BLUE HEADER BAR (Matching Reference Screenshot) ── */}
            <div className="px-4 sm:px-6 py-3 bg-gradient-to-r from-[#072668] via-[#0c3c99] to-[#082c78] text-white flex flex-wrap justify-between items-center gap-3 shrink-0 shadow-md">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 text-white flex items-center justify-center shadow-inner shrink-0">
                  <Megaphone className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg font-black tracking-tight leading-tight truncate">
                    {editingNotice ? 'Edit Live Broadcast / Notice' : 'New Live Broadcast / Notice'}
                  </h3>
                  <p className="text-[11px] font-medium text-blue-100/85 truncate">
                    Create, Edit &amp; Manage Official Notices, Job Alerts and Updates
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, status: !formData.status })}
                  className={`px-3 py-1.5 rounded-full text-xs font-extrabold flex items-center gap-1.5 border transition-all cursor-pointer shadow-xs ${
                    formData.status
                      ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-400/50 text-white'
                      : 'bg-slate-700/80 hover:bg-slate-600 border-white/20 text-slate-200'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${formData.status ? 'bg-white animate-pulse' : 'bg-slate-400'}`} />
                  <span>{formData.status ? 'Live Site: Active' : 'Status: Draft'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowModalPreview((p) => !p)}
                  className={`px-3 py-1.5 rounded-full text-xs font-extrabold flex items-center gap-1.5 border transition-all cursor-pointer ${
                    showModalPreview
                      ? 'bg-blue-500 text-white border-blue-300'
                      : 'bg-white text-slate-800 hover:bg-blue-50 border-white'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview</span>
                </button>

                <button
                  type="button"
                  onClick={() => resetForm()}
                  className="px-3 py-1.5 rounded-full bg-white hover:bg-blue-50 text-slate-800 text-xs font-extrabold flex items-center gap-1.5 border border-white transition-all cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3 py-1.5 rounded-full bg-white hover:bg-rose-50 text-slate-800 hover:text-rose-600 text-xs font-extrabold flex items-center gap-1 border border-white transition-all cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Close</span>
                </button>
              </div>
            </div>

            {/* ── MODAL FORM BODY ── */}
            <form onSubmit={handleSubmit} className="p-3.5 sm:p-4 overflow-y-auto custom-scroll flex-1 flex flex-col gap-3">

              {/* Inline Live Card Preview Drawer (when Preview clicked) */}
              {showModalPreview && (
                <div className="bg-white/95 rounded-2xl p-3.5 border border-blue-200 shadow-sm flex items-center justify-between gap-3 animate-in fade-in duration-200">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-xl shrink-0">
                      {filePreview ? (
                        <img src={filePreview} alt="icon" className="w-8 h-8 object-contain rounded" />
                      ) : (
                        formData.icon || '📢'
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        {(Array.isArray(formData.badges) ? formData.badges : [formData.badge || 'LIVE']).map((b: string) => {
                          const opt = BADGE_OPTIONS.find((x) => x.id === b) || BADGE_OPTIONS[0];
                          return (
                            <span key={b} className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase border ${opt.box}`}>
                              <span className={`bg-gradient-to-r ${opt.gradient} bg-clip-text text-transparent`}>{b}</span>
                            </span>
                          );
                        })}
                        <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${getCategoryGradient(formData.type).border}`}>
                          <span className={getCategoryGradient(formData.type).textGradient}>{formData.type}</span>
                        </span>
                      </div>
                      <p className="text-sm font-black truncate" style={formData.titleColor ? { color: formData.titleColor } : undefined}>
                        {formData.title || 'Notice Headline Preview...'}
                      </p>
                      <p className="text-xs truncate" style={formData.descriptionColor ? { color: formData.descriptionColor } : undefined}>
                        {formData.shortDescription || formData.description || 'Short description preview...'}
                      </p>
                    </div>
                  </div>
                  {formData.actionUrl && (
                    <span
                      className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold text-white shrink-0 ${
                        formData.actionButtonStyle === 'gradient' ? '' : 'bg-blue-600'
                      }`}
                      style={formData.actionButtonStyle === 'gradient' ? { background: 'linear-gradient(90deg, #06b6d4 0%, #2563eb 45%, #ec4899 80%, #f59e0b 100%)' } : undefined}
                    >
                      {formData.actionText || 'View Full Details'}
                    </span>
                  )}
                </div>
              )}

              {/* ── TOP SECTION: Notice Details (Left) + Appearance, Key Info, Dates & Validity (Right) ── */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">

                {/* LEFT: Card 1 - Notice Details */}
                <div className="lg:col-span-5 bg-white/95 rounded-2xl p-4 border border-white shadow-xs flex flex-col gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-slate-900 leading-none">Notice Details</h4>
                      <p className="text-[10px] text-slate-500 font-medium mt-0.5">Add headline, short preview and full details.</p>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-extrabold text-slate-700 block">
                      Notice Headline / Title <span className="text-rose-500">*</span>
                    </label>
                    <input
                      required
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      className="w-full px-3.5 py-2 bg-slate-50/80 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:border-blue-400 focus:bg-white transition-colors"
                      placeholder="e.g. Uttar Pradesh Teacher Eligibility Test (UPTET)"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-extrabold text-slate-700 block">
                      Short Description (Card Preview) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      value={formData.shortDescription}
                      onChange={(e) => setFormData({ ...formData, shortDescription: e.target.value })}
                      className="w-full px-3.5 py-2 bg-slate-50/80 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:border-blue-400 focus:bg-white transition-colors"
                      placeholder="e.g. UPTET 2026 - Primary (I-V) & Junior (VI-VIII) Exam"
                    />
                  </div>

                  <div className="space-y-1 flex-1 flex flex-col">
                    <label className="text-[11px] font-extrabold text-slate-700 block">
                      Full Description <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      required
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      className="w-full flex-1 min-h-[150px] px-3.5 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 outline-none focus:border-blue-400 focus:bg-white transition-colors resize-none leading-relaxed"
                      placeholder="Provide full description, eligibility, dates, offers, or instructions..."
                    />
                  </div>
                </div>

                {/* RIGHT COLUMN */}
                <div className="lg:col-span-7 flex flex-col gap-3">

                  {/* Card 2: Appearance & Style */}
                  <div className="bg-white/95 rounded-2xl p-3.5 border border-white shadow-xs space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                          <Palette className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-sm font-black text-slate-900 leading-none">Appearance &amp; Style</h4>
                          <p className="text-[10px] text-slate-500 font-medium mt-0.5">Set colors, text style and badges for this notice.</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, titleColor: '', descriptionColor: '' })}
                        className="text-[11px] font-bold text-blue-600 hover:text-blue-800 inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Reset Colors</span>
                      </button>
                    </div>

                    {/* Title & Description Font Colors */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <span className="text-[11px] text-slate-700 font-bold block">Title Font Color</span>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={formData.titleColor || '#059669'}
                            onChange={(e) => setFormData({ ...formData, titleColor: e.target.value })}
                            className="w-8 h-8 p-0.5 rounded-lg border border-slate-200 cursor-pointer bg-white shrink-0"
                          />
                          <input
                            type="text"
                            value={formData.titleColor}
                            onChange={(e) => setFormData({ ...formData, titleColor: e.target.value })}
                            placeholder="#059669 (Default)"
                            className="flex-1 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-800 outline-none"
                          />
                        </div>
                        <div className="flex items-center gap-1.5">
                          {[
                            { color: '#0f172a', name: 'Dark' },
                            { color: '#2563eb', name: 'Blue' },
                            { color: '#059669', name: 'Green' },
                            { color: '#dc2626', name: 'Red' },
                            { color: '#d97706', name: 'Amber' },
                            { color: '#7c3aed', name: 'Purple' }
                          ].map(swatch => (
                            <button
                              key={swatch.color}
                              type="button"
                              onClick={() => setFormData({ ...formData, titleColor: swatch.color })}
                              style={{ backgroundColor: swatch.color }}
                              className={`w-4.5 h-4.5 rounded-full border border-white shadow-xs transition-transform hover:scale-125 cursor-pointer ${formData.titleColor === swatch.color ? 'ring-2 ring-blue-500 scale-110' : ''}`}
                              title={swatch.name}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <span className="text-[11px] text-slate-700 font-bold block">Description Font Color</span>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={formData.descriptionColor || '#475569'}
                            onChange={(e) => setFormData({ ...formData, descriptionColor: e.target.value })}
                            className="w-8 h-8 p-0.5 rounded-lg border border-slate-200 cursor-pointer bg-white shrink-0"
                          />
                          <input
                            type="text"
                            value={formData.descriptionColor}
                            onChange={(e) => setFormData({ ...formData, descriptionColor: e.target.value })}
                            placeholder="#475569 (Default)"
                            className="flex-1 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-800 outline-none"
                          />
                        </div>
                        <div className="flex items-center gap-1.5">
                          {[
                            { color: '#475569', name: 'Slate' },
                            { color: '#1e293b', name: 'Charcoal' },
                            { color: '#1e40af', name: 'Navy' },
                            { color: '#065f46', name: 'Forest' },
                            { color: '#991b1b', name: 'Wine' },
                            { color: '#78350f', name: 'Bronze' }
                          ].map(swatch => (
                            <button
                              key={swatch.color}
                              type="button"
                              onClick={() => setFormData({ ...formData, descriptionColor: swatch.color })}
                              style={{ backgroundColor: swatch.color }}
                              className={`w-4.5 h-4.5 rounded-full border border-white shadow-xs transition-transform hover:scale-125 cursor-pointer ${formData.descriptionColor === swatch.color ? 'ring-2 ring-blue-500 scale-110' : ''}`}
                              title={swatch.name}
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Multi-Select Gradient Badges (Matching Screenshot + Gradient Effect!) */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <label className="text-[11px] font-bold text-slate-700">
                          Select Badges (You can choose multiple)
                        </label>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold text-slate-400">Custom Tag:</span>
                          <input
                            value={formData.badge}
                            onChange={(e) => setFormData({ ...formData, badge: e.target.value })}
                            className="w-24 px-2 py-0.5 bg-slate-50 border border-slate-200 rounded-md text-[10px] font-extrabold text-slate-800 outline-none focus:border-blue-400"
                            placeholder="LIVE"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                        {BADGE_OPTIONS.map((b) => {
                          const isChecked = Array.isArray(formData.badges) && formData.badges.includes(b.id);
                          return (
                            <button
                              key={b.id}
                              type="button"
                              onClick={() => toggleBadgeOption(b.id)}
                              className={`py-1.5 px-2 rounded-xl border text-center transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                                isChecked
                                  ? `${b.box} shadow-xs ring-1 ring-inset ring-current/15`
                                  : 'bg-slate-50/70 border-slate-200 hover:bg-white'
                              }`}
                            >
                              <span
                                className={`w-3.5 h-3.5 rounded flex items-center justify-center border text-white shrink-0 ${
                                  isChecked ? b.check : 'bg-white border-slate-300'
                                }`}
                              >
                                {isChecked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                              </span>
                              <span className={`text-[10px] font-black uppercase tracking-wide bg-gradient-to-r ${b.gradient} bg-clip-text text-transparent`}>
                                {b.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Existing Category Type (Letter Gradient Style) preserved */}
                    <div className="flex items-center justify-between gap-2 flex-wrap pt-0.5">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Letter Gradient Style:</span>
                      <div className="flex flex-wrap gap-1">
                        {CATEGORIES.map((cat) => {
                          const isSelected = formData.type === cat;
                          const catGrad = getCategoryGradient(cat);
                          return (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => setFormData({ ...formData, type: cat })}
                              className={`py-0.5 px-2 rounded-full border text-[10px] transition-all cursor-pointer flex items-center gap-1 ${
                                isSelected
                                  ? 'bg-white border-purple-500 ring-1 ring-purple-500/30 shadow-2xs'
                                  : 'bg-slate-50/80 border-slate-200 hover:border-slate-300'
                              }`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${catGrad.dot}`} />
                              <span className={catGrad.textGradient}>{cat}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Card 3: Key Information (Quick Info) */}
                  <div className="bg-white/95 rounded-2xl p-3.5 border border-white shadow-xs space-y-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                        <Briefcase className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-slate-900 leading-none">
                          Key Information <span className="text-slate-400 font-bold">(Quick Info)</span>
                        </h4>
                        <p className="text-[10px] text-slate-500 font-medium mt-0.5">Show main details on notice card (recommended).</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div>
                        <label className="text-[10px] font-bold text-slate-600 flex items-center gap-1 mb-1">
                          <User className="w-3 h-3 text-blue-500" /> Post Name
                        </label>
                        <input
                          value={formData.postName}
                          onChange={(e) => setFormData({ ...formData, postName: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold text-slate-800 outline-none focus:border-blue-400"
                          placeholder="Primary & Junior"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-600 flex items-center gap-1 mb-1">
                          <Users className="w-3 h-3 text-orange-500" /> Total Posts
                        </label>
                        <input
                          value={formData.totalPosts}
                          onChange={(e) => setFormData({ ...formData, totalPosts: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold text-slate-800 outline-none focus:border-blue-400"
                          placeholder="TBA / 365"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-600 flex items-center gap-1 mb-1">
                          <GraduationCap className="w-3 h-3 text-indigo-500" /> Qualification
                        </label>
                        <input
                          value={formData.qualification}
                          onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold text-slate-800 outline-none focus:border-blue-400"
                          placeholder="12th / Graduate"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-600 flex items-center gap-1 mb-1">
                          <Award className="w-3 h-3 text-amber-500" /> Highest Qual.
                        </label>
                        <input
                          value={formData.highestQualification}
                          onChange={(e) => setFormData({ ...formData, highestQualification: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold text-slate-800 outline-none focus:border-blue-400"
                          placeholder="As per Notice"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Row: Application Dates + Notice Validity */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    {/* Application Dates */}
                    <div className="sm:col-span-8 bg-white/95 rounded-2xl p-3.5 border border-white shadow-xs space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-sky-50 text-blue-600 flex items-center justify-center shrink-0">
                            <Calendar className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <h4 className="text-xs font-black text-slate-900 leading-none">Application Dates</h4>
                            <p className="text-[10px] text-slate-500 font-medium mt-0.5">Set application start and last date.</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              const now = new Date();
                              const y = now.getFullYear();
                              const m = String(now.getMonth() + 1).padStart(2, '0');
                              const d = String(now.getDate()).padStart(2, '0');
                              setFormData({ ...formData, startDate: `${y}-${m}-${d}T00:00` });
                            }}
                            className="text-[9px] font-black uppercase text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md cursor-pointer"
                          >
                            Today
                          </button>
                          {!formData.isLifetime && (
                            <button
                              type="button"
                              onClick={() => {
                                const now = new Date();
                                now.setDate(now.getDate() + 30);
                                const y = now.getFullYear();
                                const m = String(now.getMonth() + 1).padStart(2, '0');
                                const d = String(now.getDate()).padStart(2, '0');
                                setFormData({ ...formData, expiryDate: `${y}-${m}-${d}T23:59` });
                              }}
                              className="text-[9px] font-black uppercase text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md cursor-pointer"
                            >
                              +30d
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <span className="text-[10px] text-slate-700 font-bold block mb-1">Application Start Date</span>
                          <input
                            type="datetime-local"
                            value={formData.startDate}
                            onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                            className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold text-slate-800 outline-none focus:border-blue-400"
                          />
                        </div>
                        <div>
                          <span className="text-[10px] text-rose-600 font-bold block mb-1">
                            Last Date to Apply {!formData.isLifetime ? '' : '(Lifetime)'}
                          </span>
                          <input
                            type="datetime-local"
                            disabled={formData.isLifetime}
                            value={formData.expiryDate}
                            onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                            className={`w-full px-2.5 py-1.5 bg-rose-50/60 border border-rose-200 rounded-xl text-[11px] font-bold text-rose-900 outline-none focus:border-rose-400 ${formData.isLifetime ? 'opacity-40 cursor-not-allowed' : ''}`}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Notice Validity */}
                    <div className="sm:col-span-4 bg-white/95 rounded-2xl p-3.5 border border-white shadow-xs flex flex-col justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                          <Clock className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <h4 className="text-xs font-black text-slate-900 leading-none">Notice Validity</h4>
                          <p className="text-[10px] text-slate-500 font-medium mt-0.5">Control expiry behavior.</p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, isLifetime: !formData.isLifetime })}
                        className={`w-full px-3 py-2 rounded-xl border flex items-center gap-2.5 text-left transition-all cursor-pointer ${
                          formData.isLifetime
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : 'bg-slate-50 border-slate-200 text-slate-700'
                        }`}
                      >
                        <div className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${formData.isLifetime ? 'bg-emerald-500 justify-end' : 'bg-slate-300 justify-start'}`}>
                          <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
                        </div>
                        <span className="text-[11px] font-extrabold leading-tight">
                          Lifetime Notice (Never Expires)
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* ── BOTTOM 3-COLUMN GRID (Notice Type & Icon | Action Link | SEO Optional) ── */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">

                {/* Card 4: Notice Type & Icon (All Existing Icon Options Preserved!) */}
                <div className="lg:col-span-4 bg-white/95 rounded-2xl p-3.5 border border-white shadow-xs space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                      <ImageIcon className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-slate-900 leading-none">Notice Type &amp; Icon</h4>
                      <p className="text-[10px] text-slate-500 font-medium mt-0.5">Choose notice type, category and display icon.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-bold text-slate-700 block mb-1">Notice Category</label>
                      <select
                        value={formData.noticeCategory || 'Job Vacancy'}
                        onChange={(e) => setFormData({ ...formData, noticeCategory: e.target.value })}
                        className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold text-slate-800 outline-none focus:border-blue-400 cursor-pointer"
                      >
                        <option value="Job Vacancy">💼 Job Vacancy</option>
                        <option value="Admit Card">🪪 Admit Card</option>
                        <option value="Result">🏆 Result</option>
                        <option value="Govt Scheme">🏛️ Govt Scheme</option>
                        <option value="Festival Offer">🎉 Festival / Offer</option>
                        <option value="Important Alert">⚡ Important Alert</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-700 block mb-1">Priority Level</label>
                      <select
                        value={formData.priority}
                        onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                        className="w-full px-2.5 py-1.5 bg-amber-50/60 border border-amber-200 rounded-xl text-[11px] font-bold text-amber-900 outline-none focus:border-amber-400 cursor-pointer"
                      >
                        <option value="High">⭐ High (Important)</option>
                        <option value="Normal">Normal Priority</option>
                        <option value="Low">Low Priority</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-slate-700 block mb-1">Select Icon / Emoji</span>
                    <div className="grid grid-cols-6 gap-1">
                      {QUICK_ICON_CARDS.map((item) => {
                        const isPicked = formData.icon === item.key && !selectedFile;
                        return (
                          <button
                            key={item.label}
                            type="button"
                            onClick={() => {
                              setFormData({ ...formData, icon: item.key, iconType: 'emoji' });
                              setSelectedFile(null);
                              setFilePreview(null);
                            }}
                            className={`py-1.5 px-1 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
                              isPicked
                                ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-white'
                            }`}
                          >
                            <span className="text-sm leading-none">{item.key}</span>
                            <span className="text-[8px] font-bold truncate max-w-full">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* All 10 existing presets + custom emoji + file upload preserved */}
                  <div className="flex flex-wrap gap-1">
                    {EMOJI_PRESETS.map((item) => (
                      <button
                        key={item.emoji}
                        type="button"
                        onClick={() => {
                          setFormData({ ...formData, icon: item.emoji, iconType: 'emoji' });
                          setSelectedFile(null);
                          setFilePreview(null);
                        }}
                        title={item.label}
                        className={`w-6 h-6 rounded-lg border text-xs flex items-center justify-center cursor-pointer transition-all ${
                          formData.icon === item.emoji && !selectedFile
                            ? 'bg-blue-600 border-blue-600 scale-105 shadow-xs'
                            : 'bg-slate-50 border-slate-200 hover:bg-white'
                        }`}
                      >
                        {item.emoji}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={formData.icon}
                      onChange={(e) => {
                        setFormData({ ...formData, icon: e.target.value, iconType: 'emoji' });
                        setSelectedFile(null);
                        setFilePreview(null);
                      }}
                      className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-bold text-slate-800 outline-none"
                      placeholder="Custom emoji"
                    />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          setSelectedFile(e.target.files[0]);
                          setFilePreview(URL.createObjectURL(e.target.files[0]));
                          setFormData({ ...formData, iconType: 'image' });
                        }
                      }}
                      className="w-full text-[10px] text-slate-500 file:mr-1.5 file:py-1 file:px-2 file:rounded-lg file:border-0 file:text-[10px] file:font-black file:bg-blue-50 file:text-blue-700 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Card 5: Action Link (Official Website) */}
                <div className="lg:col-span-5 bg-white/95 rounded-2xl p-3.5 border border-white shadow-xs space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      <Link2 className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-slate-900 leading-none">Action Link (Official Website)</h4>
                      <p className="text-[10px] text-slate-500 font-medium mt-0.5">Add button text and official URL for more details.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[10px] font-bold text-slate-700 block mb-1">Button Label</label>
                      <input
                        value={formData.actionText}
                        onChange={(e) => setFormData({ ...formData, actionText: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-blue-400"
                        placeholder="View Full Details"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-700 block mb-1">Official URL / Route</label>
                      <div className="relative flex items-center">
                        <input
                          value={formData.actionUrl}
                          onChange={(e) => setFormData({ ...formData, actionUrl: e.target.value })}
                          className="w-full pl-3 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-blue-400"
                          placeholder="e.g. /services/pan or https://..."
                        />
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 pointer-events-none" />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-600 block">Apply Now Button Color Style</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, actionButtonStyle: 'blue' })}
                        className={`py-1.5 px-3 rounded-full border text-[11px] font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                          formData.actionButtonStyle !== 'gradient'
                            ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <span className="w-2 h-2 rounded-full border border-current" />
                        <span>Solid Blue</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, actionButtonStyle: 'gradient' })}
                        className={`py-1.5 px-3 rounded-full border text-[11px] font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                          formData.actionButtonStyle === 'gradient'
                            ? 'text-white border-transparent shadow-xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                        style={formData.actionButtonStyle === 'gradient' ? { background: 'linear-gradient(90deg, #06b6d4 0%, #2563eb 45%, #ec4899 80%, #f59e0b 100%)' } : undefined}
                      >
                        <span className="w-2 h-2 rounded-full border border-current" />
                        <span>Multicolor Gradient</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Card 6: SEO (Optional) */}
                <div className="lg:col-span-3 bg-white/95 rounded-2xl p-3.5 border border-white shadow-xs space-y-2.5 flex flex-col justify-between">
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-sky-50 text-blue-600 flex items-center justify-center shrink-0">
                        <Tag className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-slate-900 leading-none">
                          SEO <span className="text-slate-400 font-bold">(Optional)</span>
                        </h4>
                        <p className="text-[10px] text-slate-500 font-medium mt-0.5">Help this notice rank better on search.</p>
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-700 block mb-1">Meta Keywords</label>
                      <textarea
                        value={formData.metaKeywords}
                        onChange={(e) => setFormData({ ...formData, metaKeywords: e.target.value })}
                        className="w-full h-20 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-blue-400 resize-none"
                        placeholder="e.g. UPTET 2026, UP Teacher, UPESSC, Primary Teacher"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* ── FOOTER 3-BUTTON BAR (Save as Draft | Update Notice | Publish Live) ── */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-1 shrink-0">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => submitWithStatus(false)}
                  className="sm:col-span-3 py-2.5 px-4 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-extrabold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-2xs disabled:opacity-50"
                >
                  <Save className="w-4 h-4 text-blue-600" />
                  <span>Save as Draft</span>
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="sm:col-span-5 py-2.5 px-5 rounded-full text-white font-black text-xs uppercase tracking-wider transition-all shadow-lg shadow-blue-500/25 hover:brightness-105 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  <span>{editingNotice ? 'Update Notice' : 'Create Notice'}</span>
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => submitWithStatus(true)}
                  className="sm:col-span-4 py-2.5 px-5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-wider transition-all shadow-lg shadow-emerald-600/25 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Radio className="w-4 h-4" />
                  <span>Publish Live</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default LiveNoticesManager;
