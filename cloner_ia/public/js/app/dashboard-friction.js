/**
 * CLONER — Fricciones y limitaciones del panel /app
 */
(function () {
  const FREE_BRANDS = [
    'Distribuidora El Rápido',
    'Supermercado Don Tito',
    'Ferretería Los Andes',
    'Clínica Dental Sonrisas',
    'Óptica Nueva Visión',
    'Automotriz del Sur',
  ];

  const LOCKED_BRANDS = [
    { name: 'Adidas', context: 'match-adidas', amount: '+$18.000' },
    { name: 'Falabella', context: 'match-falabella', amount: '+$34.000' },
    { name: 'Netflix', context: 'match-netflix', amount: '+$22.000' },
  ];

  const FREE_MATCH_AMOUNTS = ['+$4.200', '+$3.800', '+$5.100'];

  const WITHDRAW_MIN_FREE = 50000;
  const CREATOR_PRICE = '$12.990/mes';
  const CAMPAIGN_DURATION_MS = 2 * 60 * 60 * 1000;
  const IDLE_SHOW_PAUSE_MS = 60 * 1000;
  const IDLE_AFTER_DISMISS_MS = 2 * 60 * 1000;

  const UPGRADE_COPY = {
    'match-adidas': 'Accedes a matches con Adidas y marcas globales de tu vertical. En plan Free solo ves comercios locales.',
    'match-falabella': 'Falabella y retailers premium reservan cupos para perfiles Creator. Estás perdiendo liquidaciones de alto volumen.',
    'match-spotify': 'Spotify y plataformas de streaming priorizan clones Creator en campañas de audio.',
    'match-netflix': 'Netflix y marcas de entretenimiento no indexan matches en plan Free.',
    'match-generic': 'Las marcas con mayor liquidación en tu vertical están reservadas para el plan Creator.',
    traits: 'La optimización automática de rasgos con baja demanda solo corre en perfiles Creator.',
    campaign: 'Tu campaña activa venció. El siguiente match premium se asigna a perfiles Creator primero.',
    default: 'Esta función desbloquea liquidaciones y matches que tu plan actual no indexa.',
  };

  let campaignExpiryAt = 0;
  let campaignTimer = null;
  let pauseTimer = null;
  let lastActivity = Date.now();
  let pauseDismissedAt = 0;
  let pauseVisible = false;
  let boundActivity = false;

  function getState() {
    return window.state;
  }

  function isFrictionActive() {
    const st = getState();
    return (
      st?.userHasClone &&
      st.accountMode !== 'pending_onboarding' &&
      st.currentView === 'dashboard'
    );
  }

  function isFreePlan(planId) {
    return (planId || getState()?.selectedPlan || 'free') === 'free';
  }

  function hashSeed(str) {
    let h = 0;
    const s = String(str || 'CLN');
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h;
  }

  function pickFreeMatches(accountId) {
    const seed = hashSeed(accountId);
    const indices = [...FREE_BRANDS.keys()];
    for (let i = indices.length - 1; i > 0; i--) {
      const j = (seed + i * 17) % (i + 1);
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    return indices.slice(0, 3).map((idx, i) => ({
      name: FREE_BRANDS[idx],
      amount: FREE_MATCH_AMOUNTS[i % FREE_MATCH_AMOUNTS.length],
    }));
  }

  function renderReferentAndMatches(plan) {
    const card = document.getElementById('dash-campaigns-card');
    const list = document.getElementById('dash-matches-list');
    const counter = document.getElementById('dash-matches-counter');
    const matchesWrap = document.getElementById('dash-matches');
    if (!card || !list) return;

    const st = getState();
    if (!isFrictionActive()) {
      card.hidden = true;
      return;
    }

    card.hidden = false;
    const free = isFreePlan(plan?.id);

    if (!free) {
      if (counter) counter.hidden = true;
      const allMatches = [
        ...pickFreeMatches(st.accountId),
        ...LOCKED_BRANDS.map((b) => ({ name: b.name, amount: b.amount, open: true })),
      ];
      list.innerHTML = allMatches
        .map(
          (m) => `
        <li class="dash-match dash-match--open">
          <span class="dash-match__brand">${m.name}</span>
          <span class="dash-match__amount">${m.amount}</span>
        </li>`
        )
        .join('');
      if (matchesWrap) matchesWrap.classList.remove('dash-matches--free');
      return;
    }

    if (counter) {
      counter.hidden = false;
      counter.textContent = '3/3 matches usados · Se reinicia mañana';
    }

    const freeMatches = pickFreeMatches(st.accountId);
    const freeHtml = freeMatches
      .map(
        (m) => `
      <li class="dash-match dash-match--open">
        <span class="dash-match__brand">${m.name}</span>
        <span class="dash-match__amount">${m.amount}</span>
      </li>`
      )
      .join('');

    const lockedHtml = LOCKED_BRANDS.map(
      (b) => `
      <li class="dash-match dash-match--locked" data-action="upgrade-blocked" data-upgrade-context="${b.context}" role="button" tabindex="0">
        <span class="dash-match__lock" aria-hidden="true">🔒</span>
        <span class="dash-match__brand">${b.name}</span>
        <span class="tag tag--plan-lock">Disponible en plan Creator</span>
      </li>`
    ).join('');

    list.innerHTML = freeHtml + lockedHtml;
    if (matchesWrap) matchesWrap.classList.add('dash-matches--free');
  }

  function renderTraitsFriction(plan) {
    const card = document.getElementById('dash-traits-friction');
    if (!card) return;
    card.hidden = !isFrictionActive() || !isFreePlan(plan?.id);
  }

  function renderRevenueFriction(plan) {
    const card = document.getElementById('dash-revenue-balance');
    const totalEl = document.getElementById('dash-balance-total');
    const noticeEl = document.getElementById('dash-withdraw-notice');
    const progressEl = document.getElementById('dash-withdraw-progress');
    if (!card || !totalEl) return;

    const st = getState();
    if (!isFrictionActive()) {
      card.hidden = true;
      return;
    }

    card.hidden = false;
    let balance =
      st.returningStats?.lifetimeEarnings ??
      st.lifetimeEarnings ??
      st.returningStats?.revenue ??
      0;
    if (!balance) {
      balance = 14200 + (hashSeed(st.accountId) % 14800);
    }

    const formatCLP = (v) => '$' + Math.floor(v).toLocaleString('es-CL');
    totalEl.textContent = formatCLP(balance);

    const free = isFreePlan(plan?.id);
    const pct = Math.min(100, Math.round((balance / WITHDRAW_MIN_FREE) * 100));

    if (progressEl) progressEl.style.width = `${pct}%`;

    if (noticeEl) {
      if (free && balance < WITHDRAW_MIN_FREE) {
        noticeEl.textContent = `Retiro mínimo: $50.000 CLP · Tu balance actual no alcanza el mínimo.`;
      } else if (free) {
        noticeEl.textContent = 'Retiro mínimo: $50.000 CLP';
      } else {
        noticeEl.textContent = 'Retiro disponible desde $5.000 CLP';
      }
    }
  }

  function formatCountdown(ms) {
    if (ms <= 0) return '0:00:00';
    const h = Math.floor(ms / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    const pad = (n) => String(n).padStart(2, '0');
    return `${h}:${pad(m)}:${pad(s)}`;
  }

  function tickCampaignExpiry() {
    const banner = document.getElementById('dash-expiry-banner');
    const title = document.getElementById('dash-expiry-title');
    const countdown = document.getElementById('dash-expiry-countdown');
    if (!banner || !title) return;

    if (!isFrictionActive()) {
      banner.hidden = true;
      return;
    }

    banner.hidden = false;
    const left = campaignExpiryAt - Date.now();

    if (left <= 0) {
      title.innerHTML =
        'Campaña perdida. Actualiza tu plan para no perder la próxima.';
      if (countdown) countdown.textContent = '';
      title.setAttribute('data-action', 'upgrade-blocked');
      title.setAttribute('data-upgrade-context', 'campaign');
      title.classList.add('dash-expiry--lost');
      return;
    }

    title.classList.remove('dash-expiry--lost');
    title.removeAttribute('data-action');
    title.removeAttribute('data-upgrade-context');
    if (countdown) {
      countdown.textContent = formatCountdown(left);
    } else {
      title.innerHTML = `Tienes una campaña activa que vence en <span class="dash-expiry__countdown" id="dash-expiry-countdown">${formatCountdown(left)}</span>`;
    }
  }

  function startCampaignCountdown() {
    if (campaignTimer) clearInterval(campaignTimer);
    campaignExpiryAt = Date.now() + CAMPAIGN_DURATION_MS;
    tickCampaignExpiry();
    campaignTimer = setInterval(tickCampaignExpiry, 1000);
  }

  function showPauseBanner() {
    const banner = document.getElementById('dash-pause-banner');
    if (!banner || pauseVisible) return;
    banner.hidden = false;
    pauseVisible = true;
  }

  function hidePauseBanner() {
    const banner = document.getElementById('dash-pause-banner');
    if (!banner) return;
    banner.hidden = true;
    pauseVisible = false;
  }

  function onDashboardActivity() {
    lastActivity = Date.now();
    if (pauseVisible) hidePauseBanner();
  }

  function startPauseWatcher() {
    if (pauseTimer) clearInterval(pauseTimer);
    lastActivity = Date.now();
    pauseDismissedAt = 0;
    hidePauseBanner();

    if (!boundActivity) {
      boundActivity = true;
      const root = document.getElementById('view-dashboard');
      ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach((ev) => {
        root?.addEventListener(ev, onDashboardActivity, { passive: true });
      });
    }

    pauseTimer = setInterval(() => {
      if (!isFrictionActive()) {
        hidePauseBanner();
        return;
      }
      const idle = Date.now() - lastActivity;
      if (pauseVisible) return;

      if (pauseDismissedAt) {
        const sinceDismiss = Date.now() - pauseDismissedAt;
        if (sinceDismiss < IDLE_AFTER_DISMISS_MS) return;
        if (idle >= IDLE_SHOW_PAUSE_MS) showPauseBanner();
        return;
      }

      if (idle >= IDLE_SHOW_PAUSE_MS) showPauseBanner();
    }, 4000);
  }

  function dismissPauseBanner() {
    hidePauseBanner();
    pauseDismissedAt = Date.now();
    lastActivity = Date.now();
  }

  function openUpgradeModal(context) {
    const dialog = document.getElementById('upgrade-dialog');
    const body = document.getElementById('upgrade-dialog-body');
    const title = document.getElementById('upgrade-dialog-title');
    if (!dialog || !body) return;

    const key = context || 'default';
    const copy = UPGRADE_COPY[key] || UPGRADE_COPY.default;

    if (title) {
      title.textContent =
        key.startsWith('match-') ? `Match bloqueado · ${key.replace('match-', '').replace(/^\w/, (c) => c.toUpperCase())}` : 'Plan Creator';
    }
    body.textContent = copy;
    dialog.hidden = false;
  }

  function closeUpgradeModal() {
    const dialog = document.getElementById('upgrade-dialog');
    if (dialog) dialog.hidden = true;
  }

  function activateCreator() {
    const st = getState();
    if (st) st.selectedPlan = 'creator';
    closeUpgradeModal();
    window.showToast?.('Plan Creator seleccionado. Completa la activación desde Ajustes.');
    switchDashboardTab?.('settings');
  }

  function switchDashboardTab(tab) {
    document.querySelector(`[data-action="dashboard-tab"][data-tab="${tab}"]`)?.click();
  }

  function handleBlockedClick(el) {
    const context = el?.dataset?.upgradeContext || 'default';
    openUpgradeModal(context);
  }

  function render(plan) {
    if (!isFrictionActive()) {
      document.getElementById('dash-expiry-banner')?.setAttribute('hidden', '');
      document.getElementById('dash-pause-banner')?.setAttribute('hidden', '');
      document.getElementById('dash-traits-friction')?.setAttribute('hidden', '');
      document.getElementById('dash-revenue-balance')?.setAttribute('hidden', '');
      document.getElementById('dash-campaigns-card')?.setAttribute('hidden', '');
      return;
    }

    renderReferentAndMatches(plan);
    renderTraitsFriction(plan);
    renderRevenueFriction(plan);
    tickCampaignExpiry();
  }

  function init(plan) {
    if (!isFrictionActive()) {
      destroy();
      return;
    }
    startCampaignCountdown();
    startPauseWatcher();
    render(plan);
  }

  function destroy() {
    if (campaignTimer) {
      clearInterval(campaignTimer);
      campaignTimer = null;
    }
    if (pauseTimer) {
      clearInterval(pauseTimer);
      pauseTimer = null;
    }
    hidePauseBanner();
  }

  function onPlanOrTabChange(plan) {
    render(plan);
  }

  window.CLONER_FRICTION = {
    render,
    renderReferentAndMatches,
    init,
    destroy,
    openUpgradeModal,
    closeUpgradeModal,
    activateCreator,
    handleBlockedClick,
    dismissPauseBanner,
    onPlanOrTabChange,
    isFreePlan,
  };
})();
