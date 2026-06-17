/**
 * CLONER — Supabase Auth (SDK v2 vía CDN)
 * Expone: init, signUp, signIn, signOut, getSession, syncWithBackend, isConfigured
 */
(function () {
  const STORAGE_KEY = 'cloner_supabase_session';

  function config() {
    return window.CLONER_SUPABASE_CONFIG || {};
  }

  function isConfigured() {
    const { SUPABASE_URL, SUPABASE_ANON_KEY } = config();
    return Boolean(
      SUPABASE_URL
      && SUPABASE_ANON_KEY
      && !SUPABASE_URL.includes('TU_PROYECTO')
      && !SUPABASE_ANON_KEY.includes('TU_SUPABASE')
    );
  }

  let client = null;

  function getClient() {
    if (!isConfigured()) return null;
    if (typeof window.supabase === 'undefined') {
      return null;
    }
    if (!client) {
      const { SUPABASE_URL, SUPABASE_ANON_KEY } = config();
      client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          storage: window.localStorage,
        },
      });
    }
    return client;
  }

  function mapUser(session) {
    const user = session?.user;
    if (!user) return null;
    const meta = user.user_metadata || {};
    return {
      id: user.id,
      email: user.email || '',
      fullName: meta.full_name || meta.fullName || user.email?.split('@')[0] || '',
      phone: meta.phone || '',
      emailVerified: Boolean(user.email_confirmed_at || user.confirmed_at),
      accessToken: session.access_token,
      refreshToken: session.refresh_token,
    };
  }

  function persistBridge(session) {
    if (session?.access_token) {
      localStorage.setItem(STORAGE_KEY, session.access_token);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  /** Registro real — supabase.auth.signUp */
  async function signUp({ email, password, fullName, phone }) {
    const sb = getClient();
    if (!sb) throw new Error('Configura SUPABASE_URL y SUPABASE_ANON_KEY en public/js/lib/supabase-config.js');

    const { data, error } = await sb.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          phone: phone || '',
        },
      },
    });

    if (error) throw new Error(error.message);

    if (data.session) {
      persistBridge(data.session);
      return { session: data.session, profile: mapUser(data.session), needsEmailConfirm: false };
    }

    return {
      session: null,
      profile: data.user ? mapUser({ user: data.user, access_token: null }) : null,
      needsEmailConfirm: true,
    };
  }

  /** Inicio de sesión — supabase.auth.signInWithPassword */
  async function signIn({ email, password }) {
    const sb = getClient();
    if (!sb) throw new Error('Configura Supabase en public/js/lib/supabase-config.js');

    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
    if (!data.session) throw new Error('No se recibió sesión. Verifica tu correo o contraseña.');

    persistBridge(data.session);
    return { session: data.session, profile: mapUser(data.session) };
  }

  async function signOut() {
    const sb = getClient();
    persistBridge(null);
    window.CLONER_setToken?.(null);
    if (sb) await sb.auth.signOut();
  }

  async function resetPassword(email) {
    const sb = getClient();
    if (!sb) throw new Error('Supabase no configurado');
    const redirectTo = `${window.location.origin}/app?login=1`;
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo });
    if (error) throw new Error(error.message);
    return { message: 'Si el correo existe, recibirás instrucciones para restablecer la contraseña.' };
  }

  async function getSession() {
    const sb = getClient();
    if (!sb) return null;
    const { data, error } = await sb.auth.getSession();
    if (error || !data.session) return null;
    persistBridge(data.session);
    return { session: data.session, profile: mapUser(data.session) };
  }

  /**
   * Enlaza la sesión Supabase con el backend CLONER (onboarding + dashboard).
   * Devuelve el perfil completo con hasClone.
   */
  async function syncWithBackend(profile, extra) {
    const api = window.CLONER_API;
    if (!api || !profile?.accessToken) {
      return {
        email: profile.email,
        fullName: profile.fullName,
        phone: profile.phone,
        emailVerified: profile.emailVerified,
        hasClone: false,
      };
    }

    try {
      const res = await fetch('/api/auth/supabase-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accessToken: profile.accessToken,
          fullName: extra?.fullName || profile.fullName,
          phone: extra?.phone || profile.phone,
          acceptTerms: extra?.acceptTerms !== false,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'No se pudo vincular la cuenta con el servidor');
      if (data.token) window.CLONER_setToken(data.token);
      return data;
    } catch (err) {
      console.warn('syncWithBackend:', err);
      return {
        email: profile.email,
        fullName: profile.fullName,
        phone: profile.phone,
        emailVerified: profile.emailVerified,
        hasClone: false,
        syncFailed: true,
        error: err?.message || 'No se pudo vincular la cuenta con el servidor',
      };
    }
  }

  function onAuthStateChange(callback) {
    const sb = getClient();
    if (!sb) return () => {};
    const { data } = sb.auth.onAuthStateChange((_event, session) => {
      persistBridge(session);
      callback(session ? mapUser(session) : null);
    });
    return () => data.subscription.unsubscribe();
  }

  window.CLONER_SUPABASE = {
    isConfigured,
    getClient,
    signUp,
    signIn,
    signOut,
    resetPassword,
    getSession,
    syncWithBackend,
    mapUser,
    onAuthStateChange,
  };
})();
