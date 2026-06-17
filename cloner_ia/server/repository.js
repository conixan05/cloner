import { loadDb, saveDb, nextId } from './store.js';
import { generateCloneName } from './services/evaluation.js';

export function getPlans() {
  const data = loadDb();
  return [...data.pricing_plans].sort((a, b) => a.sort_order - b.sort_order);
}

export function getMarketplace() {
  const data = loadDb();
  return [...data.marketplace_items].sort((a, b) => a.sort_order - b.sort_order);
}

export function getSuccessCases() {
  const data = loadDb();
  return [...data.success_cases].sort((a, b) => a.sort_order - b.sort_order);
}

export function countUsers() {
  return loadDb().users.length;
}

export function countClones() {
  return loadDb().clones.length;
}

export function findUserByEmail(email) {
  if (!email || typeof email !== 'string') return undefined;
  const normalized = email.trim().toLowerCase();
  return loadDb().users.find((u) => u.email?.toLowerCase() === normalized);
}

export function findUserById(id) {
  return loadDb().users.find((u) => u.id === id);
}

export function createUser({ email, passwordHash, fullName, phone, acceptTerms, pendingCloneName }) {
  const data = loadDb();
  const id = nextId(data, 'users');
  data.users.push({
    id,
    email,
    password_hash: passwordHash,
    full_name: fullName || '',
    phone: phone || '',
    country: 'Chile',
    accept_terms_at: acceptTerms ? new Date().toISOString() : null,
    email_verified: false,
    pending_clone_name: pendingCloneName || generateCloneName(),
    created_at: new Date().toISOString(),
  });
  saveDb(data);
  return id;
}

/** Nombre del clon: activo en DB, pendiente en usuario, o generado una sola vez y guardado. */
export function resolveCloneName(userId) {
  const clone = findCloneByUserId(userId);
  if (clone?.clone_name) return clone.clone_name;

  const user = findUserById(userId);
  if (!user) return generateCloneName();

  if (user.pending_clone_name) return user.pending_clone_name;

  const name = generateCloneName();
  updateUser(userId, { pending_clone_name: name });
  return name;
}

export function assignPendingCloneName(userId) {
  const name = generateCloneName();
  updateUser(userId, { pending_clone_name: name });
  return name;
}

export function updateUser(userId, patch) {
  const data = loadDb();
  const user = data.users.find((u) => u.id === userId);
  if (!user) return null;
  Object.assign(user, patch);
  saveDb(data);
  return user;
}

export function setEmailVerified(userId) {
  return updateUser(userId, { email_verified: true });
}

export function findCloneByUserId(userId) {
  return loadDb().clones.find((c) => c.user_id === userId);
}

export function deleteCloneForUser(userId) {
  const data = loadDb();
  const clone = data.clones.find((c) => c.user_id === userId);
  if (!clone) return false;
  const cloneId = clone.id;
  data.clones = data.clones.filter((c) => c.id !== cloneId);
  data.metrics = data.metrics.filter((m) => m.clone_id !== cloneId);
  data.posts = data.posts.filter((p) => p.clone_id !== cloneId);
  data.activity = data.activity.filter((a) => a.clone_id !== cloneId);
  data.payouts = data.payouts.filter((p) => p.clone_id !== cloneId);
  saveDb(data);
  return true;
}

const DEFAULT_PERSONALITY = { warmth: 50, energy: 50, formality: 50 };
const DEFAULT_PREFERENCES = { autoPublish: true, autoCollab: true, revenueAlerts: false };

export function getCloneSettings(cloneId) {
  const clone = loadDb().clones.find((c) => c.id === cloneId);
  if (!clone) return null;
  let personality = DEFAULT_PERSONALITY;
  let preferences = DEFAULT_PREFERENCES;
  try {
    if (clone.personality_json) personality = { ...DEFAULT_PERSONALITY, ...JSON.parse(clone.personality_json) };
  } catch { /* keep defaults */ }
  try {
    if (clone.preferences_json) preferences = { ...DEFAULT_PREFERENCES, ...JSON.parse(clone.preferences_json) };
  } catch { /* keep defaults */ }
  return { personality, preferences };
}

export function updateCloneSettings(cloneId, { personality, preferences }) {
  const data = loadDb();
  const clone = data.clones.find((c) => c.id === cloneId);
  if (!clone) return null;
  if (personality) clone.personality_json = JSON.stringify(personality);
  if (preferences) clone.preferences_json = JSON.stringify(preferences);
  saveDb(data);
  return getCloneSettings(cloneId);
}

export function findPlan(planId) {
  return loadDb().pricing_plans.find((p) => p.id === planId);
}

export function getMetrics(cloneId) {
  return loadDb().metrics.find((m) => m.clone_id === cloneId);
}

export function createClone(record) {
  const data = loadDb();
  const id = nextId(data, 'clones');
  data.clones.push({ id, created_at: new Date().toISOString(), ...record });
  saveDb(data);
  return id;
}

export function setMetrics(cloneId, metrics) {
  const data = loadDb();
  data.metrics = data.metrics.filter((m) => m.clone_id !== cloneId);
  data.metrics.push({ clone_id: cloneId, last_tick_at: new Date().toISOString(), ...metrics });
  saveDb(data);
}

export function updateMetrics(cloneId, metrics) {
  const data = loadDb();
  const m = data.metrics.find((x) => x.clone_id === cloneId);
  if (m) Object.assign(m, metrics, { last_tick_at: new Date().toISOString() });
  saveDb(data);
}

export function addPost(cloneId, post) {
  const data = loadDb();
  data.posts.push({ id: nextId(data, 'posts'), clone_id: cloneId, created_at: new Date().toISOString(), ...post });
  saveDb(data);
}

export function addActivity(cloneId, message, kind = 'info') {
  const data = loadDb();
  data.activity.push({
    id: nextId(data, 'activity'),
    clone_id: cloneId,
    message,
    kind,
    created_at: new Date().toISOString(),
  });
  saveDb(data);
}

export function addPayout(cloneId, amount, periodLabel, status) {
  const data = loadDb();
  data.payouts.push({
    id: nextId(data, 'payouts'),
    clone_id: cloneId,
    amount,
    period_label: periodLabel,
    status,
    created_at: new Date().toISOString(),
  });
  saveDb(data);
}

export function getPosts(cloneId, limit = 20) {
  return loadDb()
    .posts.filter((p) => p.clone_id === cloneId)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, limit);
}

export function getLatestCampaignVideo(cloneId) {
  return loadDb()
    .posts.filter((p) => p.clone_id === cloneId && p.video_url)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0] || null;
}

export function getActivity(cloneId, limit = 12) {
  return loadDb()
    .activity.filter((a) => a.clone_id === cloneId)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, limit);
}

export function getPayouts(cloneId, limit = 8) {
  return loadDb()
    .payouts.filter((p) => p.clone_id === cloneId)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, limit);
}

export function seedCatalog({ plans, marketplace, cases }) {
  const data = loadDb();
  if (plans?.length) data.pricing_plans = plans;
  if (marketplace?.length) data.marketplace_items = marketplace;
  if (cases?.length) data.success_cases = cases;
  saveDb(data);
}

export function hasPlans() {
  return loadDb().pricing_plans.length > 0;
}
