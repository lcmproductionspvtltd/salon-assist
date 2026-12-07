import { Car, Flower2, PawPrint, Scissors, Sparkles, Wrench } from '../icons';
import { useEffect, useState } from 'react';
import { useNavigate } from '../router';
import { api } from '../api/client';
import Hero from '../components/Hero';
import { MasterCard, ProductCard, SectionHeader, SkeletonCards, VendorCard } from '../components/Cards';
import { useApp } from '../context/AppContext';
import { CATEGORIES } from '../lib/utils';

const CATEGORY_ICONS = { Scissors, Flower2, Car, Sparkles, Wrench, PawPrint };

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
  // Salons first: hair & beauty masters lead the masters row, then the trades by rating.
  const mastersSalonFirst = masters && [...masters].sort(
    (a, b) => (b.category === 'Hair Styling') - (a.category === 'Hair Styling') || b.rating - a.rating,
  );
  const grid = 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6';
  const slider = 'flex gap-6 overflow-x-auto hide-scrollbar pb-4 snap-x snap-mandatory';

  return (
    <div className="space-y-12 pb-20">
      <Hero vendors={vendors} masters={masters} />

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <SectionHeader big title="Explore Services" subtitle="Salons first, plus every kind of appointment: pick a category" onAction={() => navigate('/salons')} />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
          {CATEGORIES.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.icon] || Sparkles;
            return (
              <div
                key={cat.name}
                onClick={() => navigate(cat.to)}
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
        <SectionHeader title="Top Rated Salons & Businesses" subtitle="Salons, spas, studios and garages with live slot scheduling" onAction={() => navigate('/salons')} />
        <div className={grid}>{vendors ? vendors.slice(0, 6).map((v) => <VendorCard key={v.id} v={v} />) : <SkeletonCards />}</div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          title="Recommended For You"
          subtitle={user ? `Personalized picks for ${user.name.split(' ')[0]}, based on the services you book` : 'Personalized picks based on the services you book'}
          onAction={() => navigate('/salons')}
        />
        <div className={grid}>{recommended ? recommended.map((v) => <VendorCard key={v.id} v={v} />) : <SkeletonCards />}</div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <SectionHeader plain title="The best masters" subtitle="Independent pros for any job: stylists, barbers, plumbers, electricians, mechanics" actionLabel="See all" onAction={() => navigate('/masters')} />
        <div className={slider}>{mastersSalonFirst ? mastersSalonFirst.map((m) => <MasterCard key={m.id} m={m} slider />) : <SkeletonCards className="h-96 w-72 shrink-0" />}</div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <SectionHeader plain title="Brands" subtitle="Partnered with industry-leading beauty and wellness brands" actionLabel="See all" onAction={() => navigate('/products')} />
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
        <SectionHeader title="New on Salon Assist" subtitle="Recently joined salons and service businesses" onAction={() => navigate('/salons')} />
        <div className={grid}>
          {vendors ? vendors.filter((v) => v.badge === 'New Addition').map((v) => <VendorCard key={v.id} v={v} />) : <SkeletonCards count={2} />}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <SectionHeader title="Products" subtitle="Shop professional hair care, skincare, and beauty tools" onAction={() => navigate('/products')} />
        <div className={slider}>{products ? products.map((p) => <ProductCard key={p.id} p={p} slider />) : <SkeletonCards className="h-96 w-72 shrink-0" />}</div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <SectionHeader title="All Businesses" subtitle="Every verified salon, studio, garage and service business" onAction={() => navigate('/salons')} />
        <div className={slider}>
          {(vendors || []).map((v) => (
            <div key={v.id} className="shrink-0 w-72 sm:w-80 snap-center"><VendorCard v={v} /></div>
          ))}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <Banner
          image="/images/photo-1560066984-138dadb4c035.jpg"
          title="Demand appointment"
          text="Imagine: you wake up in the morning, radiating freshness and readiness for new adventures, knowing that today you have a meeting with your personal master."
          onClick={() => navigate('/salons')}
        />
        <Banner
          image="/images/photo-1522337660859-02fbefca4702.jpg"
          title="For business"
          text="Salons, spas, garages, pet groomers and independent masters: take appointments online with live slots, staff scheduling and payments."
          onClick={() => navigate('/partner')}
        />
      </section>
    </div>
  );
}
