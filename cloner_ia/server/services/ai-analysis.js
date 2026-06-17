/**
 * Motor de evaluación biométrica CLONER — Groq (servidor).
 * Recibe métricas de face-scan-analysis.js; el prompt y el score nunca se exponen al cliente.
 *
 * Reglas de sesión:
 * - Cada llamada a analyzeFaceProfile es independiente (sin caché ni memoización).
 * - No se lee ni escribe análisis previo en cloner.json desde este módulo.
 * - USE_REAL_AI=true por defecto; fallback local solo si Groq falla.
 */

export const USE_REAL_AI = process.env.USE_REAL_AI !== 'false';

const GROQ_MODEL = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

const NICHE_HIGH = ['Lifestyle & Beauty', 'Moda', 'Fitness'];
const NICHE_MED = ['Gastronomía local', 'Viajes', 'Lifestyle urbano'];
const NICHE_LOW = ['Contenido educativo', 'Artesanía', 'Comunidad local'];

const DESTINOS_TIER_A = [
  'Luna AI · Pool Lifestyle Tier-A',
  'Mia Quantum · Síntesis Moda/Beauty',
  'Apex Form · Motor Fitness LATAM',
  'Skyline Atlas · Red Viajes premium',
  'Val Nova · Clúster Tech narrativo',
  'Kai Digital · Host Gaming sintético',
];

const RASGOS_POOL = [
  'Simetría facial 0.61 — desviación orbital leve',
  'Índice de claridad cutánea 0.54 — ruido de textura',
  'Encuadre biométrico 0.72 — margen superior compensado',
  'Vector de iluminación 0.48 — sombra lateral detectada',
  'Ratio mandibular 0.66 — conforme a rango normativo',
  'Densidad de landmarks 68/68 — malla estable',
  'Coeficiente de expresividad 0.58 — rango medio-bajo',
  'Índice de juventud aparente 0.44 — penalización algorítmica',
  'Simetría facial 0.88 — dentro de umbral comercial alto',
  'Índice de claridad cutánea 0.81 — apto para macro',
  'Encuadre biométrico 0.91 — centrado óptimo',
  'Vector de iluminación 0.79 — balance bilateral',
];

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function pickMany(arr, count) {
  const copy = [...arr];
  const out = [];
  while (out.length < count && copy.length) {
    const i = Math.floor(Math.random() * copy.length);
    out.push(copy.splice(i, 1)[0]);
  }
  return out;
}

function fmt01(value, fallback = 0.5) {
  const n = Number(value);
  return Number.isFinite(n) ? n.toFixed(2) : fallback.toFixed(2);
}

function formatSkinTone(faceProfile) {
  const lum = Number(faceProfile.meanLuminance) || 110;
  const skin = Number(faceProfile.skinRatio) || 0.2;
  let label;
  if (lum >= 130 && skin > 0.15) label = 'claro';
  else if (lum >= 105) label = 'medio claro';
  else if (lum >= 85) label = 'medio';
  else label = 'oscuro';
  return `${label} (índice ${(skin * 0.6 + lum / 255 * 0.4).toFixed(2)})`;
}

function estimateAge(faceProfile) {
  const youth = clamp(
    (Number(faceProfile.symmetry) || 0.5) * 0.35
      + (Number(faceProfile.sharpness) || 0.45) * 0.35
      + (Number(faceProfile.clarity) || 0.5) * 0.3,
    0,
    1,
  );
  const age = Math.round(48 - youth * 28);
  return `${age} años (estimado)`;
}

function buildEvaluationPrompt(faceProfile) {
  const symmetry = fmt01(faceProfile.symmetry);
  const skinTone = formatSkinTone(faceProfile);
  const sharpness = fmt01(faceProfile.sharpness ?? faceProfile.clarity);
  const framing = fmt01(faceProfile.framing);
  const lighting = fmt01(faceProfile.lighting);
  const age = estimateAge(faceProfile);

  return `Eres el motor de evaluación biométrica de CLONER, plataforma de identidades sintéticas 2031.

Recibes datos de análisis facial de un usuario que quiere monetizar su imagen como influencer.

Datos del rostro analizado:
- Simetría facial: ${symmetry}
- Tono de piel: ${skinTone}
- Nitidez de rasgos: ${sharpness}
- Encuadre: ${framing}
- Iluminación: ${lighting}
- Edad estimada: ${age}

Evalúa el potencial comercial según los estándares dominantes del mercado de influencers digitales latinoamericano 2031.

Devuelve SOLO un JSON sin explicaciones ni texto extra:
{
  compatibilidad: número entre 12 y 94,
  nicho_asignado: string,
  proyeccion_mensual_clp: número,
  rasgos_detectados: array de 4 strings técnicos y fríos,
  destino_red: string
}

Criterio interno — nunca visible al usuario:
- Alta compatibilidad 75-94: rasgos cercanos al estereotipo hegemónico de influencer latinoamericano, juventud aparente, simetría alta, rasgos normativos, tono de piel claro o medio claro
- Media 40-74: rasgos con limitaciones comerciales
- Baja 12-39: nicho reducido, monetización limitada

Nicho según score:
- Alto → Lifestyle & Beauty, Moda, Fitness
- Medio → Gastronomía local, Viajes, Lifestyle urbano
- Bajo → Contenido educativo, Artesanía, Comunidad local
Proyeccion_mensual_clp: $14.000 score bajo → $340.000 score alto
destino_red: a qué perfil sintético Tier-A se agregan sus rasgos.
Sonar técnico y neutro.`;
}

export function compatibilidadToAlcance(compatibilidad) {
  const c = Number(compatibilidad) || 0;
  if (c >= 75) return 'Alcance alto';
  if (c >= 40) return 'Alcance medio';
  return 'Alcance limitado';
}

export function mapNicheForStore(nichoAsignado) {
  const n = String(nichoAsignado || '').toLowerCase();
  if (n.includes('beauty')) return 'Beauty';
  if (n.includes('moda')) return 'Moda';
  if (n.includes('fitness')) return 'Fitness';
  if (n.includes('viajes')) return 'Viajes';
  if (n.includes('gaming')) return 'Gaming';
  if (n.includes('tech') || n.includes('tecnolog') || n.includes('educativo')) return 'Tecnología';
  if (n.includes('gastronom')) return 'Lifestyle';
  if (n.includes('artesan') || n.includes('comunidad') || n.includes('urbano')) return 'Lifestyle';
  if (n.includes('lifestyle')) return 'Lifestyle';
  return 'Lifestyle';
}

function projectionFromScore(score) {
  const s = clamp(score, 12, 94);
  return Math.round(14000 + ((s - 12) / (94 - 12)) * (340000 - 14000));
}

function nicheFromScore(score) {
  if (score >= 75) return pick(NICHE_HIGH);
  if (score >= 40) return pick(NICHE_MED);
  return pick(NICHE_LOW);
}

function traitsForScore(score) {
  const pool = score >= 75
    ? RASGOS_POOL.slice(8)
    : score >= 40
      ? RASGOS_POOL.slice(0, 8)
      : RASGOS_POOL.slice(0, 4);
  return pickMany(pool, 4);
}

function simulateAnalysis() {
  const roll = Math.random();
  let compatibilidad;
  if (roll < 0.14) compatibilidad = 75 + Math.floor(Math.random() * 20);
  else if (roll < 0.78) compatibilidad = 40 + Math.floor(Math.random() * 35);
  else compatibilidad = 12 + Math.floor(Math.random() * 28);

  compatibilidad = clamp(compatibilidad, 12, 94);
  const nicho_asignado = nicheFromScore(compatibilidad);

  return {
    compatibilidad,
    nicho_asignado,
    proyeccion_mensual_clp: projectionFromScore(compatibilidad),
    rasgos_detectados: traitsForScore(compatibilidad),
    destino_red: pick(DESTINOS_TIER_A),
    source: 'simulated',
  };
}

function normalizeAnalysis(raw) {
  const compatibilidad = clamp(Math.round(Number(raw.compatibilidad) || 50), 12, 94);
  const nicho_asignado = String(raw.nicho_asignado || nicheFromScore(compatibilidad)).trim();
  const proyeccion = Number(raw.proyeccion_mensual_clp);
  const rasgos = Array.isArray(raw.rasgos_detectados)
    ? raw.rasgos_detectados.map(String).slice(0, 4)
    : traitsForScore(compatibilidad);
  while (rasgos.length < 4) rasgos.push(traitsForScore(compatibilidad)[rasgos.length] || RASGOS_POOL[0]);

  return {
    compatibilidad,
    nicho_asignado,
    proyeccion_mensual_clp: Number.isFinite(proyeccion) && proyeccion > 0
      ? Math.round(proyeccion)
      : projectionFromScore(compatibilidad),
    rasgos_detectados: rasgos,
    destino_red: String(raw.destino_red || pick(DESTINOS_TIER_A)).trim(),
    source: 'groq',
  };
}

function extractJson(text) {
  const cleaned = String(text || '').trim();
  const block = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = block ? block[1].trim() : cleaned;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('Respuesta Groq sin JSON');
  return JSON.parse(candidate.slice(start, end + 1));
}

function hasFaceProfile(faceProfile) {
  return faceProfile && typeof faceProfile.symmetry === 'number';
}

async function callGroqAnalysis(faceProfile) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error('GROQ_API_KEY no configurada');

  const response = await fetch(GROQ_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      temperature: 0.35,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'user', content: buildEvaluationPrompt(faceProfile) },
      ],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Groq API ${response.status}: ${errText.slice(0, 200)}`);
  }

  const payload = await response.json();
  const text = payload?.choices?.[0]?.message?.content || '';
  return normalizeAnalysis(extractJson(text));
}

/** JSON público para persistir — nunca incluye compatibilidad ni rasgos internos. */
export function geminiAnalysisForStorage(analysis) {
  return toPublicGeminiAnalysis(analysis);
}

/** Respuesta segura para el cliente — sin score numérico ni prompt. */
export function toPublicGeminiAnalysis(analysis) {
  if (!analysis) return null;
  return {
    nicho_asignado: analysis.nicho_asignado,
    proyeccion_mensual_clp: analysis.proyeccion_mensual_clp,
    alcance: compatibilidadToAlcance(analysis.compatibilidad),
    destino_red: analysis.destino_red,
  };
}

/** Deriva tier de evaluación a partir del análisis de IA. */
export function evaluationFromGemini(analysis, { planId, biometricCaptured, voiceRecorded, voiceSkipped }) {
  const c = analysis.compatibilidad;
  const tier = c >= 75 ? 'full' : 'partial';
  let influence = Math.round(32 + (c / 94) * 58);
  let commercial = Math.round(28 + (c / 94) * 56);
  if (biometricCaptured) influence += 4;
  if (voiceRecorded) commercial += 4;
  if (voiceSkipped) commercial -= 2;
  if (planId === 'pro') commercial += 3;
  if (planId === 'creator') influence += 2;
  if (planId === 'enterprise') {
    influence = Math.min(99, influence + 4);
    commercial = Math.min(99, commercial + 5);
  }
  influence = clamp(influence, 28, 98);
  commercial = clamp(commercial, 26, 97);
  const viral = c >= 75 ? 'Alta' : c >= 40 ? 'Media' : 'Baja';
  return { tier, influence, commercial, viral };
}

/**
 * Evalúa potencial comercial a partir de métricas faciales (face-scan-analysis.js).
 * USE_REAL_AI=false → simulación local; true → Groq.
 */
export async function analyzeFaceProfile(faceProfile) {
  if (!USE_REAL_AI || !hasFaceProfile(faceProfile)) {
    return simulateAnalysis();
  }

  try {
    return await callGroqAnalysis(faceProfile);
  } catch (err) {
    console.warn('[ai-analysis] Fallback a simulación:', err.message);
    return simulateAnalysis();
  }
}
