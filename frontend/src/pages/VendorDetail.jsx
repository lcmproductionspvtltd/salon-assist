import { ArrowLeft, Clock, Facebook, Instagram, MapPin, Share2, Sparkles, Star, Twitter } from '../icons';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from '../router';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';

// AI style try-on only makes sense for hair / nail / beauty businesses.
const TRY_ON_CATEGORIES = ['Hair Styling', 'Nails & Beauty', 'Skincare'];
const ACTIVE = 'bg-brand-600 text-white shadow font-bold';
const IDLE = 'bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 font-semibold';

function timeAgo(iso) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} week${days < 14 ? '' : 's'} ago`;
  return new Date(iso).toLocaleDateString();
}

function ReviewForm({ vendorId, onSaved }) {
  const { user, showToast } = useApp();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  if (!user) return null;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      onSaved(await api.post(`/api/vendors/${vendorId}/reviews`, { rating, comment }));
      setComment('');
      showToast('Thanks! Your review is live.');
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-bold text-gray-900 dark:text-white">Write a review</span>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button type="button" key={n} onClick={() => setRating(n)} aria-label={`${n} stars`}>
              <Star className={`w-4 h-4 ${n <= rating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`} />
            </button>
          ))}
        </div>
      </div>
      <textarea value={comment} onChange={(e) => setComment(e.target.value)} required minLength={3} rows={2} placeholder="How was your visit?" className="w-full px-4 py-3 rounded-2xl border border-gray-200 dark:border-slate-700 text-sm font-semibold focus:outline-none focus:border-brand-500 bg-transparent text-gray-900 dark:text-white" />
      <button disabled={busy} className="px-5 py-2.5 bg-gradient-to-r from-brand-600 to-accent-600 text-white text-xs font-bold rounded-xl shadow disabled:opacity-50">
        {busy ? 'Posting...' : 'Post Review'}
      </button>
    </form>
  );
}

export default function VendorDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { openBooking, openAi, showToast } = useApp();
  const [v, setV] = useState(null);
  const [mainImage, setMainImage] = useState(0);
  const [category, setCategory] = useState('all');

  useEffect(() => {
    setV(null);
    setMainImage(0);
    setCategory('all');
    api.get(`/api/vendors/${id}`).then(setV).catch((e) => { showToast(e.message); navigate('/salons'); });
  }, [id, navigate, showToast]);

  const onReviewSaved = useCallback((fresh) => setV(fresh), []);

  if (!v) {
    return <div className="max-w-[1600px] mx-auto px-4 py-28"><div className="h-96 rounded-[2.5rem] bg-white dark:bg-slate-900 animate-pulse" /></div>;
  }

  const services = category === 'all' ? v.services : v.services.filter((s) => s.category === category);
  // Filter tabs come from this business's own services (a garage gets "Car Care", a groomer "Pet Grooming").
  const filters = ['all', ...new Set(v.services.map((s) => s.category))];
  const offersTryOn = v.services.some((s) => TRY_ON_CATEGORIES.includes(s.category));
  const card = 'bg-white dark:bg-slate-900 p-6 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xl space-y-4';

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-28 space-y-8">
      <Link to="/salons" className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 dark:text-gray-400 hover:text-brand-600 transition">
        <ArrowLeft className="w-4 h-4" /> Back to Directory
      </Link>

      <div className="space-y-8">
        <div className="space-y-4">
          <div className="relative h-72 sm:h-96 rounded-[2.5rem] overflow-hidden bg-gray-100 dark:bg-slate-800 shadow-2xl">
            <img src={v.images[mainImage]} alt={v.name} className="w-full h-full object-cover transition duration-500" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex items-end p-6 sm:p-8">
              <div className="text-white space-y-2">
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-brand-500 text-white text-xs font-bold uppercase tracking-wider shadow">{v.badge}</span>
                  <span className={`px-3 py-1 rounded-full ${v.is_open ? 'bg-emerald-500' : 'bg-rose-500'} text-white text-xs font-bold uppercase tracking-wider shadow`}>{v.is_open ? 'Open Now' : 'Closed'}</span>
                </div>
                <h1 className="text-3xl sm:text-5xl font-black">{v.name}</h1>
                <p className="text-sm text-gray-200 flex flex-wrap items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-brand-400 shrink-0" /> {v.address} •
                  <span className="text-amber-400 font-bold flex items-center gap-1"><Star className="w-4 h-4 fill-amber-400" /> {v.rating} ({v.reviews_count} reviews)</span>
                </p>
              </div>
            </div>
          </div>
          {v.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {v.images.map((img, i) => (
                <button key={img} onClick={() => setMainImage(i)} className={`w-20 h-20 rounded-2xl overflow-hidden border-2 ${i === mainImage ? 'border-brand-500' : 'border-gray-200 dark:border-slate-700'} hover:border-brand-500 shrink-0 transition shadow`}>
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {offersTryOn && (
        <div className="bg-gradient-to-r from-rose-500 via-pink-600 to-accent-600 p-4 sm:p-5 rounded-3xl text-white shadow-lg flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shrink-0"><Sparkles className="w-5 h-5 text-white" /></div>
            <div>
              <span className="text-[9px] font-extrabold uppercase tracking-widest bg-white/20 px-2 py-0.5 rounded-full">Gemini AI</span>
              <h4 className="text-base font-black">Try On Hairstyles &amp; Beards with AI (3 Variations)</h4>
            </div>
          </div>
          <button onClick={() => openAi(v)} className="px-5 py-2.5 bg-white text-gray-900 font-extrabold text-xs rounded-xl shadow hover:bg-gray-100 transition shrink-0">Open Try-On</button>
        </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border border-gray-100 dark:border-slate-800 shadow-xl space-y-4">
              <h3 className="text-xl font-extrabold text-gray-900 dark:text-white flex items-center gap-2"><MapPin className="w-5 h-5 text-brand-500" /> Location</h3>
              <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${v.address}, ${v.city}`)}`} target="_blank" rel="noreferrer" className="h-48 rounded-2xl overflow-hidden bg-gray-200 dark:bg-slate-800 relative border border-gray-200 dark:border-slate-700 flex items-center justify-center">
                <div className="absolute inset-0 opacity-40 bg-[radial-gradient(#f43f5e_1px,transparent_1px)] [background-size:16px_16px]" />
                <div className="relative z-10 flex flex-col items-center gap-2 text-center p-4">
                  <div className="w-12 h-12 rounded-full bg-brand-600 text-white flex items-center justify-center shadow-lg animate-bounce"><MapPin className="w-6 h-6" /></div>
                  <span className="text-xs font-bold text-gray-800 dark:text-gray-200">{v.address}</span>
                  <span className="text-[10px] font-bold text-brand-600">Open in Google Maps →</span>
                </div>
              </a>
            </div>

            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <h2 className="text-2xl font-extrabold text-gray-900 dark:text-white">Available Services</h2>
                <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar pb-1">
                  {filters.length > 2 && filters.map((f) => (
                    <button key={f} onClick={() => setCategory(f)} className={`px-4 py-2 rounded-xl text-xs shrink-0 ${category === f ? ACTIVE : IDLE}`}>{f === 'all' ? 'All Services' : f}</button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4">
                {services.length === 0 && <p className="text-sm text-gray-500 italic">No services in this category.</p>}
                {services.map((s) => (
                  <div key={s.id} className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm flex items-center justify-between gap-4">
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-brand-600 dark:text-brand-400 uppercase tracking-wider">{s.category}</span>
                      <h4 className="text-base font-extrabold text-gray-900 dark:text-white">{s.name}</h4>
                      <p className="text-xs text-gray-500 flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {s.duration}</p>
                    </div>
                    <div className="text-right space-y-2">
                      <span className="text-lg font-extrabold text-gray-900 dark:text-white block">AED {s.price}</span>
                      <button onClick={() => openBooking(v, s.id)} className="px-5 py-2.5 bg-gradient-to-r from-brand-600 to-accent-600 hover:opacity-95 text-white text-xs font-bold rounded-xl shadow transition">Book Now</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="text-2xl font-extrabold text-gray-900 dark:text-white">Our Expert Team</h2>
              <div className="flex gap-4 overflow-x-auto hide-scrollbar pb-2">
                {v.team.map((m) => (
                  <div key={m.id} className="shrink-0 w-48 bg-white dark:bg-slate-900 p-4 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm text-center space-y-3">
                    <img src={m.image} alt={m.name} className="w-20 h-20 rounded-2xl object-cover mx-auto shadow-md" />
                    <div>
                      <h4 className="text-sm font-extrabold text-gray-900 dark:text-white">{m.name}</h4>
                      <p className="text-xs text-gray-500 mt-0.5">{m.role}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="text-2xl font-extrabold text-gray-900 dark:text-white">Customer Reviews</h2>
              <ReviewForm vendorId={v.id} onSaved={onReviewSaved} />
              <div className="space-y-3">
                {v.reviews.map((r) => (
                  <div key={r.id} className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-gray-900 dark:text-white">{r.author}</span>
                      <span className="text-xs text-gray-400">{timeAgo(r.created_at)}</span>
                    </div>
                    <div className="flex items-center gap-1 text-amber-500">
                      {Array.from({ length: r.rating }).map((_, i) => <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />)}
                    </div>
                    <p className="text-xs text-gray-600 dark:text-gray-300">{r.comment}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className={card}>
              <h3 className="text-lg font-extrabold text-gray-900 dark:text-white flex items-center gap-2"><Clock className="w-5 h-5 text-brand-500" /> Working Hours</h3>
              <div className="space-y-2.5 text-xs font-semibold">
                {Object.entries(v.working_hours).map(([day, hours]) => {
                  const today = new Date().toLocaleDateString('en-US', { weekday: 'long' }) === day;
                  return (
                    <div key={day} className="flex items-center justify-between pb-2 border-b border-gray-50 dark:border-slate-800">
                      <span className={today ? 'text-brand-600 font-black' : 'text-gray-500'}>{day}</span>
                      <span className="text-gray-900 dark:text-white font-bold">{hours}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className={card}>
              <h3 className="text-lg font-extrabold text-gray-900 dark:text-white flex items-center gap-2"><Share2 className="w-5 h-5 text-brand-500" /> Social Media</h3>
              <div className="flex items-center gap-3">
                {[[Instagram, v.socials.instagram], [Facebook, v.socials.facebook], [Twitter, v.socials.twitter]].map(([Icon, href], i) => (
                  <a key={i} href={href} target="_blank" rel="noreferrer" className="p-3 rounded-2xl bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:text-brand-600 transition"><Icon className="w-5 h-5" /></a>
                ))}
              </div>
            </div>

            <button onClick={() => openBooking(v)} className="w-full py-4 bg-gradient-to-r from-brand-600 to-accent-600 hover:opacity-95 text-white font-black rounded-2xl shadow-lg transition text-base">
              Book Appointment Now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
