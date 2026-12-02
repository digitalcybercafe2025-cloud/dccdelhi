import React, { useEffect, useState, useCallback } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  Sparkles,
  Loader2,
  X,
  Upload,
  Eye,
  EyeOff,
  CheckCircle
} from 'lucide-react';
import api, { getMediaUrl } from '../../api/axios';
import { OtherService, OtherServiceColor, OtherServiceOptionGroup } from '../../../types';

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

interface FormState {
  title: string;
  description: string;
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
  requireFileUpload: boolean;
  uploadLabel: string;
  customHeadingPlaceholder: string;
  optionGroups: OtherServiceOptionGroup[];
}

const EMPTY_FORM: FormState = {
  title: '',
  description: '',
  categoryTag: 'Design',
  color: 'blue',
  startingPrice: 99,
  priority: 0,
  estimatedDays: '1-3 working days',
  active: true,
  image: '',
  allowQuantity: true,
  quantityOptionsStr: '1, 5, 10, 25, 50',
  allowHomeDelivery: true,
  allowFileUpload: true,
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
  const [saving, setSaving] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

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
  }, [fetchItems]);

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
    setForm(EMPTY_FORM);
    setImageFile(null);
    setModalOpen(true);
  };

  const openEditModal = (svc: OtherService) => {
    const cfg = svc.orderFormConfig || {};
    setEditingId(svc._id || svc.id || null);
    setForm({
      title: svc.title || '',
      description: svc.description || '',
      categoryTag: svc.categoryTag || 'Design',
      color: (svc.color as OtherServiceColor) || 'blue',
      startingPrice: svc.startingPrice ?? 99,
      priority: svc.priority ?? 0,
      estimatedDays: svc.estimatedDays || '1-3 working days',
      active: svc.active !== false,
      image: svc.image || '',
      allowQuantity: cfg.allowQuantity !== false,
      quantityOptionsStr: (cfg.quantityOptions || [1, 5, 10, 25, 50]).join(', '),
      allowHomeDelivery: cfg.allowHomeDelivery !== false,
      allowFileUpload: cfg.allowFileUpload !== false,
      requireFileUpload: Boolean(cfg.requireFileUpload),
      uploadLabel: cfg.uploadLabel || 'Upload Photo / Logo / Reference Sample (Optional)',
      customHeadingPlaceholder:
        cfg.customHeadingPlaceholder || 'Business / Event / Person Name to Print',
      optionGroups: Array.isArray(cfg.optionGroups)
        ? cfg.optionGroups.map((g) => ({ ...g, choices: [...(g.choices || [])] }))
        : []
    });
    setImageFile(null);
    setModalOpen(true);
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
                    {(svc.orderFormConfig?.optionGroups || []).length} option group(s) •{' '}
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
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 z-10 bg-white px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-900">
                {editingId ? 'Edit Other Service' : 'Add New Other Service'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">
                    Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    placeholder="e.g. Poster & Banner Design"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-800"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">
                    Pill Tag Label *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.categoryTag}
                    onChange={(e) => setForm((f) => ({ ...f, categoryTag: e.target.value }))}
                    placeholder="Design / Print / ID Card / Badge"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">
                  Short Description *
                </label>
                <textarea
                  rows={2}
                  required
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">
                    Starting ₹
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.startingPrice}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, startingPrice: Number(e.target.value) || 0 }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-800"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">
                    Priority
                  </label>
                  <input
                    type="number"
                    value={form.priority}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, priority: Number(e.target.value) || 0 }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-800"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">
                    Theme Color
                  </label>
                  <select
                    value={form.color}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, color: e.target.value as OtherServiceColor }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-800"
                  >
                    {(['blue', 'pink', 'green', 'orange', 'purple', 'amber', 'rose', 'sky'] as const).map(
                      (c) => (
                        <option key={c} value={c}>
                          {c.toUpperCase()}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">
                    Turnaround
                  </label>
                  <input
                    type="text"
                    value={form.estimatedDays}
                    onChange={(e) => setForm((f) => ({ ...f, estimatedDays: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-800"
                  />
                </div>
              </div>

              {/* Image Upload / URL */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">
                    Image URL (or upload file)
                  </label>
                  <input
                    type="text"
                    value={form.image}
                    onChange={(e) => setForm((f) => ({ ...f, image: e.target.value }))}
                    placeholder="https://... or /uploads/..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700"
                  />
                </div>
                <div>
                  <label className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 text-xs font-black cursor-pointer hover:bg-blue-100">
                    <Upload className="w-4 h-4" />
                    <span>{imageFile ? imageFile.name : 'Upload Card Thumbnail'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Order Form Options Config */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">
                  Order Form Behavior &amp; Custom Options
                </h4>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-bold text-slate-700">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.active}
                      onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
                    />
                    Active
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.allowQuantity}
                      onChange={(e) => setForm((f) => ({ ...f, allowQuantity: e.target.checked }))}
                    />
                    Quantity
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.allowHomeDelivery}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, allowHomeDelivery: e.target.checked }))
                      }
                    />
                    Home Delivery
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.allowFileUpload}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, allowFileUpload: e.target.checked }))
                      }
                    />
                    File Upload
                  </label>
                </div>

                {form.allowQuantity && (
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">
                      Quantity Presets (comma separated)
                    </label>
                    <input
                      type="text"
                      value={form.quantityOptionsStr}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, quantityOptionsStr: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700"
                    />
                  </div>
                )}

                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-600">
                      Dynamic Option Groups (Size, Paper, Frame, Style...)
                    </span>
                    <button
                      type="button"
                      onClick={addOptionGroup}
                      className="px-3 py-1 rounded-lg bg-blue-600 text-white text-[11px] font-black cursor-pointer"
                    >
                      + Add Option Group
                    </button>
                  </div>

                  {form.optionGroups.map((grp, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-white border border-slate-200 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={grp.label}
                          onChange={(e) => updateOptionGroup(idx, { label: e.target.value })}
                          placeholder="Group Label (e.g. Paper Size)"
                          className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-bold"
                        />
                        <label className="flex items-center gap-1 text-[11px] font-bold text-slate-600">
                          <input
                            type="checkbox"
                            checked={Boolean(grp.required)}
                            onChange={(e) =>
                              updateOptionGroup(idx, { required: e.target.checked })
                            }
                          />
                          Req
                        </label>
                        <button
                          type="button"
                          onClick={() => removeOptionGroup(idx)}
                          className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={(grp.choices || []).join(', ')}
                        onChange={(e) =>
                          updateOptionGroup(idx, {
                            choices: e.target.value.split(',').map((s) => s.trim())
                          })
                        }
                        placeholder="Choices comma-separated (e.g. A4, A3, Flex Banner)"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-bold"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-black text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {editingId ? 'Save Changes' : 'Create Service'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
