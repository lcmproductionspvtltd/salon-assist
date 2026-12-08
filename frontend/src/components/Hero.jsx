import { useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';
import { Clock, MapPin, Star } from '../icons';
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

const TONE = {
  title: 'text-white [text-shadow:0_2px_24px_rgba(0,0,0,0.35)]',
  body: 'text-white/85 [text-shadow:0_1px_12px_rgba(0,0,0,0.5)]',
  meta: 'text-white/85',
  ring: 'ring-black/40',
};

function HeroBackground({ word }) {
  const src = SCENE_FOR[word] || HERO_BG;
  // Keep every photo shown so far mounted, so going back to one is an instant cross-fade.
  const [shown, setShown] = useState([HERO_BG]);
  useEffect(() => {
    setShown((list) => (list.includes(src) ? list : [...list, src]));
  }, [src]);

  return (
    <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden rounded-b-[2rem] sm:rounded-b-[3rem] bg-neutral-900">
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
      {/* Readability only: a neutral fade behind the text; the photos carry the warmth */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-black/20 lg:from-black/70 lg:via-black/35 lg:to-black/0" />
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/55 to-transparent" />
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
            className={`shrink-0 inline-flex items-center gap-2 px-4 h-9 rounded-full text-[13px] font-semibold border transition ${
              soon
                ? 'border-white/15 text-white/40 cursor-not-allowed'
                : 'border-white/30 bg-white/10 text-white hover:bg-white hover:text-gray-900 backdrop-blur-sm'
            }`}
          >
            {s.chip}
            {!soon && s.count != null && <span className="text-xs opacity-60">{s.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

function TrustRow({ vendors, masters }) {
  const tone = TONE;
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
              ? 'bg-brand-600 text-white hover:bg-brand-700'
              : 'bg-white border border-gray-200 text-gray-800 hover:border-gray-900 dark:bg-white/10 dark:border-white/20 dark:text-white/90 dark:hover:bg-white/20'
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
    <div
      className="hidden xl:flex xl:col-span-5 flex-col items-end justify-center"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {!p ? (
        <div className="w-full max-w-[380px] h-[420px] rounded-3xl bg-white/20 animate-pulse" />
      ) : (
        <div
          key={`${spot.word}-${p.id}`}
          role="button"
          tabIndex={0}
          onClick={() => onOpen(spot)}
          onKeyDown={(e) => e.key === 'Enter' && onOpen(spot)}
          className="w-full max-w-[380px] rounded-3xl bg-white dark:bg-slate-900 p-3 shadow-[0_24px_60px_rgba(0,0,0,0.35)] text-left cursor-pointer slider-text-animate"
        >
          <div className="relative h-48 xl:h-52 rounded-2xl overflow-hidden">
            <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-white text-[11px] font-bold text-gray-900">{spot.word}</span>
            <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white text-[11px] font-bold text-gray-900">
              {isVendor ? (
                <>
                  <span className={`w-1.5 h-1.5 rounded-full ${p.is_open ? 'bg-emerald-500' : 'bg-gray-400'}`} />
                  {p.is_open ? 'Open now' : 'Closed'}
                </>
              ) : 'Independent pro'}
            </span>
          </div>
          <div className="px-2 pt-4 pb-1.5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[17px] font-extrabold text-gray-900 dark:text-white truncate">{p.name}</p>
                <p className="text-[13px] text-gray-500 dark:text-gray-400 flex items-center gap-1 truncate">
                  <MapPin className="w-3.5 h-3.5 shrink-0" /> {isVendor ? p.address : `${p.role} · ${placeLabel(p.service_place)}`}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="flex items-center justify-end gap-1 text-sm font-bold text-gray-900 dark:text-white">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" /> {Number(p.rating).toFixed(1)}
                </p>
                <p className="text-[11px] text-gray-500">from AED {isVendor ? p.price_from : p.price}</p>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 pt-3 border-t border-gray-100 dark:border-slate-800 text-[13px]">
              <span className="flex items-center gap-1.5 font-semibold text-gray-800 dark:text-gray-200 shrink-0">
                <Clock className="w-4 h-4 text-gray-400" /> {booking.day ? `Free ${booking.day.toLowerCase()}` : 'Live slots'}
              </span>
              {booking.service && <span className="truncate text-gray-500">{booking.service.name}</span>}
            </div>
            <SlotPills booking={booking} onPick={() => onBook(spot, booking)} />
          </div>
        </div>
      )}

      {spotlights.length > 1 && (
        <div className="w-full max-w-[380px] mt-4 flex items-center justify-center gap-1.5" aria-label="Featured services">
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
    <section className="relative isolate z-20 overflow-x-clip rounded-b-[2rem] sm:rounded-b-[3rem] pt-28 sm:pt-36 lg:pt-40 2xl:pt-44 pb-5 sm:pb-8 lg:pb-10 shadow-[0_24px_50px_-28px_rgba(0,0,0,0.45)]">
        <HeroBackground word={current?.word} />

        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 grid grid-cols-1 xl:grid-cols-12 gap-10 xl:gap-16 items-center">
          <div className="xl:col-span-7 min-w-0 text-left">
            <p className="text-sm sm:text-[15px] font-semibold text-white/80">Salons first, plus every service you book</p>

            <h1 className={`mt-4 text-[2.5rem] leading-[1.05] sm:text-6xl lg:text-[4.25rem] 2xl:text-[5rem] font-extrabold tracking-tight ${TONE.title}`}>
              Book top{' '}
              <span key={current?.word} className="block text-rose-300 whitespace-nowrap slider-text-animate">{current?.word}</span>
              near you.
            </h1>

            <p className={`mt-5 text-[15px] sm:text-base 2xl:text-lg max-w-xl leading-relaxed ${TONE.body}`}>
              Salons, spas, car care, pet grooming and trusted freelance pros like plumbers and electricians. See real free
              slots and book in seconds.
            </p>

            <div className="mt-7"><ServiceChips spotlights={all} onGo={navigate} /></div>
            <div className="mt-6"><TrustRow vendors={vendors} masters={masters} /></div>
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
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10">
        <HeroSearch vendors={vendors} masters={masters} />
      </div>
    </section>
  );
}
