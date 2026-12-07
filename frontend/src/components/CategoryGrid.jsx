import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Car, Flower2, PawPrint, Scissors, Sparkles, Users, Wrench } from '../icons';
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

function countLabel({ places, masters }) {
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
      aria-label={count.ready ? `${cat.name}: ${countLabel(count)}` : cat.name}
      className={`group relative shrink-0 snap-start overflow-hidden rounded-[2rem] text-left w-[16rem] sm:w-[18rem] h-[24rem] bg-slate-900 shadow-xl shadow-slate-900/10 hover:shadow-2xl hover:shadow-brand-500/25 hover:-translate-y-1.5 transition-all duration-500 ${soon ? 'cursor-default' : ''}`}
    >
      <img
        src={cat.image}
        alt=""
        loading={index < 4 ? 'eager' : 'lazy'}
        className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-[900ms] ease-out"
      />
      {/* Same treatment for every card: photo stays visible, text sits on glass */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/70" />
      <div className="absolute inset-0 rounded-[2rem] ring-1 ring-inset ring-white/10 group-hover:ring-2 group-hover:ring-brand-500/70 transition" />

      {/* Top row: index + badge */}
      <div className="absolute top-4 inset-x-4 flex items-center justify-between">
        <span className="px-3 py-1 rounded-full bg-black/30 backdrop-blur-md border border-white/20 text-[11px] font-black tracking-widest text-white/90">
          {String(index + 1).padStart(2, '0')}
        </span>
        {cat.featured && (
          <span className="px-3 py-1 rounded-full bg-gradient-to-r from-brand-600 to-accent-600 text-[10px] font-black uppercase tracking-widest text-white shadow-lg shadow-brand-500/40">
            Most booked
          </span>
        )}
      </div>

      {/* Glass info panel */}
      <div className="absolute inset-x-3 bottom-3 rounded-[1.5rem] bg-white/10 backdrop-blur-xl border border-white/20 p-4 shadow-2xl">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 shrink-0 rounded-2xl bg-gradient-to-br from-brand-600 to-accent-600 flex items-center justify-center text-white shadow-lg shadow-brand-500/30">
            <Icon className="w-5 h-5 stroke-[2.25]" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-black tracking-tight text-white truncate">{cat.name}</h3>
            <p className={`text-[11px] font-bold truncate transition-opacity ${count.ready ? 'opacity-100' : 'opacity-0'} ${soon ? 'text-white/50' : 'text-white/75'}`}>
              {count.ready ? countLabel(count) : 'Loading'}
            </p>
          </div>
          {!soon && (
            <span className="w-9 h-9 shrink-0 rounded-full bg-white text-gray-900 flex items-center justify-center transition group-hover:bg-gradient-to-br group-hover:from-brand-600 group-hover:to-accent-600 group-hover:text-white group-hover:rotate-45">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          )}
        </div>
        {/* Description slides open on hover (always shown on touch screens) */}
        <div className="grid grid-rows-[0fr] group-hover:grid-rows-[1fr] [@media(hover:none)]:grid-rows-[1fr] transition-[grid-template-rows] duration-500">
          <p className="overflow-hidden text-xs font-medium text-white/80 leading-snug">
            <span className="block pt-3">{cat.blurb}</span>
          </p>
        </div>
      </div>
    </button>
  );
}

/** Horizontal snap-scrolling category row (salon first), arrows on desktop, swipe on touch. */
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
    if (el) el.scrollBy({ left: dir * Math.max(el.clientWidth * 0.8, 300), behavior: 'smooth' });
  };

  const arrow = 'w-12 h-12 rounded-full items-center justify-center bg-white dark:bg-slate-800 text-gray-900 dark:text-white shadow-xl ring-1 ring-black/5 hover:bg-gradient-to-r hover:from-brand-600 hover:to-accent-600 hover:text-white transition';
  const arrowStyle = { top: '50%', transform: 'translateY(-50%)' };

  return (
    <div className="relative">
      <div
        ref={track}
        onScroll={update}
        className="flex gap-4 sm:gap-5 overflow-x-auto hide-scrollbar snap-x snap-mandatory scroll-smooth py-2"
      >
        {CATEGORIES.map((cat, i) => (
          <CategoryCard key={cat.name} cat={cat} index={i} count={countFor(cat, vendors, masters)} />
        ))}
      </div>

      <button type="button" onClick={() => scrollBy(-1)} disabled={edges.start} aria-label="Previous categories" style={arrowStyle} className={`${arrow} hidden md:flex absolute -left-5 z-10 ${edges.start ? 'opacity-0 pointer-events-none' : ''}`}>
        <ArrowLeft className="w-5 h-5" />
      </button>
      <button type="button" onClick={() => scrollBy(1)} disabled={edges.end} aria-label="More categories" style={arrowStyle} className={`${arrow} hidden md:flex absolute -right-5 z-10 ${edges.end ? 'opacity-0 pointer-events-none' : ''}`}>
        <ArrowRight className="w-5 h-5" />
      </button>
    </div>
  );
}
