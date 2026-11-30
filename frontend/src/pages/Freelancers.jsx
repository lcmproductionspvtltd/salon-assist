import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { EmptyState, MasterCard, SkeletonCards } from '../components/Cards';
import { useApp } from '../context/AppContext';
import { DirectoryHeader, useDebounced } from './Vendors';

export default function Freelancers() {
  const [params] = useSearchParams();
  const { filters, setFilterOpen, showToast } = useApp();
  const [query, setQuery] = useState(params.get('q') || '');
  const [list, setList] = useState(null);
  const q = useDebounced(query);

  useEffect(() => {
    let alive = true;
    api
      .get('/api/freelancers', { q, place: filters.place, gender: filters.gender, sort: filters.sort, max_price: filters.maxPrice })
      .then((rows) => alive && setList(rows))
      .catch((e) => { showToast(e.message); alive && setList([]); });
    return () => { alive = false; };
  }, [q, filters, showToast]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-28 space-y-8">
      <DirectoryHeader
        title="The Best Masters Directory"
        subtitle="Browse independent freelance experts available for direct booking & service orders."
        value={query}
        onChange={setQuery}
        placeholder="Search master name..."
        onFilters={() => setFilterOpen(true)}
      />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {!list && <SkeletonCards count={4} className="h-96" />}
        {list && list.length === 0 && <EmptyState text="No masters match these filters." />}
        {list && list.map((m) => <MasterCard key={m.id} m={m} />)}
      </div>
    </div>
  );
}
