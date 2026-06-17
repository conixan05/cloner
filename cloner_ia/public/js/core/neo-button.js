/**
 * Alinea botones de la app con el sistema neo de la landing.
 */
(function () {
  const ARROW_SVG =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>';

  function primaryLayers(withArrow) {
    return (
      '<span class="btn-neo__glow" aria-hidden="true"></span>' +
      '<span class="btn-neo__bg" aria-hidden="true"></span>' +
      '<span class="btn-neo__shine" aria-hidden="true"></span>' +
      '<span class="btn-neo__label"></span>' +
      (withArrow
        ? `<span class="btn-neo__arrow" aria-hidden="true">${ARROW_SVG}</span>`
        : '')
    );
  }

  function ctaLayers() {
    return (
      '<span class="btn-neo__glow" aria-hidden="true"></span>' +
      '<span class="btn-neo__bg" aria-hidden="true"></span>' +
      '<span class="btn-neo__dot" aria-hidden="true"></span>' +
      '<span class="btn-neo__label"></span>'
    );
  }

  function glassLayers() {
    return (
      '<span class="btn-neo__border" aria-hidden="true"></span>' +
      '<span class="btn-neo__label"></span>'
    );
  }

  function outlineLayers() {
    return (
      '<span class="btn-neo__border" aria-hidden="true"></span>' +
      '<span class="btn-neo__label"></span>'
    );
  }

  function upgradeButton(btn, variant, options = {}) {
    if (!btn || btn.dataset.neoUpgraded === '1') return;
    if (btn.id === 'btn-start-scan' || btn.dataset.neoSkip !== undefined) return;
    const label = (btn.textContent || '').trim();
    if (!label) return;

    btn.classList.add('btn--neo');
    btn.classList.remove('btn--primary', 'btn--secondary', 'btn--ghost');

    if (variant === 'primary') {
      btn.classList.add('btn--neo-primary');
      btn.innerHTML = primaryLayers(options.withArrow);
    } else if (variant === 'cta') {
      btn.classList.add('btn--neo-cta');
      btn.innerHTML = ctaLayers();
    } else if (variant === 'glass') {
      btn.classList.add('btn--neo-glass');
      btn.innerHTML = glassLayers();
    } else if (variant === 'outline') {
      btn.classList.add('btn--neo-outline');
      btn.innerHTML = outlineLayers();
    }

    const labelEl = btn.querySelector('.btn-neo__label');
    if (labelEl) labelEl.textContent = label;
    btn.dataset.neoUpgraded = '1';
  }

  function resolveVariant(btn) {
    if (btn.dataset.neoVariant) return btn.dataset.neoVariant;
    if (btn.classList.contains('btn--ghost')) return 'glass';
    if (btn.dataset.authTab === 'signup' || btn.id === 'btn-submit-signup') return 'primary';
    if (btn.dataset.action === 'open-auth' && btn.dataset.authTab === 'login') return 'glass';
    if (btn.classList.contains('btn--sm') && btn.dataset.authTab === 'signup') return 'cta';
    if (btn.classList.contains('btn--sm') && btn.textContent?.includes('Iniciar')) return 'outline';
    if (btn.classList.contains('btn--primary')) return 'primary';
    return 'primary';
  }

  function upgradeAppButtons(root = document) {
    if (!document.body.classList.contains('site-app')) return;

    root.querySelectorAll('#header-auth-guest .btn[data-auth-tab="signup"]').forEach((btn) => {
      upgradeButton(btn, 'outline');
    });
    root.querySelectorAll('#header-auth-guest .btn[data-auth-tab="login"]').forEach((btn) => {
      upgradeButton(btn, 'cta');
    });

    root.querySelectorAll('.onboarding-auth-gate__actions .btn[data-auth-tab="signup"]').forEach((btn) => {
      upgradeButton(btn, 'primary');
    });
    root.querySelectorAll('.onboarding-auth-gate__actions .btn[data-auth-tab="login"]').forEach((btn) => {
      upgradeButton(btn, 'glass');
    });

    root.querySelectorAll('#signup-form button[type="submit"]').forEach((btn) => {
      upgradeButton(btn, 'primary');
    });
    root.querySelectorAll('#login-form button[type="submit"]').forEach((btn) => {
      upgradeButton(btn, 'cta');
    });
    root.querySelectorAll('#auth-dialog #auth-panel-forgot .btn--primary').forEach((btn) => {
      upgradeButton(btn, 'primary');
    });

    root.querySelectorAll('.btn--primary:not(.btn--neo):not([data-neo-skip])').forEach((btn) => {
      upgradeButton(btn, 'primary');
    });

    root.querySelectorAll('.btn--ghost:not([data-neo-skip])').forEach((btn) => {
      if (btn.closest('#header-auth-guest')) return;
      upgradeButton(btn, 'glass');
    });
  }

  window.CLONER_upgradeAppButtons = upgradeAppButtons;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', upgradeAppButtons);
  } else {
    upgradeAppButtons();
  }
})();
