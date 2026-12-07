import { ChevronDown, Search } from '../icons';
import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { EmptyState, ProductCard, SkeletonCards } from '../components/Cards';
import { useApp } from '../context/AppContext';
import { PRODUCT_CATEGORIES } from '../lib/utils';
import { useDebounced } from './Vendors';

const ACTIVE = 'bg-gradient-to-r from-brand-600 to-accent-600 text-white shadow-md font-extrabold';
const IDLE = 'bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 font-bold';

export default function Products() {
  const { showToast } = useApp();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('featured');
  const [category, setCategory] = useState('all');
  const [list, setList] = useState(null);
  const q = useDebounced(query);

  useEffect(() => {
    let alive = true;
    api
      .get('/api/products', { q, sort, category })
      .then((rows) => alive && setList(rows))
      .catch((e) => { showToast(e.message); alive && setList([]); });
    return () => { alive = false; };
  }, [q, sort, category, showToast]);

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-28 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">Professional Beauty &amp; Salon Products</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Shop top-rated shampoos, skincare, serums, and styling tools.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products..." className="pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 text-sm font-semibold focus:outline-none focus:border-brand-500 w-full bg-transparent text-gray-900 dark:text-white" />
          </div>
          <div className="relative w-full sm:w-48">
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="w-full pl-4 pr-10 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 text-sm font-semibold focus:outline-none focus:border-brand-500 bg-transparent text-gray-900 dark:text-white appearance-none cursor-pointer">
              <option value="featured" className="dark:bg-slate-900">Featured</option>
              <option value="price-low" className="dark:bg-slate-900">Price: Low to High</option>
              <option value="price-high" className="dark:bg-slate-900">Price: High to Low</option>
              <option value="rating" className="dark:bg-slate-900">Highest Rated</option>
            </select>
            <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3.5 top-3.5 pointer-events-none" />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar pb-2">
        {PRODUCT_CATEGORIES.map((c) => (
          <button key={c} onClick={() => setCategory(c)} className={`px-5 py-2.5 rounded-2xl text-xs shrink-0 ${category === c ? ACTIVE : IDLE}`}>
            {c === 'all' ? 'All Products' : c}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {!list && <SkeletonCards count={4} className="h-96" />}
        {list && list.length === 0 && <EmptyState text="No products found." />}
        {list && list.map((p) => <ProductCard key={p.id} p={p} />)}
      </div>
    </div>
  );
}
