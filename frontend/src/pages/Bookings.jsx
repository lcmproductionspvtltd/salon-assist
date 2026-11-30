import { Calendar, Clock, Minus, Plus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';
import { aed } from '../lib/utils';

const STATUS_STYLES = {
  Confirmed: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400',
  Cancelled: 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400',
  Completed: 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300',
};

function SignInPrompt() {
  return (
    <div className="text-center py-12 bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm space-y-3">
      <p className="text-sm font-semibold text-gray-500">Sign in to see your appointments and cart.</p>
      <Link to="/login" className="inline-block px-5 py-2.5 bg-gradient-to-r from-brand-600 to-accent-600 text-white text-xs font-bold rounded-xl shadow">Sign In</Link>
    </div>
  );
}

export default function Bookings() {
  const { user, authReady, openReceipt, openPayment, refreshCounts, setCounts, showToast } = useApp();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState(null);
  const [cart, setCart] = useState(null);
  const [orders, setOrders] = useState([]);

  const load = useCallback(async () => {
    try {
      const [b, c, o] = await Promise.all([api.get('/api/bookings'), api.get('/api/cart'), api.get('/api/orders')]);
      setBookings(b);
      setCart(c);
      setOrders(o);
    } catch (e) {
      showToast(e.message);
    }
  }, [showToast]);

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  const applyCart = (c) => {
    setCart(c);
    setCounts((prev) => ({ ...prev, cart: c.count }));
  };

  const cancel = async (id) => {
    if (!window.confirm('Cancel this appointment? Card payments are refunded automatically.')) return;
    try {
      const updated = await api.post(`/api/bookings/${id}/cancel`);
      setBookings((list) => list.map((b) => (b.id === id ? updated : b)));
      refreshCounts();
      showToast('Booking cancelled successfully.');
    } catch (e) {
      showToast(e.message);
    }
  };

  const changeQty = async (item, qty) => {
    try {
      applyCart(qty < 1 ? await api.del(`/api/cart/${item.id}`) : await api.patch(`/api/cart/${item.id}`, { quantity: qty }));
      if (qty < 1) showToast('Product removed from cart.');
    } catch (e) {
      showToast(e.message);
    }
  };

  const checkout = () =>
    openPayment({
      amount: cart.total,
      submit: async (payment) => {
        const order = await api.post('/api/cart/checkout', { payment });
        setCounts((prev) => ({ ...prev, cart: 0 }));
        await load();
        showToast('Order placed successfully!');
        openReceipt({
          id: order.id,
          vendor_name: 'Salon Assist Shop',
          service_name: order.items.map((i) => `${i.title} × ${i.quantity}`).join(', '),
          date: new Date(order.created_at).toLocaleDateString(),
          payment_method: order.payment_method,
          status: order.status,
          price: order.total,
        });
      },
    });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-28 space-y-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">My Appointments &amp; Cart</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Track and manage your upcoming salon visits and product orders.</p>
        </div>
        <button onClick={() => navigate('/')} className="px-4 py-2 bg-brand-50 dark:bg-brand-950 text-brand-600 dark:text-brand-400 font-bold rounded-xl text-sm hover:bg-brand-100 transition shrink-0">+ Book New Service</button>
      </div>

      {authReady && !user ? (
        <SignInPrompt />
      ) : (
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-black text-gray-900 dark:text-white mb-3">Appointments</h2>
            <div className="space-y-4">
              {!bookings && <div className="h-32 rounded-3xl bg-white dark:bg-slate-900 animate-pulse" />}
              {bookings && bookings.length === 0 && (
                <div className="text-center py-12 bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm"><p className="text-sm font-semibold text-gray-500">No active bookings found.</p></div>
              )}
              {bookings?.map((b) => (
                <div key={b.id} className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${STATUS_STYLES[b.status] || STATUS_STYLES.Completed}`}>{b.status}</span>
                      <span className="text-xs font-semibold text-gray-400">ID: {b.id}</span>
                    </div>
                    <h3 className="text-lg font-extrabold text-gray-900 dark:text-white">{b.service_name}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-300 font-semibold">{b.vendor_name}</p>
                    <p className="text-xs text-gray-500 flex items-center gap-3 pt-1">
                      <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-brand-500" /> {b.date}</span>
                      <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-brand-500" /> {b.time} – {b.end_time}</span>
                    </p>
                  </div>
                  <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto pt-4 sm:pt-0 border-t sm:border-t-0 border-gray-100 dark:border-slate-800 gap-2">
                    <span className="text-xl font-extrabold text-gray-900 dark:text-white">{aed(b.price)}</span>
                    <div className="flex items-center gap-2">
                      <button onClick={() => openReceipt(b)} className="px-3 py-1.5 bg-brand-50 dark:bg-brand-950 text-brand-600 dark:text-brand-400 text-xs font-bold rounded-xl hover:bg-brand-100 transition">View Receipt</button>
                      {b.status === 'Confirmed' && <button onClick={() => cancel(b.id)} className="text-xs font-bold text-rose-600 hover:underline">Cancel</button>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-6 border-t border-gray-200 dark:border-slate-800">
            <h2 className="text-xl font-black text-gray-900 dark:text-white mb-3">Cart Orders</h2>
            <div className="space-y-4">
              {cart && cart.items.length === 0 && <p className="text-sm text-gray-500 italic">No products in cart.</p>}
              {cart?.items.map((c) => (
                <div key={c.id} className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <img src={c.image} alt="" className="w-16 h-16 rounded-2xl object-cover shrink-0" />
                    <div className="min-w-0">
                      <span className="px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-400 text-[10px] font-bold uppercase tracking-wider">
                        {c.kind === 'service' ? 'Service Order' : 'In Cart'}
                      </span>
                      <h4 className="text-base font-extrabold text-gray-900 dark:text-white mt-1 truncate">{c.title}</h4>
                      {c.kind === 'product' ? (
                        <div className="flex items-center gap-2 mt-1">
                          <button onClick={() => changeQty(c, c.quantity - 1)} className="p-1 rounded-lg bg-gray-100 dark:bg-slate-800 hover:bg-gray-200"><Minus className="w-3 h-3" /></button>
                          <span className="text-xs font-bold text-gray-700 dark:text-gray-200">Qty: {c.quantity}</span>
                          <button onClick={() => changeQty(c, c.quantity + 1)} className="p-1 rounded-lg bg-gray-100 dark:bg-slate-800 hover:bg-gray-200"><Plus className="w-3 h-3" /></button>
                        </div>
                      ) : (
                        <p className="text-xs text-gray-500">Qty: 1</p>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-lg font-extrabold text-gray-900 dark:text-white">{aed(c.line_total)}</span>
                    <button onClick={() => changeQty(c, 0)} className="text-xs font-bold text-rose-600 block mt-1 hover:underline ml-auto">Remove</button>
                  </div>
                </div>
              ))}

              {cart && cart.items.length > 0 && (
                <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-gray-500">Subtotal</span><span className="font-bold text-gray-900 dark:text-white">{aed(cart.subtotal)}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">VAT (5%)</span><span className="font-bold text-gray-900 dark:text-white">{aed(cart.vat)}</span></div>
                  <div className="flex justify-between pt-2 border-t border-gray-100 dark:border-slate-800"><span className="font-extrabold text-gray-900 dark:text-white">Total</span><span className="font-black text-brand-600 text-base">{aed(cart.total)}</span></div>
                  <button onClick={checkout} className="w-full mt-3 py-4 bg-gradient-to-r from-brand-600 via-rose-500 to-accent-600 hover:opacity-95 text-white font-extrabold rounded-2xl shadow-lg transition text-sm animate-gradient">Checkout Securely</button>
                </div>
              )}
            </div>
          </div>

          {orders.length > 0 && (
            <div className="pt-6 border-t border-gray-200 dark:border-slate-800">
              <h2 className="text-xl font-black text-gray-900 dark:text-white mb-3">Past Orders</h2>
              <div className="space-y-3">
                {orders.map((o) => (
                  <div key={o.id} className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold uppercase tracking-wider">{o.status}</span>
                        <span className="text-xs font-semibold text-gray-400">{o.id} · {new Date(o.created_at).toLocaleDateString()}</span>
                      </div>
                      <p className="text-sm font-bold text-gray-900 dark:text-white mt-1 truncate">{o.items.map((i) => `${i.title} × ${i.quantity}`).join(', ')}</p>
                    </div>
                    <span className="text-base font-extrabold text-gray-900 dark:text-white shrink-0">{aed(o.total)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
