import { X } from 'lucide-react';
import { useEffect } from 'react';

/** Shared overlay + card used by every modal, matching the original look. */
export default function Modal({ open, onClose, children, maxWidth = 'max-w-lg', rounded = 'rounded-[2.5rem]', scroll = false, className = '' }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`bg-white dark:bg-slate-900 ${rounded} ${maxWidth} w-full p-6 sm:p-8 space-y-6 shadow-2xl relative modal-in ${scroll ? 'max-h-[90vh] overflow-y-auto' : ''} ${className}`}>
        <button onClick={onClose} className="absolute right-5 top-5 p-2 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-400 hover:text-gray-700 transition" aria-label="Close">
          <X className="w-5 h-5" />
        </button>
        {children}
      </div>
    </div>
  );
}
