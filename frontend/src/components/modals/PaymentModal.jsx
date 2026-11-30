import { Banknote, CreditCard, Loader2, Smartphone } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import Modal from './Modal';

const METHODS = [
  { key: 'card', label: 'Credit / Debit Card', Icon: CreditCard, iconClass: 'text-brand-600', note: 'Recommended' },
  { key: 'apple', label: 'Apple Pay', Icon: Smartphone, iconClass: 'text-gray-900 dark:text-white' },
  { key: 'cash', label: 'Cash on Arrival', Icon: Banknote, iconClass: 'text-emerald-600' },
];

function formatCard(value) {
  return value.replace(/\D/g, '').slice(0, 19).replace(/(\d{4})(?=\d)/g, '$1 ');
}

export default function PaymentModal() {
  const { payment, closePayment, showToast } = useApp();
  const [method, setMethod] = useState('card');
  const [card, setCard] = useState({ number: '4242 4242 4242 4242', expiry: '08/28', cvv: '389' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (payment) {
      setBusy(false);
      setError('');
    }
  }, [payment]);

  if (!payment) return null;

  const pay = async () => {
    setBusy(true);
    setError('');
    try {
      await payment.submit({ method, card_number: card.number, expiry: card.expiry, cvv: card.cvv });
      closePayment();
    } catch (e) {
      setError(e.message);
      showToast(e.message);
      setBusy(false);
    }
  };

  const input = 'w-full px-4 py-3 rounded-2xl border-2 border-gray-100 dark:border-slate-800 font-mono text-xs focus:outline-none focus:border-brand-500 bg-white dark:bg-slate-800 text-gray-900 dark:text-white';
  const label = 'block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1';

  return (
    <Modal open onClose={() => !busy && closePayment()} maxWidth="max-w-md">
      <div className="text-center space-y-1">
        <span className="px-3 py-1 bg-brand-50 dark:bg-brand-950 text-brand-600 rounded-full text-[10px] font-black uppercase tracking-widest">Secure Checkout</span>
        <h3 className="text-2xl font-black text-gray-900 dark:text-white">Choose Payment Method</h3>
        <p className="text-xl font-black text-brand-600">AED {Number(payment.amount).toFixed(2)}</p>
      </div>

      <div className="space-y-3">
        {METHODS.map(({ key, label: text, Icon, iconClass, note }) => (
          <button
            key={key}
            onClick={() => setMethod(key)}
            className={`w-full p-4 rounded-2xl border-2 ${method === key ? 'border-brand-500 bg-brand-50 dark:bg-brand-950' : 'border-gray-200 dark:border-slate-700'} flex items-center justify-between transition cursor-pointer`}
          >
            <div className="flex items-center gap-3">
              <Icon className={`w-5 h-5 ${iconClass}`} />
              <span className="text-sm font-bold text-gray-900 dark:text-white">{text}</span>
            </div>
            {note && <span className="text-xs font-bold text-brand-600">{note}</span>}
          </button>
        ))}

        {method === 'card' && (
          <div className="space-y-3 pt-2">
            <div>
              <label className={label}>Card Number</label>
              <input inputMode="numeric" value={card.number} onChange={(e) => setCard((c) => ({ ...c, number: formatCard(e.target.value) }))} placeholder="4242 4242 4242 4242" className={input} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={label}>Expiry</label>
                <input value={card.expiry} onChange={(e) => setCard((c) => ({ ...c, expiry: e.target.value.slice(0, 5) }))} placeholder="MM/YY" className={input} />
              </div>
              <div>
                <label className={label}>CVV</label>
                <input type="password" inputMode="numeric" value={card.cvv} onChange={(e) => setCard((c) => ({ ...c, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) }))} placeholder="123" className={input} />
              </div>
            </div>
            <p className="text-[10px] text-gray-400 font-semibold">Demo gateway: no real charge. Card 4000 0000 0000 0002 is always declined.</p>
          </div>
        )}

        {error && <p className="text-xs font-bold text-rose-600 text-center">{error}</p>}

        <button onClick={pay} disabled={busy} className="w-full py-4 bg-gradient-to-r from-brand-600 via-rose-500 to-accent-600 hover:opacity-95 disabled:opacity-70 text-white font-extrabold rounded-2xl shadow-lg transition text-sm animate-gradient mt-2 flex items-center justify-center gap-2">
          {busy && <Loader2 className="w-4 h-4 animate-spin" />}
          {busy ? 'Processing...' : method === 'cash' ? 'Confirm & Get Receipt' : 'Pay Now & Get Receipt'}
        </button>
      </div>
    </Modal>
  );
}
