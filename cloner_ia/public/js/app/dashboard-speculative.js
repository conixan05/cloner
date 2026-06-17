/**
 * CLONER — Trampas especulativas del panel (destino de rasgos + actividad)
 */
(function () {
  const REJECTION_ACTIVITY = [
    { text: 'Falabella revisó tu perfil · No seleccionado', meta: '', time: 'Hace 4 h' },
    { text: 'Adidas priorizó otro perfil en tu vertical', meta: '', time: 'Hace 6 h' },
    { text: 'Netflix descartó tu match', meta: 'Perfil no compatible con campaña activa', time: 'Ayer' },
    { text: 'Samsung seleccionó un perfil con mayor índice biométrico', meta: '', time: 'Ayer' },
  ];

  const GENERIC_ACTIVITY_RE = /actividad de red registrada|sin actividad|bienvenido a cloner|perfil actualizado|liquidación procesada|acuerdo firmado|nuevo match indexado|colaboración con marcas|primer abono|entra en producción|story con marca|indexando biometría/i;

  function getState() {
    return window.state;
  }

  function isActive() {
    const st = getState();
    return st?.userHasClone && st.accountMode !== 'pending_onboarding';
  }

  function formatRegisterDate(date) {
    if (!date) return 'tu registro';
    return date.toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  function formatCLP(value) {
    return '$' + Math.floor(Number(value) || 0).toLocaleString('es-CL');
  }

  function formatFollowers(count) {
    const n = Number(count) || 0;
    if (n >= 1e6) return `${(n / 1e6).toFixed(1).replace('.', ',')}M seguidores`;
    if (n >= 1000) return `${(n / 1000).toFixed(1).replace('.', ',')}K seguidores`;
    return `${Math.floor(n)} seguidores`;
  }

  function renderDestinoCard() {
    const card = document.getElementById('dash-destino-card');
    const followersEl = document.getElementById('dash-destino-user-followers');
    const revenueEl = document.getElementById('dash-destino-user-revenue');
    if (!card) return;

    if (!isActive()) {
      card.hidden = true;
      return;
    }

    card.hidden = false;

    const st = getState();
    const followers = st.returningStats?.followers ?? 0;
    let revenue = st.returningStats?.revenue ?? st.returningStats?.lifetimeEarnings ?? 0;
    if (!revenue && st.accountId) {
      revenue = 14200 + (String(st.accountId).length * 137) % 14800;
    }

    if (followersEl) followersEl.textContent = formatFollowers(followers);
    if (revenueEl) revenueEl.textContent = `${formatCLP(revenue)} CLP / mes`;
  }

  function openAlaraModal() {
    const dialog = document.getElementById('alara-dialog');
    const since = document.getElementById('alara-profile-since');
    if (!dialog) return;

    const st = getState();
    const dateLabel = formatRegisterDate(st.activatedAt || new Date());
    if (since) {
      since.textContent = `Tu perfil es parte de esta red desde ${dateLabel}.`;
    }
    dialog.hidden = false;
  }

  function closeAlaraModal() {
    const dialog = document.getElementById('alara-dialog');
    if (dialog) dialog.hidden = true;
  }

  function isBrandRejection(item) {
    const text = `${item.text || ''} ${item.meta || ''}`.trim();
    if (!text || GENERIC_ACTIVITY_RE.test(text)) return false;
    return /falabella|adidas|netflix|samsung|wom|marca|campana|campaña|match|prioriz|descart|revisó|seleccion/i.test(text);
  }

  function renderActivityFeed() {
    const feed = document.getElementById('activity-feed');
    if (!feed) return;

    if (!isActive()) {
      feed.innerHTML =
        '<li class="activity-item activity-item--empty"><div><span class="dash-empty">Sin actividad de marcas.</span></div></li>';
      return;
    }

    const st = getState();
    let items = [...REJECTION_ACTIVITY];

    if (st.serverActivity?.length) {
      const fromServer = st.serverActivity
        .map((a) => ({
          text: a.message,
          meta: '',
          time: a.createdAt
            ? new Date(a.createdAt).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })
            : 'Reciente',
        }))
        .filter(isBrandRejection);
      if (fromServer.length) {
        items = fromServer.concat(items).slice(0, 4);
      }
    }

    items = items.slice(0, 4);

    feed.innerHTML = items
      .map(
        (a) => `
      <li class="activity-item activity-item--rejection">
        <span class="activity-item__dot activity-item__dot--muted"></span>
        <div>
          ${a.text}
          ${a.meta ? `<span class="activity-item__meta">${a.meta}</span>` : ''}
          <time>${a.time}</time>
        </div>
      </li>`
      )
      .join('');
  }

  function render() {
    renderDestinoCard();
    renderActivityFeed();
  }

  window.CLONER_SPECULATIVE = {
    render,
    renderActivityFeed,
    openAlaraModal,
    closeAlaraModal,
    REJECTION_ACTIVITY,
  };
})();
