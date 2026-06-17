/**
 * Iconos del journey “Cómo funciona” — Lucide (ISC), coherente con trait-icons.
 * https://lucide.dev
 */
(function () {
  const STROKE = 1.75;

  function wrap(paths, extra = '') {
    return (
      `<svg class="process-step__icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" ` +
      `stroke="currentColor" stroke-width="${STROKE}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">` +
      `${paths}${extra}</svg>`
    );
  }

  const ICONS = {
    /** Móvil + escaneo facial guiado */
    scan: wrap(`
      <rect x="6" y="2" width="12" height="20" rx="2.2"/>
      <line x1="10" y1="19.5" x2="14" y2="19.5" opacity="0.35"/>
      <path d="M9.5 7V5.5H8"/>
      <path d="M14.5 7V5.5h1.5"/>
      <path d="M9.5 14.5v1.5H8"/>
      <path d="M14.5 14.5v1.5h1.5"/>
      <ellipse cx="12" cy="10.5" rx="2.9" ry="3.4"/>
      <line x1="10.4" y1="9.8" x2="10.41" y2="9.8" stroke-width="2.2"/>
      <line x1="13.6" y1="9.8" x2="13.61" y2="9.8" stroke-width="2.2"/>
      <path d="M10.1 12.6c.55.95 1.2 1.45 1.9 1.45s1.35-.5 1.9-1.45"/>
      <line x1="5" y1="9.2" x2="19" y2="9.2" stroke="#18E0D3" stroke-width="1.5" class="process-step__scan-beam"/>
    `),

    /** Perfil calificado + match en vivo con campañas */
    score: wrap(`
      <g class="process-step__match-pulse">
        <circle cx="12" cy="12" r="9"/>
      </g>
      <rect x="5.5" y="5.5" width="13" height="14" rx="2"/>
      <circle cx="12" cy="9.8" r="2.2"/>
      <path d="M8.5 15.4c.55-1.7 1.65-2.7 3.5-2.7s2.95 1 3.5 2.7"/>
      <path d="M16.2 6.8 17.6 8.2 20.2 5.2" stroke="#8A6CFF" stroke-width="2"/>
      <circle cx="20.5" cy="4.8" r="1.15" fill="#18E0D3" stroke="none" class="process-step__live-dot"/>
    `),

    /** Tú + clon activo + cobro en CLP */
    live: wrap(`
      <g class="process-step__clone-ghost">
        <circle cx="15.8" cy="8.2" r="2.5"/>
        <path d="M11.8 16.2c.5-1.9 1.95-3.1 4-3.1s3.5 1.2 4 3.1"/>
      </g>
      <circle cx="9.2" cy="9.6" r="2.7"/>
      <path d="M5.2 17.8c.7-2.5 2.45-4 4.8-4s4.1 1.5 4.8 4"/>
      <rect x="13.2" y="13.2" width="8.6" height="5.8" rx="1.4" fill="url(#processEarnFill)" stroke="none"/>
      <circle cx="17.5" cy="16.1" r="1.65" stroke="#fff" stroke-width="1.1" fill="none"/>
      <path d="M13.2 14.8h8.6" stroke="#fff" stroke-width="1"/>
      <circle cx="20.8" cy="11.8" r="1.35" fill="#18E0D3" stroke="none" class="process-step__live-dot"/>
    `, `
      <defs>
        <linearGradient id="processEarnFill" x1="13" y1="13" x2="22" y2="19" gradientUnits="userSpaceOnUse">
          <stop stop-color="#4D7CFE"/>
          <stop offset="1" stop-color="#8A6CFF"/>
        </linearGradient>
      </defs>
    `),
  };

  function hydrate() {
    document.querySelectorAll('[data-process-icon]').forEach((slot) => {
      const key = slot.dataset.processIcon;
      if (ICONS[key]) slot.innerHTML = ICONS[key];
    });
  }

  window.CLONER_PROCESS_ICONS = { hydrate, svg: (key) => ICONS[key] || '' };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', hydrate);
  } else {
    hydrate();
  }
})();
