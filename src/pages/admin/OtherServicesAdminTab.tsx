import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  Sparkles,
  Loader2,
  X,
  UploadCloud,
  Eye,
  EyeOff,
  CheckCircle,
  Settings,
  Info,
  Layers,
  Crown,
  Star,
  Award,
  Shield,
  Zap,
  Gem,
  Palette,
  Printer,
  Briefcase,
  Clock,
  ChevronDown,
  ShoppingBag,
  GripVertical,
  RotateCcw,
  Image as ImageIcon
} from 'lucide-react';
import api, { getMediaUrl } from '../../api/axios';
import {
  OtherService,
  OtherServiceCategoryItem,
  OtherServiceColor,
  OtherServiceOptionGroup
} from '../../../types';

const COLOR_BADGE: Record<OtherServiceColor, string> = {
  blue: 'bg-blue-600 text-white',
  pink: 'bg-pink-600 text-white',
  green: 'bg-emerald-600 text-white',
  orange: 'bg-orange-500 text-white',
  purple: 'bg-purple-600 text-white',
  amber: 'bg-amber-500 text-white',
  rose: 'bg-rose-600 text-white',
  sky: 'bg-sky-600 text-white'
};

const COLOR_DOT_BG: Record<OtherServiceColor, string> = {
  blue: 'bg-blue-600',
  pink: 'bg-pink-500',
  green: 'bg-emerald-500',
  orange: 'bg-orange-500',
  purple: 'bg-purple-600',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
  sky: 'bg-sky-500'
};

const CATEGORY_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  layers: Layers,
  crown: Crown,
  star: Star,
  sparkles: Sparkles,
  award: Award,
  shield: Shield,
  zap: Zap,
  gem: Gem,
  palette: Palette,
  printer: Printer,
  briefcase: Briefcase,
  check: CheckCircle
};

const CATEGORY_COLOR_STYLES: Record<string, { box: string; icon: string }> = {
  blue: { box: 'bg-blue-50 dark:bg-blue-950/60', icon: 'text-blue-600 dark:text-blue-400' },
  orange: { box: 'bg-orange-50 dark:bg-orange-950/60', icon: 'text-orange-500 dark:text-orange-400' },
  amber: { box: 'bg-amber-50 dark:bg-amber-950/60', icon: 'text-amber-500 dark:text-amber-400' },
  purple: { box: 'bg-purple-50 dark:bg-purple-950/60', icon: 'text-purple-600 dark:text-purple-400' },
  pink: { box: 'bg-pink-50 dark:bg-pink-950/60', icon: 'text-pink-600 dark:text-pink-400' },
  emerald: { box: 'bg-emerald-50 dark:bg-emerald-950/60', icon: 'text-emerald-600 dark:text-emerald-400' },
  rose: { box: 'bg-rose-50 dark:bg-rose-950/60', icon: 'text-rose-600 dark:text-rose-400' },
  sky: { box: 'bg-sky-50 dark:bg-sky-950/60', icon: 'text-sky-600 dark:text-sky-400' }
};

const DEFAULT_CATEGORIES: OtherServiceCategoryItem[] = [
  { key: 'basic', name: 'Basic', subtitle: 'Simple & Essential', icon: 'layers', color: 'blue', badge: '' },
  { key: 'professional', name: 'Professional', subtitle: 'Most Popular Choice', icon: 'crown', color: 'orange', badge: 'Popular' },
  { key: 'premium', name: 'Premium', subtitle: 'Advanced & Custom', icon: 'star', color: 'amber', badge: '' }
];

const TURNAROUND_PRESETS = [
  'Same Day / 24 hours',
  '24-48 hours',
  '1-2 working days',
  '2-3 working days',
  '2-4 working days',
  '3-5 working days',
  '5-7 working days'
];

interface FormState {
  title: string;
  description: string;
  serviceCategory: string;
  categoryTag: string;
  color: OtherServiceColor;
  startingPrice: number;
  priority: number;
  estimatedDays: string;
  active: boolean;
  image: string;
  allowQuantity: boolean;
  quantityOptionsStr: string;
  allowHomeDelivery: boolean;
  allowFileUpload: boolean;
  enableCustomFields: boolean;
  requireFileUpload: boolean;
  uploadLabel: string;
  customHeadingPlaceholder: string;
  optionGroups: OtherServiceOptionGroup[];
}

const EMPTY_FORM: FormState = {
  title: '',
  description: '',
  serviceCategory: 'professional',
  categoryTag: 'Design',
  color: 'blue',
  startingPrice: 99,
  priority: 0,
  estimatedDays: '2-3 working days',
  active: true,
  image: '',
  allowQuantity: true,
  quantityOptionsStr: '1, 5, 10, 25, 50',
  allowHomeDelivery: true,
  allowFileUpload: true,
  enableCustomFields: false,
  requireFileUpload: false,
  uploadLabel: 'Upload Photo / Logo / Reference Sample (Optional)',
  customHeadingPlaceholder: 'Business / Event / Person Name to Print',
  optionGroups: []
};

export const OtherServicesAdminTab: React.FC = () => {
  const [items, setItems] = useState<OtherService[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState('');
  const [seeding, setSeeding] = useState(false);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>('');
  const [saving, setSaving] = useState(false);

  // Categories state
  const [categories, setCategories] = useState<OtherServiceCategoryItem[]>(DEFAULT_CATEGORIES);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [draftCategories, setDraftCategories] = useState<OtherServiceCategoryItem[]>(DEFAULT_CATEGORIES);
  const [savingCategories, setSavingCategories] = useState(false);

  // Custom dropdown states
  const [colorDropdownOpen, setColorDropdownOpen] = useState(false);
  const [customTurnaroundMode, setCustomTurnaroundMode] = useState(false);
  const colorDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!imageFile) {
      setImagePreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(imageFile);
    setImagePreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (colorDropdownRef.current && !colorDropdownRef.current.contains(e.target as Node)) {
        setColorDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const fetchCategories = useCallback(async () => {
    try {
      const res = await api.get('/other-services/categories');
      if (res.data?.success && Array.isArray(res.data.data) && res.data.data.length > 0) {
        setCategories(res.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch other service categories:', err);
    }
  }, []);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/other-services/admin/all');
      if (res.data?.success && Array.isArray(res.data.data)) {
        setItems(res.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch other services:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchItems();
    fetchCategories();
  }, [fetchItems, fetchCategories]);

  const handleSeedDefaults = async () => {
    setSeeding(true);
    try {
      const res = await api.post('/other-services/admin/seed');
      if (res.data?.success) {
        setItems(res.data.data || []);
        showToast(
          res.data.added > 0
            ? `Added ${res.data.added} default service(s)!`
            : 'All 8 default services are already present.'
        );
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to seed defaults.');
    } finally {
      setSeeding(false);
    }
  };

  const openCreateModal = () => {
    setEditingId(null);
    const defaultCat = categories.find((c) => c.key === 'professional')?.key || categories[0]?.key || 'professional';
    setForm({ ...EMPTY_FORM, serviceCategory: defaultCat });
    setImageFile(null);
    setCustomTurnaroundMode(false);
    setColorDropdownOpen(false);
    setModalOpen(true);
  };

  const openEditModal = (svc: OtherService) => {
    const cfg = svc.orderFormConfig || {};
    const turnaround = svc.estimatedDays || '2-3 working days';
    const defaultCat = categories.find((c) => c.key === 'professional')?.key || categories[0]?.key || 'professional';
    setEditingId(svc._id || svc.id || null);
    setForm({
      title: svc.title || '',
      description: svc.description || '',
      serviceCategory: svc.serviceCategory || defaultCat,
      categoryTag: svc.categoryTag || 'Design',
      color: (svc.color as OtherServiceColor) || 'blue',
      startingPrice: svc.startingPrice ?? 99,
      priority: svc.priority ?? 0,
      estimatedDays: turnaround,
      active: svc.active !== false,
      image: svc.image || '',
      allowQuantity: cfg.allowQuantity !== false,
      quantityOptionsStr: (cfg.quantityOptions || [1, 5, 10, 25, 50]).join(', '),
      allowHomeDelivery: cfg.allowHomeDelivery !== false,
      allowFileUpload: cfg.allowFileUpload !== false,
      enableCustomFields: Boolean(cfg.enableCustomFields),
      requireFileUpload: Boolean(cfg.requireFileUpload),
      uploadLabel: cfg.uploadLabel || 'Upload Photo / Logo / Reference Sample (Optional)',
      customHeadingPlaceholder:
        cfg.customHeadingPlaceholder || 'Business / Event / Person Name to Print',
      optionGroups: Array.isArray(cfg.optionGroups)
        ? cfg.optionGroups.map((g) => ({ ...g, choices: [...(g.choices || [])] }))
        : []
    });
    setImageFile(null);
    setCustomTurnaroundMode(!TURNAROUND_PRESETS.includes(turnaround));
    setColorDropdownOpen(false);
    setModalOpen(true);
  };

  const openCategoryManager = () => {
    setDraftCategories(categories.map((c) => ({ ...c })));
    setCategoryModalOpen(true);
  };

  const handleSaveCategories = async () => {
    const cleaned = draftCategories
      .map((c, idx) => ({
        ...c,
        name: c.name.trim(),
        subtitle: c.subtitle.trim(),
        badge: (c.badge || '').trim(),
        key:
          (c.key || c.name)
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '_') || `cat_${idx + 1}`
      }))
      .filter((c) => c.name);

    if (cleaned.length === 0) {
      alert('At least one category with a name is required.');
      return;
    }

    setSavingCategories(true);
    try {
      const res = await api.put('/other-services/admin/categories', { categories: cleaned });
      if (res.data?.success && Array.isArray(res.data.data)) {
        setCategories(res.data.data);
        if (!res.data.data.some((c: OtherServiceCategoryItem) => c.key === form.serviceCategory)) {
          setForm((f) => ({ ...f, serviceCategory: res.data.data[0].key }));
        }
        setCategoryModalOpen(false);
        showToast('Service categories updated!');
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to save categories.');
    } finally {
      setSavingCategories(false);
    }
  };

  const handleImageFileSelect = (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Please select a valid JPG or PNG image.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      alert('Image size must be 2 MB or less.');
      return;
    }
    setImageFile(file);
  };

  const handleClearImage = () => {
    setImageFile(null);
    setForm((f) => ({ ...f, image: '' }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim()) {
      alert('Title and description are required.');
      return;
    }

    setSaving(true);
    try {
      const qtyNums = form.quantityOptionsStr
        .split(',')
        .map((n) => parseInt(n.trim(), 10))
        .filter((n) => !isNaN(n) && n > 0);

      const orderFormConfig = {
        allowQuantity: form.allowQuantity,
        quantityOptions: qtyNums.length > 0 ? qtyNums : [1],
        allowHomeDelivery: form.allowHomeDelivery,
        allowFileUpload: form.allowFileUpload,
        enableCustomFields: form.enableCustomFields,
        requireFileUpload: form.requireFileUpload,
        uploadLabel: form.uploadLabel.trim(),
        customHeadingPlaceholder: form.customHeadingPlaceholder.trim(),
        optionGroups: form.optionGroups
          .filter((g) => g.label.trim() && g.choices.length > 0)
          .map((g) => ({
            key:
              (g.key || g.label)
                .trim()
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '_') || 'option',
            label: g.label.trim(),
            choices: g.choices.filter(Boolean),
            required: Boolean(g.required)
          }))
      };

      const fd = new FormData();
      fd.append('title', form.title.trim());
      fd.append('description', form.description.trim());
      fd.append('serviceCategory', form.serviceCategory || 'professional');
      fd.append('categoryTag', form.categoryTag.trim() || 'Design');
      fd.append('color', form.color);
      fd.append('startingPrice', String(Number(form.startingPrice) || 0));
      fd.append('priority', String(Number(form.priority) || 0));
      fd.append('estimatedDays', form.estimatedDays.trim());
      fd.append('active', String(form.active));
      fd.append('image', form.image.trim());
      fd.append('orderFormConfig', JSON.stringify(orderFormConfig));
      if (imageFile) {
        fd.append('image', imageFile);
      }

      if (editingId) {
        await api.put(`/other-services/${editingId}`, fd);
        showToast('Other Service updated successfully!');
      } else {
        await api.post('/other-services', fd);
        showToast('New Other Service created!');
      }

      setModalOpen(false);
      await fetchItems();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to save Other Service.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (svc: OtherService) => {
    const id = svc._id || svc.id;
    if (!id) return;
    try {
      await api.put(`/other-services/${id}`, { active: !svc.active });
      setItems((prev) =>
        prev.map((item) => ((item._id || item.id) === id ? { ...item, active: !svc.active } : item))
      );
      showToast(svc.active ? 'Service hidden from website' : 'Service enabled on website');
    } catch {
      alert('Failed to update status.');
    }
  };

  const handleDelete = async (svc: OtherService) => {
    const id = svc._id || svc.id;
    if (!id) return;
    if (!window.confirm(`Delete "${svc.title}" permanently?`)) return;
    try {
      await api.delete(`/other-services/${id}`);
      setItems((prev) => prev.filter((item) => (item._id || item.id) !== id));
      showToast('Other Service deleted.');
    } catch {
      alert('Failed to delete item.');
    }
  };

  const addOptionGroup = () => {
    setForm((prev) => ({
      ...prev,
      optionGroups: [
        ...prev.optionGroups,
        { key: `opt_${prev.optionGroups.length + 1}`, label: '', choices: ['Option A', 'Option B'], required: true }
      ]
    }));
  };

  const updateOptionGroup = (idx: number, patch: Partial<OtherServiceOptionGroup>) => {
    setForm((prev) => ({
      ...prev,
      optionGroups: prev.optionGroups.map((g, i) => (i === idx ? { ...g, ...patch } : g))
    }));
  };

  const removeOptionGroup = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      optionGroups: prev.optionGroups.filter((_, i) => i !== idx)
    }));
  };

  const filtered = items.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.title?.toLowerCase().includes(q) ||
      s.categoryTag?.toLowerCase().includes(q) ||
      s.description?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-2xl shadow-xl text-xs font-bold flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-white p-4 sm:p-5 rounded-3xl border border-slate-100 shadow-sm">
        <div className="relative flex-1 max-w-sm">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search design, print, ID card..."
            className="w-full pl-4 pr-10 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 placeholder:text-slate-400 text-sm font-bold outline-none focus:border-blue-400 shadow-sm"
          />
          <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={handleSeedDefaults}
            disabled={seeding}
            className="px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 text-xs font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {seeding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            <span>Seed 8 Defaults</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-md shadow-blue-500/20 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Other Service</span>
          </button>
        </div>
      </div>

      {/* Cards Grid */}
      {loading ? (
        <div className="bg-white rounded-3xl border border-slate-100 p-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
            Loading Other Services...
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-100 p-12 text-center">
          <p className="text-sm font-bold text-slate-500 mb-3">
            No Other Services match your search.
          </p>
          <button
            type="button"
            onClick={handleSeedDefaults}
            className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-black cursor-pointer"
          >
            Restore Default 8 Services
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((svc) => {
            const id = svc._id || svc.id || svc.title;
            return (
              <div
                key={id}
                className={`bg-white rounded-2xl border shadow-sm overflow-hidden flex flex-col transition-all ${
                  svc.active === false ? 'opacity-65 border-slate-200' : 'border-slate-100'
                }`}
              >
                <div className="relative h-36 bg-slate-100 overflow-hidden">
                  {svc.image ? (
                    <img
                      src={getMediaUrl(svc.image)}
                      alt={svc.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs font-bold">
                      No Custom Image
                    </div>
                  )}
                  <span
                    className={`absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full text-[10px] font-black shadow ${
                      COLOR_BADGE[(svc.color as OtherServiceColor) || 'blue'] || COLOR_BADGE.blue
                    }`}
                  >
                    {svc.categoryTag}
                  </span>
                  <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-white/90 text-slate-700 text-[10px] font-black shadow">
                    P: {svc.priority ?? 0}
                  </span>
                </div>

                <div className="p-4 flex flex-col flex-1">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h4 className="font-black text-sm text-slate-900 line-clamp-1">{svc.title}</h4>
                    <span className="text-sm font-black text-blue-600 shrink-0">
                      ₹{svc.startingPrice}/-
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 line-clamp-2 mb-3">{svc.description}</p>

                  <div className="text-[11px] font-bold text-slate-400 mb-3">
                    {(categories.find((c) => c.key === svc.serviceCategory)?.name || 'Professional')}{' '}
                    • {(svc.orderFormConfig?.optionGroups || []).length} option group(s) •{' '}
                    {svc.estimatedDays || '1-3 days'}
                  </div>

                  <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(svc)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold flex items-center gap-1 cursor-pointer ${
                        svc.active !== false
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {svc.active !== false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      {svc.active !== false ? 'Active' : 'Hidden'}
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(svc)}
                        className="p-2 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 cursor-pointer"
                        title="Edit Service"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(svc)}
                        className="p-2 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                        title="Delete Service"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200/80 dark:border-slate-700 w-full max-w-2xl max-h-[92vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="sticky top-0 z-20 bg-white dark:bg-slate-900 px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-xs">
                  {editingId ? <Edit3 className="w-3.5 h-3.5" /> : <Plus className="w-4 h-4" />}
                </span>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
                  {editingId ? 'Edit Other Service' : 'Add New Other Service'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4">
              {/* Service Category Section */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      Service Category <span className="text-rose-500">*</span>
                    </span>
                    <span
                      title="Choose a tier/category for this service or customize names & icons via Manage Categories"
                      className="text-slate-400 cursor-help"
                    >
                      <Info className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={openCategoryManager}
                    className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400 cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>Manage Categories</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  {categories.map((cat) => {
                    const isSelected = form.serviceCategory === cat.key;
                    const IconComp = CATEGORY_ICON_MAP[cat.icon] || Layers;
                    const colorStyle = CATEGORY_COLOR_STYLES[cat.color] || CATEGORY_COLOR_STYLES.blue;
                    return (
                      <button
                        key={cat.key}
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, serviceCategory: cat.key }))}
                        className={`relative flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'border-blue-500 bg-blue-50/30 dark:bg-blue-950/30 ring-1 ring-blue-500/30 shadow-xs'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 hover:border-slate-300 dark:hover:border-slate-600'
                        }`}
                      >
                        {cat.badge && (
                          <span className="absolute -top-2 right-2.5 px-2 py-0.5 rounded-full bg-blue-600 text-white text-[9px] font-extrabold tracking-wide shadow-xs">
                            {cat.badge}
                          </span>
                        )}
                        <span
                          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${colorStyle.box}`}
                        >
                          <IconComp className={`w-4 h-4 ${colorStyle.icon}`} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                            {cat.name}
                          </div>
                          {cat.subtitle && (
                            <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 truncate">
                              {cat.subtitle}
                            </div>
                          )}
                        </div>
                        <span
                          className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'border-blue-600 bg-white dark:bg-slate-900'
                              : 'border-slate-300 dark:border-slate-600'
                          }`}
                        >
                          {isSelected && <span className="w-2 h-2 rounded-full bg-blue-600" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Title & Pill Tag Label */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    placeholder="e.g. Visiting Card Design"
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-white outline-none focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Pill Tag Label <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.categoryTag}
                    onChange={(e) => setForm((f) => ({ ...f, categoryTag: e.target.value }))}
                    placeholder="Design / Print / ID Card / Badge"
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-white outline-none focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800"
                  />
                </div>
              </div>

              {/* Short Description */}
              <div>
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Short Description <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={2}
                  required
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Professional & Customized Business Visiting Cards"
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-white outline-none focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800"
                />
              </div>

              {/* Starting Price, Priority, Theme Color (with dot), Turnaround */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Starting ₹
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.startingPrice}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, startingPrice: Number(e.target.value) || 0 }))
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-white outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Priority
                  </label>
                  <input
                    type="number"
                    value={form.priority}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, priority: Number(e.target.value) || 0 }))
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-white outline-none focus:border-blue-500"
                  />
                </div>

                {/* Theme Color Dropdown with Color Dot */}
                <div ref={colorDropdownRef} className="relative">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Theme Color
                  </label>
                  <button
                    type="button"
                    onClick={() => setColorDropdownOpen((o) => !o)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-white flex items-center justify-between gap-2 cursor-pointer hover:border-slate-300"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <span className={`w-3 h-3 rounded-full shrink-0 ${COLOR_DOT_BG[form.color] || 'bg-blue-600'}`} />
                      <span>{form.color.toUpperCase()}</span>
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </button>
                  {colorDropdownOpen && (
                    <div className="absolute left-0 right-0 mt-1 z-30 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg py-1 max-h-48 overflow-y-auto">
                      {(['blue', 'pink', 'green', 'orange', 'purple', 'amber', 'rose', 'sky'] as const).map(
                        (c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => {
                              setForm((f) => ({ ...f, color: c }));
                              setColorDropdownOpen(false);
                            }}
                            className={`w-full px-3 py-1.5 text-left text-xs font-bold flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer ${
                              form.color === c
                                ? 'bg-blue-50/70 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
                                : 'text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            <span className={`w-3 h-3 rounded-full shrink-0 ${COLOR_DOT_BG[c]}`} />
                            <span>{c.toUpperCase()}</span>
                          </button>
                        )
                      )}
                    </div>
                  )}
                </div>

                {/* Turnaround */}
                <div>
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Turnaround
                  </label>
                  {customTurnaroundMode ? (
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        value={form.estimatedDays}
                        onChange={(e) => setForm((f) => ({ ...f, estimatedDays: e.target.value }))}
                        placeholder="e.g. 2-3 working days"
                        className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-white outline-none focus:border-blue-500"
                      />
                      <button
                        type="button"
                        onClick={() => setCustomTurnaroundMode(false)}
                        title="Choose from presets"
                        className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-700 cursor-pointer"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="relative">
                      <Clock className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <select
                        value={
                          TURNAROUND_PRESETS.includes(form.estimatedDays)
                            ? form.estimatedDays
                            : '__custom__'
                        }
                        onChange={(e) => {
                          if (e.target.value === '__custom__') {
                            setCustomTurnaroundMode(true);
                          } else {
                            setForm((f) => ({ ...f, estimatedDays: e.target.value }));
                          }
                        }}
                        className="w-full pl-8 pr-2 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-white outline-none focus:border-blue-500 cursor-pointer"
                      >
                        {TURNAROUND_PRESETS.map((preset) => (
                          <option key={preset} value={preset}>
                            {preset}
                          </option>
                        ))}
                        <option value="__custom__">Custom...</option>
                      </select>
                    </div>
                  )}
                </div>
              </div>

              {/* Service Image (Icon / Thumbnail) — Preview + Dashed Upload + URL Input */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                    Service Image (Icon / Thumbnail)
                  </span>
                  <span
                    title="Upload a card thumbnail (JPG, PNG max 2 MB) or paste an image URL below"
                    className="text-slate-400 cursor-help"
                  >
                    <Info className="w-3.5 h-3.5" />
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 items-stretch">
                  {/* Preview Thumbnail Card */}
                  <div className="relative w-full sm:w-48 h-28 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 overflow-hidden shrink-0 flex items-center justify-center">
                    {imagePreviewUrl || form.image ? (
                      <>
                        <img
                          src={imagePreviewUrl || getMediaUrl(form.image)}
                          alt={form.title || 'Service preview'}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={handleClearImage}
                          title="Remove image"
                          className="absolute bottom-2 right-2 w-7 h-7 rounded-full bg-slate-900/75 hover:bg-rose-600 text-white flex items-center justify-center shadow-md cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <div className="flex flex-col items-center gap-1 text-slate-400">
                        <ImageIcon className="w-6 h-6" />
                        <span className="text-[10px] font-semibold">No Image</span>
                      </div>
                    )}
                  </div>

                  {/* Dashed Upload Box */}
                  <label className="flex-1 min-h-[7rem] rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-400 dark:hover:border-blue-500 bg-slate-50/70 dark:bg-slate-800/40 flex flex-col items-center justify-center gap-1 px-4 py-3 cursor-pointer transition-colors">
                    <UploadCloud className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200 text-center truncate max-w-full">
                      {imageFile ? imageFile.name : 'Upload Image'}
                    </span>
                    <span className="text-[10px] font-medium text-slate-400">
                      JPG, PNG (Max 2 MB)
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/*"
                      onChange={(e) => handleImageFileSelect(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* Image URL Input (kept alongside upload) */}
                <div>
                  <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                    Image URL (or upload above)
                  </label>
                  <input
                    type="text"
                    value={form.image}
                    onChange={(e) => setForm((f) => ({ ...f, image: e.target.value }))}
                    placeholder="https://... or /uploads/..."
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Order Form Behavior & Custom Options */}
              <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/90 dark:border-slate-700 space-y-3">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <h4 className="text-xs font-extrabold text-slate-800 dark:text-white">
                    Order Form Behavior &amp; Custom Options
                  </h4>
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.active}
                      onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
                      className="w-3.5 h-3.5 rounded accent-blue-600 cursor-pointer"
                    />
                    <span>Active</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.allowQuantity}
                      onChange={(e) => setForm((f) => ({ ...f, allowQuantity: e.target.checked }))}
                      className="w-3.5 h-3.5 rounded accent-blue-600 cursor-pointer"
                    />
                    <span>Quantity</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.allowHomeDelivery}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, allowHomeDelivery: e.target.checked }))
                      }
                      className="w-3.5 h-3.5 rounded accent-blue-600 cursor-pointer"
                    />
                    <span>Home Delivery</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.allowFileUpload}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, allowFileUpload: e.target.checked }))
                      }
                      className="w-3.5 h-3.5 rounded accent-blue-600 cursor-pointer"
                    />
                    <span>File Upload</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.enableCustomFields}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, enableCustomFields: e.target.checked }))
                      }
                      className="w-3.5 h-3.5 rounded accent-blue-600 cursor-pointer"
                    />
                    <span>Custom Fields</span>
                    <span
                      title="Configure document upload instructions, required upload, and print heading placeholder"
                      className="text-slate-400"
                    >
                      <Info className="w-3.5 h-3.5" />
                    </span>
                  </label>
                </div>

                {form.allowQuantity && (
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1 mb-1">
                      <span>Quantity Presets (Comma Separated)</span>
                      <Info className="w-3 h-3 text-slate-400" />
                    </label>
                    <input
                      type="text"
                      value={form.quantityOptionsStr}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, quantityOptionsStr: e.target.value }))
                      }
                      placeholder="100, 250, 500, 1000"
                      className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:border-blue-500"
                    />
                  </div>
                )}

                {form.enableCustomFields && (
                  <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                        Document &amp; Print Field Settings
                      </span>
                      <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.requireFileUpload}
                          onChange={(e) =>
                            setForm((f) => ({ ...f, requireFileUpload: e.target.checked }))
                          }
                          className="w-3.5 h-3.5 rounded accent-blue-600"
                        />
                        <span>Require File Upload</span>
                      </label>
                    </div>
                    <input
                      type="text"
                      value={form.uploadLabel}
                      onChange={(e) => setForm((f) => ({ ...f, uploadLabel: e.target.value }))}
                      placeholder="Upload Label (e.g. Upload Brand Logo / Old Card Photo)"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
                    />
                    <input
                      type="text"
                      value={form.customHeadingPlaceholder}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, customHeadingPlaceholder: e.target.value }))
                      }
                      placeholder="Custom Heading Placeholder (e.g. Business Name & Tagline)"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
                    />
                  </div>
                )}

                {/* Dynamic Option Groups */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                      Dynamic Option Groups (Size, Paper, Frame, Style...)
                    </span>
                    <button
                      type="button"
                      onClick={addOptionGroup}
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold cursor-pointer shadow-xs shrink-0"
                    >
                      + Add Option Group
                    </button>
                  </div>

                  {form.optionGroups.map((grp, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <GripVertical className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                        <input
                          type="text"
                          value={grp.label}
                          onChange={(e) => updateOptionGroup(idx, { label: e.target.value })}
                          placeholder="Group Label (e.g. Printing Side)"
                          className="flex-1 px-2.5 py-1.5 rounded-md bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-white outline-none focus:border-blue-500"
                        />
                        <label className="flex items-center gap-1 text-[11px] font-bold text-slate-600 dark:text-slate-300 cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            checked={Boolean(grp.required)}
                            onChange={(e) =>
                              updateOptionGroup(idx, { required: e.target.checked })
                            }
                            className="w-3.5 h-3.5 rounded accent-blue-600"
                          />
                          <span>Req</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => removeOptionGroup(idx)}
                          className="p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <GripVertical className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                        <input
                          type="text"
                          value={(grp.choices || []).join(', ')}
                          onChange={(e) =>
                            updateOptionGroup(idx, {
                              choices: e.target.value.split(',').map((s) => s.trim())
                            })
                          }
                          placeholder="Choices comma-separated (e.g. Single Side, Both Sides)"
                          className="w-full px-2.5 py-1.5 rounded-md bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-2 cursor-pointer disabled:opacity-50 shadow-sm"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {editingId ? 'Save Changes' : 'Create Service'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manage Categories Sub-Modal */}
      {categoryModalOpen && (
        <div className="fixed inset-0 z-[60] bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-xl max-h-[88vh] overflow-y-auto">
            <div className="sticky top-0 z-10 bg-white dark:bg-slate-900 px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Settings className="w-4 h-4 text-blue-600" />
                <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Manage Service Categories
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setCategoryModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Customize category names, subtitles, icons, colors, and badges across all Other Services.
              </p>

              {draftCategories.map((cat, idx) => {
                const IconComp = CATEGORY_ICON_MAP[cat.icon] || Layers;
                const colorStyle = CATEGORY_COLOR_STYLES[cat.color] || CATEGORY_COLOR_STYLES.blue;
                return (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${colorStyle.box}`}
                      >
                        <IconComp className={`w-4 h-4 ${colorStyle.icon}`} />
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 flex-1">
                        <input
                          type="text"
                          value={cat.name}
                          onChange={(e) =>
                            setDraftCategories((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, name: e.target.value } : item
                              )
                            )
                          }
                          placeholder="Category Name (e.g. Basic)"
                          className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-white"
                        />
                        <input
                          type="text"
                          value={cat.subtitle}
                          onChange={(e) =>
                            setDraftCategories((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, subtitle: e.target.value } : item
                              )
                            )
                          }
                          placeholder="Subtitle (e.g. Simple & Essential)"
                          className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={draftCategories.length <= 1}
                        onClick={() =>
                          setDraftCategories((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer disabled:opacity-30"
                        title="Remove category"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 block mb-0.5">
                          Icon
                        </label>
                        <select
                          value={cat.icon}
                          onChange={(e) =>
                            setDraftCategories((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, icon: e.target.value } : item
                              )
                            )
                          }
                          className="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
                        >
                          {Object.keys(CATEGORY_ICON_MAP).map((iconKey) => (
                            <option key={iconKey} value={iconKey}>
                              {iconKey.charAt(0).toUpperCase() + iconKey.slice(1)}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 block mb-0.5">
                          Icon Color
                        </label>
                        <select
                          value={cat.color}
                          onChange={(e) =>
                            setDraftCategories((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, color: e.target.value } : item
                              )
                            )
                          }
                          className="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
                        >
                          {Object.keys(CATEGORY_COLOR_STYLES).map((colKey) => (
                            <option key={colKey} value={colKey}>
                              {colKey.charAt(0).toUpperCase() + colKey.slice(1)}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 block mb-0.5">
                          Badge (Optional)
                        </label>
                        <input
                          type="text"
                          value={cat.badge || ''}
                          onChange={(e) =>
                            setDraftCategories((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, badge: e.target.value } : item
                              )
                            )
                          }
                          placeholder="e.g. Popular"
                          className="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setDraftCategories((prev) => [
                        ...prev,
                        {
                          key: `custom_${Date.now()}`,
                          name: 'Custom Tier',
                          subtitle: 'Tailored Option',
                          icon: 'sparkles',
                          color: 'purple',
                          badge: ''
                        }
                      ])
                    }
                    className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 text-xs font-bold hover:bg-blue-100 cursor-pointer"
                  >
                    + Add Category
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraftCategories(DEFAULT_CATEGORIES.map((c) => ({ ...c })))}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-bold hover:bg-slate-200 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCategoryModalOpen(false)}
                    className="px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={savingCategories}
                    onClick={handleSaveCategories}
                    className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {savingCategories && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Save Categories</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
