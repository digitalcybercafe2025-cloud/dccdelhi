import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Plus, Trash2, Edit3, Save, X, MoveUp, MoveDown, Zap, AlertTriangle,
  Megaphone, CreditCard, Loader2, Calendar, Copy, Eye, Sliders, RefreshCw,
  Clock, CheckCircle, Image as ImageIcon, Sparkles, ExternalLink, Play, Pause, ChevronRight, BellRing,
  Layers, Search, LayoutGrid, List, ArrowUpDown, FileText, Palette, Link2, Tag, RotateCcw
} from 'lucide-react';
import api, { getMediaUrl } from '../../api/axios';

interface Notice {
  _id: string;
  title: string;
  description: string;
  shortDescription?: string;
  type: string;
  badge: string;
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
    badge: 'LIVE',
    icon: '⚡',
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
    setFormData({
      title: '',
      shortDescription: '',
      description: '',
      type: 'Important',
      badge: 'LIVE',
      icon: '⚡',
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
      status: true,
      order: notices.length,
    });
  };

  const openEdit = (notice: Notice) => {
    setEditingNotice(notice);
    setSelectedFile(null);
    setFilePreview(notice.iconImage ? getMediaUrl(notice.iconImage) : null);
    setFormData({
      title: notice.title || '',
      shortDescription: notice.shortDescription || '',
      description: notice.description || '',
      type: notice.type || 'Important',
      badge: notice.badge || 'LIVE',
      icon: notice.icon || '⚡',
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
      status: notice.status !== false,
      order: notice.order || 0,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const payload = { ...formData };
    if (payload.actionUrl?.trim() && !payload.actionText?.trim()) {
      payload.actionText = 'Apply Now';
    }
    try {
      if (selectedFile) {
        const data = new FormData();
        Object.keys(payload).forEach((key) => {
          if (payload[key] !== undefined && payload[key] !== null) {
            data.append(key, payload[key]);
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
        // Send as clean JSON when no file upload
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/55 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-gradient-to-b from-[#f3f7ff] to-[#ebf2ff] border border-white/90 rounded-3xl w-full max-w-5xl shadow-[0_24px_60px_-12px_rgba(15,23,42,0.3)] overflow-hidden animate-in zoom-in-95 duration-300 max-h-[92vh] flex flex-col">

            {/* Modal Header */}
            <div className="px-6 py-3.5 border-b border-white/80 flex justify-between items-center bg-white/65 backdrop-blur-md shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-blue-500/25">
                  <Megaphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900 tracking-tight leading-tight">
                    {editingNotice ? (
                      <>EDIT <span className="text-blue-600">LIVE BROADCAST</span></>
                    ) : (
                      <>NEW <span className="text-blue-600">LIVE BROADCAST</span></>
                    )}
                  </h3>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-0.5">
                    Official Notice &amp; Alert Configuration
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-9 h-9 bg-white/90 hover:bg-white rounded-xl border border-slate-200/80 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-all cursor-pointer shadow-2xs"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="p-4 sm:p-5 overflow-y-auto custom-scroll flex-1 flex flex-col gap-4">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">

                {/* ── LEFT COLUMN (Notice Content + Notice Icon) ── */}
                <div className="lg:col-span-5 flex flex-col gap-4">
                  {/* Card 1: Notice Content */}
                  <div className="bg-white/95 rounded-2xl p-4 border border-white/90 shadow-xs space-y-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-extrabold text-slate-900 leading-none">Notice Content</h4>
                        <p className="text-[10px] text-slate-500 font-medium mt-0.5">Add headline, short preview and full details for the live notice.</p>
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
                        placeholder="e.g. UPPSC Civil Judge Recruitment 2026"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-extrabold text-slate-700 block">
                        Short Description (Card Preview)
                      </label>
                      <input
                        value={formData.shortDescription}
                        onChange={(e) => setFormData({ ...formData, shortDescription: e.target.value })}
                        className="w-full px-3.5 py-2 bg-slate-50/80 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:border-blue-400 focus:bg-white transition-colors"
                        placeholder="Short 1-2 sentence preview"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-extrabold text-slate-700 block">
                        Full Description <span className="text-rose-500">*</span>
                      </label>
                      <textarea
                        required
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        className="w-full px-3.5 py-2 bg-slate-50/80 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 outline-none focus:border-blue-400 focus:bg-white transition-colors h-28 resize-none leading-relaxed"
                        placeholder="Provide full description, offers, requirements, or instructions..."
                      />
                    </div>
                  </div>

                  {/* Card 2: Notice Icon */}
                  <div className="bg-white/95 rounded-2xl p-4 border border-white/90 shadow-xs space-y-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                        <ImageIcon className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-extrabold text-slate-900 leading-none">Notice Icon</h4>
                        <p className="text-[10px] text-slate-500 font-medium mt-0.5">Select a preset icon or use a custom emoji or upload your own.</p>
                      </div>
                    </div>

                    {/* Preset Emojis */}
                    <div className="grid grid-cols-5 gap-1.5">
                      {EMOJI_PRESETS.map((item) => {
                        const isPicked = formData.icon === item.emoji && !selectedFile;
                        return (
                          <button
                            key={item.emoji}
                            type="button"
                            onClick={() => {
                              setFormData({ ...formData, icon: item.emoji, iconType: 'emoji' });
                              setSelectedFile(null);
                              setFilePreview(null);
                            }}
                            className={`py-1.5 px-1 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
                              isPicked
                                ? 'bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-500/25'
                                : 'bg-slate-50/80 text-slate-700 border-slate-200/80 hover:bg-white hover:border-blue-300'
                            }`}
                          >
                            <span className="text-base leading-none">{item.emoji}</span>
                            <span className="text-[9px] font-bold truncate max-w-full">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <span className="text-[10px] text-slate-600 font-bold block mb-1">Custom Emoji</span>
                        <input
                          value={formData.icon}
                          onChange={(e) => {
                            setFormData({ ...formData, icon: e.target.value, iconType: 'emoji' });
                            setSelectedFile(null);
                            setFilePreview(null);
                          }}
                          className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-blue-400"
                          placeholder="e.g. 🎁, 🚀"
                        />
                      </div>

                      <div>
                        <span className="text-[10px] text-slate-600 font-bold block mb-1">Or Upload Custom Icon Image</span>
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
                          className="w-full text-[10px] text-slate-500 file:mr-2 file:py-1.5 file:px-2.5 file:rounded-lg file:border-0 file:text-[10px] file:font-black file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                        />
                      </div>
                    </div>

                    {filePreview && (
                      <div className="flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl bg-emerald-50/70 border border-emerald-200/80">
                        <div className="flex items-center gap-2.5">
                          <img src={filePreview} alt="Preview" className="w-8 h-8 object-contain rounded-lg bg-white border border-slate-200 p-0.5" />
                          <span className="text-xs text-slate-700 font-bold">Image icon selected</span>
                        </div>
                        <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                      </div>
                    )}
                  </div>
                </div>

                {/* ── RIGHT COLUMN (Appearance + Action Link + Scheduling & Expiry) ── */}
                <div className="lg:col-span-7 flex flex-col gap-4">
                  {/* Card 3: Appearance */}
                  <div className="bg-white/95 rounded-2xl p-4 border border-white/90 shadow-xs space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                          <Palette className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-sm font-extrabold text-slate-900 leading-none">Appearance</h4>
                          <p className="text-[10px] text-slate-500 font-medium mt-0.5">Set colors, category, badge text and priority for the notice.</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, titleColor: '', descriptionColor: '' })}
                        className="text-[11px] font-bold text-blue-600 hover:text-blue-800 inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Reset to Defaults</span>
                      </button>
                    </div>

                    {/* Title & Description Font Colors */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <span className="text-[11px] text-slate-700 font-bold block">Title Font Color</span>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={formData.titleColor || '#0f172a'}
                            onChange={(e) => setFormData({ ...formData, titleColor: e.target.value })}
                            className="w-8 h-8 p-0.5 rounded-lg border border-slate-200 cursor-pointer bg-white shrink-0"
                          />
                          <input
                            type="text"
                            value={formData.titleColor}
                            onChange={(e) => setFormData({ ...formData, titleColor: e.target.value })}
                            placeholder="#0f172a (Default)"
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

                    {/* Category Type */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-700 block">
                        Category Type (Letter Gradient Style)
                      </label>
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                        {CATEGORIES.map((cat) => {
                          const isSelected = formData.type === cat;
                          const catGrad = getCategoryGradient(cat);
                          return (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => setFormData({ ...formData, type: cat })}
                              className={`py-1.5 px-2 rounded-full border text-center transition-all cursor-pointer flex items-center justify-center gap-1 ${
                                isSelected
                                  ? 'bg-white border-purple-500 ring-2 ring-purple-500/20 shadow-sm'
                                  : 'bg-slate-50/80 border-slate-200 hover:border-slate-300'
                              }`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${catGrad.dot}`} />
                              <span className={`text-[10px] font-black uppercase tracking-wide ${catGrad.textGradient}`}>
                                {cat}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Badge Text + Priority Order */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-700 block">Badge Text</label>
                        <div className="relative flex items-center">
                          <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-3" />
                          <input
                            value={formData.badge}
                            onChange={(e) => setFormData({ ...formData, badge: e.target.value })}
                            className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-blue-400"
                            placeholder="LIVE"
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-700 block">Priority Order</label>
                        <select
                          value={formData.priority}
                          onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-blue-400 cursor-pointer"
                        >
                          <option value="Normal">Normal Priority</option>
                          <option value="High">High Priority (Top Placement)</option>
                          <option value="Low">Low Priority</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Card 4: Action Link */}
                  <div className="bg-white/95 rounded-2xl p-4 border border-white/90 shadow-xs space-y-2.5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                        <Link2 className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-extrabold text-slate-900 leading-none">Action Link</h4>
                        <p className="text-[10px] text-slate-500 font-medium mt-0.5">Configure action button text, link and its visual style.</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-700 block">Action Button Label (Optional)</label>
                        <input
                          value={formData.actionText}
                          onChange={(e) => setFormData({ ...formData, actionText: e.target.value })}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-blue-400"
                          placeholder="Apply Now or View Details"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-700 block">Action URL / Route (Optional)</label>
                        <input
                          value={formData.actionUrl}
                          onChange={(e) => setFormData({ ...formData, actionUrl: e.target.value })}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-blue-400"
                          placeholder="e.g. /services/pan or https://..."
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-700 block">Apply Now Button Color Style</label>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, actionButtonStyle: 'blue' })}
                          className={`py-2 px-3 rounded-full border text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                            formData.actionButtonStyle !== 'gradient'
                              ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          <span className="w-2.5 h-2.5 rounded-full border border-current" />
                          <span>Solid Blue (Classic)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, actionButtonStyle: 'gradient' })}
                          className={`py-2 px-3 rounded-full border text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                            formData.actionButtonStyle === 'gradient'
                              ? 'text-white border-transparent shadow-sm'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                          style={formData.actionButtonStyle === 'gradient' ? { background: 'linear-gradient(90deg, #06b6d4 0%, #2563eb 45%, #ec4899 80%, #f59e0b 100%)' } : undefined}
                        >
                          <span className="w-2.5 h-2.5 rounded-full border border-current" />
                          <span>Multicolor Gradient</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Card 5: Scheduling & Expiry */}
                  <div className="bg-white/95 rounded-2xl p-4 border border-white/90 shadow-xs space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-sky-50 text-blue-600 flex items-center justify-center shrink-0">
                          <Calendar className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-sm font-extrabold text-slate-900 leading-none">Scheduling &amp; Expiry</h4>
                          <p className="text-[10px] text-slate-500 font-medium mt-0.5">Set start and end time or make it a lifetime notice.</p>
                        </div>
                      </div>

                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.isLifetime}
                          onChange={(e) => setFormData({ ...formData, isLifetime: e.target.checked })}
                          className="w-4 h-4 text-emerald-600 rounded cursor-pointer"
                        />
                        <span className="text-xs font-extrabold text-emerald-600">
                          Lifetime Notice (Never Expires)
                        </span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] text-slate-600 font-bold">Start Date &amp; Time (Optional)</span>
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
                            Today 12:00 AM
                          </button>
                        </div>
                        <input
                          type="datetime-local"
                          value={formData.startDate}
                          onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-blue-400"
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] text-slate-600 font-bold">
                            Expiry Date {!formData.isLifetime ? '(Auto Removal)' : '(Lifetime)'}
                          </span>
                          {!formData.isLifetime && (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  const now = new Date();
                                  const y = now.getFullYear();
                                  const m = String(now.getMonth() + 1).padStart(2, '0');
                                  const d = String(now.getDate()).padStart(2, '0');
                                  setFormData({ ...formData, expiryDate: `${y}-${m}-${d}T00:00` });
                                }}
                                className="text-[9px] font-black uppercase text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md cursor-pointer"
                              >
                                Today 12:00 AM
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const now = new Date();
                                  now.setDate(now.getDate() + 30);
                                  const y = now.getFullYear();
                                  const m = String(now.getMonth() + 1).padStart(2, '0');
                                  const d = String(now.getDate()).padStart(2, '0');
                                  setFormData({ ...formData, expiryDate: `${y}-${m}-${d}T00:00` });
                                }}
                                className="text-[9px] font-black uppercase text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md cursor-pointer"
                              >
                                +30d
                              </button>
                            </div>
                          )}
                        </div>
                        <input
                          type="datetime-local"
                          disabled={formData.isLifetime}
                          value={formData.expiryDate}
                          onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                          className={`w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-blue-400 ${formData.isLifetime ? 'opacity-40 cursor-not-allowed' : ''}`}
                        />
                      </div>
                    </div>

                    {/* Broadcast Status Bar */}
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, status: !formData.status })}
                      className={`w-full py-2.5 rounded-xl border text-xs font-black transition-all cursor-pointer ${
                        formData.status
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          : 'bg-slate-100 border-slate-200 text-slate-500'
                      }`}
                    >
                      {formData.status ? '● NOTICE WILL BE BROADCAST LIVE' : '○ NOTICE IS DISABLED (DRAFT)'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Footer Buttons */}
              <div className="flex items-center gap-3 pt-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-7 py-3 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs flex items-center gap-2 transition-colors cursor-pointer shadow-2xs"
                >
                  <X size={15} />
                  <span>Cancel</span>
                </button>
                <button
                  disabled={submitting}
                  type="submit"
                  className="flex-1 py-3 rounded-full text-white font-black text-xs uppercase tracking-wider transition-all shadow-lg shadow-blue-500/25 hover:brightness-105 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                  style={{ background: 'linear-gradient(90deg, #06b6d4 0%, #2563eb 35%, #ec4899 72%, #f59e0b 100%)' }}
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Megaphone size={16} />}
                  {editingNotice ? 'UPDATE NOTICE' : 'BROADCAST NOTICE NOW'}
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
