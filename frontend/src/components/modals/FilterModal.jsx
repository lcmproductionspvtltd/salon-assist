import { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import Modal from './Modal';

const SORTS = [['high-review', 'Highest Rated ★'], ['low-price', 'Price: Low to High'], ['high-price', 'Price: High to Low'], ['low-review', 'Most Reviewed']];
const PLACES = ['Offline in', 'Offline Out', 'Online'];
const GENDERS = ['Female', 'Male'];

const chip = (on, extra = '') =>
  `${extra} rounded-2xl border-2 text-xs font-bold hover:border-brand-500 transition ${on ? 'bg-brand-50 dark:bg-brand-950 border-brand-500 text-brand-600' : 'border-gray-200 dark:border-slate-700'}`;

export default function FilterModal() {
  const { filterOpen, setFilterOpen, filters, setFilters, resetFilters, showToast } = useApp();
  const [draft, setDraft] = useState(filters);
  const [price, setPrice] = useState(300);

  useEffect(() => {
    if (filterOpen) {
      setDraft(filters);
      setPrice(filters.maxPrice ?? 300);
    }
  }, [filterOpen, filters]);

  const pick = (key, value) => setDraft((d) => ({ ...d, [key]: d[key] === value ? null : value }));
  const close = () => setFilterOpen(false);
  const label = 'block text-xs font-extrabold text-gray-900 dark:text-white uppercase tracking-wider mb-2';

  return (
    <Modal open={filterOpen} onClose={close} scroll>
      <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800 pr-10">
        <h3 className="text-2xl font-black text-gray-900 dark:text-white">Filters &amp; Sorting</h3>
        <button onClick={() => { resetFilters(); close(); showToast('Filters cleared'); }} className="text-xs font-bold text-brand-600 hover:underline">Reset All</button>
      </div>

      <div className="space-y-6">
        <div>
          <label className={label}>Sort By</label>
          <div className="grid grid-cols-2 gap-2">
            {SORTS.map(([key, text]) => <button key={key} onClick={() => pick('sort', key)} className={chip(draft.sort === key, 'p-3 text-left')}>{text}</button>)}
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-extrabold text-gray-900 dark:text-white uppercase tracking-wider">Max Price</label>
            <span className="text-xs font-black text-brand-600">AED {price}</span>
          </div>
          <input type="range" min="50" max="500" step="10" value={price} onChange={(e) => { setPrice(Number(e.target.value)); setDraft((d) => ({ ...d, maxPrice: Number(e.target.value) })); }} className="w-full accent-brand-600 cursor-pointer" />
        </div>
        <div>
          <label className={label}>Service Place <span className="normal-case font-semibold text-gray-400">(masters)</span></label>
          <div className="grid grid-cols-3 gap-2">
            {PLACES.map((p) => <button key={p} onClick={() => pick('place', p)} className={chip(draft.place === p, 'p-2.5 text-center')}>{p}</button>)}
          </div>
        </div>
        <div>
          <label className={label}>Master Gender</label>
          <div className="grid grid-cols-2 gap-2">
            {GENDERS.map((g) => <button key={g} onClick={() => pick('gender', g)} className={chip(draft.gender === g, 'p-2.5 text-center')}>{g}</button>)}
          </div>
        </div>
      </div>

      <button onClick={() => { setFilters(draft); close(); showToast('Filters applied'); }} className="w-full py-4 bg-gradient-to-r from-brand-600 to-accent-600 hover:opacity-95 text-white font-black rounded-2xl shadow-lg transition text-sm">
        Apply Filters
      </button>
    </Modal>
  );
}
