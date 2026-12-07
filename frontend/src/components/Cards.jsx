import { placeLabel } from '../lib/utils';
import { ArrowRight, Heart, MapPin, ShoppingBag, Sparkles, Star, Zap } from '../icons';
import { useNavigate } from '../router';
import { useApp } from '../context/AppContext';

/**
 * Home-page section header: eyebrow pill (icon + label + optional live count),
 * a large title whose last words get the brand gradient, a subtitle, and a
 * "View all" pill whose arrow fills with the gradient on hover.
 */
export function SectionHeader({ title, highlight, subtitle, eyebrow, icon: Icon = Sparkles, count, actionLabel = 'View all', onAction, big = false }) {
  // Split "Top Rated Salons" + highlight "Salons" -> plain part + gradient part.
  const hi = highlight && title.endsWith(highlight) ? highlight : null;
  const lead = hi ? title.slice(0, title.length - hi.length) : title;
  return (
    <div className={`flex items-end justify-between gap-4 sm:gap-6 ${big ? 'mb-6 sm:mb-8' : 'mb-5 sm:mb-7'}`}>
      <div className="min-w-0 max-w-2xl">
        {eyebrow && (
          <div className="inline-flex items-center gap-2 mb-3 pl-1 pr-3 py-1 rounded-full bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 shadow-sm">
            <span className="w-6 h-6 rounded-full bg-gradient-to-br from-brand-600 to-accent-600 flex items-center justify-center text-white">
              <Icon className="w-3.5 h-3.5" />
            </span>
            <span className="text-[11px] font-black uppercase tracking-widest text-gray-700 dark:text-gray-200">{eyebrow}</span>
            {count != null && (
              <span className="ml-0.5 px-2 py-0.5 rounded-full bg-brand-50 dark:bg-slate-800 text-[10px] font-black text-brand-600">{count}</span>
            )}
          </div>
        )}
        <h2 className={`${big ? 'text-[1.7rem] sm:text-4xl 2xl:text-5xl' : 'text-[1.45rem] sm:text-3xl 2xl:text-4xl'} font-black tracking-tight leading-tight text-gray-900 dark:text-white`}>
          {lead}
          {hi && <span className="bg-gradient-to-r from-brand-600 to-accent-600 bg-clip-text text-transparent">{hi}</span>}
        </h2>
        {subtitle && <p className="mt-1.5 sm:mt-2 text-[13px] sm:text-[15px] text-gray-500 dark:text-gray-400 font-medium leading-relaxed">{subtitle}</p>}
      </div>
      {onAction && (
        <button
          type="button"
          onClick={onAction}
          aria-label={actionLabel}
          className="group shrink-0 inline-flex items-center gap-3 p-1 sm:pl-5 sm:pr-1.5 sm:py-1.5 rounded-full bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-sm font-extrabold text-gray-900 dark:text-white shadow-sm hover:shadow-lg hover:border-brand-500 transition"
        >
          <span className="hidden sm:inline">{actionLabel}</span>
          <span className="w-8 h-8 rounded-full bg-gray-900 dark:bg-white text-white dark:text-gray-900 flex items-center justify-center transition group-hover:bg-gradient-to-br group-hover:from-brand-600 group-hover:to-accent-600 group-hover:text-white">
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition" />
          </span>
        </button>
      )}
    </div>
  );
}

export function SkeletonCards({ count = 3, className = 'h-80' }) {
  return Array.from({ length: count }).map((_, i) => (
    <div key={i} className={`${className} rounded-3xl bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 animate-pulse`} />
  ));
}

export function EmptyState({ text, children }) {
  return (
    <div className="col-span-full text-center py-12 bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm space-y-3">
      <p className="text-sm font-semibold text-gray-500">{text}</p>
      {children}
    </div>
  );
}

export function VendorCard({ v }) {
  const navigate = useNavigate();
  const { isWished, toggleWish } = useApp();
  const fav = isWished('vendor', v.id);
  const open = () => navigate(`/salons/${v.id}`);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm hover:shadow-xl transition overflow-hidden flex flex-col group cursor-pointer h-full" onClick={open}>
      <div className="relative h-48 overflow-hidden bg-gray-100 dark:bg-slate-800">
        <img src={v.image} alt={v.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
        <span className="absolute top-3 left-3 px-3 py-1 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md rounded-full text-[10px] font-extrabold text-gray-900 dark:text-white shadow">{v.badge}</span>
        <button
          onClick={(e) => { e.stopPropagation(); toggleWish('vendor', v.id); }}
          className="absolute top-3 right-3 p-2 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md text-gray-700 dark:text-gray-200 hover:scale-110 transition shadow"
          aria-label="Toggle favorite"
        >
          <Heart className={`w-4 h-4 ${fav ? 'fill-rose-500 text-rose-500' : ''}`} />
        </button>
        <div className="absolute bottom-3 right-3 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-2.5 py-1 rounded-xl flex items-center gap-1 text-xs font-extrabold text-gray-900 dark:text-white shadow">
          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {v.rating} ({v.reviews_count})
        </div>
      </div>
      <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-1">
          <span className="text-[10px] font-bold text-brand-600 dark:text-brand-400 uppercase tracking-wider">{v.type}</span>
          <h3 className="text-lg font-extrabold text-gray-900 dark:text-white group-hover:text-brand-600 transition">{v.name}</h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-gray-400" /> {v.address}</p>
        </div>
        <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-[10px] text-gray-400 uppercase font-bold block">Services From</span>
            <span className="text-base font-extrabold text-gray-900 dark:text-white">AED {v.price_from}</span>
          </div>
          <button onClick={(e) => { e.stopPropagation(); open(); }} className="px-4 py-2.5 bg-gray-900 dark:bg-brand-600 hover:bg-black text-white text-xs font-bold rounded-xl shadow transition">
            View &amp; Book
          </button>
        </div>
      </div>
    </div>
  );
}

export function ProductCard({ p, slider = false }) {
  const navigate = useNavigate();
  const { isWished, toggleWish, addToCart } = useApp();
  const fav = isWished('product', p.id);

  const add = (e) => {
    e.stopPropagation();
    addToCart({ product_id: p.id }, p.name);
  };
  const buy = async (e) => {
    e.stopPropagation();
    if (await addToCart({ product_id: p.id }, p.name)) navigate('/bookings');
  };

  return (
    <div
      className={`bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm hover:shadow-xl transition overflow-hidden flex flex-col group cursor-pointer ${slider ? 'shrink-0 w-72 sm:w-80 snap-center' : ''}`}
      onClick={() => navigate(`/products/${p.id}`)}
    >
      <div className="relative h-48 overflow-hidden bg-gray-100 dark:bg-slate-800">
        <img src={p.images[0]} alt={p.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
        <span className="absolute top-3 left-3 px-3 py-1 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md rounded-full text-[10px] font-extrabold text-brand-600 dark:text-brand-400 shadow">{p.category}</span>
        <button onClick={(e) => { e.stopPropagation(); toggleWish('product', p.id); }} className="absolute top-3 right-3 p-2 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md text-gray-700 dark:text-gray-200 hover:scale-110 transition shadow">
          <Heart className={`w-4 h-4 ${fav ? 'fill-rose-500 text-rose-500' : ''}`} />
        </button>
        <div className="absolute bottom-3 right-3 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-2.5 py-1 rounded-xl flex items-center gap-1 text-xs font-extrabold text-gray-900 dark:text-white shadow">
          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {p.rating}
        </div>
      </div>
      <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-1">
          <span className={`text-[10px] font-bold ${p.in_stock ? 'text-emerald-600' : 'text-rose-600'} uppercase`}>{p.in_stock ? 'In Stock' : 'Out of Stock'}</span>
          <h3 className="text-base font-extrabold text-gray-900 dark:text-white group-hover:text-brand-600 transition truncate">{p.name}</h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2">{p.description}</p>
        </div>
        <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between gap-2">
          <span className="text-lg font-extrabold text-gray-900 dark:text-white">AED {p.price.toFixed(2)}</span>
          <div className="flex items-center gap-1.5">
            <button onClick={add} disabled={!p.in_stock} className="px-3 py-2 bg-gradient-to-r from-brand-600 to-accent-600 hover:opacity-95 disabled:opacity-40 text-white text-[11px] font-extrabold rounded-xl shadow transition flex items-center gap-1">
              <ShoppingBag className="w-3 h-3" /> Add
            </button>
            <button onClick={buy} disabled={!p.in_stock} className="px-3 py-2 bg-gray-900 dark:bg-slate-800 hover:bg-black disabled:opacity-40 text-white text-[11px] font-extrabold rounded-xl shadow transition flex items-center gap-1">
              <Zap className="w-3 h-3" /> Buy
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function MasterCard({ m, slider = false }) {
  const { openMaster, isWished, toggleWish } = useApp();
  const fav = isWished('freelancer', m.id);
  return (
    <div
      className={`${slider ? 'shrink-0 w-72 sm:w-80 snap-center' : ''} bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm hover:shadow-xl transition overflow-hidden flex flex-col group cursor-pointer`}
      onClick={() => openMaster(m.id)}
    >
      <div className="relative h-64 overflow-hidden bg-gray-100 dark:bg-slate-800">
        <img src={m.image} alt={m.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
        <button onClick={(e) => { e.stopPropagation(); toggleWish('freelancer', m.id); }} className="absolute top-4 right-4 p-2.5 rounded-full bg-white/80 dark:bg-slate-900/80 backdrop-blur-md text-gray-700 dark:text-gray-200 hover:scale-110 transition shadow-md">
          <Heart className={`w-4 h-4 text-rose-500 ${fav ? 'fill-rose-500' : ''}`} />
        </button>
      </div>
      <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-extrabold text-gray-900 dark:text-white">{m.name}</h3>
            <span className="px-2.5 py-1 bg-gray-100 dark:bg-slate-800 rounded-xl text-xs font-extrabold text-gray-900 dark:text-white flex items-center gap-1">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {m.rating}
            </span>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">
            {m.role}
            {m.category && <span className="ml-1.5 px-2 py-0.5 rounded-full bg-brand-50 dark:bg-brand-950 text-brand-600 dark:text-brand-400 text-[9px] font-black uppercase tracking-wider">{m.category === 'Hair Styling' ? 'Hair & Beauty' : m.category}</span>}
          </p>
        </div>
        <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-[9px] text-gray-400 uppercase font-bold block">Starting from</span>
            <span className="text-base font-extrabold text-gray-900 dark:text-white">AED {m.price}</span>
          </div>
          <div>
            <span className="text-[9px] text-gray-400 uppercase font-bold block">Service place</span>
            <span className="text-xs font-extrabold text-gray-900 dark:text-white">{placeLabel(m.service_place)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
