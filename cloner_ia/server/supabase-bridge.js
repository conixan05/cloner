/**
 * Valida access_token de Supabase contra Auth API y devuelve el usuario.
 */
export async function fetchSupabaseUser(accessToken) {
  const url = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  if (!url || !anonKey || url.includes('TU_PROYECTO')) {
    return { error: 'SUPABASE_URL y SUPABASE_ANON_KEY no configurados en .env del servidor' };
  }

  const res = await fetch(`${url.replace(/\/$/, '')}/auth/v1/user`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      apikey: anonKey,
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return { error: data.msg || data.message || data.error_description || 'Token Supabase inválido' };
  }
  return { user: data };
}
