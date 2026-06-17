/**
 * Datos del panel vía Supabase (clone_settings).
 * Tabla sugerida: user_id (uuid, PK), preferences (jsonb), personality (jsonb), updated_at.
 */
(function () {
  const TABLE = 'clone_settings';

  function getClient() {
    return window.CLONER_SUPABASE?.getClient?.() || null;
  }

  function isDataReady() {
    return Boolean(window.CLONER_SUPABASE?.isConfigured?.() && getClient());
  }

  async function getAuthUser() {
    const sb = getClient();
    if (!sb) return { user: null, error: 'Supabase no configurado' };
    try {
      const { data, error } = await sb.auth.getUser();
      if (error) return { user: null, error: error.message };
      return { user: data?.user || null, error: null };
    } catch (err) {
      return { user: null, error: err.message || 'Error de autenticación' };
    }
  }

  async function fetchSettings() {
    if (!isDataReady()) return { data: null, error: 'Supabase no configurado' };
    try {
      const { user, error: authErr } = await getAuthUser();
      if (authErr || !user) return { data: null, error: authErr || 'Sesión no válida' };

      const sb = getClient();
      const { data, error } = await sb
        .from(TABLE)
        .select('preferences, personality, updated_at')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) return { data: null, error: error.message };
      return { data, error: null };
    } catch (err) {
      return { data: null, error: err.message || 'No se pudieron cargar los ajustes' };
    }
  }

  async function upsertSettings(payload) {
    if (!isDataReady()) return { data: null, error: 'Supabase no configurado' };
    try {
      const { user, error: authErr } = await getAuthUser();
      if (authErr || !user) return { data: null, error: authErr || 'Sesión no válida' };

      const row = {
        user_id: user.id,
        preferences: payload.preferences ?? undefined,
        personality: payload.personality ?? undefined,
        updated_at: new Date().toISOString(),
      };

      const sb = getClient();
      const { data, error } = await sb
        .from(TABLE)
        .upsert(row, { onConflict: 'user_id' })
        .select('preferences, personality')
        .single();

      if (error) return { data: null, error: error.message };
      return { data, error: null };
    } catch (err) {
      return { data: null, error: err.message || 'No se pudieron guardar los ajustes' };
    }
  }

  window.CLONER_SUPABASE_DATA = {
    isDataReady,
    getAuthUser,
    fetchSettings,
    upsertSettings,
  };
})();
