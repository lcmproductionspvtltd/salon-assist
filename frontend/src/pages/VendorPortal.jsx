import { Calendar, DollarSign, Plus, Scissors, Star, Trash2, TrendingDown, TrendingUp } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import AddServiceModal from '../components/modals/AddServiceModal';
import { useApp } from '../context/AppContext';

function Trend({ pct, suffix }) {
  if (pct === null || pct === undefined) return <span className="text-xs font-semibold text-gray-500">No data for previous period</span>;
  const up = pct >= 0;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <span className={`text-xs font-semibold ${up ? 'text-emerald-600' : 'text-rose-600'} flex items-center gap-1`}>
      <Icon className="w-3.5 h-3.5" /> {up ? '+' : ''}{pct}% {suffix}
    </span>
  );
}

function StatCard({ label, Icon, iconClass, value, children }) {
  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm space-y-2">
      <div className="flex items-center justify-between text-gray-400">
        <span className="text-sm font-semibold">{label}</span>
        <Icon className={`w-5 h-5 ${iconClass}`} />
      </div>
      <div className="text-3xl font-extrabold text-gray-900 dark:text-white">{value}</div>
      {children}
    </div>
  );
}

export default function VendorPortal() {
  const { user, authReady, showToast } = useApp();
  const [data, setData] = useState(null);
  const [adding, setAdding] = useState(false);
  const isPartner = user?.role === 'business';

  const load = useCallback(() => api.get('/api/partner/dashboard').then(setData).catch((e) => showToast(e.message)), [showToast]);

  useEffect(() => {
    if (isPartner) load();
  }, [isPartner, load]);

  if (authReady && !isPartner) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-28">
        <div className="bg-gradient-to-r from-gray-900 to-gray-800 text-white p-10 rounded-3xl shadow-xl space-y-4 text-center">
          <span className="px-3 py-1 rounded-full bg-brand-500/30 text-brand-300 text-xs font-bold uppercase tracking-wider">Vendor Control Center</span>
          <h1 className="text-3xl font-extrabold">Grow your salon with Salon Assist</h1>
          <p className="text-gray-400 text-sm">Sign in with a partner account to manage services, bookings and revenue. Demo: partner@luxeglow.com / partner123</p>
          <Link to="/login?role=business" className="inline-block px-6 py-3 bg-brand-500 hover:bg-brand-600 font-bold text-sm rounded-xl shadow-lg transition">Partner Sign In / Register</Link>
        </div>
      </div>
    );
  }

  const addService = async (body) => {
    try {
      await api.post('/api/partner/services', body);
      await load();
      showToast('New service published successfully!');
      return true;
    } catch (e) {
      showToast(e.message);
      return false;
    }
  };

  const toggle = async (id) => {
    try {
      await api.patch(`/api/partner/services/${id}/toggle`);
      load();
    } catch (e) {
      showToast(e.message);
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this service permanently?')) return;
    try {
      await api.del(`/api/partner/services/${id}`);
      load();
      showToast('Service removed.');
    } catch (e) {
      showToast(e.message);
    }
  };

  const s = data?.stats;
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-28 space-y-8">
      <div className="bg-gradient-to-r from-gray-900 to-gray-800 text-white p-8 rounded-3xl shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <span className="px-3 py-1 rounded-full bg-brand-500/30 text-brand-300 text-xs font-bold uppercase tracking-wider">Vendor Control Center</span>
          <h1 className="text-3xl font-extrabold mt-2">{data ? data.vendor.name : '...'} Partner Dashboard</h1>
          <p className="text-gray-400 text-sm mt-1">Manage your active service catalog, bookings, and business revenue.</p>
        </div>
        <button onClick={() => setAdding(true)} className="px-5 py-3 bg-brand-500 hover:bg-brand-600 font-bold text-sm rounded-xl shadow-lg transition flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add New Service
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard label="Total Bookings" Icon={Calendar} iconClass="text-brand-500" value={s ? s.total_bookings : '—'}>
          {s && <Trend pct={s.bookings_change_pct} suffix="this week" />}
        </StatCard>
        <StatCard label="Monthly Revenue" Icon={DollarSign} iconClass="text-emerald-500" value={s ? `AED ${Math.round(s.monthly_revenue).toLocaleString()}` : '—'}>
          {s && <Trend pct={s.revenue_change_pct} suffix="vs last month" />}
        </StatCard>
        <StatCard label="Average Rating" Icon={Star} iconClass="text-amber-500" value={s ? `${s.average_rating} / 5.0` : '—'}>
          {s && <span className="text-xs font-semibold text-gray-500">Based on {s.reviews_count} reviews</span>}
        </StatCard>
        <StatCard label="Active Services" Icon={Scissors} iconClass="text-accent-500" value={s ? s.active_services : '—'}>
          <span className="text-xs font-semibold text-brand-600">Live slots open for booking</span>
        </StatCard>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">Your Offered Services</h3>
          <span className="text-xs font-semibold text-gray-400">Manage pricing &amp; duration</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 dark:border-slate-800 text-xs font-bold text-gray-400 uppercase">
                <th className="pb-3">Service Name</th><th className="pb-3">Category</th><th className="pb-3">Duration</th><th className="pb-3">Price</th><th className="pb-3">Status</th><th className="pb-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-slate-800 text-sm font-medium">
              {data?.services.map((svc) => (
                <tr key={svc.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/50 transition">
                  <td className="py-4 font-bold text-gray-900 dark:text-white">{svc.name}</td>
                  <td className="py-4 text-gray-500 dark:text-gray-400">{svc.category}</td>
                  <td className="py-4 text-gray-500 dark:text-gray-400">{svc.duration}</td>
                  <td className="py-4 font-extrabold text-gray-900 dark:text-white">AED {svc.price}</td>
                  <td className="py-4">
                    <button onClick={() => toggle(svc.id)} title="Click to toggle" className={`px-2.5 py-1 text-[10px] font-bold rounded-full ${svc.is_active ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400' : 'bg-gray-100 dark:bg-slate-800 text-gray-500'}`}>
                      {svc.is_active ? 'Active' : 'Paused'}
                    </button>
                  </td>
                  <td className="py-4 text-right">
                    <button onClick={() => remove(svc.id)} className="p-2 text-gray-400 hover:text-rose-600 transition" aria-label="Delete"><Trash2 className="w-4 h-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm p-6 space-y-6">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white">Upcoming Appointments</h3>
        {data && data.upcoming.length === 0 && <p className="text-sm text-gray-500 italic">No upcoming appointments yet.</p>}
        <div className="divide-y divide-gray-50 dark:divide-slate-800">
          {data?.upcoming.map((b) => (
            <div key={b.id} className="py-3 flex items-center justify-between gap-4 text-sm">
              <div className="min-w-0">
                <p className="font-bold text-gray-900 dark:text-white truncate">{b.service_name}</p>
                <p className="text-xs text-gray-500">{b.date} · {b.time} – {b.end_time} · {b.id}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-extrabold text-gray-900 dark:text-white">AED {b.price}</p>
                <p className="text-[10px] font-bold text-emerald-600 uppercase">{b.payment_status}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <AddServiceModal open={adding} onClose={() => setAdding(false)} onSubmit={addService} />
    </div>
  );
}
