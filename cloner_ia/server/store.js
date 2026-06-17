import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, '..', 'data');
const dbFile = path.join(dataDir, 'cloner.json');

const defaultDb = {
  users: [],
  clones: [],
  metrics: [],
  posts: [],
  payouts: [],
  activity: [],
  pricing_plans: [],
  marketplace_items: [],
  success_cases: [],
  seq: { users: 1, clones: 1, posts: 1, payouts: 1, activity: 1, marketplace: 1, cases: 1 },
};

function ensureDir() {
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(path.join(dataDir, 'uploads'))) {
    fs.mkdirSync(path.join(dataDir, 'uploads'), { recursive: true });
  }
}

export function loadDb() {
  ensureDir();
  if (!fs.existsSync(dbFile)) {
    fs.writeFileSync(dbFile, JSON.stringify(defaultDb, null, 2));
    return structuredClone(defaultDb);
  }
  return JSON.parse(fs.readFileSync(dbFile, 'utf8'));
}

export function saveDb(data) {
  ensureDir();
  fs.writeFileSync(dbFile, JSON.stringify(data, null, 2));
}

export function withDb(mutator) {
  const data = loadDb();
  const result = mutator(data);
  saveDb(data);
  return result;
}

export function nextId(data, key) {
  const id = data.seq[key]++;
  return id;
}
