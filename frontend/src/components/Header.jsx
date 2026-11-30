import { Briefcase, CalendarCheck, Compass, Heart, LogOut, Menu, Moon, Package, ShoppingBag, Sparkles, Store, Sun, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

const navClass = ({ isActive }) =>
  `${isActive ? 'text-brand-600 dark:text-brand-400' : 'text-gray-800 dark:text-gray-100'} transition hover:text-brand-600 dark:hover:text-brand-400 flex items-center gap-1.5 relative`;

const iconBtn = 'relative p-2 rounded-xl border border-white/70 dark:border-slate-700 text-gray-800 dark:text-gray-200 bg-white/70 dark:bg-slate-800/70 hover:bg-white/90 transition shrink-0 shadow-sm';

function Badge({ count, color }) {
  if (!count) return null;
  return <span className={`absolute -top-1 -right-1 ${color} text-white text-[9px] w-3.5 h-3.5 rounded-full flex items-center justify-center font-bold`}>{count}</span>;
}

export default function Header() {
  const { user, counts, wishKeys, setWishlistOpen, dark, toggleDark, signOut } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const menuRef = useRef(null);

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const close = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenuOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const go = (path) => navigate(path);
  const mobileItem = 'flex items-center gap-3 w-full text-left py-2.5 font-bold text-gray-800 dark:text-white hover:text-brand-600 border-b border-gray-100 dark:border-slate-800/60';

  return (
    <header className="fixed top-3 left-2 right-2 sm:left-6 sm:right-6 max-w-7xl mx-auto z-40">
      <div className="bg-white/85 dark:bg-slate-900/85 backdrop-blur-2xl border border-white/90 dark:border-slate-800/90 rounded-[2.5rem] shadow-2xl px-3 sm:px-5 py-4 sm:py-5 flex items-center justify-between gap-1 transition-all duration-300">
        <div className="flex items-center gap-1.5 cursor-pointer shrink-0 min-w-0" onClick={() => go('/')}>
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-tr from-brand-600 via-rose-500 to-accent-600 flex items-center justify-center text-white shadow-md shadow-brand-500/40 shrink-0">
            <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="truncate">
            <span className="text-xs sm:text-base font-extrabold bg-gradient-to-r from-gray-900 via-brand-600 to-accent-600 dark:from-white dark:via-brand-400 dark:to-accent-400 bg-clip-text text-transparent truncate block">Salon Assist</span>
            <p className="text-[8px] sm:text-[9px] font-extrabold text-gray-500 dark:text-gray-400 tracking-wider uppercase truncate">Salons &amp; Services</p>
          </div>
        </div>

        <nav className="hidden md:flex items-center gap-5 font-semibold text-xs sm:text-sm shrink-0">
          <NavLink to="/" end className={navClass}><Compass className="w-4 h-4" /> Explore</NavLink>
          <NavLink to="/salons" className={navClass}><Store className="w-4 h-4" /> Salons</NavLink>
          <NavLink to="/products" className={navClass}><Package className="w-4 h-4" /> Products</NavLink>
          <NavLink to="/bookings" className={navClass}>
            <CalendarCheck className="w-4 h-4" /> Bookings
            {counts.bookings > 0 && (
              <span className="absolute -top-1 -right-2 bg-brand-500 text-white text-[9px] w-3.5 h-3.5 rounded-full flex items-center justify-center font-bold">{counts.bookings}</span>
            )}
          </NavLink>
          <NavLink to="/partner" className={navClass}><Briefcase className="w-4 h-4" /> Partner</NavLink>
        </nav>

        <div className="flex items-center gap-1 shrink-0">
          <button onClick={() => setWishlistOpen(true)} className={iconBtn} title="Favorites">
            <Heart className="w-4 h-4 text-rose-500" />
            <Badge count={wishKeys.size} color="bg-rose-500" />
          </button>
          <button onClick={() => go('/bookings')} className={iconBtn} title="Cart">
            <ShoppingBag className="w-4 h-4 text-amber-500" />
            <Badge count={counts.cart} color="bg-amber-500" />
          </button>

          <div className="relative" ref={menuRef}>
            <button
              onClick={() => (user ? setMenuOpen((o) => !o) : go('/login'))}
              className="p-2 rounded-xl border border-white/70 dark:border-slate-700 text-white bg-gradient-to-r from-gray-900 to-gray-800 dark:from-brand-600 dark:to-accent-600 hover:opacity-95 transition shrink-0 shadow-sm"
              title={user ? user.name : 'Sign In'}
            >
              {user ? <span className="w-4 h-4 flex items-center justify-center text-[11px] font-black">{user.name[0]}</span> : <User className="w-4 h-4" />}
            </button>
            {menuOpen && user && (
              <div className="absolute right-0 mt-3 w-60 rounded-3xl border border-gray-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl p-4 shadow-2xl space-y-1 modal-in">
                <div className="pb-3 mb-1 border-b border-gray-100 dark:border-slate-800">
                  <p className="text-sm font-extrabold text-gray-900 dark:text-white truncate">{user.name}</p>
                  <p className="text-xs text-gray-500 truncate">{user.email}</p>
                </div>
                <button onClick={() => go(user.role === 'business' ? '/partner' : '/bookings')} className="flex items-center gap-2 w-full py-2 text-sm font-bold text-gray-800 dark:text-gray-100 hover:text-brand-600">
                  {user.role === 'business' ? <Briefcase className="w-4 h-4 text-brand-500" /> : <CalendarCheck className="w-4 h-4 text-brand-500" />}
                  {user.role === 'business' ? 'Partner Dashboard' : 'My Bookings'}
                </button>
                <button onClick={toggleDark} className="flex items-center gap-2 w-full py-2 text-sm font-bold text-gray-800 dark:text-gray-100 hover:text-brand-600">
                  {dark ? <Sun className="w-4 h-4 text-brand-500" /> : <Moon className="w-4 h-4 text-brand-500" />} {dark ? 'Light Mode' : 'Dark Mode'}
                </button>
                <button onClick={signOut} className="flex items-center gap-2 w-full py-2 text-sm font-bold text-rose-600 hover:underline">
                  <LogOut className="w-4 h-4" /> Sign Out
                </button>
              </div>
            )}
          </div>

          <button onClick={() => setMobileOpen((o) => !o)} className="md:hidden p-2 rounded-xl border border-white/70 dark:border-slate-700 text-gray-800 dark:text-gray-200 bg-white/70 dark:bg-slate-800/70 hover:bg-white/90 shrink-0 shadow-sm" title="Menu">
            <Menu className="w-4 h-4" />
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden mt-2 rounded-3xl border border-gray-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl px-6 py-6 space-y-4 shadow-2xl transition-all">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800/60">
            <span className="text-sm font-bold text-gray-800 dark:text-white">Theme Mode</span>
            <button onClick={toggleDark} className="p-2.5 rounded-2xl border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-slate-800 hover:bg-gray-100 transition shadow-sm" title="Toggle Theme">
              {dark ? <Sun className="w-4 h-4 text-brand-500" /> : <Moon className="w-4 h-4 text-brand-500" />}
            </button>
          </div>
          <button onClick={() => go('/')} className={mobileItem}><Compass className="w-5 h-5 text-brand-500" /> Explore Services</button>
          <button onClick={() => go('/salons')} className={mobileItem}><Store className="w-5 h-5 text-accent-500" /> Salons &amp; Providers</button>
          <button onClick={() => go('/products')} className={mobileItem}><Package className="w-5 h-5 text-amber-500" /> Products Shop</button>
          <button onClick={() => go('/bookings')} className={mobileItem}><CalendarCheck className="w-5 h-5 text-emerald-500" /> My Bookings &amp; Cart</button>
          {user ? (
            <button onClick={signOut} className="flex items-center gap-3 w-full text-left py-2.5 font-bold text-brand-600 border-b border-gray-100 dark:border-slate-800/60">
              <LogOut className="w-5 h-5 text-brand-600" /> Sign Out ({user.name.split(' ')[0]})
            </button>
          ) : (
            <button onClick={() => go('/login')} className="flex items-center gap-3 w-full text-left py-2.5 font-bold text-brand-600 border-b border-gray-100 dark:border-slate-800/60">
              <User className="w-5 h-5 text-brand-600" /> Sign In / Register
            </button>
          )}
          <button onClick={() => go('/partner')} className="flex items-center gap-3 w-full text-left py-2.5 font-bold text-brand-600">
            <Briefcase className="w-5 h-5 text-brand-600" /> Partner Portal
          </button>
        </div>
      )}
    </header>
  );
}
