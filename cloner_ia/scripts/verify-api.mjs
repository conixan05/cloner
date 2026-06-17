const BASE = process.env.API_URL || 'http://localhost:3001';

async function req(path, opts = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...opts.headers },
    ...opts,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${path} → ${data.error || res.status}`);
  return data;
}

const email = `verify-${Date.now()}@cloner.test`;
const password = 'TestPass123!';

console.log('1. Health...');
await req('/api/health');
console.log('   OK');

console.log('2. Catálogo...');
const plans = await req('/api/plans');
if (!plans.length) throw new Error('Sin planes');
console.log(`   ${plans.length} planes`);

console.log('3. Registro...');
const reg = await req('/api/auth/register', {
  method: 'POST',
  body: JSON.stringify({
    email,
    password,
    fullName: 'Usuario Prueba',
    phone: '+56 9 1111 2222',
    acceptTerms: true,
  }),
});
const token = reg.token;

console.log('4. Onboarding...');
await req('/api/onboarding/complete', {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}` },
  body: JSON.stringify({
    niche: 'Beauty',
    planId: 'creator',
    biometricCaptured: true,
    voiceRecorded: true,
    voiceSkipped: false,
    contractAccepted: true,
  }),
});

console.log('5. Dashboard...');
const dash = await req('/api/dashboard/overview', {
  headers: { Authorization: `Bearer ${token}` },
});
if (!dash.cloneName) throw new Error('Sin clon en overview');

console.log('6. Tick métricas...');
await req('/api/dashboard/tick', {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}` },
});

console.log('7. Login...');
await req('/api/auth/login', {
  method: 'POST',
  body: JSON.stringify({ email, password }),
});

console.log('\n✅ API verificada correctamente');
