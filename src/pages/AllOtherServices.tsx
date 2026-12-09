import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Layers,
  Search,
  Sparkles,
  Loader2,
  X
} from 'lucide-react';
import api from '../api/axios';
import { OtherService, OtherServiceCategoryItem } from '../../types';
import { OtherServiceCard } from '../../components/OtherServiceCard';

export const AllOtherServices: React.FC = () => {
  const navigate = useNavigate();
  const [services, setServices] = useState<OtherService[]>([]);
  const [serviceCategories, setServiceCategories] = useState<OtherServiceCategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTag, setSelectedTag] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    window.scrollTo(0, 0);
    let isMounted = true;
    const fetchAll = async () => {
      try {
        const [res, catRes] = await Promise.all([
          api.get('/other-services'),
          api.get('/other-services/categories').catch(() => null)
        ]);
        if (isMounted && res.data?.success && Array.isArray(res.data.data)) {
          setServices(res.data.data);
        }
        if (isMounted && catRes?.data?.success && Array.isArray(catRes.data.data)) {
          setServiceCategories(catRes.data.data);
        }
      } catch (err) {
        console.error('Error loading other services:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchAll();
    return () => {
      isMounted = false;
    };
  }, []);

  const categories = useMemo(() => {
    const tags = Array.from(
      new Set(services.map((s) => s.categoryTag).filter(Boolean))
    );
    return ['All', ...tags];
  }, [services]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return services.filter((item) => {
      const matchTag = selectedTag === 'All' || item.categoryTag === selectedTag;
      const matchQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.categoryTag.toLowerCase().includes(q);
      return matchTag && matchQuery;
    });
  }, [services, selectedTag, searchQuery]);

  return (
    <div className="relative overflow-hidden min-h-screen bg-gradient-to-b from-slate-50 via-white to-blue-50/40 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900 pt-4 md:pt-6 pb-10 px-4 sm:px-6 lg:px-8 animate-in fade-in duration-500">
      {/* Subtle Ambient Top Blobs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-20 -left-20 w-[420px] h-[240px] rounded-full bg-gradient-to-br from-blue-200/35 via-sky-100/20 to-purple-200/25 dark:from-blue-600/10 dark:via-sky-500/5 dark:to-purple-600/10 blur-3xl" />
        <div className="absolute -top-16 -right-20 w-[420px] h-[240px] rounded-full bg-gradient-to-bl from-pink-200/30 via-amber-100/20 to-orange-100/20 dark:from-pink-600/10 dark:via-amber-500/5 dark:to-orange-500/10 blur-3xl" />
      </div>

      <div className="relative z-10 max-w-[1440px] mx-auto">
        {/* Compact Header Row with Inline Back Button on Desktop */}
        <div className="relative text-center mb-5 md:mb-6">
          <div className="flex justify-start sm:block mb-2 sm:mb-0">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="sm:absolute sm:left-0 sm:top-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/95 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-sky-400 shadow-xs transition-all cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Home
            </button>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-gradient-to-r from-[#2563eb] via-[#a855f7] to-[#ec4899] text-white shadow-md mb-2">
            <Layers className="w-3.5 h-3.5" />
            <span className="text-[11px] font-extrabold tracking-wide">Design, Print &amp; Custom Orders</span>
          </div>

          <h1 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
            All Other{' '}
            <span className="bg-gradient-to-r from-[#2563eb] via-[#a855f7] to-[#ec4899] bg-clip-text text-transparent">
              Services
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-medium mt-1 max-w-2xl mx-auto">
            Order custom Posters, Visiting Cards, ID Cards, Calendars, Photo Framing, Badges, Logos &amp; Online Assistance &mdash; fast turnaround with doorstep or shop pickup.
          </p>
          <div className="w-24 h-[3px] mx-auto mt-2.5 rounded-full bg-gradient-to-r from-blue-500 via-pink-500 to-amber-400" />
        </div>

        {/* Search + Category Pills Bar */}
        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md rounded-2xl border border-slate-200/80 dark:border-white/10 p-3.5 sm:p-4 shadow-sm mb-6 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3.5">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search poster, visiting card, ID card, logo..."
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => {
              const active = selectedTag === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedTag(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold transition-all cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-[#2563eb] to-[#ec4899] text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Services Grid */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 className="w-9 h-9 text-blue-600 animate-spin" />
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
              Loading Other Services...
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-white/10 p-12 text-center max-w-lg mx-auto">
            <Sparkles className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <h3 className="text-lg font-black text-slate-900 dark:text-white">
              No matching service found
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
              Try clearing your search filter or choosing a different category.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedTag('All');
              }}
              className="px-5 py-2.5 rounded-full bg-blue-600 text-white text-xs font-black cursor-pointer hover:bg-blue-700"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 md:gap-6">
            {filtered.map((item) => (
              <OtherServiceCard
                key={item._id || item.id || item.title}
                service={item}
                categories={serviceCategories}
                onOrder={(svc) => navigate(`/other-services/order/${svc._id || svc.id}`)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
