/** App Store / Google Play badges drawn in SVG, so no badge images are fetched from Apple or Google. */

function Badge({ onClick, label, small, big, children }) {
  return (
    <a
      href="#"
      onClick={(e) => { e.preventDefault(); onClick(); }}
      aria-label={label}
      className="h-12 px-4 inline-flex items-center gap-2.5 rounded-xl bg-black border border-white/40 text-white transition hover:scale-105"
    >
      {children}
      <span className="flex flex-col leading-none text-left">
        <span className="text-[9px] font-semibold tracking-wide">{small}</span>
        <span className="text-lg font-bold -mt-0.5">{big}</span>
      </span>
    </a>
  );
}

export default function StoreBadges({ onSelect }) {
  return (
    <div className="flex flex-wrap items-center gap-4 pt-2">
      <Badge label="Download on the App Store" small="Download on the" big="App Store" onClick={() => onSelect('Redirecting to App Store...')}>
        <svg className="w-7 h-7 fill-current" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.95 5.75c.57-.69.96-1.65.86-2.61-.84.04-1.87.57-2.45 1.26-.53.62-.99 1.62-.87 2.57.94.07 1.89-.47 2.46-1.22z" />
        </svg>
      </Badge>
      <Badge label="Get it on Google Play" small="GET IT ON" big="Google Play" onClick={() => onSelect('Redirecting to Google Play...')}>
        <svg className="w-7 h-7" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3.6 2.3 13.4 12 3.6 21.7c-.4-.2-.6-.6-.6-1.1V3.4c0-.5.2-.9.6-1.1z" fill="#34A853" />
          <path d="m16.7 8.7-3.3 3.3L3.6 2.3c.2-.1.5-.1.8 0l12.3 6.4z" fill="#4285F4" />
          <path d="m16.7 15.3-12.3 6.4c-.3.1-.6.1-.8 0l9.8-9.7 3.3 3.3z" fill="#EA4335" />
          <path d="M20.3 10.6c.9.5.9 2.3 0 2.8l-3.6 1.9-3.3-3.3 3.3-3.3 3.6 1.9z" fill="#FBBC05" />
        </svg>
      </Badge>
    </div>
  );
}
