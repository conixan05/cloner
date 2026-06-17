/**
 * Utilidades del panel — sin efectos en layout salvo clases de estado.
 */
(function () {
  function debounce(fn, waitMs) {
    let timer = null;
    return function debounced(...args) {
      clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        fn.apply(this, args);
      }, waitMs);
    };
  }

  /** Overlay glass; no modifica márgenes ni grid del dashboard. */
  function setDashboardSyncState(active) {
    const root = document.getElementById('view-dashboard');
    const overlay = document.getElementById('dash-sync-overlay');
    if (root) root.classList.toggle('dash-sync-busy', Boolean(active));
    if (overlay) {
      overlay.hidden = !active;
      overlay.setAttribute('aria-hidden', active ? 'false' : 'true');
    }
  }

  function setSettingsSaveState(active) {
    const card = document.getElementById('dash-settings-personality');
    if (card) card.classList.toggle('dash-card--saving', Boolean(active));
  }

  window.CLONER_DASH_UTIL = {
    debounce,
    setDashboardSyncState,
    setSettingsSaveState,
    DEBOUNCE_MS: 300,
  };
})();
