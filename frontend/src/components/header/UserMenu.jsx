import { useApp } from '../../context/AppContext';
import { Briefcase, CalendarCheck, Heart, LogOut, Moon, Receipt, Sun } from '../../icons';
import { useNavigate } from '../../router';

export function Avatar({ user, size = 'w-8 h-8', text = 'text-xs' }) {
  if (user.avatar_url) return <img src={user.avatar_url} alt="" className={`${size} rounded-full object-cover`} />;
  const initials = user.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return (
    <span className={`${size} ${text} rounded-full bg-gradient-to-tr from-brand-600 via-rose-500 to-accent-600 text-white font-black flex items-center justify-center`}>
      {initials}
    </span>
  );
}

/** Signed-in account dropdown. */
export default function UserMenu({ onClose }) {
  const { user, dark, toggleDark, signOut, setWishlistOpen, counts, wishKeys } = useApp();
  const navigate = useNavigate();
  const go = (path) => { onClose(); navigate(path); };
  const isBusiness = user.role === 'business';

  const item = 'flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-bold text-gray-800 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-slate-800 transition';
  const count = 'ml-auto px-2 py-0.5 rounded-full text-[10px] font-black';

  return (
    <div className="absolute right-0 mt-3 w-72 rounded-3xl border border-gray-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl p-2 shadow-2xl modal-in">
      <div className="flex items-center gap-3 p-3 mb-1 rounded-2xl bg-gradient-to-r from-brand-50 to-accent-50 dark:from-slate-800 dark:to-slate-800">
        <Avatar user={user} size="w-11 h-11" text="text-sm" />
        <div className="min-w-0">
          <p className="text-sm font-extrabold text-gray-900 dark:text-white truncate">{user.name}</p>
          <p className="text-[11px] text-gray-500 truncate">{user.email}</p>
          <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 text-[9px] font-black uppercase tracking-wider text-brand-600">
            {isBusiness ? 'Business partner' : 'Customer'}
          </span>
        </div>
      </div>

      {isBusiness ? (
        <button onClick={() => go('/partner')} className={item}><Briefcase className="w-4 h-4 text-brand-500" /> Partner Dashboard</button>
      ) : (
        <>
          <button onClick={() => go('/bookings')} className={item}>
            <CalendarCheck className="w-4 h-4 text-emerald-500" /> My Bookings
            {counts.bookings > 0 && <span className={`${count} bg-emerald-50 dark:bg-emerald-950 text-emerald-600`}>{counts.bookings}</span>}
          </button>
          <button onClick={() => go('/bookings')} className={item}>
            <Receipt className="w-4 h-4 text-amber-500" /> Cart &amp; Orders
            {counts.cart > 0 && <span className={`${count} bg-amber-50 dark:bg-amber-950 text-amber-600`}>{counts.cart}</span>}
          </button>
          <button onClick={() => { onClose(); setWishlistOpen(true); }} className={item}>
            <Heart className="w-4 h-4 text-rose-500" /> Favorites
            {wishKeys.size > 0 && <span className={`${count} bg-rose-50 dark:bg-rose-950 text-rose-600`}>{wishKeys.size}</span>}
          </button>
        </>
      )}

      <button onClick={toggleDark} className={item}>
        {dark ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-accent-500" />}
        {dark ? 'Light mode' : 'Dark mode'}
      </button>

      <div className="my-1 border-t border-gray-100 dark:border-slate-800" />
      <button onClick={() => { onClose(); signOut(); }} className={`${item} text-rose-600 dark:text-rose-400`}>
        <LogOut className="w-4 h-4" /> Sign out
      </button>
    </div>
  );
}
