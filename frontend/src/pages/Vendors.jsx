import { Search, SlidersHorizontal, X } from '../icons';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from '../router';
import { api } from '../api/client';
import { EmptyState, MasterCard, SkeletonCards, VendorCard } from '../components/Cards';
import { useApp } from '../context/AppContext';

export function DirectoryHeader({ title, subtitle, value, onChange, placeholder, onFilters }) {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm">
      <div>
        <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">{title}</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">{subtitle}</p>
      </div>
      <div className="flex items-center gap-3">
        <div className="relative w-full md:w-auto">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
          <input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 text-sm font-semibold focus:outline-none focus:border-brand-500 w-full md:w-64 bg-transparent text-gray-900 dark:text-white"
          />
        </div>
        <button onClick={onFilters} className="p-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 transition shadow-sm flex items-center gap-2" title="Filter & Sort">
          <SlidersHorizontal className="w-4 h-4 text-brand-500" />
          <span className="text-xs font-bold hidden sm:inline">Filters</span>
        </button>
      </div>
    </div>
  );
}

/** Debounce a value so we don't hit the API on every keystroke. */
export function useDebounced(value, delay = 250) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

export default function Vendors() {
  const [params, setParams] = useSearchParams();
  const { filters, setFilterOpen, showToast } = useApp();
  const [query, setQuery] = useState(params.get('q') || '');
  const [list, setList] = useState(null);
  const [masters, setMasters] = useState([]);
  const q = useDebounced(query);
  const location = params.get('location') || '';
  const date = params.get('date') || '';
  const time = params.get('time') || '';
  // Extra filters from the home search (URL wins over the saved filter panel).
  const maxPrice = params.get('max_price') || filters.maxPrice;
  const sort = params.get('sort') || filters.sort;
  const openNow = params.get('open') === '1';
  const minRating = Number(params.get('rating') || 0);

  useEffect(() => {
    setQuery(params.get('q') || '');
  }, [params]);

  useEffect(() => {
    let alive = true;
    setList(null);
    api
      .get('/api/vendors', { q, location, date, time_window: time, sort, max_price: maxPrice })
      .then((rows) => alive && setList(rows.filter((v) => (!openNow || v.is_open) && v.rating >= minRating)))
      .catch((e) => { showToast(e.message); alive && setList([]); });
    return () => { alive = false; };
  }, [q, location, date, time, sort, maxPrice, openNow, minRating, showToast]);

  // One search box for everything: matching independent masters are shown under
  // the businesses ("plumber" finds AquaFix Plumbing Co. and Ravi the plumber).
  // Category links pass ?masters=<trade> to list that whole trade.
  const masterCategory = params.get('masters') || '';
  useEffect(() => {
    let alive = true;
    if (!q.trim() && !masterCategory) {
      setMasters([]);
      return undefined;
    }
    const query = masterCategory ? { category: masterCategory } : { q };
    api.get('/api/freelancers', query).then((rows) => alive && setMasters(rows)).catch(() => alive && setMasters([]));
    return () => { alive = false; };
  }, [q, masterCategory]);

  const updateQuery = (value) => {
    setQuery(value);
    const next = new URLSearchParams(params);
    value ? next.set('q', value) : next.delete('q');
    setParams(next, { replace: true });
  };

  const chips = [location && `Near ${location}`, date && `On ${date}`, time && time !== 'Any Time' && time, openNow && 'Open now', minRating && `${minRating}+ rating`, params.get('max_price') && `Up to AED ${params.get('max_price')}`].filter(Boolean);

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-28 space-y-8">
      <DirectoryHeader
        title="Salons & Service Businesses"
        subtitle="Salons, spas, studios, garages and more: compare prices and book instantly."
        value={query}
        onChange={updateQuery}
        placeholder="Search salons, services, businesses..."
        onFilters={() => setFilterOpen(true)}
      />

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {chips.map((c) => (
            <span key={c} className="px-3 py-1.5 rounded-full bg-brand-50 dark:bg-brand-950 text-brand-600 dark:text-brand-400 text-xs font-bold">{c}</span>
          ))}
          <button onClick={() => setParams(query ? { q: query } : {})} className="flex items-center gap-1 text-xs font-bold text-gray-500 hover:text-brand-600">
            <X className="w-3.5 h-3.5" /> Clear
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {!list && <SkeletonCards />}
        {list && list.length === 0 && (
          <EmptyState text={masters.length ? 'No businesses match, but independent masters below do.' : 'No businesses match your search yet.'}>
            <Link to="/masters" className="inline-block text-xs font-bold text-brand-600 hover:underline">Browse all independent masters →</Link>
          </EmptyState>
        )}
        {list && list.map((v) => <VendorCard key={v.id} v={v} />)}
      </div>

      {masters.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold text-gray-900 dark:text-white">Independent masters for “{masterCategory || q}”</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">Freelance pros who come to you or work online. Book them directly.</p>
            </div>
            <Link to={masterCategory ? `/masters?category=${encodeURIComponent(masterCategory)}` : `/masters?q=${encodeURIComponent(q)}`} className="shrink-0 text-xs font-bold text-brand-600 hover:underline">See all →</Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {masters.slice(0, 4).map((m) => <MasterCard key={m.id} m={m} />)}
          </div>
        </section>
      )}
    </div>
  );
}
