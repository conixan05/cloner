/** Endpoints reales del servidor CLONER (Node en :3001, proxy /api en dev) */
(function () {
  window.CLONER_API_REFERENCE = {
    base: '/api',
    healthPath: '/api/health',
    groups: [
      {
        title: 'Catálogo público',
        description: 'Datos que alimentan la landing (planes, marketplace, casos). Sin autenticación.',
        endpoints: [
          { method: 'GET', path: '/api/health', auth: false, desc: 'Estado del servicio' },
          { method: 'GET', path: '/api/plans', auth: false, desc: 'Planes de precios' },
          { method: 'GET', path: '/api/marketplace', auth: false, desc: 'Rasgos del marketplace' },
          { method: 'GET', path: '/api/success-cases', auth: false, desc: 'Casos de éxito' },
          { method: 'GET', path: '/api/stats/platform', auth: false, desc: 'Métricas agregadas de la red' },
        ],
      },
      {
        title: 'Cuenta y sesión',
        description: 'Registro, login y perfil. Requiere token Bearer en rutas marcadas.',
        endpoints: [
          { method: 'POST', path: '/api/auth/register', auth: false, desc: 'Crear cuenta' },
          { method: 'POST', path: '/api/auth/login', auth: false, desc: 'Iniciar sesión' },
          { method: 'POST', path: '/api/auth/supabase-session', auth: false, desc: 'Vincular sesión Supabase' },
          { method: 'GET', path: '/api/auth/me', auth: true, desc: 'Perfil del usuario autenticado' },
          { method: 'POST', path: '/api/onboarding/complete', auth: true, desc: 'Finalizar onboarding' },
        ],
      },
      {
        title: 'Panel (autenticado)',
        description: 'Métricas y ajustes del dashboard en app.html.',
        endpoints: [
          { method: 'GET', path: '/api/dashboard/overview', auth: true, desc: 'Resumen del panel' },
          { method: 'GET', path: '/api/dashboard/settings', auth: true, desc: 'Ajustes del clon' },
          { method: 'PUT', path: '/api/dashboard/settings', auth: true, desc: 'Guardar ajustes' },
          { method: 'GET', path: '/api/dashboard/posts', auth: true, desc: 'Publicaciones' },
          { method: 'GET', path: '/api/dashboard/activity', auth: true, desc: 'Actividad reciente' },
          { method: 'GET', path: '/api/dashboard/payouts', auth: true, desc: 'Liquidaciones' },
          { method: 'GET', path: '/api/dashboard/revenue-chart', auth: true, desc: 'Serie de ingresos' },
        ],
      },
    ],
  };
})();
