import React, { useState, useEffect, useRef } from 'react';
import { Routes, Route, useNavigate, useLocation, NavLink } from 'react-router-dom';
import { Sun, Moon, Bell, LogOut, Search, User, Settings, LayoutGrid, Menu, Phone } from 'lucide-react';
import Dashboard from './Dashboard';
import ApplicationsManager from './ApplicationsManager';
import ServicesManager from './ServicesManager';
import PaymentsManager from './PaymentsManager';
import EnquiriesManager from './EnquiriesManager';
import TestimonialsManager from './TestimonialsManager';
import SettingsManager from './SettingsManager';
import DocumentsManager from './DocumentsManager';
import HeroCarouselManager from './HeroCarouselManager';
import LiveNoticesManager from './LiveNoticesManager';
import AboutMeManager from './AboutMeManager';
import NotificationsManager from './NotificationsManager';
import api, { getMediaUrl } from '../../api/axios';

const NAV_ITEMS = [
    { path: '/admin/dashboard', label: 'Dashboard', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
    { path: '/admin/services', label: 'Services', icon: 'M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10' },
    { path: '/admin/applications', label: 'Applications', icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' },
    { path: '/admin/documents', label: 'Documents', icon: 'M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z' },
    { path: '/admin/about-me', label: 'About Me', icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z' },
    { path: '/admin/testimonials', label: 'Testimonials', icon: 'M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z' },
    { path: '/admin/payments', label: 'Payments', icon: 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z' },
    { path: '/admin/hero-carousel', label: 'Hero Carousel', icon: 'M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z' },
    { path: '/admin/live-notices', label: 'Live Notices', icon: 'M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9' },
    { path: '/admin/settings', label: 'Settings', icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z' },
];

// ── SVG Icon Helper ──────────────────────────────────────────────────────────
const Icon: React.FC<{ d: string; size?: number; className?: string }> = ({ d, size = 18, className = '' }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`flex-shrink-0 ${className}`}>
        <path d={d} />
    </svg>
);

const AdminLayout: React.FC = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [adminDarkMode, setAdminDarkMode] = useState(() => localStorage.getItem('mangolpuri_admin_theme') === 'dark');
    const [sidebarCollapsed, setSidebarCollapsed] = useState(() => localStorage.getItem('mangolpuri_admin_sidebar') === 'collapsed');
    const [viewMode, setViewMode] = useState<'grid' | 'list'>(() => (localStorage.getItem('mangolpuri_admin_view_mode') as 'grid' | 'list') || 'list');
    const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);
    const [headerSearch, setHeaderSearch] = useState('');
    const searchInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                searchInputRef.current?.focus();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    const fetchUnreadCount = async () => {
        try {
            const res = await api.get('/notifications/unread');
            setUnreadCount(res.data.data);
        } catch (error) {
            console.error('Failed to fetch unread count');
        }
    };

    useEffect(() => {
        const token = localStorage.getItem('mangolpuri_admin_token');
        if (token) {
            fetchUnreadCount();
            const interval = setInterval(fetchUnreadCount, 30000);
            return () => clearInterval(interval);
        }
    }, []);

    useEffect(() => {
        localStorage.setItem('mangolpuri_admin_sidebar', sidebarCollapsed ? 'collapsed' : 'expanded');
    }, [sidebarCollapsed]);

    useEffect(() => {
        localStorage.setItem('mangolpuri_admin_view_mode', viewMode);
    }, [viewMode]);

    useEffect(() => {
        if (adminDarkMode) {
            document.body.classList.add('admin-dark-mode');
            localStorage.setItem('mangolpuri_admin_theme', 'dark');
        } else {
            document.body.classList.remove('admin-dark-mode');
            localStorage.setItem('mangolpuri_admin_theme', 'light');
        }
    }, [adminDarkMode]);

    const token = localStorage.getItem('mangolpuri_admin_token');
    const [adminRole, setAdminRole] = useState<string>(() => localStorage.getItem('mangolpuri_admin_role') || 'Admin');
    const [adminEmail, setAdminEmail] = useState<string>(() => localStorage.getItem('mangolpuri_admin_email') || 'admin@dcc.in');
    const [adminMobile, setAdminMobile] = useState<string>(() => localStorage.getItem('mangolpuri_admin_phone') || localStorage.getItem('mangolpuri_admin_mobile') || '9911423881');
    const [adminAvatar, setAdminAvatar] = useState<string | null>(() => localStorage.getItem('mangolpuri_admin_avatar'));
    const [avatarLoadError, setAvatarLoadError] = useState(false);
    const [adminDisplayName, setAdminDisplayName] = useState<string>('');
    const profileMenuRef = useRef<HTMLDivElement>(null);
    const adminName = adminDisplayName || (adminEmail.split('@')[0].charAt(0).toUpperCase() + adminEmail.split('@')[0].slice(1));

    useEffect(() => {
        const handleStorage = () => {
            setAdminAvatar(localStorage.getItem('mangolpuri_admin_avatar'));
            setAvatarLoadError(false);
        };
        window.addEventListener('storage', handleStorage);
        return () => window.removeEventListener('storage', handleStorage);
    }, []);

    // Sync live admin profile (avatar, name, role, mobile) from server across all devices
    useEffect(() => {
        if (!token) return;
        let isMounted = true;
        const syncProfile = async () => {
            try {
                const res = await api.get('/admin/profile');
                if (!isMounted || !res.data) return;
                const d = res.data;
                if (d.avatar !== undefined) {
                    setAdminAvatar(d.avatar || null);
                    setAvatarLoadError(false);
                    if (d.avatar) localStorage.setItem('mangolpuri_admin_avatar', d.avatar);
                    else localStorage.removeItem('mangolpuri_admin_avatar');
                }
                if (d.name) setAdminDisplayName(d.name);
                if (d.email) {
                    setAdminEmail(d.email);
                    localStorage.setItem('mangolpuri_admin_email', d.email);
                }
                if (d.role) {
                    setAdminRole(d.role);
                    localStorage.setItem('mangolpuri_admin_role', d.role);
                }
                if (d.mobile) {
                    setAdminMobile(d.mobile);
                    localStorage.setItem('mangolpuri_admin_mobile', d.mobile);
                }
            } catch {
                // Keep cached localStorage values silently if offline
            }
        };
        syncProfile();
        return () => { isMounted = false; };
    }, [token]);

    // Close profile dropdown cleanly when clicking/tapping outside (reliable on tablet & mobile)
    useEffect(() => {
        if (!profileDropdownOpen) return;
        const handleOutside = (e: MouseEvent | TouchEvent) => {
            if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
                setProfileDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleOutside);
        document.addEventListener('touchstart', handleOutside);
        return () => {
            document.removeEventListener('mousedown', handleOutside);
            document.removeEventListener('touchstart', handleOutside);
        };
    }, [profileDropdownOpen]);

    useEffect(() => {
        if (!token) navigate('/admin', { replace: true });
    }, [token, navigate]);

    useEffect(() => {
        if (token && location.pathname === '/admin') {
            navigate('/admin/dashboard', { replace: true });
        }
    }, [token, location.pathname, navigate]);

    const handleLogout = () => {
        localStorage.removeItem('mangolpuri_admin_token');
        localStorage.removeItem('mangolpuri_admin_role');
        localStorage.removeItem('mangolpuri_admin_email');
        navigate('/admin', { replace: true });
    };

    if (!token) return null;

    const currentPage = location.pathname.split('/')[2] || 'dashboard';

    // ── Sidebar ───────────────────────────────────────────────────────────────
    const Sidebar = () => (
        <aside className={`admin-glass-sidebar rounded-3xl flex flex-col h-[calc(100vh-1.5rem)] fixed left-3 top-3 z-40 transition-all duration-300 overflow-hidden ${sidebarCollapsed ? 'w-20' : 'w-56'}`}>
            {/* Subtle decorative wave glow */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-45">
                <svg viewBox="0 0 240 600" fill="none" className="w-full h-full object-cover">
                    <path d="M-40 120 C 60 60, 180 180, 280 90 L 280 600 L -40 600 Z" fill="url(#sidebarWave1)" />
                    <path d="M-40 340 C 80 270, 160 410, 280 320 L 280 600 L -40 600 Z" fill="url(#sidebarWave2)" />
                    <defs>
                        <linearGradient id="sidebarWave1" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
                            <stop offset="100%" stopColor="#93c5fd" stopOpacity="0.12" />
                        </linearGradient>
                        <linearGradient id="sidebarWave2" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.35" />
                            <stop offset="100%" stopColor="#bfdbfe" stopOpacity="0.15" />
                        </linearGradient>
                    </defs>
                </svg>
            </div>

            {/* Logo Area */}
            <div className={`relative z-10 px-4 pt-5 pb-4 flex items-center ${sidebarCollapsed ? 'justify-center' : 'justify-start gap-3'}`}>
                <button
                    onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                    className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center flex-shrink-0 shadow-md shadow-blue-500/30 hover:brightness-110 transition-all focus:outline-none"
                    title="Toggle Sidebar"
                >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" />
                        <rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" />
                    </svg>
                </button>
                {!sidebarCollapsed && (
                    <div className="min-w-0">
                        <p className={`text-sm font-extrabold leading-tight truncate ${adminDarkMode ? 'text-white' : 'text-slate-800'}`}>Digital Cyber Cafe</p>
                        <p className={`text-[11px] font-medium leading-tight ${adminDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Admin Panel</p>
                    </div>
                )}
            </div>

            {/* Nav */}
            <nav className={`relative z-10 flex-1 ${sidebarCollapsed ? 'py-2 px-2.5' : 'py-2 px-3'} space-y-1 overflow-y-auto overflow-x-hidden`}>
                {NAV_ITEMS.map(item => (
                    <NavLink
                        key={item.path}
                        to={item.path}
                        onClick={() => setMobileOpen(false)}
                        className={({ isActive }) =>
                            `flex items-center gap-3 py-2.5 rounded-xl transition-all text-[13px] font-semibold ${isActive
                                ? 'bg-gradient-to-r from-blue-600 via-blue-500 to-blue-400 text-white shadow-[0_6px_16px_-3px_rgba(37,99,235,0.48)]'
                                : adminDarkMode
                                    ? 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                                    : 'text-slate-700 hover:text-blue-700 hover:bg-white/60'
                            } ${sidebarCollapsed ? 'justify-center px-0' : 'px-3.5'}`
                        }
                        title={sidebarCollapsed ? item.label : undefined}
                    >
                        <Icon d={item.icon} size={17} />
                        {!sidebarCollapsed && (
                            <span className="whitespace-nowrap flex-1 flex items-center justify-between">
                                <span>{item.label}</span>
                                {item.path === '/admin/live-notices' && (
                                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 flex-shrink-0" />
                                )}
                            </span>
                        )}
                    </NavLink>
                ))}
            </nav>

            {/* Bottom Admin Account Card */}
            <div className="relative z-10 p-3">
                <div
                    onClick={() => navigate('/admin/settings')}
                    className={`cursor-pointer rounded-2xl p-2.5 flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-2.5'} transition-all ${adminDarkMode ? 'bg-slate-800/75 border border-slate-700/70 hover:bg-slate-800' : 'bg-white/65 border border-white/80 hover:bg-white/85 shadow-sm'}`}
                    title="Admin Account Settings"
                >
                    <div className="relative flex-shrink-0">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-xs font-black shadow-sm">
                            DC
                        </div>
                        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full ring-2 ring-white" />
                    </div>
                    {!sidebarCollapsed && (
                        <div className="min-w-0">
                            <p className={`text-xs font-bold truncate leading-tight ${adminDarkMode ? 'text-white' : 'text-slate-800'}`}>Digital Cyber Cafe</p>
                            <p className={`text-[10px] font-medium truncate leading-tight ${adminDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Admin Account</p>
                        </div>
                    )}
                </div>
            </div>
        </aside>
    );

    return (
        <div className="flex h-screen admin-canvas-bg overflow-hidden transition-colors duration-300">
            {/* Desktop Sidebar */}
            <div className="hidden md:block">
                <Sidebar />
            </div>

            {/* Mobile sidebar overlay */}
            {mobileOpen && (
                <div className="md:hidden fixed inset-0 z-50 flex">
                    <div className="fixed inset-0 bg-black/40 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
                    <div className="relative z-50"><Sidebar /></div>
                </div>
            )}

            {/* Main */}
            <div className={`flex-1 flex flex-col overflow-hidden transition-all duration-300 ${sidebarCollapsed ? 'md:ml-[5.75rem]' : 'md:ml-[15rem]'}`}>
                {/* ── TOP NAVBAR (matches screenshot) ── */}
                <header className={`admin-header-bar relative z-30 bg-white/90 backdrop-blur-md border border-white/80 rounded-2xl mx-4 mt-3 mb-1 px-4 py-2 flex items-center justify-between flex-shrink-0 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)] transition-all`}>
                    {/* Left: Hamburger + Digital Cyber Cafe + Admin pill + Phone */}
                    <div className="flex items-center gap-3 min-w-0">
                        <button
                            className={`p-1.5 rounded-xl transition-colors ${adminDarkMode ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-100 text-slate-600'}`}
                            onClick={() => {
                                if (window.innerWidth < 768) setMobileOpen(!mobileOpen);
                                else setSidebarCollapsed(!sidebarCollapsed);
                            }}
                            title="Toggle Menu"
                        >
                            <Menu size={18} />
                        </button>

                        <div className="flex items-center gap-2.5 min-w-0">
                            <span className={`font-extrabold text-sm sm:text-base leading-none truncate ${adminDarkMode ? 'text-white' : 'text-slate-800'}`}>
                                Digital Cyber Cafe
                            </span>
                            <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full hidden sm:inline-flex items-center ${adminDarkMode ? 'bg-indigo-950 text-indigo-300' : 'bg-indigo-50 text-indigo-600'}`}>
                                {adminRole}
                            </span>
                            <span className={`hidden sm:inline-block h-4 w-px ${adminDarkMode ? 'bg-slate-700' : 'bg-slate-200'}`} />
                            <span className="text-xs font-bold hidden md:inline-flex items-center gap-1.5 text-blue-600">
                                <Phone size={13} className="fill-blue-600 text-blue-600" />
                                {adminMobile}
                            </span>
                        </div>
                    </div>

                    {/* Right: Search Bar + Theme Toggle + Bell + DC Avatar */}
                    <div className="flex items-center gap-2 sm:gap-2.5">
                        {/* Search Input */}
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                if (headerSearch.trim()) {
                                    navigate(`/admin/applications?search=${encodeURIComponent(headerSearch.trim())}`);
                                }
                            }}
                            className={`hidden lg:flex items-center gap-2 rounded-full px-3.5 py-1.5 w-64 border transition-all ${adminDarkMode ? 'bg-slate-800/80 border-slate-700 text-slate-200' : 'bg-slate-100/80 border-slate-200/70 text-slate-700 focus-within:bg-white focus-within:border-blue-300 focus-within:shadow-xs'}`}
                        >
                            <Search size={14} className="text-slate-400 flex-shrink-0" />
                            <input
                                ref={searchInputRef}
                                type="text"
                                value={headerSearch}
                                onChange={(e) => setHeaderSearch(e.target.value)}
                                placeholder="Search applications, services..."
                                className="bg-transparent text-xs font-medium outline-none w-full placeholder:text-slate-400"
                            />
                            <kbd className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md border flex-shrink-0 ${adminDarkMode ? 'bg-slate-700 border-slate-600 text-slate-300' : 'bg-white border-slate-200 text-slate-500'}`}>
                                Ctrl+K
                            </kbd>
                        </form>

                        {/* Theme Toggle */}
                        <button
                            onClick={() => setAdminDarkMode(!adminDarkMode)}
                            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all active:scale-90 ${adminDarkMode ? 'hover:bg-slate-800 text-amber-400' : 'hover:bg-slate-100 text-slate-600'}`}
                            title={adminDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
                        >
                            {adminDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                        </button>

                        {/* Notification Bell */}
                        <button
                            onClick={() => navigate('/admin/notifications')}
                            className={`w-9 h-9 rounded-xl flex items-center justify-center relative transition-all active:scale-90 ${adminDarkMode ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-100 text-slate-600'}`}
                            title="Notifications"
                        >
                            <Bell className="w-5 h-5" />
                            {unreadCount > 0 ? (
                                <span className="absolute top-1.5 right-1.5 min-w-[14px] h-[14px] px-1 bg-rose-500 rounded-full border border-white text-[8px] font-black text-white flex items-center justify-center leading-none">
                                    {unreadCount}
                                </span>
                            ) : (
                                <span className="absolute top-2 right-2 w-2 h-2 bg-rose-500 rounded-full ring-2 ring-white" />
                            )}
                        </button>

                        {/* Admin Avatar Dropdown */}
                        <div className="relative z-40" ref={profileMenuRef}>
                            <button
                                type="button"
                                onClick={() => setProfileDropdownOpen(prev => !prev)}
                                className="relative flex items-center p-0.5 rounded-full transition-all focus:outline-none cursor-pointer"
                            >
                                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-xs font-black overflow-hidden shadow-sm ring-2 ring-white">
                                    {adminAvatar && !avatarLoadError ? (
                                        <img
                                            src={getMediaUrl(adminAvatar)}
                                            alt="Avatar"
                                            className="w-full h-full object-cover"
                                            onError={() => setAvatarLoadError(true)}
                                        />
                                    ) : (
                                        'DC'
                                    )}
                                </div>
                                <span className="absolute bottom-0.5 right-0.5 w-2.5 h-2.5 bg-emerald-500 rounded-full ring-2 ring-white" />
                            </button>

                            {profileDropdownOpen && (
                                <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-900 rounded-xl shadow-[0_16px_48px_-10px_rgba(15,23,42,0.28)] border border-slate-100 dark:border-slate-700 overflow-hidden z-[60] py-1 origin-top-right animate-in fade-in zoom-in-95 duration-200">
                                    <div className="px-4 py-3 border-b border-slate-50 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
                                        <p className="text-sm font-black text-slate-800 dark:text-white capitalize truncate">{adminName}</p>
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-0.5 truncate">{adminRole}</p>
                                    </div>
                                    <button type="button" onClick={() => { setProfileDropdownOpen(false); navigate('/admin/settings'); }} className="w-full text-left px-4 py-2.5 text-[11px] font-bold text-slate-600 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-blue-600 transition-colors flex items-center gap-2.5 cursor-pointer">
                                        <User size={14} className="opacity-70" /> View Profile
                                    </button>
                                    <button type="button" onClick={() => { setProfileDropdownOpen(false); navigate('/admin/settings'); }} className="w-full text-left px-4 py-2.5 text-[11px] font-bold text-slate-600 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-blue-600 transition-colors flex items-center gap-2.5 cursor-pointer">
                                        <Settings size={14} className="opacity-70" /> Update Profile
                                    </button>
                                    <button type="button" onClick={() => { setProfileDropdownOpen(false); navigate('/admin/settings'); }} className="w-full text-left px-4 py-2.5 text-[11px] font-bold text-slate-600 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-blue-600 transition-colors flex items-center gap-2.5 cursor-pointer">
                                        <LayoutGrid size={14} className="opacity-70" /> Change Password
                                    </button>
                                    <div className="border-t border-slate-50 dark:border-slate-800 my-1" />
                                    <button type="button" onClick={() => { setProfileDropdownOpen(false); handleLogout(); }} className="w-full text-left px-4 py-2.5 text-[11px] font-bold text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors flex items-center gap-2.5 cursor-pointer">
                                        <LogOut size={14} className="opacity-70" /> Logout
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </header>

                {/* Page content */}
                <main className="flex-1 overflow-y-auto p-5">
                    <Routes>
                        <Route path="dashboard" element={<Dashboard />} />
                        <Route path="applications" element={<ApplicationsManager />} />
                        <Route path="services" element={<ServicesManager />} />
                        <Route path="documents" element={<DocumentsManager viewMode={viewMode} />} />
                        <Route path="payments" element={<PaymentsManager />} />
                        <Route path="enquiries" element={<EnquiriesManager />} />
                        <Route path="testimonials" element={<TestimonialsManager />} />
                        <Route path="about-me" element={<AboutMeManager />} />
                        <Route path="hero-carousel" element={<HeroCarouselManager viewMode={viewMode} />} />
                        <Route path="live-notices" element={<LiveNoticesManager />} />
                        <Route path="notifications" element={<NotificationsManager />} />
                        <Route path="settings" element={<SettingsManager />} />
                    </Routes>
                </main>
            </div>
        </div>
    );
};

export default AdminLayout;
