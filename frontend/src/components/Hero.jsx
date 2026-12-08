import { useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';
import { ArrowRight, Calendar, Clock, MapPin, Search, Sparkles, Star, Zap } from '../icons';
import { HERO_SPOTLIGHTS, placeLabel, todayISO } from '../lib/utils';
import { useNavigate } from '../router';
import HeroSearch from './HeroSearch';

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
 * Background photo for each featured trade, so the scene always matches the
 * word in the headline and the provider card. All photos are served locally.
 */
const SCENE_FOR = {
  'Hair Stylists': HERO_BG,
  'Makeup Artists': '/images/photo-1560066984-138dadb4c035.jpg',
  'Spa Therapists': '/images/photo-1540555700478-4be289fbecef.jpg',
  'Nail Artists': '/images/photo-1604654894610-df63bc536371.jpg',
  Barbers: '/images/photo-1521590832167-7bcbfaa6381f.jpg',
  'Car Detailers': '/images/photo-1487754180451-c456f719a1fc.jpg',
  Mechanics: '/images/photo-1619642751034-765dfdf7c58e.jpg',
  Plumbers: '/images/photo-1585704032915-c3400ca199e7.jpg',
  Electricians: '/images/photo-1621905251189-08b45d6a269e.jpg',
  'Home Cleaners': '/images/photo-1581578731548-c64695cc6952.jpg',
  'Pet Groomers': '/images/photo-1516734212186-a967f81ad0d7.jpg',
};

/**
 * Brightness of each photo behind the headline (measured on its left half):
 * light photos get dark text, dark photos get white text. No overlay needed.
 */
const LIGHT_SCENES = new Set(['Hair Stylists', 'Spa Therapists', 'Barbers', 'Pet Groomers']);
export const sceneTone = () => 'dark';

const TONE = {
  light: {
    title: 'text-gray-900 [text-shadow:0_1px_24px_rgba(255,255,255,0.9)]',
    word: 'from-brand-600 via-rose-500 to-accent-600 drop-shadow-[0_1px_14px_rgba(255,255,255,0.85)]',
    body: 'text-gray-800 [text-shadow:0_1px_14px_rgba(255,255,255,0.95)]',
    mark: 'text-brand-700',
    meta: 'text-gray-900 [text-shadow:0_1px_10px_rgba(255,255,255,0.95)]',
    ring: 'ring-white',
  },
  dark: {
    title: 'text-[#fffaf5] [text-shadow:0_2px_20px_rgba(60,20,20,0.45)]',
    word: 'from-amber-200 via-rose-300 to-pink-300 drop-shadow-[0_2px_16px_rgba(60,20,20,0.55)]',
    body: 'text-[#fdeee6] [text-shadow:0_1px_10px_rgba(60,20,20,0.6)]',
    mark: 'text-amber-200',
    meta: 'text-white [text-shadow:0_1px_10px_rgba(0,0,0,0.7)]',
    ring: 'ring-slate-900',
  },
};

function HeroBackground({ word }) {
  const src = SCENE_FOR[word] || HERO_BG;
  // Keep every photo shown so far mounted, so going back to one is an instant cross-fade.
  const [shown, setShown] = useState([HERO_BG]);
  useEffect(() => {
    setShown((list) => (list.includes(src) ? list : [...list, src]));
  }, [src]);

  return (
    <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden rounded-b-[2.5rem] sm:rounded-b-[4rem] bg-[#2a1416]">
      {shown.map((url) => (
        <img
          key={url}
          src={url}
          onError={url === HERO_BG ? (e) => { if (!e.currentTarget.src.endsWith(HERO_BG_FALLBACK)) e.currentTarget.src = HERO_BG_FALLBACK; } : undefined}
          alt=""
          fetchPriority={url === HERO_BG ? 'high' : 'low'}
          decoding="async"
          style={{ opacity: url === src ? 1 : 0, transition: 'opacity 1200ms ease-in-out' }}
          className={`absolute inset-0 w-full h-full object-cover object-center ${url === src ? 'hero-kenburns' : ''}`}
        />
      ))}
      {/* Readability: darken only the text side; the right side stays clear */}
      <div className="absolute inset-0 bg-gradient-to-tr from-amber-500/25 via-rose-400/10 to-orange-300/20 mix-blend-soft-light" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#2a1416]/85 via-[#3a1a1c]/55 to-[#3a1a1c]/25 lg:via-[#3a1a1c]/45 lg:to-transparent lg:w-[72%]" />
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#2a1416]/55 to-transparent" />
      <div className="absolute -top-24 -left-24 w-[34rem] h-[34rem] rounded-full bg-amber-400/15 blur-3xl" />
    </div>
  );
}

function ServiceChips({ spotlights, onGo }) {
  const chips = spotlights.filter((s) => s.chip);
  return (
    <div className="flex gap-2 overflow-x-auto hide-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap sm:overflow-visible">
      {chips.map((s) => {
        const soon = s.count === 0;
        return (
          <button
            key={s.chip}
            type="button"
            disabled={soon}
            onClick={() => onGo(s.to)}
            title={soon ? 'Providers joining soon' : `${s.count ?? ''} providers`}
            className={`shrink-0 inline-flex items-center gap-1.5 pl-3.5 pr-1.5 py-1.5 rounded-full text-xs font-extrabold transition backdrop-blur-md ${
              s.primary
                ? 'bg-gradient-to-r from-brand-600 to-accent-600 text-white shadow-lg shadow-brand-500/40 hover:opacity-95'
                : soon
                  ? 'bg-white/50 border border-gray-200 text-gray-400 dark:bg-white/5 dark:border-white/10 dark:text-white/40 cursor-not-allowed'
                  : 'bg-white/80 border border-gray-200 text-gray-800 hover:bg-white hover:border-brand-300 shadow-sm dark:shadow-none dark:bg-white/10 dark:border-white/20 dark:text-white/90 dark:hover:bg-white/20'
            }`}
          >
            {s.chip}
            <span className={`min-w-[1.5rem] px-1.5 py-0.5 rounded-full text-[10px] font-black text-center ${s.primary ? 'bg-white/25' : soon ? 'bg-gray-100 dark:bg-white/10' : 'bg-gray-100 text-gray-600 dark:text-white dark:bg-white/15'}`}>
              {soon ? 'Soon' : s.count ?? '·'}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function TrustRow({ vendors, masters, tone = TONE.light }) {
  const avatars = (masters || []).slice(0, 4).map((m) => m.image);
  const ready = vendors && masters;
  const avg = ready && vendors.length ? (vendors.reduce((sum, v) => sum + v.rating, 0) / vendors.length).toFixed(1) : null;
  return (
    <div className="flex items-center gap-4">
      <div className="flex -space-x-3">
        {(avatars.length ? avatars : [null, null, null, null]).map((src, i) =>
          src ? (
            <img key={src} src={src} alt="" className={`w-10 h-10 rounded-full object-cover ring-2 ${tone.ring}`} />
          ) : (
            <span key={i} className="w-10 h-10 rounded-full bg-gray-200 dark:bg-white/10 ring-2 ring-white dark:ring-slate-900" />
          ),
        )}
      </div>
      <div>
        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-0.5">
            {Array.from({ length: 5 }).map((_, i) => <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />)}
          </div>
          {avg && <span className={`text-xs font-black transition-colors duration-700 ${tone.meta}`}>{avg} avg</span>}
        </div>
        <p className={`text-xs font-bold transition-colors duration-700 ${tone.meta}`}>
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
        {[0, 1, 2].map((i) => <span key={i} className="h-8 rounded-xl bg-gray-100 dark:bg-white/10 animate-pulse" />)}
      </div>
    );
  }
  if (!booking.times?.length) {
    return <p className="text-xs font-semibold text-gray-500 dark:text-white/60 py-2">Fully booked for the next few days</p>;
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
              : 'bg-white border border-gray-200 text-gray-800 hover:border-brand-300 dark:bg-white/10 dark:border-white/20 dark:text-white/90 dark:hover:bg-white/20'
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
      className="hidden lg:block lg:col-span-5 relative h-[480px] w-full max-w-[470px] ml-auto"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {!p ? (
        <div className="absolute right-0 top-8 w-[340px] h-[380px] rounded-[2rem] bg-white/60 dark:bg-white/10 border border-white dark:border-white/20 animate-pulse" />
      ) : (
        <div key={`${spot.word}-${p.id}`} className="absolute inset-0 slider-text-animate">
          {/* Rating badge */}
          <div className="absolute -left-2 top-16 z-20 flex items-center gap-3 rounded-2xl bg-white/95 dark:bg-slate-900/95 px-4 py-3 shadow-2xl animate-float-delayed">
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
            className="absolute right-0 top-8 w-[340px] rounded-[2rem] bg-white/95 dark:bg-slate-900/90 backdrop-blur-xl border border-white dark:border-white/10 p-3 shadow-[0_30px_80px_rgba(190,18,60,0.18)] dark:shadow-[0_30px_80px_rgba(2,6,23,0.5)] text-left animate-float transition hover:bg-white dark:hover:bg-white/15 cursor-pointer"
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
                <p className="text-base font-extrabold text-gray-900 dark:text-white truncate">{p.name}</p>
                <p className="text-xs font-semibold text-gray-500 dark:text-white/60 flex items-center gap-1 truncate">
                  <MapPin className="w-3.5 h-3.5 shrink-0" /> {isVendor ? p.address : `${p.role} · ${placeLabel(p.service_place)}`}
                </p>
              </div>
              <div className="flex items-center justify-between gap-3 text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-white/50">
                <span className="flex items-center gap-1 shrink-0"><Clock className="w-3 h-3" /> {booking.day ? `Free · ${booking.day}` : 'Live slots'}</span>
                {booking.service && <span className="truncate normal-case tracking-normal font-bold text-gray-500 dark:text-white/60">{booking.service.name}</span>}
              </div>
              <SlotPills booking={booking} onPick={() => onBook(spot, booking)} />
            </div>
          </div>

          {/* Next free slot */}
          {booking.times?.length > 0 && (
            <button
              type="button"
              onClick={() => onBook(spot, booking)}
              className="absolute -left-2 bottom-4 z-20 w-72 flex items-center gap-3 rounded-2xl bg-white dark:bg-slate-900 p-4 shadow-2xl text-left animate-float-delayed [animation-delay:2.4s] hover:scale-[1.02] transition"
            >
              <div className="w-11 h-11 rounded-full bg-emerald-50 dark:bg-emerald-950 flex items-center justify-center shrink-0">
                <Calendar className="w-5 h-5 text-emerald-500" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600">Next free slot</p>
                <p className="text-sm font-black text-gray-900 dark:text-white whitespace-nowrap">{booking.day}, {booking.times[0]}</p>
                <p className="text-[11px] font-semibold text-gray-500 truncate">{booking.service?.name} · AED {booking.service?.price}</p>
              </div>
              <ArrowRight className="w-4 h-4 text-brand-600 shrink-0" />
            </button>
          )}
        </div>
      )}

      {/* Spotlight dots */}
      {spotlights.length > 1 && (
        <div className="absolute right-0 -bottom-2 w-[340px] flex items-center justify-center gap-1.5" aria-label="Featured services">
          {spotlights.map((s, i) => (
            <button
              key={s.word}
              type="button"
              aria-label={`Show ${s.word}`}
              onClick={() => setActive(i)}
              className={`h-1.5 rounded-full transition-all duration-300 ${i === active ? 'w-6 bg-brand-600 dark:bg-white' : 'w-1.5 bg-gray-300 hover:bg-gray-400 dark:bg-white/40 dark:hover:bg-white/70'}`}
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

  const all = useMemo(() => resolveSpotlights(vendors, masters), [vendors, masters]);
  const loaded = Boolean(vendors && masters);
  // Rotate only through services that actually have a provider (all words while loading).
  const spotlights = useMemo(() => (loaded ? all.filter((s) => s.provider) : all), [all, loaded]);
  const index = active % Math.max(spotlights.length, 1);
  const current = spotlights[index];
  const tone = TONE[sceneTone(current?.word)];

  useEffect(() => {
    if (paused || spotlights.length < 2) return undefined;
    const id = setInterval(() => setActive((i) => (i + 1) % spotlights.length), ROTATE_MS);
    return () => clearInterval(id);
  }, [paused, spotlights.length]);

  useEffect(() => {
    setActive(0);
  }, [loaded]);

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

  return (
    <section className="relative isolate z-20 overflow-x-clip rounded-b-[2.5rem] sm:rounded-b-[4rem] pt-28 sm:pt-36 lg:pt-40 pb-6 sm:pb-10 px-4 sm:px-8 lg:px-12 shadow-[0_30px_60px_-24px_rgba(120,40,30,0.45)] dark:shadow-[0_30px_60px_-20px_rgba(15,23,42,0.45)] border-b border-rose-100/80 dark:border-transparent">
        <HeroBackground word={current?.word} />

        <div className="max-w-[1600px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-5 sm:space-y-6 text-left min-w-0">
            <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-[#fff6ef]/95 dark:bg-slate-900/80 backdrop-blur-md shadow-sm text-[10px] sm:text-xs font-black text-brand-700 dark:text-rose-200 uppercase tracking-[0.2em]">
              <Sparkles className="w-3.5 h-3.5 text-amber-500 dark:text-amber-300" /> Salons &amp; services on demand
            </div>

            <h1 className={`text-[2.4rem] sm:text-6xl lg:text-[4rem] 2xl:text-7xl font-black tracking-tight leading-[1.04] transition-colors duration-700 ${tone.title}`}>
              Book Top <br />
              <span key={current?.word} className={`bg-gradient-to-r ${tone.word} bg-clip-text text-transparent [text-shadow:none] inline-block py-1 whitespace-nowrap slider-text-animate`}>
                {current?.word}
              </span>
              <br />
              Near You.
            </h1>

            <p className={`text-[15px] sm:text-base 2xl:text-lg font-semibold max-w-xl leading-relaxed transition-colors duration-700 ${tone.body}`}>
              Salons and beauty first, plus spas, car care, pet grooming and trusted freelance masters: plumbers, electricians,
              mechanics and more. Book any appointment in seconds with <span className={`font-extrabold ${tone.mark}`}>live slot scheduling.</span>
            </p>

            <ServiceChips spotlights={all} onGo={navigate} />
            <TrustRow vendors={vendors} masters={masters} tone={tone} />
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


      {/* Search panel inside the hero (dropdowns may extend below it) */}
      <HeroSearch vendors={vendors} masters={masters} />
    </section>
  );
}
