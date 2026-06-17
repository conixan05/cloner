import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { verifyToken } from './crypto-util.js';
import { serveStatic } from './static-handler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createServer(handlers, options = {}) {
  const serveFrontend = options.serveFrontend !== false;
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const origin = req.headers.origin || '';
    const allowed = [
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      process.env.PUBLIC_URL,
    ].filter(Boolean);
    if (allowed.includes(origin) || process.env.NODE_ENV === 'production') {
      res.setHeader('Access-Control-Allow-Origin', origin || '*');
      res.setHeader('Access-Control-Allow-Credentials', 'true');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    if (url.pathname.startsWith('/uploads/')) {
      serveUpload(url.pathname, res);
      return;
    }

    try {
      const body = await readBody(req);
      let jsonBody = {};
      if (body) {
        try {
          jsonBody = JSON.parse(body);
        } catch {
          json(res, 400, { error: 'JSON inválido' });
          return;
        }
      }
      const auth = req.headers.authorization?.startsWith('Bearer ')
        ? verifyToken(req.headers.authorization.slice(7))
        : null;
      const ctx = { req, res, url, body: jsonBody, auth };

      for (const route of handlers) {
        if (route.method !== req.method) continue;
        const match = url.pathname.match(route.pattern);
        if (!match) continue;
        if (route.auth && !auth) {
          json(res, 401, { error: 'No autenticado' });
          return;
        }
        ctx.auth = auth;
        await route.handler(ctx);
        return;
      }
      if (serveFrontend && serveStatic(req, res, url)) {
        return;
      }
      json(res, 404, { error: 'No encontrado' });
    } catch (err) {
      console.error(err);
      json(res, 500, { error: err.message || 'Error interno' });
    }
  });
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks).toString('utf8');
}

export function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

const UPLOAD_MIME = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
};

function serveUpload(pathname, res) {
  const file = path.join(__dirname, '..', 'data', pathname.replace(/^\//, ''));
  if (!fs.existsSync(file)) {
    res.writeHead(404);
    res.end();
    return;
  }
  const ext = path.extname(file).toLowerCase();
  const contentType = UPLOAD_MIME[ext] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': contentType });
  fs.createReadStream(file).pipe(res);
}
