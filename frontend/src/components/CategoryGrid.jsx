import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Car, Flower2, PawPrint, Scissors, Sparkles, Users, Wrench } from '../icons';
import { CATEGORIES } from '../lib/utils';
import { useNavigate } from '../router';

const ICONS = { Scissors, Flower2, Car, Sparkles, Wrench, PawPrint, Users };

/** Live number of businesses / masters behind a category. */
function countFor(cat, vendors, masters) {
  const places = vendors ? vendors.filter((v) => (v.categories || []).includes(cat.category)).length : 0;
  const tradeOf = cat.kind === 'both' ? cat.masterCategory : cat.category;
  const pros = masters ? masters.filter((m) => !tradeOf || m.category === tradeOf).length : 0;
  if (cat.kind === 'vendor') return { places, masters: 0, ready: Boolean(vendors) };
  if (cat.kind === 'master') return { places: 0, masters: pros, ready: Boolean(masters) };
  return { places, masters: pros, ready: Boolean(vendors && masters) };
}

function countLabel({ places, masters, ready }) {
  if (!ready) return '…';
  const parts = [places ? `${places} ${places === 1 ? 'place' : 'places'}` : null, masters ? `${masters} ${masters === 1 ? 'master' : 'masters'}` : null];
  return parts.filter(Boolean).join(' · ') || 'Coming soon';
}

function CategoryCard({ cat, count, index }) {
  const navigate = useNavigate();
  const Icon = ICONS[cat.icon] || Sparkles;
  const soon = count.ready && !count.places && !count.masters;

  return (
    <button
      type="button"
      onClick={() => !soon && navigate(cat.to)}
      aria-label={`${cat.name}: ${countLabel(count)}`}
      className={`group relative shrink-0 snap-start overflow-hidden rounded-[2rem] text-left w-[15.5rem] sm:w-[17rem] h-[21rem] bg-slate-900 shadow-lg hover:shadow-2xl hover:shadow-brand-500/20 hover:-translate-y-1 transition-all duration-300 ring-1 ring-black/5 dark:ring-white/10 ${soon ? 'cursor-default' : ''}`}
    >
      <img
        src={cat.image}
        alt=""
        loading={index < 4 ? 'eager' : 'lazy'}
        className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out"
      />
      {/* One consistent treatment for every card (no per-category colours) */}
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/45 to-slate-950/5" />
      <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-brand-600 to-accent-600 scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-500" />

      <div className="relative h-full flex flex-col justify-between p-5">
        <div className="flex items-start justify-between gap-2">
          <span className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center text-white transition group-hover:bg-gradient-to-br group-hover:from-brand-600 group-hover:to-accent-600 group-hover:border-transparent">
            <Icon className="w-5 h-5 stroke-[2.25]" />
          </span>
          {cat.featured && (
            <span className="px-2.5 py-1 rounded-full bg-gradient-to-r from-brand-600 to-accent-600 text-[9px] font-black uppercase tracking-widest text-white shadow-lg shadow-brand-500/30">
              Most booked
            </span>
          )}
        </div>

        <div className="space-y-2">
          <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${soon ? 'bg-white/10 text-white/60' : 'bg-white/90 text-gray-900'}`}>
            {countLabel(count)}
          </span>
          <h3 className="text-xl font-black tracking-tight text-white">{cat.name}</h3>
          <p className="text-xs font-semibold text-white/75 leading-snug line-clamp-2 min-h-[2rem]">{cat.blurb}</p>
          {!soon && (
            <span className="flex items-center gap-1.5 pt-1 text-xs font-extrabold text-rose-300 group-hover:text-white transition">
              Explore <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

/**
 * Horizontal, snap-scrolling category row (salon first). Arrow buttons on
 * desktop, swipe on touch; edges fade to hint there is more to scroll.
 */
export default function CategoryGrid({ vendors, masters }) {
  const track = useRef(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const update = () => {
    const el = track.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
  };

  useEffect(() => {
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  const scrollBy = (dir) => {
    const el = track.current;
    if (el) el.scrollBy({ left: dir * Math.max(el.clientWidth * 0.8, 280), behavior: 'smooth' });
  };

    // Uses only utility classes that already exist in the compiled stylesheet;
  // vertical centring is an inline style so it never depends on a CSS rebuild.
  const arrow = 'w-11 h-11 rounded-full items-center justify-center bg-white/95 dark:bg-slate-800 backdrop-blur-md border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white shadow-lg hover:bg-gradient-to-r hover:from-brand-600 hover:to-accent-600 hover:text-white transition';
  const arrowStyle = { top: 'calc(50% - 0.5rem)', transform: 'translateY(-50%)' };

  return (
    <div className="relative group/scroller">
      <div className="relative">
        <div
          ref={track}
          onScroll={update}
          className="flex gap-4 sm:gap-5 overflow-x-auto hide-scrollbar snap-x snap-mandatory scroll-smooth pb-4"
        >
          {CATEGORIES.map((cat, i) => (
            <CategoryCard key={cat.name} cat={cat} index={i} count={countFor(cat, vendors, masters)} />
          ))}
        </div>
        {/* Edge fades hint that the row scrolls */}
        <div className={`pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-gray-50 dark:from-slate-950 to-transparent transition-opacity ${edges.start ? 'opacity-0' : 'opacity-100'}`} />
        <div className={`pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-gray-50 dark:from-slate-950 to-transparent transition-opacity ${edges.end ? 'opacity-0' : 'opacity-100'}`} />

        {/* Floating arrows (desktop) */}
        <button type="button" onClick={() => scrollBy(-1)} disabled={edges.start} aria-label="Previous categories" style={arrowStyle} className={`${arrow} hidden md:flex absolute left-3 z-10 ${edges.start ? 'opacity-0 pointer-events-none' : ''}`}>
          <ArrowLeft className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => scrollBy(1)} disabled={edges.end} aria-label="More categories" style={arrowStyle} className={`${arrow} hidden md:flex absolute right-3 z-10 ${edges.end ? 'opacity-0 pointer-events-none' : ''}`}>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
