/**
 * Análisis especulativo de influencer IA — derivado de atributos Face++.
 * Cada perfil recibe un nicho único según edad, emoción, belleza y sonrisa detectadas.
 */

const EMOTION_BASES = {
  happiness: ['Lifestyle & Wellness', 'Beauty & Skincare', 'Entretenimiento positivo'],
  neutral: ['Tech & Productividad', 'Educación digital', 'Lifestyle aspiracional'],
  surprise: ['Unboxing & Reviews', 'Tendencias virales', 'Contenido reactivo'],
  sadness: ['Storytelling emocional', 'Arte & expresión', 'Comunidad de apoyo'],
  anger: ['Opinión & debate', 'Activismo digital', 'Comentario social'],
  fear: ['Misterio & suspense', 'True crime sintético', 'Narrativa thriller'],
  disgust: ['Crítica & reseñas', 'Humor ácido', 'Contenido contrarian'],
};

const AGE_AUDIENCES = [
  { max: 22, audience: 'Gen Z (16–24) · TikTok / Reels', monetization: 'Medio-alto', viral: 'Muy alto' },
  { max: 30, audience: 'Jóvenes adultos (18–32) · Instagram / YouTube Shorts', monetization: 'Alto', viral: 'Alto' },
  { max: 40, audience: 'Millennials (25–40) · Multi-plataforma', monetization: 'Alto', viral: 'Medio-alto' },
  { max: 55, audience: 'Adultos (30–50) · LinkedIn / YouTube largo', monetization: 'Medio', viral: 'Medio' },
  { max: 99, audience: 'Audiencia madura (40+) · Facebook / newsletters', monetization: 'Medio-bajo', viral: 'Bajo' },
];

const AGE_SEGMENTS = [
  { max: 22, label: 'Gen Z native' },
  { max: 30, label: 'Millennial core' },
  { max: 42, label: 'Adulto digital' },
  { max: 99, label: 'Audiencia madura' },
];

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

function mapToVertical(nicho) {
  const n = String(nicho || '').toLowerCase();
  if (n.includes('beauty') || n.includes('skincare') || n.includes('glow')) return 'Beauty';
  if (n.includes('moda') || n.includes('fashion')) return 'Moda';
  if (n.includes('fitness') || n.includes('wellness') || n.includes('sport')) return 'Fitness';
  if (n.includes('gaming') || n.includes('game')) return 'Gaming';
  if (n.includes('tech') || n.includes('productividad') || n.includes('educación') || n.includes('educacion')) return 'Tecnología';
  if (n.includes('viaje') || n.includes('travel') || n.includes('destino')) return 'Viajes';
  if (n.includes('gastro') || n.includes('food') || n.includes('culin')) return 'Gastronomía';
  if (n.includes('entreten') || n.includes('viral') || n.includes('unboxing') || n.includes('review')) return 'Lifestyle';
  if (n.includes('storytelling') || n.includes('arte') || n.includes('comunidad')) return 'Lifestyle';
  if (n.includes('opinión') || n.includes('opinion') || n.includes('debate') || n.includes('activismo')) return 'Lifestyle';
  return 'Lifestyle';
}

function buildPersonalizedNiche(age, emotionRaw, beauty, smile, gender) {
  const pool = EMOTION_BASES[emotionRaw] || EMOTION_BASES.neutral;
  const poolIdx = (Math.round(age) + Math.round(beauty) + Math.round(smile)) % pool.length;
  const base = pool[poolIdx];

  const ageSeg = AGE_SEGMENTS.find((b) => age <= b.max)?.label || 'Perfil único';
  const traits = [];

  if (smile >= 78) traits.push('Alto carisma');
  else if (smile >= 55) traits.push('Engagement natural');
  else traits.push('Presencia sobria');

  if (beauty >= 80) traits.push('Estética premium');
  else if (beauty >= 65) traits.push('Look aspiracional');
  else traits.push('Autenticidad relatable');

  if (gender === 'Femenino' && beauty >= 68 && (emotionRaw === 'happiness' || smile >= 60)) {
    traits.push('Beauty-forward');
  } else if (gender === 'Masculino' && age <= 32 && emotionRaw !== 'sadness') {
    traits.push('Creator digital');
  }

  const signature = traits.slice(0, 2).join(' · ');
  return `${base} · ${ageSeg} · ${signature}`;
}

function buildNicheFingerprint(age, emotionRaw, beauty, smile, gender) {
  const raw = `${age}|${emotionRaw}|${beauty}|${smile}|${gender}`;
  let hash = 0;
  for (let i = 0; i < raw.length; i++) hash = (hash * 31 + raw.charCodeAt(i)) % 9973;
  return `CLN-NICHO-${String(hash).padStart(4, '0')}`;
}

function monetizationLevel(beauty, smile, age) {
  let score = beauty * 0.45 + smile * 0.25;
  if (age >= 22 && age <= 35) score += 12;
  if (smile >= 70) score += 8;
  score = clamp(Math.round(score), 0, 100);
  const label = score >= 78 ? 'Alto' : score >= 55 ? 'Medio' : 'Bajo';
  return { score, label };
}

function viralLevel(emotionRaw, smile, age) {
  let score = smile * 0.4;
  if (emotionRaw === 'happiness' || emotionRaw === 'surprise') score += 25;
  if (age <= 28) score += 15;
  if (emotionRaw === 'neutral') score -= 8;
  score = clamp(Math.round(score), 0, 100);
  const label = score >= 80 ? 'Viral' : score >= 58 ? 'Alto' : score >= 38 ? 'Medio' : 'Emergente';
  return { score, label };
}

function clonePersonality(emotion, smile, beauty, nicho) {
  const traits = [];
  if (smile >= 65) traits.push('cálida y accesible');
  if (beauty >= 72) traits.push('estética pulida');
  if (emotion === 'Felicidad' || emotion === 'Sorpresa') traits.push('energética');
  if (emotion === 'Neutral') traits.push('analítica y confiable');
  if (emotion === 'Tristeza') traits.push('introspectiva y auténtica');
  if (traits.length === 0) traits.push('versátil y adaptable');
  const vertical = mapToVertical(nicho);
  return `Clon ${traits.slice(0, 3).join(', ')} — optimizado para ${vertical} (${nicho.split('·')[0].trim()})`;
}

/**
 * @param {{ age: number, gender: string, emotion: string, emotionRaw: string, smile: number, beauty: number }} faceData
 */
export function generateInfluencerSpeculation(faceData) {
  const { age, gender, emotion, emotionRaw, smile, beauty } = faceData;
  const audienceBand = AGE_AUDIENCES.find((b) => age <= b.max) || AGE_AUDIENCES[AGE_AUDIENCES.length - 1];
  const monetization = monetizationLevel(beauty, smile, age);
  const viral = viralLevel(emotionRaw, smile, age);
  const nicho = buildPersonalizedNiche(age, emotionRaw, beauty, smile, gender);
  const vertical = mapToVertical(nicho);
  const globalScore = clamp(
    Math.round(beauty * 0.3 + smile * 0.2 + monetization.score * 0.25 + viral.score * 0.25),
    0,
    100,
  );

  return {
    nicho_recomendado: nicho,
    vertical,
    nicho_fingerprint: buildNicheFingerprint(age, emotionRaw, beauty, smile, gender),
    audiencia_objetivo: audienceBand.audience,
    potencial_monetizacion: monetization.label,
    potencial_monetizacion_score: monetization.score,
    nivel_viralidad: viral.label,
    nivel_viralidad_score: viral.score,
    personalidad_clon: clonePersonality(emotion, smile, beauty, nicho),
    score_global: globalScore,
    genero_estimado: gender,
    edad_estimada: age,
    emocion_predominante: emotion,
    beauty_score: beauty,
    nivel_sonrisa: smile,
    sistema: 'CLONER Neural Index v2.4 · Face++',
    timestamp: new Date().toISOString(),
  };
}

export { mapToVertical };
