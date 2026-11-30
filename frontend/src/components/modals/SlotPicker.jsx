import { useEffect, useState } from 'react';
import { api } from '../../api/client';

/** Live time slots from the backend's availability engine. */
export default function SlotPicker({ url, query, value, onChange }) {
  const [state, setState] = useState({ loading: true, slots: [], error: '' });
  const key = JSON.stringify(query);

  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: '' }));
    api
      .get(url, JSON.parse(key))
      .then((res) => {
        if (!alive) return;
        setState({ loading: false, slots: res.slots, error: '' });
        // Drop a previous choice if it is no longer free.
        if (value && !res.slots.some((s) => s.time === value && s.available)) onChange(null);
      })
      .catch((e) => alive && setState({ loading: false, slots: [], error: e.message }));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, key]);

  if (state.loading) {
    return (
      <div className="grid grid-cols-3 gap-2">
        {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-9 rounded-xl bg-gray-100 dark:bg-slate-800 animate-pulse" />)}
      </div>
    );
  }
  if (state.error) return <p className="text-xs font-bold text-rose-600">{state.error}</p>;
  if (!state.slots.length) return <p className="text-xs font-bold text-gray-500">Closed on this day. Please choose another date.</p>;
  if (!state.slots.some((s) => s.available)) return <p className="text-xs font-bold text-gray-500">Fully booked on this day. Please try another date.</p>;

  return (
    <div className="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
      {state.slots.map((s) => {
        const selected = value === s.time;
        return (
          <button
            key={s.time}
            type="button"
            disabled={!s.available}
            onClick={() => onChange(s.time)}
            title={s.available ? `Ends ${s.end}` : 'Unavailable'}
            className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition ${
              selected
                ? 'bg-brand-50 dark:bg-brand-950 border-brand-500 text-brand-700 dark:text-brand-300'
                : s.available
                  ? 'border-gray-200 dark:border-slate-800 hover:border-brand-500 text-gray-900 dark:text-white'
                  : 'border-gray-100 dark:border-slate-800 text-gray-300 dark:text-slate-600 line-through cursor-not-allowed'
            }`}
          >
            {s.time}
          </button>
        );
      })}
    </div>
  );
}
