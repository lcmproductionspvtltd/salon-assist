import { useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';
import { ArrowRight, Calendar, Clock, MapPin, Search, Sparkles, Star, Zap } from '../icons';
import { HERO_SPOTLIGHTS, todayISO } from '../lib/utils';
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
      <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/75 to-slate-950/10" />
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/50 via-transparent to-slate-950/40" />
      <div className="absolute -top-40 -left-32 w-[36rem] h-[36rem] rounded-full bg-brand-600/30 blur-3xl animate-glow" />
      <div className="absolute -bottom-48 right-0 w-[32rem] h-[32rem] rounded-full bg-accent-600/25 blur-3xl animate-glow [animation-delay:2s]" />
      <div className="absolute inset-0 opacity-[0.06] bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:22px_22px]" />

      {/* Which business the background is showing, with progress dots */}
      <div className="hidden lg:flex absolute bottom-6 right-8 items-center gap-3 px-4 py-2 rounded-full bg-black/30 backdrop-blur-md border border-white/15">
        <span key={active} className="text-[11px] font-black uppercase tracking-widest text-white/90 slider-text-animate">
          {HERO_SCENES[active].label}
        </span>
        <span className="flex items-center gap-1.5">
          {HERO_SCENES.map((scene, i) => (
            <span key={scene.src} className={`h-1.5 rounded-full transition-all duration-500 ${i === active ? 'w-5 bg-white' : 'w-1.5 bg-white/40'}`} />
          ))}
        </span>
      </div>
    </div>
  );
}

function ServiceChips({ spotlights, onGo }) {
  const chips = spotlights.filter((s) => s.chip);
  return (
    <div className="flex flex-wrap gap-2">
      {chips.map((s) => {
        const soon = s.count === 0;
        return (
          <button
            key={s.chip}
            type="button"
            disabled={soon}
            onClick={() => onGo(s.to)}
            title={soon ? 'Providers joining soon' : `${s.count ?? ''} providers`}
            className={`inline-flex items-center gap-1.5 pl-3.5 pr-1.5 py-1.5 rounded-full text-xs font-extrabold transition backdrop-blur-md ${
              s.primary
                ? 'bg-gradient-to-r from-brand-600 to-accent-600 text-white shadow-lg shadow-brand-500/40 hover:opacity-95'
                : soon
                  ? 'bg-white/5 border border-white/10 text-white/40 cursor-not-allowed'
                  : 'bg-white/10 border border-white/20 text-white/90 hover:bg-white/20'
            }`}
          >
            {s.chip}
            <span className={`min-w-[1.5rem] px-1.5 py-0.5 rounded-full text-[10px] font-black text-center ${s.primary ? 'bg-white/25' : soon ? 'bg-white/10' : 'bg-white/15'}`}>
              {soon ? 'Soon' : s.count ?? '·'}
            </span>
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
        {[0, 1, 2].map((i) => <span key={i} className="h-8 rounded-xl bg-white/10 animate-pulse" />)}
      </div>
    );
  }
  if (!booking.times?.length) {
    return <p className="text-xs font-semibold text-white/60 py-2">Fully booked for the next few days</p>;
  }
  return (
    <div className="grid grid-cols-3 gap-2">
      {booking.times.map((t, i) => (
        <button
          key={t}
          type="button"
          onClick={(e) => { e.stopPropagation(); onPick(); }}
          className={`py-2 rounded-xl text-center text-[11px] font-extrabold transition ${
            i === 0
              ? 'bg-gradient-to-r from-brand-600 to-accent-600 text-white shadow-lg shadow-brand-500/40 hover:opacity-95'
              : 'bg-white/10 border border-white/20 text-white/90 hover:bg-white/20'
          }`}
        >
          {t}
        </button>
      ))}
    </div>
  );
}

function Showcase({ spotlights, active, setActive, paused, setPaused, onOpen, onBook }) {
  const spot = spotlights[active];
  const booking = useSpotlightBooking(spot);
  const p = spot?.provider;
  const isVendor = spot?.kind === 'vendor';

  return (
    <div
      className="hidden lg:block lg:col-span-5 relative h-[460px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {!p ? (
        <div className="absolute right-0 top-8 w-[340px] h-[380px] rounded-[2rem] bg-white/10 border border-white/20 animate-pulse" />
      ) : (
        <div key={`${spot.word}-${p.id}`} className="absolute inset-0 slider-text-animate">
          {/* Rating badge */}
          <div className="absolute left-0 top-14 z-20 flex items-center gap-3 rounded-2xl bg-white/95 dark:bg-slate-900/95 px-4 py-3 shadow-2xl animate-float-delayed">
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950 flex items-center justify-center">
              <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
            </div>
            <div>
              <p className="text-sm font-black text-gray-900 dark:text-white leading-tight">{Number(p.rating).toFixed(1)} rating</p>
              <p className="text-[11px] font-semibold text-gray-500">{isVendor ? `${p.reviews_count} reviews` : 'Top-rated pro'}</p>
            </div>
          </div>

          {/* Provider card */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => onOpen(spot)}
            onKeyDown={(e) => e.key === 'Enter' && onOpen(spot)}
            className="absolute right-0 top-8 w-[340px] rounded-[2rem] bg-white/10 backdrop-blur-xl border border-white/20 p-3 shadow-[0_30px_80px_rgba(2,6,23,0.5)] text-left animate-float transition hover:bg-white/15 cursor-pointer"
          >
            <div className="relative h-48 rounded-[1.5rem] overflow-hidden">
              <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
              <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 text-[10px] font-extrabold text-gray-900 shadow">
                {isVendor ? (
                  <>
                    <span className={`w-2 h-2 rounded-full ${p.is_open ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                    {p.is_open ? 'Open now' : 'Closed now'}
                  </>
                ) : (
                  <>
                    <Zap className="w-3 h-3 text-brand-600" /> Independent pro
                  </>
                )}
              </span>
              <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-xl bg-white/90 text-[10px] font-black text-brand-600 uppercase tracking-wider shadow">
                {spot.word}
              </span>
              <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-xl bg-black/50 backdrop-blur text-[11px] font-extrabold text-white">
                From AED {isVendor ? p.price_from : p.price}
              </span>
            </div>
            <div className="px-2 pt-4 pb-2 space-y-3">
              <div className="min-w-0">
                <p className="text-base font-extrabold text-white truncate">{p.name}</p>
                <p className="text-xs font-semibold text-white/60 flex items-center gap-1 truncate">
                  <MapPin className="w-3.5 h-3.5 shrink-0" /> {isVendor ? p.address : `${p.role} · ${p.service_place}`}
                </p>
              </div>
              <div className="flex items-center justify-between gap-3 text-[10px] font-black uppercase tracking-widest text-white/50">
                <span className="flex items-center gap-1 shrink-0"><Clock className="w-3 h-3" /> {booking.day ? `Free · ${booking.day}` : 'Live slots'}</span>
                {booking.service && <span className="truncate normal-case tracking-normal font-bold text-white/60">{booking.service.name}</span>}
              </div>
              <SlotPills booking={booking} onPick={() => onBook(spot, booking)} />
            </div>
          </div>

          {/* Next free slot */}
          {booking.times?.length > 0 && (
            <button
              type="button"
              onClick={() => onBook(spot, booking)}
              className="absolute left-6 bottom-0 z-20 w-64 flex items-center gap-3 rounded-2xl bg-white dark:bg-slate-900 p-4 shadow-2xl text-left animate-float-delayed [animation-delay:2.4s] hover:scale-[1.02] transition"
            >
              <div className="w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-950 flex items-center justify-center shrink-0">
                <Calendar className="w-5 h-5 text-emerald-500" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-black text-gray-900 dark:text-white truncate">Next free · {booking.day} {booking.times[0]}</p>
                <p className="text-[11px] font-semibold text-gray-500 truncate">{booking.service?.name} · AED {booking.service?.price}</p>
              </div>
              <ArrowRight className="w-4 h-4 text-brand-600 shrink-0" />
            </button>
          )}
        </div>
      )}

      {/* Spotlight dots */}
      {spotlights.length > 1 && (
        <div className="absolute right-0 -bottom-6 w-[340px] flex items-center justify-center gap-1.5" aria-label="Featured services">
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

  const field = 'flex items-center gap-3 px-3 py-3 rounded-2xl bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 hover:border-brand-200 dark:hover:border-brand-500 transition group shadow-sm';
  const bubble = 'w-10 h-10 rounded-full bg-brand-50 dark:bg-slate-700 flex items-center justify-center shrink-0';
  const label = 'block text-[9px] font-black text-gray-500 dark:text-slate-400 uppercase tracking-widest';
  const input = 'w-full bg-transparent text-sm font-bold text-gray-900 dark:text-white focus:outline-none placeholder:text-gray-400';

  return (
    <section className="relative isolate overflow-hidden rounded-b-[2.5rem] sm:rounded-b-[3.5rem] pt-32 sm:pt-44 pb-10 sm:pb-14 px-4 sm:px-6 lg:px-8 shadow-2xl shadow-slate-900/20">
      <HeroBackground />

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 space-y-7 text-left">
          <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white/10 border border-white/20 backdrop-blur-md text-[10px] sm:text-xs font-black text-white/90 uppercase tracking-[0.2em]">
            <Sparkles className="w-3.5 h-3.5 text-rose-300" /> Salons &amp; services on demand
          </div>

          <h1 className="text-[2.5rem] sm:text-6xl lg:text-7xl font-black tracking-tight leading-[1.05] text-white drop-shadow-[0_2px_24px_rgba(0,0,0,0.35)]">
            Book Top <br />
            <span key={current?.word} className="bg-gradient-to-r from-rose-300 via-pink-400 to-fuchsia-400 bg-clip-text text-transparent inline-block py-1 whitespace-nowrap slider-text-animate">
              {current?.word}
            </span>
            <br />
            Near You.
          </h1>

          <p className="text-white/80 text-base sm:text-lg font-medium max-w-xl leading-relaxed">
            Salons and beauty first, plus spas, car care, pet grooming and trusted freelance masters: plumbers, electricians,
            mechanics and more. Book any appointment in seconds with <span className="text-rose-300 font-bold">live slot scheduling.</span>
          </p>

          <ServiceChips spotlights={all} onGo={navigate} />
          <TrustRow vendors={vendors} masters={masters} />
        </div>

        <Showcase
          spotlights={spotlights}
          active={index}
          setActive={setActive}
          paused={paused}
          setPaused={setPaused}
          onOpen={openSpot}
          onBook={bookSpot}
        />
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); search(); }}
        className="max-w-7xl mx-auto mt-14 bg-white/95 dark:bg-slate-900/90 backdrop-blur-2xl rounded-[2rem] sm:rounded-[2.5rem] shadow-[0_30px_80px_rgba(2,6,23,0.35)] p-4 sm:p-5 border border-white/70 dark:border-slate-700/60"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_auto] gap-3">
          <div className={field}>
            <div className={bubble}><Search className="w-4 h-4 text-brand-500 group-hover:scale-110 transition" /></div>
            <div className="w-full">
              <label className={label}>Service or Business</label>
              <input value={form.q} onChange={set('q')} placeholder="Haircut, plumber..." className={input} />
            </div>
          </div>
          <div className={field}>
            <div className={bubble}><MapPin className="w-4 h-4 text-brand-500 group-hover:scale-110 transition" /></div>
            <div className="w-full">
              <label className={label}>Location</label>
              <input value={form.location} onChange={set('location')} placeholder="City or Zip Code" className={input} />
            </div>
          </div>
          <div className={field}>
            <div className={bubble}><Calendar className="w-4 h-4 text-brand-500 group-hover:scale-110 transition" /></div>
            <div className="w-full">
              <label className={label}>Date</label>
              <input type="date" min={todayISO()} value={form.date} onChange={set('date')} className={`${input} cursor-pointer`} />
            </div>
          </div>
          <div className={field}>
            <div className={bubble}><Clock className="w-4 h-4 text-brand-500 group-hover:scale-110 transition" /></div>
            <div className="w-full">
              <label className={label}>Time Slot</label>
              <select value={form.time} onChange={set('time')} className="w-full bg-transparent text-sm font-bold text-gray-900 dark:text-white focus:outline-none cursor-pointer [&>option]:bg-white [&>option]:dark:bg-slate-900">
                <option>Any Time</option>
                <option>Morning (9AM - 12PM)</option>
                <option>Afternoon (12PM - 4PM)</option>
                <option>Evening (4PM - 9PM)</option>
              </select>
            </div>
          </div>
          <button
            type="submit"
            className="sm:col-span-2 lg:col-span-1 px-7 py-4 bg-gradient-to-r from-brand-700 via-brand-600 to-rose-500 hover:opacity-95 text-white font-black rounded-2xl shadow-lg shadow-brand-500/30 transition transform active:scale-[0.99] flex items-center justify-center gap-2 group text-base whitespace-nowrap"
          >
            <Sparkles className="w-5 h-5 transition-transform group-hover:rotate-12" /> Explore Now
          </button>
        </div>
      </form>
    </section>
  );
}
