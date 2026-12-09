import React, { useState, useEffect, useCallback } from 'react';
import api, { getMediaUrl } from '../../api/axios';
import { LayoutGrid, List, Settings as SettingsIcon, Plus, Star, Trash2, Edit2, CheckCircle2, XCircle, Sliders, Check, Link2, MessageSquare, BarChart3, Play, Pause, User, ArrowUpDown, Zap } from 'lucide-react';
import { FeedbackAndStatsPanel } from './FeedbackAndStatsPanel';

const labelCls = 'text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1.5';
const modalInputCls = 'w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-sm font-bold outline-none focus:border-indigo-400 transition-colors';

const EMPTY_FORM = { name: '', role: 'Customer', message: '', image: '', rating: 5, order: 0, imageFile: null as File | null };

const TestimonialsManager: React.FC = () => {
    const [testimonials, setTestimonials] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [viewMode, setViewMode] = useState<'grid' | 'list'>(() => (localStorage.getItem('testimonials_view_mode') as 'grid' | 'list') || 'grid');
    const [activeTab, setActiveTab] = useState<'reviews' | 'links' | 'feedbacks' | 'stats'>('reviews');
    const [showModal, setShowModal] = useState(false);
    const [showSettingsModal, setShowSettingsModal] = useState(false);
    const [editing, setEditing] = useState<any | null>(null);
    const [form, setForm] = useState(EMPTY_FORM);
    const [saving, setSaving] = useState(false);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [expandedId, setExpandedId] = useState<string | null>(null);

    // Testimonial & Footer Live Stats Settings
    const [tSettings, setTSettings] = useState({
        testimonialAutoplay: true,
        testimonialInterval: 5,
        testimonialMinRating: 4,
        testimonialShowAvatar: true,
        testimonialCardsDesktop: 8,
        testimonialAnimation: 'fade-pop',
        testimonialAnimationSpeed: 'normal',
        testimonialStagger: true,
        footerStatsEnabled: true,
        footerStatsMode: 'live',
        happyCustomersBase: 0,
        happyCustomersCustom: 0,
        happyCustomersVisible: true,
        avgRatingCustom: 0,
        avgRatingVisible: true,
        liveCountSource: 'visitors',
        liveCountBase: 0,
        liveCountCustom: 0,
        liveCountVisible: true
    });
    const [savingSettings, setSavingSettings] = useState(false);
    const [settingsSaved, setSettingsSaved] = useState(false);

    const fetchAll = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get('/testimonials/all');
            setTestimonials(res.data.data || []);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    }, []);

    const fetchSettings = useCallback(async () => {
        try {
            const res = await api.get('/settings');
            if (res.data?.data) {
                const s = res.data.data;
                setTSettings({
                    testimonialAutoplay: s.testimonialAutoplay !== undefined ? s.testimonialAutoplay : true,
                    testimonialInterval: s.testimonialInterval || 5,
                    testimonialMinRating: s.testimonialMinRating || 4,
                    testimonialShowAvatar: s.testimonialShowAvatar !== undefined ? s.testimonialShowAvatar : true,
                    testimonialCardsDesktop: s.testimonialCardsDesktop || 8,
                    testimonialAnimation: s.testimonialAnimation || 'fade-pop',
                    testimonialAnimationSpeed: s.testimonialAnimationSpeed || 'normal',
                    testimonialStagger: s.testimonialStagger !== undefined ? s.testimonialStagger : true,
                    footerStatsEnabled: s.footerStatsEnabled !== undefined ? s.footerStatsEnabled : true,
                    footerStatsMode: s.footerStatsMode || 'live',
                    happyCustomersBase: s.happyCustomersBase ?? 0,
                    happyCustomersCustom: s.happyCustomersCustom ?? 0,
                    happyCustomersVisible: s.happyCustomersVisible !== undefined ? s.happyCustomersVisible : true,
                    avgRatingCustom: s.avgRatingCustom ?? 0,
                    avgRatingVisible: s.avgRatingVisible !== undefined ? s.avgRatingVisible : true,
                    liveCountSource: s.liveCountSource || 'visitors',
                    liveCountBase: s.liveCountBase ?? 0,
                    liveCountCustom: s.liveCountCustom ?? 0,
                    liveCountVisible: s.liveCountVisible !== undefined ? s.liveCountVisible : true
                });
            }
        } catch (e) {
            console.error('Failed to load testimonial settings', e);
        }
    }, []);

    useEffect(() => {
        fetchAll();
        fetchSettings();
    }, [fetchAll, fetchSettings]);

    const handleViewModeChange = (mode: 'grid' | 'list') => {
        setViewMode(mode);
        localStorage.setItem('testimonials_view_mode', mode);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setForm(f => ({ ...f, imageFile: file }));
            const reader = new FileReader();
            reader.onloadend = () => setImagePreview(reader.result as string);
            reader.readAsDataURL(file);
        }
    };

    const openAdd = () => {
        setEditing(null);
        setForm(EMPTY_FORM);
        setImagePreview(null);
        setShowModal(true);
    };

    const openEdit = (t: any) => {
        setEditing(t);
        setForm({
            name: t.name,
            role: t.role || 'Customer',
            message: t.message,
            image: t.image || '',
            rating: t.rating || 5,
            order: t.order || 0,
            imageFile: null
        });
        setImagePreview(t.image ? getMediaUrl(t.image) : null);
        setShowModal(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            const fd = new FormData();
            fd.append('name', form.name);
            fd.append('role', form.role);
            fd.append('message', form.message);
            fd.append('rating', String(form.rating));
            fd.append('order', String(form.order));
            if (form.imageFile) {
                fd.append('image', form.imageFile);
            } else if (form.image) {
                fd.append('image', form.image);
            }
            const config = { headers: { 'Content-Type': 'multipart/form-data' } };
            if (editing) await api.put(`/testimonials/${editing._id}`, fd, config);
            else await api.post('/testimonials', fd, config);
            setShowModal(false);
            fetchAll();
        } catch (err: any) {
            console.error('Failed to save testimonial', err);
            const msg = err?.response?.data?.message || err?.message || 'Failed to save';
            alert(`Failed to save: ${msg}`);
        } finally {
            setSaving(false);
        }
    };

    const persistSettingsDirect = async (overrideSettings?: any) => {
        try {
            await api.put('/settings', overrideSettings || tSettings);
        } catch (err) {
            console.error('Failed to save settings', err);
            alert('Failed to save settings');
        }
    };

    const handleQuickAutoplayToggle = async () => {
        const nextVal = !tSettings.testimonialAutoplay;
        const updated = { ...tSettings, testimonialAutoplay: nextVal };
        setTSettings(updated);
        await persistSettingsDirect(updated);
    };

    const handleSaveSettings = async (e: React.FormEvent) => {
        e.preventDefault();
        setSavingSettings(true);
        setSettingsSaved(false);
        try {
            await api.put('/settings', tSettings);
            setSettingsSaved(true);
            setTimeout(() => {
                setSettingsSaved(false);
                setShowSettingsModal(false);
            }, 1200);
        } catch (err) {
            console.error('Failed to save settings', err);
            alert('Failed to save testimonial settings');
        } finally {
            setSavingSettings(false);
        }
    };

    const toggleActive = async (id: string) => {
        try {
            await api.patch(`/testimonials/${id}/toggle`);
            fetchAll();
        } catch {
            alert('Toggle failed');
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Are you sure you want to delete this testimonial?')) return;
        try {
            await api.delete(`/testimonials/${id}`);
            fetchAll();
        } catch {
            alert('Delete failed');
        }
    };

    return (
        <div className="space-y-4">
            {/* ── Top Header & Toolbar (Matching Screenshot) ── */}
            <div className="flex flex-col sm:flex-row gap-3.5 items-stretch sm:items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/25 shrink-0">
                        <MessageSquare className="w-5 h-5" />
                    </div>
                    <div>
                        <h2 className="text-xl font-black text-slate-800 tracking-tight leading-tight">Client Testimonials</h2>
                        <p className="text-slate-500 text-xs font-semibold mt-0.5">
                            {testimonials.length} Total •{' '}
                            <span className="text-emerald-600 font-bold">{testimonials.filter(t => t.active).length} Published</span>
                        </p>
                    </div>
                </div>

                {/* Right controls: Auto-Play -> Grid/List -> Settings -> + New Review */}
                <div className="flex flex-wrap items-center gap-2.5">
                    {/* Quick Auto-Play Toggle */}
                    <button
                        type="button"
                        onClick={handleQuickAutoplayToggle}
                        className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full font-bold text-xs border transition-all active:scale-95 cursor-pointer ${
                            tSettings.testimonialAutoplay
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                : 'bg-white/90 text-slate-500 border-slate-200 hover:bg-slate-100'
                        }`}
                        title="Toggle Public Website Testimonial Auto-Play"
                    >
                        {tSettings.testimonialAutoplay ? <Play size={13} className="fill-emerald-600 text-emerald-600" /> : <Pause size={13} />}
                        <span>Auto-Play : {tSettings.testimonialAutoplay ? 'ON' : 'OFF'}</span>
                    </button>

                    {/* List / Grid Toggle Button */}
                    <div className="flex items-center bg-white/85 backdrop-blur-md p-1 rounded-full border border-white/90 shadow-xs">
                        <button
                            type="button"
                            onClick={() => handleViewModeChange('grid')}
                            className={`p-1.5 rounded-full transition-all ${viewMode === 'grid' ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/30' : 'text-slate-500 hover:text-slate-800'}`}
                            title="Grid View"
                        >
                            <LayoutGrid size={15} />
                        </button>
                        <button
                            type="button"
                            onClick={() => handleViewModeChange('list')}
                            className={`p-1.5 rounded-full transition-all ${viewMode === 'list' ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/30' : 'text-slate-500 hover:text-slate-800'}`}
                            title="List View"
                        >
                            <List size={15} />
                        </button>
                    </div>

                    {/* Settings Button */}
                    <button
                        type="button"
                        onClick={() => setShowSettingsModal(true)}
                        className="flex items-center gap-1.5 px-4 py-2 bg-white/90 hover:bg-white text-slate-700 rounded-full font-bold text-xs transition-all border border-white/90 shadow-xs active:scale-95 cursor-pointer"
                        title="Testimonial Display Settings"
                    >
                        <SettingsIcon size={14} className="text-slate-600" />
                        <span>Settings</span>
                    </button>

                    {/* New Review (Violet/Indigo Gradient Button) */}
                    <button
                        type="button"
                        onClick={openAdd}
                        className="flex items-center justify-center gap-1.5 px-4 py-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white rounded-full font-bold text-xs transition-all shadow-md shadow-indigo-500/25 active:scale-95 cursor-pointer"
                    >
                        <Plus size={15} strokeWidth={2.8} />
                        <span>New Review</span>
                    </button>
                </div>
            </div>

            {/* ── Sub-Navigation Tabs ── */}
            <div className="admin-glass-card flex flex-wrap items-center gap-1.5 bg-white/90 p-1.5 rounded-2xl border border-white/90 shadow-sm">
                {[
                    { id: 'reviews', label: 'Reviews List', icon: Star },
                    { id: 'links', label: 'Review Links & Questions', icon: Link2 },
                    { id: 'feedbacks', label: 'Customer Feedbacks', icon: MessageSquare },
                    { id: 'stats', label: 'Live Stats & Auto-Play', icon: BarChart3 }
                ].map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveTab(tab.id as any)}
                            className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                                active
                                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25'
                                    : 'text-slate-600 hover:bg-indigo-50/70 hover:text-indigo-700'
                            }`}
                        >
                            <Icon size={14} />
                            <span>{tab.label}</span>
                        </button>
                    );
                })}
            </div>

            {/* ── Content View ── */}
            {activeTab !== 'reviews' ? (
                <FeedbackAndStatsPanel
                    activeSubTab={activeTab}
                    tSettings={tSettings}
                    setTSettings={setTSettings}
                    onSaveSettings={persistSettingsDirect}
                    onRefreshTestimonials={fetchAll}
                />
            ) : loading ? (
                <div className="flex items-center justify-center h-48">
                    <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                </div>
            ) : testimonials.length === 0 ? (
                <div className="admin-glass-card text-center py-20 bg-white/90 rounded-3xl border border-dashed border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-xs">
                    No client reviews yet. Click "+ New Review" to publish one.
                </div>
            ) : viewMode === 'grid' ? (
                /* ── GRID VIEW (Matching Screenshot 1) ── */
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {testimonials.map((t, idx) => {
                        const isExpanded = expandedId === t._id;
                        const glows = ['from-blue-100/60', 'from-purple-100/60', 'from-emerald-100/50', 'from-indigo-100/60'];
                        const glow = glows[idx % glows.length];
                        return (
                            <div
                                key={t._id}
                                className={`admin-glass-card bg-white/95 border rounded-2xl p-5 shadow-sm transition-all hover:shadow-lg duration-300 group relative overflow-hidden flex flex-col justify-between ${
                                    t.active ? 'border-white/90' : 'border-rose-200 opacity-75'
                                }`}
                            >
                                <div className={`pointer-events-none absolute -top-6 -right-6 w-28 h-24 rounded-full bg-gradient-to-bl ${glow} to-transparent blur-xl opacity-80`} />

                                <div className="relative z-10">
                                    {/* Author row with circular/rounded avatar */}
                                    <div className="flex flex-col items-center text-center mb-3">
                                        <div className="relative mb-2.5">
                                            {t.image ? (
                                                <img
                                                    src={getMediaUrl(t.image)}
                                                    alt={t.name}
                                                    referrerPolicy="no-referrer"
                                                    className="w-16 h-16 rounded-2xl object-cover ring-4 ring-slate-50 group-hover:ring-indigo-50 transition-all shadow-xs"
                                                    onError={e => (e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(t.name || 'U')}&background=e0e7ff&color=4338ca`)}
                                                />
                                            ) : (
                                                <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-xl font-black text-indigo-600 ring-4 ring-slate-50">
                                                    {t.name?.[0] || 'U'}
                                                </div>
                                            )}
                                            <div
                                                className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-white flex items-center justify-center ${
                                                    t.active ? 'bg-emerald-500' : 'bg-rose-500'
                                                }`}
                                            >
                                                <Check size={10} className="text-white" strokeWidth={3} />
                                            </div>
                                        </div>
                                        <div className="min-w-0">
                                            <p className="font-black text-slate-900 text-sm uppercase tracking-tight group-hover:text-indigo-600 transition-colors">
                                                {t.name}
                                            </p>
                                            <span className="inline-block mt-1 px-3 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 text-[10px] font-black uppercase tracking-wider">
                                                {t.role || 'Customer'}
                                            </span>
                                            <div className="flex justify-center gap-0.5 mt-2">
                                                {[...Array(5)].map((_, i) => (
                                                    <Star
                                                        key={i}
                                                        size={13}
                                                        className={i < (t.rating || 5) ? 'text-amber-400 fill-amber-400' : 'text-slate-200 fill-slate-200'}
                                                    />
                                                ))}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Message */}
                                    <div className="text-center mb-3">
                                        <p className={`text-slate-600 text-xs font-medium leading-relaxed italic ${isExpanded ? '' : 'line-clamp-3'}`}>
                                            “{t.message}”
                                        </p>
                                        {t.message && t.message.length > 90 && (
                                            <button
                                                type="button"
                                                onClick={() => setExpandedId(isExpanded ? null : t._id)}
                                                className="mt-1.5 text-[11px] font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                                            >
                                                {isExpanded ? 'Show Less ↑' : 'Read More →'}
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {/* Actions bottom */}
                                <div className="relative z-10 flex items-center gap-2 pt-2.5 border-t border-slate-100">
                                    <button
                                        onClick={() => openEdit(t)}
                                        className="flex-1 py-2 bg-[#1e293b] hover:bg-indigo-600 text-white rounded-xl text-[11px] font-extrabold uppercase tracking-wider transition-all shadow-sm active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
                                    >
                                        <Edit2 size={12} />
                                        <span>Modify</span>
                                    </button>
                                    <button
                                        onClick={() => toggleActive(t._id)}
                                        title={t.active ? "Hide Review" : "Publish Review"}
                                        className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                                            t.active ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100' : 'bg-amber-50 text-amber-600 hover:bg-amber-100'
                                        }`}
                                    >
                                        {t.active ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
                                    </button>
                                    <button
                                        onClick={() => handleDelete(t._id)}
                                        title="Delete Review"
                                        className="w-8 h-8 bg-rose-50 hover:bg-rose-500 hover:text-white text-rose-500 rounded-xl flex items-center justify-center transition-all cursor-pointer"
                                    >
                                        <Trash2 size={15} />
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                /* ── LIST / TABLE VIEW (Matching Screenshot 2) ── */
                <div className="admin-glass-card bg-white/95 rounded-2xl border border-white/90 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                                    <th className="py-3.5 px-5"><span className="inline-flex items-center gap-1"><User size={12} /> Client</span></th>
                                    <th className="py-3.5 px-4"><span className="inline-flex items-center gap-1"><Star size={12} /> Rating</span></th>
                                    <th className="py-3.5 px-4"><span className="inline-flex items-center gap-1"><MessageSquare size={12} /> Review Message</span></th>
                                    <th className="py-3.5 px-4 text-center"><span className="inline-flex items-center gap-1 justify-center"><ArrowUpDown size={12} /> Priority</span></th>
                                    <th className="py-3.5 px-4 text-center"><span className="inline-flex items-center gap-1 justify-center"><CheckCircle2 size={12} /> Status</span></th>
                                    <th className="py-3.5 px-5 text-right"><span className="inline-flex items-center gap-1 justify-end"><Zap size={12} /> Actions</span></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100/80 text-xs font-semibold text-slate-700">
                                {testimonials.map(t => (
                                    <tr key={t._id} className="hover:bg-blue-50/30 transition-colors">
                                        {/* Client Info */}
                                        <td className="py-3.5 px-5 whitespace-nowrap">
                                            <div className="flex items-center gap-3">
                                                {t.image ? (
                                                    <img
                                                        src={getMediaUrl(t.image)}
                                                        alt={t.name}
                                                        referrerPolicy="no-referrer"
                                                        className="w-10 h-10 rounded-xl object-cover ring-2 ring-slate-100"
                                                        onError={e => (e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(t.name || 'U')}&background=e0e7ff&color=4338ca`)}
                                                    />
                                                ) : (
                                                    <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-sm font-black text-indigo-600">
                                                        {t.name?.[0] || 'U'}
                                                    </div>
                                                )}
                                                <div>
                                                    <p className="font-extrabold text-slate-900">{t.name}</p>
                                                    <span className="inline-block mt-0.5 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 text-[10px] font-bold uppercase tracking-wider">
                                                        {t.role || 'Customer'}
                                                    </span>
                                                </div>
                                            </div>
                                        </td>

                                        {/* Rating */}
                                        <td className="py-3.5 px-4 whitespace-nowrap">
                                            <div className="flex items-center gap-0.5">
                                                {[...Array(5)].map((_, i) => (
                                                    <Star
                                                        key={i}
                                                        size={13}
                                                        className={i < (t.rating || 5) ? 'text-amber-400 fill-amber-400' : 'text-slate-200 fill-slate-200'}
                                                    />
                                                ))}
                                                <span className="ml-1.5 text-xs font-bold text-slate-600">({t.rating || 5})</span>
                                            </div>
                                        </td>

                                        {/* Message */}
                                        <td className="py-3.5 px-4 max-w-xs md:max-w-md">
                                            <p className="truncate text-slate-600 font-medium italic">“{t.message}”</p>
                                        </td>

                                        {/* Priority */}
                                        <td className="py-3.5 px-4 text-center">
                                            <span className="px-3 py-1 rounded-lg bg-slate-100 text-slate-700 font-black text-xs">
                                                {t.order || 0}
                                            </span>
                                        </td>

                                        {/* Status */}
                                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                                            <button
                                                onClick={() => toggleActive(t._id)}
                                                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                                                    t.active
                                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70 hover:bg-emerald-100'
                                                        : 'bg-rose-50 text-rose-600 border border-rose-200/70 hover:bg-rose-100'
                                                }`}
                                            >
                                                <span className={`w-1.5 h-1.5 rounded-full ${t.active ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                                                {t.active ? 'Published' : 'Hidden'}
                                            </button>
                                        </td>

                                        {/* Actions */}
                                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                                            <div className="flex items-center justify-end gap-2">
                                                <button
                                                    onClick={() => openEdit(t)}
                                                    className="w-8 h-8 bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white rounded-xl flex items-center justify-center transition-colors cursor-pointer"
                                                    title="Edit"
                                                >
                                                    <Edit2 size={14} />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(t._id)}
                                                    className="w-8 h-8 bg-rose-50 text-rose-500 hover:bg-rose-500 hover:text-white rounded-xl flex items-center justify-center transition-colors cursor-pointer"
                                                    title="Delete"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* ── Testimonials Settings Modal ── */}
            {showSettingsModal && (
                <div
                    className="fixed inset-0 z-[250] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
                    onClick={e => { if (e.target === e.currentTarget) setShowSettingsModal(false); }}
                >
                    <div className="bg-white border border-slate-100 shadow-2xl rounded-3xl w-full max-w-md p-6 overflow-hidden">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                            <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                                    <Sliders size={16} />
                                </div>
                                <div>
                                    <h3 className="font-black text-slate-800 text-sm uppercase tracking-tight">Testimonial Settings</h3>
                                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Public display rules</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setShowSettingsModal(false)}
                                className="w-8 h-8 rounded-full hover:bg-slate-100 text-slate-400 flex items-center justify-center transition-colors"
                            >
                                ✕
                            </button>
                        </div>

                        <form onSubmit={handleSaveSettings} className="space-y-4 pt-5">
                            {/* Autoplay Toggle */}
                            <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl border border-slate-100">
                                <div>
                                    <p className="font-bold text-xs text-slate-800">Auto-Rotate Reviews</p>
                                    <p className="text-[10px] text-slate-400 font-medium">Automatically cycle testimonials on home page</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setTSettings(s => ({ ...s, testimonialAutoplay: !s.testimonialAutoplay }))}
                                    className={`w-11 h-6 rounded-full transition-colors p-1 flex items-center ${
                                        tSettings.testimonialAutoplay ? 'bg-indigo-600 justify-end' : 'bg-slate-300 justify-start'
                                    }`}
                                >
                                    <div className="w-4 h-4 rounded-full bg-white shadow-sm" />
                                </button>
                            </div>

                            {/* Rotation Speed */}
                            <div>
                                <label className={labelCls}>Rotation Interval (Seconds)</label>
                                <select
                                    value={tSettings.testimonialInterval}
                                    onChange={e => setTSettings(s => ({ ...s, testimonialInterval: Number(e.target.value) }))}
                                    className={modalInputCls}
                                >
                                    <option value={3}>3 Seconds (Fast)</option>
                                    <option value={5}>5 Seconds (Recommended)</option>
                                    <option value={8}>8 Seconds (Relaxed)</option>
                                    <option value={10}>10 Seconds (Slow)</option>
                                </select>
                            </div>

                            {/* Minimum Rating Filter */}
                            <div>
                                <label className={labelCls}>Show on Public Website</label>
                                <select
                                    value={tSettings.testimonialMinRating}
                                    onChange={e => setTSettings(s => ({ ...s, testimonialMinRating: Number(e.target.value) }))}
                                    className={modalInputCls}
                                >
                                    <option value={1}>Show All Ratings (1 to 5 Stars)</option>
                                    <option value={3}>3 Stars & Above Only</option>
                                    <option value={4}>4 & 5 Stars Only (Recommended)</option>
                                    <option value={5}>5 Stars Only</option>
                                </select>
                            </div>

                            {/* Show Avatar Toggle */}
                            <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl border border-slate-100">
                                <div>
                                    <p className="font-bold text-xs text-slate-800">Show Client Photos</p>
                                    <p className="text-[10px] text-slate-400 font-medium">Display avatar / photo in testimonial cards</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setTSettings(s => ({ ...s, testimonialShowAvatar: !s.testimonialShowAvatar }))}
                                    className={`w-11 h-6 rounded-full transition-colors p-1 flex items-center ${
                                        tSettings.testimonialShowAvatar ? 'bg-indigo-600 justify-end' : 'bg-slate-300 justify-start'
                                    }`}
                                >
                                    <div className="w-4 h-4 rounded-full bg-white shadow-sm" />
                                </button>
                            </div>

                            {/* Card Animation Style */}
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className={labelCls}>Card Animation Style</label>
                                    <select
                                        value={tSettings.testimonialAnimation}
                                        onChange={e => setTSettings(s => ({ ...s, testimonialAnimation: e.target.value }))}
                                        className={modalInputCls}
                                    >
                                        <option value="fade-pop">Fade & Pop (One by One)</option>
                                        <option value="zoom">Zoom Pop-Up</option>
                                        <option value="flip">3D Flip Reveal</option>
                                        <option value="cascade">Cascade Float Up</option>
                                        <option value="mixed">Mixed Stylish</option>
                                        <option value="slide">Classic Slide</option>
                                    </select>
                                </div>
                                <div>
                                    <label className={labelCls}>Animation Speed</label>
                                    <select
                                        value={tSettings.testimonialAnimationSpeed}
                                        onChange={e => setTSettings(s => ({ ...s, testimonialAnimationSpeed: e.target.value }))}
                                        className={modalInputCls}
                                    >
                                        <option value="slow">Slow & Smooth</option>
                                        <option value="normal">Normal</option>
                                        <option value="fast">Fast</option>
                                    </select>
                                </div>
                            </div>

                            <div className="flex gap-3 pt-3">
                                <button
                                    type="button"
                                    onClick={() => setShowSettingsModal(false)}
                                    className="flex-1 py-3 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 font-bold text-xs uppercase tracking-wider transition-all"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={savingSettings}
                                    className="flex-1 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase tracking-wider transition-all shadow-md shadow-indigo-500/20 disabled:opacity-60 flex items-center justify-center gap-1.5"
                                >
                                    {savingSettings ? 'Saving...' : settingsSaved ? (
                                        <>
                                            <Check size={14} />
                                            <span>Saved!</span>
                                        </>
                                    ) : (
                                        'Save Settings'
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ── Review Create / Edit Modal ── */}
            {showModal && (
                <div
                    className="fixed inset-0 z-[200] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
                    onClick={e => { if (e.target === e.currentTarget) setShowModal(false); }}
                >
                    <div className="bg-white border border-slate-100 shadow-2xl rounded-3xl w-full max-w-lg p-6">
                        <div className="flex justify-between items-center mb-5 pb-3 border-b border-slate-100">
                            <div>
                                <h2 className="text-base font-black text-slate-800 uppercase tracking-tight">
                                    {editing ? 'Edit Testimonial' : 'Add Testimonial'}
                                </h2>
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">
                                    Client review & feedback
                                </p>
                            </div>
                            <button
                                onClick={() => setShowModal(false)}
                                className="w-8 h-8 rounded-full hover:bg-slate-100 text-slate-400 flex items-center justify-center transition-colors"
                            >
                                ✕
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="flex flex-col items-center">
                                <label className={labelCls}>Client Avatar / Photo</label>
                                <div className="group relative w-20 h-20 rounded-2xl bg-slate-100 border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden hover:border-indigo-400 transition-all cursor-pointer">
                                    {imagePreview ? (
                                        <>
                                            <img src={imagePreview} className="w-full h-full object-cover" alt="Preview" />
                                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                <button
                                                    type="button"
                                                    onClick={() => (document.getElementById('t-up') as any).click()}
                                                    className="p-1.5 bg-white rounded-lg text-indigo-600 font-bold text-xs"
                                                >
                                                    Change
                                                </button>
                                            </div>
                                        </>
                                    ) : (
                                        <div onClick={() => (document.getElementById('t-up') as any).click()} className="text-center">
                                            <Plus size={20} className="text-slate-400 mx-auto" />
                                            <span className="text-[9px] text-slate-400 font-bold uppercase mt-1 block">Upload</span>
                                        </div>
                                    )}
                                    <input id="t-up" type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className={labelCls}>Full Name *</label>
                                    <input
                                        required
                                        value={form.name}
                                        onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                                        placeholder="e.g. Ramesh Sharma"
                                        className={modalInputCls}
                                    />
                                </div>
                                <div>
                                    <label className={labelCls}>Role / Designation</label>
                                    <input
                                        value={form.role}
                                        onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
                                        placeholder="e.g. Business Owner"
                                        className={modalInputCls}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className={labelCls}>Review Content *</label>
                                <textarea
                                    required
                                    value={form.message}
                                    onChange={e => setForm(f => ({ ...f, message: e.target.value }))}
                                    className={`${modalInputCls} h-24 resize-none`}
                                    placeholder="Type client feedback or testimony here..."
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className={labelCls}>Star Rating</label>
                                    <select
                                        value={form.rating}
                                        onChange={e => setForm(f => ({ ...f, rating: Number(e.target.value) }))}
                                        className={modalInputCls}
                                    >
                                        {[5, 4, 3, 2, 1].map(r => (
                                            <option key={r} value={r}>
                                                {r} {r === 1 ? 'Star' : 'Stars'}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className={labelCls}>Display Order</label>
                                    <input
                                        type="number"
                                        value={form.order}
                                        onChange={e => setForm(f => ({ ...f, order: Number(e.target.value) }))}
                                        className={modalInputCls}
                                    />
                                </div>
                            </div>

                            <div className="flex gap-3 pt-3">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="flex-1 py-3 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 font-bold text-xs uppercase tracking-wider transition-all"
                                >
                                    Dismiss
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="flex-1 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase tracking-wider transition-all shadow-md shadow-indigo-500/20 disabled:opacity-60"
                                >
                                    {saving ? 'Saving...' : editing ? 'Update Review' : 'Publish Review'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default TestimonialsManager;