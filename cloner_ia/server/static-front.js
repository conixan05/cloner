import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const pagesRoot = path.join(root, 'pages');
const publicRoot = path.join(root, 'public');
const PORT = 5173;
const API = 'http://localhost:3001';

const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

/** Rutas legacy → nueva estructura (no romper enlaces antiguos) */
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

const LEGACY_SRC_JS = {
  'plan-cards.js': '/js/core/plan-cards.js',
  'neo-button.js': '/js/core/neo-button.js',
  'legal-docs.js': '/js/lib/legal-docs.js',
  'supabase-config.js': '/js/lib/supabase-config.js',
  'supabase-auth.js': '/js/lib/supabase-auth.js',
  'supabase-data.js': '/js/lib/supabase-data.js',
  'dashboard-utils.js': '/js/app/dashboard-utils.js',
  'dashboard-controller.js': '/js/app/dashboard-controller.js',
  'face-scan-analysis.js': '/js/app/face-scan-analysis.js',
  'api-reference.js': '/js/docs/api-reference.js',
};

function resolvePage(pathname) {
  if (pathname === '/' || pathname === '/index.html') {
    return path.join(pagesRoot, 'index.html');
  }
  if (
    pathname === '/app'
    || pathname.startsWith('/app/')
    || pathname === '/app.html'
  ) {
    return path.join(pagesRoot, 'app.html');
  }
  if (pathname === '/legal' || pathname.startsWith('/legal')) {
    return path.join(pagesRoot, 'legal.html');
  }
  if (pathname === '/api-docs' || pathname === '/api-docs.html') {
    return path.join(pagesRoot, 'api-docs.html');
  }
  return null;
}

function resolvePublic(pathname) {
  if (pathname.startsWith('/css/')) {
    return path.join(publicRoot, 'css', pathname.slice(5));
  }
  if (pathname.startsWith('/js/')) {
    return path.join(publicRoot, 'js', pathname.slice(4));
  }
  if (pathname.startsWith('/assets/')) {
    return path.join(publicRoot, 'assets', pathname.slice(8));
  }
  return null;
}

function resolveLegacy(pathname) {
  if (LEGACY_REDIRECTS[pathname]) return LEGACY_REDIRECTS[pathname];

  if (pathname.startsWith('/src/')) {
    const file = pathname.slice(5);
    if (file.endsWith('.css')) return `/css/${file}`;
    if (LEGACY_SRC_JS[file]) return LEGACY_SRC_JS[file];
  }

  if (pathname.startsWith('/assets/')) return pathname;

  const rootFile = pathname.replace(/^\//, '');
  if (rootFile.endsWith('.css') && !pathname.startsWith('/css/')) {
    return `/css/${rootFile}`;
  }

  return null;
}

function isInside(base, target) {
  const rel = path.relative(base, target);
  return rel && !rel.startsWith('..') && !path.isAbsolute(rel);
}

function sendFile(res, filePath) {
  const ext = path.extname(filePath);
  const headers = { 'Content-Type': mime[ext] || 'application/octet-stream' };
  if (ext === '.html') headers['Content-Type'] = 'text/html; charset=utf-8';
  res.writeHead(200, headers);
  fs.createReadStream(filePath).pipe(res);
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  let pathname = url.pathname;

  if (pathname.startsWith('/uploads')) {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = Buffer.concat(chunks);
    const proxy = await fetch(`${API}${pathname}${url.search}`, {
      method: req.method,
      headers: {
        'content-type': req.headers['content-type'] || 'application/json',
        authorization: req.headers.authorization || '',
      },
      body: body.length && req.method !== 'GET' && req.method !== 'HEAD' ? body : undefined,
    }).catch(() => null);

    if (!proxy) {
      res.writeHead(502);
      res.end('API no disponible. Ejecuta: node server/index.js');
      return;
    }
    res.writeHead(proxy.status, Object.fromEntries(proxy.headers));
    const buf = await proxy.arrayBuffer();
    res.end(Buffer.from(buf));
    return;
  }

  if (pathname === '/api' || pathname.startsWith('/api/')) {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = Buffer.concat(chunks);
    const proxy = await fetch(`${API}${pathname}${url.search}`, {
      method: req.method,
      headers: {
        'content-type': req.headers['content-type'] || 'application/json',
        authorization: req.headers.authorization || '',
      },
      body: body.length && req.method !== 'GET' && req.method !== 'HEAD' ? body : undefined,
    }).catch(() => null);

    if (!proxy) {
      res.writeHead(502);
      res.end('API no disponible. Ejecuta: node server/index.js');
      return;
    }
    res.writeHead(proxy.status, Object.fromEntries(proxy.headers));
    const buf = await proxy.arrayBuffer();
    res.end(Buffer.from(buf));
    return;
  }

  const legacy = resolveLegacy(pathname);
  if (legacy && legacy !== pathname) {
    res.writeHead(301, { Location: legacy + url.search });
    res.end();
    return;
  }

  let filePath = resolvePage(pathname) || resolvePublic(pathname);

  if (!filePath && pathname.includes('.')) {
    filePath = path.join(publicRoot, pathname.replace(/^\//, ''));
  }

  if (
    !filePath
    || (!filePath.startsWith(pagesRoot) && !filePath.startsWith(publicRoot))
    || !isInside(filePath.startsWith(pagesRoot) ? pagesRoot : publicRoot, filePath)
  ) {
    res.writeHead(403);
    res.end();
    return;
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    const page = resolvePage(pathname);
    if (page && fs.existsSync(page)) {
      sendFile(res, page);
      return;
    }
    res.writeHead(404);
    res.end('Not found');
    return;
  }

  sendFile(res, filePath);
}).listen(PORT, () => {
  console.log(`CLONER Web → http://localhost:${PORT}`);
});
