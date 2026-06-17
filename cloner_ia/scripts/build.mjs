import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const pagesRoot = path.join(root, 'pages');
const publicRoot = path.join(root, 'public');

function cp(src, dest) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const f of fs.readdirSync(src)) cp(path.join(src, f), path.join(dest, f));
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

fs.mkdirSync(dist, { recursive: true });

cp(publicRoot, dist);

for (const html of fs.readdirSync(pagesRoot)) {
  if (html.endsWith('.html')) {
    cp(path.join(pagesRoot, html), path.join(dist, html));
  }
}

const apiBase = process.env.CLONER_API_URL?.trim().replace(/\/$/, '');
if (apiBase) {
  const redirectsPath = path.join(dist, '_redirects');
  const extra = [
    '',
    '# Proxy API (generado en build)',
    `/api/*  ${apiBase}/api/:splat  200`,
    `/uploads/*  ${apiBase}/uploads/:splat  200`,
  ].join('\n');
  fs.appendFileSync(redirectsPath, extra);
  console.log(`Proxy API → ${apiBase}`);
}

console.log('Build estático → dist/');
