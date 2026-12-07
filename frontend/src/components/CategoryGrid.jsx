import { ArrowRight, Car, Flower2, PawPrint, Scissors, Sparkles, Users, Wrench } from '../icons';
import { CATEGORIES } from '../lib/utils';
import { useNavigate } from '../router';

const ICONS = { Scissors, Flower2, Car, Sparkles, Wrench, PawPrint, Users };

/** Live number of businesses offering a category, or masters working in it. */
function countFor(cat, vendors, masters) {
  if (cat.kind === 'both') {
    if (!vendors || !masters) return null;
    return {
      places: vendors.filter((v) => (v.categories || []).includes(cat.category)).length,
      masters: masters.filter((m) => m.category === cat.masterCategory).length,
    };
  }
  if (cat.kind === 'vendor') {
    if (!vendors) return null;
    return vendors.filter((v) => (v.categories || []).includes(cat.category)).length;
  }
  if (!masters) return null;
  return cat.category ? masters.filter((m) => m.category === cat.category).length : masters.length;
}

function countLabel(cat, n) {
  if (n === null) return '…';
  if (typeof n === 'object') {
    const parts = [n.places && `${n.places} ${n.places === 1 ? 'place' : 'places'}`, n.masters && `${n.masters} ${n.masters === 1 ? 'master' : 'masters'}`];
    return parts.filter(Boolean).join(' · ') || 'Coming soon';
  }
  if (n === 0) return 'Coming soon';
  if (cat.kind === 'master') return `${n} ${n === 1 ? 'master' : 'masters'}`;
  return `${n} ${n === 1 ? 'place' : 'places'}`;
}

function Tile({ cat, count }) {
  const navigate = useNavigate();
  const Icon = ICONS[cat.icon] || Sparkles;
  const soon = count === 0 || (count && typeof count === 'object' && !count.places && !count.masters);

  return (
    <button
      type="button"
      onClick={() => !soon && navigate(cat.to)}
      aria-label={`${cat.name}: ${countLabel(cat, count)}`}
      className={`group relative overflow-hidden rounded-[2rem] lg:rounded-[2.5rem] text-left ${cat.bgGradient} border ${cat.borderColor} shadow-xl ${cat.glowColor} hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 ${cat.layout} ${soon ? 'cursor-default' : ''}`}
    >
      {/* Photo + colour wash in the category's own colours */}
      <img
        src={cat.image}
        alt=""
        loading="lazy"
        className="absolute inset-0 w-full h-full object-cover scale-100 group-hover:scale-110 transition-transform duration-700 ease-out"
      />
      <div className={`absolute inset-0 bg-gradient-to-t ${cat.tint}`} />
      <div className="absolute inset-0 bg-gradient-to-br from-black/10 via-transparent to-black/30" />
      <div className="absolute -right-10 -top-10 w-40 h-40 bg-white/20 rounded-full blur-3xl pointer-events-none opacity-0 group-hover:opacity-100 transition duration-500" />

      <div className="relative h-full flex flex-col justify-between p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className={`${cat.featured ? 'w-16 h-16' : 'w-12 h-12'} rounded-2xl bg-white/25 backdrop-blur-md border border-white/30 flex items-center justify-center text-white shadow-2xl transition transform group-hover:rotate-6 group-hover:scale-110`}>
            <Icon className={`${cat.featured ? 'w-8 h-8' : 'w-6 h-6'} stroke-[2.5] text-white drop-shadow`} />
          </div>
          <span className={`px-3 py-1 rounded-full backdrop-blur-md text-[10px] font-black uppercase tracking-wider ${soon ? 'bg-black/30 text-white/70' : 'bg-white/90 text-gray-900'}`}>
            {countLabel(cat, count)}
          </span>
        </div>

        <div className="space-y-1.5">
          {cat.featured && (
            <span className="inline-block px-2.5 py-1 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-[10px] font-black uppercase tracking-widest text-white">
              Most booked
            </span>
          )}
          <h3 className={`${cat.featured ? 'text-3xl sm:text-4xl' : cat.wide ? 'text-2xl' : 'text-lg sm:text-xl'} font-black tracking-tight text-white drop-shadow-md`}>
            {cat.name}
          </h3>
          <p className={`${cat.featured ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'} font-semibold text-white/85 max-w-xs leading-snug`}>{cat.blurb}</p>
          {!soon && (
            <span className="inline-flex items-center gap-1.5 pt-1.5 text-xs font-extrabold text-white opacity-90 group-hover:opacity-100">
              {cat.kind === 'master' ? 'Find a master' : cat.kind === 'both' ? 'Book a company or master' : 'Book now'}
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

/**
 * Bento layout, salon first: Hair Styling is the big featured tile, beauty, spa,
 * car and pet tiles sit beside it, and the trades (home services + all masters)
 * form the bottom row. Mobile: two columns, wide tiles span both.
 */
export default function CategoryGrid({ vendors, masters }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 lg:grid-rows-[repeat(3,minmax(190px,auto))] gap-4 sm:gap-5">
      {CATEGORIES.map((cat) => (
        <Tile key={cat.name} cat={cat} count={countFor(cat, vendors, masters)} />
      ))}
    </div>
  );
}
