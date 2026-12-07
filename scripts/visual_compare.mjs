// Screenshots the original single-file design and the React app at the same
// viewport, and prints measured sizes of key elements so they can be compared.
import { chromium, webkit } from 'playwright';
import fs from 'node:fs';

const ORIGINAL = `file://${process.cwd()}/design/original.html`;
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
  const label = `${engine}-${dev}`;
  for (const [name, url] of [['original', ORIGINAL], ['app', APP]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
    page.setDefaultTimeout(30000);
    await page.goto(url, { waitUntil: 'load', timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(6000); // let API data, fonts and live slots settle
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${OUT}/${label}-${name}-top.jpg`, type: 'jpeg', quality: 70, scale: 'css' });
    await page.screenshot({ path: `${OUT}/${label}-${name}-full.jpg`, fullPage: true, type: 'jpeg', quality: 60, scale: 'css' });
    report[`${label}-${name}`] = await measure(page);
    await page.close();
  }
}
await browser.close();
}
fs.writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
