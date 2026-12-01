import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Hero } from '../../components/Hero';
import { ServiceCard, ServiceCardHoverEffect } from '../../components/ServiceCard';
import { TestimonialSection, TestimonialDisplaySettings, TestimonialSummaryStats } from '../../components/TestimonialSection';
import { ChevronRight, Layers } from 'lucide-react';
import { Service, Message, Testimonial } from '../../types';
import { SERVICES, MESSAGES, TESTIMONIALS } from '../../constants';

import { Link } from 'react-router-dom';
import api from '../api/axios';

// In-memory persistent cache across route transitions
const cachedHomeData: {
    services: Service[] | null;
    messages: any[] | null;
    slides: any[] | null;
    testimonials: Testimonial[] | null;
    testimonialSettings: TestimonialDisplaySettings | null;
    summaryStats: TestimonialSummaryStats | null;
    serviceHoverEffect: ServiceCardHoverEffect | null;
} = {
    services: null,
    messages: null,
    slides: null,
    testimonials: null,
    testimonialSettings: null,
    summaryStats: null,
    serviceHoverEffect: null,
};

export const Home: React.FC = () => {
    const navigate = useNavigate();
    const [services, setServices] = useState<Service[]>(() => cachedHomeData.services || SERVICES.slice(0, 8));
    const [messages, setMessages] = useState<any[]>(() => cachedHomeData.messages || MESSAGES);
    const [slides, setSlides] = useState<any[]>(() => cachedHomeData.slides || []);
    const [testimonials, setTestimonials] = useState<Testimonial[]>(() => cachedHomeData.testimonials || TESTIMONIALS);
    const [testimonialSettings, setTestimonialSettings] = useState<TestimonialDisplaySettings | undefined>(() => cachedHomeData.testimonialSettings || undefined);
    const [summaryStats, setSummaryStats] = useState<TestimonialSummaryStats | undefined>(() => cachedHomeData.summaryStats || undefined);
    const [serviceHoverEffect, setServiceHoverEffect] = useState<ServiceCardHoverEffect>(() => cachedHomeData.serviceHoverEffect || 'lift-glow');

    useEffect(() => {
        let isMounted = true;
        const fetchHomeData = async () => {
            try {
                const [svcRes, testRes, slideRes, noticeRes, settingsRes, statsRes] = await Promise.allSettled([
                    api.get('/services'),
                    api.get('/testimonials'),
                    api.get('/hero/slides/active'),
                    api.get('/hero/notices/active'),
                    api.get('/settings'),
                    api.get('/stats/public')
                ]);

                if (svcRes.status === 'fulfilled' && svcRes.value?.data?.success && Array.isArray(svcRes.value.data.data) && svcRes.value.data.data.length > 0) {
                    const svcList = svcRes.value.data.data.slice(0, 8);
                    cachedHomeData.services = svcList;
                    if (isMounted) setServices(svcList);
                }

                if (testRes.status === 'fulfilled' && testRes.value?.data?.success && Array.isArray(testRes.value.data.data) && testRes.value.data.data.length > 0) {
                    const mapped = testRes.value.data.data.map((t: any) => ({
                        id: t._id,
                        name: t.name || 'Customer',
                        comment: t.message || '',
                        rating: t.rating || 5,
                        designation: t.role || 'Citizen',
                        photo_url: t.image || '',
                        status: t.active !== false,
                        display_order: t.order || 0
                    }));
                    if (mapped.length > 0) {
                        cachedHomeData.testimonials = mapped;
                        if (isMounted) setTestimonials(mapped);
                    }
                }

                if (slideRes.status === 'fulfilled' && slideRes.value?.data?.success && Array.isArray(slideRes.value.data.data) && slideRes.value.data.data.length > 0) {
                    cachedHomeData.slides = slideRes.value.data.data;
                    if (isMounted) setSlides(slideRes.value.data.data);
                }
                if (noticeRes.status === 'fulfilled' && noticeRes.value?.data?.success && Array.isArray(noticeRes.value.data.data) && noticeRes.value.data.data.length > 0) {
                    cachedHomeData.messages = noticeRes.value.data.data;
                    if (isMounted) setMessages(noticeRes.value.data.data);
                }
                if (settingsRes.status === 'fulfilled' && settingsRes.value?.data?.data) {
                    const s = settingsRes.value.data.data;
                    const tSet: TestimonialDisplaySettings = {
                        autoplay: s.testimonialAutoplay !== undefined ? s.testimonialAutoplay : true,
                        interval: s.testimonialInterval || 5,
                        minRating: s.testimonialMinRating || 1,
                        showAvatar: s.testimonialShowAvatar !== undefined ? s.testimonialShowAvatar : true,
                        cardsDesktop: s.testimonialCardsDesktop || 8,
                        animation: s.testimonialAnimation || 'fade-pop',
                        animationSpeed: s.testimonialAnimationSpeed || 'normal',
                        stagger: s.testimonialStagger !== undefined ? s.testimonialStagger : true
                    };
                    cachedHomeData.testimonialSettings = tSet;
                    if (isMounted) setTestimonialSettings(tSet);
                    const svcHover = (s.serviceCardHoverEffect || 'lift-glow') as ServiceCardHoverEffect;
                    cachedHomeData.serviceHoverEffect = svcHover;
                    if (isMounted) setServiceHoverEffect(svcHover);
                }
                if (statsRes.status === 'fulfilled' && statsRes.value?.data?.data) {
                    const d = statsRes.value.data.data;
                    const sStats: TestimonialSummaryStats = {
                        happyCustomers: d.display?.happyCustomers ?? d.actual?.happyCustomers,
                        avgRating: d.display?.avgRating ?? d.actual?.avgRating,
                        servicesCompleted: d.actual?.applicationsCount
                    };
                    cachedHomeData.summaryStats = sStats;
                    if (isMounted) setSummaryStats(sStats);
                }
            } catch (error) {
                console.error("Failed to fetch home data", error);
            }
        };

        fetchHomeData();
        return () => { isMounted = false; };
    }, []);

    return (
        <div className="animate-in fade-in duration-1000">
            <Hero messages={messages} slides={slides} />
            <section className="relative overflow-hidden py-10 md:py-14 px-4 sm:px-6 lg:px-8">
                {/* Ambient Pastel Wavy Gradient Background (Matching Screenshot) */}
                <div className="pointer-events-none absolute inset-0 overflow-hidden">
                    <div className="absolute -top-24 -left-24 w-[480px] h-[340px] rounded-full bg-gradient-to-br from-blue-300/35 via-sky-200/25 to-purple-200/25 dark:from-blue-600/15 dark:via-sky-500/10 dark:to-purple-600/10 blur-3xl" />
                    <div className="absolute -top-20 -right-24 w-[480px] h-[340px] rounded-full bg-gradient-to-bl from-rose-200/35 via-amber-200/25 to-orange-200/20 dark:from-rose-600/10 dark:via-amber-500/10 dark:to-orange-500/10 blur-3xl" />
                    <div className="absolute -bottom-24 left-1/4 w-[520px] h-[260px] rounded-full bg-gradient-to-r from-sky-200/20 via-indigo-200/15 to-amber-200/20 dark:from-sky-500/10 dark:via-indigo-500/10 dark:to-amber-500/10 blur-3xl" />
                    <svg
                        viewBox="0 0 1440 220"
                        fill="none"
                        preserveAspectRatio="none"
                        className="absolute top-0 left-0 w-full h-40 md:h-52 opacity-55 dark:opacity-20"
                        aria-hidden="true"
                    >
                        <defs>
                            <linearGradient id="dcc-svc-wave-1" x1="0" y1="0" x2="1440" y2="120" gradientUnits="userSpaceOnUse">
                                <stop offset="0%" stopColor="#93c5fd" stopOpacity="0.45" />
                                <stop offset="35%" stopColor="#c4b5fd" stopOpacity="0.25" />
                                <stop offset="68%" stopColor="#fdba74" stopOpacity="0.3" />
                                <stop offset="100%" stopColor="#fda4af" stopOpacity="0.45" />
                            </linearGradient>
                        </defs>
                        <path
                            d="M-40 60 C240 160, 460 -20, 760 80 C1040 175, 1240 15, 1480 90 L1480 0 L-40 0 Z"
                            fill="url(#dcc-svc-wave-1)"
                        />
                    </svg>
                </div>

                <div className="relative z-10 max-w-[1440px] mx-auto">
                    {/* Section Header Matching Screenshot */}
                    <div className="text-center mb-7 md:mb-10">
                        <div className="inline-flex items-center justify-center gap-3 sm:gap-4">
                            <span className="w-8 sm:w-12 h-[1.5px] bg-gradient-to-r from-transparent to-amber-400 rounded-full" />
                            <div className="inline-flex items-center gap-2">
                                <Layers className="w-5 h-5 sm:w-6 sm:h-6 text-[#1d64f2] dark:text-sky-400" />
                                <h2 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-slate-900 dark:text-white leading-none">
                                    Our <span className="text-[#1d64f2] dark:text-sky-400">Services</span>
                                </h2>
                            </div>
                            <span className="w-8 sm:w-12 h-[1.5px] bg-gradient-to-l from-transparent to-amber-400 rounded-full" />
                        </div>
                        <p className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 mt-2">
                            Apply for Various Government &amp; Digital Services Online
                        </p>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 md:gap-6">
                        {services.map((service) => (
                            <ServiceCard
                                key={service.id || (service as any)._id}
                                service={service}
                                hoverEffect={serviceHoverEffect}
                                onApply={() => navigate(`/apply/${service.id || (service as any)._id}`)}
                            />
                        ))}
                    </div>

                    {/* Gradient-Bordered Show More Services Pill Button */}
                    <div className="mt-8 md:mt-10 flex justify-center">
                        <Link
                            to="/services"
                            className="inline-flex rounded-full p-[1.5px] bg-gradient-to-r from-blue-500 via-purple-500 to-amber-500 shadow-[0_6px_22px_-6px_rgba(59,130,246,0.28)] hover:shadow-[0_10px_28px_-4px_rgba(59,130,246,0.38)] transition-all duration-300 hover:scale-[1.03] active:scale-95 group"
                        >
                            <span className="inline-flex items-center gap-2 px-6 md:px-8 py-2.5 md:py-3 rounded-full bg-white dark:bg-slate-900 font-black text-xs md:text-sm text-slate-800 dark:text-white">
                                <span>Show More Services</span>
                                <ChevronRight className="w-4 h-4 text-blue-600 dark:text-sky-400 group-hover:translate-x-0.5 transition-transform" />
                            </span>
                        </Link>
                    </div>
                </div>
            </section>

            <TestimonialSection
                testimonials={testimonials}
                settings={testimonialSettings}
                summaryStats={summaryStats}
            />
        </div>
    );
};
