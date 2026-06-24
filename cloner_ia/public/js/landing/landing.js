/* CLONER — Landing pública (marketing) */
(function () {
  let PRICING_PLANS = [
    { id: 'free', name: 'Free', price: '$0', period: '', featured: false, features: ['Registro facial y de voz', 'Evaluación de encaje con campañas', 'Panel de ingresos en CLP', 'Sin tarjeta para empezar'], yield: '0,5% – 2%' },
    { id: 'creator', name: 'Creator', price: '$12.990', period: '/ mes', featured: true, features: ['Prioridad en matching de campañas', 'Métricas avanzadas y exportación', 'Liquidaciones quincenales', 'Soporte por chat'], yield: '2% – 5%' },
    { id: 'pro', name: 'Pro Creador', price: '$49.990', period: '/ mes', featured: false, features: ['Clon con publicación autónoma', 'Colaboraciones automáticas', 'Generación premium de contenido', 'API de métricas'], yield: '5% – 10%' },
    { id: 'enterprise', name: 'Enterprise', price: 'A medida', period: '', featured: false, features: ['Licencia white-label', 'SLA dedicado', 'Integración SSO y API', 'Gestor de cuenta'], yield: 'Negociable' },
  ];

  let SUCCESS_CASES = [];

  const HERO_AVATARS = [
    '/assets/avatars/01.svg',
    '/assets/avatars/02.svg',
    '/assets/avatars/03.svg',
    '/assets/avatars/04.svg',
  ];

  const HERO_PORTRAIT = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&h=520&q=80';

  const CASE_PORTRAITS = [
    '/assets/cases/Camila.jpg',
    '/assets/cases/Diego.jpg',
    '/assets/cases/Valentina.jpg',
  ];

  const DEFAULT_SUCCESS_CASES = [
    { name: 'Camila R.', niche: 'Lifestyle', earnings: '$840.000', quote: 'Mi clon cerró dos campañas mientras yo seguía con mi vida. Me sentí estrella sin postear todos los días.', avatarUrl: CASE_PORTRAITS[0] },
    { name: 'Diego M.', niche: 'Gaming', earnings: '$1.120.000', quote: 'Nunca pensé que mi cara aparecería en una campaña de gaming. Y ahí estaba, cobrando.', avatarUrl: CASE_PORTRAITS[1] },
    { name: 'Valentina S.', niche: 'Moda', earnings: '$620.000', quote: 'Siete minutos de evaluación y al otro día ya tenía marcas interesadas. Increíble.', avatarUrl: CASE_PORTRAITS[2] },
  ];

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
        ctaLabel: 'Quiero brillar',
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

  function casePortraitUrl(c, index) {
    return c.avatarUrl || c.avatar_url || CASE_PORTRAITS[index % CASE_PORTRAITS.length];
  }

  function renderSuccessCases() {
    const grid = document.getElementById('cases-grid');
    if (!grid) return;
    grid.innerHTML = SUCCESS_CASES.map((c, i) => `
      <article class="case-spotlight__card animate-on-scroll">
        <div class="case-spotlight__avatar">
          <img
            src="${casePortraitUrl(c, i)}"
            alt=""
            loading="lazy"
            decoding="async"
            width="64"
            height="64"
            data-cloner-img="case"
            data-avatar-index="${i}"
          />
        </div>
        <h3>${c.name}</h3>
        <p class="case-spotlight__niche">${c.niche}</p>
        <p class="case-spotlight__earn">
          <span>Ingresos / mes</span>
          ${c.earnings || c.revenue}
        </p>
        ${c.quote ? `<p class="case-spotlight__quote">"${c.quote}"</p>` : ''}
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
      const [plans, cases, stats] = await Promise.all([
        api.getPlans(),
        api.getSuccessCases(),
        api.getPlatformStats(),
      ]);
      if (plans?.length) {
        PRICING_PLANS = plans;
        renderPricing();
      }
      if (cases?.length) {
        SUCCESS_CASES = cases.map((c, i) => ({
          ...c,
          gradient: c.avatarGradient,
          avatarUrl: c.avatarUrl || c.avatar_url || CASE_PORTRAITS[i % CASE_PORTRAITS.length],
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
          meta.textContent = `${stats.partnersListed} marcas buscando creadores ahora`;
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
        if (img.dataset.clonerImg === 'case') {
          const i = parseInt(img.dataset.avatarIndex, 10);
          img.src = CASE_PORTRAITS[Number.isFinite(i) ? i % CASE_PORTRAITS.length : 0];
          return;
        }
        img.src = HERO_PORTRAIT;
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
    if (!SUCCESS_CASES.length) SUCCESS_CASES = DEFAULT_SUCCESS_CASES.slice();
    renderPricing();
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
