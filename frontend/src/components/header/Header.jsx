import { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Briefcase, CalendarCheck, ChevronDown, Compass, Heart, LogIn, LogOut, Menu, Moon, Package, Search, ShoppingBag, Sparkles, Store, Sun,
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

/* One size for every control in the bar: 40px tall, fully rounded. */
const navClass = ({ isActive }) =>
  `relative h-9 flex items-center gap-1.5 px-3 xl:px-3.5 rounded-full text-[13px] font-bold whitespace-nowrap transition ${
    isActive
      ? 'bg-white dark:bg-slate-700 text-gray-900 dark:text-white shadow-[0_2px_10px_rgba(15,23,42,0.08)]'
      : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
  }`;

const iconBtn = 'relative w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition';
const divider = 'hidden sm:block w-px h-6 bg-gray-200 dark:bg-slate-700 mx-1';

/** Count bubble that "pops" whenever the number changes. */
function Badge({ count }) {
  if (!count) return null;
  return (
    <span key={count} className="badge-pop absolute top-0.5 right-0.5 min-w-[1.05rem] h-[1.05rem] px-1 bg-gradient-to-r from-brand-600 to-accent-600 text-white text-[9px] rounded-full flex items-center justify-center font-black ring-2 ring-white dark:ring-slate-900">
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
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const cartRef = useRef(null);
  const userRef = useRef(null);

  useEffect(() => {
    setMenu(null);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useOutside(cartRef, () => setMenu((m) => (m === 'cart' ? null : m)));
  useOutside(userRef, () => setMenu((m) => (m === 'user' ? null : m)));

  const toggle = (name) => setMenu((m) => (m === name ? null : name));
  const go = (path) => { setMobileOpen(false); navigate(path); };
  const isBusiness = user?.role === 'business';

  /* Search button: on the home page jump to the hero search, elsewhere open Businesses. */
  const openSearch = () => {
    setMobileOpen(false);
    if (pathname === '/') window.dispatchEvent(new CustomEvent('hero-search:open'));
    else navigate('/salons');
  };

  const mobileItem = 'flex items-center gap-3 w-full text-left px-3 py-3 rounded-2xl font-bold text-gray-800 dark:text-white hover:bg-gray-50 dark:hover:bg-slate-800 transition';

  return (
    <header className="fixed top-3 left-2 right-2 sm:left-6 sm:right-6 max-w-[1600px] mx-auto z-40">
      <div
        className={`h-16 grid grid-cols-[auto_1fr_auto] items-center gap-3 px-3 sm:px-4 rounded-full border backdrop-blur-2xl transition-all duration-300 ${
          scrolled
            ? 'bg-white/95 dark:bg-slate-900/95 border-gray-200/70 dark:border-slate-800 shadow-[0_10px_40px_rgba(15,23,42,0.12)]'
            : 'bg-white/85 dark:bg-slate-900/85 border-white/80 dark:border-slate-800/80 shadow-[0_10px_40px_rgba(15,23,42,0.18)]'
        }`}
      >
        {/* Brand */}
        <button type="button" className="flex items-center gap-2.5 min-w-0 text-left justify-self-start" onClick={() => go('/')} aria-label="Salon Assist home">
          <span className="w-10 h-10 rounded-full bg-gradient-to-tr from-brand-600 via-rose-500 to-accent-600 flex items-center justify-center text-white shadow-md shadow-brand-500/40 shrink-0">
            <Sparkles className="w-[18px] h-[18px]" />
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block text-[15px] font-black tracking-tight text-gray-900 dark:text-white truncate">
              Salon<span className="bg-gradient-to-r from-brand-600 to-accent-600 bg-clip-text text-transparent"> Assist</span>
            </span>
            <span className="hidden sm:block text-[10px] font-bold text-gray-500 dark:text-gray-400 truncate">Book any service, salon first</span>
          </span>
        </button>

        {/* Primary navigation: one segmented pill, centred */}
        <nav className="hidden xl:flex items-center gap-0.5 p-1 rounded-full bg-gray-100/80 dark:bg-slate-800/80 justify-self-center" aria-label="Main">
          {NAV.map(({ to, label, Icon, end, badge }) => (
            <NavLink key={to} to={to} end={end} className={navClass}>
              <Icon className="w-4 h-4" /> {label}
              {badge && counts[badge] > 0 && (
                <span className="min-w-[1.1rem] h-[1.1rem] px-1 rounded-full bg-brand-600 text-white text-[9px] font-black flex items-center justify-center">{counts[badge]}</span>
              )}
            </NavLink>
          ))}
          {isBusiness && (
            <NavLink to="/partner" className={navClass}><Briefcase className="w-4 h-4" /> Dashboard</NavLink>
          )}
        </nav>

        {/* Actions: same-size round buttons, then account */}
        <div className="flex items-center justify-self-end gap-0.5 sm:gap-1">
          {!isBusiness && (
            <NavLink
              to="/partner"
              title="For Business"
              aria-label="For Business"
              className={({ isActive }) => `hidden xl:flex h-10 items-center gap-1.5 px-3 2xl:px-4 mr-0.5 rounded-full text-[13px] font-bold whitespace-nowrap transition ${
                isActive ? 'text-brand-600 bg-brand-50 dark:bg-slate-800' : 'text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800'
              }`}
            >
              <Briefcase className="w-[18px] h-[18px] 2xl:w-4 2xl:h-4" /> <span className="hidden 2xl:inline">For Business</span>
            </NavLink>
          )}

          <button type="button" onClick={openSearch} className={iconBtn} title="Search" aria-label="Search">
            <Search className="w-[18px] h-[18px]" />
          </button>
          <button type="button" onClick={toggleDark} className={`${iconBtn} hidden sm:flex`} title={dark ? 'Light mode' : 'Dark mode'} aria-label="Toggle theme">
            {dark ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
          </button>
          <button type="button" onClick={() => setWishlistOpen(true)} className={iconBtn} title="Favorites" aria-label={`Favorites (${wishKeys.size})`}>
            <Heart className={`w-[18px] h-[18px] ${wishKeys.size ? 'fill-rose-500 text-rose-500' : ''}`} />
            <Badge count={wishKeys.size} />
          </button>
          <div className="relative" ref={cartRef}>
            <button
              type="button"
              onClick={() => toggle('cart')}
              className={`${iconBtn} ${menu === 'cart' ? 'bg-gray-100 dark:bg-slate-800' : ''}`}
              title="Cart"
              aria-label={`Cart (${counts.cart})`}
              aria-expanded={menu === 'cart'}
            >
              <ShoppingBag className="w-[18px] h-[18px]" />
              <Badge count={counts.cart} />
            </button>
            {menu === 'cart' && <CartMenu onClose={() => setMenu(null)} />}
          </div>

          <span className={divider} />

          {user ? (
            <div className="relative" ref={userRef}>
              <button
                type="button"
                onClick={() => toggle('user')}
                aria-label="Account menu"
                aria-expanded={menu === 'user'}
                className={`h-10 flex items-center gap-2 pl-1 pr-1 sm:pr-3 rounded-full border border-gray-200 dark:border-slate-700 hover:shadow-md transition ${menu === 'user' ? 'shadow-md' : ''}`}
              >
                <Avatar user={user} />
                <span className="hidden sm:block text-[13px] font-bold text-gray-900 dark:text-white max-w-[6rem] truncate">{user.name.split(' ')[0]}</span>
                <ChevronDown className={`hidden sm:block w-3.5 h-3.5 text-gray-400 transition-transform ${menu === 'user' ? 'rotate-180' : ''}`} />
              </button>
              {menu === 'user' && <UserMenu onClose={() => setMenu(null)} />}
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-1">
              <button type="button" onClick={() => go('/login')} className="h-10 flex items-center gap-1.5 px-4 rounded-full whitespace-nowrap text-[13px] font-bold text-gray-800 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-slate-800 transition">
                <LogIn className="w-4 h-4" /> Sign in
              </button>
              <button type="button" onClick={() => go('/login?mode=register')} className="h-10 flex items-center gap-1.5 px-5 rounded-full whitespace-nowrap bg-gradient-to-r from-brand-600 to-accent-600 text-white text-[13px] font-bold shadow-md shadow-brand-500/30 hover:shadow-lg hover:shadow-brand-500/40 transition">
                <UserPlus className="w-4 h-4" /> Sign up
              </button>
            </div>
          )}

          <button type="button" onClick={() => setMobileOpen((o) => !o)} className={`${iconBtn} xl:hidden ${mobileOpen ? 'bg-gray-100 dark:bg-slate-800' : ''}`} aria-label="Menu" aria-expanded={mobileOpen}>
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile / tablet menu */}
      {mobileOpen && (
        <div className="xl:hidden mt-2 rounded-[1.75rem] border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-2xl modal-in max-h-[calc(100vh-7rem)] overflow-y-auto">
          {user ? (
            <div className="flex items-center gap-3 p-3 mb-2 rounded-2xl bg-gray-50 dark:bg-slate-800">
              <Avatar user={user} size="w-11 h-11" text="text-sm" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-extrabold text-gray-900 dark:text-white truncate">{user.name}</p>
                <p className="text-xs text-gray-500 truncate">{user.email}</p>
              </div>
              <button type="button" onClick={() => { setMobileOpen(false); signOut(); }} className="w-10 h-10 rounded-full bg-rose-50 dark:bg-rose-950 text-rose-600 flex items-center justify-center" aria-label="Sign out">
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 mb-2">
              <button type="button" onClick={() => go('/login')} className="h-12 flex items-center justify-center gap-1.5 rounded-full border border-gray-200 dark:border-slate-700 text-sm font-bold text-gray-900 dark:text-white">
                <LogIn className="w-4 h-4" /> Sign in
              </button>
              <button type="button" onClick={() => go('/login?mode=register')} className="h-12 flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-brand-600 to-accent-600 text-white text-sm font-bold shadow-lg shadow-brand-500/30">
                <UserPlus className="w-4 h-4" /> Sign up
              </button>
            </div>
          )}

          {NAV.map(({ to, label, Icon, badge }) => (
            <button key={to} type="button" onClick={() => go(to)} className={`${mobileItem} ${pathname === to ? 'bg-brand-50 dark:bg-slate-800 text-brand-700 dark:text-brand-400' : ''}`}>
              <Icon className="w-5 h-5" /> {label}
              {badge && counts[badge] > 0 && <span className="ml-auto px-2 py-0.5 rounded-full bg-brand-600 text-white text-[10px] font-black">{counts[badge]}</span>}
            </button>
          ))}
          <button type="button" onClick={() => go('/partner')} className={mobileItem}>
            <Briefcase className="w-5 h-5" /> {isBusiness ? 'Partner Dashboard' : 'For Business'}
          </button>

          <div className="flex items-center justify-between mt-2 px-3 py-2 rounded-2xl bg-gray-50 dark:bg-slate-800">
            <span className="text-sm font-bold text-gray-800 dark:text-white">Appearance</span>
            <button type="button" onClick={toggleDark} className="h-9 flex items-center gap-2 px-3 rounded-full bg-white dark:bg-slate-700 shadow-sm text-xs font-bold text-gray-800 dark:text-gray-100">
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />} {dark ? 'Light' : 'Dark'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
