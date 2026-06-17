import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const node = process.execPath;

const FORBIDDEN = [
  /splash-screen/,
  /\bbootApp\b/,
  /\binitSplash\b/,
  /\bdismissSplash\b/,
  /class="[^"]*is-loading/,
];

const REQUIRED_HTML = ['index.html', 'app.html', 'legal.html', 'api-docs.html'];
const REQUIRED_FILES = ['_redirects', 'css/styles.css', 'js/app/main.js', 'js/core/cloner-api.js'];

let errors = [];

function fail(msg) {
  errors.push(msg);
}

function read(file) {
  return fs.readFileSync(file, 'utf8');
}

function walk(dir, acc = []) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) walk(full, acc);
    else acc.push(full);
  }
  return acc;
}

function extractAssetRefs(html, file) {
  const refs = [];
  for (const m of html.matchAll(/(?:src|href)=["'](\/[^"'#?]+)/g)) {
    refs.push({ ref: m[1], file });
  }
  return refs;
}

console.log('Verificando dist/ para Netlify...\n');

if (!fs.existsSync(dist)) {
  fail('No existe la carpeta dist/. Ejecuta: npm run build');
} else {
  for (const html of REQUIRED_HTML) {
    if (!fs.existsSync(path.join(dist, html))) fail(`Falta ${html}`);
  }

  for (const rel of REQUIRED_FILES) {
    if (!fs.existsSync(path.join(dist, rel))) fail(`Falta ${rel}`);
  }

  for (const html of REQUIRED_HTML) {
    const file = path.join(dist, html);
    if (!fs.existsSync(file)) continue;
    const content = read(file);
    for (const pattern of FORBIDDEN) {
      if (pattern.test(content)) fail(`${html}: contiene patrón prohibido ${pattern}`);
    }
  }

  const mainJs = path.join(dist, 'js/app/main.js');
  if (fs.existsSync(mainJs)) {
    const content = read(mainJs);
    for (const pattern of FORBIDDEN) {
      if (pattern.test(content)) fail(`main.js: contiene patrón prohibido ${pattern}`);
    }
    if (!/document\.addEventListener\('DOMContentLoaded',\s*init\)/.test(content)) {
      fail('main.js: no arranca con init() directo');
    }
    try {
      execSync(`"${node}" --check "${mainJs}"`, { stdio: 'pipe' });
    } catch {
      fail('main.js: error de sintaxis');
    }
  }

  const jsFiles = walk(path.join(dist, 'js')).filter((f) => f.endsWith('.js'));
  for (const file of jsFiles) {
    try {
      execSync(`"${node}" --check "${file}"`, { stdio: 'pipe' });
    } catch {
      fail(`${path.relative(dist, file)}: error de sintaxis`);
    }
  }

  const refs = [];
  for (const html of REQUIRED_HTML) {
    const file = path.join(dist, html);
    if (fs.existsSync(file)) refs.push(...extractAssetRefs(read(file), html));
  }

  const ROUTE_ALIASES = new Set([
    '/app', '/legal', '/api-docs', '/api/health',
  ]);

  for (const { ref, file } of refs) {
    if (ROUTE_ALIASES.has(ref) || ref.startsWith('/legal?')) continue;
    const target = path.join(dist, ref.replace(/^\//, '').split('?')[0]);
    if (!fs.existsSync(target)) {
      fail(`${file} referencia inexistente: ${ref}`);
    }
  }

  const redirects = path.join(dist, '_redirects');
  if (fs.existsSync(redirects)) {
    const content = read(redirects);
    if (!content.includes('/app')) fail('_redirects: falta regla /app');
  } else {
    fail('Falta dist/_redirects (necesario para rutas /app en Netlify)');
  }
}

if (errors.length) {
  console.error('❌ Verificación fallida:\n');
  errors.forEach((e) => console.error(`  • ${e}`));
  process.exit(1);
}

console.log('✅ dist/ listo para Netlify');
console.log(`   • ${REQUIRED_HTML.length} páginas HTML`);
console.log(`   • Sin pantalla de carga (splash)`);
console.log(`   • JS sin errores de sintaxis`);
console.log(`   • Rutas /app, /legal, /api-docs configuradas`);
console.log(`   • Referencias de assets verificadas`);
