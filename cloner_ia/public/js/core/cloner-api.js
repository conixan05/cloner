/* Cliente API — sin módulos ES (compatible PC universidad) */
(function () {
  const API = '/api';

  function getToken() {
    return localStorage.getItem('cloner_token');
  }

  function setToken(token) {
    if (token) localStorage.setItem('cloner_token', token);
    else localStorage.removeItem('cloner_token');
  }

  function hasAuth() {
    return Boolean(getToken());
  }

  function getDeviceId() {
    let id = localStorage.getItem('cloner_device_id');
    if (!id) {
      id = typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `d-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
      localStorage.setItem('cloner_device_id', id);
    }
    return id;
  }

  function isHttp() {
    return location.protocol === 'http:' || location.protocol === 'https:';
  }

  function landingHref(section) {
    const hash = section ? `#${String(section).replace(/^#/, '')}` : '';
    return isHttp() ? `/${hash}` : `index.html${hash}`;
  }

  function appHref(params) {
    const q = new URLSearchParams(params || {});
    const s = q.toString();
    return isHttp() ? `/app${s ? `?${s}` : ''}` : `app.html${s ? `?${s}` : ''}`;
  }

  function legalHref(doc) {
    const q = doc ? `?doc=${encodeURIComponent(doc)}` : '';
    return isHttp() ? `/legal${q}` : `legal.html${q}`;
  }

  function apiDocsHref() {
    return isHttp() ? '/api-docs' : 'api-docs.html';
  }

  function fixupDocumentLinks() {
    document.querySelectorAll('a[href="/"]').forEach((a) => {
      a.setAttribute('href', landingHref());
    });
    document.querySelectorAll('a[href^="/#"]').forEach((a) => {
      a.setAttribute('href', landingHref(a.getAttribute('href').slice(2)));
    });
    document.querySelectorAll('[data-landing-section]').forEach((a) => {
      a.setAttribute('href', landingHref(a.dataset.landingSection));
    });
    document.querySelectorAll('a[href="index.html"], a[href="./index.html"], a[href="/index.html"]').forEach((a) => {
      a.setAttribute('href', landingHref());
    });
    document.querySelectorAll('a[href*="app.html"], a[href^="/app"]').forEach((a) => {
      try {
        const u = new URL(a.getAttribute('href'), location.href);
        const params = {};
        if (u.searchParams.get('plan')) params.plan = u.searchParams.get('plan');
        a.setAttribute('href', appHref(params));
      } catch { /* keep */ }
    });
    document.querySelectorAll('a[href^="legal.html"], a[href^="/legal"]').forEach((a) => {
      try {
        const u = new URL(a.getAttribute('href'), location.href);
        a.setAttribute('href', legalHref(u.searchParams.get('doc')));
      } catch { /* keep original */ }
    });
    document.querySelectorAll('a[href="api-docs.html"], a[href="/api-docs"], a[href="/api-docs.html"]').forEach((a) => {
      a.setAttribute('href', apiDocsHref());
    });
    document.querySelectorAll('a[data-cloner-auth]').forEach((a) => {
      a.setAttribute('href', appHref());
    });
  }

  async function request(path, options) {
    const headers = { 'Content-Type': 'application/json' };
    const token = getToken();
    if (token) headers.Authorization = 'Bearer ' + token;

    const ctrl = new AbortController();
    const timer = setTimeout(function () { ctrl.abort(); }, 8000);
    try {
      const res = await fetch(API + path, Object.assign({}, options, { headers: headers, signal: ctrl.signal }));
      const data = await res.json().catch(function () { return {}; });
      if (!res.ok) throw new Error(data.error || 'Error ' + res.status);
      return data;
    } catch (err) {
      if (err && err.name === 'AbortError') {
        throw new Error('El servidor tardó demasiado en responder');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  window.CLONER_setToken = setToken;
  window.CLONER_hasAuth = hasAuth;

  /** Limpia datos locales del clon — cada visita a landing o recarga empieza de cero. */
  window.CLONER_clearLocalSession = function clearLocalSession() {
    Object.keys(localStorage).forEach((key) => {
      if (key.startsWith('cloner_')) localStorage.removeItem(key);
    });
    Object.keys(sessionStorage).forEach((key) => {
      if (key.startsWith('cloner_')) sessionStorage.removeItem(key);
    });
  };

  window.CLONER_URLS = {
    landing: landingHref,
    app: appHref,
    legal: legalHref,
    apiDocs: apiDocsHref,
    fixup: fixupDocumentLinks,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fixupDocumentLinks);
  } else {
    fixupDocumentLinks();
  }
  window.CLONER_API = {
    health: function () { return request('/health'); },
    getPlans: function () { return request('/plans'); },
    getMarketplace: function () { return request('/marketplace'); },
    getSuccessCases: function () { return request('/success-cases'); },
    getPlatformStats: function () { return request('/stats/platform'); },
    register: function (payload) {
      return request('/auth/register', { method: 'POST', body: JSON.stringify(payload) });
    },
    forgotPassword: function (email) {
      return request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email: email }) });
    },
    verifyEmail: function (code) {
      return request('/auth/verify-email', { method: 'POST', body: JSON.stringify({ code: code }) });
    },
    login: function (email, password) {
      return request('/auth/login', { method: 'POST', body: JSON.stringify({ email: email, password: password }) });
    },
    resetProfile: function () {
      return request('/auth/reset-profile', { method: 'POST', body: '{}' });
    },
    startGuestSession: function () {
      return request('/auth/guest', {
        method: 'POST',
        body: JSON.stringify({ deviceId: getDeviceId() }),
      }).then(function (data) {
        if (data.token) setToken(data.token);
        return data;
      });
    },
    getDeviceId: getDeviceId,
    me: function () { return request('/auth/me'); },
    completeOnboarding: function (payload) {
      return request('/onboarding/complete', { method: 'POST', body: JSON.stringify(payload) });
    },
    evaluateBiometric: function (payload) {
      return request('/onboarding/evaluate', { method: 'POST', body: JSON.stringify(payload) });
    },
    analyzeFace: async function (payload) {
      const headers = { 'Content-Type': 'application/json' };
      const token = getToken();
      if (token) headers.Authorization = 'Bearer ' + token;

      const ctrl = new AbortController();
      const timer = setTimeout(function () { ctrl.abort(); }, 15000);
      try {
        const res = await fetch(API + '/analyze-face', {
          method: 'POST',
          headers: headers,
          body: JSON.stringify(payload),
          signal: ctrl.signal,
        });
        const data = await res.json().catch(function () { return {}; });
        console.log('response.data', data);
        if (!res.ok) {
          console.error('error.response?.data', data);
          const err = new Error(data.error || JSON.stringify(data));
          err.response = { data: data, status: res.status };
          throw err;
        }
        return data;
      } catch (err) {
        console.error('error.response?.data', err.response?.data);
        if (err && err.name === 'AbortError') {
          throw new Error('Face++ tardó demasiado en responder');
        }
        throw err;
      } finally {
        clearTimeout(timer);
      }
    },
    dashboardOverview: function () { return request('/dashboard/overview'); },
    dashboardTick: function () { return request('/dashboard/tick', { method: 'POST' }); },
    dashboardPosts: function () { return request('/dashboard/posts'); },
    dashboardActivity: function () { return request('/dashboard/activity'); },
    dashboardPayouts: function () { return request('/dashboard/payouts'); },
    dashboardRevenueChart: function () { return request('/dashboard/revenue-chart'); },
    dashboardSettings: function () { return request('/dashboard/settings'); },
    saveDashboardSettings: function (payload) {
      return request('/dashboard/settings', { method: 'PUT', body: JSON.stringify(payload) });
    },
    generateCampaignVideo: async function (payload) {
      const headers = { 'Content-Type': 'application/json' };
      const token = getToken();
      if (token) headers.Authorization = 'Bearer ' + token;

      const res = await fetch(API + '/campaigns/generate-video', {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(payload || {}),
      });
      const data = await res.json().catch(function () { return {}; });
      if (!res.ok) throw new Error(data.error || 'Error ' + res.status);
      return data;
    },
    getCampaignVideoStatus: function (jobId) {
      return request('/campaigns/video-status/' + encodeURIComponent(jobId));
    },
  };
})();
