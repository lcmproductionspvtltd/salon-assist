import { Calendar, Car, Clock, Flower2, Heart, Home, MapPin, Scissors, Search, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { MasterCard, ProductCard, SectionHeader, SkeletonCards, VendorCard } from '../components/Cards';
import { useApp } from '../context/AppContext';
import { CATEGORIES, HERO_PHRASES, todayISO } from '../lib/utils';

const CATEGORY_ICONS = { Scissors, Flower2, Car, Sparkles, Home, Heart };

function useHomeData(user) {
  const [data, setData] = useState({ vendors: null, recommended: null, masters: null, brands: null, products: null });
  const { showToast } = useApp();

  useEffect(() => {
    let alive = true;
    Promise.all([api.get('/api/vendors'), api.get('/api/freelancers'), api.get('/api/brands'), api.get('/api/products')])
      .then(([vendors, masters, brands, products]) => alive && setData((d) => ({ ...d, vendors, masters, brands, products })))
      .catch((e) => showToast(e.message));
    return () => { alive = false; };
  }, [showToast]);

  // Recommendations change when the signed-in user changes.
  useEffect(() => {
    let alive = true;
    api.get('/api/vendors/recommended').then((recommended) => alive && setData((d) => ({ ...d, recommended }))).catch(() => {});
    return () => { alive = false; };
  }, [user]);

  return data;
}

function HeroSearch() {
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
    <section className="relative pt-32 sm:pt-44 pb-20 px-4 sm:px-6 lg:px-8 overflow-hidden hero-bg-soft transition-all duration-500">
      <div className="max-w-4xl mx-auto relative z-10 space-y-8">
        <div className="space-y-4 text-left">
          <div className="flex items-center gap-3 text-[10px] sm:text-xs font-black text-gray-500 dark:text-gray-400 uppercase tracking-[0.2em]">
            <span className="w-6 h-[2px] bg-brand-500" /> Beauty on demand
          </div>
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black tracking-tight leading-[1.05] text-gray-900 dark:text-white">
            Book Top <br />
            <span key={phrase} className="bg-gradient-to-r from-brand-500 via-rose-500 to-accent-500 bg-clip-text text-transparent inline-block py-1 slider-text-animate">
              {HERO_PHRASES[phrase]}
            </span>
            <br />
            Beauty Experts
          </h1>
          <p className="text-gray-600 dark:text-gray-300 text-base sm:text-lg font-medium max-w-xl leading-relaxed">
            Book top-tier hair stylists, rejuvenating spa treatments, and professional beauty experts instantly with <span className="text-brand-500 font-bold">live slot scheduling.</span>
          </p>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); search(); }} className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-3xl rounded-[2rem] sm:rounded-[3rem] shadow-[0_20px_50px_rgba(244,63,94,0.15)] dark:shadow-none p-4 sm:p-5 border border-white dark:border-slate-800 transition-colors">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className={field}>
              <div className={bubble}><Search className="w-4 h-4 text-brand-500 group-hover:scale-110 transition" /></div>
              <div className="w-full">
                <label className={label}>Service or Salon</label>
                <input value={form.q} onChange={set('q')} placeholder="Haircut, Spa, Nails..." className={input} />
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
          </div>
          <div className="mt-3">
            <button type="submit" className="w-full py-4 bg-gradient-to-r from-brand-700 via-brand-600 to-rose-500 hover:opacity-95 text-white font-black rounded-2xl shadow-lg shadow-brand-500/30 transition transform active:scale-[0.99] flex items-center justify-center gap-2 group text-base">
              <Sparkles className="w-5 h-5 transition-transform group-hover:rotate-12" /> Explore Available Services Now
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}

function Banner({ image, title, text, onClick }) {
  return (
    <div className="relative rounded-[2.5rem] overflow-hidden shadow-2xl h-80 sm:h-96 flex items-end p-8 sm:p-12 group cursor-pointer" onClick={onClick}>
      <img src={image} alt="" className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition duration-700" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
      <div className="relative z-10 max-w-2xl space-y-4 text-white">
        <h2 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">{title}</h2>
        <p className="text-sm sm:text-base font-medium text-gray-200 leading-relaxed">{text}</p>
        <div>
          <button className="px-6 py-3 bg-white text-gray-900 font-extrabold text-sm rounded-2xl shadow-xl hover:bg-gray-100 transition">Download</button>
        </div>
      </div>
    </div>
  );
}

export default function Explore() {
  const navigate = useNavigate();
  const { user, showToast } = useApp();
  const { vendors, recommended, masters, brands, products } = useHomeData(user);
  const grid = 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6';
  const slider = 'flex gap-6 overflow-x-auto hide-scrollbar pb-4 snap-x snap-mandatory';

  return (
    <div className="space-y-12 pb-20">
      <HeroSearch />

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <SectionHeader big title="Explore Services" subtitle="Select a category to find top professionals" onAction={() => navigate('/salons')} />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
          {CATEGORIES.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.icon] || Sparkles;
            return (
              <div
                key={cat.name}
                onClick={() => navigate(cat.name === 'Home Cleaning' ? '/masters?q=clean' : `/salons?q=${encodeURIComponent(cat.name)}`)}
                className={`group cursor-pointer ${cat.bgGradient} p-6 rounded-[2.5rem] shadow-xl ${cat.glowColor} border ${cat.borderColor} hover:scale-105 transition-all duration-300 transform flex flex-col items-center text-center space-y-3 text-white relative overflow-hidden`}
              >
                <div className="absolute -right-6 -bottom-6 w-28 h-28 bg-white/20 rounded-full blur-2xl pointer-events-none" />
                <div className="w-16 h-16 rounded-2xl bg-white/30 backdrop-blur-md flex items-center justify-center text-white shadow-2xl transition transform group-hover:rotate-6 group-hover:scale-110">
                  <Icon className="w-8 h-8 stroke-[2.5] text-white drop-shadow" />
                </div>
                <span className="text-xs sm:text-sm font-black tracking-wide text-white drop-shadow-md">{cat.name}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader title="Top Rated Salons & Professionals" subtitle="Handpicked multi-vendor spots with live slot scheduling" onAction={() => navigate('/salons')} />
        <div className={grid}>{vendors ? vendors.map((v) => <VendorCard key={v.id} v={v} />) : <SkeletonCards />}</div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          title="Recommended For You"
          subtitle={user ? `Personalized beauty & wellness picks for ${user.name.split(' ')[0]}` : 'Personalized beauty & wellness picks based on your style'}
          onAction={() => navigate('/salons')}
        />
        <div className={grid}>{recommended ? recommended.map((v) => <VendorCard key={v.id} v={v} />) : <SkeletonCards />}</div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <SectionHeader title="The best masters" subtitle="Independent freelance experts available for direct booking & service orders" actionLabel="See all" onAction={() => navigate('/masters')} />
        <div className={slider}>{masters ? masters.map((m) => <MasterCard key={m.id} m={m} slider />) : <SkeletonCards className="h-96 w-72 shrink-0" />}</div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <SectionHeader title="Brands" subtitle="Partnered with industry-leading beauty and wellness brands" actionLabel="See all" onAction={() => navigate('/products')} />
        <div className="flex gap-4 overflow-x-auto hide-scrollbar pb-4 snap-x snap-mandatory">
          {(brands || []).map((b) => (
            <div key={b.id} onClick={() => showToast(`Showing authorized partners for ${b.name}`)} className="shrink-0 w-60 sm:w-64 bg-white dark:bg-slate-900 rounded-[2rem] p-4 border border-gray-100 dark:border-slate-800 shadow-sm flex items-center gap-4 hover:shadow-xl transition group cursor-pointer snap-center">
              <div className="w-14 h-14 shrink-0 bg-gray-50 dark:bg-slate-800 rounded-2xl p-2 flex items-center justify-center border border-gray-100 dark:border-slate-700">
                <img src={b.logo} alt={b.name} className="w-full h-full object-cover rounded-xl group-hover:scale-105 transition" />
              </div>
              <span className="text-sm font-extrabold text-gray-900 dark:text-white truncate">{b.name}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <SectionHeader title="New Salons" subtitle="Recently joined partner studios and wellness spaces" onAction={() => navigate('/salons')} />
        <div className={grid}>
          {vendors ? vendors.filter((v) => v.badge === 'New Addition').map((v) => <VendorCard key={v.id} v={v} />) : <SkeletonCards count={2} />}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <SectionHeader title="Products" subtitle="Shop professional hair care, skincare, and beauty tools" onAction={() => navigate('/products')} />
        <div className={slider}>{products ? products.map((p) => <ProductCard key={p.id} p={p} slider />) : <SkeletonCards className="h-96 w-72 shrink-0" />}</div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <SectionHeader title="All Shops" subtitle="Explore all verified partner shops and studios" onAction={() => navigate('/salons')} />
        <div className={slider}>
          {(vendors || []).map((v) => (
            <div key={v.id} className="shrink-0 w-72 sm:w-80 snap-center"><VendorCard v={v} /></div>
          ))}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <Banner
          image="https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&q=80&w=1920"
          title="Demand appointment"
          text="Imagine: you wake up in the morning, radiating freshness and readiness for new adventures, knowing that today you have a meeting with your personal master."
          onClick={() => navigate('/salons')}
        />
        <Banner
          image="https://images.unsplash.com/photo-1522337660859-02fbefca4702?auto=format&fit=crop&q=80&w=1920"
          title="For business"
          text="Welcome to the world of comfort – welcome to our master booking service"
          onClick={() => navigate('/partner')}
        />
      </section>
    </div>
  );
}
