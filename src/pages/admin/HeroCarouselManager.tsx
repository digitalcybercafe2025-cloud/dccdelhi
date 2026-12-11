import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit3, Image as ImageIcon, Save, X, MoveUp, MoveDown, Check, AlertCircle, Loader2, Link as LinkIcon, Upload, Sparkles, LayoutGrid, List, Settings as SettingsIcon, Layers } from 'lucide-react';
import api, { getMediaUrl, handleMediaImageError } from '../../api/axios';

interface Slide {
    _id: string;
    image: string;
    title: string;
    subtitle?: string;
    badge?: string;
    buttonText?: string;
    buttonLink?: string;
    active: boolean;
    order: number;
}

interface Props {
    viewMode?: 'grid' | 'list';
}

const formatExternalImageUrl = (url: string): string => {
    if (!url) return '';
    const trimmed = url.trim();
    // Convert Google Drive view/open links to direct high-res image CDN format
    if (trimmed.includes('drive.google.com')) {
        const idMatch = trimmed.match(/(?:file\/d\/|id=|open\?id=)([a-zA-Z0-9_-]+)/);
        if (idMatch && idMatch[1]) {
            return `https://lh3.googleusercontent.com/d/${idMatch[1]}`;
        }
    }
    return trimmed;
};

const HeroCarouselManager: React.FC<Props> = ({ viewMode = 'grid' }) => {
    const [view, setView] = useState<'grid' | 'list'>(viewMode || 'grid');
    const [slides, setSlides] = useState<Slide[]>([]);
    const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
    const [settingsSaving, setSettingsSaving] = useState(false);
    const [carouselSettings, setCarouselSettings] = useState({
        heroAutoplay: true,
        heroInterval: 5,
        heroShowIndicators: true,
        heroShowArrows: true,
        heroTransition: 'fade'
    });
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingSlide, setEditingSlide] = useState<Slide | null>(null);
    const [formData, setFormData] = useState<any>({
        title: '',
        subtitle: '',
        badge: '',
        buttonText: '',
        buttonLink: '',
        order: 0,
        active: true,
        image: ''
    });
    const [imageUrlInput, setImageUrlInput] = useState('');
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    useEffect(() => {
        if (viewMode) setView(viewMode);
    }, [viewMode]);

    useEffect(() => {
        fetchSlides();
        fetchCarouselSettings();
    }, []);

    const fetchCarouselSettings = async () => {
        try {
            const res = await api.get('/settings');
            if (res.data?.success && res.data.data) {
                const d = res.data.data;
                setCarouselSettings({
                    heroAutoplay: d.heroAutoplay !== undefined ? Boolean(d.heroAutoplay) : true,
                    heroInterval: Number(d.heroInterval) || 5,
                    heroShowIndicators: d.heroShowIndicators !== undefined ? Boolean(d.heroShowIndicators) : true,
                    heroShowArrows: d.heroShowArrows !== undefined ? Boolean(d.heroShowArrows) : true,
                    heroTransition: d.heroTransition || 'fade'
                });
            }
        } catch (err: any) {
            console.error('Fetch carousel settings error:', err);
        }
    };

    const handleSaveCarouselSettings = async (e: React.FormEvent) => {
        e.preventDefault();
        setSettingsSaving(true);
        setError(null);
        try {
            const res = await api.put('/settings', carouselSettings);
            if (res.data?.success) {
                setSuccess('Hero Carousel settings saved successfully!');
                setIsSettingsModalOpen(false);
                setTimeout(() => setSuccess(null), 3500);
            }
        } catch (err: any) {
            console.error('Save carousel settings error:', err);
            setError(err.response?.data?.message || 'Failed to save carousel settings');
        } finally {
            setSettingsSaving(false);
        }
    };

    const fetchSlides = async () => {
        try {
            const res = await api.get('/hero/slides');
            if (res.data.success) {
                setSlides(res.data.data);
            }
        } catch (err: any) {
            console.error('Fetch error:', err);
            setError('Failed to fetch carousel slides');
        } finally {
            setLoading(false);
        }
    };

    const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const raw = e.target.value;
        setImageUrlInput(raw);
        const formatted = formatExternalImageUrl(raw);
        if (formatted) {
            setFormData((prev: any) => ({ ...prev, image: formatted }));
            setImagePreview(formatted);
            setImageFile(null);
            setError(null);
        } else if (!imageFile && !editingSlide) {
            setImagePreview(null);
        }
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
            setImageUrlInput('');
            setError(null);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        setError(null);
        setSuccess(null);

        // Validate image: at least one image source must exist
        const hasImage = Boolean(imageFile || imageUrlInput.trim() || formData.image || editingSlide?.image);
        if (!hasImage) {
            setError('Please provide an image URL or upload an image file');
            setSubmitting(false);
            return;
        }

        const data = new FormData();
        Object.keys(formData).forEach(key => {
            if (formData[key] !== undefined && formData[key] !== null) {
                data.append(key, formData[key]);
            }
        });

        if (imageUrlInput.trim()) {
            const formatted = formatExternalImageUrl(imageUrlInput);
            data.set('image', formatted);
        }

        if (imageFile) {
            data.append('image', imageFile);
            try {
                const base64: string = await new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = () => resolve(reader.result as string);
                    reader.onerror = reject;
                    reader.readAsDataURL(imageFile);
                });
                data.append('imageBase64', base64);
            } catch (err) {
                console.error('Base64 conversion error', err);
            }
        }

        try {
            const targetOrder = Math.max(1, Number(formData.order) || 1);
            data.set('order', String(targetOrder));

            let res;
            if (editingSlide) {
                // If another slide currently holds targetOrder, swap its order with editingSlide's previous order
                const oldOrder = editingSlide.order ?? (slides.findIndex(s => s._id === editingSlide._id) + 1);
                const occupant = slides.find(s => s._id !== editingSlide._id && (s.order ?? 0) === targetOrder);
                if (occupant) {
                    await api.put(`/hero/slides/${occupant._id}`, { order: oldOrder });
                }
                res = await api.put(`/hero/slides/${editingSlide._id}`, data, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
            } else {
                // Shift any existing slides with order >= targetOrder up by 1 so targetOrder is reserved cleanly
                const toShift = slides.filter(s => (s.order ?? 0) >= targetOrder);
                for (const s of toShift) {
                    await api.put(`/hero/slides/${s._id}`, { order: (s.order ?? 0) + 1 });
                }
                res = await api.post('/hero/slides', data, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
            }

            if (res.data.success) {
                setSuccess(editingSlide ? 'Slide updated successfully!' : 'Slide published successfully!');
                fetchSlides();
                setTimeout(() => {
                    setIsModalOpen(false);
                    resetForm();
                }, 1200);
            }
        } catch (err: any) {
            console.error('Submit error:', err);
            setError(err.response?.data?.message || 'Failed to save slide.');
        } finally {
            setSubmitting(false);
        }
    };

    const resetForm = () => {
        setEditingSlide(null);
        // Count / auto-determine next 1-based order
        const nextOrder = slides.length + 1;
        setFormData({
            title: '',
            subtitle: '',
            badge: '',
            buttonText: '',
            buttonLink: '',
            order: nextOrder,
            active: true,
            image: ''
        });
        setImageFile(null);
        setImagePreview(null);
        setImageUrlInput('');
    };

    const openEdit = (slide: Slide) => {
        setEditingSlide(slide);
        const idx = slides.findIndex(s => s._id === slide._id);
        const resolvedOrder = slide.order && slide.order >= 1 ? slide.order : (idx >= 0 ? idx + 1 : 1);
        setFormData({
            title: slide.title || '',
            subtitle: slide.subtitle || '',
            badge: slide.badge || '',
            buttonText: slide.buttonText || '',
            buttonLink: slide.buttonLink || '',
            order: resolvedOrder,
            active: slide.active !== false,
            image: slide.image || ''
        });
        const isExternal = slide.image && (slide.image.startsWith('http://') || slide.image.startsWith('https://'));
        setImageUrlInput(isExternal ? slide.image : '');
        setImagePreview(getMediaUrl(slide.image));
        setImageFile(null);
        setIsModalOpen(true);
        setError(null);
        setSuccess(null);
    };

    const deleteSlide = async (id: string) => {
        if (!window.confirm('Are you sure you want to delete this slide?')) return;
        try {
            await api.delete(`/hero/slides/${id}`);
            fetchSlides();
        } catch (err) {
            console.error('Delete error:', err);
        }
    };

    const moveSlide = async (id: string, direction: 'up' | 'down') => {
        const index = slides.findIndex(s => s._id === id);
        if (direction === 'up' && index === 0) return;
        if (direction === 'down' && index === slides.length - 1) return;

        const targetIndex = direction === 'up' ? index - 1 : index + 1;
        const currentSlide = slides[index];
        const targetSlide = slides[targetIndex];

        try {
            await api.put(`/hero/slides/${currentSlide._id}`, { order: targetSlide.order });
            await api.put(`/hero/slides/${targetSlide._id}`, { order: currentSlide.order });
            fetchSlides();
        } catch (err) {
            console.error('Reorder error:', err);
        }
    };

    return (
        <div className="space-y-5">
            {/* ── Header Bar (Matching Screenshot) ── */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/25">
                        <ImageIcon className="w-5 h-5" />
                    </div>
                    <div>
                        <h2 className="text-xl font-black text-slate-800 tracking-tight leading-tight">Hero Carousel Manager</h2>
                        <p className="text-xs font-semibold text-slate-500 mt-0.5">Full control over landing page visuals</p>
                    </div>
                </div>
                <div className="flex items-center gap-2.5 flex-wrap">
                    {/* View Mode Toggle: Grid / List */}
                    <div className="flex items-center bg-white/85 backdrop-blur-md p-1 rounded-full border border-white/90 shadow-xs">
                        <button
                            type="button"
                            onClick={() => setView('grid')}
                            className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${view === 'grid' ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/30' : 'text-slate-600 hover:text-slate-900'}`}
                            title="Grid View"
                        >
                            <LayoutGrid className="w-3.5 h-3.5" />
                            <span>Grid</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setView('list')}
                            className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${view === 'list' ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/30' : 'text-slate-600 hover:text-slate-900'}`}
                            title="List View"
                        >
                            <List className="w-3.5 h-3.5" />
                            <span>List</span>
                        </button>
                    </div>

                    {/* Carousel Settings Button */}
                    <button
                        type="button"
                        onClick={() => { fetchCarouselSettings(); setIsSettingsModalOpen(true); }}
                        className="flex items-center gap-1.5 px-4 py-2 bg-white/90 backdrop-blur-md border border-white/90 text-slate-700 rounded-full font-bold text-xs hover:bg-white transition-all shadow-xs active:scale-95"
                        title="Carousel Settings"
                    >
                        <SettingsIcon className="w-3.5 h-3.5 text-slate-600" />
                        <span>Settings</span>
                    </button>

                    {/* Add New Slide Button */}
                    <button
                        onClick={() => { resetForm(); setIsModalOpen(true); }}
                        className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 text-white rounded-full font-bold text-xs transition-all shadow-md shadow-blue-500/25 active:scale-95"
                    >
                        <Plus className="w-4 h-4" /> Add New Slide
                    </button>
                </div>
            </div>

            {success && (
                <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-center gap-3 text-emerald-700 font-bold animate-in slide-in-from-top-4">
                    <Check size={20} className="text-emerald-600 shrink-0" />
                    <p className="text-sm">{success}</p>
                </div>
            )}

            {error && !isModalOpen && (
                <div className="p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-600 font-bold animate-in slide-in-from-top-4">
                    <AlertCircle size={20} />
                    <p className="text-sm">{error}</p>
                </div>
            )}

            {loading ? (
                <div className="flex justify-center py-20"><Loader2 className="w-10 h-10 animate-spin text-blue-600" /></div>
            ) : view === 'grid' ? (
                /* ── GRID VIEW (Matching Screenshot 2) ── */
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {slides.map((slide) => (
                        <div key={slide._id} className="admin-glass-card bg-white/95 rounded-2xl p-3.5 shadow-sm border border-white/90 group hover:shadow-lg transition-all flex flex-col justify-between">
                            <div>
                                <div className="relative aspect-video rounded-xl overflow-hidden mb-3 bg-slate-100 border border-slate-100">
                                    <img
                                        src={getMediaUrl(slide.image)}
                                        alt={slide.title || 'Slide'}
                                        referrerPolicy="no-referrer"
                                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                        onError={(e) => handleMediaImageError(e, slide.image, 'Slide')}
                                    />
                                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 flex-wrap">
                                        <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider shadow-xs ${slide.active ? 'bg-emerald-500 text-white' : 'bg-slate-600 text-white'}`}>
                                            {slide.active ? 'ACTIVE' : 'DISABLED'}
                                        </span>
                                        {slide.badge && (
                                            <span className="px-2.5 py-0.5 bg-blue-600 text-white rounded-full text-[9px] font-black uppercase tracking-wider shadow-xs">
                                                {slide.badge}
                                            </span>
                                        )}
                                    </div>
                                    <div className="absolute bottom-2 right-2 bg-slate-900/80 text-white px-2 py-0.5 rounded-md text-[10px] font-black">
                                        #{slide.order}
                                    </div>
                                </div>
                                <h3 className="font-extrabold text-slate-800 text-sm mb-0.5 line-clamp-1">{slide.title || '(No Title / Banner Only)'}</h3>
                                <p className="text-xs font-medium text-slate-400 mb-3 line-clamp-1">{slide.subtitle || 'Clean visual banner'}</p>
                            </div>

                            <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between">
                                <div className="flex items-center gap-1.5">
                                    <button
                                        onClick={() => moveSlide(slide._id, 'up')}
                                        className="w-7 h-7 rounded-lg bg-slate-50 hover:bg-blue-50 border border-slate-200/80 text-slate-500 hover:text-blue-600 flex items-center justify-center transition-colors"
                                        title="Move Up"
                                    >
                                        <MoveUp size={13} />
                                    </button>
                                    <button
                                        onClick={() => moveSlide(slide._id, 'down')}
                                        className="w-7 h-7 rounded-lg bg-slate-50 hover:bg-blue-50 border border-slate-200/80 text-slate-500 hover:text-blue-600 flex items-center justify-center transition-colors"
                                        title="Move Down"
                                    >
                                        <MoveDown size={13} />
                                    </button>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <button
                                        onClick={() => openEdit(slide)}
                                        className="w-7 h-7 rounded-lg bg-blue-50 hover:bg-blue-600 text-blue-600 hover:text-white flex items-center justify-center transition-all"
                                        title="Edit Slide"
                                    >
                                        <Edit3 size={14} />
                                    </button>
                                    <button
                                        onClick={() => deleteSlide(slide._id)}
                                        className="w-7 h-7 rounded-lg bg-rose-50 hover:bg-rose-500 text-rose-500 hover:text-white flex items-center justify-center transition-all"
                                        title="Delete Slide"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                /* ── LIST VIEW (Matching Screenshot 1) ── */
                <div className="admin-glass-card bg-white/90 rounded-3xl border border-white/90 shadow-sm overflow-hidden p-4">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-separate border-spacing-y-2.5">
                            <thead>
                                <tr>
                                    <th className="px-4 py-1 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">Image</th>
                                    <th className="px-4 py-1 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">Details</th>
                                    <th className="px-4 py-1 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">Status / Badge</th>
                                    <th className="px-4 py-1 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider text-center">Order</th>
                                    <th className="px-4 py-1 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {slides.map((slide) => (
                                    <tr key={slide._id} className="bg-white/95 hover:bg-blue-50/40 transition-colors shadow-2xs rounded-2xl">
                                        <td className="p-3 pl-4 w-36 rounded-l-2xl border-y border-l border-slate-100">
                                            <div className="aspect-video rounded-xl overflow-hidden bg-slate-100 w-28 border border-slate-100">
                                                <img
                                                    src={getMediaUrl(slide.image)}
                                                    alt={slide.title || 'Slide'}
                                                    referrerPolicy="no-referrer"
                                                    className="w-full h-full object-cover"
                                                    onError={(e) => handleMediaImageError(e, slide.image, 'Slide')}
                                                />
                                            </div>
                                        </td>
                                        <td className="p-3 border-y border-slate-100">
                                            <h3 className="font-extrabold text-slate-800 text-sm mb-0.5 line-clamp-1">{slide.title || '(No Title / Banner Only)'}</h3>
                                            <p className="text-xs font-medium text-slate-400 line-clamp-1">{slide.subtitle || 'Clean visual banner'}</p>
                                        </td>
                                        <td className="p-3 border-y border-slate-100 whitespace-nowrap">
                                            <div className="inline-flex items-center gap-2">
                                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wide ${slide.active ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70' : 'bg-slate-100 text-slate-500'}`}>
                                                    <span className={`w-1.5 h-1.5 rounded-full ${slide.active ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                                                    {slide.active ? 'ACTIVE' : 'DISABLED'}
                                                </span>
                                                {slide.badge && (
                                                    <>
                                                        <span className="h-4 w-px bg-slate-200" />
                                                        <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-600 text-white rounded-full text-[10px] font-black uppercase tracking-wide shadow-xs">
                                                            <Layers className="w-3 h-3" />
                                                            {slide.badge}
                                                        </span>
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                        <td className="p-3 text-center border-y border-slate-100">
                                            <span className="inline-block px-3 py-1 rounded-full bg-slate-100 text-slate-700 font-extrabold text-xs">
                                                #{slide.order}
                                            </span>
                                        </td>
                                        <td className="p-3 pr-4 rounded-r-2xl border-y border-r border-slate-100">
                                            <div className="flex items-center justify-end gap-2">
                                                <button
                                                    onClick={() => openEdit(slide)}
                                                    className="w-8 h-8 bg-blue-50 hover:bg-blue-600 text-blue-600 hover:text-white rounded-xl flex items-center justify-center transition-all"
                                                    title="Edit Slide"
                                                >
                                                    <Edit3 size={15} />
                                                </button>
                                                <button
                                                    onClick={() => deleteSlide(slide._id)}
                                                    className="w-8 h-8 bg-rose-50 hover:bg-rose-500 text-rose-500 hover:text-white rounded-xl flex items-center justify-center transition-all"
                                                    title="Delete Slide"
                                                >
                                                    <Trash2 size={15} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {slides.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="p-10 text-center text-slate-400 font-bold text-sm">No slides available.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
                    <div className="bg-white rounded-[2.5rem] w-full max-w-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
                        <div className="px-8 py-6 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
                            <div>
                                <h3 className="text-xl font-black text-slate-800">{editingSlide ? 'EDIT SLIDE' : 'NEW SLIDE'}</h3>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-0.5">Hero Carousel Configuration</p>
                            </div>
                            <button onClick={() => setIsModalOpen(false)} className="p-3 hover:bg-white rounded-2xl shadow-sm border border-slate-100 transition-all active:scale-90"><X size={20} /></button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-8 space-y-5">
                            {error && (
                                <div className="p-3.5 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-600 font-bold">
                                    <AlertCircle size={18} />
                                    <p className="text-xs">{error}</p>
                                </div>
                            )}
                            {success && (
                                <div className="p-3.5 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-center gap-3 text-emerald-600 font-bold">
                                    <Check size={18} />
                                    <p className="text-xs">{success}</p>
                                </div>
                            )}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                {/* Left Column: Text fields (ALL OPTIONAL) */}
                                <div className="space-y-3.5">
                                    <div className="space-y-1">
                                        <div className="flex justify-between items-center ml-1">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Main Title</label>
                                            <span className="text-[9px] font-bold text-slate-400 italic">Optional</span>
                                        </div>
                                        <input
                                            value={formData.title}
                                            onChange={e => setFormData({ ...formData, title: e.target.value })}
                                            className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-xs font-bold outline-none focus:ring-4 focus:ring-blue-500/5 focus:bg-white transition-all"
                                            placeholder="Leave empty if banner has text"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <div className="flex justify-between items-center ml-1">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Subtitle</label>
                                            <span className="text-[9px] font-bold text-slate-400 italic">Optional</span>
                                        </div>
                                        <input
                                            value={formData.subtitle}
                                            onChange={e => setFormData({ ...formData, subtitle: e.target.value })}
                                            className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-xs font-bold outline-none focus:ring-4 focus:ring-blue-500/5 focus:bg-white transition-all"
                                            placeholder="Short text description (optional)"
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Badge</label>
                                            <input
                                                value={formData.badge}
                                                onChange={e => setFormData({ ...formData, badge: e.target.value })}
                                                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-xs font-bold outline-none focus:ring-4 focus:ring-blue-500/5 focus:bg-white transition-all"
                                                placeholder="e.g. Official Gateway"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <div className="flex justify-between items-center ml-1">
                                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Order Position</label>
                                                <span className="text-[9px] font-bold text-blue-600">#{formData.order} of {editingSlide ? Math.max(slides.length, 1) : slides.length + 1}</span>
                                            </div>
                                            <select
                                                value={formData.order}
                                                onChange={e => setFormData({ ...formData, order: parseInt(e.target.value, 10) || 1 })}
                                                className="w-full px-3 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-bold outline-none focus:ring-4 focus:ring-blue-500/5 focus:bg-white transition-all cursor-pointer text-slate-800"
                                            >
                                                {Array.from({ length: editingSlide ? Math.max(slides.length, 1) : slides.length + 1 }, (_, i) => i + 1).map(pos => {
                                                    const occupant = slides.find(s => s._id !== editingSlide?._id && (s.order ?? 0) === pos);
                                                    const label = occupant
                                                        ? `#${pos} (${occupant.title || occupant.badge || 'Slide'} — Auto-Swap)`
                                                        : `#${pos} (Available)`;
                                                    return (
                                                        <option key={pos} value={pos}>
                                                            {label}
                                                        </option>
                                                    );
                                                })}
                                            </select>
                                        </div>
                                    </div>

                                    {/* Active toggle */}
                                    <div className="pt-1">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1 ml-1">Status</label>
                                        <button
                                            type="button"
                                            onClick={() => setFormData({ ...formData, active: !formData.active })}
                                            className={`w-full py-3 rounded-2xl border text-[10px] font-black transition-all ${formData.active ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-slate-50 border-slate-100 text-slate-400'}`}
                                        >
                                            {formData.active ? '● SLIDE IS ENABLED' : '○ SLIDE IS DISABLED'}
                                        </button>
                                    </div>
                                </div>

                                {/* Right Column: Visual Backdrop with URL & Upload */}
                                <div className="space-y-3">
                                    <div className="space-y-1">
                                        <div className="flex justify-between items-center ml-1">
                                            <label className="text-[10px] font-black text-slate-600 uppercase tracking-widest flex items-center gap-1.5">
                                                <LinkIcon size={12} className="text-blue-500" /> Image URL (Drive / Blogger)
                                            </label>
                                            <span className="text-[9px] font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">0% Storage</span>
                                        </div>
                                        <input
                                            value={imageUrlInput}
                                            onChange={handleUrlChange}
                                            placeholder="Paste Google Drive, Blogger, or Image URL..."
                                            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-semibold outline-none focus:ring-4 focus:ring-blue-500/5 focus:border-blue-400 focus:bg-white transition-all text-slate-700"
                                        />
                                    </div>

                                    <div className="text-center text-[9px] font-black text-slate-300 uppercase tracking-widest">
                                        — OR UPLOAD FILE —
                                    </div>

                                    <div
                                        onClick={() => document.getElementById('slide-image')?.click()}
                                        className="aspect-video w-full rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 flex flex-col items-center justify-center cursor-pointer hover:border-blue-500/50 hover:bg-blue-50/20 transition-all overflow-hidden relative group"
                                    >
                                        {imagePreview ? (
                                            <img
                                                src={imagePreview}
                                                className="w-full h-full object-cover"
                                                alt="Preview"
                                                onError={() => setError('Image link could not be loaded. Please verify the URL.')}
                                            />
                                        ) : (
                                            <div className="text-center p-4">
                                                <Upload size={24} className="text-slate-400 mx-auto mb-1.5 group-hover:text-blue-500 transition-colors" />
                                                <p className="text-[10px] font-black text-slate-500 uppercase">Click to Select File</p>
                                                <p className="text-[9px] text-slate-400 mt-0.5">JPG, PNG, WEBP</p>
                                            </div>
                                        )}
                                        <input type="file" id="slide-image" hidden onChange={handleImageChange} accept="image/*" />
                                    </div>
                                </div>
                            </div>

                            <div className="pt-4 border-t border-slate-100">
                                <button
                                    disabled={submitting}
                                    type="submit"
                                    className="w-full py-3.5 bg-blue-600 text-white rounded-2xl font-black text-xs hover:bg-blue-700 transition-all shadow-xl hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 flex items-center justify-center gap-2"
                                >
                                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save size={16} />}
                                    {editingSlide ? 'UPDATE SLIDE DATA' : 'PUBLISH NEW SLIDE'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* CAROUSEL PLAYBACK & DISPLAY SETTINGS MODAL */}
            {isSettingsModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
                    <div className="bg-white rounded-[2.5rem] w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
                        <div className="px-8 py-6 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
                            <div className="flex items-center gap-3">
                                <div className="p-2.5 bg-blue-50 text-blue-600 rounded-2xl">
                                    <SettingsIcon className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-black text-slate-800">Carousel Settings</h3>
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-0.5">Landing Page Slider Controls</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setIsSettingsModalOpen(false)}
                                className="p-2 hover:bg-slate-200/50 rounded-xl text-slate-400 hover:text-slate-600 transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSaveCarouselSettings} className="p-8 space-y-6">
                            {/* Autoplay Toggle */}
                            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                <div>
                                    <h4 className="text-xs font-black text-slate-800">Auto Slide (Autoplay)</h4>
                                    <p className="text-[10px] text-slate-400 font-bold mt-0.5">Automatically cycle through slides</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setCarouselSettings(prev => ({ ...prev, heroAutoplay: !prev.heroAutoplay }))}
                                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${carouselSettings.heroAutoplay ? 'bg-blue-600' : 'bg-slate-300'}`}
                                >
                                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${carouselSettings.heroAutoplay ? 'translate-x-6' : 'translate-x-1'}`} />
                                </button>
                            </div>

                            {/* Interval Selector */}
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block ml-1">
                                    Slide Duration (Interval)
                                </label>
                                <div className="grid grid-cols-4 gap-2">
                                    {[3, 5, 7, 10].map((sec) => (
                                        <button
                                            key={sec}
                                            type="button"
                                            onClick={() => setCarouselSettings(prev => ({ ...prev, heroInterval: sec }))}
                                            className={`py-3 rounded-2xl border text-xs font-black transition-all ${carouselSettings.heroInterval === sec ? 'bg-blue-50 border-blue-200 text-blue-600 shadow-sm' : 'bg-slate-50 border-slate-100 text-slate-600 hover:bg-white'}`}
                                        >
                                            {sec}s {sec === 5 && '(Std)'}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Indicators & Arrows Toggles */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl border border-slate-100">
                                    <div>
                                        <h4 className="text-[11px] font-black text-slate-800">Bottom Dots</h4>
                                        <p className="text-[9px] text-slate-400 font-bold">Slide indicators</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setCarouselSettings(prev => ({ ...prev, heroShowIndicators: !prev.heroShowIndicators }))}
                                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${carouselSettings.heroShowIndicators ? 'bg-blue-600' : 'bg-slate-300'}`}
                                    >
                                        <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${carouselSettings.heroShowIndicators ? 'translate-x-4' : 'translate-x-1'}`} />
                                    </button>
                                </div>

                                <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl border border-slate-100">
                                    <div>
                                        <h4 className="text-[11px] font-black text-slate-800">Arrow Chevrons</h4>
                                        <p className="text-[9px] text-slate-400 font-bold">Prev / Next arrows</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setCarouselSettings(prev => ({ ...prev, heroShowArrows: !prev.heroShowArrows }))}
                                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${carouselSettings.heroShowArrows ? 'bg-blue-600' : 'bg-slate-300'}`}
                                    >
                                        <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${carouselSettings.heroShowArrows ? 'translate-x-4' : 'translate-x-1'}`} />
                                    </button>
                                </div>
                            </div>

                            {/* Transition Style */}
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block ml-1">
                                    Transition Effect
                                </label>
                                <select
                                    value={carouselSettings.heroTransition}
                                    onChange={(e) => setCarouselSettings(prev => ({ ...prev, heroTransition: e.target.value }))}
                                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-bold text-slate-700 outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-400 transition-all"
                                >
                                    <option value="fade">Smooth Fade (Recommended)</option>
                                    <option value="zoom">Scale & Zoom Fade</option>
                                    <option value="slide">Horizontal Slide</option>
                                </select>
                            </div>

                            <div className="pt-4 border-t border-slate-100 flex items-center gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsSettingsModalOpen(false)}
                                    className="w-1/3 py-3 rounded-2xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    disabled={settingsSaving}
                                    type="submit"
                                    className="w-2/3 py-3 bg-blue-600 text-white rounded-2xl font-black text-xs hover:bg-blue-700 transition-all shadow-lg hover:shadow-blue-500/20 active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                                >
                                    {settingsSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save size={15} />}
                                    Save Carousel Settings
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default HeroCarouselManager;
