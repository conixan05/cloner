import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const distRoot = path.join(root, 'dist');
const pagesRoot = path.join(root, 'pages');
const publicRoot = path.join(root, 'public');

const useDist = fs.existsSync(path.join(distRoot, 'index.html'));
const siteRoot = useDist ? distRoot : root;
const htmlRoot = useDist ? distRoot : pagesRoot;
const assetsRoot = useDist ? distRoot : publicRoot;

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.ico': 'image/x-icon',
};

const LEGACY_REDIRECTS = {
  '/styles.css': '/css/styles.css',
  '/cloner-api.js': '/js/core/cloner-api.js',
  '/script.js': '/js/app/main.js',
  '/auth-flow.js': '/js/app/auth-flow.js',
  '/landing.js': '/js/landing/landing.js',
  '/landing-motion.js': '/js/landing/landing-motion.js',
  '/api-docs.js': '/js/docs/api-docs.js',
  '/index.html': '/',
  '/app.html': '/app',
  '/legal.html': '/legal',
  '/api-docs.html': '/api-docs',
};

function resolvePage(pathname) {
  if (pathname === '/' || pathname === '/index.html') {
    return path.join(htmlRoot, 'index.html');
  }
  if (pathname === '/app' || pathname.startsWith('/app/') || pathname === '/app.html') {
    return path.join(htmlRoot, 'app.html');
  }
  if (pathname === '/legal' || pathname.startsWith('/legal')) {
    return path.join(htmlRoot, 'legal.html');
  }
  if (pathname === '/api-docs' || pathname === '/api-docs.html') {
    return path.join(htmlRoot, 'api-docs.html');
  }
  return null;
}

function resolveAsset(pathname) {
  if (pathname.startsWith('/css/')) {
    return path.join(assetsRoot, 'css', pathname.slice(5));
  }
  if (pathname.startsWith('/js/')) {
    return path.join(assetsRoot, 'js', pathname.slice(4));
  }
  if (pathname.startsWith('/assets/')) {
    return path.join(assetsRoot, 'assets', pathname.slice(8));
  }
  if (pathname === '/_redirects') {
    return path.join(assetsRoot, '_redirects');
  }
  return null;
}

function isInside(base, target) {
  const rel = path.relative(base, target);
  return rel && !rel.startsWith('..') && !path.isAbsolute(rel);
}

function sendFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': mime[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
}

/**
 * Sirve el frontend estático. Devuelve true si respondió.
 */
export function serveStatic(req, res, url) {
  let pathname = url.pathname;

  const legacy = LEGACY_REDIRECTS[pathname];
  if (legacy && legacy !== pathname) {
    res.writeHead(301, { Location: legacy + url.search });
    res.end();
    return true;
  }

  let filePath = resolvePage(pathname) || resolveAsset(pathname);

  if (!filePath && pathname.includes('.')) {
    filePath = path.join(assetsRoot, pathname.replace(/^\//, ''));
  }

  const allowedRoots = [htmlRoot, assetsRoot];
  if (
    !filePath
    || !allowedRoots.some((base) => filePath.startsWith(base) && isInside(base, filePath))
  ) {
    return false;
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    const page = resolvePage(pathname);
    if (page && fs.existsSync(page)) {
      sendFile(res, page);
      return true;
    }
    return false;
  }

  sendFile(res, filePath);
  return true;
}

export function getStaticMode() {
  return useDist ? 'dist' : 'dev';
}

export function getSiteRoot() {
  return siteRoot;
}
