// Home-page service tiles, salon & beauty first. `to` is where each tile leads:
// salon-type services list businesses, trades list independent masters.
export const CATEGORIES = [
  { name: 'Hair Styling', icon: 'Scissors', to: '/salons?q=Hair%20Styling', bgGradient: 'bg-gradient-to-br from-rose-500 via-pink-600 to-red-600', glowColor: 'shadow-rose-500/50', borderColor: 'border-rose-300/60' },
  { name: 'Nails & Beauty', icon: 'Sparkles', to: '/salons?q=Nails%20%26%20Beauty', bgGradient: 'bg-gradient-to-br from-purple-500 via-fuchsia-600 to-pink-600', glowColor: 'shadow-purple-500/50', borderColor: 'border-purple-300/60' },
  { name: 'Spa & Massage', icon: 'Flower2', to: '/salons?q=Spa%20%26%20Massage', bgGradient: 'bg-gradient-to-br from-emerald-400 via-teal-500 to-cyan-600', glowColor: 'shadow-emerald-500/50', borderColor: 'border-emerald-300/60' },
  { name: 'Car Care & Repair', icon: 'Car', to: '/salons?q=Car%20Care', bgGradient: 'bg-gradient-to-br from-amber-400 via-orange-500 to-rose-600', glowColor: 'shadow-amber-500/50', borderColor: 'border-amber-300/60' },
  { name: 'Home Services', icon: 'Wrench', to: '/masters?category=Home%20Services', bgGradient: 'bg-gradient-to-br from-blue-500 via-indigo-600 to-violet-600', glowColor: 'shadow-blue-500/50', borderColor: 'border-blue-300/60' },
  { name: 'Pet Grooming', icon: 'PawPrint', to: '/salons?q=Pet%20Grooming', bgGradient: 'bg-gradient-to-br from-pink-400 via-rose-500 to-amber-500', glowColor: 'shadow-pink-500/50', borderColor: 'border-pink-300/60' },
];

// Trades a master (independent freelancer) can belong to.
export const MASTER_CATEGORIES = [
  { value: '', label: 'All masters' },
  { value: 'Hair Styling', label: 'Hair & Beauty' },
  { value: 'Home Services', label: 'Home Services' },
  { value: 'Auto Repair', label: 'Auto Repair' },
];

// Hero spotlights: the rotating headline word, the provider card shown beside it
// and the quick-service chips all come from this one list, in priority order
// (salon & beauty first). `match` picks real providers from the API data.
export const HERO_SPOTLIGHTS = [
  { word: 'Hair Stylists', kind: 'vendor', category: 'Hair Styling', chip: 'Salons & Hair', to: '/salons?q=Hair%20Styling', primary: true },
  { word: 'Makeup Artists', kind: 'vendor', category: 'Hair Styling', name: /makeup|bridal/i, service: /makeup|bridal/i },
  { word: 'Spa Therapists', kind: 'vendor', category: 'Spa & Massage', chip: 'Spa', to: '/salons?q=Spa%20%26%20Massage' },
  { word: 'Nail Artists', kind: 'vendor', category: 'Nails & Beauty', name: /nail/i, chip: 'Nails', to: '/salons?q=Nails%20%26%20Beauty' },
  { word: 'Barbers', kind: 'master', role: /barber/i },
  { word: 'Car Detailers', kind: 'vendor', category: 'Car Care', chip: 'Car Care', to: '/salons?q=Car%20Care' },
  { word: 'Mechanics', kind: 'master', role: /mechanic/i, category: 'Auto Repair' },
  { word: 'Plumbers', kind: 'master', role: /plumb/i, category: 'Home Services', chip: 'Home Pros', to: '/masters?category=Home%20Services' },
  { word: 'Electricians', kind: 'master', role: /electric/i, category: 'Home Services' },
  { word: 'Home Cleaners', kind: 'master', role: /clean|housekeep/i, category: 'Home Services' },
  { word: 'Pet Groomers', kind: 'vendor', category: 'Pet Grooming', chip: 'Pets', to: '/salons?q=Pet%20Grooming' },
];

export const PRODUCT_CATEGORIES = ['all', 'Hair Care', 'Skincare', 'Styling Tools', 'Nails'];

// Categories a business can file its services under (partner dashboard).
export const SERVICE_CATEGORIES = ['Hair Styling', 'Nails & Beauty', 'Skincare', 'Spa & Massage', 'Car Care', 'Home Services', 'Pet Grooming', 'Wellness', 'General'];

/** YYYY-MM-DD in the visitor's own timezone (toISOString would give UTC). */
export function todayISO() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

export const aed = (n) => `AED ${Number(n || 0).toFixed(2)}`;

/** Same rule the backend uses: staff tagged with any requested category, else the whole team. */
export function eligibleStaff(team, services) {
  const wanted = new Set(services.map((s) => s.category));
  const matches = team.filter((m) => (m.categories || []).some((c) => wanted.has(c)));
  return matches.length ? matches : team;
}

/** Shrink an uploaded photo so it is cheap to store and send. */
export function fileToDataUrl(file, maxSize = 512) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const image = new Image();
      image.onerror = reject;
      image.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Opens the browser print dialog with a clean receipt, so it can be saved as PDF. */
export function printReceipt(rec) {
  const rows = [
    ['Booking / Order ID', rec.id],
    ['Provider', rec.vendor_name],
    ['Service', rec.service_name],
    ['Date & Time', `${rec.date}${rec.time ? ` at ${rec.time}` : ''}`],
    ['Payment Method', rec.payment_method],
    ['Payment Status', rec.payment_status || 'Paid'],
    ['Total', aed(rec.price)],
  ];
  const html = `<!doctype html><html><head><title>${escapeHtml(rec.id)} Receipt</title>
    <style>body{font-family:system-ui,sans-serif;padding:40px;color:#111}h1{color:#e11d48;margin:0}
    table{width:100%;border-collapse:collapse;margin-top:24px}td{padding:10px;border-bottom:1px solid #eee}
    td:first-child{color:#666}td:last-child{text-align:right;font-weight:700}</style></head>
    <body><h1>Salon Assist</h1><p>Booking receipt</p><table>
    ${rows.map(([k, v]) => `<tr><td>${escapeHtml(k)}</td><td>${escapeHtml(v)}</td></tr>`).join('')}
    </table><p style="margin-top:32px;color:#666">Thank you for booking with Salon Assist!</p></body></html>`;
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(frame);
  frame.contentDocument.open();
  frame.contentDocument.write(html);
  frame.contentDocument.close();
  setTimeout(() => {
    frame.contentWindow.focus();
    frame.contentWindow.print();
    setTimeout(() => frame.remove(), 1000);
  }, 250);
}
