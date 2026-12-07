import { Check, ShoppingBag } from '../../icons';
import { useEffect, useState } from 'react';
import { useNavigate } from '../../router';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { todayISO, placeLabel } from '../../lib/utils';
import Modal from './Modal';
import SlotPicker from './SlotPicker';

export default function MasterModal() {
  const { masterId, closeMaster, requireAuth, openPayment, openReceipt, refreshCounts, setCounts, showToast } = useApp();
  const navigate = useNavigate();
  const [m, setM] = useState(null);
  const [picked, setPicked] = useState([]);
  const [date, setDate] = useState(todayISO());
  const [time, setTime] = useState(null);

  useEffect(() => {
    if (!masterId) return;
    setM(null);
    setPicked([]);
    setDate(todayISO());
    setTime(null);
    api.get(`/api/freelancers/${masterId}`).then(setM).catch((e) => { showToast(e.message); closeMaster(); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [masterId]);

  if (!masterId) return null;

  const toggle = (id) => setPicked((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  const chosen = m ? m.services.filter((s) => picked.includes(s.id)) : [];
  const total = chosen.reduce((sum, s) => sum + s.price, 0);

  const ensurePicked = () => {
    if (!picked.length) {
      showToast('Please select at least one service.');
      return false;
    }
    return true;
  };

  const addToCart = async () => {
    if (!ensurePicked() || !requireAuth('Sign in to add services to your cart.')) return;
    try {
      let cart;
      for (const id of picked) cart = await api.post('/api/cart', { freelancer_service_id: id });
      setCounts((c) => ({ ...c, cart: cart.count }));
      closeMaster();
      showToast('Selected freelancer services added to cart!');
    } catch (e) {
      showToast(e.message);
    }
  };

  const bookNow = () => {
    if (!ensurePicked()) return;
    if (!time) return showToast('Please pick an available time.');
    if (!requireAuth('Sign in to book this master.')) return closeMaster();
    const payload = { freelancer_id: m.id, service_ids: picked, date, time };
    closeMaster();
    openPayment({
      amount: total,
      submit: async (payment) => {
        const booking = await api.post('/api/bookings', { ...payload, payment });
        refreshCounts();
        showToast('Payment successful! Booking confirmed.');
        openReceipt(booking);
        navigate('/bookings');
      },
    });
  };

  return (
    <Modal open onClose={closeMaster} scroll>
      {!m ? (
        <div className="h-64 rounded-3xl bg-gray-100 dark:bg-slate-800 animate-pulse" />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <img src={m.image} alt={m.name} className="w-20 h-20 rounded-2xl object-cover shadow-md" />
            <div>
              <span className="px-2.5 py-0.5 rounded-full bg-brand-50 dark:bg-brand-950 text-brand-600 text-[10px] font-bold uppercase tracking-wider">Independent Freelancer</span>
              <h2 className="text-2xl font-extrabold text-gray-900 dark:text-white mt-1">{m.name}</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">{m.role} · {placeLabel(m.service_place)}</p>
            </div>
          </div>
          <div className="space-y-3 pt-2 text-sm text-gray-600 dark:text-gray-300">
            <p className="font-medium">{m.bio}</p>
            <div className="bg-gray-50 dark:bg-slate-800/60 p-4 rounded-2xl space-y-2 border border-gray-100 dark:border-slate-700">
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-bold text-gray-400 uppercase shrink-0">Business Hours</span>
                <span className="text-xs font-bold text-gray-900 dark:text-white text-right">{m.hours}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-bold text-gray-400 uppercase shrink-0">Accepted Payments</span>
                <span className="text-xs font-bold text-brand-600 text-right">{m.payment_options}</span>
              </div>
            </div>
            <div className="space-y-2">
              <h4 className="text-xs font-extrabold text-gray-900 dark:text-white uppercase tracking-wider">Select Services (Multiple Selection)</h4>
              {m.services.map((s) => {
                const on = picked.includes(s.id);
                return (
                  <div key={s.id} onClick={() => toggle(s.id)} className={`flex items-center justify-between p-3 rounded-2xl border ${on ? 'bg-brand-50 dark:bg-brand-950 border-brand-500' : 'border-gray-200 dark:border-slate-700'} hover:border-brand-500 cursor-pointer transition`}>
                    <div className="flex items-center gap-3">
                      <div className={`w-5 h-5 rounded-lg border-2 flex items-center justify-center ${on ? 'bg-brand-600 border-brand-600' : 'border-gray-300 dark:border-slate-600'}`}>
                        {on && <Check className="w-3.5 h-3.5 text-white" />}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-gray-900 dark:text-white">{s.name}</div>
                        <div className="text-xs text-gray-500">{s.duration}</div>
                      </div>
                    </div>
                    <div className="text-sm font-black text-brand-600">AED {s.price}</div>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">Select Appointment Date</label>
            <input type="date" min={todayISO()} value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-4 py-3 rounded-2xl border border-gray-200 dark:border-slate-800 font-semibold text-sm focus:outline-none focus:border-brand-500 bg-transparent text-gray-900 dark:text-white" />
          </div>
          {picked.length > 0 && date && (
            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">Select Time</label>
              <SlotPicker url={`/api/freelancers/${m.id}/availability`} query={{ date, service_ids: picked.join(',') }} value={time} onChange={setTime} />
            </div>
          )}

          <div className="flex items-center gap-3">
            <button onClick={addToCart} className="flex-1 py-4 bg-gray-900 dark:bg-slate-800 hover:bg-black text-white font-bold rounded-2xl shadow-lg transition flex items-center justify-center gap-2">
              <ShoppingBag className="w-4 h-4" /> Add to Cart
            </button>
            <button onClick={bookNow} className="flex-1 py-4 bg-gradient-to-r from-brand-600 to-accent-600 hover:opacity-95 text-white font-bold rounded-2xl shadow-lg transition">
              Book Now{total ? ` · AED ${total}` : ''}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
