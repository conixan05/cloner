/* Planes CLONER — markup compartido landing + app */
(function () {
  const PLAN_STYLE = {
    free: { tone: 'mist', pitch: 'Sin tarjeta · evalúa en 7 min' },
    creator: { tone: 'violet', pitch: 'El más elegido por creadores' },
    pro: { tone: 'cyan', pitch: 'Escala con campañas premium' },
    enterprise: { tone: 'ink', pitch: 'Equipos y marcas a escala' },
  };

  const PLAN_FEAT_ICONS = [
    '<svg class="plan-tile__feat-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    '<svg class="plan-tile__feat-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/></svg>',
    '<svg class="plan-tile__feat-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 16V9M12 16V5M17 16v-4"/></svg>',
    '<svg class="plan-tile__feat-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
  ];

  function parseYieldPercent(yieldLabel) {
    if (/negociable/i.test(String(yieldLabel || ''))) return 72;
    const m = String(yieldLabel || '').match(/(\d+(?:[.,]\d+)?)\s*%/g);
    if (!m || !m.length) return 40;
    const nums = m.map((x) => parseFloat(x.replace(',', '.')));
    return Math.min(100, Math.max(12, Math.max(...nums) * 8));
  }

  function appLink(params) {
    if (window.CLONER_URLS?.app) return window.CLONER_URLS.app(params);
    if (window.CLONER_APP_URL) return window.CLONER_APP_URL(params);
    const q = new URLSearchParams(params || {});
    const s = q.toString();
    return `app.html${s ? `?${s}` : ''}`;
  }

  function neoLayers(featured) {
    if (featured) {
      return '<span class="btn-neo__glow" aria-hidden="true"></span><span class="btn-neo__bg" aria-hidden="true"></span><span class="btn-neo__shine" aria-hidden="true"></span>';
    }
    return '<span class="btn-neo__border" aria-hidden="true"></span>';
  }

  function tileHTML(plan, options = {}) {
    const {
      selectable = false,
      selected = false,
      showCta = true,
      ctaLabel,
      featuredBadge = 'Popular',
    } = options;

    const style = PLAN_STYLE[plan.id] || { tone: 'mist', pitch: '' };
    const featured = plan.featured ? ' plan-tile--featured' : '';
    const selectedCls = selected ? ' plan-tile--selected' : '';
    const yieldPct = parseYieldPercent(plan.yield);
    const features = (plan.features || []).slice(0, selectable ? 3 : 4);
    const featList = features
      .map(
        (f, i) =>
          `<li><span class="plan-tile__feat-icon">${PLAN_FEAT_ICONS[i % PLAN_FEAT_ICONS.length]}</span><span>${f}</span></li>`
      )
      .join('');

    const cta = showCta
      ? `<a href="${appLink({ plan: plan.id })}" class="btn ${plan.featured ? 'btn--neo btn--neo-primary' : 'btn--neo btn--neo-glass'} btn--full plan-tile__cta" data-cloner-auth="signup">
          ${neoLayers(plan.featured)}
          <span class="btn-neo__label">${ctaLabel || 'Crear mi clon'}</span>
        </a>`
      : '';

    return `
      <article class="plan-tile plan-tile--tone-${style.tone}${featured}${selectedCls}${selectable ? '' : ' animate-on-scroll'}" data-plan-id="${plan.id}" ${selectable ? 'role="button" tabindex="0"' : ''}>
        <div class="plan-tile__visual">
          <div class="plan-tile__visual-bg"></div>
          <div class="plan-tile__orb" aria-hidden="true"></div>
          <span class="plan-tile__plan-name" aria-hidden="true">${plan.name}</span>
          ${plan.featured ? `<span class="plan-tile__badge">${featuredBadge}</span>` : ''}
        </div>
        <div class="plan-tile__body">
          <header class="plan-tile__head">
            <h3>${plan.name}</h3>
            ${style.pitch ? `<p class="plan-tile__pitch">${style.pitch}</p>` : ''}
          </header>
          <div class="plan-tile__price">${plan.price}<span>${plan.period}</span></div>
          <div class="plan-tile__yield">
            <div class="plan-tile__yield-label">
              <span>Rendimiento estimado</span>
              <span>${plan.yield}</span>
            </div>
            <div class="plan-tile__yield-bar" role="presentation">
              <div class="plan-tile__yield-fill" style="width: ${yieldPct}%"></div>
            </div>
          </div>
          <ul class="plan-tile__features">${featList}</ul>
          ${cta}
        </div>
      </article>
    `;
  }

  window.CLONER_PLAN_CARDS = {
    tileHTML,
    parseYieldPercent,
    PLAN_STYLE,
  };
})();
