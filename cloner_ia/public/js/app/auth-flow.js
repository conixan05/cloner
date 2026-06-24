/* Perfil en dispositivo — sesión guest y UI de cuenta */
(function () {
  const authState = {
    pendingAction: null,
    pendingTab: 'signup',
  };

  function getApi() {
    return window.CLONER_API;
  }

  function getSupabase() {
    return window.CLONER_SUPABASE;
  }

  function useSupabaseAuth() {
    return Boolean(getSupabase()?.isConfigured?.());
  }

  async function handlePostAuthSuccess(me, options = {}) {
    applyUserSession(me);
    window.closeAuthDialog();
    window.setOnboardingAuthGateVisible?.(false);

    const name = me.fullName || me.email?.split('@')[0] || 'Usuario';
    const greeting = options.isSignup
      ? `¡Bienvenido/a, ${name}! Entrando a tu panel…`
      : `Hola, ${name}. Sesión iniciada.`;

    window.showToast(greeting);

    if (typeof authState.pendingAction === 'function') {
      const fn = authState.pendingAction;
      authState.pendingAction = null;
      await window.enterPlatformDashboard?.();
      fn();
      return;
    }

    syncAppUrl({});
    await window.enterPlatformDashboard?.();
  }

  function isGuestEmail(email) {
    return !email || email.includes('@cloner.local');
  }

  function profileLabel(email) {
    return isGuestEmail(email) ? 'Perfil en este dispositivo' : email;
  }

  function hasRegisteredAccount(s) {
    return Boolean(s?.loggedIn && s.userEmail && !isGuestEmail(s.userEmail));
  }

  function onboardingSessionStatus(s) {
    if (s.userHasClone) return 'Clon activo';
    return 'Evaluación en curso';
  }

  function applyUserSession(me) {
    window.state.loggedIn = true;
    window.state.userEmail = me.email;
    window.state.userFullName = me.fullName || (me.email ? me.email.split('@')[0] : '');
    window.state.userPhone = me.phone || '';
    window.state.emailVerified = Boolean(me.emailVerified);
    window.state.userHasClone = Boolean(me.hasClone);
    if (me.cloneName) {
      window.applyCloneName?.(me.cloneName);
    } else {
      window.ensureLocalCloneName?.();
    }
    updateHeaderAuthUI();
    updateOnboardingSessionUI();
    updateContractAccountSummary();
  }

  window.applyUserSession = applyUserSession;

  const CLONER_LOGO_SRC = '/assets/logo/cloner_logo_v03.png';

  function setClonerLogoContent(el) {
    if (!el) return;

    let img = el.querySelector('.logo__img');
    if (!img) {
      img = document.createElement('img');
      img.className = 'logo__img';
      img.src = CLONER_LOGO_SRC;
      img.alt = '';
      img.setAttribute('aria-hidden', 'true');
      img.width = 30;
      img.height = 30;
      el.insertBefore(img, el.firstChild);
    }

    const hasLabel = Array.from(el.childNodes).some(
      (node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim() === 'CLONER'
    );
    if (!hasLabel) {
      el.appendChild(document.createTextNode('CLONER'));
    }
  }

  function updateAppChromeLogo() {
    let logo = document.getElementById('app-chrome-logo');
    if (!logo) return;

    if (logo.tagName !== 'A') {
      const link = document.createElement('a');
      link.href = '/';
      link.id = 'app-chrome-logo';
      link.className = 'logo app-chrome__logo';
      setClonerLogoContent(link);
      logo.replaceWith(link);
      return;
    }

    logo.setAttribute('href', '/');
    setClonerLogoContent(logo);
  }

  window.updateAppChromeLogo = updateAppChromeLogo;

  function updateHeaderAuthUI() {
    const user = document.getElementById('header-auth-user');
    const s = window.state;
    updateAppChromeLogo();
    if (!user) return;

    const hideUserChrome = s.currentView === 'onboarding';
    const showAccountChrome = hasRegisteredAccount(s);

    if (showAccountChrome && localStorage.getItem('cloner_token')) {
      user.hidden = hideUserChrome;
      const name = s.cloneName || s.userFullName || s.userEmail?.split('@')[0] || 'Usuario';
      const initials = name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
      document.getElementById('header-user-name').textContent = name;
      document.getElementById('header-user-email').textContent = profileLabel(s.userEmail);
      const av = document.getElementById('header-user-avatar');
      if (av) av.textContent = initials;
      const menuName = document.getElementById('user-menu-name');
      const menuEmail = document.getElementById('user-menu-email');
      const menuAv = document.getElementById('user-menu-avatar');
      if (menuName) menuName.textContent = name;
      if (menuEmail) menuEmail.textContent = profileLabel(s.userEmail);
      if (menuAv) menuAv.textContent = initials;
      const menuOnb = document.getElementById('menu-continue-onboarding');
      if (menuOnb) menuOnb.hidden = s.userHasClone;
      const cta = document.getElementById('header-cta-clon');
      if (cta) cta.textContent = s.userHasClone ? 'Mi panel' : 'Crear mi clon';
    } else {
      user.hidden = true;
    }
    window.closeUserMenu?.();
  }

  window.closeUserMenu = function () {
    document.getElementById('user-menu')?.setAttribute('hidden', '');
    document.getElementById('user-menu-scrim')?.setAttribute('hidden', '');
    const chip = document.getElementById('header-user-chip');
    if (chip) chip.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('user-menu-open');
  };

  window.openUserMenu = function () {
    const menu = document.getElementById('user-menu');
    const scrim = document.getElementById('user-menu-scrim');
    const chip = document.getElementById('header-user-chip');
    if (!menu) return;
    menu.removeAttribute('hidden');
    scrim?.removeAttribute('hidden');
    if (chip) chip.setAttribute('aria-expanded', 'true');
    document.body.classList.add('user-menu-open');
  };

  window.updateHeaderAuthUI = updateHeaderAuthUI;

  function updateOnboardingSessionUI() {
    const box = document.getElementById('onboarding-session');
    const s = window.state;
    if (!box) return;

    if (!hasRegisteredAccount(s) || s.currentView !== 'onboarding') {
      box.hidden = true;
      return;
    }

    box.hidden = false;
    const name = s.cloneName || s.userFullName || 'Tu cuenta';
    document.getElementById('onboarding-session-name').textContent = name;
    document.getElementById('onboarding-session-email').textContent = profileLabel(s.userEmail);
    const av = document.getElementById('onboarding-session-avatar');
    if (av) {
      av.textContent = name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
    }
    document.getElementById('onboarding-session-status').textContent = onboardingSessionStatus(s);
  }

  window.updateOnboardingSessionUI = updateOnboardingSessionUI;

  function updateContractAccountSummary() {
    const s = window.state;
    const n = document.getElementById('contract-user-name');
    const e = document.getElementById('contract-user-email');
    if (n) n.textContent = s.userFullName || '—';
    if (e) e.textContent = profileLabel(s.userEmail) || '—';
  }

  window.updateContractAccountSummary = updateContractAccountSummary;

  function isAppPage() {
    const p = window.location.pathname;
    return p.startsWith('/app') || p.endsWith('/app.html') || p.endsWith('app.html');
  }

  function appUrlBase() {
    if (window.CLONER_URLS?.app) {
      const href = window.CLONER_URLS.app();
      return href.split('?')[0];
    }
    if (window.location.pathname.endsWith('app.html')) {
      return window.location.pathname.split('/').pop() || 'app.html';
    }
    return '/app';
  }

  function syncAppUrl(params) {
    if (!isAppPage()) return;
    const q = new URLSearchParams(params || {});
    const s = q.toString();
    const next = appUrlBase() + (s ? `?${s}` : '');
    window.history.replaceState(null, '', next);
  }

  window.CLONER_syncAppUrl = syncAppUrl;

  window.openAuthDialog = function (tab) {
    const t = tab || 'signup';
    if (window.state?.loggedIn && (localStorage.getItem('cloner_token') || useSupabaseAuth())) {
      if (t === 'login' || t === 'signup') {
        window.enterPlatformDashboard?.();
        return;
      }
    }
    authState.pendingTab = t;
    const dialog = document.getElementById('auth-dialog');
    if (!dialog) return;
    document.body.classList.add('auth-dialog-open');
    window.CLONER_upgradeAppButtons?.(dialog);
    dialog.hidden = false;
    switchAuthTab(t);
    if (t === 'login') document.getElementById('login-email')?.focus();
    else if (t === 'signup') document.getElementById('signup-name')?.focus();
    else document.getElementById('forgot-email')?.focus();
  };

  window.closeAuthDialog = function () {
    const dialog = document.getElementById('auth-dialog');
    if (!dialog) return;
    dialog.hidden = true;
    document.body.classList.remove('auth-dialog-open');
    authState.pendingAction = null;
    updateHeaderAuthUI();
  };

  window.switchAuthTab = function (tab) {
    document.querySelectorAll('.auth-tabs__btn').forEach((btn) => {
      btn.classList.toggle('auth-tabs__btn--active', btn.dataset.tab === tab);
    });
    document.getElementById('auth-panel-signup').hidden = tab !== 'signup';
    document.getElementById('auth-panel-login').hidden = tab !== 'login';
    document.getElementById('auth-panel-forgot').hidden = tab !== 'forgot';
  };

  window.requireAuth = function (callback, preferSignup) {
    if (window.state.loggedIn && (localStorage.getItem('cloner_token') || useSupabaseAuth())) {
      callback();
      return;
    }
    authState.pendingAction = callback;
    window.openAuthDialog(preferSignup ? 'signup' : 'login');
  };

  function runPendingAuthAction() {
    if (typeof authState.pendingAction === 'function') {
      const fn = authState.pendingAction;
      authState.pendingAction = null;
      fn();
    }
  }

  window.submitSignup = async function () {
    const name = document.getElementById('signup-name')?.value.trim();
    const email = document.getElementById('signup-email')?.value.trim().toLowerCase();
    const phone = document.getElementById('signup-phone')?.value.trim();
    const password = document.getElementById('signup-password')?.value || '';
    const confirm = document.getElementById('signup-password-confirm')?.value || '';
    const terms = document.getElementById('signup-terms')?.checked;

    if (!name || name.length < 2) return window.showToast('Ingresa tu nombre completo');
    if (!email?.includes('@')) return window.showToast('Correo inválido');
    if (password.length < 8) return window.showToast('Contraseña: mínimo 8 caracteres');
    if (!/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
      return window.showToast('Incluye al menos una mayúscula y un número');
    }
    if (password !== confirm) return window.showToast('Las contraseñas no coinciden');
    if (!terms) return window.showToast('Debes aceptar términos y privacidad');

    const btn = document.getElementById('btn-submit-signup');
    if (btn) btn.disabled = true;
    try {
      if (useSupabaseAuth()) {
        const sb = getSupabase();
        const { profile, needsEmailConfirm } = await sb.signUp({ email, password, fullName: name, phone });
        if (needsEmailConfirm) {
          window.showToast('Revisa tu correo para confirmar la cuenta y luego inicia sesión.');
          window.switchAuthTab('login');
          return;
        }
        const me = await sb.syncWithBackend(profile, { fullName: name, phone, acceptTerms: true });
        await handlePostAuthSuccess(me, { isSignup: true });
        return;
      }

      const api = getApi();
      if (!api) return window.showToast('Servidor no disponible. Ejecuta iniciar.bat o configura Supabase.');
      const res = await api.register({
        fullName: name,
        email,
        password,
        phone,
        acceptTerms: true,
      });
      window.CLONER_setToken(res.token);
      await handlePostAuthSuccess(res, { isSignup: true });
    } catch (err) {
      window.showToast(err.message || 'No se pudo crear la cuenta');
    } finally {
      if (btn) btn.disabled = false;
    }
  };

  window.submitLoginAuth = async function () {
    const email = document.getElementById('login-email')?.value.trim().toLowerCase();
    const password = document.getElementById('login-password')?.value || '';
    if (!email?.includes('@')) return window.showToast('Ingresa tu correo');
    if (password.length < 6) return window.showToast('Ingresa tu contraseña');

    const btn = document.querySelector('#login-form button[type="submit"]');
    if (btn) btn.disabled = true;
    try {
      if (useSupabaseAuth()) {
        const sb = getSupabase();
        const { profile } = await sb.signIn({ email, password });
        const me = await sb.syncWithBackend(profile);
        await handlePostAuthSuccess(me, { isSignup: false });
        return;
      }

      const api = getApi();
      if (!api) return window.showToast('Servidor no disponible. Configura Supabase o ejecuta iniciar.bat');
      const res = await api.login(email, password);
      window.CLONER_setToken(res.token);
      const me = await api.me();
      await handlePostAuthSuccess(me, { isSignup: false });
    } catch (err) {
      window.showToast(err.message || 'No se pudo iniciar sesión');
    } finally {
      if (btn) btn.disabled = false;
    }
  };

  window.submitForgotPassword = async function () {
    const email = document.getElementById('forgot-email')?.value.trim().toLowerCase();
    if (!email?.includes('@')) return window.showToast('Ingresa un correo válido');
    try {
      if (useSupabaseAuth()) {
        const res = await getSupabase().resetPassword(email);
        window.showToast(res.message);
        window.switchAuthTab('login');
        return;
      }
      const api = getApi();
      const res = await api.forgotPassword(email);
      window.showToast(res.message);
      window.switchAuthTab('login');
    } catch (err) {
      window.showToast(err.message || 'Error al enviar');
    }
  };

  window.logoutUser = async function () {
    window.CLONER_DASHBOARD?.stopLiveSimulation?.();
    if (useSupabaseAuth()) {
      try {
        await getSupabase().signOut();
      } catch (_) { /* ignore */ }
    }
    const api = getApi();
    if (api && localStorage.getItem('cloner_token')) {
      try {
        await api.resetProfile();
      } catch (_) { /* ignore */ }
    }
    window.CLONER_setToken(null);
    window.state.loggedIn = false;
    window.state.userFullName = '';
    window.state.userEmail = '';
    window.state.userHasClone = false;
    window.state.emailVerified = false;
    if (window.liveInterval) clearInterval(window.liveInterval);
    await window.ensureClonerSession?.();
    window.beginOnboardingFlow?.({ keepPlan: true });
    window.showToast('Perfil reiniciado');
  };

  window.goDashboard = async function () {
    await window.enterPlatformDashboard?.();
  };

  function initPasswordMeter() {
    const input = document.getElementById('signup-password');
    const meter = document.getElementById('signup-password-meter');
    if (!input || !meter) return;
    input.addEventListener('input', () => {
      const v = input.value;
      let score = 0;
      if (v.length >= 8) score++;
      if (/[A-Z]/.test(v)) score++;
      if (/[0-9]/.test(v)) score++;
      if (/[^A-Za-z0-9]/.test(v)) score++;
      meter.dataset.level = String(Math.min(4, score));
      meter.setAttribute('aria-hidden', v.length === 0);
    });
  }

  function bindAuthForms() {
    const signupForm = document.getElementById('signup-form');
    const loginForm = document.getElementById('login-form');
    signupForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      window.submitSignup();
    });
    loginForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      window.submitLoginAuth();
    });
    document.getElementById('forgot-email')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        window.submitForgotPassword();
      }
    });
  }

  window.ensureClonerSession = async function () {
    if (useSupabaseAuth()) {
      const me = await window.restoreSupabaseSession?.();
      if (me) return me;
    }

    const api = getApi();
    if (!api) {
      updateHeaderAuthUI();
      return null;
    }

    const token = localStorage.getItem('cloner_token');
    if (token) {
      try {
        const me = await api.me();
        applyUserSession(me);
        return me;
      } catch {
        window.CLONER_setToken(null);
      }
    }

    try {
      const res = await api.startGuestSession();
      applyUserSession(res);
      return res;
    } catch (err) {
      console.warn('No se pudo iniciar perfil guest:', err);
      updateHeaderAuthUI();
      return null;
    }
  };

  window.restoreSupabaseSession = async function () {
    if (!useSupabaseAuth()) return null;
    try {
      const sb = getSupabase();
      const data = await sb.getSession();
      if (!data?.profile) return null;
      const me = await sb.syncWithBackend(data.profile);
      applyUserSession(me);
      return me;
    } catch {
      return null;
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    initPasswordMeter();
    bindAuthForms();
    if (useSupabaseAuth()) {
      getSupabase().onAuthStateChange((profile) => {
        if (!profile) {
          window.CLONER_setToken(null);
          window.state.loggedIn = false;
          updateHeaderAuthUI();
        }
      });
    }
    document.getElementById('user-menu-scrim')?.addEventListener('click', () => {
      window.closeUserMenu?.();
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('#header-auth-user') && !e.target.closest('#user-menu-scrim')) {
        window.closeUserMenu?.();
      }
    });
  });
})();
