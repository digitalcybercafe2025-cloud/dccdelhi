import React, { useState, useEffect } from 'react';
import { Search, FileText, Download, Eye, Loader2, Calendar, Trash2, AlertTriangle, X, Check, LayoutGrid, List, Settings, Plus, Layers, User, Zap } from 'lucide-react';
import api, { getMediaUrl } from '../../api/axios';

interface Doc {
    docType: string;
    fileName: string;
    filePath: string;
    originalName: string;
}

interface Application {
    _id: string;
    trackingId: string;
    serviceName: string;
    userDetails: {
        fullName: string;
    };
    documents: Doc[];
    createdAt: string;
}

interface Props {
    viewMode?: 'grid' | 'list';
}

const getCleanDocLabel = (doc: Doc, index: number) => {
    if (doc.docType && !doc.docType.toLowerCase().startsWith('document_') && !doc.docType.toLowerCase().startsWith('documents_')) {
        return doc.docType;
    }
    if (doc.originalName) {
        return doc.originalName.replace(/\.[^/.]+$/, '');
    }
    return `Document ${index + 1}`;
};

const DocumentsManager: React.FC<Props> = ({ viewMode = 'list' }) => {
    const [applications, setApplications] = useState<Application[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [currentViewMode, setCurrentViewMode] = useState<'grid' | 'list'>(() => (localStorage.getItem('admin_documents_view') as any) || viewMode || 'list');
    
    // Modals
    const [showSettingsModal, setShowSettingsModal] = useState(false);
    const [showUploadModal, setShowUploadModal] = useState(false);
    const [selectedDocTypeFilter, setSelectedDocTypeFilter] = useState('all');

    // Upload state
    const [uploadAppId, setUploadAppId] = useState('');
    const [uploadDocType, setUploadDocType] = useState('Aadhaar Card');
    const [uploadFile, setUploadFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);

    // Delete Confirmation State
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [confirmText, setConfirmText] = useState('');
    const [deletingTarget, setDeletingTarget] = useState<{ appId: string; docIndex: number; docName: string; applicant: string } | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

    const handleViewModeChange = (mode: 'grid' | 'list') => {
        setCurrentViewMode(mode);
        localStorage.setItem('admin_documents_view', mode);
    };

    const fetchDocuments = async () => {
        setLoading(true);
        try {
            const res = await api.get('/applications?limit=100');
            const data = res.data.data || [];
            setApplications(data);
            if (data.length > 0 && !uploadAppId) {
                setUploadAppId(data[0]._id);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDocuments();
    }, []);

    const filteredApps = applications.filter(app => {
        const matchesSearch =
            app.userDetails?.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            app.trackingId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            app.serviceName?.toLowerCase().includes(searchTerm.toLowerCase());
        
        if (!matchesSearch) return false;

        if (selectedDocTypeFilter !== 'all') {
            return app.documents?.some(d => d.docType?.toLowerCase().includes(selectedDocTypeFilter.toLowerCase()) || d.originalName?.toLowerCase().includes(selectedDocTypeFilter.toLowerCase()));
        }
        return true;
    });

    // Count total documents
    const totalDocsCount = applications.reduce((acc, a) => acc + (a.documents?.length || 0), 0);

    const handleDownload = (path: string, name: string) => {
        const fullUrl = getMediaUrl(path);
        const link = document.createElement('a');
        link.href = fullUrl;
        link.download = name || 'document';
        link.target = '_blank';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleView = (path: string) => {
        const fullUrl = getMediaUrl(path);
        window.open(fullUrl, '_blank');
    };

    const handleUploadDocument = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!uploadAppId) {
            alert('Please select an application.');
            return;
        }
        if (!uploadFile) {
            alert('Please choose a file to upload.');
            return;
        }
        setUploading(true);
        try {
            const fd = new FormData();
            fd.append('certificate', uploadFile);
            fd.append('docType', uploadDocType);
            const res = await api.post(`/applications/${uploadAppId}/certificate`, fd, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            if (res.data?.success) {
                setFeedback({ type: 'success', message: `Document (${uploadDocType}) uploaded successfully!` });
                setShowUploadModal(false);
                setUploadFile(null);
                await fetchDocuments();
                setTimeout(() => setFeedback(null), 3500);
            }
        } catch (err: any) {
            alert(err.response?.data?.message || 'Failed to upload document.');
        } finally {
            setUploading(false);
        }
    };

    const openDeleteConfirm = (appId: string, docIndex: number, docName: string, applicant: string) => {
        setDeletingTarget({ appId, docIndex, docName, applicant });
        setConfirmText('');
        setDeleteModalOpen(true);
    };

    const handleConfirmDelete = async () => {
        if (!deletingTarget || confirmText.trim().toUpperCase() !== 'DELETE') return;
        setDeleting(true);
        try {
            await api.delete(`/applications/${deletingTarget.appId}/documents/${deletingTarget.docIndex}`);
            setFeedback({ type: 'success', message: `Document "${deletingTarget.docName}" deleted permanently.` });
            setDeleteModalOpen(false);
            setDeletingTarget(null);
            setConfirmText('');
            await fetchDocuments();
            setTimeout(() => setFeedback(null), 3000);
        } catch (err: any) {
            setFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to delete document.' });
        } finally {
            setDeleting(false);
        }
    };

    return (
        <div className="space-y-4 animate-in fade-in duration-300">
            {/* ── Header ── */}
            <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/25 shrink-0">
                    <Layers className="w-5 h-5" />
                </div>
                <div>
                    <h2 className="text-xl font-black text-slate-800 tracking-tight leading-tight">Documents Manager</h2>
                    <p className="text-xs font-semibold text-slate-500 mt-0.5">View, download and manage all uploaded documents</p>
                </div>
            </div>

            {/* ── Top Toolbar (Matching screenshot layout) ── */}
            <div className="admin-glass-card flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-white/90 p-3.5 rounded-2xl border border-white/90 shadow-sm transition-all duration-300">
                {/* Left: Search */}
                <div className="flex flex-1 items-center gap-3">
                    <div className="relative flex-1 max-w-md flex items-center bg-slate-50/90 border border-slate-200/80 rounded-full px-3.5 py-2 focus-within:bg-white focus-within:border-blue-400 transition-colors">
                        <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
                        <input
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            placeholder="Search documents..."
                            className="w-full bg-transparent text-slate-700 placeholder:text-slate-400 text-xs sm:text-sm font-semibold outline-none"
                        />
                    </div>
                </div>

                {/* Right controls: [ Grid | List ] toggle -> [ ⚙ Settings ] -> [ + Upload Doc ] */}
                <div className="flex items-center gap-2.5 flex-wrap">
                    {/* 1. View Toggle */}
                    <div className="flex items-center bg-slate-100/90 p-1 rounded-xl border border-slate-200/70">
                        <button
                            type="button"
                            onClick={() => handleViewModeChange('grid')}
                            className={`p-2 rounded-lg transition-all ${currentViewMode === 'grid' ? 'bg-blue-600 shadow-sm text-white' : 'text-slate-500 hover:text-slate-800'}`}
                            title="Grid View"
                        >
                            <LayoutGrid size={16} />
                        </button>
                        <button
                            type="button"
                            onClick={() => handleViewModeChange('list')}
                            className={`p-2 rounded-lg transition-all ${currentViewMode === 'list' ? 'bg-blue-600 shadow-sm text-white' : 'text-slate-500 hover:text-slate-800'}`}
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
                        title="Document Archive Settings"
                    >
                        <Settings size={15} className="text-slate-600" />
                        <span>Settings</span>
                    </button>

                    {/* 3. Upload Doc Button */}
                    <button
                        type="button"
                        onClick={() => setShowUploadModal(true)}
                        className="flex items-center justify-center gap-1.5 px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 text-white rounded-xl font-bold text-xs transition-all shadow-md shadow-blue-500/25 active:scale-95"
                    >
                        <Plus size={15} strokeWidth={2.8} />
                        <span>Upload Doc</span>
                    </button>
                </div>
            </div>

            {/* Notification / Feedback */}
            {feedback && (
                <div className={`p-3 rounded-xl border flex items-center justify-between text-xs font-bold animate-in slide-in-from-top-2 ${
                    feedback.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-red-50 border-red-200 text-red-700'
                }`}>
                    <div className="flex items-center gap-2">
                        {feedback.type === 'success' ? <Check size={16} /> : <AlertTriangle size={16} />}
                        <span>{feedback.message}</span>
                    </div>
                    <button onClick={() => setFeedback(null)} className="p-1 hover:opacity-70"><X size={14} /></button>
                </div>
            )}

            {loading ? (
                <div className="admin-glass-card bg-white/95 rounded-2xl border border-white/90 p-12 flex flex-col items-center justify-center">
                    <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                    <p className="mt-3 text-[10px] font-black text-slate-400 uppercase tracking-widest animate-pulse">Loading Documents Archive...</p>
                </div>
            ) : currentViewMode === 'grid' ? (
                /* ── GRID VIEW (Matching Screenshot 1) ── */
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                    {filteredApps.map((app, appIdx) => (
                        app.documents && app.documents.length > 0 ? (
                            app.documents.map((doc, idx) => {
                                const cleanLabel = getCleanDocLabel(doc, idx);
                                const glowColors = [
                                    'from-blue-100/60 to-transparent',
                                    'from-purple-100/50 to-transparent',
                                    'from-emerald-100/50 to-transparent',
                                    'from-amber-100/50 to-transparent'
                                ];
                                const glow = glowColors[(appIdx + idx) % glowColors.length];
                                return (
                                    <div key={`${app.trackingId}-${idx}`} className="admin-glass-card bg-white/95 rounded-2xl p-4 border border-white/90 shadow-sm transition-all hover:shadow-lg group relative overflow-hidden flex flex-col justify-between">
                                        {/* Subtle corner gradient glow */}
                                        <div className={`pointer-events-none absolute -top-6 -right-6 w-28 h-24 rounded-full bg-gradient-to-bl ${glow} blur-xl opacity-80`} />

                                        <div className="relative z-10">
                                            <div className="flex items-center justify-between mb-3">
                                                <div className="w-9 h-9 bg-blue-50 border border-blue-100/80 rounded-xl flex items-center justify-center text-blue-600">
                                                    <FileText className="w-4 h-4" />
                                                </div>
                                                <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-100 text-[11px] font-black font-mono">
                                                    #{app.trackingId.slice(-6)}
                                                </span>
                                            </div>

                                            <div className="mb-3">
                                                <p className="text-sm font-extrabold text-slate-900 line-clamp-1">{app.userDetails?.fullName}</p>
                                                <p className="text-xs text-slate-500 font-medium line-clamp-1 mt-0.5">{app.serviceName}</p>
                                            </div>

                                            <div className="flex items-center justify-between gap-2 mb-3.5">
                                                <span className="inline-flex items-center gap-1 text-[10px] font-black text-blue-700 uppercase bg-blue-50 border border-blue-100 px-2.5 py-1 rounded-lg truncate max-w-[145px]">
                                                    <FileText className="w-3 h-3 shrink-0" />
                                                    <span className="truncate">{cleanLabel}</span>
                                                </span>
                                                <span className="text-[11px] text-slate-500 font-semibold inline-flex items-center gap-1 shrink-0">
                                                    <Calendar className="w-3 h-3 text-slate-400" />
                                                    {new Date(app.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="relative z-10 pt-2.5 border-t border-slate-100 flex items-center gap-2">
                                            <button
                                                onClick={() => handleView(doc.filePath)}
                                                className="flex-1 py-1.5 bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-200 text-slate-700 hover:text-emerald-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                                                title="View Document"
                                            >
                                                <Eye className="w-3.5 h-3.5" />
                                                <span>View</span>
                                            </button>
                                            <button
                                                onClick={() => handleDownload(doc.filePath, doc.originalName || cleanLabel)}
                                                className="flex-1 py-1.5 bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-200 text-slate-700 hover:text-blue-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                                                title="Download Document"
                                            >
                                                <Download className="w-3.5 h-3.5" />
                                                <span>Download</span>
                                            </button>
                                            <button
                                                onClick={() => openDeleteConfirm(app._id, idx, cleanLabel, app.userDetails?.fullName)}
                                                className="w-8 h-8 bg-rose-50 hover:bg-rose-500 text-rose-500 hover:text-white rounded-xl flex items-center justify-center transition-all shrink-0 cursor-pointer"
                                                title="Delete Document"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                );
                            })
                        ) : null
                    ))}
                    {filteredApps.length === 0 && !loading && (
                        <div className="col-span-full py-12 text-center bg-white rounded-2xl border border-slate-100">
                            <p className="text-slate-400 font-bold text-xs">No documents matched your search query.</p>
                        </div>
                    )}
                </div>
            ) : (
                /* ── LIST VIEW (Matching Screenshot 2) ── */
                <div className="admin-glass-card bg-white/95 rounded-2xl border border-white/90 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                                    <th className="py-3.5 px-5"><span className="inline-flex items-center gap-1"># Tracking ID</span></th>
                                    <th className="py-3.5 px-4"><span className="inline-flex items-center gap-1"><User className="w-3.5 h-3.5" /> Applicant Name</span></th>
                                    <th className="py-3.5 px-4"><span className="inline-flex items-center gap-1"><Layers className="w-3.5 h-3.5" /> Service &amp; Document</span></th>
                                    <th className="py-3.5 px-4"><span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> Date</span></th>
                                    <th className="py-3.5 px-5 text-right"><span className="inline-flex items-center gap-1 justify-end"><Zap className="w-3.5 h-3.5" /> Actions</span></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100/80 text-xs">
                                {filteredApps.map(app => (
                                    app.documents?.map((doc, idx) => {
                                        const cleanLabel = getCleanDocLabel(doc, idx);
                                        return (
                                            <tr key={`${app.trackingId}-${idx}`} className="hover:bg-blue-50/30 transition-colors">
                                                <td className="py-3 px-5 whitespace-nowrap">
                                                    <div className="flex items-center gap-2.5">
                                                        <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shrink-0">
                                                            <FileText className="w-4 h-4" />
                                                        </div>
                                                        <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-600 font-mono font-black text-[11px]">
                                                            #{app.trackingId}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="py-3 px-4 whitespace-nowrap">
                                                    <div className="flex items-center gap-2 font-bold text-slate-800 text-xs">
                                                        <User className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                                                        <span>{app.userDetails?.fullName}</span>
                                                    </div>
                                                </td>
                                                <td className="py-3 px-4">
                                                    <p className="text-xs font-extrabold text-slate-800 truncate max-w-[220px]">{app.serviceName}</p>
                                                    <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-black text-blue-700 uppercase bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-md">
                                                        <FileText className="w-3 h-3" />
                                                        {cleanLabel}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-4 whitespace-nowrap">
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100/80 text-slate-600 text-[11px] font-semibold">
                                                        <Calendar className="w-3 h-3 text-slate-400" />
                                                        {new Date(app.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-5 text-right whitespace-nowrap">
                                                    <div className="inline-flex items-center gap-2">
                                                        <button
                                                            onClick={() => handleView(doc.filePath)}
                                                            className="px-3 py-1.5 bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-200 text-slate-700 hover:text-emerald-700 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                                                            title="View Document"
                                                        >
                                                            <Eye className="w-3.5 h-3.5" />
                                                            <span>View</span>
                                                        </button>
                                                        <button
                                                            onClick={() => handleDownload(doc.filePath, doc.originalName || cleanLabel)}
                                                            className="px-3 py-1.5 bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-200 text-slate-700 hover:text-blue-700 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                                                            title="Download Document"
                                                        >
                                                            <Download className="w-3.5 h-3.5" />
                                                            <span>Download</span>
                                                        </button>
                                                        <button
                                                            onClick={() => openDeleteConfirm(app._id, idx, cleanLabel, app.userDetails?.fullName)}
                                                            className="w-8 h-8 bg-rose-50 hover:bg-rose-500 text-rose-500 hover:text-white rounded-xl inline-flex items-center justify-center transition-colors cursor-pointer"
                                                            title="Delete Document"
                                                        >
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                ))}
                                {filteredApps.length === 0 && !loading && (
                                    <tr>
                                        <td colSpan={5} className="py-10 text-center text-slate-400 font-bold text-xs">No documents found.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* ── Strict Confirmation Delete Modal ── */}
            {deleteModalOpen && deletingTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-slate-100 overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-red-50/50">
                            <div className="flex items-center gap-2.5 text-red-600">
                                <div className="p-2 bg-red-100 rounded-xl">
                                    <AlertTriangle size={18} />
                                </div>
                                <div>
                                    <h3 className="text-sm font-black text-slate-900 uppercase">Confirm Document Deletion</h3>
                                    <p className="text-[10px] text-slate-500 font-bold">Irreversible Action</p>
                                </div>
                            </div>
                            <button
                                onClick={() => { setDeleteModalOpen(false); setDeletingTarget(null); }}
                                className="p-1.5 hover:bg-white rounded-lg text-slate-400 hover:text-slate-600 transition-colors"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="p-5 space-y-4">
                            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs space-y-1">
                                <p className="text-slate-500 font-medium">Applicant: <span className="font-bold text-slate-800">{deletingTarget.applicant}</span></p>
                                <p className="text-slate-500 font-medium">Document: <span className="font-bold text-slate-800">{deletingTarget.docName}</span></p>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">
                                    Type <span className="text-red-600 font-mono font-black">DELETE</span> to confirm:
                                </label>
                                <input
                                    type="text"
                                    value={confirmText}
                                    onChange={e => setConfirmText(e.target.value)}
                                    placeholder="Type DELETE"
                                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold outline-none focus:ring-2 focus:ring-red-500/10 focus:border-red-400 transition-all text-center tracking-widest uppercase placeholder:normal-case placeholder:tracking-normal"
                                />
                            </div>

                            <div className="flex items-center gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => { setDeleteModalOpen(false); setDeletingTarget(null); }}
                                    className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-black transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    disabled={confirmText.trim().toUpperCase() !== 'DELETE' || deleting}
                                    onClick={handleConfirmDelete}
                                    className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 disabled:opacity-40 disabled:hover:bg-red-600 text-white rounded-xl text-xs font-black transition-all shadow-md flex items-center justify-center gap-1.5"
                                >
                                    {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                                    Permanent Delete
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Document Archive Settings Modal ── */}
            {showSettingsModal && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200"
                    onClick={() => setShowSettingsModal(false)}
                >
                    <div
                        className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-slate-100 overflow-hidden animate-in zoom-in-95 duration-200 p-6 space-y-5"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <div className="flex items-center gap-2.5">
                                <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                                    <Settings size={18} />
                                </div>
                                <div>
                                    <h3 className="text-sm font-black text-slate-900 uppercase">Document Archive Settings</h3>
                                    <p className="text-[10px] text-slate-400 font-bold">Display Preferences & Category Filtering</p>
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
                                    onClick={() => handleViewModeChange('grid')}
                                    className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border transition-all ${
                                        currentViewMode === 'grid' ? 'bg-blue-50 border-blue-500 text-blue-600' : 'bg-slate-50 border-slate-200 text-slate-600'
                                    }`}
                                >
                                    <LayoutGrid size={15} /> Card Grid
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleViewModeChange('list')}
                                    className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border transition-all ${
                                        currentViewMode === 'list' ? 'bg-blue-50 border-blue-500 text-blue-600' : 'bg-slate-50 border-slate-200 text-slate-600'
                                    }`}
                                >
                                    <List size={15} /> Table List
                                </button>
                            </div>
                        </div>

                        {/* Setting 2: Filter by document type */}
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
                                Filter by Document Type
                            </label>
                            <div className="flex flex-wrap gap-1.5">
                                {['all', 'Aadhaar', 'PAN', 'Photo', 'Marksheet', 'Certificate'].map(type => (
                                    <button
                                        key={type}
                                        type="button"
                                        onClick={() => setSelectedDocTypeFilter(type)}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                                            selectedDocTypeFilter === type
                                                ? 'bg-blue-600 text-white border-blue-600'
                                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                                        }`}
                                    >
                                        {type === 'all' ? 'All Types' : type}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Setting 3: Archive stats */}
                        <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-2">
                            <div className="flex items-center justify-between text-xs">
                                <span className="font-bold text-slate-500">Total Documents Managed:</span>
                                <span className="font-black text-blue-600">{totalDocsCount} files</span>
                            </div>
                            <div className="flex items-center justify-between text-xs">
                                <span className="font-bold text-slate-500">Associated Applications:</span>
                                <span className="font-black text-slate-800">{applications.length} applications</span>
                            </div>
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

            {/* ── Upload Document Modal ── */}
            {showUploadModal && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200"
                    onClick={() => setShowUploadModal(false)}
                >
                    <div
                        className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-slate-100 overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-blue-50/40">
                            <div className="flex items-center gap-2.5">
                                <div className="p-2 bg-blue-600 text-white rounded-xl shadow-md shadow-blue-500/20">
                                    <Plus size={18} strokeWidth={3} />
                                </div>
                                <div>
                                    <h3 className="text-sm font-black text-slate-900 uppercase">Upload Document</h3>
                                    <p className="text-[10px] text-slate-400 font-bold">Attach file or completed certificate</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setShowUploadModal(false)}
                                className="p-1.5 hover:bg-white rounded-lg text-slate-400 hover:text-slate-600 transition-colors"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleUploadDocument} className="p-6 space-y-4">
                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1.5">
                                    Target Application *
                                </label>
                                <select
                                    required
                                    value={uploadAppId}
                                    onChange={e => setUploadAppId(e.target.value)}
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-blue-500"
                                >
                                    {applications.map(app => (
                                        <option key={app._id} value={app._id}>
                                            #{app.trackingId} — {app.userDetails?.fullName} ({app.serviceName})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1.5">
                                    Document Label / Type *
                                </label>
                                <select
                                    value={uploadDocType}
                                    onChange={e => setUploadDocType(e.target.value)}
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-blue-500"
                                >
                                    <option value="Aadhaar Card">Aadhaar Card</option>
                                    <option value="PAN Card">PAN Card</option>
                                    <option value="Passport Photo">Passport Photo</option>
                                    <option value="10th Marksheet">10th Marksheet</option>
                                    <option value="12th Marksheet">12th Marksheet</option>
                                    <option value="Income Certificate">Income Certificate</option>
                                    <option value="Caste Certificate">Caste Certificate</option>
                                    <option value="Completion Certificate">Fulfillment / Completion Certificate</option>
                                    <option value="Other Document">Other Document</option>
                                </select>
                            </div>

                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1.5">
                                    Select File (PDF, JPG, PNG) *
                                </label>
                                <input
                                    required
                                    type="file"
                                    accept=".pdf,.jpg,.jpeg,.png,.webp"
                                    onChange={e => setUploadFile(e.target.files?.[0] || null)}
                                    className="w-full text-xs text-slate-500 file:mr-2 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-black file:bg-blue-50 file:text-blue-600 hover:file:bg-blue-100"
                                />
                            </div>

                            <div className="pt-2 flex items-center justify-end gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => setShowUploadModal(false)}
                                    className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold transition-all"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={uploading}
                                    className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-md shadow-blue-500/25 flex items-center gap-2"
                                >
                                    {uploading ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} strokeWidth={3} />}
                                    Upload Document
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DocumentsManager;
