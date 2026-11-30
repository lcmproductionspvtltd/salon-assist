import { CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function Toast() {
  const { toast } = useApp();
  return (
    <div
      role="status"
      className={`fixed bottom-6 right-6 z-[60] transform transition-all duration-300 bg-gray-900 text-white px-6 py-3.5 rounded-2xl shadow-2xl flex items-center gap-3 ${
        toast.visible ? 'translate-y-0 opacity-100' : 'translate-y-24 opacity-0 pointer-events-none'
      }`}
    >
      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
      <span className="text-sm font-semibold">{toast.msg}</span>
    </div>
  );
}
