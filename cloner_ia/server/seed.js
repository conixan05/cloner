import { hasPlans, seedCatalog } from './repository.js';
import { loadDb, saveDb } from './store.js';

if (!hasPlans()) {
  const plans = [
    { id: 'free', name: 'Free', price_label: '$0', period_label: '', featured: 0, features_json: JSON.stringify(['Registro de rostro y voz', 'Evaluación gratuita', 'Acceso a campañas', 'Panel de ingresos']), yield_label: '0,5% – 2%', sort_order: 0 },
    { id: 'creator', name: 'Creator', price_label: '$12.990', period_label: '/ mes', featured: 1, features_json: JSON.stringify(['Más visibilidad con marcas', 'Métricas en tiempo real', 'Pagos quincenales', 'Soporte por chat']), yield_label: '2% – 5%', sort_order: 1 },
    { id: 'pro', name: 'Pro Influencer', price_label: '$49.990', period_label: '/ mes', featured: 0, features_json: JSON.stringify(['Campañas exclusivas', 'Clon con más personalidad', 'Contenido premium', 'Soporte dedicado']), yield_label: '5% – 10%', sort_order: 2 },
    { id: 'enterprise', name: 'Enterprise', price_label: 'A medida', period_label: '', featured: 0, features_json: JSON.stringify(['Licencia white-label', 'SLA dedicado', 'Integración SSO y API', 'Gestor de cuenta']), yield_label: 'Negociable', sort_order: 3 },
  ];

  const marketplace = [
    { slug: 'sonrisa', name: 'Sonrisa auténtica', value_label: '$18.000 – $42.000', demand_label: 'Alta · beauty & lifestyle', compat_label: '91% encaje', image_url: '/assets/marketplace/sonrisa.svg', sort_order: 0 },
    { slug: 'voz', name: 'Tono de voz', value_label: '$22.000 – $55.000', demand_label: 'Muy alta · podcasts & ads', compat_label: '88% encaje', image_url: '/assets/marketplace/voz.svg', sort_order: 1 },
    { slug: 'gestos', name: 'Gesticulación', value_label: '$9.000 – $24.000', demand_label: 'Media · formato corto', compat_label: '85% encaje', image_url: '/assets/marketplace/gestos.svg', sort_order: 2 },
    { slug: 'mirada', name: 'Mirada expresiva', value_label: '$14.000 – $31.000', demand_label: 'Alta · portadas y reels', compat_label: '90% encaje', image_url: '/assets/marketplace/mirada.svg', sort_order: 3 },
  ];

  const cases = [
    { name: 'Camila R.', niche: 'Beauty', earnings_label: '$1,2M CLP / mes', quote: 'Mi clon cerró tres campañas sin que yo grabara un reel.', avatar_gradient: 'linear-gradient(135deg, #8A6CFF, #4D7CFE)', sort_order: 0 },
    { name: 'Diego M.', niche: 'Gaming', earnings_label: '$890K CLP / mes', quote: 'Mi voz aparece en streams patrocinados mientras yo duermo.', avatar_gradient: 'linear-gradient(135deg, #18E0D3, #4D7CFE)', sort_order: 1 },
    { name: 'Valentina S.', niche: 'Lifestyle', earnings_label: '$2,1M CLP / mes', quote: 'Empecé con la evaluación gratis. Hoy vivo de mi clon.', avatar_gradient: 'linear-gradient(135deg, #4D7CFE, #18E0D3)', sort_order: 2 },
  ];

  seedCatalog({ plans, marketplace, cases });
  console.log('Seed completado: planes, marketplace y casos.');
} else {
  console.log('Catálogo ya existe, seed omitido.');
}
