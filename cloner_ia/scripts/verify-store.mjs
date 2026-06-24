import { loadDb, saveDb, nextId } from '../server/store.js';
import * as repo from '../server/repository.js';

const data = loadDb();
console.log('✓ Store carga OK');

if (!repo.hasPlans()) {
  const { default: seed } = await import('../server/seed.js');
}
console.log('✓ Planes:', repo.getPlans().length);
console.log('✓ Casos de éxito:', repo.getSuccessCases().length);

const email = `test-${Date.now()}@cloner.test`;
const id = repo.createUser({
  email,
  passwordHash: 'hash-demo',
  fullName: 'Usuario Prueba',
  acceptTerms: true,
});
repo.createClone({
  user_id: id,
  clone_name: 'Test 001',
  account_id: 'CLN-TEST',
  niche: 'Lifestyle',
  plan_id: 'free',
  evaluation_tier: 'partial',
  evaluation_json: '{}',
  biometric_captured: 1,
  voice_recorded: 0,
  voice_skipped: 1,
  contract_accepted: 1,
  fragments_json: '[]',
  photo_path: null,
  activated_at: new Date().toISOString(),
});
repo.setMetrics(1, { followers: 100, engagement: 2.5, revenue: 5000, posts: 1, lifetime_earnings: 5000 });
console.log('✓ Usuario y clon de prueba creados');
console.log('Verificación de almacenamiento: OK');
