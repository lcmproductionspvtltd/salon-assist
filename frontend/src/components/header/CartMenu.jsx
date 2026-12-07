import { useEffect, useState } from 'react';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { ArrowRight, LogIn, ShoppingBag, Trash2 } from '../../icons';
import { aed } from '../../lib/utils';
import { useNavigate } from '../../router';

/** Mini-cart dropdown: real cart items, remove, subtotal and checkout. */
export default function CartMenu({ onClose }) {
  const { user, setCounts, showToast } = useApp();
  const navigate = useNavigate();
  const [cart, setCart] = useState(null);

  useEffect(() => {
    if (!user) return;
    api.get('/api/cart').then(setCart).catch((e) => showToast(e.message));
  }, [user, showToast]);

  const go = (path) => { onClose(); navigate(path); };

  const remove = async (id) => {
    try {
      const next = await api.del(`/api/cart/${id}`);
      setCart(next);
      setCounts((c) => ({ ...c, cart: next.count }));
    } catch (e) {
      showToast(e.message);
    }
  };

  return (
    <div className="absolute right-0 mt-3 w-[22rem] max-w-[calc(100vw-1.5rem)] rounded-3xl border border-gray-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl shadow-2xl modal-in overflow-hidden">
      <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-gray-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950 flex items-center justify-center"><ShoppingBag className="w-4 h-4 text-amber-500" /></div>
          <span className="text-sm font-black text-gray-900 dark:text-white">My Cart</span>
        </div>
        {cart && <span className="text-xs font-bold text-gray-500">{cart.count} {cart.count === 1 ? 'item' : 'items'}</span>}
      </div>

      {!user ? (
        <div className="px-5 py-8 text-center space-y-3">
          <p className="text-sm font-semibold text-gray-500">Sign in to see your cart.</p>
          <button onClick={() => go('/login')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-brand-600 to-accent-600 text-white text-xs font-extrabold shadow">
            <LogIn className="w-3.5 h-3.5" /> Sign in
          </button>
        </div>
      ) : !cart ? (
        <div className="p-5 space-y-3">{[0, 1].map((i) => <div key={i} className="h-14 rounded-2xl bg-gray-100 dark:bg-slate-800 animate-pulse" />)}</div>
      ) : cart.items.length === 0 ? (
        <div className="px-5 py-8 text-center space-y-3">
          <p className="text-sm font-semibold text-gray-500">Your cart is empty.</p>
          <button onClick={() => go('/products')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-50 dark:bg-brand-950 text-brand-600 text-xs font-extrabold">
            Browse products <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <>
          <ul className="max-h-72 overflow-y-auto divide-y divide-gray-100 dark:divide-slate-800">
            {cart.items.map((item) => (
              <li key={item.id} className="flex items-center gap-3 px-5 py-3">
                <img src={item.image} alt="" className="w-12 h-12 rounded-xl object-cover shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-extrabold text-gray-900 dark:text-white truncate">{item.title}</p>
                  <p className="text-[11px] font-semibold text-gray-500">{item.quantity} × {aed(item.unit_price)}</p>
                </div>
                <button onClick={() => remove(item.id)} className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950 transition" aria-label={`Remove ${item.title}`}>
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
          <div className="px-5 py-4 border-t border-gray-100 dark:border-slate-800 space-y-3 bg-gray-50/70 dark:bg-slate-800/40">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-gray-500">Subtotal <span className="text-[10px]">(+5% VAT at checkout)</span></span>
              <span className="font-black text-gray-900 dark:text-white">{aed(cart.subtotal)}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => go('/products')} className="py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 text-xs font-extrabold text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-slate-800 transition">
                Keep shopping
              </button>
              <button onClick={() => go('/bookings')} className="py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-accent-600 text-white text-xs font-extrabold shadow-lg shadow-brand-500/25 hover:opacity-95 transition flex items-center justify-center gap-1">
                Checkout <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
