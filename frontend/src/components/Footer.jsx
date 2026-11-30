import { ChevronUp, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../context/AppContext';

const SECTIONS = [
  { id: 'info', title: 'Information', links: ['About company', 'Work for us', 'Contact us'] },
  { id: 'help', title: 'Help', links: ['Frequently asked questions', 'Terms', 'Privacy Policy'] },
  {
    id: 'social',
    title: 'Socials',
    links: [
      { label: 'Instagram', href: 'https://instagram.com' },
      { label: 'Facebook', href: 'https://facebook.com' },
      { label: 'Twitter', href: 'https://twitter.com' },
    ],
  },
];

export default function Footer() {
  const { showToast } = useApp();
  const [closed, setClosed] = useState({});

  return (
    <footer className="bg-[#0b0714] text-white py-16 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="flex items-center gap-2 pb-6 border-b border-white/15">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-600 via-rose-500 to-accent-600 flex items-center justify-center text-white shadow-md shadow-brand-500/40">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <span className="text-lg font-extrabold bg-gradient-to-r from-white via-brand-400 to-accent-400 bg-clip-text text-transparent block">Salon Assist</span>
            <p className="text-[9px] font-extrabold text-gray-400 tracking-wider uppercase">Salons &amp; Services</p>
          </div>
        </div>

        <div className="space-y-6">
          {SECTIONS.map((section) => (
            <div key={section.id} className="border-b border-white/10 pb-4">
              <button onClick={() => setClosed((c) => ({ ...c, [section.id]: !c[section.id] }))} className="w-full flex items-center justify-between text-left py-2 group">
                <span className="text-xl sm:text-2xl font-bold tracking-tight text-white group-hover:text-brand-400 transition">{section.title}</span>
                <ChevronUp className="w-5 h-5 text-white/70 transition-transform duration-300" style={{ transform: closed[section.id] ? 'rotate(180deg)' : 'rotate(0deg)' }} />
              </button>
              {!closed[section.id] && (
                <div className="space-y-3 pt-3 pl-1 text-sm font-medium text-white/70">
                  {section.links.map((link) =>
                    typeof link === 'string' ? (
                      <a key={link} href="#" onClick={(e) => { e.preventDefault(); showToast(link); }} className="block hover:text-white transition">{link}</a>
                    ) : (
                      <a key={link.label} href={link.href} target="_blank" rel="noreferrer" className="block hover:text-white transition">{link.label}</a>
                    ),
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <a href="#" onClick={(e) => { e.preventDefault(); showToast('Redirecting to App Store...'); }} className="block transition hover:scale-105">
            <img src="https://developer.apple.com/assets/elements/badges/download-on-the-app-store.svg" alt="App Store" className="h-12 w-auto" />
          </a>
          <a href="#" onClick={(e) => { e.preventDefault(); showToast('Redirecting to Google Play...'); }} className="block transition hover:scale-105">
            <img src="https://upload.wikimedia.org/wikipedia/commons/7/78/Google_Play_Store_badge_EN.svg" alt="Google Play" className="h-12 w-auto" />
          </a>
        </div>

        <div className="pt-6 border-t border-white/10 text-xs font-semibold text-white/50">Salon Assist © {new Date().getFullYear()}</div>
      </div>
    </footer>
  );
}
