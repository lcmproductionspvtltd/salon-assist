import { Heart } from '../../icons';
import { useEffect, useState } from 'react';
import { useNavigate } from '../../router';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import Modal from './Modal';

function Row({ image, title, subtitle, onView }) {
  return (
    <div className="flex items-center justify-between p-3 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-700">
      <div className="flex items-center gap-3 min-w-0">
        <img src={image} alt="" className="w-12 h-12 rounded-xl object-cover shrink-0" />
        <div className="min-w-0">
          <h4 className="text-sm font-extrabold text-gray-900 dark:text-white truncate">{title}</h4>
          <p className="text-xs text-gray-500 truncate">{subtitle}</p>
        </div>
      </div>
      <button onClick={onView} className="px-3 py-1.5 bg-brand-600 text-white text-xs font-bold rounded-xl shrink-0">View</button>
    </div>
  );
}

export default function WishlistModal() {
  const { wishlistOpen, setWishlistOpen, user, wishKeys, openMaster } = useApp();
  const navigate = useNavigate();
  const [data, setData] = useState(null);

  useEffect(() => {
    if (!wishlistOpen || !user) return;
    api.get('/api/wishlist').then(setData).catch(() => setData({ vendors: [], products: [], freelancers: [] }));
  }, [wishlistOpen, user, wishKeys]);

  const close = () => setWishlistOpen(false);
  const go = (path) => { close(); navigate(path); };
  const empty = !data || (!data.vendors.length && !data.products.length && !data.freelancers.length);

  return (
    <Modal open={wishlistOpen} onClose={close} rounded="rounded-3xl">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-rose-50 dark:bg-rose-950 text-rose-600 flex items-center justify-center"><Heart className="w-5 h-5 fill-rose-500" /></div>
        <div>
          <h3 className="text-2xl font-extrabold text-gray-900 dark:text-white">My Favorites</h3>
          <p className="text-xs text-gray-500">Saved businesses, masters and products</p>
        </div>
      </div>

      <div className="space-y-3 max-h-96 overflow-y-auto">
        {!user ? (
          <div className="text-center py-10 space-y-3">
            <p className="text-sm font-semibold text-gray-500">Sign in to see your favorites.</p>
            <button onClick={() => go('/login')} className="px-4 py-2 bg-brand-600 text-white text-xs font-bold rounded-xl">Sign In</button>
          </div>
        ) : empty ? (
          <div className="text-center py-10 space-y-3">
            <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-gray-400"><Heart className="w-6 h-6" /></div>
            <p className="text-sm font-semibold text-gray-500">{data ? 'No favorites saved yet. Tap the heart on any business, master or product.' : 'Loading...'}</p>
          </div>
        ) : (
          <>
            {data.vendors.map((v) => (
              <Row key={`v${v.id}`} image={v.image} title={v.name} subtitle={`${v.address} • ★ ${v.rating}`} onView={() => go(`/salons/${v.id}`)} />
            ))}
            {data.freelancers.map((f) => (
              <Row key={`f${f.id}`} image={f.image} title={f.name} subtitle={`${f.role} • ★ ${f.rating}`} onView={() => { close(); openMaster(f.id); }} />
            ))}
            {data.products.map((p) => (
              <Row key={`p${p.id}`} image={p.images[0]} title={p.name} subtitle={`${p.category} • AED ${p.price.toFixed(2)}`} onView={() => go(`/products/${p.id}`)} />
            ))}
          </>
        )}
      </div>
    </Modal>
  );
}
