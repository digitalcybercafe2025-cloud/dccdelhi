import React, { useState, useEffect, useCallback } from 'react';
import { Trash2, Plus, Search, LayoutGrid, List, Settings, X, Download, Layers, Pencil, Maximize2, Minimize2, Upload, Link2, ExternalLink, Copy, CheckCircle2, Eye, Clock, GripVertical, Image as ImageIcon, ChevronsUpDown, Landmark } from 'lucide-react';
import api, { getMediaUrl, handleMediaImageError } from '../../api/axios';
import { OtherServicesAdminTab } from './OtherServicesAdminTab';
import {
    MASTER_DOCUMENT_LIST,
    GENERAL_SUBTYPE_PRESETS,
    VOTER_SUBTYPE_PRESETS,
    ServiceDocumentConfig,
} from '../../constants/documentCatalog';

// ── Design tokens matching Dashboard ─────────────────────────────────────────
const inputCls = 'px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 placeholder:text-slate-400 text-sm font-bold outline-none focus:border-blue-400 transition-colors';
const labelCls = 'text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1.5';
const modalInputCls = 'w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-sm font-bold outline-none focus:border-blue-400 transition-colors';
const modalSelectCls = 'w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 text-sm font-bold outline-none focus:border-blue-400';

const EMPTY = {
    title: '',
    description: '',
    image: '',
    fee: 0,
    category: 'Government',
    color: 'blue',
    priority: 0,
    estimatedDays: '7-10 working days',
    requiredDocs: '',
    mandatoryDocs: '',
    idProofs: '',
    addressProofs: '',
    otherDocs: '',
    externalLink: '',
    visitType: 'online',
    visitNote: '',
    isDraft: false
};

const ServicesManager: React.FC = () => {
    const [activeSectionTab, setActiveSectionTab] = useState<'main' | 'other'>('main');
    const [services, setServices] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editing, setEditing] = useState<any | null>(null);
    const [form, setForm] = useState(EMPTY);
    const [saving, setSaving] = useState(false);
    const [search, setSearch] = useState('');
    const [viewMode, setViewMode] = useState<'grid' | 'list'>(() => (localStorage.getItem('admin_services_view') as any) || 'grid');
    const [showSettingsModal, setShowSettingsModal] = useState(false);
    const [sortBy, setSortBy] = useState<'priority' | 'name' | 'priceAsc' | 'priceDesc'>('priority');
    const [filterCategory, setFilterCategory] = useState<string>('all');
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);
    const [modalExpanded, setModalExpanded] = useState(false);
    const [showTypeAdder, setShowTypeAdder] = useState(false);
    const [showDriveInput, setShowDriveInput] = useState(false);
    const [cardHoverEffect, setCardHoverEffect] = useState<string>('lift-glow');
    const [savingHoverEffect, setSavingHoverEffect] = useState(false);
    const [hoverSavedMsg, setHoverSavedMsg] = useState(false);

    // Dynamic Document Builder State
    const [documentConfigs, setDocumentConfigs] = useState<ServiceDocumentConfig[]>([
        { subTypeKey: 'default', subTypeLabel: 'Default / All Applications', documents: [] }
    ]);
    const [activeSubTypeKey, setActiveSubTypeKey] = useState<string>('default');
    const [customSubTypeLabel, setCustomSubTypeLabel] = useState<string>('');
    const [customDocName, setCustomDocName] = useState<string>('');

    const API_BASE = 'http://localhost:5000';

    const fetchServices = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await api.get('/services/all');
            setServices(res.data.data || []);
        }
        catch (e: any) {
            console.error(e);
            setError('Failed to fetch services. Access denied or server error.');
        }
        finally { setLoading(false); }
    }, []);

    useEffect(() => {
        fetchServices();
        api.get('/settings')
            .then(res => {
                if (res.data?.data?.serviceCardHoverEffect) {
                    setCardHoverEffect(res.data.data.serviceCardHoverEffect);
                }
            })
            .catch(() => {});
    }, [fetchServices]);

    const handleHoverEffectChange = async (effect: string) => {
        setCardHoverEffect(effect);
        setSavingHoverEffect(true);
        setHoverSavedMsg(false);
        try {
            await api.put('/settings', { serviceCardHoverEffect: effect });
            setHoverSavedMsg(true);
            setTimeout(() => setHoverSavedMsg(false), 1800);
        } catch {
            alert('Failed to save hover animation setting');
        } finally {
            setSavingHoverEffect(false);
        }
    };

    useEffect(() => {
        localStorage.setItem('admin_services_view', viewMode);
    }, [viewMode]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setSelectedFile(file);
            const reader = new FileReader();
            reader.onloadend = () => setImagePreview(reader.result as string);
            reader.readAsDataURL(file);
        }
    };

    const seedLegacyConfigs = (svc: any): ServiceDocumentConfig[] => {
        const docsMap = new Map<string, boolean>();
        const addDocs = (arr: string[] | undefined, req: boolean) => {
            if (!Array.isArray(arr)) return;
            arr.forEach(item => {
                const name = String(item || '').trim();
                if (name && !docsMap.has(name)) docsMap.set(name, req);
            });
        };
        addDocs(svc.mandatoryDocs, true);
        addDocs(svc.idProofs, true);
        addDocs(svc.addressProofs, true);
        addDocs(svc.otherDocs, false);
        if (docsMap.size === 0) addDocs(svc.requiredDocs, true);
        return [{
            subTypeKey: 'default',
            subTypeLabel: 'Default / All Applications',
            documents: Array.from(docsMap.entries()).map(([name, required]) => ({ name, required }))
        }];
    };

    const openAdd = () => {
        setEditing(null); setForm({ ...EMPTY, priority: services.length + 1 }); setImagePreview(null); setSelectedFile(null); setShowModal(true);
        setDocumentConfigs([{ subTypeKey: 'default', subTypeLabel: 'Default / All Applications', documents: [] }]);
        setActiveSubTypeKey('default');
        setCustomSubTypeLabel('');
        setCustomDocName('');
        setError(null); setSuccess(null);
    };

    const openEdit = (svc: any) => {
        setEditing(svc);
        const hasCategories = (svc.mandatoryDocs && svc.mandatoryDocs.length > 0) ||
            (svc.idProofs && svc.idProofs.length > 0) ||
            (svc.addressProofs && svc.addressProofs.length > 0) ||
            (svc.otherDocs && svc.otherDocs.length > 0);

        setForm({
            title: svc.title,
            description: svc.description,
            image: svc.image,
            fee: svc.fee,
            category: svc.category,
            color: svc.color,
            priority: svc.priority > 0 ? svc.priority : (services.findIndex(s => s._id === svc._id) + 1 || 1),
            estimatedDays: svc.estimatedDays || '7-10 working days',
            requiredDocs: Array.isArray(svc.requiredDocs) ? svc.requiredDocs.join(', ') : (svc.requiredDocs || ''),
            mandatoryDocs: Array.isArray(svc.mandatoryDocs)
                ? svc.mandatoryDocs.join(', ')
                : (svc.mandatoryDocs || (!hasCategories && Array.isArray(svc.requiredDocs) ? svc.requiredDocs.join(', ') : '')),
            idProofs: Array.isArray(svc.idProofs) ? svc.idProofs.join(', ') : (svc.idProofs || ''),
            addressProofs: Array.isArray(svc.addressProofs) ? svc.addressProofs.join(', ') : (svc.addressProofs || ''),
            otherDocs: Array.isArray(svc.otherDocs) ? svc.otherDocs.join(', ') : (svc.otherDocs || ''),
            externalLink: svc.externalLink || '',
            visitType: svc.visitType || 'online',
            visitNote: svc.visitNote || '',
            isDraft: Boolean(svc.isDraft)
        });

        const initialConfigs = Array.isArray(svc.documentConfigs) && svc.documentConfigs.length > 0
            ? svc.documentConfigs.map((c: any) => ({
                subTypeKey: c.subTypeKey,
                subTypeLabel: c.subTypeLabel,
                documents: Array.isArray(c.documents) ? c.documents.map((d: any) => ({ name: d.name, required: d.required !== false })) : []
            }))
            : seedLegacyConfigs(svc);

        setDocumentConfigs(initialConfigs);
        setActiveSubTypeKey(initialConfigs[0]?.subTypeKey || 'default');
        setCustomSubTypeLabel('');
        setCustomDocName('');

        const imgUrl = getMediaUrl(svc.image);
        setImagePreview(imgUrl);
        setSelectedFile(null);
        setShowModal(true);
        setError(null); setSuccess(null);
    };

    // Dynamic Builder Helpers
    const activeConfig = documentConfigs.find(c => c.subTypeKey === activeSubTypeKey) || documentConfigs[0];

    const addSubTypeConfig = (key: string, label: string) => {
        const cleanKey = key.trim();
        const cleanLabel = label.trim();
        if (!cleanKey || !cleanLabel) return;
        const exists = documentConfigs.find(c => c.subTypeKey === cleanKey);
        if (exists) {
            setActiveSubTypeKey(cleanKey);
            return;
        }
        setDocumentConfigs(prev => [...prev, { subTypeKey: cleanKey, subTypeLabel: cleanLabel, documents: [] }]);
        setActiveSubTypeKey(cleanKey);
    };

    const removeSubTypeConfig = (keyToRemove: string) => {
        if (documentConfigs.length <= 1) return;
        const remaining = documentConfigs.filter(c => c.subTypeKey !== keyToRemove);
        setDocumentConfigs(remaining);
        if (activeSubTypeKey === keyToRemove) {
            setActiveSubTypeKey(remaining[0]?.subTypeKey || 'default');
        }
    };

    const handleAutoAddDocument = (docName: string) => {
        const cleanName = docName.trim();
        if (!cleanName || !activeConfig) return;
        setDocumentConfigs(prev => prev.map(cfg => {
            if (cfg.subTypeKey !== activeConfig.subTypeKey) return cfg;
            if (cfg.documents.some(d => d.name.toLowerCase() === cleanName.toLowerCase())) return cfg;
            return {
                ...cfg,
                documents: [...cfg.documents, { name: cleanName, required: true }]
            };
        }));
    };

    const handleToggleDocRequirement = (docName: string, required: boolean) => {
        if (!activeConfig) return;
        setDocumentConfigs(prev => prev.map(cfg => {
            if (cfg.subTypeKey !== activeConfig.subTypeKey) return cfg;
            return {
                ...cfg,
                documents: cfg.documents.map(d => d.name === docName ? { ...d, required } : d)
            };
        }));
    };

    const handleRemoveDocFromConfig = (docName: string) => {
        if (!activeConfig) return;
        setDocumentConfigs(prev => prev.map(cfg => {
            if (cfg.subTypeKey !== activeConfig.subTypeKey) return cfg;
            return {
                ...cfg,
                documents: cfg.documents.filter(d => d.name !== docName)
            };
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setError(null);
        setSuccess(null);

        try {
            const formData = new FormData();
            Object.keys(form).forEach(key => {
                if (key !== 'image') {
                    formData.append(key, (form as any)[key]);
                }
            });

            // Save flexible JSON documentConfigs tied to Service & Sub-Types
            formData.append('documentConfigs', JSON.stringify(documentConfigs));

            // Combine categories + configured docs into requiredDocs for 100% backward compatibility
            const configDocsFlat = Array.from(
                new Set(documentConfigs.flatMap(c => c.documents.map(d => d.name)))
            );
            const combinedList = Array.from(new Set([
                ...form.mandatoryDocs.split(',').map(s => s.trim()).filter(Boolean),
                ...form.idProofs.split(',').map(s => s.trim()).filter(Boolean),
                ...form.addressProofs.split(',').map(s => s.trim()).filter(Boolean),
                ...form.otherDocs.split(',').map(s => s.trim()).filter(Boolean),
                ...configDocsFlat
            ]));
            if (combinedList.length > 0) {
                formData.set('requiredDocs', combinedList.join(', '));
            }

            if (selectedFile) {
                formData.append('image', selectedFile);
            } else {
                formData.append('image', form.image);
            }

            const targetOrder = Math.max(1, Number(form.priority) || 1);
            formData.set('priority', String(targetOrder));

            let res;
            if (editing) {
                const oldOrder = editing.priority > 0 ? editing.priority : (services.findIndex(s => s._id === editing._id) + 1 || 1);
                const occupant = services.find(s => s._id !== editing._id && s.priority === targetOrder);
                if (occupant) {
                    await api.put(`/services/${occupant._id}`, { priority: oldOrder });
                }
                res = await api.put(`/services/${editing._id}`, formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
            } else {
                const toShift = services.filter(s => (s.priority || 0) >= targetOrder);
                for (const s of toShift) {
                    await api.put(`/services/${s._id}`, { priority: (s.priority || 0) + 1 });
                }
                res = await api.post('/services', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
            }

            if (res.data.success) {
                setSuccess(editing ? 'Service updated successfully!' : 'Service created successfully!');
                setTimeout(() => {
                    setShowModal(false);
                    fetchServices();
                }, 1500);
            }
        } catch (err: any) {
            console.error(err);
            setError(err.response?.data?.message || 'Failed to save service');
        }
        finally { setSaving(false); }
    };

    const handleToggle = async (svc: any) => {
        try { await api.put(`/services/${svc._id}`, { ...svc, requiredDocs: svc.requiredDocs, active: !svc.active }); fetchServices(); }
        catch { alert('Toggle failed'); }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Delete this service?')) return;
        try { await api.delete(`/services/${id}`); fetchServices(); }
        catch { alert('Delete failed'); }
    };

    const exportServicesToCSV = () => {
        if (services.length === 0) {
            alert('No services to export.');
            return;
        }
        const headers = ['Service Title', 'Category', 'Base Fee', 'Priority', 'Estimated Days', 'Status', 'Required Documents'];
        const rows = services.map(s => [
            `"${s.title || ''}"`,
            `"${s.category || ''}"`,
            `"${s.fee || 0}"`,
            `"${s.priority || 0}"`,
            `"${s.estimatedDays || ''}"`,
            `"${s.active ? 'Active' : 'Disabled'}"`,
            `"${(s.requiredDocs || '').replace(/"/g, '""')}"`
        ]);
        const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', `services_catalog_${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const categoriesList = Array.from(new Set(services.map(s => s.category).filter(Boolean)));

    const filtered = services.filter(s => {
        const matchesSearch = s.title?.toLowerCase().includes(search.toLowerCase()) || s.category?.toLowerCase().includes(search.toLowerCase());
        if (!matchesSearch) return false;
        if (filterCategory !== 'all' && s.category !== filterCategory) return false;
        return true;
    }).sort((a, b) => {
        if (sortBy === 'name') return (a.title || '').localeCompare(b.title || '');
        if (sortBy === 'priceAsc') return (a.fee || 0) - (b.fee || 0);
        if (sortBy === 'priceDesc') return (b.fee || 0) - (a.fee || 0);
        const pa = a.priority > 0 ? a.priority : Number.MAX_SAFE_INTEGER;
        const pb = b.priority > 0 ? b.priority : Number.MAX_SAFE_INTEGER;
        return pa - pb;
    });

    return (
        <div className="space-y-4 animate-in fade-in duration-300">
            {/* ── Services List Title + Sub-Tab Switcher ── */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/25">
                        <Layers size={19} />
                    </div>
                    <h1 className="text-xl font-black text-slate-800 tracking-tight">Services List</h1>
                    <span className="text-xs font-bold px-3 py-1 rounded-full bg-blue-100/80 text-blue-700 border border-blue-200/70">
                        Total: {filtered.length} Services
                    </span>
                </div>

                {/* Compact Sub-Tab Switcher: Main Services vs Other Services (Design & Print) */}
                <div className="inline-flex items-center gap-1.5 bg-white/90 p-1 rounded-2xl border border-slate-200/80 shadow-xs">
                    <button
                        type="button"
                        onClick={() => setActiveSectionTab('main')}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                            activeSectionTab === 'main'
                                ? 'bg-blue-600 text-white shadow-sm'
                                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                        }`}
                    >
                        Main Services
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveSectionTab('other')}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
                            activeSectionTab === 'other'
                                ? 'bg-gradient-to-r from-blue-600 to-pink-500 text-white shadow-sm'
                                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                        }`}
                    >
                        <Layers size={13} />
                        <span>Other Services</span>
                    </button>
                </div>
            </div>

            {activeSectionTab === 'other' ? (
                <OtherServicesAdminTab />
            ) : (
                <>
            {/* ── Header bar (Matching screenshot toolbar) ── */}
            <div className="admin-glass-card flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-white/90 p-3.5 rounded-2xl border border-white/80 shadow-sm transition-all duration-300">
                {/* Left: Search input */}
                <div className="flex flex-1 items-center gap-3">
                    <div className="relative flex-1 max-w-sm flex items-center bg-slate-50/90 border border-slate-200/80 rounded-full px-3.5 py-2 focus-within:bg-white focus-within:border-blue-400 transition-colors">
                        <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
                        <input
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder="Search services..."
                            className="w-full bg-transparent text-slate-700 placeholder:text-slate-400 text-xs sm:text-sm font-semibold outline-none"
                        />
                        <kbd className="hidden sm:inline-block text-[10px] font-bold px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-500 ml-2 shrink-0">
                            Ctrl + K
                        </kbd>
                    </div>
                </div>

                {/* Right controls: [ Grid | List ] toggle -> [ ⚙ Settings ] -> [ + New Service ] */}
                <div className="flex items-center gap-2.5 flex-wrap">
                    {/* 1. View Toggle */}
                    <div className="flex items-center bg-slate-100/90 p-1 rounded-xl border border-slate-200/70">
                        <button
                            type="button"
                            onClick={() => setViewMode('grid')}
                            className={`p-2 rounded-lg transition-all ${viewMode === 'grid' ? 'bg-blue-600 shadow-sm text-white' : 'text-slate-500 hover:text-slate-800'}`}
                            title="Grid View"
                        >
                            <LayoutGrid size={16} />
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode('list')}
                            className={`p-2 rounded-lg transition-all ${viewMode === 'list' ? 'bg-blue-600 shadow-sm text-white' : 'text-slate-500 hover:text-slate-800'}`}
                            title="List View"
                        >
                            <List size={16} />
                        </button>
                    </div>

                    {/* 2. Settings Button */}
                    <button
                        type="button"
                        onClick={() => setShowSettingsModal(true)}
                        className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 rounded-xl font-bold text-xs transition-all border border-slate-200/90 shadow-2xs active:scale-95"
                        title="Service Settings"
                    >
                        <Settings size={15} className="text-slate-600" />
                        <span>Settings</span>
                    </button>

                    {/* 3. New Service Button */}
                    <button
                        type="button"
                        onClick={openAdd}
                        className="flex items-center justify-center gap-1.5 px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 text-white rounded-xl font-bold text-xs transition-all shadow-md shadow-blue-500/25 active:scale-95"
                    >
                        <Plus size={15} strokeWidth={2.8} />
                        <span>New Service</span>
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="flex items-center justify-center h-48">
                    <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
                </div>
            ) : viewMode === 'grid' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4">
                    {filtered.map(svc => (
                        <div
                            key={svc._id}
                            className={`admin-glass-card bg-white/95 border rounded-2xl p-3 flex flex-col justify-between shadow-sm transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 group ${svc.active ? 'border-slate-100' : 'border-rose-200 opacity-75'}`}
                        >
                            <div>
                                {/* Compact Rounded Image */}
                                <div className="relative h-28 w-full rounded-xl overflow-hidden bg-slate-50 border border-slate-100 mb-2.5">
                                    <img
                                        src={getMediaUrl(svc.image)}
                                        alt={svc.title}
                                        referrerPolicy="no-referrer"
                                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                        onError={(e) => handleMediaImageError(e, svc.image, svc.title?.slice(0, 12) || 'Service')}
                                    />
                                    {!svc.active && (
                                        <div className="absolute inset-0 flex items-center justify-center bg-black/45 backdrop-blur-[1px]">
                                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-rose-500 text-white shadow-sm">Disabled</span>
                                        </div>
                                    )}
                                </div>

                                {/* Title & 2-line Description */}
                                <h3 className="font-extrabold text-slate-800 text-[13px] mb-1 truncate group-hover:text-blue-600 transition-colors">
                                    {svc.title}
                                </h3>
                                <p className="text-slate-500 text-[11px] font-medium leading-snug line-clamp-2 mb-3 min-h-[30px]">
                                    {svc.description}
                                </p>
                            </div>

                            {/* Bottom Bar: Fee pill + Priority pill + Edit & Delete Icon Buttons */}
                            <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-slate-100/80">
                                <div className="flex items-center gap-1.5 min-w-0">
                                    <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[11px] font-black tabular-nums">
                                        ₹{svc.fee}
                                    </span>
                                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-bold tabular-nums">
                                        P: {svc.priority || 0}
                                    </span>
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => openEdit(svc)}
                                        className="w-7 h-7 rounded-lg bg-blue-50 hover:bg-blue-600 text-blue-600 hover:text-white flex items-center justify-center transition-colors"
                                        title="Edit Service"
                                    >
                                        <Pencil size={13} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleDelete(svc._id)}
                                        className="w-7 h-7 rounded-lg bg-rose-50 hover:bg-rose-500 text-rose-500 hover:text-white flex items-center justify-center transition-colors"
                                        title="Delete Service"
                                    >
                                        <Trash2 size={13} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                /* List View (Matching Screenshot 2) */
                <div className="admin-glass-card bg-white/95 rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-slate-50/70 border-b border-slate-100">
                                    <th className="px-5 py-3.5 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">Service</th>
                                    <th
                                        onClick={() => setSortBy('name')}
                                        className="px-5 py-3.5 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider cursor-pointer hover:text-blue-600"
                                    >
                                        <span className="inline-flex items-center gap-1">Category <ChevronsUpDown size={12} /></span>
                                    </th>
                                    <th
                                        onClick={() => setSortBy(sortBy === 'priceAsc' ? 'priceDesc' : 'priceAsc')}
                                        className="px-5 py-3.5 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider cursor-pointer hover:text-blue-600"
                                    >
                                        <span className="inline-flex items-center gap-1">Fee (₹) <ChevronsUpDown size={12} /></span>
                                    </th>
                                    <th
                                        onClick={() => setSortBy('priority')}
                                        className="px-5 py-3.5 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider cursor-pointer hover:text-blue-600"
                                    >
                                        <span className="inline-flex items-center gap-1">Priority <ChevronsUpDown size={12} /></span>
                                    </th>
                                    <th className="px-5 py-3.5 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                                        <span className="inline-flex items-center gap-1">Status <ChevronsUpDown size={12} /></span>
                                    </th>
                                    <th className="px-5 py-3.5 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100/80">
                                {filtered.map(svc => (
                                    <tr key={svc._id} className="hover:bg-blue-50/30 transition-colors group">
                                        <td className="px-5 py-3.5">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-100 border border-slate-200/70 flex items-center justify-center shrink-0">
                                                    {svc.image ? (
                                                        <img
                                                            src={getMediaUrl(svc.image)}
                                                            alt={svc.title}
                                                            referrerPolicy="no-referrer"
                                                            className="w-full h-full object-cover"
                                                            onError={(e) => handleMediaImageError(e, svc.image, svc.title?.slice(0, 2)?.toUpperCase() || 'SV')}
                                                        />
                                                    ) : (
                                                        <span className="text-xs font-black text-slate-500">
                                                            {(svc.title || 'SV').slice(0, 2).toUpperCase()}
                                                        </span>
                                                    )}
                                                </div>
                                                <span className="text-sm font-extrabold text-slate-800">{svc.title}</span>
                                            </div>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-100">
                                                <Landmark size={12} />
                                                {svc.category}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <span className="inline-block px-3 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-black tabular-nums">
                                                ₹{svc.fee}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <span className="inline-block px-3 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-black tabular-nums">
                                                {svc.priority || 0}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <button
                                                type="button"
                                                onClick={() => handleToggle(svc)}
                                                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all ${svc.active ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70' : 'bg-rose-50 text-rose-600 border border-rose-200/70'}`}
                                            >
                                                <span className={`w-1.5 h-1.5 rounded-full ${svc.active ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                                                {svc.active ? 'Live' : 'Off'}
                                            </button>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => openEdit(svc)}
                                                    className="w-8 h-8 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-600 hover:text-white flex items-center justify-center transition-all"
                                                    title="Edit Service"
                                                >
                                                    <Pencil size={14} />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(svc._id)}
                                                    className="w-8 h-8 bg-rose-50 text-rose-500 rounded-lg hover:bg-rose-500 hover:text-white flex items-center justify-center transition-all"
                                                    title="Delete Service"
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
            {filtered.length === 0 && !loading && (
                <div className="text-center py-20 text-slate-300 font-black uppercase tracking-[0.2em] italic">Void: No Services Found</div>
            )}

            {/* ── Modal ── */}
            {showModal && (
                <div className="fixed inset-0 z-[200] bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
                    onClick={e => { if (e.target === e.currentTarget) setShowModal(false); }}>
                    <div className={`bg-gradient-to-b from-[#f4f7ff] to-[#eef3ff] border border-white/90 shadow-[0_24px_60px_-12px_rgba(15,23,42,0.25)] rounded-3xl w-full ${modalExpanded ? 'max-w-5xl' : 'max-w-3xl'} max-h-[92vh] overflow-y-auto p-5 transition-all duration-300`}>
                        {/* ── Modal Header ── */}
                        <div className="flex justify-between items-center mb-4">
                            <div className="flex items-center gap-2.5 flex-wrap">
                                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/25">
                                    <Pencil className="w-4 h-4" />
                                </div>
                                <h2 className="text-base sm:text-lg font-black text-slate-800">
                                    {editing ? 'Edit Service' : 'Add New Service'}
                                </h2>
                                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-100/80 text-blue-700 border border-blue-200/70">
                                    {editing ? 'Update Service Details' : 'Create Service Details'}
                                </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => setModalExpanded(!modalExpanded)}
                                    className="w-8 h-8 rounded-xl bg-white/80 hover:bg-white border border-slate-200/80 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors shadow-2xs"
                                    title={modalExpanded ? 'Compact Width' : 'Expand Width'}
                                >
                                    {modalExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="w-8 h-8 rounded-xl bg-white/80 hover:bg-white border border-slate-200/80 text-slate-500 hover:text-rose-600 flex items-center justify-center transition-colors shadow-2xs"
                                    title="Close"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        {error && (
                            <div className="mb-4 p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2.5 text-red-600 font-bold text-xs">
                                <span>⚠️ {error}</span>
                            </div>
                        )}
                        {success && (
                            <div className="mb-4 p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2.5 text-emerald-600 font-bold text-xs">
                                <span>✅ {success}</span>
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-3.5">
                            {/* ── Row 1: Service Image (Left) + Title, Category, Color, Description (Right) ── */}
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
                                {/* Left: Service Image Card (Single compact box + Drive Link support) */}
                                <div className="md:col-span-4 bg-white/95 rounded-2xl border border-slate-200/80 p-3 flex flex-col justify-between gap-2 shadow-2xs">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5">
                                            <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
                                            Service Image
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => setShowDriveInput(!showDriveInput)}
                                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md border transition-colors flex items-center gap-1 ${showDriveInput ? 'bg-blue-600 text-white border-blue-600' : 'bg-blue-50 text-blue-600 border-blue-200 hover:bg-blue-100'}`}
                                            title="Paste Google Drive or Image URL"
                                        >
                                            <Link2 className="w-3 h-3" />
                                            Drive Link
                                        </button>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <div
                                            onClick={() => (document.getElementById('file-up') as HTMLInputElement | null)?.click()}
                                            className="flex-1 h-24 rounded-xl bg-slate-50 border border-slate-200 overflow-hidden flex items-center justify-center cursor-pointer hover:border-blue-400 transition-all group relative"
                                            title="Click to upload image"
                                        >
                                            {imagePreview ? (
                                                <img
                                                    key={imagePreview}
                                                    src={getMediaUrl(imagePreview)}
                                                    alt="Service preview"
                                                    referrerPolicy="no-referrer"
                                                    className="w-full h-full object-cover"
                                                    onError={(e) => handleMediaImageError(e, form.image || imagePreview || undefined, 'Drive / Image')}
                                                />
                                            ) : (
                                                <div className="text-center px-2">
                                                    <Upload className="w-5 h-5 text-slate-400 mx-auto mb-1" />
                                                    <p className="text-[10px] font-bold text-slate-400">Upload / Drive</p>
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex flex-col gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() => (document.getElementById('file-up') as HTMLInputElement | null)?.click()}
                                                className="w-8 h-8 rounded-lg bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-300 text-slate-600 hover:text-blue-600 flex items-center justify-center transition-colors"
                                                title="Upload Image File"
                                            >
                                                <Upload className="w-3.5 h-3.5" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setSelectedFile(null);
                                                    setImagePreview(null);
                                                    setForm(f => ({ ...f, image: '' }));
                                                }}
                                                className="w-8 h-8 rounded-lg bg-slate-50 hover:bg-rose-50 border border-slate-200 hover:border-rose-300 text-slate-500 hover:text-rose-600 flex items-center justify-center transition-colors"
                                                title="Remove Image"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                        <input id="file-up" type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                                    </div>

                                    {(showDriveInput || (form.image && !form.image.startsWith('/'))) && (
                                        <input
                                            type="text"
                                            value={form.image.startsWith('/') ? '' : form.image}
                                            onChange={e => {
                                                const val = e.target.value;
                                                setForm(f => ({ ...f, image: val }));
                                                setSelectedFile(null);
                                                setImagePreview(val ? getMediaUrl(val) : null);
                                            }}
                                            placeholder="Paste Google Drive or Image URL..."
                                            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-semibold text-slate-700 outline-none focus:border-blue-400"
                                        />
                                    )}
                                </div>

                                {/* Right: Title, Category, Color, Description */}
                                <div className="md:col-span-8 bg-white/95 rounded-2xl border border-slate-200/80 p-3.5 space-y-2.5 shadow-2xs">
                                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                                        <div className="sm:col-span-6">
                                            <label className="text-[11px] font-extrabold text-slate-700 flex items-center gap-1 mb-1">
                                                Title <span className="text-rose-500">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                value={form.title}
                                                onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                                                placeholder="e.g. Aadhar Card Service"
                                                className="w-full px-3 py-2 rounded-xl bg-slate-50/80 border border-slate-200 text-slate-800 text-xs font-bold outline-none focus:border-blue-400 focus:bg-white transition-colors"
                                            />
                                        </div>
                                        <div className="sm:col-span-3">
                                            <label className="text-[11px] font-extrabold text-slate-700 block mb-1">Category</label>
                                            <select
                                                value={form.category}
                                                onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                                                className="w-full px-2.5 py-2 rounded-xl bg-slate-50/80 border border-slate-200 text-slate-700 text-xs font-bold outline-none focus:border-blue-400 cursor-pointer"
                                            >
                                                {['Government', 'Digital', 'Academic'].map(c => <option key={c} value={c}>{c}</option>)}
                                            </select>
                                        </div>
                                        <div className="sm:col-span-3">
                                            <label className="text-[11px] font-extrabold text-slate-700 block mb-1">Color</label>
                                            <select
                                                value={form.color}
                                                onChange={e => setForm(f => ({ ...f, color: e.target.value }))}
                                                className="w-full px-2.5 py-2 rounded-xl bg-slate-50/80 border border-slate-200 text-slate-700 text-xs font-bold outline-none focus:border-blue-400 cursor-pointer capitalize"
                                            >
                                                {['blue', 'green', 'orange', 'red'].map(c => (
                                                    <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="text-[11px] font-extrabold text-slate-700 block mb-1">Description</label>
                                        <textarea
                                            required
                                            value={form.description}
                                            onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                                            placeholder="Brief summary of the service..."
                                            className="w-full px-3 py-2 rounded-xl bg-slate-50/80 border border-slate-200 text-slate-800 text-xs font-semibold outline-none focus:border-blue-400 focus:bg-white transition-colors h-[64px] resize-none"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* ── Row 2: Service Link (Optional) ── */}
                            <div className="bg-white/95 rounded-2xl border border-slate-200/80 px-3.5 py-2.5 flex flex-wrap sm:flex-nowrap items-center gap-2.5 shadow-2xs">
                                <span className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5 whitespace-nowrap">
                                    <Link2 className="w-3.5 h-3.5 text-blue-600" />
                                    Service Link <span className="text-slate-400 font-semibold">(Optional)</span>
                                </span>
                                <input
                                    type="text"
                                    value={form.externalLink}
                                    onChange={e => setForm(f => ({ ...f, externalLink: e.target.value }))}
                                    placeholder="Paste service/application link here (e.g. https://example.com/apply)"
                                    className="flex-1 min-w-[180px] px-3 py-1.5 rounded-xl bg-slate-50/80 border border-slate-200 text-xs font-semibold text-slate-700 outline-none focus:border-blue-400 focus:bg-white"
                                />
                                <div className="flex items-center gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => { if (form.externalLink) window.open(form.externalLink, '_blank'); }}
                                        disabled={!form.externalLink}
                                        className="w-8 h-8 rounded-lg bg-slate-50 hover:bg-blue-50 border border-slate-200 text-slate-500 hover:text-blue-600 flex items-center justify-center transition-colors disabled:opacity-40"
                                        title="Open Link"
                                    >
                                        <ExternalLink className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => { if (form.externalLink) navigator.clipboard.writeText(form.externalLink); }}
                                        disabled={!form.externalLink}
                                        className="w-8 h-8 rounded-lg bg-slate-50 hover:bg-blue-50 border border-slate-200 text-slate-500 hover:text-blue-600 flex items-center justify-center transition-colors disabled:opacity-40"
                                        title="Copy Link"
                                    >
                                        <Copy className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </div>

                            {/* ── Row 3: Fee, Priority, Processing Time & Show on Homepage ── */}
                            <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5">
                                <div className="sm:col-span-2 bg-white/95 rounded-2xl border border-slate-200/80 p-2.5 shadow-2xs">
                                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider block mb-1">Fee (₹)</label>
                                    <input
                                        type="number"
                                        value={form.fee}
                                        onChange={e => setForm(f => ({ ...f, fee: Number(e.target.value) }))}
                                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 text-xs font-black outline-none focus:border-blue-400"
                                    />
                                </div>
                                <div className="sm:col-span-3 bg-white/95 rounded-2xl border border-slate-200/80 p-2.5 shadow-2xs">
                                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider block mb-1">
                                        Order (#1 = Top-Left)
                                    </label>
                                    <select
                                        value={form.priority || 1}
                                        onChange={e => setForm(f => ({ ...f, priority: Number(e.target.value) }))}
                                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 text-xs font-black outline-none focus:border-blue-400 cursor-pointer"
                                    >
                                        {Array.from({ length: editing ? Math.max(services.length, 1) : services.length + 1 }, (_, i) => i + 1).map(pos => {
                                            const occupant = services.find(s => s._id !== editing?._id && s.priority === pos);
                                            return (
                                                <option key={pos} value={pos}>
                                                    {occupant ? `#${pos} (${occupant.title} — Swap)` : `#${pos} (Available)`}
                                                </option>
                                            );
                                        })}
                                    </select>
                                </div>
                                <div className="col-span-2 sm:col-span-3 bg-white/95 rounded-2xl border border-slate-200/80 p-2.5 shadow-2xs">
                                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider flex items-center gap-1 mb-1">
                                        <Clock className="w-3 h-3 text-blue-600" />
                                        Processing Time
                                    </label>
                                    <input
                                        type="text"
                                        value={form.estimatedDays}
                                        onChange={e => setForm(f => ({ ...f, estimatedDays: e.target.value }))}
                                        placeholder="e.g. 3-5 working days"
                                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold outline-none focus:border-blue-400"
                                    />
                                </div>
                                <div className="col-span-2 sm:col-span-4 bg-white/95 rounded-2xl border border-slate-200/80 px-3 py-2.5 flex items-center justify-between gap-2 shadow-2xs">
                                    <div className="flex items-center gap-1.5 min-w-0">
                                        <Eye className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                                        <div className="min-w-0">
                                            <span className="text-[11px] font-extrabold text-slate-700 block truncate">Show on Homepage</span>
                                            <span className="text-[9px] font-semibold text-slate-400 block">{form.isDraft ? 'Draft (Hidden)' : 'Published'}</span>
                                        </div>
                                    </div>
                                    <label className="relative inline-flex items-center cursor-pointer shrink-0">
                                        <input
                                            type="checkbox"
                                            checked={!form.isDraft}
                                            onChange={e => setForm(f => ({ ...f, isDraft: !e.target.checked }))}
                                            className="sr-only peer"
                                        />
                                        <div className="w-10 h-5.5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4.5 after:w-4.5 after:transition-all peer-checked:bg-blue-600"></div>
                                    </label>
                                </div>
                            </div>

                            {/* ── Row 4: Physical Visit Classification & Note (Compact) ── */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <div className="bg-white/95 rounded-2xl border border-slate-200/80 px-3 py-2.5 shadow-2xs">
                                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider block mb-1">Physical Visit Classification</label>
                                    <select
                                        value={form.visitType}
                                        onChange={e => setForm(f => ({ ...f, visitType: e.target.value as any }))}
                                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold outline-none focus:border-blue-400 cursor-pointer"
                                    >
                                        <option value="online">ONLINE / REMOTE (No visit needed)</option>
                                        <option value="physical_visit">PHYSICAL VISIT REQUIRED (At Cafe)</option>
                                        <option value="conditional_visit">CONDITIONAL VISIT (Case dependent)</option>
                                        <option value="official_appointment">OFFICIAL APPOINTMENT (External Govt Office)</option>
                                    </select>
                                </div>
                                <div className="bg-white/95 rounded-2xl border border-slate-200/80 px-3 py-2.5 shadow-2xs">
                                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider block mb-1">Visit Note / Instruction (Optional)</label>
                                    <input
                                        type="text"
                                        value={form.visitNote}
                                        onChange={e => setForm(f => ({ ...f, visitNote: e.target.value }))}
                                        placeholder="e.g. Biometrics requires visiting cafe"
                                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold outline-none focus:border-blue-400"
                                    />
                                </div>
                            </div>

                            {/* ── Row 5: Dynamic Document Builder ── */}
                            <div className="bg-white/95 p-4 rounded-2xl border border-slate-200/80 space-y-3 shadow-2xs">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                                            <Layers className="w-4 h-4" />
                                        </div>
                                        <div>
                                            <span className="text-xs font-black text-slate-800 block">Dynamic Document Builder</span>
                                            <p className="text-[10px] font-medium text-slate-500">
                                                Set required documents for New / Correction / Update.
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setShowTypeAdder(!showTypeAdder)}
                                        className="px-3.5 py-1.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1 shadow-sm shadow-blue-500/25 transition-colors"
                                    >
                                        <Plus className="w-3.5 h-3.5" /> Add Type
                                    </button>
                                </div>

                                {/* Collapsible Preset + Custom Sub-Type Adder */}
                                {showTypeAdder && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                                        {(() => {
                                            const isVoterService = /voter/i.test(form.title || '');
                                            const activePresets = isVoterService ? VOTER_SUBTYPE_PRESETS : GENERAL_SUBTYPE_PRESETS;
                                            return (
                                                <select
                                                    value=""
                                                    onChange={e => {
                                                        const val = e.target.value;
                                                        if (!val) return;
                                                        const preset = activePresets.find(p => p.key === val);
                                                        if (preset) addSubTypeConfig(preset.key, preset.label);
                                                        e.target.value = '';
                                                    }}
                                                    className="px-3 py-1.5 rounded-xl bg-white border border-blue-200 text-blue-700 text-xs font-bold outline-none cursor-pointer"
                                                >
                                                    <option value="">
                                                        {isVoterService ? '+ Pick Voter Form / Sub-Type...' : '+ Pick Preset Type (New / Correction)...'}
                                                    </option>
                                                    {activePresets.map(p => (
                                                        <option key={p.key} value={p.key}>{p.label}</option>
                                                    ))}
                                                </select>
                                            );
                                        })()}
                                        <div className="flex gap-1.5">
                                            <input
                                                type="text"
                                                value={customSubTypeLabel}
                                                onChange={e => setCustomSubTypeLabel(e.target.value)}
                                                placeholder="Custom type (e.g. Reprint / Renewal)..."
                                                className="flex-1 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 outline-none focus:border-blue-400"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (!customSubTypeLabel.trim()) return;
                                                    const slug = customSubTypeLabel.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_');
                                                    addSubTypeConfig(slug, customSubTypeLabel.trim());
                                                    setCustomSubTypeLabel('');
                                                }}
                                                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-black text-white text-xs font-bold transition-colors"
                                            >
                                                Add
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {/* Sub-Type Tabs */}
                                <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-slate-100">
                                    {documentConfigs.map(cfg => {
                                        const isActive = cfg.subTypeKey === activeConfig?.subTypeKey;
                                        return (
                                            <div
                                                key={cfg.subTypeKey}
                                                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                                                    isActive
                                                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-500/25'
                                                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-blue-300'
                                                }`}
                                                onClick={() => setActiveSubTypeKey(cfg.subTypeKey)}
                                            >
                                                <span>{cfg.subTypeLabel}</span>
                                                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isActive ? 'bg-white/25 text-white' : 'bg-slate-200/80 text-slate-600'}`}>
                                                    {cfg.documents.length}
                                                </span>
                                                {documentConfigs.length > 1 && (
                                                    <button
                                                        type="button"
                                                        onClick={(e) => { e.stopPropagation(); removeSubTypeConfig(cfg.subTypeKey); }}
                                                        className={`ml-0.5 hover:text-red-400 ${isActive ? 'text-white/80' : 'text-slate-400'}`}
                                                        title="Remove this sub-type"
                                                    >
                                                        ✕
                                                    </button>
                                                )}
                                            </div>
                                        );
                                    })}
                                    <button
                                        type="button"
                                        onClick={() => setShowTypeAdder(true)}
                                        className="w-7 h-7 rounded-full bg-slate-100 hover:bg-blue-50 border border-slate-200 text-slate-500 hover:text-blue-600 flex items-center justify-center text-xs font-black transition-colors"
                                        title="Add another sub-type"
                                    >
                                        +
                                    </button>
                                </div>

                                {/* Add Document Row */}
                                {activeConfig && (
                                    <div className="space-y-2.5">
                                        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                                            <span className="text-[11px] font-extrabold text-slate-600 whitespace-nowrap">Add Document</span>
                                            <select
                                                value=""
                                                onChange={e => {
                                                    if (e.target.value) {
                                                        handleAutoAddDocument(e.target.value);
                                                        e.target.value = '';
                                                    }
                                                }}
                                                className="flex-1 min-w-[170px] px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold outline-none focus:border-blue-500 cursor-pointer"
                                            >
                                                <option value="">-- Select Master Document --</option>
                                                {MASTER_DOCUMENT_LIST.map(doc => (
                                                    <option key={doc} value={doc}>{doc}</option>
                                                ))}
                                            </select>
                                            <span className="text-[11px] font-bold text-slate-400">or</span>
                                            <input
                                                type="text"
                                                value={customDocName}
                                                onChange={e => setCustomDocName(e.target.value)}
                                                placeholder="e.g. Affidavit, Electricity Bill"
                                                className="flex-1 min-w-[160px] px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-blue-400"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (customDocName.trim()) {
                                                        handleAutoAddDocument(customDocName);
                                                        setCustomDocName('');
                                                    }
                                                }}
                                                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs"
                                            >
                                                Add
                                            </button>
                                        </div>

                                        {/* Active Sub-Type Document List */}
                                        {activeConfig.documents.length === 0 ? (
                                            <div className="p-4 text-center rounded-xl border border-dashed border-slate-300 bg-slate-50/50 text-xs font-semibold text-slate-400">
                                                No documents configured for <strong>{activeConfig.subTypeLabel}</strong> yet. Select from Master Dropdown above to auto-add.
                                            </div>
                                        ) : (
                                            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                                                {activeConfig.documents.map((doc) => (
                                                    <div
                                                        key={doc.name}
                                                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50/70 hover:bg-white border border-slate-200/80 transition-colors"
                                                    >
                                                        <div className="flex items-center gap-2 min-w-0">
                                                            <GripVertical className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                                                            <span className={`w-2 h-2 rounded-full shrink-0 ${doc.required ? 'bg-red-500' : 'bg-amber-400'}`} />
                                                            <span className="text-xs font-bold text-slate-800 truncate">
                                                                {doc.name} {doc.required && <span className="text-red-500">*</span>}
                                                            </span>
                                                        </div>
                                                        <div className="flex items-center gap-2 shrink-0">
                                                            <select
                                                                value={doc.required ? 'mandatory' : 'optional'}
                                                                onChange={e => handleToggleDocRequirement(doc.name, e.target.value === 'mandatory')}
                                                                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border outline-none cursor-pointer ${
                                                                    doc.required
                                                                        ? 'bg-red-50 text-red-600 border-red-200'
                                                                        : 'bg-amber-50 text-amber-700 border-amber-200'
                                                                }`}
                                                            >
                                                                <option value="mandatory">Mandatory (*)</option>
                                                                <option value="optional">Optional</option>
                                                            </select>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleRemoveDocFromConfig(doc.name)}
                                                                className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                                                                title="Detach document"
                                                            >
                                                                <Trash2 className="w-3.5 h-3.5" />
                                                            </button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* ── Footer Buttons ── */}
                            <div className="flex gap-3 pt-1">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="flex-1 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-sm transition-colors shadow-2xs"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 text-white font-bold text-sm transition-all disabled:opacity-60 shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2"
                                >
                                    <CheckCircle2 className="w-4 h-4" />
                                    {saving ? 'Saving...' : editing ? 'Update Service' : 'Create Service'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ── Services Settings Modal ── */}
            {showSettingsModal && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200"
                    onClick={() => setShowSettingsModal(false)}
                >
                    <div
                        className="bg-white rounded-3xl w-full max-w-md max-h-[88vh] overflow-y-auto shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-200 p-6 space-y-5"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <div className="flex items-center gap-2.5">
                                <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                                    <Settings size={18} />
                                </div>
                                <div>
                                    <h3 className="text-sm font-black text-slate-900 uppercase">Service Settings</h3>
                                    <p className="text-[10px] text-slate-400 font-bold">Catalog Sorting, Category Filters & Export</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setShowSettingsModal(false)}
                                className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-colors"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Setting 1: Default View Mode */}
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
                                Default View Mode
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => setViewMode('grid')}
                                    className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border transition-all ${
                                        viewMode === 'grid' ? 'bg-blue-50 border-blue-500 text-blue-600' : 'bg-slate-50 border-slate-200 text-slate-600'
                                    }`}
                                >
                                    <LayoutGrid size={15} /> Card Grid
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setViewMode('list')}
                                    className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border transition-all ${
                                        viewMode === 'list' ? 'bg-blue-50 border-blue-500 text-blue-600' : 'bg-slate-50 border-slate-200 text-slate-600'
                                    }`}
                                >
                                    <List size={15} /> Table List
                                </button>
                            </div>
                        </div>

                        {/* Setting 2: Sort By */}
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
                                Sort Catalog Order
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => setSortBy('priority')}
                                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                                        sortBy === 'priority' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 border-slate-200 text-slate-600'
                                    }`}
                                >
                                    High Priority
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setSortBy('name')}
                                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                                        sortBy === 'name' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 border-slate-200 text-slate-600'
                                    }`}
                                >
                                    Name (A - Z)
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setSortBy('priceAsc')}
                                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                                        sortBy === 'priceAsc' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 border-slate-200 text-slate-600'
                                    }`}
                                >
                                    Fee: Low to High
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setSortBy('priceDesc')}
                                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                                        sortBy === 'priceDesc' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 border-slate-200 text-slate-600'
                                    }`}
                                >
                                    Fee: High to Low
                                </button>
                            </div>
                        </div>

                        {/* Setting 3: Category Filter */}
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
                                Filter by Category
                            </label>
                            <select
                                value={filterCategory}
                                onChange={e => setFilterCategory(e.target.value)}
                                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none"
                            >
                                <option value="all">All Categories ({services.length})</option>
                                {categoriesList.map(cat => (
                                    <option key={cat} value={cat}>{cat}</option>
                                ))}
                            </select>
                        </div>

                        {/* Setting 4: Public Website Card Hover Animation */}
                        <div className="space-y-2 pt-2 border-t border-slate-100">
                            <div className="flex items-center justify-between">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
                                    Public Card Hover Animation
                                </label>
                                {savingHoverEffect ? (
                                    <span className="text-[10px] font-bold text-blue-600">Saving...</span>
                                ) : hoverSavedMsg ? (
                                    <span className="text-[10px] font-bold text-emerald-600">✓ Saved Live</span>
                                ) : null}
                            </div>
                            <div className="grid grid-cols-1 gap-1.5">
                                {[
                                    { id: 'lift-glow', label: 'Soft Lift & Aura Glow', desc: 'Smooth float up + colored shadow aura' },
                                    { id: 'rainbow-border', label: 'Rainbow Border Sweep', desc: 'Rotating multi-color border on hover' },
                                    { id: 'glass-shine', label: 'Diagonal Glass Shine', desc: 'Modern glossy light beam sweep' },
                                    { id: 'tilt-3d', label: '3D Perspective Pop', desc: 'Subtle 3D tilt + elevation pop' },
                                    { id: 'border-pulse', label: 'Neon Ring & Image Zoom', desc: 'Glowing border pulse + zoom' }
                                ].map(opt => (
                                    <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() => handleHoverEffectChange(opt.id)}
                                        className={`w-full text-left px-3 py-2 rounded-xl border transition-all flex items-center justify-between ${
                                            cardHoverEffect === opt.id
                                                ? 'bg-blue-50 border-blue-500 text-blue-700 shadow-xs'
                                                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                                        }`}
                                    >
                                        <div>
                                            <p className="text-xs font-black">{opt.label}</p>
                                            <p className="text-[10px] font-medium opacity-75">{opt.desc}</p>
                                        </div>
                                        {cardHoverEffect === opt.id && (
                                            <span className="text-[10px] font-black uppercase bg-blue-600 text-white px-2 py-0.5 rounded-full">
                                                Active
                                            </span>
                                        )}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Setting 5: Data Export */}
                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                            <div>
                                <h4 className="text-xs font-black text-slate-800">Export Catalog</h4>
                                <p className="text-[10px] text-slate-400 font-medium">Download services list as CSV</p>
                            </div>
                            <button
                                type="button"
                                onClick={exportServicesToCSV}
                                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-sm flex items-center gap-1.5"
                            >
                                <Download size={14} /> Export CSV
                            </button>
                        </div>

                        <button
                            type="button"
                            onClick={() => setShowSettingsModal(false)}
                            className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-black uppercase tracking-wider transition-all"
                        >
                            Apply & Close
                        </button>
                    </div>
                </div>
            )}
                </>
            )}
        </div>
    );
};

export default ServicesManager;
