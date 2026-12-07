import { useEffect, useState } from 'react';
import { useSearchParams } from '../router';
import { MASTER_CATEGORIES } from '../lib/utils';
import { api } from '../api/client';
import { EmptyState, MasterCard, SkeletonCards } from '../components/Cards';
import { useApp } from '../context/AppContext';
import { DirectoryHeader, useDebounced } from './Vendors';

export default function Freelancers() {
  const [params, setParams] = useSearchParams();
  const category = params.get('category') || '';
  const { filters, setFilterOpen, showToast } = useApp();
  const [query, setQuery] = useState(params.get('q') || '');
  const [list, setList] = useState(null);
  const q = useDebounced(query);

  const qParam = params.get('q') || '';
  const placeParam = params.get('place') || '';
  const minRating = Number(params.get('rating') || 0);
  useEffect(() => {
    setQuery(qParam);
  }, [qParam]);

  const pickCategory = (value) => {
    const next = new URLSearchParams(params);
    value ? next.set('category', value) : next.delete('category');
    setParams(next, { replace: true });
  };

  useEffect(() => {
    let alive = true;
    api
      .get('/api/freelancers', { q, category, place: placeParam || filters.place, gender: filters.gender, sort: params.get('sort') || filters.sort, max_price: params.get('max_price') || filters.maxPrice })
      .then((rows) => alive && setList(rows.filter((m) => m.rating >= minRating)))
      .catch((e) => { showToast(e.message); alive && setList([]); });
    return () => { alive = false; };
  }, [q, category, filters, placeParam, minRating, params, showToast]);

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-28 space-y-8">
      <DirectoryHeader
        title="The Best Masters"
        subtitle="Independent freelance pros for any job: stylists, barbers, plumbers, electricians, mechanics, cleaners. Book them directly."
        value={query}
        onChange={setQuery}
        placeholder="Search plumber, barber, mechanic..."
        onFilters={() => setFilterOpen(true)}
      />
      <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar pb-2">
        {MASTER_CATEGORIES.map((c) => (
          <button
            key={c.value || 'all'}
            onClick={() => pickCategory(c.value)}
            className={`px-5 py-2.5 rounded-2xl text-xs shrink-0 ${
              category === c.value
                ? 'bg-gradient-to-r from-brand-600 to-accent-600 text-white shadow-md font-extrabold'
                : 'bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 font-bold'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {!list && <SkeletonCards count={4} className="h-96" />}
        {list && list.length === 0 && <EmptyState text="No masters match these filters." />}
        {list && list.map((m) => <MasterCard key={m.id} m={m} />)}
      </div>
    </div>
  );
}
