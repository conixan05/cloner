/**
 * Panel CLONER — sincronización, ajustes con debounce, sin alterar layout.
 */
(function () {
  const util = () => window.CLONER_DASH_UTIL;
  const DEBOUNCE = 300;

  const DEFAULT_PERSONALITY = { warmth: 50, energy: 50, formality: 50 };
  const DEFAULT_PREFS = {
    autoPublish: true,
    autoCollab: true,
    revenueAlerts: false,
  };

  function getState() {
    return window.state;
  }

  function applySettingsToUI(settings) {
    const prefs = settings?.preferences || DEFAULT_PREFS;
    const personality = settings?.personality || DEFAULT_PERSONALITY;

    const prefMap = {
      'pref-auto-publish': prefs.autoPublish,
      'pref-auto-collab': prefs.autoCollab,
      'pref-revenue-alerts': prefs.revenueAlerts,
    };
    Object.entries(prefMap).forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (el) el.checked = Boolean(val);
    });

    const sliders = {
      'personality-warmth': personality.warmth,
      'personality-energy': personality.energy,
      'personality-formality': personality.formality,
    };
    Object.entries(sliders).forEach(([id, val]) => {
      const input = document.getElementById(id);
      const label = document.querySelector(`[data-personality-val="${id}"]`);
      const num = Math.min(100, Math.max(0, Number(val) || 50));
      if (input) input.value = String(num);
      if (label) label.textContent = `${num}%`;
    });

    const st = getState();
    if (st) {
      st.dashboardPreferences = { ...DEFAULT_PREFS, ...prefs };
      st.dashboardPersonality = { ...DEFAULT_PERSONALITY, ...personality };
    }
  }

  function readSettingsFromUI() {
    return {
      preferences: {
        autoPublish: Boolean(document.getElementById('pref-auto-publish')?.checked),
        autoCollab: Boolean(document.getElementById('pref-auto-collab')?.checked),
        revenueAlerts: Boolean(document.getElementById('pref-revenue-alerts')?.checked),
      },
      personality: {
        warmth: Number(document.getElementById('personality-warmth')?.value) || 50,
        energy: Number(document.getElementById('personality-energy')?.value) || 50,
        formality: Number(document.getElementById('personality-formality')?.value) || 50,
      },
    };
  }

  async function loadSettings() {
    const api = window.CLONER_API;
    const token = localStorage.getItem('cloner_token');

    if (window.CLONER_SUPABASE_DATA?.isDataReady?.()) {
      const { data, error } = await window.CLONER_SUPABASE_DATA.fetchSettings();
      if (!error && data) {
        applySettingsToUI(data);
        return;
      }
    }

    if (api && (token || window.CLONER_hasAuth?.())) {
      try {
        const data = await api.dashboardSettings();
        applySettingsToUI(data);
      } catch {
        applySettingsToUI({});
      }
      return;
    }

    applySettingsToUI({});
  }

  async function persistSettings() {
    const payload = readSettingsFromUI();
    const st = getState();
    if (st) {
      st.dashboardPreferences = payload.preferences;
      st.dashboardPersonality = payload.personality;
    }

    util()?.setSettingsSaveState(true);

    try {
      if (window.CLONER_SUPABASE_DATA?.isDataReady?.()) {
        const { error } = await window.CLONER_SUPABASE_DATA.upsertSettings(payload);
        if (error) throw new Error(error);
        return;
      }

      const api = window.CLONER_API;
      if (api && window.CLONER_hasAuth?.()) {
        await api.saveDashboardSettings(payload);
      }
    } catch (err) {
      window.showToast?.(err.message || 'No se pudieron guardar los ajustes');
    } finally {
      util()?.setSettingsSaveState(false);
    }
  }

  const debouncedSave = () => {
    const d = util()?.debounce;
    if (!d) return persistSettings;
    return d(persistSettings, DEBOUNCE);
  };

  let saveDebounced = null;

  function bindSettingsControls() {
    saveDebounced = debouncedSave();

    document.querySelectorAll('[data-dash-setting]').forEach((el) => {
      const evt = el.type === 'range' ? 'input' : 'change';
      el.addEventListener(evt, () => {
        if (el.type === 'range') {
          const label = document.querySelector(`[data-personality-val="${el.id}"]`);
          if (label) label.textContent = `${el.value}%`;
        }
        saveDebounced();
      });
    });
  }

  async function refreshDashboardFromAPI() {
    const api = window.CLONER_API;
    if (!api || !window.CLONER_hasAuth?.()) return false;

    util()?.setDashboardSyncState(true);
    try {
      const overview = await api.dashboardOverview();
      window.applyOverviewToState?.(overview);
      const st = getState();
      if (st) {
        st.serverPosts = await api.dashboardPosts();
        st.serverActivity = await api.dashboardActivity();
        st.serverPayouts = await api.dashboardPayouts();
        st.revenueChart = await api.dashboardRevenueChart();
        if (overview.settings) applySettingsToUI(overview.settings);
      }
      return true;
    } catch (err) {
      window.showToast?.(err.message || 'No se pudo sincronizar el panel');
      return false;
    } finally {
      util()?.setDashboardSyncState(false);
    }
  }

  function stopLiveSimulation() {
    if (window.liveInterval) {
      clearInterval(window.liveInterval);
      window.liveInterval = null;
    }
  }

  function init() {
    bindSettingsControls();
    loadSettings();

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && getState()?.currentView === 'dashboard') {
        refreshDashboardFromAPI().then((ok) => {
          if (ok) window.populateDashboard?.();
        });
      }
    });
  }

  window.CLONER_DASHBOARD = {
    refreshDashboardFromAPI,
    loadSettings,
    applySettingsToUI,
    stopLiveSimulation,
    init,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
