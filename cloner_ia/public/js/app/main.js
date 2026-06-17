/* ============================================
   CLONER — Aplicación de creador
   ============================================ */

function generateCloneName() {
  const prefixes = ['Nova', 'Echo', 'Apex', 'Lumen', 'Pulse', 'Vertex', 'Prism', 'Aura'];
  const suffix = Math.floor(Math.random() * 900) + 100;
  return `${prefixes[Math.floor(Math.random() * prefixes.length)]} ${suffix}`;
}

function cloneNameStorageKey() {
  const id = state.userEmail || localStorage.getItem('cloner_token') || 'local';
  return `cloner_clone_name_${id}`;
}

/** Aplica el nombre del clon desde el servidor — nunca lo regenera si ya existe. */
function applyCloneName(name) {
  if (!name || typeof name !== 'string') return state.cloneName;
  state.cloneName = name;
  try {
    sessionStorage.setItem(cloneNameStorageKey(), name);
  } catch { /* ignore */ }
  return name;
}

/** Reserva local solo sin API: genera una vez y persiste en sesión. */
function ensureLocalCloneName() {
  if (state.cloneName) return state.cloneName;
  try {
    const stored = sessionStorage.getItem(cloneNameStorageKey());
    if (stored) {
      state.cloneName = stored;
      return stored;
    }
  } catch { /* ignore */ }
  return applyCloneName(generateCloneName());
}

const state = {
  currentView: 'landing',
  userFullName: '',
  userPhone: '',
  emailVerified: false,
  userHasClone: false,
  onboardingStep: 1,
  totalSteps: 7,
  biometricCaptured: false,
  voiceRecorded: false,
  voiceSkipped: false,
  selectedNiche: null,
  personalizedNiche: null,
  analysisComplete: false,
  fragmentsReady: false,
  planSelected: false,
  contractAccepted: false,
  evaluationTier: null,
  evaluation: null,
  geminiAnalysis: null,
  selectedPlan: 'free',
  fragments: [],
  photoDataUrl: null,
  faceScanPublic: null,
  faceScanPrivate: null,
  faceppAttributes: null,
  faceppSpeculation: null,
  faceppLoading: false,
  faceppError: null,
  campaignRoute: null,
  matchedCampaignHost: null,
  voiceAudioUrl: null,
  voiceBlob: null,
  campaignVideoUrl: null,
  campaignVideoGenerating: false,
  campaignVideoJobId: null,
  campaignVideoProgress: 0,
  campaignVideoPhase: '',
  serverPosts: null,
  cloneName: '',
  contributionMode: false,
  dashboardTab: 'overview',
  loggedIn: false,
  accountId: '',
  activatedAt: null,
  userEmail: '',
  accountReady: false,
  accountMode: null,
  welcomeBannerDismissed: false,
};

const DASHBOARD_TABS = {
  overview: { title: 'Inicio', status: null },
  content: { title: 'Contenido', status: 'Lo que publica tu clon' },
  revenue: { title: 'Ingresos', status: 'Tus pagos en CLP' },
  settings: { title: 'Ajustes', status: 'Tu cuenta' },
};

let PRICING_PLANS = [
  {
    id: 'free',
    name: 'Free',
    price: '$0',
    period: '',
    featured: false,
    features: ['Registro de rostro y voz', 'Evaluación gratuita', 'Acceso a campañas', 'Panel de ingresos'],
    yield: '0.5% a 2%',
  },
  {
    id: 'creator',
    name: 'Creator',
    price: '$9.99',
    period: '/ mes',
    featured: true,
    features: ['Más visibilidad con marcas', 'Métricas en tiempo real', 'Prioridad en campañas'],
    yield: '2% a 5%',
  },
  {
    id: 'pro',
    name: 'Pro Influencer',
    price: '$49.99',
    period: '/ mes',
    featured: false,
    features: ['Campañas exclusivas', 'Clon con más personalidad', 'Soporte dedicado'],
    yield: '5% a 10%',
  },
  {
    id: 'enterprise',
    name: 'Enterprise Identity Partner',
    price: 'Personalizado',
    period: '',
    featured: false,
    features: ['Para equipos y agencias', 'Contratos a medida', 'Integración con tu stack'],
    yield: 'hasta 15%',
  },
];

let MARKETPLACE_ITEMS = [
  { name: 'Smile Package', value: '$12.400', demand: 'Alta', compat: '94%' },
  { name: 'Voice Package', value: '$18.200', demand: 'Muy alta', compat: '91%' },
  { name: 'Expression Package', value: '$9.800', demand: 'Media', compat: '88%' },
  { name: 'Lifestyle Behavior Dataset', value: '$22.100', demand: 'Alta', compat: '86%' },
  { name: 'Casual Speech Pattern', value: '$15.600', demand: 'Alta', compat: '92%' },
  { name: 'Visual Presence Package', value: '$28.400', demand: 'Muy alta', compat: '89%' },
];

const FRAGMENT_POOL = [
  {
    id: 'smile',
    label: 'Sonrisa',
    messages: [
      'Marcas de {niche} buscan perfiles con tu tipo de sonrisa.',
      'Una de las cualidades más pedidas en campañas de {niche}.',
    ],
  },
  {
    id: 'eyes',
    label: 'Mirada',
    messages: [
      'Tu mirada encaja con el estilo que piden las marcas de {niche}.',
      'Ideal para portadas y piezas donde la conexión visual importa.',
    ],
  },
  {
    id: 'voice',
    label: 'Tono de voz',
    messages: [
      'Timbre natural que funciona muy bien en narraciones de {niche}.',
      'Las marcas valoran voces auténticas como la tuya.',
    ],
  },
  {
    id: 'speech',
    label: 'Forma de hablar',
    messages: [
      'Tu cadencia encaja con reels, stories y formatos cortos.',
      'Perfecto para contenido cercano en {niche}.',
    ],
  },
  {
    id: 'expressions',
    label: 'Expresiones',
    messages: [
      'Expresividad natural — justo lo que buscan en {niche}.',
      'Versátil para campañas emocionales y tutoriales.',
    ],
  },
  {
    id: 'gestures',
    label: 'Gesticulación',
    messages: [
      'Gestos dinámicos que enganchan en video.',
      'Muy valorado en contenido de {niche}.',
    ],
  },
  {
    id: 'emotion',
    label: 'Energía en cámara',
    messages: [
      'Transmites confianza — las marcas lo notan.',
      'Encaje alto con el tono de las campañas en {niche}.',
    ],
  },
];

function qualifiesForDedicatedClone(face) {
  if (!face || typeof face.symmetry !== 'number') return false;
  const fit = face.campaignFit || 0;
  const stereotype =
    face.symmetry * 0.42 +
    fit * 0.34 +
    (face.lighting || 0) * 0.14 +
    (face.clarity || 0) * 0.1;
  return stereotype >= 0.71 && face.symmetry >= 0.67 && fit >= 0.62;
}

function parseHostFollowers(host) {
  if (!host?.followers) return 1200000;
  const m = host.followers.match(/([\d,]+)\s*M/i);
  if (m) return Math.round(parseFloat(m[1].replace(',', '.')) * 1e6);
  const k = host.followers.match(/([\d,]+)\s*K/i);
  if (k) return Math.round(parseFloat(k[1].replace(',', '.')) * 1000);
  return 1200000;
}

// Mock data
let SUCCESS_CASES = [
  { name: 'Luna AI', niche: 'Lifestyle', followers: '2.1M', revenue: '$8.450.000', revenueNote: '~4 campañas + Reels', gradient: 'linear-gradient(135deg, #4D7CFE, #8A6CFF)' },
  { name: 'Kai Digital', niche: 'Gaming', followers: '1.8M', revenue: '$9.200.000', revenueNote: 'Sponsors gaming + streams', gradient: 'linear-gradient(135deg, #8A6CFF, #18E0D3)' },
  { name: 'Val Nova', niche: 'Tecnología', followers: '940K', revenue: '$3.480.000', revenueNote: 'B2B tech + afiliados', gradient: 'linear-gradient(135deg, #18E0D3, #4D7CFE)' },
  { name: 'Mia Quantum', niche: 'Moda', followers: '1.3M', revenue: '$6.150.000', revenueNote: 'Moda y beauty brands', gradient: 'linear-gradient(135deg, #23C26B, #4D7CFE)' },
];

const formatCLP = (value) => '$' + Math.floor(value).toLocaleString('es-CL');

let biometricStream = null;
let biometricScanning = false;
let biometricResizeBound = false;

function init() {
  if (window.__clonerInited) return;
  window.__clonerInited = true;
  if (document.getElementById('cases-grid')) renderSuccessCases();
  if (document.getElementById('pricing-grid')) renderPricing();
  if (document.getElementById('marketplace-grid')) renderMarketplace();
  initParticles();
  initScrollAnimations();
  initMaterialRipples();
  initStickyHeader();
  initBiometricViewportSync();
  initCameraEnvironmentHint();
  bindEvents();
  initWelcomeBannerDismiss();
  initRevenueChart();
  checkApiStatus();
  bootstrapCatalogFromAPI();
  if (document.getElementById('view-onboarding')) {
    markOnboardingReady();
    ensureOnboardingReadyFallback();
    initAppEntry();
  } else {
    restoreSessionIfAny();
  }
}

function applyEntryParams(params) {
  const plan = params.get('plan');
  const validPlans = ['free', 'creator', 'pro', 'enterprise'];
  if (plan && validPlans.includes(plan)) state.selectedPlan = plan;
  try {
    const pending = sessionStorage.getItem('cloner_pending_plan');
    if (pending && validPlans.includes(pending)) {
      state.selectedPlan = pending;
      sessionStorage.removeItem('cloner_pending_plan');
    }
  } catch (_) { /* ignore */ }
}

function cleanEntryParams(keepKeys) {
  const keep = new Set(keepKeys || []);
  const q = new URLSearchParams(window.location.search);
  const next = new URLSearchParams();
  keep.forEach((k) => {
    if (q.has(k)) next.set(k, q.get(k));
  });
  window.CLONER_syncAppUrl?.(Object.fromEntries(next.entries()));
}

window.setOnboardingAuthGateVisible = function setOnboardingAuthGateVisible() {
  const flow = document.getElementById('onboarding-flow');
  if (flow) flow.hidden = false;
};

async function initAppEntry() {
  if (!document.getElementById('view-onboarding')) return;

  try {
  window.CLONER_clearLocalSession?.();

  const params = new URLSearchParams(window.location.search);
  applyEntryParams(params);
  cleanEntryParams();

    window.setOnboardingAuthGateVisible?.(false);
    state.onboardingStep = 1;
    showView('onboarding');
    for (let i = 1; i <= state.totalSteps; i++) {
      setStepActive(i, i === 1);
    }
    if (typeof window.CLONER_goToStep === 'function') {
      window.CLONER_goToStep(1);
    }
    updateProgress();
    window.CLONER_syncAppUrl?.({ onboarding: '1' });
  } catch (err) {
    console.warn('initAppEntry:', err);
  } finally {
    markOnboardingReady();
  }
}

function withTimeout(promise, ms, fallback) {
  if (!promise || typeof promise.then !== 'function') {
    return Promise.resolve(fallback);
  }
  return Promise.race([
    promise.catch(function () { return fallback; }),
    new Promise(function (resolve) {
      setTimeout(function () { resolve(fallback); }, ms);
    }),
  ]);
}

window.CLONER_startFreshSession = initAppEntry;

async function enterPlatformDashboard() {
  if (!state.loggedIn) {
    await window.ensureClonerSession?.();
    if (!state.loggedIn) return;
  }

  window.setOnboardingAuthGateVisible?.(false);
  window.CLONER_syncAppUrl?.({});

  const plan =
    PRICING_PLANS.find((p) => p.id === state.selectedPlan) || { id: 'free', name: 'Free' };
  const api = window.CLONER_API;
  const hasToken = window.CLONER_hasAuth?.();

  if (api && hasToken) {
    try {
      const overview = await api.dashboardOverview();
      applyOverviewToState(overview);
      state.userHasClone = overview.hasClone !== false && overview.accountMode !== 'pending_onboarding';
      state.accountMode = overview.accountMode || (state.userHasClone ? 'returning' : 'pending_onboarding');
    } catch (err) {
      ensureLocalCloneName();
      state.accountMode = state.userHasClone ? 'returning' : 'pending_onboarding';
      state.returningStats = state.returningStats || {
        followers: 0,
        engagement: 0,
        revenue: 0,
        posts: 0,
        lifetimeEarnings: 0,
      };
      console.warn('Panel:', err);
    }
  } else {
    ensureLocalCloneName();
    state.accountMode = 'pending_onboarding';
    state.userHasClone = false;
  }

  switchDashboardTab('overview');
  populateDashboard(resolveNiche(), plan);
  showView('dashboard');
  window.updateHeaderAuthUI?.();
  window.CLONER_FRICTION?.init?.(plan);

  if (state.userHasClone && state.accountMode !== 'pending_onboarding') {
    if (api && hasToken) {
      try {
        const synced = await window.CLONER_DASHBOARD?.refreshDashboardFromAPI?.();
        if (synced) populateDashboard(resolveNiche(), plan);
        if (!resolveCampaignVideoUrl()) {
          ensureCampaignCloneVideo();
        } else {
          renderActiveCampaignVideo();
        }
      } catch (err) {
        console.warn('Panel sync:', err);
      }
    }
    startLiveSimulation();
  } else {
    window.CLONER_DASHBOARD?.stopLiveSimulation?.();
    window.CLONER_FRICTION?.destroy?.();
  }
}

window.enterPlatformDashboard = enterPlatformDashboard;

async function checkApiStatus() {
  const banner = document.getElementById('api-offline-banner');
  const api = window.CLONER_API;
  if (!banner || !api) {
    if (banner) banner.hidden = false;
    return;
  }
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 4000);
    await fetch('/api/health', { signal: ctrl.signal });
    clearTimeout(t);
    banner.hidden = true;
  } catch {
    banner.hidden = false;
  }
}

function initStickyHeader() {
  const header = document.querySelector('.site-landing .header');
  if (!header) return;
  const onScroll = () => {
    header.classList.toggle('header--scrolled', window.scrollY > 24);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

async function bootstrapCatalogFromAPI() {
  const api = window.CLONER_API;
  if (!api) return;
  try {
    const timeout = (ms) => new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms));
    const [plans, market, cases, stats] = await Promise.race([
      Promise.all([
        api.getPlans(),
        api.getMarketplace(),
        api.getSuccessCases(),
        api.getPlatformStats(),
      ]),
      timeout(8000),
    ]);
    if (plans?.length) {
      PRICING_PLANS = plans;
      renderPricing();
      renderOnboardingPlans();
    }
    if (market?.length) {
      MARKETPLACE_ITEMS = market;
      renderMarketplace();
    }
    if (cases?.length) {
      SUCCESS_CASES = cases.map((c) => ({
        name: c.name,
        niche: c.niche,
        followers: 'Activo',
        revenue: c.earnings,
        revenueNote: c.quote,
        gradient: c.avatarGradient,
      }));
      renderSuccessCases();
    }
    if (stats) {
      const el = document.getElementById('hero-eval-count');
      if (el) {
        const n = stats.evaluationsCompleted;
        el.textContent = n >= 1e6 ? `${(n / 1e6).toFixed(2).replace('.', ',')}M` : n.toLocaleString('es-CL');
      }
    }
  } catch (err) {
    console.warn('Catálogo offline, usando datos locales.', err);
  }
}

async function restoreSessionIfAny() {
  const me = await window.ensureClonerSession?.();
  if (!me?.hasClone) return;

  const api = window.CLONER_API;
  if (!api) return;
  try {
    const overview = await api.dashboardOverview();
    applyOverviewToState(overview);
  } catch {
    /* overview opcional al restaurar */
  }
}

function resolveNiche(fallback) {
  return getDisplayNiche() || fallback || state.selectedNiche || 'Lifestyle';
}

function getDisplayNiche() {
  return state.personalizedNiche
    || state.faceppSpeculation?.nicho_recomendado
    || state.geminiAnalysis?.nicho_asignado
    || null;
}

function getVerticalNiche() {
  return state.selectedNiche
    || state.faceppSpeculation?.vertical
    || mapFaceppToVertical(state.personalizedNiche)
    || 'Lifestyle';
}

function mapFaceppToVertical(nicho) {
  const n = String(nicho || '').toLowerCase();
  if (n.includes('beauty') || n.includes('skincare') || n.includes('glow')) return 'Beauty';
  if (n.includes('moda') || n.includes('fashion')) return 'Moda';
  if (n.includes('fitness') || n.includes('wellness') || n.includes('sport')) return 'Fitness';
  if (n.includes('gaming') || n.includes('game')) return 'Gaming';
  if (n.includes('tech') || n.includes('productividad') || n.includes('educación') || n.includes('educacion')) return 'Tecnología';
  if (n.includes('viaje') || n.includes('travel') || n.includes('destino')) return 'Viajes';
  if (n.includes('gastro') || n.includes('food') || n.includes('culin')) return 'Gastronomía';
  return 'Lifestyle';
}

function applyFaceppSession(speculation) {
  if (!speculation?.nicho_recomendado) return;

  state.faceppSpeculation = speculation;
  state.personalizedNiche = speculation.nicho_recomendado;
  state.selectedNiche = speculation.vertical || mapFaceppToVertical(speculation.nicho_recomendado);

  const hosts = window.CLONER_FACE_SCAN?.ROUTE_HOSTS;
  state.matchedCampaignHost = hosts?.[state.selectedNiche] || hosts?.Lifestyle;
  state.campaignRoute = {
    niche: state.selectedNiche,
    personalizedNiche: state.personalizedNiche,
    host: state.matchedCampaignHost,
    matchPct: speculation.score_global
      ? clampPct(88 + speculation.score_global * 0.11).toFixed(1)
      : '94.0',
    source: 'facepp',
    fingerprint: speculation.nicho_fingerprint,
  };

  state.geminiAnalysis = {
    ...(state.geminiAnalysis || {}),
    nicho_asignado: state.personalizedNiche,
    audiencia_objetivo: speculation.audiencia_objetivo,
    destino_red: state.matchedCampaignHost
      ? `${state.personalizedNiche} · ${state.matchedCampaignHost.name}`
      : state.personalizedNiche,
  };
}

function clampPct(n) {
  return Math.min(99.4, Math.max(91.2, n));
}

function applyOverviewToState(data) {
  restoreWelcomeBannerDismissState();
  state.userEmail = data.userEmail;
  if (data.userFullName) state.userFullName = data.userFullName;
  if (data.cloneName) applyCloneName(data.cloneName);
  state.accountId = data.accountId;
  const vertical = data.niche || state.selectedNiche || 'Lifestyle';
  state.selectedNiche = vertical;
  if (data.geminiAnalysis?.nicho_asignado) {
    state.personalizedNiche = data.geminiAnalysis.nicho_asignado;
    state.geminiAnalysis = data.geminiAnalysis;
  }
  state.matchedCampaignHost =
    window.CLONER_FACE_SCAN?.ROUTE_HOSTS?.[vertical] || state.matchedCampaignHost;
  state.selectedPlan = data.planId;
  state.evaluationTier = data.evaluationTier;
  state.evaluation = data.evaluation;
  state.geminiAnalysis = data.geminiAnalysis || null;
  state.fragments = data.fragments || [];
  state.activatedAt = data.activatedAt ? new Date(data.activatedAt) : new Date();
  state.accountReady = true;
  state.accountMode = data.accountMode || 'returning';
  state.userHasClone = data.hasClone !== false && data.accountMode !== 'pending_onboarding';
  state.photoDataUrl = data.photoUrl ? (data.photoUrl.startsWith('http') ? data.photoUrl : data.photoUrl) : null;
  if (data.photoUrl && !data.photoUrl.startsWith('data:')) {
    state.photoDataUrl = data.photoUrl;
  }
  const metrics = data.metrics || {};
  state.returningStats = {
    followers: metrics.followers ?? 0,
    engagement: metrics.engagement ?? 0,
    revenue: metrics.revenue ?? 0,
    posts: metrics.posts ?? 0,
    lifetimeEarnings: metrics.lifetimeEarnings ?? 0,
  };
  state.lifetimeEarnings = metrics.lifetimeEarnings ?? 0;
  if (data.campaignVideoUrl) {
    state.campaignVideoUrl = data.campaignVideoUrl;
  }
  if (data.settings) {
    window.CLONER_DASHBOARD?.applySettingsToUI?.(data.settings);
  }
}

/* Ripple MD3 en botones e interactivos */
function initMaterialRipples() {
  document.addEventListener('pointerdown', (e) => {
    const target = e.target.closest('.btn, .nav__link, .sidebar__link, .dash-mobile-nav__item, .voice-recorder__btn, .plan-card, .market-card, .fab, .nav-drawer__link');
    if (!target || target.disabled) return;

    const rect = target.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 2;
    const ripple = document.createElement('span');
    ripple.className = 'ripple';
    ripple.style.width = ripple.style.height = `${size}px`;
    ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
    ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
    target.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove());
  });
}

// --- Navigation ---
function showView(viewId) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('view--active'));
  const target = document.getElementById(`view-${viewId}`);
  if (target) {
    target.classList.add('view--active');
    state.currentView = viewId;
    document.body.classList.toggle('site-app--dashboard', viewId === 'dashboard');
    document.body.classList.toggle('site-app--onboarding', viewId === 'onboarding' || viewId === 'account');
    window.updateHeaderAuthUI?.();
    if (viewId !== 'dashboard') window.CLONER_FRICTION?.destroy?.();
    window.scrollTo(0, 0);
  }
}

window.beginOnboardingFlow = async function beginOnboardingFlow(options = {}) {
  if (state.userHasClone) {
    showToast('Tu cuenta ya tiene un clon activo');
    window.goDashboard?.();
    markOnboardingReady();
    return;
  }
  ensureLocalCloneName();
  const keepPlan = options.keepPlan !== false;
  const planBefore = keepPlan ? state.selectedPlan : 'free';

  if (state.photoDataUrl) {
    state.biometricCaptured = true;
    state.onboardingStep = 1;
    state.selectedPlan = planBefore || 'free';
    closeDrawer();
    closeDialog();
    closeAuthDialog?.();
    setOnboardingAuthGateVisible?.(false);
    showView('onboarding');
    setStepActive(1, true);
    updateProgress();
    syncBiometricCompleteUI();
    window.CLONER_syncAppUrl?.({ onboarding: '1' });
    markOnboardingReady();
    return;
  }

  state.onboardingStep = 1;
  state.biometricCaptured = false;
  state.photoDataUrl = null;
  state.faceScanPublic = null;
  state.faceScanPrivate = null;
  state.campaignRoute = null;
  state.matchedCampaignHost = null;
  state.voiceRecorded = false;
  state.voiceSkipped = false;
  state.voiceAudioUrl = null;
  state.selectedNiche = null;
  state.personalizedNiche = null;
  state.analysisComplete = false;
  state.fragmentsReady = false;
  state.planSelected = false;
  state.contractAccepted = false;
  state.evaluationTier = null;
  state.evaluation = null;
  state.geminiAnalysis = null;
  state.selectedPlan = planBefore || 'free';
  state.fragments = [];
  state.contributionMode = false;
  state.accountId = '';
  state.activatedAt = null;
  state.accountReady = false;
  state.accountMode = null;
  state.lastSession = null;
  state.lifetimeEarnings = null;
  state.returningStats = null;
  state.avatarGradient = null;
  closeDrawer();
  closeDialog();
  closeAuthDialog?.();
  setOnboardingAuthGateVisible?.(false);

  if (state.photoDataUrl || state.biometricCaptured) {
    state.onboardingStep = 1;
    state.selectedPlan = planBefore || 'free';
    showView('onboarding');
    setStepActive(1, true);
    updateProgress();
    syncBiometricCompleteUI();
    window.CLONER_syncAppUrl?.({ onboarding: '1' });
    markOnboardingReady();
    return;
  }

  resetOnboardingUI();
  window.updateOnboardingSessionUI?.();
  window.updateContractAccountSummary?.();
  showView('onboarding');
  updateProgress();
  window.CLONER_syncAppUrl?.({ onboarding: '1' });
  markOnboardingReady();
};

function markOnboardingReady() {
  window.__onboardingReady = true;
  setBiometricStepReady(true);
}

function ensureOnboardingReadyFallback() {
  setTimeout(function () {
    if (!window.__onboardingReady) {
      markOnboardingReady();
    }
  }, 3000);
}

function startOnboarding() {
  ensureLocalCloneName();
  beginOnboardingFlow({ keepPlan: true });
}

function goHome() {
  window.location.href = window.CLONER_URLS?.landing?.() || '/';
}

function navigateToSection(sectionId) {
  if (!sectionId) return;
  closeDrawer();
  if (state.currentView !== 'landing') {
    window.location.href = window.CLONER_URLS?.landing?.(sectionId) || `/#${sectionId}`;
    return;
  }
  document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
}

function switchDashboardTab(tabId) {
  const tab = DASHBOARD_TABS[tabId];
  if (!tab) return;

  state.dashboardTab = tabId;

  document.querySelectorAll('.sidebar__link[data-tab]').forEach((link) => {
    link.classList.toggle('sidebar__link--active', link.dataset.tab === tabId);
  });

  document.querySelectorAll('.dash-mobile-nav__item[data-tab]').forEach((btn) => {
    const active = btn.dataset.tab === tabId;
    btn.classList.toggle('dash-mobile-nav__item--active', active);
    if (active) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  });

  document.querySelectorAll('.dashboard-panel').forEach((panel) => {
    const isActive = panel.id === `dash-panel-${tabId}`;
    panel.classList.toggle('dashboard-panel--active', isActive);
    panel.hidden = !isActive;
  });

  const titleEl = document.getElementById('dash-page-title');
  if (titleEl) {
    if (tabId === 'overview') {
      if (state.accountMode === 'returning') titleEl.textContent = 'Tu panel';
      else if (state.accountMode === 'new') titleEl.textContent = 'Tu panel · Día 1';
      else titleEl.textContent = tab.title;
    } else {
      titleEl.textContent = tab.title;
    }
  }

  const statusEl = document.getElementById('dash-status');
  if (statusEl) {
    if (tabId === 'overview') {
      const isFull = state.evaluationTier === 'full';
      if (state.accountMode === 'new') {
        statusEl.innerHTML = isFull
          ? '<span class="status-dot status-dot--warm"></span> Cuenta nueva · Clon en camino'
          : '<span class="status-dot status-dot--warm"></span> Cuenta nueva · Preparando tu clon';
      } else if (state.accountMode === 'returning') {
        statusEl.innerHTML = '<span class="status-dot"></span> Clon activo';
      } else {
        statusEl.innerHTML = isFull
          ? '<span class="status-dot"></span> Clon activo'
          : '<span class="status-dot"></span> Perfil conectado';
      }
    } else if (tab.status) {
      statusEl.innerHTML = `<span class="status-dot"></span> ${tab.status}`;
    }
  }

  if (tabId === 'revenue') {
    animateChart(document.querySelector('#revenue-chart-full .chart__bars'));
  }
  if (tabId === 'settings') {
    window.CLONER_DASHBOARD?.loadSettings?.();
  }

  updateBottomBanner();
  const lifetimeCard = document.getElementById('dash-lifetime-card');
  if (lifetimeCard && state.accountMode === 'returning') {
    lifetimeCard.hidden = tabId !== 'revenue';
  }
  if (tabId === 'overview') {
    window.CLONER_SPECULATIVE?.render?.();
    const plan = PRICING_PLANS.find((p) => p.id === state.selectedPlan) || { id: 'free' };
    window.CLONER_FRICTION?.render?.(plan);
  }
  const plan = PRICING_PLANS.find((p) => p.id === state.selectedPlan) || { id: 'free' };
  window.CLONER_FRICTION?.onPlanOrTabChange?.(plan);
}

function openInfoDialog(title, html) {
  const dialog = document.getElementById('info-dialog');
  if (!dialog) return;
  const titleEl = document.getElementById('info-dialog-title');
  const bodyEl = document.getElementById('info-dialog-body');
  if (titleEl) titleEl.textContent = title;
  if (bodyEl) bodyEl.innerHTML = html;
  dialog.hidden = false;
}

function closeInfoDialog() {
  const dialog = document.getElementById('info-dialog');
  if (dialog) dialog.hidden = true;
}

/** Documentos legales: página dedicada (estándar). En registro → nueva pestaña para no perder el formulario. */
function openLegalDialog(type) {
  const doc = type || 'terms';
  const url = `legal.html?doc=${encodeURIComponent(doc)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}

function closeAuthDialog() {
  window.closeAuthDialog?.();
}

function openMarketplaceDetail(index) {
  const item = MARKETPLACE_ITEMS[index];
  if (!item) return;
  openInfoDialog(item.name, `
    <p><strong>Lo que pagan las marcas:</strong> ${item.value}</p>
    <p><strong>Demanda ahora:</strong> ${item.demand}</p>
    <p><strong>Encaje con tu perfil:</strong> ${item.compat}</p>
    <p>Completa tu evaluación gratuita y descubre si calificas para este tipo de campañas.</p>
  `);
}

function viewAllPosts() {
  const posts = state.serverPosts || [];
  if (!posts.length) {
    openInfoDialog('Publicaciones', '<p class="dash-empty">No hay publicaciones registradas en este momento.</p>');
    return;
  }
  const html = `<ul class="post-list post-list--dialog">${posts.map((p) => `
    <li class="post-item">
      <div class="post-item__thumb">${p.emoji || '📄'}</div>
      <div class="post-item__info">
        <strong>${p.title}</strong>
        <span>${p.platform} · ${p.time || 'Reciente'}</span>
      </div>
    </li>
  `).join('')}</ul>`;
  openInfoDialog('Publicaciones', html);
}

function exportReport() {
  showToast('Tu informe estará listo muy pronto. Te avisamos cuando puedas descargarlo.');
}

function newCampaign() {
  ensureCampaignCloneVideo({ force: true });
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function resolveCampaignVideoUrl() {
  if (state.campaignVideoUrl) return state.campaignVideoUrl;
  const post = (state.serverPosts || []).find((p) => p.videoUrl);
  return post?.videoUrl || null;
}

function updateCampaignVideoProgress(phase, progress) {
  const pct = Math.min(100, Math.max(0, Number(progress) || 0));
  state.campaignVideoProgress = pct;
  state.campaignVideoPhase = phase || state.campaignVideoPhase;

  const phaseEl = document.getElementById('dash-campaign-video-phase');
  const fillEl = document.getElementById('dash-campaign-video-progress');
  const labelEl = document.getElementById('dash-campaign-video-progress-label');
  const barEl = document.getElementById('dash-campaign-video-progressbar');

  if (phaseEl) phaseEl.textContent = state.campaignVideoPhase || 'Generando video…';
  if (fillEl) fillEl.style.width = `${pct}%`;
  if (labelEl) labelEl.textContent = `${pct}% · suele tardar ~1 min`;
  if (barEl) barEl.setAttribute('aria-valuenow', String(pct));
}

function setCampaignVideoPanels({ loading = false, empty = false, video = false, live = false } = {}) {
  const loadingEl = document.getElementById('dash-campaign-video-loading');
  const emptyEl = document.getElementById('dash-campaign-video-empty');
  const videoEl = document.getElementById('dash-clone-video');
  const statusEl = document.getElementById('dash-campaign-video-status');
  if (loadingEl) loadingEl.hidden = !loading;
  if (emptyEl) emptyEl.hidden = !empty;
  if (videoEl) videoEl.hidden = !video;
  if (statusEl) statusEl.hidden = !live;
}

function renderActiveCampaignVideo(videoUrl) {
  const card = document.getElementById('dash-clone-video-card');
  const section = document.getElementById('dash-active-campaign');
  const video = document.getElementById('dash-clone-video');
  if (!section || !card) return;

  const hasClone = state.userHasClone && state.accountMode !== 'pending_onboarding';
  if (!hasClone) {
    card.hidden = true;
    return;
  }

  card.hidden = false;
  section.hidden = false;
  const url = videoUrl || resolveCampaignVideoUrl();
  const awaitingUrl = state.campaignVideoProgress >= 100
    || state.campaignVideoPhase === '¡Listo!'
    || Boolean(state.campaignVideoJobId);
  const showLoading = state.campaignVideoGenerating || (awaitingUrl && !url);

  if (showLoading) {
    setCampaignVideoPanels({ loading: true, empty: false, video: false, live: false });
    updateCampaignVideoProgress(
      state.campaignVideoPhase || 'Preparando tu clon…',
      state.campaignVideoProgress || 5,
    );
    return;
  }

  if (!url) {
    setCampaignVideoPanels({ loading: false, empty: true, video: false, live: false });
    return;
  }

  setCampaignVideoPanels({ loading: false, empty: false, video: true, live: true });
  if (video) {
    const src = url.includes('?') ? url : `${url}?v=${Date.now()}`;
    if (video.getAttribute('src') !== src) {
      video.src = src;
      video.load();
    }
  }
}

async function viewCloneVideo() {
  if (!state.loggedIn) {
    await window.ensureClonerSession?.();
  }
  if (state.currentView !== 'dashboard') {
    await enterPlatformDashboard();
  } else {
    switchDashboardTab('overview');
    const plan = PRICING_PLANS.find((p) => p.id === state.selectedPlan) || { id: 'free', name: 'Free' };
    populateDashboard(resolveNiche(), plan);
  }

  renderActiveCampaignVideo();
  const card = document.getElementById('dash-clone-video-card');
  card?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  if (!resolveCampaignVideoUrl() && !state.campaignVideoGenerating) {
    ensureCampaignCloneVideo();
  }
}

async function pollCampaignVideoJob(api, jobId) {
  const maxAttempts = 120;
  for (let i = 0; i < maxAttempts; i += 1) {
    if (!state.campaignVideoGenerating || state.campaignVideoJobId !== jobId) {
      return null;
    }

    const status = await api.getCampaignVideoStatus(jobId);
    updateCampaignVideoProgress(status.phase, status.progress);
    renderActiveCampaignVideo();

    if (status.status === 'ready' && status.videoUrl) {
      state.campaignVideoGenerating = false;
      renderActiveCampaignVideo(status.videoUrl);
      return status;
    }
    if (status.status === 'failed') {
      throw new Error(status.error || 'No se pudo generar el video del clon');
    }

    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  throw new Error('La generación del video tardó demasiado. Intenta de nuevo.');
}

async function ensureCampaignCloneVideo(options = {}) {
  if (state.campaignVideoGenerating) return;

  const existing = resolveCampaignVideoUrl();
  if (existing && !options.force) {
    state.campaignVideoUrl = existing;
    renderActiveCampaignVideo(existing);
    return;
  }

  const api = window.CLONER_API;
  if (!api || !window.CLONER_hasAuth?.() || !state.userHasClone) return;

  state.campaignVideoGenerating = true;
  state.campaignVideoProgress = 5;
  state.campaignVideoPhase = 'Preparando tu clon…';
  renderActiveCampaignVideo();

  try {
    const payload = {};
    if (options.force) payload.force = true;
    if (state.photoDataUrl?.startsWith('data:image')) {
      payload.photoDataUrl = state.photoDataUrl;
    }
    if (state.voiceBlob) {
      payload.audioDataUrl = await blobToDataUrl(state.voiceBlob);
    }

    const started = await api.generateCampaignVideo(payload);

    if (started.status === 'ready' && started.videoUrl) {
      state.campaignVideoUrl = started.videoUrl;
      state.campaignVideoGenerating = false;
      updateCampaignVideoProgress('¡Listo!', 100);
      await refreshDashboardFromAPI();
      const plan = PRICING_PLANS.find((p) => p.id === state.selectedPlan);
      populateDashboard(resolveNiche(), plan);
      renderActiveCampaignVideo(started.videoUrl);
      showToast('¡Tu reel de campaña está listo!');
      return;
    }

    const jobId = started.jobId;
    if (!jobId) throw new Error('No se recibió el trabajo de generación');

    state.campaignVideoJobId = jobId;
    updateCampaignVideoProgress(started.phase || 'En cola…', started.progress || 10);

    const result = await pollCampaignVideoJob(api, jobId);
    state.campaignVideoUrl = result.videoUrl;
    state.campaignVideoGenerating = false;
    state.campaignVideoJobId = null;

    await refreshDashboardFromAPI();
    const plan = PRICING_PLANS.find((p) => p.id === state.selectedPlan);
    populateDashboard(resolveNiche(), plan);
    renderActiveCampaignVideo(result.videoUrl);
    showToast('¡Tu reel de campaña está listo!');
  } catch (err) {
    console.warn('generateCampaignVideo:', err);
    showToast(err.message || 'No se pudo generar el video del clon');
    renderActiveCampaignVideo();
  } finally {
    state.campaignVideoGenerating = false;
    state.campaignVideoJobId = null;
    if (state.campaignVideoUrl || resolveCampaignVideoUrl()) {
      state.campaignVideoProgress = 100;
      state.campaignVideoPhase = '¡Listo!';
    } else {
      state.campaignVideoProgress = 0;
      state.campaignVideoPhase = '';
    }
    renderActiveCampaignVideo(state.campaignVideoUrl || resolveCampaignVideoUrl());
  }
}

// --- Events ---
function bindEvents() {
  document.addEventListener('click', (e) => {
    const actionEl = e.target.closest('[data-action]');
    const action = actionEl?.dataset.action;
    if (!action) return;

    switch (action) {
      case 'start-onboarding':
        window.closeUserMenu?.();
        startOnboarding();
        break;
      case 'home': e.preventDefault(); goHome(); break;
      case 'scroll-how':
        e.preventDefault();
        navigateToSection('como-funciona');
        break;
      case 'scroll-plans':
        e.preventDefault();
        navigateToSection('planes');
        break;
      case 'nav-section':
        e.preventDefault();
        navigateToSection(actionEl.getAttribute('href')?.slice(1));
        break;
      case 'continue-step-1':
        e.preventDefault();
        window.CLONER_continueStep1?.(e);
        break;
      case 'next-step': nextStep(); break;
      case 'continue-step-2':
        e.preventDefault();
        window.CLONER_continueStep2?.(e);
        break;
      case 'skip-voice':
        e.preventDefault();
        e.stopPropagation();
        window.CLONER_skipVoice?.(e);
        break;
      case 'contribute-traits': contributeTraits(); break;
      case 'finish-onboarding': finishOnboarding(); break;
      case 'enter-dashboard': enterDashboard(); break;
      case 'view-clone-video': viewCloneVideo(); break;
      case 'generate-clone-video': ensureCampaignCloneVideo(); break;
      case 'dismiss-welcome':
        e.preventDefault();
        e.stopPropagation();
        dismissWelcomeBanner();
        break;
      case 'view-evaluation': viewEvaluation(); break;
      case 'open-auth':
        e.preventDefault();
        window.openAuthDialog?.(actionEl.dataset.authTab || 'signup');
        break;
      case 'close-auth': window.closeAuthDialog?.(); break;
      case 'auth-tab':
        e.preventDefault();
        window.switchAuthTab?.(actionEl.dataset.tab);
        break;
      case 'submit-signup': window.submitSignup?.(); break;
      case 'submit-login': window.submitLoginAuth?.(); break;
      case 'submit-forgot': window.submitForgotPassword?.(); break;
      case 'forgot-password':
        e.preventDefault();
        window.switchAuthTab?.('forgot');
        break;
      case 'logout':
        window.closeUserMenu?.();
        window.logoutUser?.();
        break;
      case 'toggle-user-menu':
        e.preventDefault();
        e.stopPropagation();
        {
          const menu = document.getElementById('user-menu');
          if (menu?.hasAttribute('hidden')) window.openUserMenu?.();
          else window.closeUserMenu?.();
        }
        break;
      case 'go-dashboard':
        window.closeUserMenu?.();
        closeDrawer();
        window.goDashboard?.();
        break;
      case 'toggle-menu': openDrawer(); break;
      case 'close-drawer': closeDrawer(); break;
      case 'close-dialog': closeDialog(); break;
      case 'close-info': closeInfoDialog(); break;
      case 'dismiss-api-banner':
        document.getElementById('api-offline-banner')?.setAttribute('hidden', '');
        break;
      case 'legal':
        e.preventDefault();
        openLegalDialog(actionEl.dataset.legal || 'terms');
        break;
      case 'dashboard-tab':
        e.preventDefault();
        switchDashboardTab(actionEl.dataset.tab);
        break;
      case 'export-report': exportReport(); break;
      case 'new-campaign': newCampaign(); break;
      case 'view-all-posts':
        e.preventDefault();
        viewAllPosts();
        break;
      case 'marketplace-detail':
        openMarketplaceDetail(Number(actionEl.dataset.marketIndex));
        break;
      case 'upgrade-blocked':
        e.preventDefault();
        window.CLONER_FRICTION?.handleBlockedClick?.(actionEl);
        break;
      case 'close-upgrade':
        window.CLONER_FRICTION?.closeUpgradeModal?.();
        break;
      case 'activate-creator':
        window.CLONER_FRICTION?.activateCreator?.();
        break;
      case 'keep-clone-active':
        window.CLONER_FRICTION?.dismissPauseBanner?.();
        break;
      case 'view-alara-profile':
        window.CLONER_SPECULATIVE?.openAlaraModal?.();
        break;
      case 'close-alara':
        window.CLONER_SPECULATIVE?.closeAlaraModal?.();
        break;
    }
  });

  document.querySelectorAll('#main-nav a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      if (state.currentView !== 'landing') {
        e.preventDefault();
        navigateToSection(link.getAttribute('href').slice(1));
      }
    });
  });

  document.getElementById('biometric-file-input')?.addEventListener('change', handleBiometricFileUpload);

  // Voice recorder (micrófono real)
  document.getElementById('record-btn')?.addEventListener('click', () => toggleRecording());
  document.getElementById('voice-retry-btn')?.addEventListener('click', resetVoiceRecording);
  document.getElementById('voice-play-btn')?.addEventListener('click', playVoiceRecording);
  document.getElementById('voice-playback')?.addEventListener('error', () => {
    showToast('Prueba el botón Reproducir grabación');
  });

  // Contract
  document.getElementById('contract-checkbox')?.addEventListener('change', (e) => {
    state.contractAccepted = e.target.checked;
    document.getElementById('btn-step-7').disabled = !e.target.checked;
  });
}

function renderPricing() {
  const grid = document.getElementById('pricing-grid');
  if (!grid) return;
  grid.innerHTML = PRICING_PLANS.map((p) => planCardHTML(p)).join('');
  grid.querySelectorAll('.plan-tile, .plan-card').forEach((card) => {
    card.classList.add('animate-on-scroll');
    card.addEventListener('click', () => openPlanDialog(card.dataset.planId));
  });
  observeElements(grid.querySelectorAll('.animate-on-scroll'));
}

function renderOnboardingPlans() {
  const grid = document.getElementById('onboarding-plans');
  if (!grid || !PRICING_PLANS.length) return;
  grid.innerHTML = PRICING_PLANS.map((p) => planCardHTML(p, true)).join('');
  const cards = grid.querySelectorAll('.plan-tile, .plan-card');
  cards.forEach((card) => {
    card.classList.add('visible');
    card.addEventListener('click', () => selectPlan(card.dataset.planId));
  });
  observeElements(cards);
  selectPlan(state.selectedPlan || 'free');
}

function planCardHTML(plan, selectable = false) {
  if (window.CLONER_PLAN_CARDS?.tileHTML) {
    return window.CLONER_PLAN_CARDS.tileHTML(plan, {
      selectable,
      selected: state.selectedPlan === plan.id,
      showCta: !selectable,
      featuredBadge: 'Popular',
    });
  }
  const selected = state.selectedPlan === plan.id ? ' plan-tile--selected' : '';
  const features = (plan.features || [])
    .map((f) => `<li><span>${f}</span></li>`)
    .join('');
  return `
    <article class="plan-tile${selected}" data-plan-id="${plan.id}" role="button" tabindex="0">
      <div class="plan-tile__body">
        <h3>${plan.name}</h3>
        <div class="plan-tile__price">${plan.price}<span>${plan.period || ''}</span></div>
        <ul class="plan-tile__features">${features}</ul>
      </div>
    </article>
  `;
}

function renderMarketplace() {
  const grid = document.getElementById('marketplace-grid');
  if (!grid) return;
  grid.innerHTML = MARKETPLACE_ITEMS.slice(0, 4).map((m, i) => `
    <article class="market-card glass animate-on-scroll" data-action="marketplace-detail" data-market-index="${i}" role="button" tabindex="0">
      <h3 class="market-card__name">${m.name}</h3>
      <div class="market-card__row"><span>Valor estimado</span><strong>${m.value}</strong></div>
      <div class="market-card__row"><span>Demanda actual</span><strong>${m.demand}</strong></div>
      <div class="market-card__row"><span>Compatibilidad IA</span><strong>${m.compat}</strong></div>
    </article>
  `).join('');
  observeElements(grid.querySelectorAll('.animate-on-scroll'));
}

function selectPlan(planId) {
  state.selectedPlan = planId;
  state.planSelected = true;
  document.querySelectorAll('#onboarding-plans .plan-tile, #onboarding-plans .plan-card').forEach((c) => {
    c.classList.toggle('plan-tile--selected', c.dataset.planId === planId);
    c.classList.toggle('selected', c.dataset.planId === planId);
  });
  const btn = document.getElementById('btn-step-6');
  if (btn) btn.disabled = false;
  if (planId === 'enterprise') {
    showToast('Plan Enterprise: un asesor te contactará tras activar tu participación.');
  }
}

function openPlanDialog(planId) {
  const plan = PRICING_PLANS.find((p) => p.id === planId);
  if (!plan) return;
  state.selectedPlan = planId;
  const dialog = document.getElementById('plan-dialog');
  if (!dialog) return;
  const planTitleEl = document.getElementById('plan-dialog-title');
  const planBodyEl = document.getElementById('plan-dialog-body');
  if (planTitleEl) planTitleEl.textContent = plan.name;
  if (planBodyEl) {
    planBodyEl.textContent =
      `${plan.price}${plan.period} · Ingresos estimados: ${plan.yield}. ${plan.features.join('. ')}.`;
  }
  dialog.hidden = false;
}

function closeDialog() {
  const dialog = document.getElementById('plan-dialog');
  if (dialog) dialog.hidden = true;
}

function openDrawer() {
  document.getElementById('drawer-scrim')?.removeAttribute('hidden');
  document.getElementById('nav-drawer')?.classList.add('open');
  document.body.classList.add('drawer-open');
  requestAnimationFrame(() => document.getElementById('drawer-scrim')?.classList.add('open'));
}

function closeDrawer() {
  document.getElementById('drawer-scrim')?.classList.remove('open');
  document.getElementById('nav-drawer')?.classList.remove('open');
  document.body.classList.remove('drawer-open');
  setTimeout(() => document.getElementById('drawer-scrim')?.setAttribute('hidden', ''), 300);
}

// --- Success Cases ---
function renderSuccessCases() {
  const grid = document.getElementById('cases-grid');
  if (!grid) return;

  const casePortraits = [
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=160&h=160&q=80',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&h=160&q=80',
    'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=160&h=160&q=80',
  ];
  grid.innerHTML = SUCCESS_CASES.map((c, i) => `
    <article class="case-card glass animate-on-scroll">
      <div class="case-card__avatar">
        <img src="${c.avatarUrl || casePortraits[i % casePortraits.length]}" alt="" loading="lazy" decoding="async" width="56" height="56" />
      </div>
      <h3>${c.name}</h3>
      <p class="case-card__niche">${c.niche}</p>
      <div class="case-card__stats">
        <div class="case-stat"><span>Seguidores</span><strong>${c.followers}</strong></div>
        <div class="case-stat"><span>Ingresos/mes (CLP)</span><strong>${c.revenue}</strong></div>
        <div class="case-stat case-stat--muted"><span>Fuente</span><span>${c.revenueNote}</span></div>
      </div>
    </article>
  `).join('');

  observeElements(grid.querySelectorAll('.animate-on-scroll'));
}

// --- Particles ---
function initParticles() {
  const container = document.getElementById('particles');
  if (!container) return;

  for (let i = 0; i < 24; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    p.style.left = `${Math.random() * 100}%`;
    p.style.top = `${Math.random() * 100}%`;
    p.style.animationDelay = `${Math.random() * 4}s`;
    p.style.animationDuration = `${3 + Math.random() * 3}s`;
    if (Math.random() > 0.5) p.style.background = '#8A6CFF';
    container.appendChild(p);
  }
}

// --- Scroll animations ---
function initScrollAnimations() {
  observeElements(document.querySelectorAll('.animate-on-scroll'));
}

function observeElements(elements) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

  elements.forEach(el => observer.observe(el));
}

// --- Biometric Face ID scan ---
function ensureMediaDevices() {
  if (!navigator.mediaDevices) {
    navigator.mediaDevices = {};
  }
  if (!navigator.mediaDevices.getUserMedia) {
    navigator.mediaDevices.getUserMedia = function (constraints) {
      return requestUserMedia(constraints);
    };
  }
}

function requestUserMedia(constraints) {
  if (navigator.mediaDevices?.getUserMedia) {
    return navigator.mediaDevices.getUserMedia(constraints);
  }
  const legacy =
    navigator.getUserMedia ||
    navigator.webkitGetUserMedia ||
    navigator.mozGetUserMedia;
  if (legacy) {
    return new Promise((resolve, reject) => {
      legacy.call(navigator, constraints, resolve, reject);
    });
  }
  return Promise.reject(new Error('getUserMedia no disponible en este navegador'));
}

function isCameraEnvironmentReady() {
  ensureMediaDevices();
  if (!window.isSecureContext) {
    return {
      ok: false,
      message: 'La cámara solo funciona en http://localhost:5173 o https. No abras el HTML directamente desde el disco.',
    };
  }
  if (!navigator.mediaDevices?.getUserMedia && !navigator.getUserMedia && !navigator.webkitGetUserMedia) {
    return {
      ok: false,
      message: 'Tu navegador no soporta acceso a la cámara. Prueba Chrome o Edge.',
    };
  }
  return { ok: true };
}

function cameraErrorMessage(err) {
  const name = err?.name || '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'Permiso de cámara denegado. Actívalo en la configuración del navegador y recarga la página.';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'No se detectó ninguna cámara en este dispositivo. Usa «Subir fotografía» como alternativa.';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'La cámara está en uso por otra aplicación (Zoom, Teams, etc.). Ciérrala e inténtalo de nuevo.';
  }
  if (name === 'OverconstrainedError' || name === 'ConstraintNotSatisfiedError') {
    return 'No se pudo iniciar la cámara con la configuración solicitada. Inténtalo de nuevo.';
  }
  if (name === 'SecurityError') {
    return 'El navegador bloqueó la cámara por seguridad. Abre la app en http://localhost:5173/app';
  }
  return err?.message || 'No se pudo acceder a la cámara. Usa «Subir fotografía» como alternativa.';
}

async function requestCameraStream() {
  const attempts = [
    { video: true, audio: false },
    { video: { facingMode: 'user' }, audio: false },
    {
      video: {
        facingMode: 'user',
        width: { ideal: 1280, min: 320 },
        height: { ideal: 720, min: 240 },
      },
      audio: false,
    },
  ];

  let lastError = null;
  for (const constraints of attempts) {
    try {
      return await requestUserMedia(constraints);
    } catch (err) {
      lastError = err;
      if (err?.name === 'NotAllowedError' || err?.name === 'SecurityError') throw err;
    }
  }
  throw lastError || new Error('No se pudo abrir la cámara');
}

function hideBiometricCameraStage() {
  const stage = document.getElementById('biometric-camera-stage');
  const video = document.getElementById('biometric-video');
  if (stage) {
    stage.hidden = true;
    stage.setAttribute('hidden', '');
  }
  if (video) {
    video.hidden = true;
    video.style.display = 'none';
  }
  document.getElementById('biometric-scan')?.classList.remove('camera-live');
}

function buildBrowserMinimalProfile() {
  const api = window.CLONER_FACE_SCAN;
  if (api?.buildBrowserMinimalProfile) return api.buildBrowserMinimalProfile();
  return {
    symmetry: 0.45,
    clarity: 0.42,
    framing: 0.48,
    lighting: 0.44,
    sharpness: 0.4,
    skinRatio: 0.16,
    meanLuminance: 105,
    campaignFit: 0.4,
    source: 'browser_minimal',
  };
}

function syncBiometricViewport() {
  const video = document.getElementById('biometric-video');
  if (video?.srcObject && video.videoWidth) {
    applyVideoFraming(video);
  }
}

function initBiometricViewportSync() {
  if (biometricResizeBound || !document.getElementById('biometric-scan')) return;
  biometricResizeBound = true;
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(syncBiometricViewport, 120);
  });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(syncBiometricViewport, 120);
    });
  }
}

function initCameraEnvironmentHint() {
  const statusText = document.getElementById('biometric-status-text');
  const startBtn = document.getElementById('btn-start-scan');
  if (!statusText || !startBtn) return;

  const env = window.CLONER_CAMERA?.checkEnvironment?.() || isCameraEnvironmentReady();
  if (!env.ok) {
    statusText.textContent = env.message;
    return;
  }

  if (location.protocol === 'http:' && !/localhost|127\.0\.0\.1/.test(location.hostname)) {
    statusText.textContent = 'Para usar la cámara, abre la app en http://localhost:5173/app';
  }
}

async function waitForVideoReady(video, timeoutMs = 12000) {
  if (!video) return false;

  const tryPlay = async () => {
  try {
    await video.play();
  } catch {
      /* reintento tras interacción del usuario */
    }
  };

  if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
    await tryPlay();
    return true;
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      video.removeEventListener('loadedmetadata', onMeta);
      video.removeEventListener('loadeddata', onMeta);
      resolve(ok);
    };

    const onMeta = async () => {
      await tryPlay();
      if (video.videoWidth > 0 && video.videoHeight > 0) finish(true);
    };

    video.addEventListener('loadedmetadata', onMeta);
    video.addEventListener('loadeddata', onMeta);

    const timer = setTimeout(() => {
      finish(video.videoWidth > 0 && video.videoHeight > 0);
    }, timeoutMs);

    tryPlay().then(onMeta);
  });
}

function resetBiometricScanUIAfterError(options = {}) {
  const {
    message = 'Pulsa el botón para abrir la cámara',
    showIdle = true,
  } = options;

  biometricScanning = false;
  stopBiometricStream();
  hideBiometricCameraStage();

  const container = document.getElementById('biometric-scan');
  const idle = document.getElementById('biometric-idle');
  const statusText = document.getElementById('biometric-status-text');
  const startBtn = document.getElementById('btn-start-scan');

  container?.classList.remove('scanning', 'camera-live', 'complete', 'from-camera', 'from-upload');
  document.getElementById('biometric-success')?.setAttribute('hidden', '');
  if (showIdle) idle?.classList.remove('hidden');
  if (statusText) statusText.textContent = message;
  if (startBtn) {
    startBtn.hidden = false;
    startBtn.disabled = false;
    startBtn.classList.remove('scanning');
    startBtn.textContent = 'Abrir cámara';
  }
}

function applyVideoFraming(video) {
  if (!video.videoWidth || !video.videoHeight) return;
  const ratio = video.videoWidth / video.videoHeight;
  // Rostro más arriba en cámara ancha; centrar en vertical para selfie
  if (ratio > 1.2) {
    video.style.objectPosition = 'center 22%';
  } else if (ratio < 0.85) {
    video.style.objectPosition = 'center 30%';
  } else {
    video.style.objectPosition = 'center 26%';
  }
}

function captureBiometricPhoto(video, canvas) {
  if (!video?.videoWidth || !video?.videoHeight || !canvas) return null;

  const vw = video.videoWidth;
  const vh = video.videoHeight;
  const cropW = Math.round(vw * 0.72);
  const cropH = Math.round(vh * 0.86);
  const sx = Math.max(0, Math.round((vw - cropW) / 2));
  const sy = Math.max(0, Math.round(vh * 0.06));

  canvas.width = cropW;
  canvas.height = cropH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.drawImage(video, sx, sy, cropW, cropH, 0, 0, cropW, cropH);

  try {
  return canvas.toDataURL('image/jpeg', 0.88);
  } catch {
    return null;
  }
}

function showBiometricCameraStage(useSimulated = false) {
  const stage = document.getElementById('biometric-camera-stage');
  const video = document.getElementById('biometric-video');
  const preview = document.getElementById('biometric-preview');
  if (!stage) return;

  stage.removeAttribute('hidden');
  stage.hidden = false;
  if (preview) {
    preview.hidden = true;
    preview.style.display = 'none';
  }
  if (video) {
    video.removeAttribute('hidden');
    video.hidden = false;
    video.style.display = 'block';
    video.style.visibility = 'visible';
    video.style.opacity = '1';
  }

  if (useSimulated) {
    stage.classList.add('biometric-scan__simulated-wrap');
    if (!stage.querySelector('.biometric-scan__simulated')) {
      const sim = document.createElement('div');
      sim.className = 'biometric-scan__simulated';
      stage.prepend(sim);
    }
    if (video) video.hidden = true;
  } else {
    stage.classList.remove('biometric-scan__simulated-wrap');
    stage.querySelector('.biometric-scan__simulated')?.remove();
  }
}

async function startBiometricScan() {
  if (typeof window.CLONER_openCamera === 'function') {
    return window.CLONER_openCamera();
  }
  showToast('Módulo de cámara no cargado. Recarga la página (F5).');
}

window.startBiometricScan = startBiometricScan;

function canLeaveStep1() {
  return Boolean(state.biometricCaptured || state.photoDataUrl);
}


function setBiometricStepReady(ready) {
  const startBtn = document.getElementById('btn-start-scan');
  const statusText = document.getElementById('biometric-status-text');
  if (!startBtn) return;
  if (ready) {
    startBtn.disabled = false;
    startBtn.removeAttribute('aria-busy');
    if (statusText && !state.photoDataUrl) {
      statusText.textContent = 'Pulsa el botón para abrir la cámara';
    }
  } else {
    startBtn.disabled = true;
    startBtn.setAttribute('aria-busy', 'true');
    if (statusText) statusText.textContent = 'Preparando sesión…';
  }
}

function syncBiometricCompleteUI() {
  const container = document.getElementById('biometric-scan');
  const statusText = document.getElementById('biometric-status-text');
  const badge = document.getElementById('biometric-badge');
  const metrics = document.getElementById('biometric-metrics');
  const success = document.getElementById('biometric-success');
  const idle = document.getElementById('biometric-idle');

  container?.classList.remove('scanning', 'camera-live');
  container?.classList.add('complete');
  idle?.classList.add('hidden');
  if (success) success.hidden = false;
  if (badge) badge.textContent = 'Foto guardada';
  if (statusText) statusText.textContent = '¡Foto guardada! Pulsa Continuar para seguir.';
  if (metrics) metrics.hidden = false;

  if (state.photoDataUrl) {
    freezeBiometricPreview(state.photoDataUrl);
  }
  enableStep1Continue();
}

function freezeBiometricPreview(dataUrl) {
  const stage = document.getElementById('biometric-camera-stage');
  const video = document.getElementById('biometric-video');
  const preview = document.getElementById('biometric-preview');
  const idle = document.getElementById('biometric-idle');
  if (stage) {
    stage.removeAttribute('hidden');
    stage.hidden = false;
    stage.style.display = 'block';
  }
  if (idle) idle.classList.add('hidden');
  if (preview && dataUrl) {
    preview.src = dataUrl;
    preview.removeAttribute('hidden');
    preview.hidden = false;
    preview.style.cssText = 'display:block;visibility:visible;opacity:1;position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:1;';
  }
  if (video) {
    video.hidden = true;
    video.style.display = 'none';
  }
}

function enableStep1Continue() {
  state.biometricCaptured = true;
  biometricScanning = false;

  const continueBtn = document.getElementById('btn-step-1');
  const startBtn = document.getElementById('btn-start-scan');
  const statusText = document.getElementById('biometric-status-text');

  if (startBtn) {
    startBtn.style.display = 'none';
    startBtn.hidden = true;
    startBtn.disabled = false;
    startBtn.classList.remove('scanning');
  }
  if (continueBtn) {
    continueBtn.hidden = false;
    continueBtn.disabled = false;
    continueBtn.removeAttribute('hidden');
    continueBtn.removeAttribute('disabled');
    continueBtn.classList.add('is-visible');
    continueBtn.style.display = 'flex';
    continueBtn.onclick = function (ev) {
      window.CLONER_continueStep1?.(ev);
      return false;
    };
  }
  if (statusText && state.photoDataUrl) {
    statusText.textContent = '¡Foto guardada! Pulsa Continuar para seguir.';
  }
}

window.enableStep1Continue = enableStep1Continue;
window.markOnboardingReady = markOnboardingReady;
window.syncBiometricCompleteUI = syncBiometricCompleteUI;

window.CLONER_onBiometricCaptured = function CLONER_onBiometricCaptured(detail = {}) {
  const { photoDataUrl, analysis } = detail;
  if (!photoDataUrl) return;

  state.photoDataUrl = photoDataUrl;
  state.biometricCaptured = true;
  biometricScanning = false;

  if (analysis && window.CLONER_FACE_SCAN) {
    state.faceScanPublic = analysis.public;
    state.faceScanPrivate = analysis.private;
    assignCampaignRouteFromBiometrics();
  }

  syncBiometricCompleteUI();
  showToast('¡Foto guardada! Pulsa Continuar.');

  setTimeout(function () {
    runFaceppAnalysis();
  }, 0);
};

async function finalizeBiometricCapture(finalAnalysis, options = {}) {
  const { fromCamera = true } = options;
  const container = document.getElementById('biometric-scan');
  const faceApi = window.CLONER_FACE_SCAN;
  const statusText = document.getElementById('biometric-status-text');
  const guideHint = document.getElementById('biometric-guide-hint');
  const metrics = document.getElementById('biometric-metrics');

  try {
    if (faceApi && finalAnalysis) {
    state.faceScanPublic = finalAnalysis.public;
    state.faceScanPrivate = finalAnalysis.private;
    assignCampaignRouteFromBiometrics();
  }

  container?.classList.remove('scanning');
  container?.classList.add('complete');

    const success = document.getElementById('biometric-success');
    if (success) success.hidden = false;

    const badge = document.getElementById('biometric-badge');
    if (badge) badge.textContent = 'Foto guardada';

  const pub = state.faceScanPublic || { points: '68', depth: '0.94', confidence: '97.0' };
    if (metrics) metrics.hidden = false;
  animateBiometricMetric('metric-points', pub.points, '');
  animateBiometricMetric('metric-depth', pub.depth, '');
  animateBiometricMetric('metric-confidence', pub.confidence, '%');

    if (statusText) {
      statusText.textContent = fromCamera
        ? '¡Perfecto! Tu rostro quedó registrado'
        : 'Fotografía cargada correctamente';
    }
  if (guideHint) guideHint.textContent = '';

    if (!state.photoDataUrl) return;

  window.updateOnboardingSessionUI?.();
  window.updateHeaderAuthUI?.();
  window.updateContractAccountSummary?.();

    showToast(fromCamera ? '¡Listo! Tu rostro quedó registrado' : 'Fotografía lista para análisis');
    runFaceppAnalysis();
  } finally {
    if (state.photoDataUrl) {
      enableStep1Continue();
    } else {
      biometricScanning = false;
    }
  }
}

async function handleBiometricFileUpload(event) {
  const input = event.target;
  const file = input.files?.[0];
  if (!file) return;

  if (!file.type.startsWith('image/')) {
    showToast('Selecciona una imagen JPG, PNG o WebP');
    input.value = '';
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    showToast('La imagen no puede superar 5 MB');
    input.value = '';
    return;
  }
  if (biometricScanning) return;
  if (biometricStream) {
    stopBiometricStream();
    hideBiometricCameraStage();
  }

  biometricScanning = true;
  const container = document.getElementById('biometric-scan');
  const idle = document.getElementById('biometric-idle');
  const statusText = document.getElementById('biometric-status-text');
  const startBtn = document.getElementById('btn-start-scan');

  container?.classList.add('scanning');
  idle?.classList.add('hidden');
  container?.classList.remove('from-camera', 'from-upload');
  if (startBtn) startBtn.disabled = true;
  if (statusText) statusText.textContent = 'Procesando fotografía…';

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const dataUrl = reader.result;
      if (typeof dataUrl !== 'string') throw new Error('No se pudo leer la imagen');
      freezeBiometricPreview(dataUrl);
      container?.classList.add('complete', 'from-upload');
      container?.classList.remove('from-camera', 'scanning');
      const analysis = window.CLONER_FACE_SCAN?.fallbackAnalysis?.('capture') || null;
      window.CLONER_onBiometricCaptured?.({ photoDataUrl: dataUrl, analysis });
    } catch (err) {
      console.warn('Subida biométrica:', err);
      showToast('No se pudo procesar la imagen');
      biometricScanning = false;
      container?.classList.remove('scanning');
      idle?.classList.remove('hidden');
      if (startBtn) startBtn.disabled = false;
      if (statusText) statusText.textContent = 'Pulsa el botón para abrir la cámara';
    } finally {
      input.value = '';
    }
  };
  reader.onerror = () => {
    showToast('Error al leer el archivo');
    biometricScanning = false;
    container?.classList.remove('scanning');
    idle?.classList.remove('hidden');
    if (startBtn) startBtn.disabled = false;
    input.value = '';
  };
  reader.readAsDataURL(file);
}

async function runFaceppAnalysis() {
  if (!state.photoDataUrl) return;

  state.faceppLoading = true;
  state.faceppError = null;
  renderFaceppPanel();

  try {
    if (!window.CLONER_hasAuth?.()) {
      await window.ensureClonerSession?.();
    }
    const api = window.CLONER_API;
    if (!api?.analyzeFace) throw new Error('API no disponible');
    const result = await api.analyzeFace({ photoDataUrl: state.photoDataUrl });
    console.log('response.data', result);
    state.faceppAttributes = result.attributes || null;
    state.faceppSpeculation = result.speculation || null;
    state.faceppError = null;

    if (result.speculation?.nicho_recomendado) {
      applyFaceppSession(result.speculation);
    }
    if (state.onboardingStep >= 3) {
      renderCampaignRouteResult();
      const btn3 = document.getElementById('btn-step-3');
      if (btn3 && state.matchedCampaignHost) btn3.disabled = false;
    }
  } catch (err) {
    console.error('error.response?.data', err.response?.data);
    console.error('Face++ error completo:', err);
    const detail = err.response?.data;
    if (detail) {
      const parts = [];
      if (detail.error) parts.push(String(detail.error));
      if (detail.facepp) parts.push(`Face++ API:\n${JSON.stringify(detail.facepp, null, 2)}`);
      else if (!detail.error) parts.push(JSON.stringify(detail, null, 2));
      state.faceppError = parts.join('\n\n') || err?.message || String(err);
    } else {
      state.faceppError = err?.message || String(err);
    }
    state.faceppAttributes = null;
    state.faceppSpeculation = null;
  } finally {
    state.faceppLoading = false;
    renderFaceppPanel();
  }
}

function mapFaceppNiche(nicho) {
  return mapFaceppToVertical(nicho);
}

function resetFaceppPanel() {
  state.faceppAttributes = null;
  state.faceppSpeculation = null;
  state.faceppLoading = false;
  state.faceppError = null;
  renderFaceppPanel();
}

function renderFaceppPanel() {
  const loader = document.getElementById('facepp-loader');
  const error = document.getElementById('facepp-error');
  const results = document.getElementById('facepp-results');
  const errorMsg = document.getElementById('facepp-error-msg');

  if (!loader || !error || !results) return;

  const showLoader = state.faceppLoading;
  const showError = !state.faceppLoading && Boolean(state.faceppError);
  const showResults = !state.faceppLoading && !state.faceppError && Boolean(state.faceppAttributes);

  loader.hidden = !showLoader;
  error.hidden = !showError;
  results.hidden = !showResults;

  if (showError && errorMsg) errorMsg.textContent = state.faceppError;

  if (!showResults) return;

  const attrs = state.faceppAttributes;
  const spec = state.faceppSpeculation;

  const set = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value ?? '—';
  };

  set('facepp-age', `${attrs.age} años`);
  set('facepp-gender', attrs.gender);
  set('facepp-emotion', `${attrs.emotion} (${attrs.emotionConfidence}%)`);
  set('facepp-smile', `${attrs.smile}/100`);
  set('facepp-beauty', `${attrs.beauty}/100`);

  if (spec) {
    const fp = spec.nicho_fingerprint ? ` · ${spec.nicho_fingerprint}` : '';
    set('facepp-spec-badge', `Índice global · ${spec.score_global}/100${fp}`);
    set('facepp-nicho', spec.nicho_recomendado);
    set('facepp-audiencia', spec.audiencia_objetivo);
    set('facepp-monetizacion', `${spec.potencial_monetizacion} · ${spec.potencial_monetizacion_score}/100`);
    set('facepp-viralidad', `${spec.nivel_viralidad} · ${spec.nivel_viralidad_score}/100`);
    set('facepp-personalidad', spec.personalidad_clon);
    set('facepp-spec-system', `${spec.sistema} · ${new Date(spec.timestamp).toLocaleString('es-CL')}`);
  }
}

function animateBiometricMetric(id, finalValue, suffix) {
  const el = document.getElementById(id);
  if (!el) return;
  if (suffix === '%') {
    let n = 0;
    const target = parseFloat(finalValue);
    const interval = setInterval(() => {
      n += 2;
      if (n >= target) { n = target; clearInterval(interval); }
      el.textContent = n.toFixed(1) + '%';
    }, 30);
  } else if (finalValue.includes('.')) {
    el.textContent = finalValue;
  } else {
    let n = 0;
    const target = parseInt(finalValue, 10);
    const interval = setInterval(() => {
      n += 2;
      if (n >= target) { n = target; clearInterval(interval); }
      el.textContent = String(n);
    }, 25);
  }
}

function stopBiometricStream() {
  window.CLONER_CAMERA?.stopStream?.();
  if (biometricStream) {
    biometricStream.getTracks().forEach((t) => t.stop());
    biometricStream = null;
  }
  const video = document.getElementById('biometric-video');
  if (video) {
    video.srcObject = null;
    video.style.objectPosition = '';
  }
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

window.updateLiveBiometricMetrics = function updateLiveBiometricMetrics(analysis) {
  if (!analysis?.public) return;
  const pts = document.getElementById('metric-points');
  const depth = document.getElementById('metric-depth');
  const conf = document.getElementById('metric-confidence');
  if (pts) pts.textContent = analysis.public.points;
  if (depth) depth.textContent = analysis.public.depth;
  if (conf) conf.textContent = `${analysis.public.confidence}%`;
  const guideHint = document.getElementById('biometric-guide-hint');
  if (guideHint) guideHint.textContent = guideHintFromFaceQuality(analysis);
}

function guideHintFromFaceQuality(analysis) {
  if (!analysis) return 'Centra tu rostro';
  if (analysis.quality === 'simulated') return 'Escaneo en curso';
  if (analysis.private.framing < 0.28) return 'Acércate al óvalo';
  if (analysis.private.lighting < 0.4) return 'Mejora la iluminación';
  if (analysis.private.clarity < 0.35) return 'Mantén la cabeza quieta';
  if (analysis.quality === 'ok') return 'Se ve bien';
  return 'Acércate un poco al centro';
}

function resetBiometricScan() {
  stopBiometricStream();
  window.CLONER_CAMERA?.resetUiState?.();
  biometricScanning = false;

  const container = document.getElementById('biometric-scan');
  container?.classList.remove('scanning', 'complete', 'camera-live', 'from-camera', 'from-upload');

  document.getElementById('biometric-idle')?.classList.remove('hidden');
  document.getElementById('biometric-success').hidden = true;
  document.getElementById('biometric-metrics').hidden = true;

  const stage = document.getElementById('biometric-camera-stage');
  if (stage) {
    stage.hidden = true;
    stage.classList.remove('biometric-scan__simulated-wrap');
    stage.querySelector('.biometric-scan__simulated')?.remove();
  }

  const video = document.getElementById('biometric-video');
  const preview = document.getElementById('biometric-preview');
  if (video) {
    video.hidden = false;
    video.style.display = '';
    video.removeAttribute('src');
  }
  if (preview) {
    preview.hidden = true;
    preview.removeAttribute('src');
  }

  const guideHint = document.getElementById('biometric-guide-hint');
  if (guideHint) guideHint.textContent = 'Centra tu rostro en el óvalo';

  const badge = document.getElementById('biometric-badge');
  if (badge) badge.textContent = 'Foto de perfil';

  const statusText = document.getElementById('biometric-status-text');
  if (statusText) statusText.textContent = 'Pulsa el botón para abrir la cámara';

  const startBtn = document.getElementById('btn-start-scan');
  const continueBtn = document.getElementById('btn-step-1');
  if (startBtn) {
    startBtn.hidden = false;
    startBtn.style.display = '';
    startBtn.disabled = false;
    startBtn.classList.remove('scanning');
    startBtn.textContent = 'Abrir cámara';
  }
  if (continueBtn) {
    continueBtn.hidden = true;
    continueBtn.classList.remove('is-visible');
    continueBtn.style.display = 'none';
  }

  state.faceScanPublic = null;
  state.faceScanPrivate = null;
  state.campaignRoute = null;
  state.matchedCampaignHost = null;
  state.selectedNiche = null;
  state.personalizedNiche = null;
  state.photoDataUrl = null;
  resetFaceppPanel();

  ['metric-points', 'metric-depth', 'metric-confidence'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.textContent = '—';
  });
}

// --- Voice recording (micrófono real) ---
const MIN_VOICE_RECORD_SEC = 15;
const MAX_VOICE_RECORD_SEC = 50;

let recording = false;
let recordInterval = null;
let recordSeconds = 0;
let voiceMediaRecorder = null;
let voiceStream = null;
let voiceChunks = [];
let voiceAudioContext = null;
let voiceAnalyser = null;
let voiceAnimFrame = null;

function getSupportedAudioMime() {
  const ua = navigator.userAgent;
  const isSafari = /Safari/i.test(ua) && !/Chrome|Chromium|Edg/i.test(ua);
  const types = isSafari
    ? ['audio/mp4', 'audio/webm', 'audio/ogg']
    : ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
  return types.find((t) => MediaRecorder.isTypeSupported(t)) || '';
}

function getPlaybackMime(blob) {
  const audio = document.createElement('audio');
  if (audio.canPlayType(blob.type)) return blob.type;
  if (audio.canPlayType('audio/webm')) return 'audio/webm';
  if (audio.canPlayType('audio/mp4')) return 'audio/mp4';
  return blob.type || 'audio/webm';
}

async function toggleRecording() {
  if (!recording) {
    await startVoiceRecording();
  } else if (recordSeconds >= MIN_VOICE_RECORD_SEC) {
    stopRecording();
  } else {
    showToast(`Lee un poco más del guion (${MIN_VOICE_RECORD_SEC - recordSeconds}s restantes)`);
  }
}

async function startVoiceRecording() {
  const btn = document.getElementById('record-btn');
  const status = document.getElementById('record-status');
  const waveform = document.getElementById('waveform');

  try {
    voiceStream = await requestUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
  } catch {
    showToast('Permite el acceso al micrófono en tu navegador e inténtalo de nuevo');
    if (status) status.textContent = 'Pulsa para grabar';
    return;
  }

  try {
    voiceAudioContext = new (window.AudioContext || window.webkitAudioContext)();
    const source = voiceAudioContext.createMediaStreamSource(voiceStream);
    voiceAnalyser = voiceAudioContext.createAnalyser();
    voiceAnalyser.fftSize = 64;
    voiceAnalyser.smoothingTimeConstant = 0.75;
    source.connect(voiceAnalyser);

    const mimeType = getSupportedAudioMime();
    voiceMediaRecorder = mimeType
      ? new MediaRecorder(voiceStream, { mimeType })
      : new MediaRecorder(voiceStream);

    voiceChunks = [];
    voiceMediaRecorder.ondataavailable = (e) => {
      if (e.data?.size > 0) voiceChunks.push(e.data);
    };

    voiceMediaRecorder.start(250);
  } catch {
    stopVoiceHardware();
    showToast('No pudimos iniciar la grabación. Inténtalo de nuevo');
    if (status) status.textContent = 'Pulsa para grabar';
    return;
  }

  recording = true;
  recordSeconds = 0;
  btn?.classList.add('recording');
  status.textContent = 'Grabando — lee el guion completo';
  waveform?.classList.add('active');
  document.getElementById('record-timer').textContent = '00:00';
  const wrap = document.getElementById('voice-playback-wrap');
  if (wrap) wrap.hidden = true;

  startWaveformVisualization();

  recordInterval = setInterval(() => {
    recordSeconds++;
    const mins = String(Math.floor(recordSeconds / 60)).padStart(2, '0');
    const secs = String(recordSeconds % 60).padStart(2, '0');
    document.getElementById('record-timer').textContent = `${mins}:${secs}`;

    if (recordSeconds < MIN_VOICE_RECORD_SEC) {
      status.textContent = `Sigue leyendo… (${MIN_VOICE_RECORD_SEC - recordSeconds}s mínimo)`;
    } else if (recordSeconds >= MAX_VOICE_RECORD_SEC) {
      stopRecording();
    } else {
      status.textContent = 'Grabando — pulsa de nuevo para finalizar';
    }
  }, 1000);
}

function startWaveformVisualization() {
  const bars = document.querySelectorAll('#waveform span');
  if (!voiceAnalyser || !bars.length) return;

  const dataArray = new Uint8Array(voiceAnalyser.frequencyBinCount);

  function draw() {
    if (!recording) return;
    voiceAnalyser.getByteFrequencyData(dataArray);
    bars.forEach((bar, i) => {
      const value = dataArray[i % dataArray.length] || 0;
      bar.style.height = `${Math.max(6, (value / 255) * 36)}px`;
      bar.style.opacity = String(0.25 + (value / 255) * 0.75);
    });
    voiceAnimFrame = requestAnimationFrame(draw);
  }
  draw();
}

function stopRecording() {
  if (!recording) return;
  recording = false;
  clearInterval(recordInterval);
  cancelAnimationFrame(voiceAnimFrame);

  const btn = document.getElementById('record-btn');
  const waveform = document.getElementById('waveform');
  btn?.classList.remove('recording');
  waveform?.classList.remove('active');

  document.querySelectorAll('#waveform span').forEach((bar) => {
    bar.style.height = '8px';
    bar.style.opacity = '0.3';
  });

  const recorder = voiceMediaRecorder;
  const chunks = voiceChunks;

  const finalize = () => {
    stopVoiceHardware();

    const wrap = document.getElementById('voice-playback-wrap');
    const audioEl = document.getElementById('voice-playback');

    if (!chunks.length) {
      showToast('No se capturó audio. Vuelve a intentar la grabación.');
      state.voiceRecorded = false;
      document.getElementById('btn-step-2').disabled = true;
      return;
    }

    const rawType = recorder?.mimeType || chunks[0]?.type || 'audio/webm';
    let blob = new Blob(chunks, { type: rawType });
    const playType = getPlaybackMime(blob);
    if (playType !== blob.type) {
      blob = new Blob(chunks, { type: playType });
    }

    if (state.voiceAudioUrl) URL.revokeObjectURL(state.voiceAudioUrl);
    state.voiceAudioUrl = URL.createObjectURL(blob);
    state.voiceBlob = blob;
    voiceChunks = [];

    if (audioEl) {
      audioEl.pause();
      audioEl.removeAttribute('src');
      audioEl.load();
      audioEl.src = state.voiceAudioUrl;
      audioEl.load();
    }

    if (wrap) wrap.hidden = false;

    finalizeRecordingUI();
  };

  if (recorder && recorder.state !== 'inactive') {
    recorder.onstop = finalize;
    try {
      if (recorder.state === 'recording' && typeof recorder.requestData === 'function') {
        recorder.requestData();
      }
      recorder.stop();
    } catch {
      finalize();
    }
  } else {
    finalize();
  }
}

function skipVoiceStep() {
  abortVoiceRecording();
  state.voiceSkipped = true;
  state.voiceRecorded = false;

  const panel = document.getElementById('voice-panel');
  const skipBtn = document.getElementById('btn-skip-voice');
  const continueBtn = document.getElementById('btn-step-2');
  const status = document.getElementById('record-status');

  panel?.classList.add('voice-panel--skipped');
  if (status) status.textContent = 'Muestra vocal omitida';
  if (skipBtn) skipBtn.disabled = true;
  if (continueBtn) continueBtn.disabled = false;

  showToast('Sin problema. Puedes añadir tu voz más tarde desde Ajustes.');

  if (typeof window.CLONER_goToStep === 'function') {
    window.CLONER_goToStep(3);
    runCampaignRouting();
  } else {
    nextStep();
  }
}

function abortVoiceRecording() {
  if (!recording) return;
  recording = false;
  clearInterval(recordInterval);
  cancelAnimationFrame(voiceAnimFrame);
  if (voiceMediaRecorder?.state === 'recording') {
    voiceMediaRecorder.onstop = null;
    try { voiceMediaRecorder.stop(); } catch { /* noop */ }
  }
  stopVoiceHardware();
  voiceChunks = [];

  const btn = document.getElementById('record-btn');
  const waveform = document.getElementById('waveform');
  btn?.classList.remove('recording');
  waveform?.classList.remove('active');
}

function playVoiceRecording() {
  const audioEl = document.getElementById('voice-playback');
  if (!audioEl?.src) {
    showToast('Primero completa una grabación');
    return;
  }
  audioEl.play().catch(() => {
    showToast('Pulsa play en el reproductor o permite la reproducción de audio');
  });
}

function finalizeRecordingUI() {
  const status = document.getElementById('record-status');
  status.textContent = 'Muestra vocal capturada';
  state.voiceRecorded = true;
  state.voiceSkipped = false;
  document.getElementById('voice-panel')?.classList.remove('voice-panel--skipped');
  document.getElementById('btn-skip-voice').disabled = true;
  document.getElementById('btn-step-2').disabled = false;
  document.getElementById('btn-step-2').onclick = function (ev) {
    window.CLONER_continueStep2?.(ev);
    return false;
  };
  showToast('Audio guardado — pulsa Reproducir grabación para escucharte');
}

function stopVoiceHardware() {
  voiceStream?.getTracks().forEach((t) => t.stop());
  voiceStream = null;
  voiceMediaRecorder = null;

  if (voiceAudioContext) {
    voiceAudioContext.close().catch(() => {});
    voiceAudioContext = null;
  }
  voiceAnalyser = null;
}

function resetVoiceRecording() {
  if (recording) {
    recording = false;
    clearInterval(recordInterval);
    cancelAnimationFrame(voiceAnimFrame);
    if (voiceMediaRecorder?.state === 'recording') {
      voiceMediaRecorder.onstop = null;
      voiceMediaRecorder.stop();
    }
    stopVoiceHardware();
  }

  state.voiceRecorded = false;
  state.voiceSkipped = false;
  voiceChunks = [];
  if (state.voiceAudioUrl) {
    URL.revokeObjectURL(state.voiceAudioUrl);
    state.voiceAudioUrl = null;
  }
  state.voiceBlob = null;

  const btn = document.getElementById('record-btn');
  const waveform = document.getElementById('waveform');
  btn?.classList.remove('recording');
  waveform?.classList.remove('active');

  document.getElementById('record-status').textContent = 'Pulsa para grabar';
  document.getElementById('record-timer').textContent = '00:00';
  document.getElementById('btn-step-2').disabled = true;
  document.getElementById('btn-skip-voice').disabled = false;
  document.getElementById('voice-panel')?.classList.remove('voice-panel--skipped');
  const wrap = document.getElementById('voice-playback-wrap');
  if (wrap) wrap.hidden = true;

  const audioEl = document.getElementById('voice-playback');
  if (audioEl) {
    audioEl.pause();
    audioEl.removeAttribute('src');
  }

  document.querySelectorAll('#waveform span').forEach((bar) => {
    bar.style.height = '';
    bar.style.opacity = '';
  });
}

// --- Enrutamiento de campaña (nicho inferido, sin elección del usuario) ---
function assignCampaignRouteFromBiometrics() {
  if (state.personalizedNiche || state.faceppSpeculation?.nicho_recomendado) return;
  const api = window.CLONER_FACE_SCAN;
  if (!api?.inferCampaignRoute) return;
  const route = api.inferCampaignRoute(state.faceScanPrivate);
  state.campaignRoute = route;
  state.selectedNiche = route.niche;
  state.matchedCampaignHost = route.host;
}

function ensureCampaignRoute() {
  if (state.personalizedNiche && state.matchedCampaignHost) return;
  if (state.personalizedNiche) {
    const hosts = window.CLONER_FACE_SCAN?.ROUTE_HOSTS;
    state.matchedCampaignHost = hosts?.[state.selectedNiche] || hosts?.Lifestyle;
    return;
  }
  if (state.selectedNiche && state.matchedCampaignHost) return;
  assignCampaignRouteFromBiometrics();
  if (!state.selectedNiche) {
    state.selectedNiche = 'Lifestyle';
    state.matchedCampaignHost = window.CLONER_FACE_SCAN?.ROUTE_HOSTS?.Lifestyle || {
      name: 'Luna AI',
      followers: '2,1M',
      meta: '$8.4M CLP / mes · campañas Reels activas',
      gradient: 'linear-gradient(135deg, #4D7CFE, #8A6CFF)',
      photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=160&h=160&q=80',
    };
  }
}

const CAMPAIGN_ROUTE_MESSAGES = [
  'Indexando tu perfil en la red…',
  'Analizando demanda de campañas activas…',
  'Asignando vertical según algoritmo…',
  'Sincronizando con la red CLONER…',
];

function resetCampaignRouteUI() {
  const loader = document.getElementById('campaign-route-loader');
  const result = document.getElementById('campaign-route-result');
  const btn = document.getElementById('btn-step-3');
  if (loader) loader.hidden = false;
  if (result) result.hidden = true;
  if (btn) btn.disabled = true;
}

function renderCampaignRouteResult() {
  ensureCampaignRoute();
  const host = state.matchedCampaignHost;
  const nicheEl = document.getElementById('campaign-route-niche');
  const nameEl = document.getElementById('campaign-route-host-name');
  const metaEl = document.getElementById('campaign-route-host-meta');
  const avatar = document.getElementById('campaign-route-avatar');
  const refEl = document.getElementById('campaign-route-ref');
  const noteEl = document.getElementById('campaign-route-note');
  const nicheLabel = getDisplayNiche() || getVerticalNiche();

  if (nicheEl) nicheEl.textContent = nicheLabel;
  if (nameEl && host) nameEl.textContent = host.name;
  if (metaEl && host) metaEl.textContent = `${host.followers} seg. · ${host.meta}`;
  if (avatar && host?.gradient) avatar.style.background = host.gradient;
  if (avatar && host?.photo) {
    avatar.style.backgroundImage = `url(${host.photo})`;
    avatar.style.backgroundSize = 'cover';
  }
  if (refEl) {
    refEl.textContent = `Nicho indexado · ${nicheLabel}`;
  }
  if (noteEl) {
    const fp = state.campaignRoute?.fingerprint ? ` (${state.campaignRoute.fingerprint})` : '';
    noteEl.textContent =
      `Tu perfil ha sido indexado en el nicho ${nicheLabel}${fp}. `
      + 'Las campañas activas en esta red se asignan automáticamente.';
  }
}

function runCampaignRouting() {
  const loader = document.getElementById('campaign-route-loader');
  const result = document.getElementById('campaign-route-result');
  const loaderText = document.getElementById('campaign-route-loader-text');
  const btn = document.getElementById('btn-step-3');

  renderFaceppPanel();
  if (!state.faceppAttributes && !state.faceppLoading && state.photoDataUrl && !state.faceppError) {
    runFaceppAnalysis();
  }

  resetCampaignRouteUI();
  ensureCampaignRoute();

  let msgIndex = 0;
  if (loaderText) loaderText.textContent = CAMPAIGN_ROUTE_MESSAGES[0];
  const msgInterval = setInterval(() => {
    msgIndex = (msgIndex + 1) % CAMPAIGN_ROUTE_MESSAGES.length;
    if (loaderText) loaderText.textContent = CAMPAIGN_ROUTE_MESSAGES[msgIndex];
  }, 750);

  setTimeout(() => {
    clearInterval(msgInterval);
    renderCampaignRouteResult();
    if (loader) loader.hidden = true;
    if (result) result.hidden = false;
    if (btn) btn.disabled = false;
  }, 2800);
}

// --- Onboarding steps ---
function nextStep() {
  if (state.onboardingStep >= state.totalSteps) return;

  if (state.onboardingStep === 1 && !canLeaveStep1()) return;
  if (state.onboardingStep === 1 && state.photoDataUrl) {
    state.biometricCaptured = true;
  }
  if (state.onboardingStep === 2 && !state.voiceRecorded && !state.voiceSkipped) return;
  if (state.onboardingStep === 4 && !state.analysisComplete) return;
  if (state.onboardingStep === 5 && !state.fragmentsReady) return;
  if (state.onboardingStep === 6 && !state.planSelected) return;

  const next = state.onboardingStep + 1;
  if (typeof window.CLONER_goToStep === 'function') {
    window.CLONER_goToStep(next);
  } else {
  setStepActive(state.onboardingStep, false);
    state.onboardingStep = next;
  setStepActive(state.onboardingStep, true);
  updateProgress();
  }

  if (state.onboardingStep === 3) runCampaignRouting();
  if (state.onboardingStep === 4) runAnalysis();
  if (state.onboardingStep === 5) renderFragments();
  if (state.onboardingStep === 6) renderOnboardingPlans();
}

function contributeTraits() {
  state.contributionMode = true;
  state.analysisComplete = true;
  ensureCampaignRoute();
  nextStep();
}

function setStepActive(step, active) {
  const el = document.querySelector(`.onboarding-step[data-step="${step}"]`);
  if (el) {
    el.classList.toggle('onboarding-step--active', active);
    el.style.display = active ? 'block' : 'none';
  }
}

function updateProgress() {
  if (state.onboardingStep === 7) {
    window.updateContractAccountSummary?.();
  }
  const pct = (state.onboardingStep / state.totalSteps) * 100;
  const fill = document.getElementById('progress-fill');
  const label = document.getElementById('progress-label');
  if (fill) fill.style.width = `${pct}%`;
  if (label) label.textContent = `Paso ${state.onboardingStep} de ${state.totalSteps}`;
}

function resetOnboardingUI() {
  for (let i = 1; i <= state.totalSteps; i++) {
    setStepActive(i, i === 1);
  }

  resetBiometricScan();

  for (let i = 1; i <= 7; i++) {
    const btn = document.getElementById(`btn-step-${i}`);
    if (btn) btn.disabled = true;
  }
  const btnContrib = document.getElementById('btn-contribute-traits');
  if (btnContrib) {
    btnContrib.hidden = true;
    btnContrib.disabled = true;
  }
  const btn4 = document.getElementById('btn-step-4');
  if (btn4) btn4.hidden = false;

  const contract = document.getElementById('contract-checkbox');
  if (contract) contract.checked = false;
  resetCampaignRouteUI();
  resetFaceppPanel();
  state.selectedNiche = null;
  state.personalizedNiche = null;
  state.campaignRoute = null;
  state.matchedCampaignHost = null;
  const loader = document.getElementById('analysis-loader');
  const results = document.getElementById('analysis-results');
  if (loader) loader.hidden = false;
  if (results) results.hidden = true;
  document.querySelectorAll('.eval-result-list__item').forEach((item) => {
    item.classList.remove('eval-result-list__item--visible');
    item.style.animationDelay = '';
  });
  const startScan = document.getElementById('btn-start-scan');
  if (startScan) startScan.hidden = false;
  resetVoiceRecording();
}

function computeEvaluation() {
  const niche = getVerticalNiche();
  const planId = state.selectedPlan || 'free';
  const face = state.faceScanPrivate;
  const nicheBoost = {
    Beauty: 5,
    Moda: 5,
    Lifestyle: 3,
    Gaming: 1,
    Tech: 2,
    Tecnología: 2,
    Fitness: 3,
    Viajes: 3,
    Educación: 2,
  }[niche] || 2;

  if (face && typeof face.campaignFit === 'number') {
    const fit = face.campaignFit;
    let influence = Math.round(48 + fit * 38 + nicheBoost + (state.biometricCaptured ? 6 : 0));
    let commercial = Math.round(50 + fit * 36 + nicheBoost + (state.voiceRecorded ? 5 : state.voiceSkipped ? -2 : 0));
    if (planId === 'pro') commercial += 3;
    if (planId === 'creator') influence += 2;
    if (planId === 'enterprise') {
      influence += 4;
      commercial += 4;
    }
    influence += Math.floor(Math.random() * 5) - 2;
    commercial += Math.floor(Math.random() * 5) - 2;
    influence = Math.min(98, Math.max(32, influence));
    commercial = Math.min(97, Math.max(32, commercial));

    const tier =
      qualifiesForDedicatedClone(face) && influence >= 74 && commercial >= 70
        ? 'full'
        : 'partial';

    const viral =
      fit >= 0.75 && tier === 'full'
        ? 'Alta'
        : fit >= 0.55
          ? 'Media'
          : 'Baja';

    return { tier, influence, commercial, viral };
  }

  return {
    tier: 'partial',
    influence: 52 + Math.floor(Math.random() * 18),
    commercial: 48 + Math.floor(Math.random() * 16),
    viral: 'Media',
  };
}

function buildFaceProfilePayload() {
  const fp = state.faceScanPrivate;
  if (fp) {
    return {
      symmetry: fp.symmetry,
      clarity: fp.clarity,
      framing: fp.framing,
      lighting: fp.lighting,
      sharpness: fp.sharpness,
      skinRatio: fp.skinRatio,
      meanLuminance: fp.meanLuminance,
      campaignFit: fp.campaignFit,
      source: fp.source,
    };
  }
  return null;
}

const EVAL_ANALYSIS_MESSAGES = [
  'Detectando simetría facial…',
  'Analizando compatibilidad comercial…',
  'Asignando vertical de mercado…',
  'Calculando proyección de ingresos…',
];

const EVAL_MIN_MS = 2800;

async function runAnalysis() {
  ensureCampaignRoute();
  const loader = document.getElementById('analysis-loader');
  const results = document.getElementById('analysis-results');
  const btnContinue = document.getElementById('btn-step-4');
  const stepMessage = document.getElementById('eval-step-message');

  if (loader) loader.hidden = false;
  if (results) results.hidden = true;
  if (btnContinue) btnContinue.disabled = true;

  let msgIndex = 0;
  if (stepMessage) stepMessage.textContent = EVAL_ANALYSIS_MESSAGES[0];
  const msgInterval = setInterval(() => {
    msgIndex = Math.min(msgIndex + 1, EVAL_ANALYSIS_MESSAGES.length - 1);
    if (stepMessage) stepMessage.textContent = EVAL_ANALYSIS_MESSAGES[msgIndex];
  }, 720);

  const started = Date.now();
  const api = window.CLONER_API;
  const faceProfile = buildFaceProfilePayload();
  let payload = null;

  try {
    if (!api) throw new Error('API no disponible');
    if (!faceProfile) throw new Error('Completa el escaneo facial primero');
    payload = await api.evaluateBiometric({
      faceProfile,
      planId: state.selectedPlan || 'free',
      voiceRecorded: state.voiceRecorded,
      voiceSkipped: state.voiceSkipped,
    });
  } catch (err) {
    console.warn('Evaluación Groq:', err);
    payload = buildLocalEvaluationFallback(faceProfile || buildBrowserMinimalProfile());
  }

  const elapsed = Date.now() - started;
  if (elapsed < EVAL_MIN_MS) {
    await new Promise((r) => setTimeout(r, EVAL_MIN_MS - elapsed));
  }

  clearInterval(msgInterval);

  state.geminiAnalysis = payload.geminiAnalysis || null;
  state.evaluation = payload.evaluation || null;
  state.evaluationTier = payload.evaluationTier || payload.evaluation?.tier || 'partial';
  if (payload.niche && !state.personalizedNiche) {
    state.selectedNiche = payload.niche;
    assignCampaignRouteFromBiometrics();
  }
  if (state.personalizedNiche && payload.geminiAnalysis) {
    payload.geminiAnalysis.nicho_asignado = state.personalizedNiche;
    if (state.matchedCampaignHost?.name) {
      payload.geminiAnalysis.destino_red = `${state.personalizedNiche} · ${state.matchedCampaignHost.name}`;
    }
  }
  state.analysisComplete = true;
  state.contributionMode = state.evaluationTier !== 'full';

  if (loader) loader.hidden = true;
  if (results) results.hidden = false;

  revealEvalResults(state.geminiAnalysis);
  renderGeminiEvaluation();

  if (btnContinue) btnContinue.disabled = false;
}

function buildLocalEvaluationFallback(faceProfile) {
  const evalLocal = computeEvaluation();
  const tier = evalLocal.tier;
  const alcance = tier === 'full' ? 'Alcance alto' : tier === 'partial' ? 'Alcance medio' : 'Alcance limitado';
  const baseProjection = tier === 'full' ? 185000 : tier === 'partial' ? 72000 : 24000;
  const nicheLabel = getDisplayNiche() || getVerticalNiche();
  return {
    geminiAnalysis: {
      nicho_asignado: nicheLabel,
      proyeccion_mensual_clp: baseProjection + Math.floor(Math.random() * 12000),
      alcance,
      destino_red: state.matchedCampaignHost?.name
        ? `Pool ${nicheLabel} · ${state.matchedCampaignHost.name}`
        : `Pool ${nicheLabel}`,
    },
    evaluation: evalLocal,
    evaluationTier: tier,
    niche: nicheLabel,
    source: 'simulated',
  };
}

function revealEvalResults(analysis) {
  const nicheEl = document.getElementById('eval-result-niche');
  const projectionEl = document.getElementById('eval-result-projection');
  const alcanceEl = document.getElementById('eval-result-alcance');
  const resultsPanel = document.getElementById('analysis-results');
  const items = resultsPanel?.querySelectorAll('.eval-result-list__item')
    || document.querySelectorAll('.eval-result-list__item');

  if (nicheEl) nicheEl.textContent = analysis?.nicho_asignado || getDisplayNiche() || '—';
  if (projectionEl) {
    projectionEl.textContent = analysis?.proyeccion_mensual_clp
      ? formatCLP(analysis.proyeccion_mensual_clp)
      : '—';
  }
  if (alcanceEl) alcanceEl.textContent = analysis?.alcance || '—';

  items.forEach((item, i) => {
    item.style.animationDelay = `${i * 0.18}s`;
    item.classList.add('eval-result-list__item--visible');
  });
}

function pickFragments() {
  const niche = getDisplayNiche() || getVerticalNiche();
  let pool = [...FRAGMENT_POOL];
  if (state.voiceSkipped) {
    pool = pool.filter((f) => f.id !== 'voice' && f.id !== 'speech');
  }
  const shuffled = pool.sort(() => Math.random() - 0.5);
  const count = state.evaluationTier === 'full' ? 3 : 4 + Math.floor(Math.random() * 2);
  return shuffled.slice(0, count).map((f) => {
    const host = state.matchedCampaignHost?.name || 'la red';
    const msg = f.messages[Math.floor(Math.random() * f.messages.length)]
      .replace('{niche}', niche.toLowerCase())
      .replace('{host}', host);
    return { ...f, message: msg };
  });
}

function renderFragments() {
  state.fragments = pickFragments();
  const list = document.getElementById('fragments-list');
  const intro = document.getElementById('fragments-intro');
  const btn = document.getElementById('btn-step-5');

  const niche = getDisplayNiche() || getVerticalNiche();
  if (intro) {
    intro.textContent = state.evaluationTier === 'full'
      ? `Encontramos ${state.fragments.length} cualidades que las marcas ya están buscando.`
      : `Detectamos ${state.fragments.length} cualidades alineadas con tu nicho: ${niche}.`;
  }

  if (list) {
    list.innerHTML = state.fragments.map((f, i) => `
      <li class="fragment-item" style="animation-delay:${i * 0.08}s">
        <span class="fragment-item__check">✔</span>
        <div class="fragment-item__body">
          <div class="fragment-item__head">
            <strong>${f.label}</strong>
          </div>
          <p>${f.message}</p>
        </div>
      </li>
    `).join('');
  }

  state.fragmentsReady = true;
  if (btn) btn.disabled = false;

}

function setHostAvatar(el, host) {
  if (!el || !host) return;
  el.classList.remove('has-photo');
  el.style.backgroundImage = '';
  if (host.photo) {
    el.classList.add('has-photo');
    el.style.backgroundImage = `url(${host.photo})`;
  } else if (host.gradient) {
    el.style.background = host.gradient;
  }
}

function renderGeminiEvaluation() {
  const g = state.geminiAnalysis;
  const nicheTag = document.getElementById('dash-tag-niche');
  const alcanceTag = document.getElementById('dash-tag-alcance');
  const projectionLine = document.getElementById('dash-projection-line');
  const projectionValue = document.getElementById('dash-projection-value');
  const destinoLine = document.getElementById('dash-destino-line');
  const destinoValue = document.getElementById('dash-destino-value');

  if (!g?.nicho_asignado) {
    if (alcanceTag) alcanceTag.hidden = true;
    if (projectionLine) projectionLine.hidden = true;
    if (destinoLine) destinoLine.hidden = true;
    return;
  }

  if (nicheTag) nicheTag.textContent = g.nicho_asignado;

  if (alcanceTag) {
    alcanceTag.hidden = !g.alcance;
    if (g.alcance) alcanceTag.textContent = g.alcance;
  }

  if (projectionLine && projectionValue) {
    projectionLine.hidden = !g.proyeccion_mensual_clp;
    if (g.proyeccion_mensual_clp) {
      projectionValue.textContent = formatCLP(g.proyeccion_mensual_clp);
    }
  }

  if (destinoLine && destinoValue) {
    destinoLine.hidden = !g.destino_red;
    if (g.destino_red) destinoValue.textContent = g.destino_red;
  }
}

function renderHostContextCard() {
  const plan = PRICING_PLANS.find((p) => p.id === state.selectedPlan) || { id: 'free' };
  window.CLONER_FRICTION?.renderReferentAndMatches?.(plan) ||
    window.CLONER_FRICTION?.render?.(plan);
}

function animateMetric(id, target) {
  const el = document.getElementById(id);
  if (!el) return;
  let current = 0;
  const interval = setInterval(() => {
    current += 2;
    if (current >= target) {
      current = target;
      clearInterval(interval);
    }
    el.textContent = `${current}%`;
  }, 25);
}

// --- Finish onboarding → Account → Dashboard ---
function applyLocalOnboardingCompletion(niche) {
  const plan = PRICING_PLANS.find((p) => p.id === state.selectedPlan);
  ensureLocalCloneName();
  state.accountId = generateAccountId();
  state.activatedAt = new Date();
  state.accountReady = true;
  state.accountMode = 'new';
  state.loggedIn = true;
  state.userHasClone = true;
  if (!state.fragments?.length) state.fragments = pickFragments();
  state.returningStats = {
    followers: 0,
    engagement: 0,
    revenue: 0,
    posts: 0,
    lifetimeEarnings: 0,
  };
  window.updateHeaderAuthUI?.();
  showToast('¡Listo! Tu cuenta está activa (modo local)');
  setTimeout(() => {
    populateAccountView(niche, plan);
    showView('account');
    document.getElementById('view-account')?.classList.add('account-view--new');
  }, 600);
}

async function finishOnboarding() {
  const nicheDisplay = getDisplayNiche() || getVerticalNiche();
  const nicheVertical = getVerticalNiche();
  const api = window.CLONER_API;

  if (!state.contractAccepted) {
    showToast('Debes aceptar el contrato de licencia');
    return;
  }

  const btn = document.getElementById('btn-step-7');
  if (btn) btn.disabled = true;

  if (!api || !window.CLONER_hasAuth?.()) {
    applyLocalOnboardingCompletion(nicheDisplay);
    if (btn) btn.disabled = !state.contractAccepted;
    return;
  }

  try {
    const voiceDataUrl = state.voiceBlob ? await blobToDataUrl(state.voiceBlob) : undefined;
    const result = await api.completeOnboarding({
      niche: nicheVertical,
      planId: state.selectedPlan,
      biometricCaptured: state.biometricCaptured,
      voiceRecorded: state.voiceRecorded,
      voiceSkipped: state.voiceSkipped,
      voiceDataUrl,
      contractAccepted: state.contractAccepted,
      photoDataUrl: state.photoDataUrl,
      preEvaluated: Boolean(state.geminiAnalysis && state.evaluation),
      geminiAnalysis: {
        ...(state.geminiAnalysis || {}),
        nicho_asignado: nicheDisplay,
      },
      evaluation: state.evaluation || undefined,
      evaluationTier: state.evaluationTier || undefined,
      faceProfile: buildFaceProfilePayload() || undefined,
    });

    if (result.cloneName) applyCloneName(result.cloneName);
    state.accountId = result.accountId;
    state.activatedAt = new Date(result.activatedAt);
    state.userEmail = result.userEmail || state.userEmail;
    state.evaluationTier = result.evaluationTier;
    state.evaluation = result.evaluation;
    state.geminiAnalysis = result.geminiAnalysis || null;
    state.fragments = result.fragments || [];
    if (result.geminiAnalysis?.nicho_asignado) {
      state.personalizedNiche = result.geminiAnalysis.nicho_asignado;
      state.selectedNiche = result.niche || state.selectedNiche;
    }
    state.accountReady = true;
    state.accountMode = 'new';
    state.loggedIn = true;
    state.userHasClone = true;
    if (result.photoUrl) state.photoDataUrl = result.photoUrl;
    window.updateHeaderAuthUI?.();

    try {
      const overview = await api.dashboardOverview();
      applyOverviewToState(overview);
      state.accountMode = 'new';
    } catch {
      state.returningStats = {
        followers: 0,
        engagement: 0,
        revenue: 0,
        posts: 0,
        lifetimeEarnings: 0,
      };
    }

    const plan = PRICING_PLANS.find((p) => p.id === state.selectedPlan);
    showToast('¡Listo! Tu cuenta está activa');
    setTimeout(async () => {
      populateAccountView(nicheDisplay, plan);
      await enterPlatformDashboard();
    }, 600);
  } catch (err) {
    console.warn('Onboarding API:', err);
    applyLocalOnboardingCompletion(nicheDisplay);
  } finally {
    if (btn) btn.disabled = !state.contractAccepted;
  }
}

async function enterDashboard() {
  await enterPlatformDashboard();
}

async function refreshDashboardFromAPI() {
  if (window.CLONER_DASHBOARD?.refreshDashboardFromAPI) {
    return window.CLONER_DASHBOARD.refreshDashboardFromAPI();
  }
}

function generateAccountId() {
  const n = Math.floor(Math.random() * 900000) + 100000;
  return `CLN-${n}`;
}

function formatAccountDate(date) {
  if (!date) return '—';
  return date.toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' });
}

function populateAccountView(niche, plan) {
  const isFull = state.evaluationTier === 'full';
  const eval_ = state.evaluation || { influence: 0, commercial: 0, viral: '—' };

  const subtitle = document.getElementById('account-activation-subtitle');
  if (subtitle) {
    subtitle.textContent = isFull
      ? `${state.cloneName} se activará en las próximas horas. ¡Prepárate!`
      : `${state.cloneName} ya está en camino. Mientras tanto, tu perfil ya conecta con campañas reales.`;
  }

  setText('account-id-display', state.accountId);

  const photo = document.getElementById('account-photo');
  if (photo) {
    if (state.photoDataUrl) {
      photo.classList.add('has-photo');
      photo.style.backgroundImage = `url(${state.photoDataUrl})`;
    } else {
      photo.classList.remove('has-photo');
      photo.style.backgroundImage = '';
    }
  }

  setText('account-voice-status', state.voiceRecorded ? 'Voz registrada' : state.voiceSkipped ? 'Voz pendiente' : 'Voz no registrada');
  const host = state.matchedCampaignHost?.name;
  setText('account-niche-label', host ? `${niche} · Campañas con ${host}` : `${niche} · Campañas activas`);

  const metricsEl = document.getElementById('account-eval-metrics');
  const g = state.geminiAnalysis;
  if (metricsEl) {
    metricsEl.innerHTML = `
      <div><span>Nicho asignado</span><strong>${g?.nicho_asignado || niche}</strong></div>
      <div><span>Proyección mensual</span><strong>${g?.proyeccion_mensual_clp ? formatCLP(g.proyeccion_mensual_clp) : '—'}</strong></div>
      <div><span>Alcance</span><strong>${g?.alcance || eval_.viral || '—'}</strong></div>
    `;
  }

  setText('account-plan-name', plan?.name || 'Free');
  setText('account-plan-detail', `${plan?.price || '$0'}${plan?.period || ''}`);

  const fragList = document.getElementById('account-fragments-list');
  if (fragList) {
    fragList.innerHTML = state.fragments.slice(0, 3).map((f) => `
      <li class="account-fragment account-fragment--compact">
        <span class="account-fragment__dot"></span>
        <strong>${f.label}</strong>
      </li>
    `).join('');
  }
}

function setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

const WELCOME_BANNER_STORAGE_PREFIX = 'cloner_dash_welcome_seen_';
const WELCOME_BANNER_SESSION_KEY = 'cloner_welcome_dismissed';

function restoreWelcomeBannerDismissState() {
  try {
    if (sessionStorage.getItem(WELCOME_BANNER_SESSION_KEY) === '1') {
      state.welcomeBannerDismissed = true;
    }
  } catch {
    /* sessionStorage no disponible */
  }
  if (hasSeenWelcomeBanner()) {
    hideWelcomeBannerEl();
  }
}

function hideWelcomeBannerEl() {
  const banner = document.getElementById('dash-welcome-banner');
  if (!banner) return;
  banner.hidden = true;
  banner.classList.add('dash-welcome--dismissed');
  banner.setAttribute('aria-hidden', 'true');
}

function welcomeBannerIdentityKeys() {
  const keys = new Set();
  if (state.userEmail) keys.add(state.userEmail);
  if (state.accountId && state.accountId !== 'Pendiente') keys.add(state.accountId);
  if (!keys.size) keys.add('guest');
  return [...keys];
}

function welcomeBannerStorageKey(id) {
  return WELCOME_BANNER_STORAGE_PREFIX + id;
}

function hasSeenWelcomeBanner() {
  if (state.welcomeBannerDismissed) return true;
  try {
    return welcomeBannerIdentityKeys().some(
      (id) => localStorage.getItem(welcomeBannerStorageKey(id)) === '1',
    );
  } catch {
    return state.welcomeBannerDismissed;
  }
}

function markWelcomeBannerSeen() {
  state.welcomeBannerDismissed = true;
  try {
    sessionStorage.setItem(WELCOME_BANNER_SESSION_KEY, '1');
    welcomeBannerIdentityKeys().forEach((id) => {
      localStorage.setItem(welcomeBannerStorageKey(id), '1');
    });
  } catch {
    /* storage no disponible */
  }
}

function dismissWelcomeBanner() {
  markWelcomeBannerSeen();
  hideWelcomeBannerEl();
  updateBottomBanner();
}

function initWelcomeBannerDismiss() {
  restoreWelcomeBannerDismissState();

  document.addEventListener(
    'click',
    (e) => {
      if (!e.target.closest('[data-action="dismiss-welcome"]')) return;
      e.preventDefault();
      e.stopPropagation();
      dismissWelcomeBanner();
    },
    true,
  );
}

function shouldShowWelcomeBanner() {
  return (
    state.dashboardTab === 'overview' &&
    state.accountMode === 'new' &&
    state.userHasClone &&
    !hasSeenWelcomeBanner()
  );
}

function shouldShowPendingBanner() {
  return (
    state.dashboardTab === 'overview' &&
    state.accountMode === 'pending_onboarding' &&
    !state.userHasClone
  );
}

function applyDashboardMode() {
  const dash = document.getElementById('view-dashboard');
  const isNew = state.accountMode === 'new';
  const isReturning = state.accountMode === 'returning';
  const isPending = state.accountMode === 'pending_onboarding';

  if (dash) {
    dash.classList.toggle('dashboard--new', isNew);
    dash.classList.toggle('dashboard--returning', isReturning);
    dash.classList.toggle('dashboard--pending', isPending);
  }

  const lifetimeCard = document.getElementById('dash-lifetime-card');
  if (lifetimeCard) lifetimeCard.hidden = !isReturning || state.dashboardTab !== 'revenue';

  const pendingBanner = document.getElementById('dash-pending-banner');
  if (pendingBanner) pendingBanner.hidden = !shouldShowPendingBanner();

  updateBottomBanner();
}

function updateBottomBanner() {
  const bottomBanner = document.getElementById('dash-bottom-banner');
  if (!bottomBanner) return;
  const isNew = state.accountMode === 'new';
  bottomBanner.hidden = !(isNew && state.dashboardTab === 'overview' && !hasSeenWelcomeBanner());
}

function renderWelcomeBanner(isFull) {
  const banner = document.getElementById('dash-welcome-banner');
  const title = document.getElementById('dash-welcome-title');
  const desc = document.getElementById('dash-welcome-desc');
  if (!banner) return;

  if (!shouldShowWelcomeBanner() || banner.classList.contains('dash-welcome--dismissed')) {
    hideWelcomeBannerEl();
    return;
  }

  banner.hidden = false;
  banner.classList.remove('dash-welcome--dismissed');
  banner.removeAttribute('aria-hidden');
  const firstName = (state.cloneName || 'Usuario').split(' ')[0];
  if (title) title.textContent = `Tu cuenta está lista, ${firstName}`;
  if (desc) {
    desc.textContent = isFull
      ? 'Tu clon empezará a publicar muy pronto. Mientras tanto, explora tu panel.'
      : 'Tu perfil ya está conectado con marcas. Sigue el avance desde aquí.';
  }
}

function renderLifetimeCard() {
  const card = document.getElementById('dash-lifetime-card');
  if (!card || state.accountMode !== 'returning') return;
  card.hidden = state.dashboardTab !== 'revenue';

  setText('dash-lifetime-total', formatCLP(state.lifetimeEarnings || 0));
  setText('dash-lifetime-posts', String(state.returningStats?.posts || 0));
  setText('dash-lifetime-months', String(monthsSince(state.activatedAt)));
}

function monthsSince(date) {
  if (!date) return 0;
  const now = new Date();
  return Math.max(1, (now.getFullYear() - date.getFullYear()) * 12 + (now.getMonth() - date.getMonth()));
}

function renderAccountPanel(niche, plan) {
  const avatar = document.getElementById('account-profile-avatar');
  if (avatar) {
    if (state.photoDataUrl) {
      avatar.classList.add('has-photo');
      avatar.style.backgroundImage = `url(${state.photoDataUrl})`;
    }
  }

  setText('account-profile-name', state.cloneName || '—');
  setText('account-profile-email', state.userEmail);
  const nicheLabel = resolveNiche(niche);
  const hostLabel = state.matchedCampaignHost?.name;
  setText('account-profile-niche', hostLabel ? `${nicheLabel} · ${hostLabel}` : nicheLabel);

  const details = document.getElementById('account-details-list');
  if (details) {
    details.innerHTML = `
      <div><dt>Titular</dt><dd>${state.userFullName || '—'}</dd></div>
      <div><dt>ID red</dt><dd>${state.accountId}</dd></div>
      <div><dt>Plan</dt><dd>${plan?.name}</dd></div>
      <div><dt>Clon</dt><dd>${state.cloneName}</dd></div>
      <div><dt>Desde</dt><dd>${formatAccountDate(state.activatedAt)}</dd></div>
    `;
  }

  setText('account-contract-date', `Firmado el ${formatAccountDate(state.activatedAt)}`);
}

function viewEvaluation() {
  const card = document.getElementById('dash-campaigns-card');
  if (card) {
    card.hidden = false;
    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    card.classList.add('dash-campaigns-card--highlight');
    setTimeout(() => card.classList.remove('dash-campaigns-card--highlight'), 1600);
    return;
  }
  switchDashboardTab('overview');
}

function populateDashboard(niche, plan) {
  ensureCampaignRoute();
  const name = state.cloneName || ensureLocalCloneName();
  const nicheLabel = resolveNiche(niche);
  const isFull = state.evaluationTier === 'full';
  const isNew = state.accountMode === 'new';
  const isReturning = state.accountMode === 'returning';
  const isPending = state.accountMode === 'pending_onboarding';

  applyDashboardMode();

  setText('dash-title', name);
  setText('dash-clone-name', name);
  const hostName = state.matchedCampaignHost?.name;
  setText(
    'dash-niche',
    hostName ? `${nicheLabel} · ${hostName}` : `${nicheLabel} · ${plan?.name || 'Free'}`
  );
  const nicheTagEl = document.getElementById('dash-tag-niche');
  if (nicheTagEl) {
    nicheTagEl.textContent = state.geminiAnalysis?.nicho_asignado || nicheLabel;
  }
  setText('dash-meta-line', `${state.accountId} · ${plan?.name || 'Free'}`);

  const pageTitle = document.getElementById('dash-page-title');
  if (pageTitle && state.dashboardTab === 'overview') {
    pageTitle.textContent = isReturning ? 'Tu panel' : isNew ? 'Tu panel' : 'Inicio';
  }

  const subtitle = isFull
    ? hostName
      ? `Tu clon · ${nicheLabel}`
      : `Creador · ${nicheLabel}`
    : hostName
      ? `Programa de lanzamiento · ${nicheLabel}`
      : `Creador · ${nicheLabel}`;
  setText('dash-subtitle', subtitle);

  const statusEl = document.getElementById('dash-status');
  if (statusEl) {
    if (isPending) {
      statusEl.innerHTML =
        '<span class="status-dot status-dot--warm"></span> Completa la evaluación para activar tu clon';
    } else if (isNew) {
      statusEl.innerHTML = isFull
        ? '<span class="status-dot status-dot--warm"></span> Cuenta nueva · Clon en activación'
        : '<span class="status-dot status-dot--warm"></span> Cuenta nueva · Rasgos indexándose';
    } else if (isReturning) {
      statusEl.innerHTML = '<span class="status-dot"></span> Clon activo';
    } else {
      statusEl.innerHTML = isFull
        ? '<span class="status-dot"></span> Clon activo'
        : '<span class="status-dot"></span> Perfil conectado';
    }
  }

  let followers, engagement, revenue, posts;

  if (isReturning && state.returningStats) {
    ({ followers, engagement, revenue, posts } = state.returningStats);
  } else if (isNew && state.returningStats) {
    ({ followers, engagement, revenue, posts } = state.returningStats);
  } else if (isNew) {
    followers = 0;
    engagement = 0;
    revenue = 0;
    posts = 0;
  } else {
    followers = 0;
    engagement = 0;
    revenue = 0;
    posts = 0;
  }

  const avatarIds = ['clone-avatar-large', 'dash-avatar', 'account-profile-avatar'];
  avatarIds.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (state.photoDataUrl) {
      el.classList.add('has-photo');
      el.style.backgroundImage = `url(${state.photoDataUrl})`;
    } else if (isReturning && state.avatarGradient) {
      el.classList.remove('has-photo');
      el.style.backgroundImage = state.avatarGradient;
    }
  });

  animateCounter('stat-followers', 0, followers, '', formatNumber);
  animateCounter('stat-engagement', 0, engagement, '%', (v) => v.toFixed(1) + '%');
  animateCounter('stat-revenue', 0, revenue, '', (v) => formatCLP(v));

  renderGeminiEvaluation();
  renderHostContextCard();
  window.CLONER_FRICTION?.render?.(plan);
  window.CLONER_SPECULATIVE?.render?.();
  renderActivity();
  renderPostsFull(isFull, isReturning);
  renderActiveCampaignVideo();
  renderPayouts(isFull, isNew, isReturning);
  renderWelcomeBanner(isFull);
  renderLifetimeCard();
  renderAccountPanel(nicheLabel, plan);
}

function renderPostsFull(isFull = true, isReturning = false) {
  const list = document.getElementById('post-list-full');
  if (!list) return;

  if (state.serverPosts?.length) {
    list.innerHTML = state.serverPosts.map((p) => `
    <li class="post-item">
      <div class="post-item__thumb">${p.videoUrl
    ? `<video class="post-item__thumb-video" src="${p.videoUrl}" muted playsinline preload="metadata"></video>`
    : (p.emoji || '📄')}</div>
      <div class="post-item__info">
        <strong>${p.title}</strong>
        <span>${p.platform} · ${p.time || 'Reciente'}</span>
      </div>
      <span class="tag">${p.status === 'published' ? 'Publicado' : 'Programado'}</span>
    </li>
  `).join('');
    return;
  }

  if (state.accountMode === 'new' && !isFull) {
    const niche = getDisplayNiche() || getVerticalNiche() || 'tu nicho';
    list.innerHTML = `
      <li class="post-item">
        <div class="post-item__thumb">📱</div>
        <div class="post-item__info">
          <strong>Tendencia en ${niche}: reel patrocinado</strong>
          <span>Instagram · Hoy en tu vertical</span>
        </div>
        <span class="tag">En vivo</span>
      </li>
      <li class="post-item">
        <div class="post-item__thumb">📸</div>
        <div class="post-item__info">
          <strong>Colaboración destacada con marcas</strong>
          <span>Instagram · Ayer</span>
        </div>
        <span class="tag">Publicado</span>
      </li>
      <li class="post-item post-item--muted">
        <div class="post-item__info">
          <span>Tus publicaciones aparecerán aquí en cuanto tu clon esté listo.</span>
        </div>
      </li>`;
    return;
  }
  if (state.accountMode === 'new' && isFull) {
    list.innerHTML = `<li class="post-item"><div class="post-item__info"><span>Primera publicación programada en las próximas 24 h.</span></div></li>`;
    return;
  }
  list.innerHTML = '<li class="post-item"><div class="post-item__info"><span class="dash-empty">Sin publicaciones registradas.</span></div></li>';
}

function renderPayouts(isFull = true, isNew = false, isReturning = false) {
  const list = document.getElementById('payout-list');
  if (!list) return;

  if (state.serverPayouts?.length) {
    list.innerHTML = state.serverPayouts.map((p) => `
    <li class="payout-item">
      <div>
        <strong>${p.period}</strong>
        <span>${p.status}</span>
      </div>
      <strong>${formatCLP(p.amount)}</strong>
    </li>
  `).join('');
    return;
  }

  if (!isFull && isNew) {
    const pending = 340 + Math.floor(Math.random() * 280);
    list.innerHTML = `
      <li class="payout-item">
        <div>
          <strong>Primer abono · en camino</strong>
          <span>Procesando</span>
        </div>
        <strong>${formatCLP(pending)}</strong>
      </li>
      <li class="payout-item payout-item--muted">
        <div><span class="dash-empty">Aquí verás cada pago que recibas por tus campañas.</span></div>
      </li>`;
    return;
  }

  list.innerHTML = '<li class="payout-item"><div><span class="dash-empty">Sin liquidaciones registradas.</span></div></li>';
}

function formatNumber(n) {
  if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
  return Math.floor(n).toLocaleString();
}

function animateCounter(id, start, end, prefix = '', formatter) {
  const el = document.getElementById(id);
  if (!el) return;
  const duration = 1500;
  const startTime = performance.now();

  function update(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const value = start + (end - start) * eased;
    el.textContent = prefix + (formatter ? formatter(value) : Math.floor(value));
    if (progress < 1) requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}

function renderPosts(isFull = true, isNew = false, isReturning = false) {
  const list = document.getElementById('post-list');
  if (!list) return;

  if (isNew) {
    list.innerHTML = `<li class="post-item"><div class="post-item__info"><span>${isFull ? 'Tu primera publicación está programada. ¡Muy pronto!' : 'Tu clon se prepara. Mientras tanto hay movimiento en tu vertical.'}</span></div></li>`;
    return;
  }
  if (!isFull) {
    list.innerHTML = `<li class="post-item"><div class="post-item__info"><span>Tu clon publicará pronto. Tu perfil ya está conectado con campañas.</span></div></li>`;
    return;
  }
  list.innerHTML = '<li class="post-item"><div class="post-item__info"><span class="dash-empty">Sin publicaciones.</span></div></li>';
}

function renderActivity() {
  window.CLONER_SPECULATIVE?.renderActivityFeed?.();
}

// --- Revenue chart ---
function initRevenueChart() {
  initChartBars(document.querySelector('#revenue-chart-full .chart__bars'));
}

function initChartBars(container) {
  if (!container || container.children.length) return;
  if (state.revenueChart?.values?.length) {
    applyRevenueChartData(state.revenueChart);
    return;
  }
  container.innerHTML = '';
}

function animateChart(container) {
  const root = container || document.querySelector('#revenue-chart-full .chart__bars');
  if (!root) return;
  root.querySelectorAll('.chart__bar').forEach((bar, i) => {
    setTimeout(() => {
      bar.style.height = `${bar.dataset.height}%`;
    }, i * 80);
  });
}

// --- Métricas en vivo (solo API autenticada) ---
window.liveInterval = null;

function startLiveSimulation() {
  animateChart();
  if (state.revenueChart?.values) {
    applyRevenueChartData(state.revenueChart);
  }

  if (window.liveInterval) clearInterval(window.liveInterval);

  const api = window.CLONER_API;
  if (!api || !window.CLONER_hasAuth?.()) return;

  window.liveInterval = setInterval(async () => {
    if (state.currentView !== 'dashboard') return;
    try {
      const { metrics } = await api.dashboardTick();
      if (!metrics) return;
      if (state.returningStats) {
        state.returningStats.followers = metrics.followers;
        state.returningStats.engagement = metrics.engagement;
        state.returningStats.revenue = metrics.revenue;
        state.returningStats.posts = metrics.posts;
      }
      const rev = document.getElementById('stat-revenue');
      const fol = document.getElementById('stat-followers');
      const eng = document.getElementById('stat-engagement');
      const postsEl = document.getElementById('stat-posts');
      if (rev) rev.textContent = formatCLP(metrics.revenue);
      if (fol) fol.textContent = formatNumber(metrics.followers);
      if (eng) eng.textContent = metrics.engagement.toFixed(1) + '%';
      if (postsEl) postsEl.textContent = String(metrics.posts);
    } catch {
      /* sin incrementos ficticios */
    }
  }, 8000);
}

function formatChartCLP(value) {
  if (value >= 1e6) return `$${(value / 1e6).toFixed(1).replace('.', ',')}M`;
  if (value >= 1e3) return `$${Math.round(value / 1e3)}K`;
  return formatCLP(value);
}

function applyRevenueChartData(chart) {
  const chartRoots = document.querySelectorAll('#revenue-chart-full');
  chartRoots.forEach((chartRoot) => {
    const barsRoot = chartRoot.querySelector('.chart__bars');
    const yLabels = chartRoot.querySelector('.chart__y-labels');
    const xLabels = chartRoot.querySelector('.chart__x-labels');
    if (!barsRoot || !chart.values?.length) return;

    const max = Math.max(...chart.values, 1);
    const yTicks = [max, Math.round(max / 2), 0];

    if (yLabels) {
      yLabels.innerHTML = yTicks.map((v) => `<span>${formatChartCLP(v)}</span>`).join('');
    }

    barsRoot.innerHTML = chart.values.map((v, i) => {
      const h = Math.round((v / max) * 100);
      return `<div class="chart__bar" data-height="${h}" style="height:0" title="${chart.months[i]}: ${formatCLP(v)}"></div>`;
    }).join('');

    if (xLabels) {
      xLabels.innerHTML = chart.months.map((m) => `<span>${m}</span>`).join('');
    }

    animateChart(barsRoot);
  });
}

// --- Toast ---
function showToast(message) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

window.state = state;
window.applyCloneName = applyCloneName;
window.ensureLocalCloneName = ensureLocalCloneName;
window.showToast = showToast;
window.applyOverviewToState = applyOverviewToState;
window.populateDashboard = populateDashboard;
window.ensureCampaignCloneVideo = ensureCampaignCloneVideo;
window.renderActiveCampaignVideo = renderActiveCampaignVideo;
window.viewCloneVideo = viewCloneVideo;
window.showView = showView;
window.startLiveSimulation = startLiveSimulation;
window.skipVoiceStep = skipVoiceStep;
window.runCampaignRouting = runCampaignRouting;
window.renderOnboardingPlans = renderOnboardingPlans;
window.renderFragments = renderFragments;
window.runAnalysis = runAnalysis;

document.addEventListener('DOMContentLoaded', init);
if (document.readyState !== 'loading') {
  init();
}
