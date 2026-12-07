import { useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';
import { Calendar, Clock, MapPin, Search, Star } from '../icons';
import { HERO_SPOTLIGHTS, SERVICE_CATEGORIES, todayISO } from '../lib/utils';
import { useNavigate } from '../router';

// Self-hosted photos (see scripts/fetch_assets.sh).
const HERO_BG = '/images/hero-salon-2400.jpg';
const HERO_BG_FALLBACK = '/images/photo-1521590832167-7bcbfaa6381f.jpg';
const ROTATE_MS = 4500;

/* ------------------------------------------------------------------ data */

const cache = new Map();
const cached = (key, load) => {
  if (!cache.has(key)) cache.set(key, load().catch((e) => { cache.delete(key); throw e; }));
  return cache.get(key);
};

function addDays(iso, days) {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

const dayLabel = (offset, iso) =>
  offset === 0 ? 'Today' : offset === 1 ? 'Tomorrow' : new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long' });

/** Popularity-weighted rating: a 4.9 with 128 reviews beats a 5.0 with 3. */
const quality = (v) => v.rating * Math.log10(10 + (v.reviews_count || 0));

/** Attach a real provider (and a provider count for the chips) to each spotlight. */
function resolveSpotlights(vendors, masters) {
  const used = new Set();
  return HERO_SPOTLIGHTS.map((spot) => {
    let pool;
    let count;
    if (spot.kind === 'vendor') {
      const inCategory = (vendors || []).filter((v) => (v.categories || []).includes(spot.category));
      const extra = spot.alsoMasters ? (masters || []).filter((m) => m.category === spot.alsoMasters).length : 0;
      count = vendors && masters ? inCategory.length + extra : null;
      pool = inCategory.filter((v) => !spot.name || spot.name.test(v.name)).sort((a, b) => quality(b) - quality(a));
    } else {
      pool = (masters || []).filter((m) => spot.role.test(m.role)).sort((a, b) => b.rating - a.rating);
      const inTrade = spot.category ? (masters || []).filter((m) => m.category === spot.category) : pool;
      const companies = spot.alsoVendors ? (vendors || []).filter((v) => (v.categories || []).includes(spot.alsoVendors)).length : 0;
      count = vendors && masters ? inTrade.length + companies : null;
    }
    // Prefer a provider not already featured by an earlier spotlight.
    const provider = pool.find((p) => !used.has(`${spot.kind}:${p.id}`)) || pool[0] || null;
    if (provider) used.add(`${spot.kind}:${provider.id}`);
    return { ...spot, provider, count };
  });
}

/** Featured service + next real free slots (today, tomorrow, or the day after). */
function loadSpotlightBooking(spot) {
  const { kind, provider } = spot;
  return cached(`slots:${kind}:${provider.id}:${spot.word}`, async () => {
    let service;
    if (kind === 'vendor') {
      const detail = await cached(`vendor:${provider.id}`, () => api.get(`/api/vendors/${provider.id}`));
      const services = detail.services || [];
      service = (spot.service && services.find((s) => spot.service.test(s.name))) || services.find((s) => s.category === spot.category) || services[0];
    } else {
      service = provider.services[0];
    }
    if (!service) return { service: null, day: null, times: [] };

    const url = kind === 'vendor' ? `/api/vendors/${provider.id}/availability` : `/api/freelancers/${provider.id}/availability`;
    const today = todayISO();
    for (let offset = 0; offset < 3; offset += 1) {
      const date = addDays(today, offset);
      const res = await api.get(url, { date, service_ids: service.id });
      const times = res.slots.filter((s) => s.available).slice(0, 3).map((s) => s.time);
      if (times.length) return { service, day: dayLabel(offset, date), date, times };
    }
    return { service, day: null, times: [] };
  });
}

function useSpotlightBooking(spot) {
  const [state, setState] = useState({ loading: true });
  useEffect(() => {
    if (!spot?.provider) return undefined;
    let alive = true;
    setState({ loading: true });
    loadSpotlightBooking(spot)
      .then((data) => alive && setState({ loading: false, ...data }))
      .catch(() => alive && setState({ loading: false, times: [] }));
    return () => { alive = false; };
  }, [spot]);
  return state;
}

/* ------------------------------------------------------------------ pieces */

/**
 * Background scenes: one per kind of business we list (salon first). All photos
 * are served from /images, so nothing loads from outside the app.
 */
const HERO_SCENES = [
  { label: 'Salons & barbers', src: HERO_BG, position: '65% center' },
  { label: 'Spa & massage', src: '/images/photo-1540555700478-4be289fbecef.jpg', position: '70% center' },
  { label: 'Car care & repair', src: '/images/photo-1487754180451-c456f719a1fc.jpg', position: '70% center' },
  { label: 'Home services', src: '/images/photo-1621905251189-08b45d6a269e.jpg', position: '70% center' },
  { label: 'Pet grooming', src: '/images/photo-1516734212186-a967f81ad0d7.jpg', position: '70% center' },
  { label: 'Nails & beauty', src: '/images/photo-1604654894610-df63bc536371.jpg', position: 'center 35%' },
];
const SCENE_MS = 6500;

function useScene() {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    // Respect "reduce motion": keep the salon scene still.
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const id = setInterval(() => {
      if (!document.hidden) setIndex((i) => (i + 1) % HERO_SCENES.length);
    }, SCENE_MS);
    return () => clearInterval(id);
  }, []);
  return index;
}

function HeroBackground() {
  const active = useScene();
  // Only mount a scene once it's needed, so the first paint loads one photo.
  const [seen, setSeen] = useState(() => new Set([0, 1]));
  useEffect(() => {
    setSeen((prev) => (prev.has(active + 1) ? prev : new Set([...prev, active, (active + 1) % HERO_SCENES.length])));
  }, [active]);

  return (
    <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden bg-slate-950">
      {HERO_SCENES.map((scene, i) => seen.has(i) && (
        <img
          key={scene.src}
          src={scene.src}
          onError={i === 0 ? (e) => { if (!e.currentTarget.src.endsWith(HERO_BG_FALLBACK)) e.currentTarget.src = HERO_BG_FALLBACK; } : undefined}
          alt=""
          fetchpriority={i === 0 ? 'high' : 'low'}
          decoding="async"
          style={{ objectPosition: scene.position, opacity: i === active ? 1 : 0, transition: 'opacity 1600ms ease-in-out' }}
          className={`absolute inset-0 w-full h-full object-cover ${i === active ? 'hero-kenburns' : ''}`}
        />
      ))}
      <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/75 to-slate-950/20" />
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/50 via-transparent to-slate-950/40" />
    </div>
  );
}

function ServiceChips({ spotlights, onGo }) {
  const chips = spotlights.filter((s) => s.chip);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-semibold text-white/60 mr-1">Popular:</span>
      {chips.map((s) => {
        const soon = s.count === 0;
        return (
          <button
            key={s.chip}
            type="button"
            disabled={soon}
            onClick={() => onGo(s.to)}
            title={soon ? 'Providers joining soon' : `${s.count ?? ''} providers`}
            className={`px-3.5 py-1.5 rounded-full text-sm font-semibold border transition ${
              soon ? 'border-white/10 text-white/35 cursor-not-allowed' : 'border-white/25 text-white hover:bg-white hover:text-gray-900'
            }`}
          >
            {s.chip}
            {s.count > 0 && <span className="ml-1.5 text-white/50">{s.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

function TrustRow({ vendors, masters }) {
  const avatars = (masters || []).slice(0, 4).map((m) => m.image);
  const ready = vendors && masters;
  const avg = ready && vendors.length ? (vendors.reduce((sum, v) => sum + v.rating, 0) / vendors.length).toFixed(1) : null;
  return (
    <div className="flex items-center gap-4">
      <div className="flex -space-x-3">
        {(avatars.length ? avatars : [null, null, null, null]).map((src, i) =>
          src ? (
            <img key={src} src={src} alt="" className="w-10 h-10 rounded-full object-cover ring-2 ring-slate-900" />
          ) : (
            <span key={i} className="w-10 h-10 rounded-full bg-white/10 ring-2 ring-slate-900" />
          ),
        )}
      </div>
      <div>
        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-0.5">
            {Array.from({ length: 5 }).map((_, i) => <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />)}
          </div>
          {avg && <span className="text-xs font-black text-white">{avg} avg</span>}
        </div>
        <p className="text-xs font-semibold text-white/70">
          {ready ? `${vendors.length} verified businesses · ${masters.length} independent masters` : 'Verified businesses & independent masters'}
        </p>
      </div>
    </div>
  );
}

function SlotPills({ booking, onPick }) {
  if (booking.loading) {
    return (
      <div className="grid grid-cols-3 gap-2">
        {[0, 1, 2].map((i) => <span key={i} className="h-9 rounded-lg bg-gray-100 dark:bg-slate-800 animate-pulse" />)}
      </div>
    );
  }
  if (!booking.times?.length) {
    return <p className="text-sm text-gray-500 py-2">Fully booked for the next few days</p>;
  }
  return (
    <div className="grid grid-cols-3 gap-2">
      {booking.times.map((t, i) => (
        <button
          key={t}
          type="button"
          onClick={(e) => { e.stopPropagation(); onPick(); }}
          className={`py-2 rounded-lg text-center text-sm font-bold border transition ${
            i === 0
              ? 'bg-brand-600 border-brand-600 text-white hover:bg-brand-700'
              : 'border-gray-200 dark:border-slate-700 text-gray-800 dark:text-gray-100 hover:border-gray-900 dark:hover:border-white'
          }`}
        >
          {t}
        </button>
      ))}
    </div>
  );
}

function Showcase({ spotlights, active, setActive, setPaused, onOpen, onBook }) {
  const spot = spotlights[active];
  const booking = useSpotlightBooking(spot);
  const p = spot?.provider;
  const isVendor = spot?.kind === 'vendor';

  return (
    <div className="hidden lg:flex lg:col-span-5 flex-col items-end" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      {!p ? (
        <div className="w-[380px] h-[430px] rounded-2xl bg-white/10 animate-pulse" />
      ) : (
        <div
          key={`${spot.word}-${p.id}`}
          role="button"
          tabIndex={0}
          onClick={() => onOpen(spot)}
          onKeyDown={(e) => e.key === 'Enter' && onOpen(spot)}
          className="w-[380px] rounded-2xl bg-white dark:bg-slate-900 p-3 shadow-2xl text-left cursor-pointer slider-text-animate"
        >
          <div className="relative h-52 rounded-xl overflow-hidden">
            <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-white text-xs font-bold text-gray-900">{spot.word}</span>
            {isVendor && (
              <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white text-xs font-bold text-gray-900">
                <span className={`w-2 h-2 rounded-full ${p.is_open ? 'bg-emerald-500' : 'bg-gray-400'}`} />
                {p.is_open ? 'Open now' : 'Closed'}
              </span>
            )}
          </div>
          <div className="px-2 pt-4 pb-2 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-lg font-extrabold text-gray-900 dark:text-white truncate">{p.name}</p>
                <p className="text-sm text-gray-500 flex items-center gap-1 truncate">
                  <MapPin className="w-3.5 h-3.5 shrink-0" /> {isVendor ? p.address : `${p.role} · ${p.service_place}`}
                </p>
              </div>
              <span className="shrink-0 inline-flex items-center gap-1 text-sm font-bold text-gray-900 dark:text-white">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" /> {Number(p.rating).toFixed(1)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 pt-3 border-t border-gray-100 dark:border-slate-800 text-sm">
              <span className="flex items-center gap-1.5 font-semibold text-gray-700 dark:text-gray-200 shrink-0">
                <Clock className="w-4 h-4 text-gray-400" /> {booking.day ? `Free ${booking.day.toLowerCase()}` : 'Live slots'}
              </span>
              {booking.service && (
                <span className="truncate text-gray-500">{booking.service.name} · AED {booking.service.price}</span>
              )}
            </div>
            <SlotPills booking={booking} onPick={() => onBook(spot, booking)} />
          </div>
        </div>
      )}

      {spotlights.length > 1 && (
        <div className="w-[380px] mt-4 flex items-center justify-center gap-1.5" aria-label="Featured services">
          {spotlights.map((s, i) => (
            <button
              key={s.word}
              type="button"
              aria-label={`Show ${s.word}`}
              onClick={() => setActive(i)}
              className={`h-1.5 rounded-full transition-all duration-300 ${i === active ? 'w-6 bg-white' : 'w-1.5 bg-white/40 hover:bg-white/70'}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ hero */

export default function Hero({ vendors, masters }) {
  const navigate = useNavigate();
  const { showToast, openBooking, openMaster } = useApp();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [form, setForm] = useState({ q: '', location: 'Downtown', date: todayISO(), time: 'Any Time' });

  const all = useMemo(() => resolveSpotlights(vendors, masters), [vendors, masters]);
  const loaded = Boolean(vendors && masters);
  // Rotate only through services that actually have a provider (all words while loading).
  const spotlights = useMemo(() => (loaded ? all.filter((s) => s.provider) : all), [all, loaded]);
  const index = active % Math.max(spotlights.length, 1);
  const current = spotlights[index];

  useEffect(() => {
    if (paused || spotlights.length < 2) return undefined;
    const id = setInterval(() => setActive((i) => (i + 1) % spotlights.length), ROTATE_MS);
    return () => clearInterval(id);
  }, [paused, spotlights.length]);

  useEffect(() => setActive(0), [loaded]);

  const openSpot = (spot) => (spot.kind === 'vendor' ? navigate(`/salons/${spot.provider.id}`) : openMaster(spot.provider.id));
  const bookSpot = async (spot, booking) => {
    if (spot.kind === 'master') {
      openMaster(spot.provider.id);
      return;
    }
    try {
      const detail = await cached(`vendor:${spot.provider.id}`, () => api.get(`/api/vendors/${spot.provider.id}`));
      openBooking(detail, booking?.service?.id ?? null);
    } catch (e) {
      showToast(e.message);
    }
  };

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const search = () => {
    showToast(`Searching for "${form.q || 'All services'}" in ${form.location || 'all areas'}...`);
    const params = new URLSearchParams();
    Object.entries(form).forEach(([k, v]) => v && params.set(k, v));
    navigate(`/salons?${params}`);
  };

  const suggestions = useMemo(() => {
    const names = new Set(SERVICE_CATEGORIES);
    (vendors || []).forEach((v) => names.add(v.name));
    (masters || []).forEach((m) => names.add(m.role));
    return [...names];
  }, [vendors, masters]);
  const areas = useMemo(() => {
    const set = new Set();
    (vendors || []).forEach((v) => { const area = (v.address || '').split(',')[0].trim(); if (area) set.add(area); });
    return [...set];
  }, [vendors]);

  const cell = 'flex items-center gap-3 px-5 py-3.5 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800 focus-within:bg-gray-50 dark:focus-within:bg-slate-800 transition min-w-0';
  const label = 'block text-xs font-bold text-gray-900 dark:text-white';
  const input = 'w-full bg-transparent text-sm text-gray-600 dark:text-gray-300 focus:outline-none placeholder:text-gray-400';
  const divider = 'hidden lg:block w-px h-10 bg-gray-200 dark:bg-slate-700 self-center';

  return (
    <div className="relative">
      <section className="relative isolate overflow-hidden pt-32 sm:pt-40 pb-28 sm:pb-32 px-4 sm:px-6 lg:px-10">
        <HeroBackground />

        <div className="max-w-[1600px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-7 text-left">
            <p className="text-sm sm:text-base font-semibold text-white/70">Salons, spas, garages, groomers and home pros in one place</p>

            <h1 className="text-[2.5rem] sm:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.05] text-white">
              Book top <br />
              <span key={current?.word} className="text-rose-300 inline-block py-1 whitespace-nowrap slider-text-animate">
                {current?.word}
              </span>
              <br />
              near you.
            </h1>

            <p className="text-white/75 text-base sm:text-lg max-w-xl leading-relaxed">
              Salons and beauty first, plus spas, car care, pet grooming and trusted freelance masters: plumbers, electricians
              and mechanics. See real free slots and book in seconds.
            </p>

            <ServiceChips spotlights={all} onGo={navigate} />
            <TrustRow vendors={vendors} masters={masters} />
          </div>

          <Showcase spotlights={spotlights} active={index} setActive={setActive} setPaused={setPaused} onOpen={openSpot} onBook={bookSpot} />
        </div>
      </section>

      {/* Search bar sits across the hero's bottom edge */}
      <div className="relative z-10 -mt-14 sm:-mt-16 px-4 sm:px-6 lg:px-10">
        <form
          onSubmit={(e) => { e.preventDefault(); search(); }}
          className="max-w-[1600px] mx-auto bg-white dark:bg-slate-900 rounded-2xl shadow-[0_20px_50px_rgba(15,23,42,0.18)] border border-gray-100 dark:border-slate-800 p-2"
        >
          <div className="flex flex-col lg:flex-row lg:items-stretch gap-1">
            <label className={`${cell} lg:flex-[1.6]`}>
              <Search className="w-5 h-5 text-gray-400 shrink-0" />
              <span className="w-full min-w-0">
                <span className={label}>What</span>
                <input value={form.q} onChange={set('q')} list="hero-what" placeholder="Haircut, massage, plumber, car wash" className={input} />
                <datalist id="hero-what">{suggestions.map((n) => <option key={n} value={n} />)}</datalist>
              </span>
            </label>
            <span className={divider} />
            <label className={`${cell} lg:flex-1`}>
              <MapPin className="w-5 h-5 text-gray-400 shrink-0" />
              <span className="w-full min-w-0">
                <span className={label}>Where</span>
                <input value={form.location} onChange={set('location')} list="hero-where" placeholder="Area or city" className={input} />
                <datalist id="hero-where">{areas.map((n) => <option key={n} value={n} />)}</datalist>
              </span>
            </label>
            <span className={divider} />
            <label className={`${cell} lg:flex-1`}>
              <Calendar className="w-5 h-5 text-gray-400 shrink-0" />
              <span className="w-full min-w-0">
                <span className={label}>Date</span>
                <input type="date" min={todayISO()} value={form.date} onChange={set('date')} className={`${input} cursor-pointer`} />
              </span>
            </label>
            <span className={divider} />
            <label className={`${cell} lg:flex-1`}>
              <Clock className="w-5 h-5 text-gray-400 shrink-0" />
              <span className="w-full min-w-0">
                <span className={label}>Time</span>
                <select value={form.time} onChange={set('time')} className={`${input} cursor-pointer -ml-1 [&>option]:bg-white [&>option]:dark:bg-slate-900`}>
                  <option>Any Time</option>
                  <option>Morning (9AM - 12PM)</option>
                  <option>Afternoon (12PM - 4PM)</option>
                  <option>Evening (4PM - 9PM)</option>
                </select>
              </span>
            </label>
            <button
              type="submit"
              className="lg:ml-1 px-8 py-4 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl transition flex items-center justify-center gap-2 text-base whitespace-nowrap"
            >
              <Search className="w-5 h-5" /> Search
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
