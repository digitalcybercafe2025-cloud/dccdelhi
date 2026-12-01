import React, { useState, useRef } from 'react';
import {
    Search, Loader2, FileText, CheckCircle, Clock, Copy, XCircle,
    AlertTriangle, RefreshCw, Hash, Download, Image as ImageIcon,
    Zap, Bell, ShieldCheck, ClipboardCheck
} from 'lucide-react';
import api from '../api/axios';
import { generateReceiptFromElement } from '../utils/pdfGenerator';
import { AcknowledgementReceipt } from '../components/AcknowledgementReceipt';
import { toJpeg } from 'html-to-image';

interface Application {
    trackingId: string;
    serviceName: string;
    status: string;
    certificateUrl?: string;
    rejectionReason?: string;
    updatedAt: string;
    createdAt?: string;
    userDetails?: {
        fullName: string;
        mobile: string;
    };
}

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; darkBg: string; darkColor: string }> = {
    received: { label: 'Received', color: 'text-blue-700', bg: 'bg-blue-100', darkBg: 'dark:bg-blue-500/20', darkColor: 'dark:text-blue-400' },
    review: { label: 'Under Review', color: 'text-amber-700', bg: 'bg-amber-100', darkBg: 'dark:bg-amber-500/20', darkColor: 'dark:text-amber-400' },
    verifying: { label: 'Verifying', color: 'text-purple-700', bg: 'bg-purple-100', darkBg: 'dark:bg-purple-500/20', darkColor: 'dark:text-purple-400' },
    completed: { label: 'Completed', color: 'text-emerald-700', bg: 'bg-emerald-100', darkBg: 'dark:bg-emerald-500/20', darkColor: 'dark:text-emerald-400' },
    rejected: { label: 'Rejected', color: 'text-red-700', bg: 'bg-red-100', darkBg: 'dark:bg-red-500/20', darkColor: 'dark:text-red-400' },
};

const STEPS = [
    { key: 'received', label: 'Received', icon: <CheckCircle className="w-4 h-4" />, desc: 'Application received by our team.' },
    { key: 'review', label: 'Review', icon: <FileText className="w-4 h-4" />, desc: 'Documents being reviewed.' },
    { key: 'verifying', label: 'Verifying', icon: <Clock className="w-4 h-4" />, desc: 'Verification in progress.' },
    { key: 'completed', label: 'Completed', icon: <CheckCircle className="w-4 h-4" />, desc: 'Application processed successfully.' },
];

const getStatusStep = (status: string): number => {
    const map: Record<string, number> = { received: 0, review: 1, verifying: 2, completed: 3, rejected: 3 };
    return map[status] ?? 0;
};

export const TrackApplication: React.FC = () => {
    const [trackingId, setTrackingId] = useState('');
    const [application, setApplication] = useState<any | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [copied, setCopied] = useState(false);
    const [downloadingJpeg, setDownloadingJpeg] = useState(false);
    const [downloadingPdf, setDownloadingPdf] = useState(false);
    const receiptRef = useRef<HTMLDivElement>(null);

    const handleTrack = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setApplication(null);
        if (!trackingId.trim()) return;
        setLoading(true);
        try {
            const response = await api.get(`/applications/track/${trackingId.trim()}`);
            if (response.data.success) {
                setApplication(response.data.data);
            } else {
                setError('Application not found. Check your Tracking ID.');
            }
        } catch (err: any) {
            const msg = err.response?.data?.message || '';
            setError(msg || 'No application found with this ID. Please check and try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleDownloadPdf = async () => {
        if (!application) return;
        try {
            setDownloadingPdf(true);
            await generateReceiptFromElement(receiptRef.current, application.trackingId, application);
        } finally {
            setDownloadingPdf(false);
        }
    };

    const handleDownloadJpeg = async () => {
        if (!receiptRef.current) return;
        try {
            setDownloadingJpeg(true);
            const dataUrl = await toJpeg(receiptRef.current, {
                quality: 0.95,
                pixelRatio: 2,
                backgroundColor: '#ffffff'
            });
            const link = document.createElement('a');
            link.download = `Receipt-${application?.trackingId || 'Application'}.jpg`;
            link.href = dataUrl;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } catch (err) {
            console.error('Failed to generate receipt image:', err);
            alert('Could not download image. Please use Download PDF instead.');
        } finally {
            setDownloadingJpeg(false);
        }
    };

    const handleCopy = () => {
        if (application?.trackingId) {
            navigator.clipboard.writeText(application.trackingId);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    const handleDownloadCertificate = async () => {
        if (!application) return;
        try {
            const response = await api.get(`/applications/${application.trackingId}/certificate/download`, {
                responseType: 'blob'
            });
            const blob = response.data;
            const url = window.URL.createObjectURL(blob);

            // Detect extension from certificateUrl if possible, fallback to pdf
            const ext = application.certificateUrl?.split('.').pop() || 'pdf';
            const fileName = `Certificate-${application.trackingId}.${ext}`;

            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', fileName);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            console.error('Certificate Download Error:', err);
            alert('Failed to download certificate. It might not be ready yet.');
        }
    };

    const currentStepIdx = application ? getStatusStep(application.status) : -1;
    const isRejected = application?.status === 'rejected';
    const isCompleted = application?.status === 'completed';
    const conf = application ? STATUS_CONFIG[application.status] : null;

    return (
        <div className="relative min-h-screen py-10 md:py-14 px-4 overflow-hidden transition-colors duration-500" style={{ backgroundColor: 'var(--app-bg)' }}>
            {/* Ambient Pastel Wavy Gradient Background */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
                <div className="absolute -top-24 -left-24 w-[480px] h-[340px] rounded-full bg-gradient-to-br from-blue-300/35 via-purple-200/25 to-sky-200/20 dark:from-blue-600/15 dark:via-purple-600/10 dark:to-sky-500/5 blur-3xl" />
                <div className="absolute -top-20 -right-24 w-[480px] h-[340px] rounded-full bg-gradient-to-bl from-emerald-200/30 via-sky-200/25 to-amber-200/25 dark:from-emerald-500/10 dark:via-sky-500/10 dark:to-amber-500/5 blur-3xl" />
                <div className="absolute -bottom-24 left-1/4 w-[520px] h-[280px] rounded-full bg-gradient-to-r from-sky-200/25 via-indigo-200/15 to-emerald-200/20 dark:from-sky-500/10 dark:via-indigo-500/10 dark:to-emerald-500/5 blur-3xl" />

                {/* Top Subtle Wave Ribbon */}
                <svg
                    viewBox="0 0 1440 220"
                    fill="none"
                    preserveAspectRatio="none"
                    className="absolute top-0 left-0 w-full h-40 md:h-52 opacity-60 dark:opacity-20"
                    aria-hidden="true"
                >
                    <defs>
                        <linearGradient id="dcc-track-wave-top" x1="0" y1="0" x2="1440" y2="120" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#93c5fd" stopOpacity="0.45" />
                            <stop offset="35%" stopColor="#c4b5fd" stopOpacity="0.28" />
                            <stop offset="70%" stopColor="#99f6e4" stopOpacity="0.28" />
                            <stop offset="100%" stopColor="#fde68a" stopOpacity="0.35" />
                        </linearGradient>
                    </defs>
                    <path
                        d="M-40 55 C260 155, 480 -15, 780 80 C1060 170, 1250 20, 1480 90 L1480 0 L-40 0 Z"
                        fill="url(#dcc-track-wave-top)"
                    />
                </svg>

                {/* Bottom Subtle Wave Ribbon */}
                <svg
                    viewBox="0 0 1440 160"
                    fill="none"
                    preserveAspectRatio="none"
                    className="absolute bottom-0 left-0 w-full h-28 md:h-36 opacity-50 dark:opacity-15"
                    aria-hidden="true"
                >
                    <defs>
                        <linearGradient id="dcc-track-wave-bottom" x1="0" y1="0" x2="1440" y2="140" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.35" />
                            <stop offset="50%" stopColor="#c7d2fe" stopOpacity="0.25" />
                            <stop offset="100%" stopColor="#a7f3d0" stopOpacity="0.35" />
                        </linearGradient>
                    </defs>
                    <path
                        d="M-40 90 C320 20, 620 145, 960 65 C1200 10, 1340 80, 1480 45 L1480 160 L-40 160 Z"
                        fill="url(#dcc-track-wave-bottom)"
                    />
                </svg>
            </div>

            <div className="relative z-10 max-w-3xl mx-auto">

                {/* ─── Header ─── */}
                <div className="text-center mb-8 md:mb-10">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#003380] via-[#1d64f2] to-[#38bdf8] dark:from-emerald-600 dark:to-teal-500 flex items-center justify-center mx-auto mb-4 shadow-[0_10px_28px_-6px_rgba(29,100,242,0.45)] ring-4 ring-white/70 dark:ring-slate-900/70">
                        <Search className="w-6 h-6 text-white" />
                    </div>
                    <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-[#031338] dark:text-white tracking-tight">
                        Track Your <span className="text-[#1d64f2] dark:text-sky-400">Application</span>
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 font-semibold text-xs sm:text-sm mt-1.5">
                        Enter your Tracking ID to see real-time status updates.
                    </p>
                    <div className="w-24 h-[2.5px] rounded-full bg-gradient-to-r from-blue-600 via-sky-400 to-emerald-500 mx-auto mt-3" />
                </div>

                {/* ─── Pill Search Form with Subtle Gradient Border ─── */}
                <form onSubmit={handleTrack} className="max-w-xl mx-auto mb-8">
                    <div className="rounded-full p-[1.5px] bg-gradient-to-r from-blue-500/70 via-indigo-400/60 to-emerald-400/70 shadow-[0_12px_36px_-10px_rgba(29,100,242,0.22)] focus-within:shadow-[0_14px_40px_-8px_rgba(29,100,242,0.34)] transition-shadow">
                        <div className="relative flex items-center rounded-full bg-white dark:bg-slate-900 p-1.5">
                            <div className="ml-1.5 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                                <Hash className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-slate-500 dark:text-slate-400" />
                            </div>
                            <input
                                type="text"
                                value={trackingId}
                                onChange={(e) => setTrackingId(e.target.value)}
                                placeholder="e.g. PAN-2026-X8291..."
                                className="flex-1 min-w-0 bg-transparent px-3 sm:px-4 py-2.5 outline-none font-bold text-xs sm:text-sm text-slate-800 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500"
                            />
                            <button
                                type="submit"
                                disabled={loading || !trackingId.trim()}
                                className="px-5 sm:px-7 py-2.5 sm:py-3 rounded-full bg-gradient-to-r from-[#003380] to-[#1d64f2] dark:from-emerald-600 dark:to-teal-500 text-white font-black text-[11px] sm:text-xs uppercase tracking-widest hover:opacity-95 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 shadow-md shadow-blue-600/20 shrink-0 cursor-pointer"
                            >
                                {loading ? (
                                    <Loader2 className="animate-spin w-4 h-4" />
                                ) : (
                                    <>
                                        <Search className="w-3.5 h-3.5" />
                                        <span>Track</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </form>

                {/* ─── Feature Highlights Strip ─── */}
                {!application && (
                    <div className="max-w-2xl mx-auto mb-7 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-0 sm:divide-x divide-slate-200/80 dark:divide-white/10 px-2">
                        <div className="flex items-center sm:justify-center gap-2.5 px-3 py-1.5">
                            <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                                <Zap className="w-4 h-4" />
                            </span>
                            <div className="leading-tight">
                                <p className="text-xs font-black text-slate-800 dark:text-white">Real-Time Status</p>
                                <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5">Get instant updates</p>
                            </div>
                        </div>

                        <div className="flex items-center sm:justify-center gap-2.5 px-3 py-1.5">
                            <span className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                                <Bell className="w-4 h-4" />
                            </span>
                            <div className="leading-tight">
                                <p className="text-xs font-black text-slate-800 dark:text-white">Application Alerts</p>
                                <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5">Stay informed always</p>
                            </div>
                        </div>

                        <div className="flex items-center sm:justify-center gap-2.5 px-3 py-1.5">
                            <span className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                                <ShieldCheck className="w-4 h-4" />
                            </span>
                            <div className="leading-tight">
                                <p className="text-xs font-black text-slate-800 dark:text-white">Safe &amp; Secure</p>
                                <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5">Your data is protected</p>
                            </div>
                        </div>
                    </div>
                )}

                {/* ─── Where to Find Your Tracking ID Helper Card ─── */}
                {!application && !error && (
                    <div className="max-w-xl mx-auto mb-8 p-4 sm:p-5 rounded-2xl bg-white/85 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-[0_10px_30px_-10px_rgba(15,23,42,0.08)] flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-50 to-sky-100 dark:from-blue-500/15 dark:to-sky-500/10 border border-blue-200/60 dark:border-blue-400/20 text-[#1d64f2] dark:text-sky-400 flex items-center justify-center shrink-0">
                            <ClipboardCheck className="w-6 h-6" />
                        </div>
                        <div className="min-w-0">
                            <h3 className="text-xs sm:text-sm font-black text-[#031338] dark:text-white">
                                Where to find your Tracking ID?
                            </h3>
                            <p className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 leading-relaxed mt-0.5">
                                Your Tracking ID is mentioned on the application receipt or in the confirmation message (SMS/Email/WhatsApp) you received after applying.
                            </p>
                        </div>
                    </div>
                )}

                {/* ─── Error ─── */}
                {error && (
                    <div className="p-5 mb-8 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-2xl font-bold text-center border border-red-200 dark:border-red-500/20 animate-in fade-in slide-in-from-top-4 duration-500 flex flex-col items-center gap-2">
                        <AlertTriangle className="w-6 h-6" />
                        <p>{error}</p>
                        <button onClick={() => setError('')} className="text-xs underline opacity-70 hover:opacity-100">Dismiss</button>
                    </div>
                )}

                {/* ─── Result Card ─── */}
                {application && (
                    <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl border border-slate-100 dark:border-white/5 overflow-hidden animate-in zoom-in-95 duration-500">

                        {/* Card Header */}
                        <div className="p-8 pb-6 border-b border-slate-100 dark:border-white/5">
                            <div className="flex flex-wrap items-start justify-between gap-4">
                                <div>
                                    <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-1 tracking-tight">
                                        {application.serviceName}
                                    </h2>
                                    {application.userDetails?.fullName && (
                                        <p className="text-sm font-bold text-slate-500 dark:text-slate-400">
                                            Applicant: {application.userDetails.fullName}
                                        </p>
                                    )}
                                </div>
                                {conf && (
                                    <span className={`px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest ${conf.bg} ${conf.color} ${conf.darkBg} ${conf.darkColor}`}>
                                        {conf.label}
                                    </span>
                                )}
                            </div>

                            {/* Tracking ID with copy */}
                            <div className="mt-4 flex items-center gap-3">
                                <div className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10">
                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Tracking ID</p>
                                    <p className="text-sm font-black text-slate-700 dark:text-white font-mono tracking-wider">{application.trackingId}</p>
                                </div>
                                <button
                                    onClick={handleCopy}
                                    className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center hover:bg-brand dark:hover:bg-emerald-600 group transition-all"
                                    title="Copy tracking ID"
                                >
                                    {copied
                                        ? <CheckCircle className="w-5 h-5 text-emerald-500" />
                                        : <Copy className="w-4 h-4 text-slate-400 group-hover:text-white transition-colors" />
                                    }
                                </button>
                            </div>
                        </div>

                        <div className="p-8 space-y-8">
                            {/* ─── STATUS STEPPER ─── */}
                            <div className="relative">
                                {/* Progress line */}
                                <div className="absolute left-4 top-4 right-4 h-1 bg-slate-100 dark:bg-white/5 rounded-full z-0">
                                    <div
                                        className={`h-full rounded-full transition-all duration-1000 ease-out ${isRejected ? 'bg-red-500' : 'bg-brand dark:bg-emerald-500'}`}
                                        style={{ width: `${isRejected ? 100 : (currentStepIdx / (STEPS.length - 1)) * 100}%` }}
                                    />
                                </div>

                                <div className="relative z-10 flex justify-between">
                                    {STEPS.map((step, idx) => {
                                        const isActive = idx <= currentStepIdx;
                                        const isCurrent = idx === currentStepIdx && !isRejected;
                                        const showReject = isRejected && idx === STEPS.length - 1;

                                        return (
                                            <div key={step.key} className="flex flex-col items-center gap-3">
                                                <div className={`w-9 h-9 rounded-full flex items-center justify-center border-4 transition-all duration-700 ${showReject
                                                    ? 'bg-red-500 border-white dark:border-slate-900 text-white shadow-lg shadow-red-500/30'
                                                    : isActive
                                                        ? 'bg-brand dark:bg-emerald-500 border-white dark:border-slate-900 text-white shadow-lg shadow-brand/30 dark:shadow-emerald-500/30'
                                                        : 'bg-slate-100 dark:bg-slate-800 border-white dark:border-slate-900 text-slate-300 dark:text-slate-600'
                                                    } ${isCurrent ? 'ring-4 ring-brand/20 dark:ring-emerald-500/20 scale-110' : ''}`}>
                                                    {showReject ? <XCircle className="w-4 h-4" /> : isActive ? step.icon : <div className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600" />}
                                                </div>
                                                <div className="text-center">
                                                    <span className={`text-[10px] font-black uppercase tracking-widest block transition-colors ${showReject ? 'text-red-500' : isCurrent ? 'text-brand dark:text-emerald-400' : isActive ? 'text-slate-600 dark:text-slate-300' : 'text-slate-300 dark:text-slate-600'
                                                        }`}>{showReject ? 'Rejected' : step.label}</span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* ─── Current Status Description ─── */}
                            {!isRejected && !isCompleted && (
                                <div className="bg-slate-50 dark:bg-white/5 p-4 rounded-2xl border border-slate-100 dark:border-white/5 flex items-start gap-3">
                                    <div className="w-8 h-8 rounded-lg bg-brand/10 dark:bg-emerald-500/10 flex items-center justify-center shrink-0">
                                        <RefreshCw className="w-4 h-4 text-brand dark:text-emerald-400" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-black text-slate-900 dark:text-white">{STEPS[currentStepIdx]?.label || 'Processing'}</p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">{STEPS[currentStepIdx]?.desc}</p>
                                    </div>
                                </div>
                            )}

                            {/* ─── COMPLETED: Certificate Download ─── */}
                            {isCompleted && (
                                <div className="text-center p-6 bg-emerald-50 dark:bg-emerald-500/10 rounded-2xl border border-emerald-200 dark:border-emerald-500/20 animate-in zoom-in-95 duration-500">
                                    <CheckCircle className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
                                    <h3 className="font-black text-emerald-700 dark:text-emerald-400 mb-1">Application Completed!</h3>
                                    <p className="text-sm text-emerald-600/70 dark:text-emerald-400/70 font-medium mb-4">Your documents have been processed successfully.</p>
                                    {application.certificateUrl ? (
                                        <button
                                            onClick={handleDownloadCertificate}
                                            className="inline-flex items-center gap-3 px-8 py-4 bg-emerald-500 text-white rounded-xl font-black text-sm uppercase tracking-widest hover:bg-emerald-600 shadow-xl shadow-emerald-500/30 hover:-translate-y-1 transition-all active:scale-95 w-full justify-center sm:w-auto"
                                        >
                                            <FileText className="w-5 h-5" /> Download Certificate
                                        </button>
                                    ) : (
                                        <p className="text-sm text-emerald-600/60 font-bold italic">Certificate will be uploaded by admin shortly.</p>
                                    )}
                                </div>
                            )}

                            {/* ─── REJECTED: Reason Card ─── */}
                            {isRejected && (
                                <div className="p-6 bg-red-50 dark:bg-red-500/10 rounded-2xl border border-red-200 dark:border-red-500/20 animate-in slide-in-from-bottom-4 duration-500">
                                    <div className="flex items-center gap-3 mb-3">
                                        <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-500/20 flex items-center justify-center">
                                            <XCircle className="w-5 h-5 text-red-500" />
                                        </div>
                                        <div>
                                            <h3 className="font-black text-red-700 dark:text-red-400 uppercase tracking-wider text-sm">Application Rejected</h3>
                                            <p className="text-[10px] text-red-500/70 font-bold uppercase tracking-widest">Reason for rejection:</p>
                                        </div>
                                    </div>
                                    <div className="bg-red-100/50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-xl p-4">
                                        <p className="text-sm text-red-700 dark:text-red-300 font-medium leading-relaxed">
                                            {application.rejectionReason || 'Documents were incomplete or unclear. Please contact us for details.'}
                                        </p>
                                    </div>
                                    <div className="mt-4 p-3 bg-amber-50 dark:bg-amber-500/10 rounded-xl border border-amber-100 dark:border-amber-500/20">
                                        <p className="text-xs text-amber-700 dark:text-amber-400 font-bold flex items-center gap-2">
                                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                            You may reapply by visiting a Digital Cyber Cafe center or call +91-8445221632.
                                        </p>
                                    </div>
                                </div>
                            )}

                            {/* ─── Payment Status Card (Module 11) ─── */}
                            {application.paymentDetails && (
                                <div className={`p-4 rounded-2xl border text-xs ${
                                    String(application.paymentDetails.paymentStatus).toUpperCase() === 'PAID'
                                        ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-200'
                                        : String(application.paymentDetails.paymentStatus).toUpperCase() === 'REJECTED'
                                            ? 'bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/30 text-red-800 dark:text-red-200'
                                            : String(application.paymentDetails.paymentStatus).toUpperCase() === 'PAYMENT_PENDING' || application.paymentDetails.method === 'cash'
                                                ? 'bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30 text-amber-900 dark:text-amber-200'
                                                : 'bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/30 text-blue-900 dark:text-blue-200'
                                }`}>
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex items-center gap-2">
                                            <span className="font-black uppercase tracking-wider">Payment Details:</span>
                                            <span className="font-bold">
                                                ₹{application.paymentDetails.amount} • {application.paymentDetails.method === 'cash' ? 'Cash at Counter' : 'UPI Payment'}
                                            </span>
                                        </div>
                                        <span className={`px-2.5 py-0.5 rounded-full font-black text-[10px] uppercase tracking-wider ${
                                            String(application.paymentDetails.paymentStatus).toUpperCase() === 'PAID'
                                                ? 'bg-emerald-200 text-emerald-900'
                                                : String(application.paymentDetails.paymentStatus).toUpperCase() === 'REJECTED'
                                                    ? 'bg-red-200 text-red-900'
                                                    : String(application.paymentDetails.paymentStatus).toUpperCase() === 'PAYMENT_PENDING' || application.paymentDetails.method === 'cash'
                                                        ? 'bg-amber-200 text-amber-900'
                                                        : 'bg-blue-200 text-blue-900'
                                        }`}>
                                            {String(application.paymentDetails.paymentStatus).toUpperCase() === 'PAID'
                                                ? 'Verified & Paid'
                                                : String(application.paymentDetails.paymentStatus).toUpperCase() === 'REJECTED'
                                                    ? 'Payment Rejected'
                                                    : String(application.paymentDetails.paymentStatus).toUpperCase() === 'PAYMENT_PENDING' || application.paymentDetails.method === 'cash'
                                                        ? 'Payment Due at Counter'
                                                        : 'Pending Verification'}
                                        </span>
                                    </div>
                                    {String(application.paymentDetails.paymentStatus).toUpperCase() === 'REJECTED' && application.paymentDetails.rejectionReason && (
                                        <p className="mt-2 text-[11px] font-semibold text-red-700 dark:text-red-300">
                                            Reason: {application.paymentDetails.rejectionReason}
                                        </p>
                                    )}
                                </div>
                            )}

                            {/* ─── Receipt Downloads (PDF + JPEG) ─── */}
                            <div className="flex flex-col gap-3">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <button
                                        type="button"
                                        onClick={handleDownloadPdf}
                                        disabled={downloadingPdf}
                                        className="py-3.5 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-50"
                                    >
                                        {downloadingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                                        {downloadingPdf ? 'Generating PDF...' : 'Download PDF Receipt'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleDownloadJpeg}
                                        disabled={downloadingJpeg}
                                        className="py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-50"
                                    >
                                        {downloadingJpeg ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageIcon className="w-4 h-4" />}
                                        {downloadingJpeg ? 'Generating...' : 'Download JPEG Slip'}
                                    </button>
                                </div>

                                <p className="text-center text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">
                                    Last Updated: {new Date(application.updatedAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                </p>

                                {/* Offscreen hidden receipt element captured for both PDF and JPEG downloads */}
                                <div
                                    aria-hidden="true"
                                    style={{
                                        position: 'fixed',
                                        left: '-9999px',
                                        top: 0,
                                        width: '720px',
                                        pointerEvents: 'none',
                                        backgroundColor: '#ffffff',
                                        zIndex: -1,
                                    }}
                                >
                                    <AcknowledgementReceipt ref={receiptRef} application={application} />
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
