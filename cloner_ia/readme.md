# CLONER

Plataforma web de identidad sintética — frontend + API (Node + JSON/SQLite).

## Requisitos

- Node.js 20+

## Inicio rápido

```bash
node scripts/dev.mjs
```

- **Landing:** http://localhost:5173/
- **App:** http://localhost:5173/app
- **API:** http://localhost:3001/api/health

En Windows también puedes usar `iniciar.bat` o `iniciar.ps1`.

## Estructura del proyecto

```
cloner_ia/
├── pages/              # Páginas HTML (rutas públicas)
│   ├── index.html      # Landing marketing → /
│   ├── app.html        # Plataforma → /app
│   ├── legal.html      # Legal → /legal
│   └── api-docs.html   # API REST → /api-docs
├── public/             # Assets estáticos servidos por el front
│   ├── css/            # Estilos (base + landing + app)
│   ├── js/
│   │   ├── core/       # cloner-api, plan-cards, neo-button
│   │   ├── landing/    # landing.js, landing-motion.js
│   │   ├── app/        # main.js, auth-flow, dashboard…
│   │   ├── lib/        # supabase, legal-docs
│   │   └── docs/       # api-docs
│   └── assets/         # SVG avatares, marketplace
├── server/             # API REST + servidor estático
├── scripts/            # dev, build, verify
├── data/               # cloner.json, uploads
└── dist/               # Build de producción (generado, no editar)
```

## Rutas web

| URL | Página | Descripción |
|-----|--------|-------------|
| `/` | `pages/index.html` | Sitio público |
| `/app` | `pages/app.html` | Registro, onboarding, panel |
| `/legal` | `pages/legal.html` | Términos y privacidad |
| `/api-docs` | `pages/api-docs.html` | Referencia API |

Las rutas antiguas (`/app.html`, `/styles.css`, `/src/…`) redirigen automáticamente.

## Desarrollo

```bash
node scripts/dev.mjs          # API :3001 + Web :5173
node scripts/verify-api.mjs   # Prueba API (con servidor activo)
node scripts/verify-store.mjs # Prueba almacenamiento
```

## Producción

```bash
node scripts/build.mjs
# Servir dist/ con tu hosting estático + API en :3001
```

## Flujo de producto

1. Landing → «Crear cuenta» → `/app?signup=1`
2. Registro/login → onboarding 7 pasos → `POST /api/onboarding/complete`
3. Panel con métricas y `POST /api/dashboard/tick`

## Datos

- Base: `data/cloner.json`
- Fotos: `data/uploads/{userId}/`
