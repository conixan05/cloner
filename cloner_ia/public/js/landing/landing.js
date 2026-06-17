/* CLONER — Landing pública (marketing) */
(function () {
  let PRICING_PLANS = [
    { id: 'free', name: 'Free', price: '$0', period: '', featured: false, features: ['Registro facial y de voz', 'Evaluación de encaje con campañas', 'Panel de ingresos en CLP', 'Sin tarjeta para empezar'], yield: '0,5% – 2%' },
    { id: 'creator', name: 'Creator', price: '$12.990', period: '/ mes', featured: true, features: ['Prioridad en matching de campañas', 'Métricas avanzadas y exportación', 'Liquidaciones quincenales', 'Soporte por chat'], yield: '2% – 5%' },
    { id: 'pro', name: 'Pro Creador', price: '$49.990', period: '/ mes', featured: false, features: ['Clon con publicación autónoma', 'Colaboraciones automáticas', 'Generación premium de contenido', 'API de métricas'], yield: '5% – 10%' },
    { id: 'enterprise', name: 'Enterprise', price: 'A medida', period: '', featured: false, features: ['Licencia white-label', 'SLA dedicado', 'Integración SSO y API', 'Gestor de cuenta'], yield: 'Negociable' },
  ];

  let MARKETPLACE_ITEMS = [];
  let SUCCESS_CASES = [];

  const TRAIT_IMAGE_BASE = '/assets/marketplace/';
  const IMG_FALLBACK = TRAIT_IMAGE_BASE + 'sonrisa.svg';

  const HERO_AVATARS = [
    '/assets/avatars/01.svg',
    '/assets/avatars/02.svg',
    '/assets/avatars/03.svg',
    '/assets/avatars/04.svg',
  ];

  const HERO_PORTRAIT = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&h=520&q=80';

  const CASE_PORTRAITS = [
    'https://images.unsplash.com/photo-1531127240697-4b47c2e73114?auto=format&fit=crop&w=160&h=160&q=80',
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&h=160&q=80',
    'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=160&h=160&q=80',
    'https://images.unsplash.com/photo-1554151228-14d9def656e4?auto=format&fit=crop&w=160&h=160&q=80',
  ];

  /** Imagen por tipo de rasgo — debe coincidir con el título de la card */
  const TRAIT_MEDIA = {
    sonrisa: {
      visual: 'sonrisa',
      label: 'Rasgo facial',
      image: TRAIT_IMAGE_BASE + 'sonrisa.svg',
      objectPosition: 'center center',
      sceneMod: '',
    },
    voz: {
      visual: 'voz',
      label: 'Índice vocal',
      image: TRAIT_IMAGE_BASE + 'voz.svg',
      objectPosition: 'center center',
      sceneMod: 'trait-scene--audio',
    },
    gestos: {
      visual: 'gestos',
      label: 'Captura motion',
      image: TRAIT_IMAGE_BASE + 'gestos.svg',
      objectPosition: 'center center',
      sceneMod: 'trait-scene--motion',
    },
    mirada: {
      visual: 'mirada',
      label: 'Patrón ocular',
      image: TRAIT_IMAGE_BASE + 'mirada.svg',
      objectPosition: 'center center',
      sceneMod: 'trait-scene--eyes',
    },
    default: {
      visual: 'default',
      label: 'Fragmento',
      image: IMG_FALLBACK,
      objectPosition: 'center center',
      sceneMod: '',
    },
  };

  const DEFAULT_SUCCESS_CASES = [
    { name: 'Camila R.', niche: 'Lifestyle', earnings: '$840.000', quote: 'Mi clon cerró dos campañas mientras yo seguía con mi trabajo.' },
    { name: 'Diego M.', niche: 'Gaming', earnings: '$1.120.000', quote: 'No grabo todos los días y aun así veo abonos en el panel.' },
    { name: 'Valentina S.', niche: 'Moda', earnings: '$620.000', quote: 'La evaluación fue rápida y el panel me muestra cada peso.' },
  ];

  const DEFAULT_MARKETPLACE = [
    { slug: 'sonrisa', name: 'Sonrisa auténtica', value: '$18.000 – $42.000', demand: 'Alta · beauty & lifestyle', compat: '91% match IA' },
    { slug: 'voz', name: 'Tono de voz', value: '$22.000 – $55.000', demand: 'Muy alta · podcasts & ads', compat: '88% match IA' },
    { slug: 'gestos', name: 'Gesticulación', value: '$9.000 – $24.000', demand: 'Media · formato corto', compat: '85% match IA' },
    { slug: 'mirada', name: 'Patrón de mirada', value: '$14.000 – $31.000', demand: 'Alta · thumbnails', compat: '90% match IA' },
  ];

  function parseCompatPercent(compat) {
    const m = String(compat || '').match(/(\d+)/);
    return m ? Math.min(100, parseInt(m[1], 10)) : 85;
  }

  function demandLevel(demand) {
    const d = String(demand || '').toLowerCase();
    if (d.includes('muy alta')) return { label: 'Muy alta', tag: 'high' };
    if (d.includes('alta')) return { label: 'Alta', tag: 'high' };
    return { label: 'Media', tag: 'mid' };
  }

  function traitKeyFromName(name) {
    const n = String(name || '').toLowerCase();
    if (n.includes('sonrisa') || n.includes('smile')) return 'sonrisa';
    if (n.includes('voz') || n.includes('vocal') || n.includes('tono')) return 'voz';
    if (n.includes('gesto') || n.includes('gesticul') || n.includes('motion')) return 'gestos';
    if (n.includes('mirada') || n.includes('ocular') || n.includes('ojos')) return 'mirada';
    return 'default';
  }

  function resolveTraitMedia(item) {
    const key = item.slug || traitKeyFromName(item.name);
    const base = TRAIT_MEDIA[key] || TRAIT_MEDIA.default;
    const image = item.imageUrl || item.image_url || base.image;
    return { ...base, image };
  }

  /** Ruta de la app — servidor (:5173) o archivo local */
  function appUrl(params) {
    if (window.CLONER_URLS?.app) return window.CLONER_URLS.app(params);
    const q = new URLSearchParams(params);
    const s = q.toString();
    return 'app.html' + (s ? '?' + s : '');
  }

  window.CLONER_APP_URL = appUrl;

  function scrollToSection(sectionId) {
    if (!sectionId) return;
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  }

  function scrollToHashOnLoad() {
    const id = (window.location.hash || '').replace(/^#/, '');
    if (!id) return;
    requestAnimationFrame(() => scrollToSection(id));
  }

  function rememberPlanFromLink(el) {
    const tile = el?.closest?.('[data-plan-id]');
    if (tile?.dataset?.planId) {
      try {
        sessionStorage.setItem('cloner_pending_plan', tile.dataset.planId);
      } catch (_) { /* ignore */ }
    }
  }

  async function checkApiStatus() {
    const banner = document.getElementById('api-offline-banner');
    const api = window.CLONER_API;
    if (!banner) return;
    if (!api) {
      banner.hidden = false;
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

  function showToast(message) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
  }

  function planCardHTML(plan) {
    if (window.CLONER_PLAN_CARDS?.tileHTML) {
      return window.CLONER_PLAN_CARDS.tileHTML(plan, {
        showCta: true,
        featuredBadge: 'Popular',
        ctaLabel: 'Crear mi clon',
      });
    }
    return '';
  }

  function nameInitials(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).replace(/\./g, '').toUpperCase();
  }

  function renderPricing() {
    const grid = document.getElementById('pricing-grid');
    if (!grid) return;
    grid.innerHTML = PRICING_PLANS.map(planCardHTML).join('');
    observeElements(grid.querySelectorAll('.animate-on-scroll'));
    window.CLONER_LANDING_MOTION?.refreshPlanYieldBars?.();
  }

  function renderMarketplace() {
    const grid = document.getElementById('marketplace-grid');
    if (!grid || !MARKETPLACE_ITEMS.length) return;
    grid.innerHTML = MARKETPLACE_ITEMS.map((item) => {
      const media = resolveTraitMedia(item);
      const demand = demandLevel(item.demand);
      return `
      <article class="trait-card trait-card--${media.visual} animate-on-scroll glass">
        <div class="trait-card__icon" aria-hidden="true">
          ${window.CLONER_TRAIT_ICONS?.svg(media.visual) || ''}
        </div>
        <div class="trait-card__body">
          <div class="trait-card__head">
            <h3>${item.name}</h3>
          </div>
          <p class="trait-card__meta">${demand.label} demanda · ${media.label}</p>
          <p class="trait-card__value">${item.value}</p>
          <a href="${appUrl()}" class="btn btn--neo btn--neo-glass btn--sm btn--full trait-card__cta" data-cloner-auth="signup">
            <span class="btn-neo__border" aria-hidden="true"></span>
            <span class="btn-neo__label">Contribuir</span>
          </a>
        </div>
      </article>`;
    }).join('');
    observeElements(grid.querySelectorAll('.animate-on-scroll'));
    initImageFallbacks();
  }

  function renderSuccessCases() {
    const grid = document.getElementById('cases-grid');
    if (!grid) return;
    grid.innerHTML = SUCCESS_CASES.map((c) => `
      <article class="case-spotlight__card animate-on-scroll">
        <p class="case-spotlight__initials" aria-hidden="true">${nameInitials(c.name)}</p>
        <h3>${c.name}</h3>
        <p class="case-spotlight__niche">${c.niche}</p>
        <p class="case-spotlight__earn">
          <span>Ingresos / mes</span>
          ${c.earnings || c.revenue}
        </p>
      </article>
    `).join('');
    observeElements(grid.querySelectorAll('.animate-on-scroll'));
    initImageFallbacks();
  }

  let scrollRevealObserver;

  function isInViewport(el, margin = 48) {
    const rect = el.getBoundingClientRect();
    return rect.top < window.innerHeight - margin && rect.bottom > margin;
  }

  function revealOnScroll(el) {
    if (!el || el.classList.contains('visible')) return;
    if (isInViewport(el)) {
      el.classList.add('visible');
      scrollRevealObserver?.unobserve(el);
      return;
    }
    scrollRevealObserver?.observe(el);
  }

  function observeElements(elements) {
    if (!scrollRevealObserver) {
      scrollRevealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('visible');
            scrollRevealObserver.unobserve(entry.target);
          });
        },
        { threshold: 0.06, rootMargin: '0px 0px -6% 0px' }
      );
    }
    elements.forEach((el) => revealOnScroll(el));
  }

  function refreshScrollAnimations() {
    document.querySelectorAll('.site-landing .animate-on-scroll:not(.visible)').forEach(revealOnScroll);
  }

  function initScrollAnimations() {
    observeElements(document.querySelectorAll('.site-landing .animate-on-scroll'));
    window.addEventListener('load', refreshScrollAnimations, { once: true });
    window.addEventListener('resize', refreshScrollAnimations, { passive: true });
  }

  function initStickyHeader() {
    const header = document.querySelector('.site-landing .header');
    if (!header) return;
    const onScroll = () => header.classList.toggle('header--scrolled', window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function openInfoDialog(title, html) {
    document.getElementById('info-dialog-title').textContent = title;
    document.getElementById('info-dialog-body').innerHTML = html;
    document.getElementById('info-dialog').hidden = false;
  }

  async function bootstrapCatalog() {
    const api = window.CLONER_API;
    if (!api) return;
    try {
      const [plans, market, cases, stats] = await Promise.all([
        api.getPlans(),
        api.getMarketplace(),
        api.getSuccessCases(),
        api.getPlatformStats(),
      ]);
      if (plans?.length) {
        PRICING_PLANS = plans;
        renderPricing();
      }
      if (market?.length) {
        MARKETPLACE_ITEMS = market;
        renderMarketplace();
      }
      if (cases?.length) {
        SUCCESS_CASES = cases.map((c) => ({
          ...c,
          gradient: c.avatarGradient,
        }));
        renderSuccessCases();
      }
      if (stats) {
        const el = document.getElementById('hero-eval-count');
        if (el) {
          el.dataset.countTo = String(stats.evaluationsCompleted);
          el.dataset.countFormat = 'million';
        }
        const clonesEl = document.querySelector('.hero-metric--live strong[data-count-to]');
        if (clonesEl && stats.activeClones) {
          clonesEl.dataset.countTo = String(stats.activeClones);
        }
        const partnersEl = document.querySelector('.hero-metrics .hero-metric:last-child strong[data-count-to]');
        if (partnersEl && stats.partnersListed) {
          partnersEl.dataset.countTo = String(stats.partnersListed);
        }
        const meta = document.getElementById('trust-stream-meta');
        if (meta && stats.partnersListed) {
          meta.textContent = `${stats.partnersListed} marcas activas ahora`;
        }
        window.CLONER_LANDING_MOTION?.refreshMetricCounters?.();
      }
    } catch (e) {
      console.warn('Catálogo landing:', e);
    }
  }

  function bindEvents() {
    document.addEventListener('click', (e) => {
      const authLink = e.target.closest(
        'a[data-cloner-auth], a[href*="app.html"], a[href*="/app"]'
      );
      if (authLink && authLink.href.includes('plan=')) {
        rememberPlanFromLink(authLink);
      }

      const el = e.target.closest('[data-action]');
      if (!el) return;
      const action = el.dataset.action;
      if (action === 'dismiss-api-banner') {
        document.getElementById('api-offline-banner').hidden = true;
      }
      if (action === 'close-info') {
        document.getElementById('info-dialog').hidden = true;
      }
      if (action === 'toggle-menu') {
        const scrim = document.getElementById('drawer-scrim');
        const drawer = document.getElementById('nav-drawer');
        scrim?.removeAttribute('hidden');
        drawer?.classList.add('open');
        document.body.classList.add('drawer-open');
        requestAnimationFrame(() => scrim?.classList.add('open'));
      }
      if (action === 'close-drawer') {
        const scrim = document.getElementById('drawer-scrim');
        scrim?.classList.remove('open');
        document.getElementById('nav-drawer')?.classList.remove('open');
        document.body.classList.remove('drawer-open');
        setTimeout(() => scrim?.setAttribute('hidden', ''), 300);
      }
      if (action === 'nav-section') {
        e.preventDefault();
        const sectionId = (el.getAttribute('href') || '').replace(/^#/, '');
        document.getElementById('nav-drawer')?.classList.remove('open');
        document.getElementById('drawer-scrim')?.classList.remove('open');
        document.body.classList.remove('drawer-open');
        setTimeout(() => document.getElementById('drawer-scrim')?.setAttribute('hidden', ''), 300);
        if (sectionId) {
          scrollToSection(sectionId);
          if (history.replaceState) history.replaceState(null, '', `#${sectionId}`);
        }
      }
    });

    document.querySelectorAll('a[href^="#"]').forEach((link) => {
      const id = link.getAttribute('href').slice(1);
      if (!id || !document.getElementById(id)) return;
      link.addEventListener('click', (e) => {
        e.preventDefault();
        scrollToSection(id);
        if (history.replaceState) history.replaceState(null, '', `#${id}`);
      });
    });
  }

  function initImageFallbacks() {
    document.querySelectorAll('img[data-cloner-img]').forEach((img) => {
      img.addEventListener('error', function onErr() {
        if (img.dataset.fallbackApplied) return;
        img.dataset.fallbackApplied = '1';
        img.removeEventListener('error', onErr);
        if (img.dataset.clonerImg === 'hero') {
          img.src = HERO_PORTRAIT;
          return;
        }
        if (img.closest('.avatar-stack')) {
          const i = parseInt(img.dataset.avatarIndex, 10);
          img.src = HERO_AVATARS[Number.isFinite(i) ? i % HERO_AVATARS.length : 0];
          return;
        }
        const key = img.dataset.traitKey;
        const media = key && TRAIT_MEDIA[key] ? TRAIT_MEDIA[key] : null;
        img.src = media?.image || IMG_FALLBACK;
      }, { once: true });
    });
  }

  function removeHeroPrismBadge() {
    document.querySelectorAll('.hero-prism__badge-clone').forEach((el) => el.remove());
  }

  function init() {
    window.CLONER_clearLocalSession?.();
    document.body.classList.remove('is-loading');
    removeHeroPrismBadge();
    if (!MARKETPLACE_ITEMS.length) MARKETPLACE_ITEMS = DEFAULT_MARKETPLACE.slice();
    if (!SUCCESS_CASES.length) SUCCESS_CASES = DEFAULT_SUCCESS_CASES.slice();
    renderPricing();
    renderMarketplace();
    renderSuccessCases();
    window.CLONER_PROCESS_ICONS?.hydrate?.();
    initScrollAnimations();
    initStickyHeader();
    bindEvents();
    initImageFallbacks();
    checkApiStatus();
    bootstrapCatalog();
    scrollToHashOnLoad();
    window.CLONER_URLS?.fixup?.();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
