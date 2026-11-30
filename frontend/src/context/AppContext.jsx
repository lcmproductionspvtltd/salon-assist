import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, tokenStore } from '../api/client';

const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

const EMPTY_FILTERS = { sort: null, maxPrice: null, place: null, gender: null };

export function AppProvider({ children }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [wishKeys, setWishKeys] = useState(new Set());
  const [counts, setCounts] = useState({ bookings: 0, cart: 0 });
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  const [toast, setToast] = useState({ msg: '', visible: false });
  const toastTimer = useRef(null);

  // Modal state lives here so any page can open any modal.
  const [bookingFor, setBookingFor] = useState(null); // { vendor, serviceId }
  const [payment, setPayment] = useState(null); // { amount, submit }
  const [receipt, setReceipt] = useState(null);
  const [masterId, setMasterId] = useState(null);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [aiVendor, setAiVendor] = useState(undefined); // undefined = closed
  const [filterOpen, setFilterOpen] = useState(false);
  const [filters, setFilters] = useState(EMPTY_FILTERS);

  const showToast = useCallback((msg) => {
    clearTimeout(toastTimer.current);
    setToast({ msg, visible: true });
    toastTimer.current = setTimeout(() => setToast((t) => ({ ...t, visible: false })), 3500);
  }, []);

  const refreshCounts = useCallback(async () => {
    if (!tokenStore.get()) {
      setCounts({ bookings: 0, cart: 0 });
      setWishKeys(new Set());
      return;
    }
    try {
      const [bookings, cart, wish] = await Promise.all([api.get('/api/bookings'), api.get('/api/cart'), api.get('/api/wishlist')]);
      setCounts({ bookings: bookings.filter((b) => b.status === 'Confirmed').length, cart: cart.count });
      setWishKeys(new Set(wish.keys));
    } catch {
      /* counts are cosmetic; ignore */
    }
  }, []);

  useEffect(() => {
    if (!tokenStore.get()) {
      setAuthReady(true);
      return;
    }
    api
      .get('/api/auth/me')
      .then((me) => setUser(me))
      .catch(() => tokenStore.clear())
      .finally(() => setAuthReady(true));
  }, []);

  useEffect(() => {
    if (authReady) refreshCounts();
  }, [authReady, user, refreshCounts]);

  const signIn = useCallback((session) => {
    tokenStore.set(session.token);
    setUser(session.user);
  }, []);

  const signOut = useCallback(() => {
    tokenStore.clear();
    setUser(null);
    setCounts({ bookings: 0, cart: 0 });
    setWishKeys(new Set());
    showToast('Signed out. See you soon!');
    navigate('/');
  }, [navigate, showToast]);

  /** Returns true when signed in; otherwise nudges to the login page. */
  const requireAuth = useCallback(
    (message = 'Please sign in to continue.') => {
      if (user) return true;
      showToast(message);
      navigate('/login');
      return false;
    },
    [user, navigate, showToast],
  );

  const toggleWish = useCallback(
    async (type, id) => {
      if (!requireAuth('Sign in to save favorites.')) return;
      try {
        const { saved } = await api.post('/api/wishlist/toggle', { item_type: type, item_id: id });
        setWishKeys((prev) => {
          const next = new Set(prev);
          saved ? next.add(`${type}:${id}`) : next.delete(`${type}:${id}`);
          return next;
        });
        const label = { vendor: 'favorite salons', product: 'wishlist', freelancer: 'favorites' }[type];
        showToast(saved ? `Added to your ${label}` : `Removed from ${label}`);
      } catch (e) {
        showToast(e.message);
      }
    },
    [requireAuth, showToast],
  );

  const addToCart = useCallback(
    async (body, label) => {
      if (!requireAuth('Sign in to start shopping.')) return false;
      try {
        const cart = await api.post('/api/cart', body);
        setCounts((c) => ({ ...c, cart: cart.count }));
        showToast(label ? `Added "${label}" to cart successfully!` : 'Added to cart!');
        return true;
      } catch (e) {
        showToast(e.message);
        return false;
      }
    },
    [requireAuth, showToast],
  );

  const toggleDark = useCallback(() => {
    const isDark = document.documentElement.classList.toggle('dark');
    try {
      localStorage.setItem('sa-theme', isDark ? 'dark' : 'light');
    } catch {
      /* private mode */
    }
    setDark(isDark);
    showToast(isDark ? 'Switched to Dark Mode' : 'Switched to Light Mode');
  }, [showToast]);

  const value = useMemo(
    () => ({
      user, authReady, signIn, signOut, requireAuth,
      wishKeys, toggleWish, isWished: (type, id) => wishKeys.has(`${type}:${id}`),
      counts, refreshCounts, setCounts, addToCart,
      dark, toggleDark,
      toast, showToast,
      bookingFor, openBooking: (vendor, serviceId = null) => setBookingFor({ vendor, serviceId }), closeBooking: () => setBookingFor(null),
      payment, openPayment: setPayment, closePayment: () => setPayment(null),
      receipt, openReceipt: setReceipt, closeReceipt: () => setReceipt(null),
      masterId, openMaster: setMasterId, closeMaster: () => setMasterId(null),
      wishlistOpen, setWishlistOpen,
      aiVendor, openAi: (vendor) => setAiVendor(vendor || null), closeAi: () => setAiVendor(undefined),
      filterOpen, setFilterOpen, filters, setFilters, resetFilters: () => setFilters(EMPTY_FILTERS),
    }),
    [user, authReady, signIn, signOut, requireAuth, wishKeys, toggleWish, counts, refreshCounts, addToCart, dark, toggleDark, toast,
      showToast, bookingFor, payment, receipt, masterId, wishlistOpen, aiVendor, filterOpen, filters],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
