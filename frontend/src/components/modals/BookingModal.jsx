import { Check } from '../../icons';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from '../../router';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { eligibleStaff, todayISO } from '../../lib/utils';
import Modal from './Modal';
import SlotPicker from './SlotPicker';

// Short tab labels for known categories; any other category shows its own name.
const SHORT = { 'Hair Styling': 'Hair', Skincare: 'Skin', 'Nails & Beauty': 'Nails', 'Spa & Massage': 'Spa', 'Car Care': 'Car', 'Home Services': 'Home', 'Pet Grooming': 'Pets' };
const TITLES = { 1: 'Select Services', 2: 'Select Staff Members', 3: 'Select Date & Time' };

function CheckBox({ on }) {
  return (
    <div className={`w-5 h-5 rounded-lg border-2 shrink-0 ${on ? 'bg-brand-600 border-brand-600 text-white flex items-center justify-center' : 'border-gray-300 dark:border-slate-600'}`}>
      {on && <Check className="w-3.5 h-3.5" />}
    </div>
  );
}

const rowClass = (on) =>
  `flex items-center p-4 rounded-2xl border-2 ${on ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-950/30' : 'border-gray-200 dark:border-slate-700 hover:border-brand-300'} cursor-pointer transition`;

export default function BookingModal() {
  const { bookingFor, closeBooking, openPayment, openReceipt, refreshCounts, requireAuth, showToast } = useApp();
  const navigate = useNavigate();
  const vendor = bookingFor?.vendor;
  const [step, setStep] = useState(1);
  const [category, setCategory] = useState('all');
  const [serviceIds, setServiceIds] = useState([]);
  const [staffIds, setStaffIds] = useState([]);
  const [date, setDate] = useState(todayISO());
  const [time, setTime] = useState(null);

  useEffect(() => {
    if (!bookingFor) return;
    setStep(1);
    setCategory('all');
    setServiceIds(bookingFor.serviceId ? [bookingFor.serviceId] : []);
    setStaffIds([]);
    setDate(todayISO());
    setTime(null);
  }, [bookingFor]);

  const selected = useMemo(() => (vendor ? vendor.services.filter((s) => serviceIds.includes(s.id)) : []), [vendor, serviceIds]);
  const staff = useMemo(() => (vendor ? eligibleStaff(vendor.team, selected) : []), [vendor, selected]);
  const total = selected.reduce((sum, s) => sum + s.price, 0);
  const minutes = selected.reduce((sum, s) => sum + s.duration_minutes, 0);

  if (!vendor) return null;

  const visibleCats = [['all', 'All'], ...[...new Set(vendor.services.map((s) => s.category))].map((c) => [c, SHORT[c] || c])];
  const list = category === 'all' ? vendor.services : vendor.services.filter((s) => s.category === category);
  const toggle = (setter) => (id) => setter((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  const goTo = (n) => {
    if (n >= 2 && !serviceIds.length) return showToast('Please select at least one service to continue.');
    setStep(n);
  };

  const proceed = () => {
    if (!time) return showToast('Please pick an available time slot.');
    if (!requireAuth('Sign in to confirm your booking.')) return closeBooking();
    const payload = { vendor_id: vendor.id, service_ids: serviceIds, staff_ids: staffIds, date, time };
    closeBooking();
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

  const primary = 'flex-1 py-4 bg-gradient-to-r from-brand-600 to-accent-600 hover:opacity-95 text-white font-extrabold rounded-2xl shadow-lg transition text-sm';
  const back = 'py-3 px-5 bg-gray-100 dark:bg-slate-800 font-bold rounded-2xl text-xs';

  return (
    <Modal open onClose={closeBooking}>
      <div className="space-y-1">
        <span className="text-xs font-bold text-brand-600 uppercase tracking-wider">{vendor.name}</span>
        <h3 className="text-2xl font-black text-gray-900 dark:text-white">{TITLES[step]}</h3>
        <div className="flex items-center justify-between text-xs font-bold text-gray-400 pt-1">
          <span>Step {step} of 3{selected.length > 0 && ` · ${minutes} mins · AED ${total}`}</span>
          <div className="w-32 h-2 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-brand-600 transition-all duration-300" style={{ width: `${(step / 3) * 100}%` }} />
          </div>
        </div>
      </div>

      {step === 1 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            {visibleCats.length > 2 && visibleCats.map(([key, label]) => (
              <button key={key} onClick={() => setCategory(key)} className={`px-4 py-2 rounded-xl text-xs shrink-0 ${category === key ? 'font-bold bg-brand-600 text-white shadow' : 'font-semibold bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300'}`}>
                {label}
              </button>
            ))}
          </div>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {list.map((s) => {
              const on = serviceIds.includes(s.id);
              return (
                <div key={s.id} onClick={() => toggle(setServiceIds)(s.id)} className={`${rowClass(on)} justify-between`}>
                  <div className="flex items-center gap-3">
                    <CheckBox on={on} />
                    <div>
                      <h4 className="text-sm font-bold text-gray-900 dark:text-white">{s.name}</h4>
                      <span className="text-xs text-gray-500">{s.duration}</span>
                    </div>
                  </div>
                  <span className="text-sm font-black text-brand-600">AED {s.price}</span>
                </div>
              );
            })}
          </div>
          <button onClick={() => goTo(2)} className={`w-full ${primary}`}>Continue to Staff Selection →</button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <p className="text-xs text-gray-500 font-semibold">Staff members offering your selected services (skip to let us assign whoever is free):</p>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {staff.map((m) => {
              const on = staffIds.includes(m.id);
              return (
                <div key={m.id} onClick={() => toggle(setStaffIds)(m.id)} className={`${rowClass(on)} gap-3`}>
                  <CheckBox on={on} />
                  <img src={m.image} alt="" className="w-10 h-10 rounded-full object-cover shadow-sm" />
                  <div>
                    <h4 className="text-sm font-extrabold text-gray-900 dark:text-white">{m.name}</h4>
                    <span className="text-xs text-gray-500">{m.role}</span>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => goTo(1)} className={back}>← Back</button>
            <button onClick={() => goTo(3)} className={primary}>Continue to Date &amp; Time →</button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">Select Date</label>
            <input type="date" min={todayISO()} value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-4 py-3 rounded-2xl border border-gray-200 dark:border-slate-800 font-semibold text-sm focus:outline-none focus:border-brand-500 bg-transparent text-gray-900 dark:text-white" />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">Select Time Slot</label>
            {date && (
              <SlotPicker
                url={`/api/vendors/${vendor.id}/availability`}
                query={{ date, service_ids: serviceIds.join(','), staff_ids: staffIds.join(',') }}
                value={time}
                onChange={setTime}
              />
            )}
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => goTo(2)} className={back}>← Back</button>
            <button onClick={proceed} className="flex-1 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-95 text-white font-black rounded-2xl shadow-lg transition text-sm">
              Proceed to Payment &amp; Receipt →
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
