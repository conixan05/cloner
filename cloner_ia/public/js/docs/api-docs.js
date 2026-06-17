(function () {
  const ref = window.CLONER_API_REFERENCE;
  const mount = document.getElementById('api-endpoints');
  const statusEl = document.getElementById('api-live-status');

  if (!ref || !mount) return;

  mount.innerHTML = ref.groups
    .map(
      (g) => `
    <section class="api-docs-group">
      <h2>${g.title}</h2>
      <p>${g.description}</p>
      <table class="api-docs-table">
        <thead><tr><th>Método</th><th>Ruta</th><th>Auth</th><th>Descripción</th></tr></thead>
        <tbody>
          ${g.endpoints
            .map(
              (e) => `
            <tr>
              <td class="method">${e.method}</td>
              <td><code>${e.path}</code></td>
              <td>${e.auth ? '<span class="auth-yes">Bearer</span>' : '—'}</td>
              <td>${e.desc}</td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </section>`
    )
    .join('');

  async function checkHealth() {
    if (!statusEl) return;
    try {
      const res = await fetch(ref.healthPath, { signal: AbortSignal.timeout(4000) });
      const data = await res.json();
      if (data?.ok) {
        statusEl.className = 'api-docs-page__status glass api-docs-page__status--ok';
        statusEl.textContent = `Servicio activo · ${data.service} · ${data.time}`;
      } else {
        throw new Error('invalid');
      }
    } catch {
      statusEl.className = 'api-docs-page__status glass api-docs-page__status--err';
      statusEl.textContent =
        'API no responde. Ejecuta iniciar.bat o node server/index.js y recarga esta página.';
    }
  }

  checkHealth();
})();
