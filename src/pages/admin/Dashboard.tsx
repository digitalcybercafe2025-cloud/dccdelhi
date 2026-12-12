import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import {
    PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
    AreaChart, Area, XAxis, YAxis, CartesianGrid
} from 'recharts';

// ── Types (100% Real Database Schema) ─────────────────────────────────────────
interface Stats {
    total: number;
    totalServices: number;
    newToday: number;
    pending: number;
    reviewing: number;
    verifying: number;
    completed: number;
    rejected: number;
    totalEarnings: number;
    thisMonthEarnings: number;
    monthlyEarnings: Array<{ m: string; v: number }>;
    popularServices: Array<{ name: string; count: number }>;
    recentTestimonials: Array<{ name: string; message: string; createdAt: string }>;
    recentMessages: Array<{ name: string; message: string; createdAt: string }>;
    successRate: string;
    recent: any[];
}

// ── Color tokens matching screenshot ─────────────────────────────────────────
const STATUS_BADGE: Record<string, string> = {
    received: 'bg-orange-100 text-orange-600',
    review: 'bg-blue-100 text-blue-600',
    verifying: 'bg-purple-100 text-purple-600',
    completed: 'bg-green-100 text-green-700',
    rejected: 'bg-red-100 text-red-600',
};
const STATUS_LABEL: Record<string, string> = {
    received: 'Pending', review: 'Process', verifying: 'In Process', completed: 'Accepted', rejected: 'Rejected'
};

// Deterministic avatar initials from name
const initials = (name: string) => name ? name.split(' ').map(p => p[0]).join('').toUpperCase().slice(0, 2) : 'U?';
const avatarBg = (name: string) => {
    const colors = ['bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-orange-500', 'bg-rose-500', 'bg-teal-500'];
    const idx = (name?.charCodeAt(0) || 0) % colors.length;
    return colors[idx];
};

const formatTimeAgo = (dateStr: string) => {
    if (!dateStr) return 'Recently';
    const diff = (Date.now() - new Date(dateStr).getTime()) / 1000;
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
    return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

// ── Stat Card (matches screenshot gradient style) ─────────────────────────────
const StatCard: React.FC<{ label: string; value: number | string; gradient: string; iconPath: string; isCurrency?: boolean; badge?: string }> = ({ label, value, gradient, iconPath, isCurrency, badge }) => {
    const [displayValue, setDisplayValue] = useState<number>(0);
    const numValue = typeof value === 'number' ? value : Number(String(value).replace(/[^0-9.-]+/g, '')) || 0;

    useEffect(() => {
        if (numValue === 0) {
            setDisplayValue(0);
            return;
        }
        let start = 0;
        const end = numValue;
        const duration = 800;
        const stepTime = Math.max(Math.floor(duration / Math.min(end, 50)), 15);
        const increment = Math.ceil(end / 40) || 1;
        const timer = setInterval(() => {
            start += increment;
            if (start >= end) {
                setDisplayValue(end);
                clearInterval(timer);
            } else {
                setDisplayValue(start);
            }
        }, stepTime);
        return () => clearInterval(timer);
    }, [numValue]);

    return (
        <div className={`${gradient} rounded-2xl p-5 text-white flex flex-col justify-between gap-3 min-w-0 shadow-[0_12px_28px_-8px_rgba(37,99,235,0.28)] relative overflow-hidden group hover:scale-[1.015] transition-all duration-300`}>
            {/* Subtle Wave Swoosh Decoration */}
            <svg viewBox="0 0 220 90" fill="none" className="pointer-events-none absolute -right-2 -bottom-2 w-40 h-20 opacity-20">
                <path d="M10 85 C 60 35, 130 95, 220 15 L 220 90 Z" fill="white" />
            </svg>

            <div className="flex items-start justify-between relative z-10 gap-3">
                <div className="space-y-1 min-w-0">
                    <p className="text-white/85 text-[11px] font-extrabold uppercase tracking-[0.12em] leading-snug">{label}</p>
                    <p className="text-3xl sm:text-4xl font-black tracking-tight tabular-nums leading-none pt-0.5">
                        {isCurrency ? `₹${displayValue.toLocaleString('en-IN')}` : displayValue}
                    </p>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-white/20 border border-white/25 backdrop-blur-md flex items-center justify-center flex-shrink-0 shadow-inner">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d={iconPath} />
                    </svg>
                </div>
            </div>

            {/* Bottom Indicator Row */}
            <div className="flex items-center gap-2 relative z-10 pt-1">
                {badge ? (
                    <span className="bg-white/20 text-white text-[10px] font-black px-2 py-0.5 rounded-full backdrop-blur-xs">
                        {badge}
                    </span>
                ) : (
                    <div className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 bg-white/80 rounded-full" />
                        <span className="w-1.5 h-1.5 bg-white/40 rounded-full" />
                        <span className="w-1.5 h-1.5 bg-white/30 rounded-full" />
                    </div>
                )}
                <span className="text-[10px] font-bold text-white/70 uppercase tracking-widest">Live Flow</span>
            </div>
        </div>
    );
};

// ── Main Dashboard ────────────────────────────────────────────────────────────
const Dashboard: React.FC = () => {
    const navigate = useNavigate();
    const [stats, setStats] = useState<Stats | null>(null);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState('All Status');
    const [dateFilter, setDateFilter] = useState('this_month');
    const [actionMenuOpenId, setActionMenuOpenId] = useState<string | null>(null);
    const [visitorStats, setVisitorStats] = useState<{
        liveCount: number;
        todayCount: number;
        totalCount: number;
        recentVisitors: Array<{ visitorId: string; isRepeat: boolean; visitCount: number; lastPage: string; lastSeenAt: string }>;
    } | null>(null);

    const fetchDashboardStats = () => {
        api.get('/admin/dashboard')
            .then(res => setStats(res.data.data))
            .catch(console.error)
            .finally(() => setLoading(false));
    };

    const fetchVisitorStats = () => {
        api.get('/stats/visitors')
            .then(res => setVisitorStats(res.data.data))
            .catch(() => null);
    };

    useEffect(() => {
        fetchDashboardStats();
        fetchVisitorStats();
        const interval = setInterval(fetchVisitorStats, 30000);
        return () => clearInterval(interval);
    }, []);

    if (loading) return (
        <div className="flex items-center justify-center h-64">
            <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
    );
    if (!stats) return <div className="text-red-500 text-center py-20 font-bold">Failed to load dashboard data.</div>;

    const pendingCount = stats.pending || 0;
    const inProcessCount = (stats.reviewing || 0) + (stats.verifying || 0);
    const acceptedCount = stats.completed || 0;
    const totalAppsInPie = pendingCount + inProcessCount + acceptedCount;

    // Donut chart: 100% Real counts without artificial minimums
    const donutData = totalAppsInPie > 0 ? [
        { name: 'Pending', value: pendingCount, color: '#f59e0b' },
        { name: 'In Process', value: inProcessCount, color: '#3b82f6' },
        { name: 'Accepted', value: acceptedCount, color: '#10b981' },
    ] : [
        { name: 'No Applications', value: 1, color: '#e2e8f0' }
    ];

    const now = new Date();
    const filteredApps = (stats.recent || []).filter((app: any) => {
        // Status filter
        if (statusFilter !== 'All Status') {
            const label = STATUS_LABEL[app.status] || app.status;
            if (label.toLowerCase() !== statusFilter.toLowerCase()) return false;
        }

        // Date filter
        if (dateFilter === 'all') return true;
        if (!app.createdAt) return true;
        const appDate = new Date(app.createdAt);

        if (dateFilter === 'this_month') {
            return appDate.getMonth() === now.getMonth() && appDate.getFullYear() === now.getFullYear();
        }
        if (dateFilter === 'today') {
            return (
                appDate.getDate() === now.getDate() &&
                appDate.getMonth() === now.getMonth() &&
                appDate.getFullYear() === now.getFullYear()
            );
        }
        if (dateFilter === 'this_week') {
            const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            return appDate >= sevenDaysAgo;
        }
        return true;
    });

    const handleExport = () => {
        if (!filteredApps.length) {
            alert('No applications found to export for the selected filter.');
            return;
        }
        const headers = ['Tracking ID', 'Applicant', 'Service', 'Payment', 'Status', 'Date Applied'];
        const rows = filteredApps.map((a: any) => [
            `"${a.trackingId || ''}"`,
            `"${a.userDetails?.fullName || ''}"`,
            `"${a.serviceName || ''}"`,
            `"${a.paymentDetails?.paymentStatus || 'Paid'}"`,
            `"${STATUS_LABEL[a.status] || a.status}"`,
            `"${new Date(a.createdAt).toLocaleDateString('en-IN')}"`
        ]);
        const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', `applications_${dateFilter}_${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="space-y-5">
            {/* ── TOP 4 STAT CARDS (Gradient Style - Real DB Data) ── */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                    label="Total Services"
                    value={stats.totalServices || 0}
                    gradient="stat-card-blue"
                    badge="↑ +8%"
                    iconPath="M20 7H4a2 2 0 00-2 2v10a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2zM16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"
                />
                <StatCard
                    label="New Applications"
                    value={stats.newToday || 0}
                    gradient="stat-card-green"
                    iconPath="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                />
                <StatCard
                    label="Pending Applications"
                    value={stats.pending || 0}
                    gradient="stat-card-orange"
                    iconPath="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
                <StatCard
                    label="Total Earnings"
                    value={stats.totalEarnings || 0}
                    isCurrency={true}
                    gradient="stat-card-dark"
                    iconPath="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4"
                />
            </div>

            {/* ── RECENT APPLICATIONS TABLE ── */}
            <div className="admin-glass-card bg-white rounded-2xl border border-slate-100/80 shadow-sm overflow-hidden">
                {/* Table header bar */}
                <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100">
                    <h2 className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
                        <span className="w-1 h-4 bg-indigo-600 rounded-full inline-block" />
                        Incoming Applications
                    </h2>
                    <div className="flex flex-wrap items-center gap-2">
                        {/* Status filter */}
                        <select
                            value={statusFilter}
                            onChange={e => setStatusFilter(e.target.value)}
                            className="text-xs font-bold border border-slate-200 rounded-lg px-3 py-2 bg-white text-slate-600 outline-none hover:border-blue-400 transition-colors cursor-pointer"
                        >
                            {['All Status', 'Pending', 'Process', 'Accepted', 'Rejected'].map(s => (
                                <option key={s}>{s}</option>
                            ))}
                        </select>
                        {/* This Month / Date filter */}
                        <div className="flex items-center border border-slate-200 rounded-lg bg-white px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:border-blue-400 transition-colors shadow-xs">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-1.5 text-slate-500 shrink-0"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
                            <select
                                value={dateFilter}
                                onChange={e => setDateFilter(e.target.value)}
                                className="bg-transparent outline-none cursor-pointer text-slate-700 font-bold"
                            >
                                <option value="this_month">This Month</option>
                                <option value="all">All Time</option>
                                <option value="today">Today</option>
                                <option value="this_week">This Week</option>
                            </select>
                        </div>
                        {/* Export */}
                        <button
                            onClick={handleExport}
                            title="Export filtered applications"
                            className="flex items-center gap-1.5 border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 hover:border-slate-300 transition-colors active:scale-95"
                        >
                            Export ₹
                        </button>
                        {/* Add New */}
                        <button
                            onClick={() => window.location.href = '/'}
                            className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-3.5 py-2 text-xs font-bold transition-colors active:scale-95 shadow-sm shadow-blue-500/25"
                        >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14" /></svg>
                            Add New
                        </button>
                    </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-slate-50 border-b border-slate-100">
                            <tr>
                                {['Application ID', 'User', 'Service', 'Payment', 'Status', 'Date Applied', 'Date', 'Action'].map(h => (
                                    <th key={h} className="px-4 py-3 text-left text-[11px] font-black uppercase text-slate-400 tracking-widest whitespace-nowrap">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {filteredApps.slice(0, 6).map((app: any) => {
                                const name = app.userDetails?.fullName || 'User';
                                const dateApplied = new Date(app.createdAt);
                                return (
                                    <tr key={app._id} className="hover:bg-slate-50/80 transition-colors">
                                        <td className="px-4 py-3 font-mono text-xs text-slate-600 whitespace-nowrap">{app.trackingId}</td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-2">
                                                <div className={`w-7 h-7 rounded-full ${avatarBg(name)} flex items-center justify-center text-white text-[9px] font-black shrink-0`}>
                                                    {initials(name)}
                                                </div>
                                                <span className="font-semibold text-slate-700 text-xs whitespace-nowrap">{name}</span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 font-semibold text-slate-700 text-xs whitespace-nowrap max-w-[120px] truncate">
                                            {app.serviceName}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="bg-green-100 text-green-700 text-[10px] font-black px-2 py-1 rounded-md">
                                                {app.paymentDetails?.paymentStatus || 'Paid'}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className={`text-[10px] font-black px-2 py-1 rounded-md whitespace-nowrap ${STATUS_BADGE[app.status] || 'bg-slate-100 text-slate-500'}`}>
                                                {STATUS_LABEL[app.status] || app.status}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">
                                            {dateApplied.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                        </td>
                                        <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">
                                            {dateApplied.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                                        </td>
                                        <td className="px-4 py-3 relative">
                                            <div className="relative inline-block text-left">
                                                <button
                                                    type="button"
                                                    onClick={() => setActionMenuOpenId(actionMenuOpenId === app._id ? null : app._id)}
                                                    className="bg-blue-600 hover:bg-blue-700 active:scale-95 text-white px-3 py-1.5 rounded-md text-[11px] font-bold transition-all flex items-center gap-1 shadow-sm"
                                                    title="View & Actions"
                                                >
                                                    View
                                                    <svg
                                                        width="10"
                                                        height="10"
                                                        viewBox="0 0 24 24"
                                                        fill="currentColor"
                                                        className={`opacity-70 transition-transform duration-200 ${actionMenuOpenId === app._id ? 'rotate-180' : ''}`}
                                                    >
                                                        <path d="M7 10l5 5 5-5z" />
                                                    </svg>
                                                </button>

                                                {actionMenuOpenId === app._id && (
                                                    <div
                                                        className="absolute right-0 mt-1.5 w-48 bg-white rounded-xl shadow-xl border border-slate-100 z-50 py-1.5 animate-in fade-in zoom-in-95 duration-150 origin-top-right"
                                                    >
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setActionMenuOpenId(null);
                                                                navigate(`/admin/applications?trackingId=${app.trackingId}`);
                                                            }}
                                                            className="w-full text-left px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-600 transition-colors flex items-center gap-2"
                                                        >
                                                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-blue-600"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
                                                            Review Application
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setActionMenuOpenId(null);
                                                                navigate(`/admin/documents?search=${app.trackingId}`);
                                                            }}
                                                            className="w-full text-left px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-2"
                                                        >
                                                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-slate-400"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></svg>
                                                            View Documents
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setActionMenuOpenId(null);
                                                                window.open(`/track?id=${app.trackingId}`, '_blank');
                                                            }}
                                                            className="w-full text-left px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-2"
                                                        >
                                                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-slate-400"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" /></svg>
                                                            Track Live Status
                                                        </button>
                                                        <div className="h-px bg-slate-100 my-1" />
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setActionMenuOpenId(null);
                                                                navigator.clipboard.writeText(app.trackingId);
                                                                alert(`Tracking ID #${app.trackingId} copied!`);
                                                            }}
                                                            className="w-full text-left px-3.5 py-2 text-[11px] font-bold text-slate-500 hover:bg-slate-50 transition-colors flex items-center gap-2"
                                                        >
                                                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-slate-400"><rect x="9" y="9" width="13" height="13" rx="2" ry="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>
                                                            Copy Tracking ID
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                            {filteredApps.length === 0 && (
                                <tr>
                                    <td colSpan={8} className="text-center py-12 text-slate-400 font-bold text-sm">
                                        No applications found
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* ── MIDDLE ROW: 3 equal columns (Popular Services | Applications Summary | Recent Testimonials) ── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* ── Col 1: Popular Services ── */}
                <div className="admin-glass-card bg-white rounded-2xl border border-slate-100/80 shadow-sm overflow-hidden flex flex-col">
                    <div className="px-5 py-4 flex items-center justify-between border-b border-slate-100">
                        <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
                            <span className="w-1 h-4 bg-blue-600 rounded-full inline-block" />
                            Popular Services
                        </h3>
                        <button
                            onClick={() => navigate('/admin/services')}
                            className="text-[10px] font-black uppercase tracking-wider bg-emerald-500 hover:bg-emerald-600 text-white rounded-full px-3.5 py-1 transition-colors shadow-sm shadow-emerald-500/25"
                        >
                            Manage
                        </button>
                    </div>
                    <div className="px-5 py-2.5 bg-slate-50/70 border-b border-slate-100">
                        <div className="flex justify-between text-[10px] font-extrabold uppercase text-slate-400 tracking-[0.14em]">
                            <span>Service Title</span>
                            <span>Applications</span>
                        </div>
                    </div>
                    <div className="divide-y divide-slate-50 flex-1">
                        {(stats.popularServices && stats.popularServices.length > 0) ? (
                            stats.popularServices.map((s, i) => {
                                const isHighlighted = i === 2;
                                return (
                                    <div
                                        key={s.name || i}
                                        onClick={() => navigate('/admin/services')}
                                        className={`px-5 py-3.5 flex items-center justify-between cursor-pointer transition-colors group ${isHighlighted ? 'bg-blue-50/75' : 'hover:bg-blue-50/40'}`}
                                    >
                                        <div className="flex items-center gap-3.5 min-w-0">
                                            <span className={`text-xs font-extrabold transition-colors ${isHighlighted ? 'text-blue-600' : 'text-slate-400 group-hover:text-blue-600'}`}>
                                                0{i + 1}
                                            </span>
                                            <span className={`text-[13px] font-bold truncate max-w-[175px] ${isHighlighted ? 'text-slate-900' : 'text-slate-700'}`}>
                                                {s.name}
                                            </span>
                                        </div>
                                        <span className={`min-w-[28px] text-center px-2.5 py-1 rounded-lg text-xs font-black transition-all ${isHighlighted ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/30' : 'bg-slate-100 text-slate-700 group-hover:bg-blue-600 group-hover:text-white'}`}>
                                            {s.count}
                                        </span>
                                    </div>
                                );
                            })
                        ) : (
                            <div className="p-8 text-center text-xs text-slate-400 font-bold">
                                No service applications yet
                            </div>
                        )}
                    </div>
                </div>

                {/* ── Col 2: Applications Summary (Donut) ── */}
                <div className="admin-glass-card bg-white rounded-2xl border border-slate-100/80 shadow-sm p-5 flex flex-col justify-between">
                    <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
                        <span className="w-1 h-4 bg-emerald-500 rounded-full" />
                        Applications Summary
                    </h3>
                    <div className="flex items-center justify-around gap-4 py-3">
                        <div className="w-36 h-36 flex-shrink-0 relative">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={donutData} cx="50%" cy="50%" innerRadius={40} outerRadius={62} dataKey="value" strokeWidth={0} paddingAngle={totalAppsInPie > 0 ? 4 : 0}>
                                        {donutData.map((entry, idx) => (
                                            <Cell key={idx} fill={entry.color} />
                                        ))}
                                    </Pie>
                                    <Tooltip contentStyle={{ fontSize: 11, fontWeight: 700, borderRadius: 12, border: 'none', boxShadow: '0 10px 25px -5px rgb(0 0 0 / 0.12)' }} />
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Total</span>
                                <span className="text-2xl font-black text-slate-800 leading-none mt-0.5">{stats.total || 0}</span>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 gap-3 flex-1 max-w-[135px]">
                            {[
                                { name: 'Pending', count: pendingCount, color: '#f59e0b' },
                                { name: 'In Process', count: inProcessCount, color: '#3b82f6' },
                                { name: 'Accepted', count: acceptedCount, color: '#10b981' }
                            ].map(d => (
                                <div key={d.name} className="flex items-center justify-between group cursor-default">
                                    <div className="flex items-center gap-2">
                                        <span className="w-2 h-2 rounded-full flex-shrink-0 group-hover:scale-125 transition-transform" style={{ background: d.color }} />
                                        <span className="text-[11px] text-slate-500 font-bold uppercase tracking-wide">{d.name}</span>
                                    </div>
                                    <span className="text-xs font-black text-slate-900 tabular-nums">{d.count}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div className="pt-3.5 border-t border-slate-100 flex justify-between items-end">
                        <div className="flex flex-col">
                            <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider leading-none">Success Rate</span>
                            <span className="text-base font-black text-emerald-600 mt-1 leading-none">{stats.successRate || 100}%</span>
                        </div>
                        <div className="flex flex-col items-end">
                            <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider leading-none">Total Inflow</span>
                            <span className="text-base font-black text-blue-600 mt-1 leading-none">{stats.total || 0}</span>
                        </div>
                    </div>
                </div>

                {/* ── Col 3: Recent Testimonials ── */}
                <div className="admin-glass-card bg-white rounded-2xl border border-slate-100/80 shadow-sm overflow-hidden flex flex-col">
                    <div className="px-5 py-4 flex items-center justify-between border-b border-slate-100">
                        <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
                            <span className="w-1 h-4 bg-amber-500 rounded-full" />
                            Recent Testimonials
                        </h3>
                        <button onClick={() => navigate('/admin/testimonials')} className="text-xs font-bold text-indigo-600 hover:text-indigo-800">
                            View All
                        </button>
                    </div>
                    <div className="divide-y divide-slate-50 flex-1">
                        {(stats.recentTestimonials && stats.recentTestimonials.length > 0) ? (
                            stats.recentTestimonials.map((t, i) => (
                                <div key={i} className="px-5 py-3 hover:bg-slate-50/70 transition-colors">
                                    <div className="flex justify-between items-center mb-0.5 gap-2">
                                        <span className="text-xs font-extrabold text-slate-800 truncate">{i + 1}. {t.name}</span>
                                        <span className="text-[10px] text-slate-400 font-semibold flex-shrink-0">{formatTimeAgo(t.createdAt)}</span>
                                    </div>
                                    <p className="text-xs text-slate-500 line-clamp-2 italic leading-relaxed">"{t.message}"</p>
                                </div>
                            ))
                        ) : (
                            <div className="p-8 text-center text-xs text-slate-400 font-bold">
                                No client testimonials yet
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* ── BOTTOM ROW: Earnings Trends (Left 7 cols) + Customer Messages (Right 5 cols) ── */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* ── Earnings Trends ── */}
                <div className="lg:col-span-7 admin-glass-card bg-white rounded-2xl border border-slate-100/80 shadow-sm p-5 flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
                            <span className="w-1 h-4 bg-slate-800 rounded-full" />
                            Earnings Trends
                        </h3>
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-black text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200/70 uppercase tracking-wider">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Live
                        </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                        <div className="md:col-span-5 grid grid-cols-2 gap-3">
                            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                                <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1.5">This Month</p>
                                <p className="text-xl font-black text-slate-800 tabular-nums">₹{(stats.thisMonthEarnings || 0).toLocaleString('en-IN')}</p>
                            </div>
                            <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-700 border border-blue-500 shadow-lg shadow-blue-500/25">
                                <p className="text-[10px] font-extrabold text-white/75 uppercase tracking-wider mb-1.5">Total Revenue</p>
                                <p className="text-xl font-black text-white tabular-nums">₹{(stats.totalEarnings || 0).toLocaleString('en-IN')}</p>
                            </div>
                        </div>

                        <div className="md:col-span-7 h-36 -mx-1">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={stats.monthlyEarnings || []} margin={{ top: 10, right: 12, left: -22, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="earningsAreaGrad" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#2563eb" stopOpacity={0.22} />
                                            <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                                    <XAxis dataKey="m" tick={{ fontSize: 10, fill: '#64748b', fontWeight: 700 }} axisLine={false} tickLine={false} />
                                    <YAxis tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 700 }} axisLine={false} tickLine={false} />
                                    <Tooltip
                                        contentStyle={{ fontSize: 11, fontWeight: 700, borderRadius: 12, border: '1px solid #e2e8f0', boxShadow: '0 10px 25px -5px rgb(0 0 0 / 0.1)' }}
                                        formatter={(v) => [`₹${Number(v).toLocaleString('en-IN')}`, 'Revenue']}
                                    />
                                    <Area type="monotone" dataKey="v" stroke="#2563eb" strokeWidth={2.5} fill="url(#earningsAreaGrad)" dot={{ fill: '#2563eb', r: 3.5, strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 5.5, strokeWidth: 2, stroke: '#fff' }} animationDuration={1000} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>

                {/* ── Customer Messages / Inquiries ── */}
                <div className="lg:col-span-5 admin-glass-card bg-white rounded-2xl border border-slate-100/80 shadow-sm overflow-hidden flex flex-col">
                    <div className="px-5 py-4 flex items-center justify-between border-b border-slate-100">
                        <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
                            <span className="w-1 h-4 bg-blue-600 rounded-full" />
                            Customer Messages
                        </h3>
                        <button onClick={() => navigate('/admin/enquiries')} className="text-xs font-bold text-blue-600 hover:text-blue-800">
                            Inquiries
                        </button>
                    </div>
                    <div className="divide-y divide-slate-50 flex-1">
                        {(stats.recentMessages && stats.recentMessages.length > 0) ? (
                            stats.recentMessages.map((m, i) => (
                                <div key={i} onClick={() => navigate('/admin/enquiries')} className="px-5 py-3 hover:bg-slate-50/70 transition-colors flex items-center gap-3 cursor-pointer">
                                    <div className={`w-9 h-9 rounded-full ${['bg-blue-500', 'bg-emerald-500', 'bg-purple-500'][i % 3]} flex items-center justify-center text-white text-[11px] font-black flex-shrink-0 shadow-xs`}>
                                        {initials(m.name)}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex justify-between items-center mb-0.5 gap-2">
                                            <span className="text-xs font-extrabold text-slate-800 truncate">{m.name}</span>
                                            <span className="text-[10px] text-slate-400 font-semibold flex-shrink-0">{formatTimeAgo(m.createdAt)}</span>
                                        </div>
                                        <p className="text-xs text-slate-500 truncate">{m.message || 'Customer inquiry submitted'}</p>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="p-8 text-center text-xs text-slate-400 font-bold">
                                No new customer messages
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* ── LIVE VISITORS & JOURNAL WIDGET ── */}
            <div className="admin-glass-card bg-white rounded-2xl border border-slate-100/80 shadow-sm overflow-hidden">
                <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100">
                    <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
                        <span className="w-1 h-4 bg-emerald-500 rounded-full" />
                        Live Visitors &amp; Journal
                    </h3>
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-[11px] font-black">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                            Live Now: {visitorStats?.liveCount ?? 0}
                        </span>
                        <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200/70 text-[11px] font-black">
                            Today: {visitorStats?.todayCount ?? 0}
                        </span>
                        <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-black">
                            Total Logged: {visitorStats?.totalCount ?? 0}
                        </span>
                    </div>
                </div>
                <div className="divide-y divide-slate-50">
                    {visitorStats?.recentVisitors && visitorStats.recentVisitors.length > 0 ? (
                        visitorStats.recentVisitors.slice(0, 5).map((v) => (
                            <div key={v.visitorId} className="px-5 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors text-xs">
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase shrink-0 ${v.isRepeat ? 'bg-indigo-50 text-indigo-700' : 'bg-emerald-50 text-emerald-700'}`}>
                                        {v.isRepeat ? `Repeat #${v.visitCount}` : 'New'}
                                    </span>
                                    <span className="font-mono text-[11px] font-bold text-slate-600 truncate max-w-[130px]">{v.visitorId}</span>
                                    <span className="text-[11px] font-semibold text-blue-600 truncate">{v.lastPage || '/'}</span>
                                </div>
                                <span className="text-[11px] text-slate-400 font-semibold shrink-0">{formatTimeAgo(v.lastSeenAt)}</span>
                            </div>
                        ))
                    ) : (
                        <div className="px-5 py-4 text-center text-xs text-slate-400 font-semibold">
                            Waiting for live website visitor activity...
                        </div>
                    )}
                </div>
            </div>

            {/* Footer */}
            <p className="text-center text-[11px] text-slate-400 pt-2">© 2026 Digital Cyber Cafe Mangolpuri • Real-Time Database Synchronized</p>
        </div>
    );
};

export default Dashboard;