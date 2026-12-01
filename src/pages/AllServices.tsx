import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ServiceCard, ServiceCardHoverEffect } from '../../components/ServiceCard';
import { Service } from '../../types';
import { SERVICES } from '../../constants';
import api from '../api/axios';
import { Loader2, Layers } from 'lucide-react';

let cachedAllServices: Service[] | null = null;
let cachedAllServicesHover: ServiceCardHoverEffect | null = null;

export const AllServices: React.FC = () => {
    const navigate = useNavigate();
    const [services, setServices] = useState<Service[]>(() => cachedAllServices || SERVICES);
    const [hoverEffect, setHoverEffect] = useState<ServiceCardHoverEffect>(() => cachedAllServicesHover || 'lift-glow');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        let isMounted = true;
        const fetchServices = async () => {
            try {
                const [svcRes, settingsRes] = await Promise.allSettled([
                    api.get('/services'),
                    api.get('/settings')
                ]);
                if (svcRes.status === 'fulfilled' && svcRes.value.data?.success && Array.isArray(svcRes.value.data.data) && svcRes.value.data.data.length > 0) {
                    cachedAllServices = svcRes.value.data.data;
                    if (isMounted) setServices(svcRes.value.data.data);
                }
                if (settingsRes.status === 'fulfilled' && settingsRes.value.data?.data?.serviceCardHoverEffect) {
                    const eff = settingsRes.value.data.data.serviceCardHoverEffect as ServiceCardHoverEffect;
                    cachedAllServicesHover = eff;
                    if (isMounted) setHoverEffect(eff);
                }
            } catch (err) {
                console.warn("Failed to fetch dynamic services, using fallback", err);
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        fetchServices();
        return () => { isMounted = false; };
    }, []);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center transition-colors duration-500" style={{ backgroundColor: 'var(--app-bg)' }}>
                <Loader2 className="w-10 h-10 animate-spin text-brand dark:text-emerald-500" />
            </div>
        );
    }

    if (error && services.length === 0) {
        return (
            <div className="min-h-screen flex items-center justify-center transition-colors duration-500" style={{ backgroundColor: 'var(--app-bg)' }}>
                <div className="text-center">
                    <p className="text-red-500 font-bold mb-4">{error}</p>
                    <button
                        onClick={() => window.location.reload()}
                        className="px-6 py-2 bg-brand dark:bg-emerald-600 text-white rounded-xl font-bold hover:opacity-90 transition-opacity"
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="relative min-h-screen overflow-hidden transition-colors duration-500 pt-8 md:pt-11 pb-14 px-4 sm:px-6 lg:px-8" style={{ backgroundColor: 'var(--app-bg)' }}>
            {/* Ambient Pastel Wavy Gradient Background (Matching Home Services Section) */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
                <div className="absolute -top-24 -left-24 w-[500px] h-[360px] rounded-full bg-gradient-to-br from-blue-300/35 via-sky-200/25 to-purple-200/25 dark:from-blue-600/15 dark:via-sky-500/10 dark:to-purple-600/10 blur-3xl" />
                <div className="absolute -top-20 -right-24 w-[500px] h-[360px] rounded-full bg-gradient-to-bl from-rose-200/35 via-amber-200/25 to-orange-200/20 dark:from-rose-600/10 dark:via-amber-500/10 dark:to-orange-500/10 blur-3xl" />
                <div className="absolute bottom-10 left-1/3 w-[520px] h-[280px] rounded-full bg-gradient-to-r from-sky-200/20 via-indigo-200/15 to-amber-200/20 dark:from-sky-500/10 dark:via-indigo-500/10 dark:to-amber-500/10 blur-3xl" />
                <svg
                    viewBox="0 0 1440 220"
                    fill="none"
                    preserveAspectRatio="none"
                    className="absolute top-0 left-0 w-full h-44 md:h-56 opacity-55 dark:opacity-20"
                    aria-hidden="true"
                >
                    <defs>
                        <linearGradient id="dcc-all-svc-wave" x1="0" y1="0" x2="1440" y2="120" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#93c5fd" stopOpacity="0.45" />
                            <stop offset="35%" stopColor="#c4b5fd" stopOpacity="0.25" />
                            <stop offset="68%" stopColor="#fdba74" stopOpacity="0.3" />
                            <stop offset="100%" stopColor="#fda4af" stopOpacity="0.45" />
                        </linearGradient>
                    </defs>
                    <path
                        d="M-40 60 C240 160, 460 -20, 760 80 C1040 175, 1240 15, 1480 90 L1480 0 L-40 0 Z"
                        fill="url(#dcc-all-svc-wave)"
                    />
                </svg>
            </div>

            <div className="relative z-10 max-w-[1440px] mx-auto">
                {/* Brand-Themed Header Matching Home "Our Services" */}
                <div className="text-center mb-8 md:mb-10">
                    <div className="inline-flex items-center justify-center gap-3 sm:gap-4">
                        <span className="w-8 sm:w-12 h-[1.5px] bg-gradient-to-r from-transparent to-amber-400 rounded-full" />
                        <div className="inline-flex items-center gap-2">
                            <Layers className="w-5 h-5 sm:w-6 sm:h-6 text-[#1d64f2] dark:text-sky-400" />
                            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-[#031338] dark:text-white leading-none">
                                All <span className="text-[#1d64f2] dark:text-sky-400">Services</span>
                            </h2>
                        </div>
                        <span className="w-8 sm:w-12 h-[1.5px] bg-gradient-to-l from-transparent to-amber-400 rounded-full" />
                    </div>
                    <p className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 mt-2 max-w-2xl mx-auto">
                        Browse our complete catalog of Government, Academic &amp; Digital Services Online.
                    </p>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 md:gap-6">
                    {services.map((service) => (
                        <ServiceCard
                            key={service.id || (service as any)._id}
                            service={service}
                            hoverEffect={hoverEffect}
                            onApply={() => navigate(`/apply/${service.id || (service as any)._id}`)}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
};
