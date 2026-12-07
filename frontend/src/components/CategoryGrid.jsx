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
      className={`group shrink-0 snap-start text-left w-[15rem] sm:w-[18rem] ${soon ? 'cursor-default' : ''}`}
    >
      <div className="relative h-[17rem] sm:h-[20rem] rounded-2xl overflow-hidden bg-gray-200 dark:bg-slate-800">
        <img
          src={cat.image}
          alt=""
          loading={index < 4 ? 'eager' : 'lazy'}
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        {cat.featured && (
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-white text-xs font-bold text-gray-900 shadow-sm">Most booked</span>
        )}
      </div>
      <div className="flex items-start gap-3 pt-3.5 px-0.5">
        <span className="w-9 h-9 shrink-0 rounded-lg bg-brand-50 dark:bg-slate-800 text-brand-600 flex items-center justify-center">
          <Icon className="w-[18px] h-[18px]" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-bold text-gray-900 dark:text-white truncate group-hover:text-brand-600 transition">{cat.name}</h3>
          <p className={`text-sm text-gray-500 dark:text-gray-400 truncate ${count.ready ? '' : 'invisible'}`}>
            {count.ready ? countLabel(count) : 'Loading'}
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

  const arrow = 'w-11 h-11 rounded-full items-center justify-center bg-white dark:bg-slate-800 text-gray-900 dark:text-white shadow-lg border border-gray-200 dark:border-slate-700 hover:bg-gray-900 hover:text-white transition';
  const arrowStyle = { top: 'calc(0.5rem + 10rem)', transform: 'translateY(-50%)' };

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
