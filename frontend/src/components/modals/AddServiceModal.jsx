import { useEffect, useState } from 'react';
import { SERVICE_CATEGORIES } from '../../lib/utils';
import Modal from './Modal';

const EMPTY = { name: '', category: SERVICE_CATEGORIES[0], duration: '45', price: '' };

export default function AddServiceModal({ open, onClose, onSubmit }) {
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) setForm(EMPTY);
  }, [open]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const ok = await onSubmit({
      name: form.name.trim(),
      category: form.category,
      duration_minutes: Number(form.duration) || 45,
      price: Number(form.price) || 50,
    });
    setBusy(false);
    if (ok) onClose();
  };

  const label = 'block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1';
  const input = 'w-full px-4 py-3 rounded-2xl border border-gray-200 dark:border-slate-800 font-semibold text-sm focus:outline-none focus:border-brand-500 bg-transparent text-gray-900 dark:text-white';

  return (
    <Modal open={open} onClose={onClose} maxWidth="max-w-md" rounded="rounded-3xl">
      <h3 className="text-2xl font-extrabold text-gray-900 dark:text-white">Add New Service</h3>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={label}>Service Name</label>
          <input required minLength={2} value={form.name} onChange={set('name')} placeholder="e.g. Keratin Treatment" className={input} />
        </div>
        <div>
          <label className={label}>Category</label>
          <select value={form.category} onChange={set('category')} className={input}>
            {SERVICE_CATEGORIES.map((c) => <option key={c} className="dark:bg-slate-900">{c}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={label}>Duration (mins)</label>
            <input type="number" min="5" max="600" step="5" value={form.duration} onChange={set('duration')} placeholder="45" className={input} />
          </div>
          <div>
            <label className={label}>Price (AED)</label>
            <input type="number" min="1" step="0.01" required value={form.price} onChange={set('price')} placeholder="75" className={input} />
          </div>
        </div>
        <button disabled={busy} className="w-full py-3.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-bold rounded-2xl shadow-md transition">
          {busy ? 'Publishing...' : 'Publish Service'}
        </button>
      </form>
    </Modal>
  );
}
