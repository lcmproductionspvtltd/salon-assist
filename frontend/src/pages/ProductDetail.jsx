import { ArrowLeft, CheckCircle2, Heart, ShoppingBag, Star, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isWished, toggleWish, addToCart, showToast } = useApp();
  const [data, setData] = useState(null);
  const [mainImage, setMainImage] = useState(0);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    setData(null);
    setMainImage(0);
    setQty(1);
    api.get(`/api/products/${id}`).then(setData).catch((e) => { showToast(e.message); navigate('/products'); });
  }, [id, navigate, showToast]);

  if (!data) {
    return <div className="max-w-7xl mx-auto px-4 py-28"><div className="h-[500px] rounded-[2.5rem] bg-white dark:bg-slate-900 animate-pulse" /></div>;
  }
  const { product: p, similar } = data;
  const fav = isWished('product', p.id);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-28 space-y-8">
      <Link to="/products" className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 dark:text-gray-400 hover:text-brand-600 transition">
        <ArrowLeft className="w-4 h-4" /> Back to Products
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 bg-white dark:bg-slate-900 p-8 sm:p-12 rounded-[2.5rem] border border-gray-100 dark:border-slate-800 shadow-xl">
        <div className="space-y-4">
          <div className="relative h-96 sm:h-[400px] rounded-3xl overflow-hidden bg-gray-100 dark:bg-slate-800 shadow-inner">
            <img src={p.images[mainImage]} alt={p.name} className="w-full h-full object-cover transition-all duration-300" />
            <span className="absolute top-4 left-4 px-3.5 py-1.5 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md rounded-full text-xs font-extrabold text-brand-600 dark:text-brand-400 shadow">{p.category}</span>
            <span className={`absolute top-4 right-4 px-3.5 py-1.5 ${p.in_stock ? 'bg-emerald-500/90' : 'bg-rose-500/90'} text-white backdrop-blur-md rounded-full text-xs font-extrabold shadow`}>
              {p.in_stock ? `In Stock (${p.stock})` : 'Out of Stock'}
            </span>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {p.images.map((img, i) => (
              <button key={img} onClick={() => setMainImage(i)} className={`w-20 h-20 rounded-2xl overflow-hidden border-2 ${i === mainImage ? 'border-brand-500' : 'border-gray-200 dark:border-slate-700'} hover:border-brand-500 shrink-0 transition shadow`}>
                <img src={img} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-6 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 text-amber-500 font-extrabold text-sm"><Star className="w-4 h-4 fill-amber-400" /> {p.rating}</div>
                <span className="text-gray-400 text-sm">({p.reviews_count} customer reviews)</span>
              </div>
              <button onClick={() => toggleWish('product', p.id)} className="p-2.5 rounded-2xl bg-gray-100 dark:bg-slate-800 hover:scale-110 transition text-rose-500">
                <Heart className={`w-5 h-5 ${fav ? 'fill-rose-500' : ''}`} />
              </button>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-gray-900 dark:text-white">{p.name}</h1>
            <div className="text-3xl font-black bg-gradient-to-r from-brand-600 to-accent-600 bg-clip-text text-transparent">AED {p.price.toFixed(2)}</div>
            <p className="text-gray-600 dark:text-gray-300 font-medium leading-relaxed">{p.description}</p>
            <div className="space-y-2 pt-2">
              <h4 className="text-xs font-extrabold text-gray-900 dark:text-white uppercase tracking-wider">Key Benefits</h4>
              <ul className="space-y-2">
                {p.benefits.map((b) => (
                  <li key={b} className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300"><CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" /> {b}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="pt-6 border-t border-gray-100 dark:border-slate-800 flex flex-wrap items-center gap-4">
            {p.in_stock && (
              <div className="flex items-center rounded-2xl border border-gray-200 dark:border-slate-700 overflow-hidden">
                <button onClick={() => setQty((n) => Math.max(1, n - 1))} className="px-4 py-3 font-black text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-800">−</button>
                <span className="px-3 font-extrabold text-gray-900 dark:text-white">{qty}</span>
                <button onClick={() => setQty((n) => Math.min(p.stock, n + 1))} className="px-4 py-3 font-black text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-800">+</button>
              </div>
            )}
            <button disabled={!p.in_stock} onClick={() => addToCart({ product_id: p.id, quantity: qty }, p.name)} className="flex-1 py-4 bg-gradient-to-r from-brand-600 to-accent-600 hover:opacity-95 disabled:opacity-40 text-white font-extrabold rounded-2xl shadow-lg transition flex items-center justify-center gap-2">
              <ShoppingBag className="w-5 h-5" /> Add to Cart
            </button>
            <button disabled={!p.in_stock} onClick={async () => (await addToCart({ product_id: p.id, quantity: qty }, p.name)) && navigate('/bookings')} className="flex-1 py-4 bg-gray-900 dark:bg-slate-800 hover:bg-black disabled:opacity-40 text-white font-extrabold rounded-2xl shadow-lg transition flex items-center justify-center gap-2">
              <Zap className="w-5 h-5" /> Buy Now
            </button>
          </div>

          {similar.length > 0 && (
            <div className="pt-8 border-t border-gray-100 dark:border-slate-800 space-y-4">
              <h3 className="text-lg font-extrabold text-gray-900 dark:text-white">Similar Category Products</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {similar.map((s) => (
                  <div key={s.id} onClick={() => navigate(`/products/${s.id}`)} className="bg-gray-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-gray-100 dark:border-slate-700 cursor-pointer hover:border-brand-500 transition flex items-center gap-3">
                    <img src={s.images[0]} alt="" className="w-16 h-16 rounded-xl object-cover shrink-0" />
                    <div className="min-w-0 flex-1">
                      <h4 className="text-xs font-bold text-gray-900 dark:text-white truncate">{s.name}</h4>
                      <div className="text-xs font-black text-brand-600 dark:text-brand-400 mt-1">AED {s.price.toFixed(2)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
