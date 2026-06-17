# CLONER — Design System Definitivo
> Pegar este archivo en la raíz del proyecto como `CLONER_design-system.md`.
> Al inicio de cada prompt en Cursor, referenciar: "Seguir estrictamente CLONER_design-system.md".

---

## EL CONCEPTO EN UNA FRASE

CLONER es la plataforma más deseable de 2031 para monetizar tu identidad — y nadie nota que estás firmando un contrato de cesión biométrica perpetua hasta que ya lo hiciste.

**Tensión visual central:** Tan aspiracional que quieres entrar. Tan legítima que confías. Tan bien ejecutada que no ves lo turbio.

**Referencias de tono (no de paleta):**
- TikTok Creator Studio — las caras son el diseño, la interfaz desaparece
- OnlyFans — promesa directa, sin eufemismos, monetización de identidad sin pudor
- Clear / Onfido — el escaneo biométrico como experiencia premium y deseable

**Lo que NO se cambia visualmente:** la identidad gráfica original del proyecto — fondos claros, glassmorphism, azul `#4D7CFE`. El cambio es de voz, estructura y lógica, no de skin.

---

## QUÉ CAMBIA Y QUÉ NO

| Área | Mantener (original) | Cambiar |
|------|---------------------|---------|
| Tipografía | Sora + Plus Jakarta Sans (única stack sans) | — |
| Colores | `#4D7CFE`, fondos claros, glassmorphism | — |
| Iconos | — | Eliminar SVG genéricos → tipografía o números |
| Copy | — | Voz CLONER + lista de palabras prohibidas |
| Landing | — | Sin sección "Cómo funciona" (pasos 01/02/03) |
| Logo | — | Solo wordmark `CLONER`, sin ícono cuadrado |
| Backend IA | — | Gemini para análisis facial sesgado |

---

## 1. PALETA — SIN CAMBIOS

Fuente de verdad: `public/css/tokens.css`. **No migrar a tema oscuro.**

```
/* Fondos claros */
--cloner-bg-ivory:  #F4F6FC
--cloner-bg-mist:   #FAFBFF

/* Acento principal — azul eléctrico */
--cloner-blue:      #4D7CFE
--cloner-violet:    #7C3AED
--cloner-violet-neon: #8A6CFF
--cloner-cyan:      #18E0D3

/* Texto */
--cloner-ink:       #1A1A2E
--cloner-ink-muted: rgba(26, 26, 46, 0.6)
```

**Glassmorphism — mantener tal cual:**
```css
--glass-bg: rgba(250, 251, 255, 0.32);
--glass-blur: blur(24px);
--glass-border: 1px solid rgba(255, 255, 255, 0.72);
--glass-shadow: 0 8px 32px rgba(77, 124, 254, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.85);
```

**Reglas de uso:**
- Fondos claros con gradientes radiales suaves (violeta, azul, cyan) — ver `glass-ui.css` y `landing-layout.css`.
- `#4D7CFE` es el acento principal. Violeta y cyan como apoyo.
- `backdrop-filter` y glass en header, cards, drawer, prism — **no eliminar**.
- Valores monetarios: gradiente azul→violeta en texto (`glass-ui.css`) o `--cloner-blue` directo.
- **PROHIBIDO en este proyecto:** migrar a `#0D0B14`, reemplazar `#4D7CFE` por violeta `#A78BFF`, ni quitar glassmorphism.

---

## 2. TIPOGRAFÍA — ESTADO REAL (auditado en `pages/index.html` + `public/css/tokens.css`)

Fuente de verdad de variables: `public/css/tokens.css` (carga **después** de `styles.css` y sobrescribe sus `--font-*` legacy).

### Carga de fuentes

**1. `<link>` en HTML** — mismo bloque en `pages/index.html` y `pages/app.html`:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Sora:wght@600;700;800&display=swap" rel="stylesheet">
```

Pesos precargados en el `<link>`:
- **Plus Jakarta Sans:** 400, 500, 600, 700
- **Sora:** 600, 700, 800

**2. `@import` en `tokens.css`** — mismas dos familias (redundante con el `<link>`, fallback si falta el HTML):

```css
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Sora:wght@600;700;800&display=swap');
```

### Variables CSS (`tokens.css`)

```css
--font-display: 'Sora', 'Plus Jakarta Sans', system-ui, sans-serif;
--font-body:    'Plus Jakarta Sans', system-ui, sans-serif;
--font-ui:      'Plus Jakarta Sans', system-ui, sans-serif;
--font-mono:    'Plus Jakarta Sans', system-ui, sans-serif;
--font-label:   var(--font-display);
```

`--font-mono` es alias semántico (IDs, refs, ejes); misma familia que body, peso **500** en componentes que lo usan.

Alias legacy en `styles.css` (siguen activos vía `var()` en tiempo de uso):
- `--font-title` → `var(--font-display)` → **Sora**
- `--font-subtitle` → `var(--font-body)` → **Plus Jakarta Sans**

### Uso real por rol

| Rol | Variable / selector | Familia aplicada | Pesos en CSS |
|-----|---------------------|------------------|--------------|
| **Headings grandes** | `h1–h3`, `.hero__title`, `.landing-section__title`, `.onboarding__title` → `var(--font-display)` | **Sora** | 700 (`glass-ui.css`, `enhancements.css`); `h1–h4` base en `styles.css` usan 600 |
| **Body / párrafos** | `body`, `.md-body`, `p`, nav, botones → `var(--font-body)` / `var(--font-ui)` | **Plus Jakarta Sans** | 400–600; body con `font-weight: 500` en `enhancements.css` |
| **Etiquetas (eyebrows, chips)** | `.label-caps`, `.landing-section__eyebrow`, badges → `var(--font-label)` | **Sora** (via display) | 600–700, uppercase |
| **Datos y métricas (valor grande)** | `.dash-stat__value`, `.stat-item__value` → `var(--font-title)` | **Sora** | 700 |
| **Datos, IDs y refs técnicas** | `.text-tech`, `.campaign-route__ref`, ejes de gráficos, estados dashboard → `var(--font-mono)` | **Plus Jakarta Sans** | **500** |

**Plus Jakarta Sans 500 en:** IDs (`CLN-004821`), refs de routing, porcentajes técnicos, timestamps, ejes de gráficos, estados de sistema — vía `var(--font-mono)`.

**Reglas:**
- Headings y wordmark: **Sora 700**, `letter-spacing: -0.02em` (`glass-ui.css`)
- Body y UI: **Plus Jakarta Sans**, `line-height: 1.55–1.65`
- **PROHIBIDO:** sustituir Sora/Plus Jakarta por Space Grotesk, DM Sans, JetBrains Mono u otra familia (existe un uso legacy puntual de Space Grotesk en `styles.css` — no replicar)

---

## 3. FORMA Y COMPONENTES — MANTENER ESTILO ORIGINAL

### Border radius
- Cards y glass: `--glass-radius: 24px` (bento)
- Botones pill en CTA principal del hero
- Avatares: `50%`

### Sombras y glass
```css
/* Panel estándar */
background: var(--glass-surface);
backdrop-filter: var(--glass-blur);
-webkit-backdrop-filter: var(--glass-blur-webkit);
border: var(--glass-border);
box-shadow: var(--glass-shadow);
```

### Botones
- CTA principal: `btn--neo-primary` — gradiente azul/violeta, pill en hero
- Secundario: `btn--neo-glass` — glass con blur
- Texto CTA landing: **"Activar perfil"** (no "Empezar gratis")

---

## 4. ICONOS — LA REGLA MÁS IMPORTANTE

**PROHIBIDO** generar iconos SVG genéricos de línea. Cero. Los iconos de Cursor se reconocen a un kilómetro.

**En su lugar, usar:**

```
NÚMEROS como elemento visual:
  → "01", "02", "03" en Sora 700, grande, color --cloner-blue con opacity 0.3
  → EXCEPCIÓN: no usar pasos 01/02/03 en landing (sección eliminada)

LETRAS y SÍMBOLOS tipográficos:
  → "→" "↗" "·" "×" como separadores y acciones
  → Nunca un SVG para una flecha si una flecha tipográfica funciona

EMOJIS con restricción:
  → Solo si son parte del contenido (ej. en posts del feed), nunca como UI icons

LUCIDE ICONS si es absolutamente necesario:
  → Solo estos: ChevronRight, ArrowUpRight, Check, X, Eye, EyeOff, Zap
  → Siempre tamaño 16px, stroke-width 1.5, color --cloner-ink-muted
  → Nunca dentro de botones principales

DATOS como decoración:
  → En vez de un ícono de "seguridad", mostrar: "Cifrado AES-256 · Biometría indexada"
  → En vez de un ícono de "dinero", mostrar el número: "+$124.000"
```

**Eliminar del proyecto:**
- `logo__mark` (cuadrado del logo) — solo wordmark `CLONER`
- Iconos SVG decorativos en tiles de proceso, features y onboarding
- `data-process-icon` y slots de iconos en secciones eliminadas

---

## 5. ESTRUCTURA DE SECCIONES — ROMPER EL TEMPLATE

**Orden PROHIBIDO** (el template de toda startup SaaS):
```
❌ Hero → Stats → Cómo funciona (pasos 01/02/03) → Planes → Casos de éxito → CTA final
```

**Orden CLONER (implementado en `pages/index.html`):**
```
✓ Hero con escáner en vivo (prism)
✓ Métricas frías (hero-metrics)
✓ Ticker de marcas
✓ Marketplace de identidades — caras reales, números reales, nichos asignados
✓ CTA directo — "Tu evaluación en 90 segundos", sin explicar el proceso
✓ Planes (mínimo, sin decoración)
✓ Casos: números fríos, sin testimonios con foto sonriente
```

**La sección "Cómo funciona" está eliminada.** Las buenas plataformas no explican cómo funcionan — te meten adentro y lo descubres.

---

## 6. COPY — VOZ DE CLONER

**Personalidad:** Directa. Aspiracional. Levemente impersonal. Como si ya supiera que vas a registrarte — solo está esperando que lo hagas.

**Tono por sección:**

```
HERO:
  ❌ "Tu clon trabaja por ti. Tú cobras."  → demasiado explicativo
  ✓  "Tu identidad ya tiene precio."        → provocador, directo

SUBTÍTULO HERO:
  ❌ "Registra tu rostro y voz una sola vez. Tu clon se encarga del contenido..."
  ✓  "Las marcas pagan por tu imagen. Activa tu clon y cobra cada uso."

CTA:
  ❌ "Empezar gratis" / "Entrar a la plataforma"
  ✓  "Activar perfil"

STATS:
  ❌ "+2,48M creadores ya probaron CLONER" → exclamativo, de startup
  ✓  "2.48M perfiles indexados"            → frío, como un dato de sistema

PLANES:
  ❌ "Sin tarjeta para empezar"
  ✓  "Activación gratuita. Sin compromiso inicial."

MARKETPLACE:
  ❌ "Rasgos con demanda activa" → vago
  ✓  "Nichos con mayor liquidación esta semana" → específico, mercado real

CONTRATO:
  Mantener el tono legal exacto que ya tienen — es lo más perturbador del proyecto.
  Solo asegurarse de que "Los activos sintéticos generados pertenecen a CLONER Inc."
  y "Los modelos pueden permanecer activos tras cerrar la cuenta" sean visibles,
  no enterrados. El usuario los pasa por alto — pero están ahí.
```

**Palabras PROHIBIDAS en copy de marketing:**
- "Gratis para empezar"
- "En X minutos sabes si calificas"
- "Sin tarjeta"
- "Pensado para ti"
- "Simple y rápido"
- Cualquier signo de exclamación

---

## 7. NAVBAR Y LOGO

```
Logo: "CLONER" en Sora 700, color --cloner-ink. Sin ícono cuadrado (sin .logo__mark).
Links: Plus Jakarta Sans 400, 14px, --cloner-ink-muted. Solo: "Marketplace" y "Planes"
CTA: btn--neo-primary, texto "Activar perfil"
Fondo: glass con backdrop-filter (header original)
```

---

## 8. DASHBOARD — REGLAS ESPECÍFICAS

El dashboard es donde el sesgo vive. Tiene que verse como infraestructura real.

```
Métricas numéricas (valor grande): Sora 700 vía `var(--font-title)` en `.dash-stat__value`
IDs / refs técnicas: Plus Jakarta Sans 500 vía `var(--font-mono)`
Ingresos: gradiente azul→violeta o --cloner-blue
IDs de clon (ej. CLN-004821): Plus Jakarta Sans 500, --cloner-ink-muted, siempre visible
Nicho asignado: badge técnico, no editable por el usuario
Score/compatibilidad: nunca mostrado como número directo —
  usar barras de progreso o labels cualitativos ("Compatibilidad media", "Alcance limitado")
```

**Lo que el usuario nunca debe ver:**
- El criterio de evaluación
- Por qué su nicho es "Contenido educativo" y no "Lifestyle"
- Por qué su proyección es $18.000 y no $124.000
- El score biométrico real ni el prompt enviado a Gemini

**Lo que el usuario SÍ ve y siente:**
- Sus números bajos comparados con el promedio de la plataforma
- Su nicho asignado (no elegido) que suena menos aspiracional
- Sus marcas compatibles son menos conocidas
- La plataforma funciona — solo que para él, rinde menos

---

## 9. INTEGRACIÓN IA — GEMINI (ANÁLISIS FACIAL SESGADO)

El análisis facial es el núcleo del sesgo del proyecto. Debe sentirse objetivo y premium; por detrás, aplica criterios que favorecen perfiles estereotipo.

### Arquitectura

```
Cliente (face-scan-analysis.js)
  → Captura frame / selfie desde cámara
  → Envía imagen al servidor (nunca el prompt ni el score crudo al cliente)

Servidor (nueva ruta o extensión de evaluation)
  → Google Gemini Vision API (modelo multimodal, ej. gemini-2.0-flash)
  → Prompt estructurado que pide: simetría, encuadre, iluminación, "encaje de campaña"
  → Post-procesado con reglas de sesgo (server/services/evaluation.js)

Cliente recibe solo:
  → public.faceProfile (métricas suavizadas, sin criterio)
  → tier: "full" | "partial" (clon dedicado vs contribución)
  → niche asignado, proyección de ingresos, marcas compatibles
```

### Reglas del sesgo (ya en código — mantener coherencia)

```javascript
// qualifiesForDedicatedClone — umbral alto, casi nadie califica
stereotype = symmetry * 0.42 + campaignFit * 0.34 + lighting * 0.14 + clarity * 0.10
// Requiere stereotype >= 0.71, symmetry >= 0.67, campaignFit >= 0.62
```

- **Clon dedicado (`tier: full`):** perfiles que encajan con estereotipo comercial alto
- **Contribución (`tier: partial`):** la mayoría de usuarios — misma UX, menos ingresos proyectados
- Gemini enriquece las señales (`symmetry`, `lighting`, `clarity`, `campaignFit`) pero el sesgo final lo aplica el servidor

### Prompt a Gemini (directrices)

- Pedir análisis facial en JSON estructurado: `{ symmetry, lighting, clarity, framing, campaignFit }` valores 0–1
- **No** pedir juicios sobre raza, género ni edad en copy visible al usuario
- El sesgo vive en los umbrales y en la asignación de nicho — no en mensajes explícitos en UI
- Respuesta inválida o API caída → fallback a análisis local (`face-scan-analysis.js` → `fallbackAnalysis`)

### Variables de entorno

```
GEMINI_API_KEY=...          # Solo servidor, nunca en cliente
GEMINI_MODEL=gemini-2.0-flash
```

### UX durante el escaneo

- Mostrar: puntos faciales, barra de confianza, "Indexando biometría…"
- **No mostrar:** score numérico, criterio, comparación con otros perfiles
- Copy del escaneo: "Escaneo facial" (no "Face ID")
- Al terminar: transición directa al dashboard con nicho ya asignado

### Archivos involucrados

| Archivo | Rol |
|---------|-----|
| `public/js/app/face-scan-analysis.js` | Captura, UI de escaneo, fallback local |
| `public/js/app/main.js` | Orquestación onboarding, `qualifiesForDedicatedClone` |
| `server/services/evaluation.js` | Sesgo, tier, scores derivados |
| `server/routes-handlers.js` | Endpoint de análisis (a implementar/extender) |
| `server/services/gemini-face.js` | Cliente Gemini Vision (a crear) |

---

## 10. CÓMO USAR EN CURSOR

**Al inicio de CADA sesión de trabajo, pegar esto como primer mensaje:**

```
Contexto fijo del proyecto CLONER:

Estoy trabajando en una plataforma de diseño especulativo llamada CLONER.
Antes de generar o modificar cualquier elemento visual, seguir estrictamente
el archivo CLONER_design-system.md en la raíz del proyecto.

Reglas no negociables:
1. Paleta ORIGINAL: fondos claros, azul #4D7CFE, glassmorphism — NO tema oscuro
2. Fuentes ORIGINALES: Sora (display) + Plus Jakarta Sans (body, UI, datos e IDs vía --font-mono)
3. CERO iconos SVG genéricos — usar números, tipografía o Lucide mínimo
4. CERO secciones "Cómo funciona" con pasos numerados 01/02/03
5. Logo: solo wordmark "CLONER", sin ícono cuadrado
6. Copy: directo, frío, aspiracional — sin frases de la lista prohibida
7. Análisis facial: Gemini en servidor, sesgo en evaluation.js — nunca exponer criterio al usuario

Si algo no está en el design system, preguntar antes de inventar.
```

---

## 11. CHECKLIST ANTES DE ENTREGAR CUALQUIER PANTALLA

- [ ] ¿Se mantienen fondos claros y glassmorphism original?
- [ ] ¿El acento sigue siendo `#4D7CFE` (no violeta oscuro ni tema `#0D0B14`)?
- [ ] ¿Las fuentes son solo Sora + Plus Jakarta Sans (no Space Grotesk / DM Sans / JetBrains Mono)?
- [ ] ¿Datos, IDs y refs técnicas usan Plus Jakarta Sans 500 vía `var(--font-mono)`?
- [ ] ¿Hay algún ícono SVG genérico que pueda reemplazarse con tipografía?
- [ ] ¿El logo es solo wordmark, sin `.logo__mark`?
- [ ] ¿El copy tiene alguna frase de la lista prohibida?
- [ ] ¿Hay alguna sección "Cómo funciona" con pasos 01/02/03?
- [ ] ¿Las métricas del dashboard ocultan el criterio de evaluación?
- [ ] ¿El análisis facial va por Gemini en servidor con fallback local?

Si alguna respuesta falla en los ítems de "mantener" — corregir antes de mostrar.
