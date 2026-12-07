import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { Calendar, CheckCircle2, Clock, MapPin, Search, Sparkles, Star } from '../icons';
import { HERO_PHRASES, HERO_SERVICES, todayISO } from '../lib/utils';
import { useNavigate } from '../router';

// Self-hosted photos (see scripts/fetch_assets.sh).
const HERO_BG = '/images/hero-salon-2400.jpg';
const HERO_BG_FALLBACK = '/images/photo-1521590832167-7bcbfaa6381f.jpg';
const CARD_PHOTO = '/images/photo-1562322140-8baeececf3df.jpg';
const AVATARS = [
  '/images/photo-1580489944761-15a19d654956.jpg',
  '/images/photo-1507003211169-0a1dd7228f2d.jpg',
  '/images/photo-1544005313-94ddf0286df2.jpg',
  '/images/photo-1524504388940-b1c1722653e1.jpg',
];

function HeroBackground() {
  return (
    <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden bg-slate-950">
      <img
        src={HERO_BG}
        onError={(e) => { if (!e.currentTarget.src.endsWith(HERO_BG_FALLBACK)) e.currentTarget.src = HERO_BG_FALLBACK; }}
        alt=""
        fetchpriority="high"
        className="hero-kenburns absolute inset-0 w-full h-full object-cover object-[65%_center]"
      />
      {/* Readability: dark on the text side, photo shows through on the right */}
      <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/75 to-slate-950/10" />
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/50 via-transparent to-transparent" />
      {/* Brand glow + texture */}
      <div className="absolute -top-40 -left-32 w-[36rem] h-[36rem] rounded-full bg-brand-600/30 blur-3xl animate-glow" />
      <div className="absolute -bottom-48 right-0 w-[32rem] h-[32rem] rounded-full bg-accent-600/25 blur-3xl animate-glow [animation-delay:2s]" />
      <div className="absolute inset-0 opacity-[0.06] bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:22px_22px]" />
      {/* Melt into the page below */}
      <div className="absolute bottom-0 inset-x-0 h-28 bg-gradient-to-t from-gray-50 dark:from-slate-950 to-transparent" />
    </div>
  );
}

function ShowcaseCards({ onOpen }) {
  return (
    <div className="hidden lg:block lg:col-span-5 relative h-[440px]" aria-hidden="true">
      {/* Rating badge */}
      <div className="absolute left-0 top-6 z-20 flex items-center gap-3 rounded-2xl bg-white/95 dark:bg-slate-900/95 px-4 py-3 shadow-2xl animate-float-delayed">
        <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950 flex items-center justify-center">
          <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
        </div>
        <div>
          <p className="text-sm font-black text-gray-900 dark:text-white leading-tight">4.9 / 5 rating</p>
          <p className="text-[11px] font-semibold text-gray-500">Top-rated experts</p>
        </div>
      </div>

      {/* Salon card */}
      <button
        type="button"
        tabIndex={-1}
        onClick={onOpen}
        className="absolute right-0 top-0 w-[340px] rounded-[2rem] bg-white/10 backdrop-blur-xl border border-white/20 p-3 shadow-[0_30px_80px_rgba(2,6,23,0.5)] text-left animate-float transition hover:bg-white/15"
      >
        <div className="relative h-52 rounded-[1.5rem] overflow-hidden">
          <img src={CARD_PHOTO} alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
          <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 text-[10px] font-extrabold text-gray-900 shadow">
            <span className="relative flex w-2 h-2">
              <span className="absolute inline-flex w-full h-full rounded-full bg-emerald-400 opacity-75 animate-ping" />
              <span className="relative inline-flex w-2 h-2 rounded-full bg-emerald-500" />
            </span>
            Live slots open
          </span>
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white/90 text-xs font-extrabold text-gray-900 shadow">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> 4.9
          </span>
        </div>
        <div className="px-2 pt-4 pb-2 space-y-3">
          <div>
            <p className="text-base font-extrabold text-white">Luxe &amp; Glow Studio</p>
            <p className="text-xs font-semibold text-white/60 flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> Downtown · Hair &amp; Beauty</p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {['10:00 AM', '11:30 AM', '02:00 PM'].map((t, i) => (
              <span
                key={t}
                className={`py-2 rounded-xl text-center text-[11px] font-extrabold ${
                  i === 1 ? 'bg-gradient-to-r from-brand-600 to-accent-600 text-white shadow-lg shadow-brand-500/40' : 'bg-white/10 border border-white/20 text-white/90'
                }`}
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      </button>

      {/* Confirmation toast */}
      <div className="absolute left-6 bottom-2 z-20 w-64 flex items-center gap-3 rounded-2xl bg-white dark:bg-slate-900 p-4 shadow-2xl animate-float-delayed [animation-delay:2.4s]">
        <div className="w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-950 flex items-center justify-center shrink-0">
          <CheckCircle2 className="w-5 h-5 text-emerald-500" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-black text-gray-900 dark:text-white">Booking confirmed</p>
          <p className="text-[11px] font-semibold text-gray-500 truncate">Signature Haircut · 11:30 AM</p>
        </div>
      </div>
    </div>
  );
}

export default function Hero() {
  const navigate = useNavigate();
  const { showToast } = useApp();
  const [phrase, setPhrase] = useState(0);
  const [form, setForm] = useState({ q: '', location: 'Downtown', date: todayISO(), time: 'Any Time' });

  useEffect(() => {
    const id = setInterval(() => setPhrase((p) => (p + 1) % HERO_PHRASES.length), 3800);
    return () => clearInterval(id);
  }, []);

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
    <section className="relative isolate overflow-hidden pt-32 sm:pt-44 pb-10 sm:pb-12 px-4 sm:px-6 lg:px-8">
      <HeroBackground />

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 space-y-7 text-left">
          <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white/10 border border-white/20 backdrop-blur-md text-[10px] sm:text-xs font-black text-white/90 uppercase tracking-[0.2em]">
            <Sparkles className="w-3.5 h-3.5 text-rose-300" /> Salons &amp; services on demand
          </div>

          <h1 className="text-[2.5rem] sm:text-6xl lg:text-7xl font-black tracking-tight leading-[1.05] text-white drop-shadow-[0_2px_24px_rgba(0,0,0,0.35)]">
            Book Top <br />
            <span key={phrase} className="bg-gradient-to-r from-rose-300 via-pink-400 to-fuchsia-400 bg-clip-text text-transparent inline-block py-1 whitespace-nowrap slider-text-animate">
              {HERO_PHRASES[phrase]}
            </span>
            <br />
            Near You.
          </h1>

          <p className="text-white/80 text-base sm:text-lg font-medium max-w-xl leading-relaxed">
            Salons and beauty experts first, plus spa, nails, car care, home cleaning and pet grooming. Compare verified
            providers and book in seconds with <span className="text-rose-300 font-bold">live slot scheduling.</span>
          </p>

          <div className="flex flex-wrap gap-2">
            {HERO_SERVICES.map((svc) => (
              <button
                key={svc.label}
                type="button"
                onClick={() => navigate(svc.to)}
                className={`px-4 py-2 rounded-full text-xs font-extrabold transition backdrop-blur-md ${
                  svc.primary
                    ? 'bg-gradient-to-r from-brand-600 to-accent-600 text-white shadow-lg shadow-brand-500/40 hover:opacity-95'
                    : 'bg-white/10 border border-white/20 text-white/90 hover:bg-white/20'
                }`}
              >
                {svc.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
            <div className="flex items-center gap-3">
              <div className="flex -space-x-3">
                {AVATARS.map((src) => (
                  <img key={src} src={src} alt="" className="w-10 h-10 rounded-full object-cover ring-2 ring-slate-900" />
                ))}
              </div>
              <div>
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />)}
                </div>
                <p className="text-xs font-semibold text-white/70">Verified salons &amp; pros · instant confirmation</p>
              </div>
            </div>
          </div>
        </div>

        <ShowcaseCards onOpen={() => navigate('/salons')} />
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); search(); }}
        className="max-w-7xl mx-auto mt-12 sm:mt-14 bg-white/95 dark:bg-slate-900/90 backdrop-blur-2xl rounded-[2rem] sm:rounded-[2.5rem] shadow-[0_30px_80px_rgba(2,6,23,0.35)] p-4 sm:p-5 border border-white/70 dark:border-slate-700/60"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_auto] gap-3">
          <div className={field}>
            <div className={bubble}><Search className="w-4 h-4 text-brand-500 group-hover:scale-110 transition" /></div>
            <div className="w-full">
              <label className={label}>Service or Salon</label>
              <input value={form.q} onChange={set('q')} placeholder="Haircut, Spa, Car wash..." className={input} />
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
