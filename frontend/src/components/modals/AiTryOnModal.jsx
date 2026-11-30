import { Download, Loader2, Send, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { fileToDataUrl } from '../../lib/utils';
import Modal from './Modal';

const CATEGORIES = [['Hair Style', 'Hair Style'], ['Beard Style', 'Beard Style'], ['Nail Color', 'Nail Color'], ['Hair & Beard', 'Both Combo']];
const DEFAULT_PHOTO = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400';

async function download(url, name) {
  try {
    const blob = await (await fetch(url)).blob();
    const href = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href, download: name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  } catch {
    window.open(url, '_blank');
  }
}

export default function AiTryOnModal() {
  const { aiVendor, closeAi, openBooking, showToast } = useApp();
  const open = aiVendor !== undefined;
  const [category, setCategory] = useState('Hair Style');
  const [photo, setPhoto] = useState(null);
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) setImages([]);
  }, [open]);

  const onUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setPhoto(await fileToDataUrl(file, 768));
    } catch {
      showToast('Could not read that image.');
    }
  };

  const generate = async () => {
    setLoading(true);
    try {
      const res = await api.post('/api/ai/tryon', { category, image_base64: photo });
      setImages(res.images);
      showToast(res.source === 'gemini' ? 'Generated 3 AI Style variations successfully!' : 'Showing sample styles (AI key not configured on server).');
    } catch (e) {
      showToast(e.message);
    } finally {
      setLoading(false);
    }
  };

  const downloadAll = () => {
    images.forEach((url, i) => download(url, `AI-${category.replace(/\s+/g, '-')}-Var${i + 1}.png`));
    showToast('Downloaded all 3 AI Style images!');
  };

  const sendToStaff = () => {
    closeAi();
    showToast('AI Styles sent to salon staff! Opening booking wizard...');
    if (aiVendor) openBooking(aiVendor);
  };

  return (
    <Modal open={open} onClose={closeAi} maxWidth="max-w-2xl" scroll>
      <div className="space-y-1">
        <span className="text-xs font-black text-brand-600 uppercase tracking-wider">Gemini Flash AI</span>
        <h3 className="text-2xl font-black text-gray-900 dark:text-white">AI Style Try-On (3 Variations)</h3>
        <p className="text-xs text-gray-500">Upload your photo and generate 3 custom AI style variations simultaneously.</p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-2">Select Category</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {CATEGORIES.map(([key, label]) => (
              <button key={key} onClick={() => setCategory(key)} className={`py-2.5 px-3 rounded-2xl border-2 text-xs transition ${category === key ? 'border-brand-500 bg-brand-50 dark:bg-brand-950 font-extrabold text-brand-700 dark:text-brand-300' : 'border-gray-200 dark:border-slate-700 font-bold text-gray-700 dark:text-gray-300'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider">Your Photo</label>
            <div className="h-48 rounded-2xl bg-gray-100 dark:bg-slate-800 border-2 border-dashed border-gray-300 dark:border-slate-700 flex items-center justify-center relative overflow-hidden group">
              <img src={photo || DEFAULT_PHOTO} alt="You" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                <label className="px-4 py-2 bg-white text-gray-900 rounded-xl text-xs font-extrabold cursor-pointer shadow">
                  Upload Photo <input type="file" accept="image/*" onChange={onUpload} className="hidden" />
                </label>
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider">AI Generated Trio</label>
            {images.length ? (
              <div className="h-48 rounded-2xl bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 grid grid-cols-3 gap-2 p-2">
                {images.map((src, i) => <img key={i} src={src} alt={`Variation ${i + 1}`} className="w-full h-full object-cover rounded-xl border border-white" />)}
              </div>
            ) : (
              <div className="h-48 rounded-2xl bg-brand-50 dark:bg-slate-800 border-2 border-brand-200 dark:border-slate-700 flex flex-col items-center justify-center p-4 text-center">
                <Sparkles className={`w-8 h-8 text-brand-500 mb-2 ${loading ? 'animate-spin' : ''}`} />
                <span className="text-xs font-bold text-gray-600 dark:text-gray-300">{loading ? 'Generating...' : 'Tap Generate to create 3 style variations'}</span>
              </div>
            )}
          </div>
        </div>

        {loading && (
          <div className="text-center py-2"><span className="text-xs font-bold text-brand-600 animate-pulse">Generating 3 AI style variations...</span></div>
        )}

        <button onClick={generate} disabled={loading} className="w-full py-3.5 bg-gradient-to-r from-brand-600 to-accent-600 hover:opacity-95 disabled:opacity-60 text-white font-extrabold rounded-2xl shadow-lg transition text-sm flex items-center justify-center gap-2">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />} Generate AI Style Now (3 Images)
        </button>

        {images.length > 0 && (
          <div className="flex items-center gap-3 pt-2 border-t border-gray-100 dark:border-slate-800">
            <button onClick={downloadAll} className="flex-1 py-3 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 text-gray-900 dark:text-white font-bold rounded-2xl text-xs transition flex items-center justify-center gap-1.5">
              <Download className="w-4 h-4" /> Download All 3
            </button>
            <button onClick={sendToStaff} className="flex-1 py-3 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-2xl text-xs transition flex items-center justify-center gap-1.5">
              <Send className="w-4 h-4" /> Send to Salon Staff
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}
