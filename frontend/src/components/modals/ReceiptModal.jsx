import { Check, Download } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { printReceipt } from '../../lib/utils';
import Modal from './Modal';

export default function ReceiptModal() {
  const { receipt: rec, closeReceipt } = useApp();
  const navigate = useNavigate();
  if (!rec) return null;

  const row = (label, value, valueClass = 'font-bold text-gray-900 dark:text-white text-right') => (
    <div className="flex justify-between gap-4"><span className="text-gray-500 shrink-0">{label}</span><span className={valueClass}>{value}</span></div>
  );

  return (
    <Modal open onClose={closeReceipt} maxWidth="max-w-md" className="text-center">
      <div className="space-y-3">
        <div className="w-14 h-14 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center mx-auto mb-2"><Check className="w-7 h-7" /></div>
        <h3 className="text-2xl font-black text-gray-900 dark:text-white">Payment Receipt</h3>
        <p className="text-xs text-gray-400">Transaction ID: {rec.id}</p>
        <div className="bg-gray-50 dark:bg-slate-800/60 p-4 rounded-2xl text-left space-y-2.5 text-sm mt-4 border border-gray-100 dark:border-slate-700">
          {row('Service / Salon:', rec.vendor_name)}
          {row('Booked Service:', rec.service_name)}
          {row('Date & Time:', `${rec.date}${rec.time ? ` at ${rec.time}` : ''}`)}
          {row('Payment Method:', `${rec.payment_method}${rec.card_last4 ? ` •••• ${rec.card_last4}` : ''}`, 'font-bold text-emerald-600 text-right')}
          {rec.status && row('Status:', `${rec.status}${rec.payment_status ? ` · ${rec.payment_status}` : ''}`)}
          <div className="flex justify-between pt-2 border-t border-gray-200 dark:border-slate-700">
            <span className="font-extrabold text-gray-900 dark:text-white">Total Paid:</span>
            <span className="font-black text-brand-600 text-base">AED {Number(rec.price).toFixed(2)}</span>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-3 pt-2">
        <button onClick={() => printReceipt(rec)} className="flex-1 py-3.5 bg-gradient-to-r from-brand-600 to-accent-600 hover:opacity-95 text-white font-bold rounded-2xl shadow-lg transition text-xs flex items-center justify-center gap-1.5">
          <Download className="w-4 h-4" /> Download Receipt PDF
        </button>
        <button onClick={() => { closeReceipt(); navigate('/bookings'); }} className="py-3.5 px-5 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 text-gray-900 dark:text-white font-bold rounded-2xl text-xs transition">
          View Appointments
        </button>
      </div>
    </Modal>
  );
}
