// Screenshots the original single-file design and the React app at the same
// viewport, and prints measured sizes of key elements so they can be compared.
import { chromium, webkit } from 'playwright';
import fs from 'node:fs';

const ROOT = process.env.WORKDIR || process.cwd();
const ORIGINAL = `file://${ROOT}/design/original.html`;
const APP = 'http://localhost:5173/';
const OUT = 'visual-out';
fs.mkdirSync(OUT, { recursive: true });

const probes = {
  header: 'header > div',
  logoText: 'header span',
  navLink: 'header nav > *',
  heroSection: 'main section',
  eyebrow: 'main section h1 ~ p, main section .tracking-\\[0\\.2em\\]',
  h1: 'main h1',
  heroP: 'main section p.text-gray-600',
  searchCard: 'main section .grid.grid-cols-1',
  searchField: 'main section .grid.grid-cols-1 > div',
  searchButton: 'main section button.w-full',
  sectionH2: 'main h2',
  categoryCard: 'main .grid-cols-2 > div',
  vendorCard: 'main .lg\\:grid-cols-3 > div',
  footer: 'footer',
};

async function measure(page) {
  return page.evaluate((probes) => {
    const out = {};
    for (const [name, sel] of Object.entries(probes)) {
      const el = document.querySelector(sel);
      if (!el) { out[name] = null; continue; }
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      out[name] = {
        x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height),
        font: `${cs.fontSize}/${cs.lineHeight} ${cs.fontWeight} ${cs.fontFamily.split(',')[0]}`,
        pad: cs.padding, letter: cs.letterSpacing,
      };
    }
    out.sections = [...document.querySelectorAll('main section')].map((sec) => {
      const r = sec.getBoundingClientRect();
      const h2 = sec.querySelector('h1,h2');
      const kids = sec.querySelectorAll('.grid > *, .overflow-x-auto > *');
      const first = kids[0]?.getBoundingClientRect();
      return { title: (h2?.textContent || '').trim().slice(0, 30), y: Math.round(r.y + scrollY), h: Math.round(r.height),
        items: kids.length, itemH: first ? Math.round(first.height) : null, itemW: first ? Math.round(first.width) : null };
    });
    out.rootFontSize = getComputedStyle(document.documentElement).fontSize;
    out.docHeight = document.documentElement.scrollHeight;
    out.fontsLoaded = [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family} ${f.weight}`);
    return out;
  }, probes);
}

const report = {};
for (const [engine, launcher] of [['chrome', chromium], ['safari', webkit]]) {
const browser = await launcher.launch();
for (const [dev, width, height, scale] of [['desktop', 1288, 900, 2], ['mobile', 390, 844, 3]]) {
  if (engine === 'safari' && dev === 'mobile') continue;
  const label = `${engine}-${dev}`;
  for (const [name, url] of [['original', ORIGINAL], ['app', APP]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
    page.setDefaultTimeout(30000);
    console.error(new Date().toISOString(), 'open', label, name);
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(6000); // let API data, fonts and live slots settle
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${OUT}/${label}-${name}-top.jpg`, type: 'jpeg', quality: 70, scale: 'css', timeout: 60000 }).catch((e) => console.error('top screenshot failed', e.message));
    await page.screenshot({ path: `${OUT}/${label}-${name}-full.jpg`, fullPage: true, type: 'jpeg', quality: 60, scale: 'css', animations: 'disabled', timeout: 60000 }).catch((e) => console.error('full screenshot failed', label, name, e.message));
    report[`${label}-${name}`] = await measure(page);
    await page.close();
  }
}
await browser.close();
}
// Signed-in header states (demo customer), desktop + mobile, Chrome only.
{
  const browser = await chromium.launch();
  for (const [dev, width, height] of [['desktop', 1288, 900], ['mobile', 390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
    page.setDefaultTimeout(30000);
    await page.goto(APP, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await page.screenshot({ path: `${OUT}/header-${dev}-signed-out.jpg`, type: 'jpeg', quality: 75, scale: 'css', clip: { x: 0, y: 0, width, height: 140 } });
    const token = await page.evaluate(async () => {
      const res = await fetch('https://salon-assist-api-sj52.onrender.com/api/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'name@example.com', password: 'password123', role: 'customer' }),
      });
      const data = await res.json();
      const auth = { Authorization: `Bearer ${data.token}`, 'Content-Type': 'application/json' };
      const cart = await (await fetch('https://salon-assist-api-sj52.onrender.com/api/cart', { headers: auth })).json();
      if (!cart.count) {
        await fetch('https://salon-assist-api-sj52.onrender.com/api/cart', { method: 'POST', headers: auth, body: JSON.stringify({ product_id: 1, quantity: 1 }) });
      }
      return data.token;
    }).catch(() => null);
    if (!token) { await page.close(); continue; }
    await page.evaluate((t) => localStorage.setItem('sa-token', t), token);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(5000);
    await page.screenshot({ path: `${OUT}/header-${dev}-signed-in.jpg`, type: 'jpeg', quality: 75, scale: 'css', clip: { x: 0, y: 0, width, height: 140 } });
    console.error(new Date().toISOString(), 'signed-in', dev);
    await page.click('button[aria-label^="Cart"]', { timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${OUT}/header-${dev}-cart.jpg`, type: 'jpeg', quality: 75, scale: 'css' });
    await page.mouse.click(5, height - 5);
    if (dev === 'desktop') {
      await page.click('header button[aria-expanded]:has(span.rounded-full)', { timeout: 5000 }).catch(() => {});
    } else {
      await page.click('button[aria-label="Menu"]', { timeout: 5000 }).catch(() => {});
    }
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${OUT}/header-${dev}-menu.jpg`, type: 'jpeg', quality: 75, scale: 'css' });
    await page.close();
  }
  await browser.close();
}
fs.writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
