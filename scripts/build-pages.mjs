import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'dist-pages');

function copyRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

// 1. Copy all static public assets to output root
copyRecursive(path.join(ROOT, 'public'), OUT);

// 2. Copy required root runtime files
const rootFiles = [
  'index.html',
  'chess.min.js',
  'stockfish-19-lite-single.js',
  'stockfish-19-lite-single.wasm',
  'firebase-applet-config.json',
  'favicon.ico'
];
for (const file of rootFiles) {
  const src = path.join(ROOT, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(OUT, file));
  }
}

// 3. Ensure GitHub Pages serves everything (including dotfiles/assets) without Jekyll filtering
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');

// 4. Populate canonical/OG/JSON-LD origin when PAGES_ORIGIN or APP_URL is provided
const rawOrigin = String(process.env.PAGES_ORIGIN || process.env.APP_URL || '').trim().replace(/\/+$/, '');
const indexPath = path.join(OUT, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');
if (/^https?:\/\/[a-zA-Z0-9.-]+(?::\d+)?(?:\/[a-zA-Z0-9._-]+)*$/.test(rawOrigin)) {
  const siteUrl = `${rawOrigin}/`;
  const imgUrl = `${rawOrigin}/og-chessium.jpg`;
  html = html
    .replaceAll('__CHESSIUM_ORIGIN__', rawOrigin)
    .replace('id="metaOgUrl" content="/"', `id="metaOgUrl" content="${siteUrl}"`)
    .replace('id="linkCanonical" href="/"', `id="linkCanonical" href="${siteUrl}"`)
    .replace('id="hreflangEn" href="/"', `id="hreflangEn" href="${siteUrl}"`)
    .replace('id="hreflangAr" href="/"', `id="hreflangAr" href="${siteUrl}"`)
    .replace('id="hreflangDefault" href="/"', `id="hreflangDefault" href="${siteUrl}"`)
    .replace('id="metaOgImage" content="/og-chessium.jpg"', `id="metaOgImage" content="${imgUrl}"`)
    .replace('id="metaTwitterImage" content="/og-chessium.jpg"', `id="metaTwitterImage" content="${imgUrl}"`);
  fs.writeFileSync(
    path.join(OUT, 'robots.txt'),
    `User-agent: *\nAllow: /\n\nSitemap: ${rawOrigin}/sitemap.xml\n`
  );
  const lastmod = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(
    path.join(OUT, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n` +
    `  <url>\n` +
    `    <loc>${siteUrl}</loc>\n` +
    `    <lastmod>${lastmod}</lastmod>\n` +
    `    <changefreq>weekly</changefreq>\n` +
    `    <priority>1.0</priority>\n` +
    `    <xhtml:link rel="alternate" hreflang="en" href="${siteUrl}"/>\n` +
    `    <xhtml:link rel="alternate" hreflang="ar" href="${siteUrl}"/>\n` +
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${siteUrl}"/>\n` +
    `  </url>\n` +
    `</urlset>\n`
  );
} else {
  html = html.replaceAll('__CHESSIUM_ORIGIN__/', './').replaceAll('__CHESSIUM_ORIGIN__', '.');
}
fs.writeFileSync(indexPath, html);

// 5. Fallback 404.html so direct deep links cleanly boot Chessium on GitHub Pages
fs.copyFileSync(indexPath, path.join(OUT, '404.html'));

console.log(`Built GitHub Pages bundle in dist-pages/ (${fs.readdirSync(OUT).length} top-level entries)`);
