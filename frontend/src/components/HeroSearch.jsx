import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  ArrowRight, Calendar, Car, Check, ChevronDown, Clock, Compass, Flower2, Loader2, MapPin, Moon, PawPrint,
  Scissors, Search, SlidersHorizontal, Sparkles, Star, Store, Sun, Users, Wrench, X,
} from '../icons';
import { SERVICE_CATEGORIES, todayISO } from '../lib/utils';
import { useNavigate } from '../router';

/* ------------------------------------------------------------------ data */

const CATEGORY_ICON = {
  'Hair Styling': Scissors, 'Nails & Beauty': Sparkles, Skincare: Sparkles, 'Spa & Massage': Flower2,
  'Car Care': Car, 'Home Services': Wrench, 'Pet Grooming': PawPrint, Wellness: Flower2,
};

const TIMES = [
  { value: 'Any Time', label: 'Any time', hint: 'Show every free slot', Icon: Clock },
  { value: 'Morning (9AM - 12PM)', label: 'Morning', hint: '9 AM – 12 PM', Icon: Sun },
  { value: 'Afternoon (12PM - 4PM)', label: 'Afternoon', hint: '12 PM – 4 PM', Icon: Sun },
  { value: 'Evening (4PM - 9PM)', label: 'Evening', hint: '4 PM – 9 PM', Icon: Moon },
];

const PLACES = [
  { value: '', label: 'Anywhere', hint: 'Show every master' },
  { value: 'Offline Out', label: 'Comes to you', hint: 'Home or office visits' },
  { value: 'Offline in', label: 'At their studio', hint: 'You visit the master' },
  { value: 'Online', label: 'Online', hint: 'Video consultation' },
];

const BUDGETS = [0, 100, 200, 400];
const SORTS = [['', 'Best match'], ['high-review', 'Top rated'], ['low-price', 'Lowest price'], ['high-price', 'Highest price']];

/** Approximate centres of the areas we list, for "use my location" (no map service needed). */
const AREA_POINTS = {
  Downtown: [25.1972, 55.2744], 'City Center': [25.2532, 55.3300], Uptown: [25.2286, 55.2900],
  'Business Bay': [25.1857, 55.2620], 'Dubai Marina': [25.0805, 55.1403], Jumeirah: [25.2048, 55.2400],
  'Al Quoz': [25.1400, 55.2300], 'Al Quoz Industrial': [25.1300, 55.2200], 'Ras Al Khor': [25.1800, 55.3500],
  'Dubai Investments Park': [24.9900, 55.1700], 'Sector 4': [25.2000, 55.3000],
};

const areaOf = (address = '') => {
  const parts = address.split(',').map((p) => p.trim()).filter(Boolean);
  return parts.length > 1 ? parts[parts.length - 1] : '';
};

function distanceKm([lat1, lon1], [lat2, lon2]) {
  const rad = (d) => (d * Math.PI) / 180;
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}

function nextDays(count) {
  const base = new Date(`${todayISO()}T12:00:00`);
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(base);
    d.setDate(d.getDate() + i);
    return {
      iso: d.toISOString().slice(0, 10),
      top: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : d.toLocaleDateString('en-US', { weekday: 'short' }),
      day: d.getDate(),
      month: d.toLocaleDateString('en-US', { month: 'short' }),
    };
  });
}

const prettyDate = (iso) => {
  const day = nextDays(7).find((d) => d.iso === iso);
  if (day && (day.top === 'Today' || day.top === 'Tomorrow')) return `${day.top}, ${day.day} ${day.month}`;
  return new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' });
};

/* ------------------------------------------------------------------ pieces */

function useOutside(ref, onOutside) {
  useEffect(() => {
    const down = (e) => ref.current && !ref.current.contains(e.target) && onOutside();
    const key = (e) => e.key === 'Escape' && onOutside();
    document.addEventListener('mousedown', down);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('mousedown', down);
      document.removeEventListener('keydown', key);
    };
  }, [ref, onOutside]);
}

/** One segment of the search bar: icon, small label, value, and its dropdown. */
/** Desktop: drop-ups into the hero (room above). Phones: drop-downs scrolled into view. */
const POP = 'absolute z-50 top-full mt-3 lg:top-auto lg:mt-0 lg:bottom-full lg:mb-3';

function useRevealOnPhone(ref, active) {
  useEffect(() => {
    if (!active || !ref.current || window.innerWidth >= 1024) return;
    ref.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [ref, active]);
}

function Field({ id, open, setOpen, Icon, label, value, placeholder, className = '', align = 'left', width = 'w-[22rem]', children }) {
  const active = open === id;
  const pop = useRef(null);
  useRevealOnPhone(pop, active);
  return (
    <div className={`relative min-w-0 ${className}`}>
      <button
        type="button"
        onClick={() => setOpen(active ? null : id)}
        aria-expanded={active}
        className={`group w-full h-full flex items-center gap-3 px-3 lg:px-5 py-2.5 lg:py-3 rounded-2xl lg:rounded-full text-left transition ${
          active ? 'bg-white dark:bg-slate-800 shadow-[0_10px_30px_rgba(120,40,30,0.18)]' : 'hover:bg-[#f6ebe4] dark:hover:bg-slate-800/70'
        }`}
      >
        <span className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition ${
          active ? 'bg-gradient-to-br from-brand-600 to-accent-600 text-white shadow-md shadow-brand-500/40' : 'bg-[#fde8e1] dark:bg-slate-700 text-brand-600 dark:text-rose-300'
        }`}
        >
          <Icon className="w-4 h-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-extrabold text-gray-900 dark:text-white truncate">{label}</span>
          <span className={`block truncate text-sm ${value ? 'font-semibold text-gray-700 dark:text-gray-200' : 'text-gray-400'}`}>{value || placeholder}</span>
        </span>
        <ChevronDown className={`w-4 h-4 text-gray-400 shrink-0 transition-transform ${active ? 'rotate-180 text-gray-700 dark:text-white' : ''}`} />
      </button>

      {active && (
        <div
          ref={pop}
          className={`${POP} ${width} max-w-[calc(100vw-2rem)] ${align === 'right' ? 'right-0' : 'left-0'} rounded-3xl bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 shadow-[0_30px_80px_rgba(2,6,23,0.35)] p-2 slider-text-animate`}
        >
          {children}
        </div>
      )}
    </div>
  );
}

const optionClass = (on) =>
  `w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl text-left transition ${
    on ? 'bg-brand-50 dark:bg-slate-800 text-brand-700 dark:text-white' : 'text-gray-800 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-slate-800'
  }`;
const groupTitle = 'px-3 pt-3 pb-1.5 text-[10px] font-black uppercase tracking-widest text-gray-400';

/* ------------------------------------------------------------------ main */

export default function HeroSearch({ vendors, masters }) {
  const navigate = useNavigate();
  const { showToast } = useApp();
  const ref = useRef(null);
  const [open, setOpen] = useState(null);
  const close = () => setOpen(null);
  useOutside(ref, close);

  const [form, setForm] = useState({
    mode: 'business', q: '', location: '', date: todayISO(), time: 'Any Time', place: '', open: false, rating: 0, budget: 0, sort: '',
  });
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const isMaster = form.mode === 'master';
  const [locating, setLocating] = useState(false);
  const [typed, setTyped] = useState('');
  const filtersPop = useRef(null);
  useEffect(() => {
    const openWhat = () => {
      ref.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      setOpen('what');
    };
    window.addEventListener('hero-search:open', openWhat);
    return () => window.removeEventListener('hero-search:open', openWhat);
  }, []);
  useRevealOnPhone(filtersPop, open === 'filters');

  /* Options built from live data */
  const areas = useMemo(() => {
    const counts = new Map();
    (vendors || []).forEach((v) => {
      const area = areaOf(v.address);
      if (area) counts.set(area, (counts.get(area) || 0) + 1);
    });
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [vendors]);

  const trades = useMemo(() => {
    const counts = new Map();
    (masters || []).forEach((m) => counts.set(m.role, (counts.get(m.role) || 0) + 1));
    return [...counts.entries()];
  }, [masters]);

  const needle = typed.trim().toLowerCase();
  const match = (text) => !needle || text.toLowerCase().includes(needle);
  const categoryOptions = SERVICE_CATEGORIES.filter((c) => c !== 'General' && match(c));
  const businessOptions = (vendors || []).filter((v) => match(v.name) || match(v.type || '')).slice(0, 5);
  const tradeOptions = trades.filter(([role]) => match(role));

  const pickWhat = (value) => {
    set({ q: value });
    setTyped(value);
    close();
  };

  /* Use my location -> nearest listed area */
  const locate = () => {
    if (!navigator.geolocation) {
      showToast('Location is not available in this browser');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const here = [pos.coords.latitude, pos.coords.longitude];
        const [area, km] = Object.entries(AREA_POINTS)
          .map(([name, point]) => [name, distanceKm(here, point)])
          .sort((a, b) => a[1] - b[1])[0];
        if (km > 60) {
          set({ location: '' });
          showToast("You're outside our service area, showing every area");
        } else {
          set({ location: area });
          showToast(`Nearest area: ${area} (${km.toFixed(1)} km away)`);
        }
        close();
      },
      () => {
        setLocating(false);
        showToast('Location permission was declined');
      },
      { timeout: 8000, maximumAge: 300000 },
    );
  };

  /* Submit -> results page with filters in the URL */
  const submit = (e) => {
    e.preventDefault();
    close();
    const params = new URLSearchParams();
    const add = (key, value) => value && params.set(key, value);
    add('q', form.q);
    add('rating', form.rating);
    add('max_price', form.budget);
    add('sort', form.sort);
    if (isMaster) {
      add('place', form.place);
      showToast(`Finding masters for "${form.q || 'any job'}"...`);
      navigate(params.toString() ? `/masters?${params}` : '/masters');
      return;
    }
    add('location', form.location);
    add('date', form.date);
    if (form.time !== 'Any Time') add('time', form.time);
    if (form.open) add('open', '1');
    showToast(`Searching for "${form.q || 'All services'}" in ${form.location || 'all areas'}...`);
    navigate(`/salons?${params}`);
  };

  const days = nextDays(7);
  const filterCount = (form.budget ? 1 : 0) + (form.sort ? 1 : 0);
  const pill = (on) => `shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border transition ${
    on ? 'bg-white text-gray-900 border-white shadow' : 'bg-white/5 border-white/15 text-white/85 hover:bg-white/15 hover:text-white'
  }`;
  const tab = (on) => `flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-[13px] font-extrabold transition ${
    on ? 'bg-white text-gray-900 shadow-md' : 'text-white/75 hover:text-white hover:bg-white/10'
  }`;
  const chip = (on) => `px-3 py-2 rounded-xl text-xs font-bold border transition ${
    on ? 'bg-gray-900 text-white border-gray-900 dark:bg-white dark:text-gray-900' : 'border-gray-200 dark:border-slate-700 text-gray-700 dark:text-gray-200 hover:border-gray-400'
  }`;

  return (
    <form
      ref={ref}
      onSubmit={submit}
      className="relative max-w-[1600px] mx-auto mt-10 sm:mt-14 rounded-[2rem] sm:rounded-[2.5rem] p-2.5 sm:p-3 bg-[#fff1e6]/10 dark:bg-slate-950/40 backdrop-blur-2xl border border-[#ffe4d4]/25 shadow-[0_30px_80px_rgba(60,20,20,0.40)]"
    >
      {/* Who to book */}
      <div className="flex items-center justify-between gap-3 px-1 pb-2">
        <div className="flex items-center gap-1 p-1 rounded-full bg-white/10" role="tablist" aria-label="Search type">
          <button type="button" role="tab" aria-selected={!isMaster} onClick={() => { set({ mode: 'business' }); close(); }} className={tab(!isMaster)}>
            <Store className="w-3.5 h-3.5" /> Businesses
          </button>
          <button type="button" role="tab" aria-selected={isMaster} onClick={() => { set({ mode: 'master' }); close(); }} className={tab(isMaster)}>
            <Users className="w-3.5 h-3.5" /> Masters
          </button>
        </div>
        <p className="hidden md:block text-xs font-semibold text-white/60 truncate">
          {isMaster ? 'Independent pros who come to you, host you or help online' : `${vendors?.length ?? ''} salons, spas, garages and service companies with live slots`}
        </p>
      </div>

      {/* Fields */}
      <div className={`grid grid-cols-1 sm:grid-cols-2 lg:flex lg:items-center gap-1 lg:gap-0 p-1.5 lg:p-2 rounded-[1.6rem] lg:rounded-full shadow-[0_20px_50px_rgba(60,20,20,0.25)] transition-colors ${open && open !== 'filters' ? 'bg-[#f6ebe4] dark:bg-slate-950' : 'bg-[#fffaf6] dark:bg-slate-900'}`}>
        <Field
          id="what" open={open} setOpen={setOpen} Icon={Search}
          label={isMaster ? 'What do you need done?' : 'What are you booking?'}
          value={form.q} placeholder={isMaster ? 'Plumber, electrician, barber' : 'Haircut, massage, car wash'}
          className="sm:col-span-2 lg:flex-[1.4]" width="w-[26rem]"
        >
          <div className="flex items-center gap-2 px-3 py-2 m-1 rounded-2xl bg-gray-50 dark:bg-slate-800">
            <Search className="w-4 h-4 text-gray-400 shrink-0" />
            <input
              autoFocus
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); pickWhat(typed); } }}
              placeholder="Type a service, business or trade"
              className="w-full bg-transparent text-sm font-semibold text-gray-900 dark:text-white focus:outline-none placeholder:text-gray-400"
            />
            {typed && <button type="button" onClick={() => { setTyped(''); set({ q: '' }); }} aria-label="Clear"><X className="w-4 h-4 text-gray-400" /></button>}
          </div>
          <div className="max-h-80 overflow-y-auto">
            {needle && (
              <button type="button" onClick={() => pickWhat(typed)} className={optionClass(false)}>
                <Search className="w-4 h-4 text-brand-600" /> <span className="text-sm font-bold">Search for “{typed}”</span>
              </button>
            )}
            {!isMaster && categoryOptions.length > 0 && <p className={groupTitle}>Services</p>}
            {!isMaster && categoryOptions.map((c) => {
              const Icon = CATEGORY_ICON[c] || Sparkles;
              return (
                <button key={c} type="button" onClick={() => pickWhat(c)} className={optionClass(form.q === c)}>
                  <span className="w-8 h-8 rounded-xl bg-brand-50 dark:bg-slate-800 text-brand-600 flex items-center justify-center"><Icon className="w-4 h-4" /></span>
                  <span className="text-sm font-bold flex-1">{c}</span>
                  {form.q === c && <Check className="w-4 h-4" />}
                </button>
              );
            })}
            {!isMaster && businessOptions.length > 0 && <p className={groupTitle}>Businesses</p>}
            {!isMaster && businessOptions.map((v) => (
              <button key={v.id} type="button" onClick={() => pickWhat(v.name)} className={optionClass(form.q === v.name)}>
                <img src={v.image} alt="" className="w-8 h-8 rounded-xl object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold truncate">{v.name}</span>
                  <span className="block text-[11px] text-gray-500 truncate">{v.type} · {areaOf(v.address) || v.address}</span>
                </span>
                <span className="flex items-center gap-0.5 text-xs font-bold text-gray-700 dark:text-gray-300"><Star className="w-3 h-3 fill-amber-400 text-amber-400" />{v.rating}</span>
              </button>
            ))}
            {tradeOptions.length > 0 && <p className={groupTitle}>{isMaster ? 'Trades' : 'Independent masters'}</p>}
            {tradeOptions.map(([role, n]) => (
              <button key={role} type="button" onClick={() => pickWhat(role)} className={optionClass(form.q === role)}>
                <span className="w-8 h-8 rounded-xl bg-accent-50 dark:bg-slate-800 text-accent-600 flex items-center justify-center"><Users className="w-4 h-4" /></span>
                <span className="text-sm font-bold flex-1">{role}</span>
                <span className="text-[11px] font-bold text-gray-400">{n} {n === 1 ? 'master' : 'masters'}</span>
              </button>
            ))}
          </div>
        </Field>

        {isMaster ? (
          <>
          <span aria-hidden="true" className="hidden lg:block w-px h-8 bg-[#ecdcd2] dark:bg-slate-700 shrink-0" />
          <Field
            id="place" open={open} setOpen={setOpen} Icon={MapPin} label="Where should it happen?"
            value={PLACES.find((p) => p.value === form.place)?.label} placeholder="Anywhere" className="sm:col-span-2 lg:flex-1"
          >
            {PLACES.map((p) => (
              <button key={p.label} type="button" onClick={() => { set({ place: p.value }); close(); }} className={optionClass(form.place === p.value)}>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold">{p.label}</span>
                  <span className="block text-[11px] text-gray-500">{p.hint}</span>
                </span>
                {form.place === p.value && <Check className="w-4 h-4" />}
              </button>
            ))}
          </Field>
          </>
        ) : (
          <>

            <span aria-hidden="true" className="hidden lg:block w-px h-8 bg-[#ecdcd2] dark:bg-slate-700 shrink-0" />
            <Field id="where" open={open} setOpen={setOpen} Icon={MapPin} label="Where" value={form.location} placeholder="Any area" className="lg:flex-1">
              <button type="button" onClick={locate} disabled={locating} className={`${optionClass(false)} bg-gradient-to-r from-brand-50 to-accent-50 dark:from-slate-800 dark:to-slate-800`}>
                <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand-600 to-accent-600 text-white flex items-center justify-center">
                  {locating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Compass className="w-4 h-4" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-brand-700 dark:text-white">{locating ? 'Finding you…' : 'Use my current location'}</span>
                  <span className="block text-[11px] text-gray-500">Picks the nearest area we cover</span>
                </span>
              </button>
              <p className={groupTitle}>Areas</p>
              <div className="max-h-64 overflow-y-auto">
                <button type="button" onClick={() => { set({ location: '' }); close(); }} className={optionClass(!form.location)}>
                  <MapPin className="w-4 h-4 text-gray-400" /> <span className="text-sm font-bold flex-1">Any area</span>
                  {!form.location && <Check className="w-4 h-4" />}
                </button>
                {areas.map(([area, n]) => (
                  <button key={area} type="button" onClick={() => { set({ location: area }); close(); }} className={optionClass(form.location === area)}>
                    <MapPin className="w-4 h-4 text-gray-400" />
                    <span className="text-sm font-bold flex-1">{area}</span>
                    <span className="text-[11px] font-bold text-gray-400">{n} {n === 1 ? 'place' : 'places'}</span>
                    {form.location === area && <Check className="w-4 h-4" />}
                  </button>
                ))}
              </div>
            </Field>


            <span aria-hidden="true" className="hidden lg:block w-px h-8 bg-[#ecdcd2] dark:bg-slate-700 shrink-0" />
            <Field id="when" open={open} setOpen={setOpen} Icon={Calendar} label="When" value={prettyDate(form.date)} className="lg:flex-1" width="w-[24rem]">
              <p className={groupTitle}>Next 7 days</p>
              <div className="grid grid-cols-4 gap-1.5 px-1">
                {days.map((d) => (
                  <button
                    key={d.iso}
                    type="button"
                    onClick={() => { set({ date: d.iso }); close(); }}
                    className={`py-2.5 rounded-2xl border text-center transition ${
                      form.date === d.iso ? 'bg-gradient-to-br from-brand-600 to-accent-600 border-transparent text-white shadow-lg shadow-brand-500/30' : 'border-gray-100 dark:border-slate-700 text-gray-800 dark:text-gray-100 hover:border-gray-300'
                    }`}
                  >
                    <span className={`block text-[10px] font-black uppercase tracking-wider ${form.date === d.iso ? 'text-white/80' : 'text-gray-400'}`}>{d.top}</span>
                    <span className="block text-lg font-black leading-tight">{d.day}</span>
                    <span className={`block text-[10px] font-bold ${form.date === d.iso ? 'text-white/80' : 'text-gray-500'}`}>{d.month}</span>
                  </button>
                ))}
              </div>
              <label className="flex items-center justify-between gap-3 mx-1 mt-2 mb-1 px-3 py-2.5 rounded-2xl bg-gray-50 dark:bg-slate-800">
                <span className="text-xs font-bold text-gray-500">Another date</span>
                <input type="date" min={todayISO()} value={form.date} onChange={(e) => e.target.value && set({ date: e.target.value })} className="bg-transparent text-sm font-bold text-gray-900 dark:text-white focus:outline-none cursor-pointer" />
              </label>
            </Field>


            <span aria-hidden="true" className="hidden lg:block w-px h-8 bg-[#ecdcd2] dark:bg-slate-700 shrink-0" />
            <Field
              id="time" open={open} setOpen={setOpen} Icon={Clock} label="Time"
              value={TIMES.find((t) => t.value === form.time)?.label} className="lg:flex-[0.85]" align="right" width="w-[18rem]"
            >
              {TIMES.map(({ value, label, hint, Icon }) => (
                <button key={value} type="button" onClick={() => { set({ time: value }); close(); }} className={optionClass(form.time === value)}>
                  <span className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-slate-800 text-amber-500 flex items-center justify-center"><Icon className="w-4 h-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold">{label}</span>
                    <span className="block text-[11px] text-gray-500">{hint}</span>
                  </span>
                  {form.time === value && <Check className="w-4 h-4" />}
                </button>
              ))}
            </Field>
          </>
        )}

        <button
          type="submit"
          className="group sm:col-span-2 lg:ml-2 h-12 lg:h-14 px-7 rounded-2xl lg:rounded-full bg-gradient-to-r from-brand-600 to-accent-600 text-white font-black text-base shadow-lg shadow-brand-500/40 hover:shadow-xl hover:shadow-brand-500/50 transition active:scale-[0.98] flex items-center justify-center gap-2 whitespace-nowrap"
        >
          <Search className="w-5 h-5" /> {isMaster ? 'Find masters' : 'Search'}
          <ArrowRight className="w-4 h-4 transition group-hover:translate-x-1" />
        </button>
      </div>

      {/* Quick toggles + filter dropdown */}
      <div className="flex items-center gap-2 px-1 pt-2.5 pb-0.5">
        <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar min-w-0">
          {!isMaster && (
            <button type="button" onClick={() => set({ open: !form.open })} className={pill(form.open)}>
              <span className="w-2 h-2 rounded-full bg-emerald-400" /> Open now
            </button>
          )}
          <button type="button" onClick={() => set({ rating: form.rating ? 0 : 4.5 })} className={pill(Boolean(form.rating))}>
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> 4.5+ rated
          </button>
          {form.budget > 0 && <span className={pill(true)}>Up to AED {form.budget}</span>}
          {form.sort && <span className={pill(true)}>{SORTS.find(([k]) => k === form.sort)?.[1]}</span>}
        </div>

        <div className="relative ml-auto shrink-0">
          <button type="button" onClick={() => setOpen(open === 'filters' ? null : 'filters')} aria-expanded={open === 'filters'} className={pill(open === 'filters')}>
            <SlidersHorizontal className="w-3.5 h-3.5" /> Filters
            {filterCount > 0 && <span className="ml-0.5 min-w-[1.1rem] h-[1.1rem] px-1 rounded-full bg-brand-600 text-white text-[10px] font-black flex items-center justify-center">{filterCount}</span>}
          </button>
          {open === 'filters' && (
            <div ref={filtersPop} className={`${POP} right-0 w-[20rem] max-w-[calc(100vw-2rem)] rounded-3xl bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 shadow-[0_30px_80px_rgba(2,6,23,0.35)] p-4 space-y-4 slider-text-animate`}>
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">Budget per service</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {BUDGETS.map((b) => (
                    <button key={b} type="button" onClick={() => set({ budget: b })} className={chip(form.budget === b)}>{b ? `Up to AED ${b}` : 'Any price'}</button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">Sort results by</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {SORTS.map(([key, text]) => (
                    <button key={key || 'best'} type="button" onClick={() => set({ sort: key })} className={chip(form.sort === key)}>{text}</button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between pt-1">
                <button type="button" onClick={() => set({ budget: 0, sort: '' })} className="text-xs font-bold text-gray-500 hover:text-gray-900 dark:hover:text-white">Reset</button>
                <button type="button" onClick={close} className="px-4 py-2 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-xs font-extrabold">Done</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </form>
  );
}
