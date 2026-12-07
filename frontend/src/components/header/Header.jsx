import { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Briefcase, CalendarCheck, ChevronDown, Compass, Heart, LogIn, LogOut, Menu, Moon, Package, ShoppingBag, Sparkles, Store, Sun,
  UserPlus, Users, X,
} from '../../icons';
import { NavLink, useLocation, useNavigate } from '../../router';
import CartMenu from './CartMenu';
import UserMenu, { Avatar } from './UserMenu';

const NAV = [
  { to: '/', label: 'Explore', Icon: Compass, end: true },
  { to: '/salons', label: 'Businesses', Icon: Store },
  { to: '/masters', label: 'Masters', Icon: Users },
  { to: '/products', label: 'Shop', Icon: Package },
  { to: '/bookings', label: 'Bookings', Icon: CalendarCheck, badge: 'bookings' },
];

const navClass = ({ isActive }) =>
  `relative flex items-center gap-1.5 px-2.5 xl:px-3 py-2 rounded-xl transition ${
    isActive
      ? 'text-brand-600 dark:text-brand-400 bg-brand-50/80 dark:bg-brand-500/10'
      : 'text-gray-800 dark:text-gray-100 hover:text-brand-600 dark:hover:text-brand-400 hover:bg-gray-50/80 dark:hover:bg-slate-800/60'
  }`;

const iconBtn = 'relative p-2 rounded-xl border border-white/70 dark:border-slate-700 text-gray-800 dark:text-gray-200 bg-white/70 dark:bg-slate-800/70 hover:bg-white/90 dark:hover:bg-slate-800 transition shrink-0 shadow-sm';

/** Count bubble that "pops" whenever the number changes. */
function Badge({ count, color }) {
  if (!count) return null;
  return (
    <span key={count} className={`badge-pop absolute -top-1.5 -right-1.5 min-w-[1.1rem] h-[1.1rem] px-1 ${color} text-white text-[9px] rounded-full flex items-center justify-center font-black ring-2 ring-white dark:ring-slate-900`}>
      {count > 99 ? '99+' : count}
    </span>
  );
}

/** Closes a dropdown when clicking outside it. */
function useOutside(ref, onOutside) {
  useEffect(() => {
    const handler = (e) => ref.current && !ref.current.contains(e.target) && onOutside();
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [ref, onOutside]);
}

export default function Header() {
  const { user, counts, wishKeys, setWishlistOpen, dark, toggleDark, signOut } = useApp();
  const [menu, setMenu] = useState(null); // 'cart' | 'user' | null
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const cartRef = useRef(null);
  const userRef = useRef(null);

  useEffect(() => {
    setMenu(null);
    setMobileOpen(false);
  }, [pathname]);

  useOutside(cartRef, () => setMenu((m) => (m === 'cart' ? null : m)));
  useOutside(userRef, () => setMenu((m) => (m === 'user' ? null : m)));

  const toggle = (name) => setMenu((m) => (m === name ? null : name));
  const go = (path) => { setMobileOpen(false); navigate(path); };
  const isBusiness = user?.role === 'business';

  const mobileItem = 'flex items-center gap-3 w-full text-left py-2.5 font-bold text-gray-800 dark:text-white hover:text-brand-600 border-b border-gray-100 dark:border-slate-800/60';

  return (
    <header className="fixed top-3 left-2 right-2 sm:left-6 sm:right-6 max-w-[1600px] mx-auto z-40">
      <div className="bg-white/85 dark:bg-slate-900/85 backdrop-blur-2xl border border-white/90 dark:border-slate-800/90 rounded-[1.75rem] sm:rounded-[2rem] shadow-2xl px-2.5 sm:px-4 py-2 sm:py-2.5 flex items-center justify-between gap-2 transition-all duration-300">
        {/* Brand */}
        <button type="button" className="flex items-center gap-1.5 shrink-0 min-w-0 text-left" onClick={() => go('/')} aria-label="Salon Assist home">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-[0.9rem] bg-gradient-to-tr from-brand-600 via-rose-500 to-accent-600 flex items-center justify-center text-white shadow-md shadow-brand-500/40 shrink-0">
            <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="truncate">
            <span className="text-sm sm:text-[15px] font-extrabold bg-gradient-to-r from-gray-900 via-brand-600 to-accent-600 dark:from-white dark:via-brand-400 dark:to-accent-400 bg-clip-text text-transparent truncate block">Salon Assist</span>
            <span className="block text-[8px] sm:text-[9px] font-extrabold text-gray-500 dark:text-gray-400 tracking-wider uppercase truncate">Salons &amp; Services</span>
          </div>
        </button>

        {/* Primary navigation */}
        <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1 font-semibold text-[13px] 2xl:text-sm" aria-label="Main">
          {NAV.map(({ to, label, Icon, end, badge }) => (
            <NavLink key={to} to={to} end={end} className={navClass}>
              <Icon className="w-4 h-4" /> {label}
              {badge && counts[badge] > 0 && (
                <span className="ml-0.5 px-1.5 py-px rounded-full bg-brand-500 text-white text-[9px] font-black">{counts[badge]}</span>
              )}
            </NavLink>
          ))}
          {!isBusiness && (
            <NavLink to="/partner" className={({ isActive }) => `ml-1 hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-extrabold transition ${isActive ? 'border-brand-500 text-brand-600' : 'border-gray-200 dark:border-slate-700 text-gray-600 dark:text-gray-300 hover:border-brand-300 hover:text-brand-600'}`}>
              <Briefcase className="w-3.5 h-3.5" /> For Business
            </NavLink>
          )}
          {isBusiness && (
            <NavLink to="/partner" className={navClass}><Briefcase className="w-4 h-4" /> Dashboard</NavLink>
          )}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button onClick={toggleDark} className={`${iconBtn} hidden sm:block`} title={dark ? 'Light mode' : 'Dark mode'} aria-label="Toggle theme">
            {dark ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-accent-500" />}
          </button>

          <button onClick={() => setWishlistOpen(true)} className={iconBtn} title="Favorites" aria-label={`Favorites (${wishKeys.size})`}>
            <Heart className={`w-4 h-4 text-rose-500 ${wishKeys.size ? 'fill-rose-500' : ''}`} />
            <Badge count={wishKeys.size} color="bg-rose-500" />
          </button>

          <div className="relative" ref={cartRef}>
            <button onClick={() => toggle('cart')} className={`${iconBtn} ${menu === 'cart' ? 'ring-2 ring-amber-300' : ''}`} title="Cart" aria-label={`Cart (${counts.cart})`} aria-expanded={menu === 'cart'}>
              <ShoppingBag className="w-4 h-4 text-amber-500" />
              <Badge count={counts.cart} color="bg-amber-500" />
            </button>
            {menu === 'cart' && <CartMenu onClose={() => setMenu(null)} />}
          </div>

          {user ? (
            <div className="relative" ref={userRef}>
              <button
                onClick={() => toggle('user')}
                aria-label="Account menu"
                aria-expanded={menu === 'user'}
                className={`flex items-center gap-2 pl-1 pr-1 sm:pr-3 py-1 rounded-2xl border border-white/70 dark:border-slate-700 bg-white/70 dark:bg-slate-800/70 hover:bg-white/90 dark:hover:bg-slate-800 shadow-sm transition ${menu === 'user' ? 'ring-2 ring-brand-300' : ''}`}
              >
                <Avatar user={user} />
                <span className="hidden sm:block text-xs font-extrabold text-gray-900 dark:text-white max-w-[6rem] truncate">{user.name.split(' ')[0]}</span>
                <ChevronDown className={`hidden sm:block w-3.5 h-3.5 text-gray-400 transition-transform ${menu === 'user' ? 'rotate-180' : ''}`} />
              </button>
              {menu === 'user' && <UserMenu onClose={() => setMenu(null)} />}
            </div>
          ) : (
            <>
              <button onClick={() => go('/login')} className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl text-[13px] font-bold text-gray-800 dark:text-gray-100 hover:text-brand-600 hover:bg-gray-50/80 dark:hover:bg-slate-800/60 transition">
                <LogIn className="w-4 h-4" /> Sign in
              </button>
              <button onClick={() => go('/login?mode=register')} className="flex items-center gap-1.5 px-2.5 sm:px-4 py-2 rounded-xl bg-gradient-to-r from-brand-600 via-rose-500 to-accent-600 animate-gradient text-white text-[13px] font-bold shadow-lg shadow-brand-500/30 hover:opacity-95 transition">
                <UserPlus className="w-4 h-4" /> <span className="hidden sm:inline">Sign up</span>
              </button>
            </>
          )}

          <button onClick={() => setMobileOpen((o) => !o)} className={`${iconBtn} lg:hidden`} aria-label="Menu" aria-expanded={mobileOpen}>
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile / tablet menu */}
      {mobileOpen && (
        <div className="lg:hidden mt-2 rounded-3xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-6 space-y-4 shadow-2xl modal-in max-h-[calc(100vh-7rem)] overflow-y-auto">
          {user ? (
            <div className="flex items-center gap-3 pb-4 border-b border-gray-100 dark:border-slate-800/60">
              <Avatar user={user} size="w-11 h-11" text="text-sm" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-extrabold text-gray-900 dark:text-white truncate">{user.name}</p>
                <p className="text-xs text-gray-500 truncate">{user.email}</p>
              </div>
              <button onClick={() => { setMobileOpen(false); signOut(); }} className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950 text-rose-600" aria-label="Sign out">
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 pb-4 border-b border-gray-100 dark:border-slate-800/60">
              <button onClick={() => go('/login')} className="flex items-center justify-center gap-1.5 py-3 rounded-2xl border border-gray-200 dark:border-slate-700 text-sm font-extrabold text-gray-900 dark:text-white">
                <LogIn className="w-4 h-4" /> Sign in
              </button>
              <button onClick={() => go('/login?mode=register')} className="flex items-center justify-center gap-1.5 py-3 rounded-2xl bg-gradient-to-r from-brand-600 to-accent-600 text-white text-sm font-extrabold shadow-lg">
                <UserPlus className="w-4 h-4" /> Sign up
              </button>
            </div>
          )}

          {NAV.map(({ to, label, Icon, badge }) => (
            <button key={to} onClick={() => go(to)} className={`${mobileItem} ${pathname === to ? 'text-brand-600 dark:text-brand-400' : ''}`}>
              <Icon className="w-5 h-5 text-brand-500" /> {label}
              {badge && counts[badge] > 0 && <span className="ml-auto px-2 py-0.5 rounded-full bg-brand-500 text-white text-[10px] font-black">{counts[badge]}</span>}
            </button>
          ))}
          <button onClick={() => go('/partner')} className={mobileItem}>
            <Briefcase className="w-5 h-5 text-accent-500" /> {isBusiness ? 'Partner Dashboard' : 'For Business'}
          </button>

          <div className="flex items-center justify-between pt-1">
            <span className="text-sm font-bold text-gray-800 dark:text-white">Theme</span>
            <button onClick={toggleDark} className="flex items-center gap-2 px-3 py-2 rounded-2xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs font-extrabold text-gray-800 dark:text-gray-100">
              {dark ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-accent-500" />} {dark ? 'Light' : 'Dark'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
