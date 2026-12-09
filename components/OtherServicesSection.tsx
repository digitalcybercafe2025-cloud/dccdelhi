import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Layers,
  Zap,
  Printer,
  ShieldCheck,
  Truck,
  ArrowRight
} from 'lucide-react';
import api from '../src/api/axios';
import { OtherService, OtherServiceCategoryItem } from '../types';
import { OtherServiceCard } from './OtherServiceCard';

export const OtherServicesSection: React.FC = () => {
  const navigate = useNavigate();
  const [otherServices, setOtherServices] = useState<OtherService[]>([]);
  const [categories, setCategories] = useState<OtherServiceCategoryItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let isMounted = true;
    const loadOtherServices = async () => {
      try {
        const [servicesRes, categoriesRes] = await Promise.all([
          api.get('/other-services'),
          api.get('/other-services/categories').catch(() => null)
        ]);
        if (isMounted && servicesRes.data?.success && Array.isArray(servicesRes.data.data)) {
          setOtherServices(servicesRes.data.data.slice(0, 8));
        }
        if (isMounted && categoriesRes?.data?.success && Array.isArray(categoriesRes.data.data)) {
          setCategories(categoriesRes.data.data);
        }
      } catch (err) {
        console.error('Failed to load other services:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    loadOtherServices();
    return () => {
      isMounted = false;
    };
  }, []);

  if (!loading && otherServices.length === 0) {
    return null;
  }

  return (
    <section className="relative overflow-hidden py-7 md:py-9 px-4 sm:px-6 lg:px-8 border-t border-slate-100/80 dark:border-white/5 bg-gradient-to-b from-slate-50/70 via-white to-blue-50/35 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900/80">
      {/* Subtle Ambient Blobs Matching Reference Screenshot */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-16 -left-20 w-[420px] h-[280px] rounded-full bg-gradient-to-br from-sky-200/35 via-blue-100/20 to-purple-200/25 dark:from-blue-600/10 dark:via-sky-500/5 dark:to-purple-600/10 blur-3xl" />
        <div className="absolute -top-12 -right-20 w-[420px] h-[280px] rounded-full bg-gradient-to-bl from-pink-200/30 via-amber-100/20 to-emerald-200/20 dark:from-pink-600/10 dark:via-amber-500/5 dark:to-emerald-500/10 blur-3xl" />
      </div>

      <div className="relative z-10 max-w-[1440px] mx-auto">
        {/* Section Header */}
        <div className="text-center mb-6 md:mb-7">
          {/* Top Gradient Pill with Side Lines */}
          <div className="inline-flex items-center justify-center gap-3 sm:gap-4 mb-2.5">
            <span className="w-8 sm:w-12 h-[1.5px] bg-gradient-to-r from-transparent to-blue-400 rounded-full" />
            <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#2563eb] via-[#a855f7] to-[#ec4899] text-white shadow-[0_6px_18px_-4px_rgba(168,85,247,0.4)]">
              <Layers className="w-3.5 h-3.5" />
              <span className="text-xs font-extrabold tracking-wide">Other Services</span>
            </div>
            <span className="w-8 sm:w-12 h-[1.5px] bg-gradient-to-l from-transparent to-pink-400 rounded-full" />
          </div>

          <h2 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
            Our Other{' '}
            <span className="bg-gradient-to-r from-[#2563eb] via-[#a855f7] to-[#ec4899] bg-clip-text text-transparent">
              Services
            </span>
          </h2>

          <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-400 mt-1.5">
            Design, Print, Create &amp; Order &ndash; All in One Place
          </p>

          {/* Compact Rainbow Underline */}
          <div className="w-28 sm:w-36 h-[3px] mx-auto mt-3 rounded-full bg-gradient-to-r from-blue-500 via-pink-500 to-amber-400" />
        </div>

        {/* 8-Card Grid */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 md:gap-6">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="h-64 md:h-72 rounded-2xl bg-white/80 dark:bg-slate-900/70 border border-slate-100 dark:border-white/5 p-3 animate-pulse flex flex-col gap-3"
              >
                <div className="h-28 md:h-36 rounded-xl bg-slate-100 dark:bg-slate-800" />
                <div className="h-4 w-3/4 rounded bg-slate-100 dark:bg-slate-800" />
                <div className="h-3 w-full rounded bg-slate-100 dark:bg-slate-800" />
                <div className="mt-auto flex items-center justify-between">
                  <div className="h-6 w-16 rounded bg-slate-100 dark:bg-slate-800" />
                  <div className="h-7 w-24 rounded-full bg-slate-100 dark:bg-slate-800" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 md:gap-6">
            {otherServices.map((item) => (
              <OtherServiceCard
                key={item._id || item.id || item.title}
                service={item}
                categories={categories}
                onOrder={(svc) => navigate(`/other-services/order/${svc._id || svc.id}`)}
              />
            ))}
          </div>
        )}

        {/* Bottom Trust Strip + View All Button Row */}
        <div className="mt-8 md:mt-10 flex flex-col xl:flex-row items-stretch xl:items-center gap-4">
          {/* 4-Item Trust Pill Container */}
          <div className="flex-1 bg-white/95 dark:bg-slate-900/90 backdrop-blur-md rounded-2xl xl:rounded-full border border-slate-200/80 dark:border-white/10 shadow-[0_6px_24px_-8px_rgba(15,23,42,0.08)] px-4 py-3.5 sm:px-6 sm:py-3 grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-0 lg:divide-x lg:divide-slate-200/80 dark:lg:divide-white/10">
            <div className="flex items-center gap-3 lg:pr-4">
              <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
                <Zap className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-black text-slate-900 dark:text-white leading-tight truncate">
                  Professional Work
                </p>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                  High-Quality Output
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 lg:px-4">
              <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                <Printer className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-black text-slate-900 dark:text-white leading-tight truncate">
                  Custom Printing
                </p>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                  as per Your Need
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 lg:px-4">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-black text-slate-900 dark:text-white leading-tight truncate">
                  Secure &amp; Reliable
                </p>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                  Trusted Service
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 lg:pl-4">
              <div className="w-9 h-9 rounded-xl bg-pink-50 dark:bg-pink-500/15 text-pink-600 dark:text-pink-400 flex items-center justify-center shrink-0">
                <Truck className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-black text-slate-900 dark:text-white leading-tight truncate">
                  Order from Home
                </p>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                  Give Order Online
                </p>
              </div>
            </div>
          </div>

          {/* Right Gradient CTA Pill Button */}
          <div className="flex justify-center xl:justify-end shrink-0">
            <Link
              to="/other-services"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-gradient-to-r from-[#06b6d4] via-[#2563eb] to-[#ec4899] hover:from-[#0891b2] hover:via-[#1d4ed8] hover:to-[#db2777] text-white font-black text-xs sm:text-sm shadow-[0_10px_28px_-6px_rgba(37,99,235,0.45)] hover:shadow-[0_14px_32px_-6px_rgba(236,72,153,0.48)] transition-all duration-300 hover:scale-[1.03] active:scale-95 group whitespace-nowrap"
            >
              <span>View All Other Services</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};
