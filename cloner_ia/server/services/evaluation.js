const NICHE_WEIGHTS = {
  Lifestyle: { influence: 4, commercial: 3, viral: 2 },
  Beauty: { influence: 5, commercial: 5, viral: 4 },
  Gaming: { influence: 3, commercial: 2, viral: 6 },
  Tech: { influence: 2, commercial: 5, viral: 3 },
  Tecnología: { influence: 2, commercial: 5, viral: 3 },
  Fitness: { influence: 4, commercial: 4, viral: 3 },
  Educación: { influence: 3, commercial: 3, viral: 2 },
  Moda: { influence: 5, commercial: 5, viral: 4 },
  Viajes: { influence: 3, commercial: 4, viral: 3 },
};

function nicheWeights(niche) {
  return NICHE_WEIGHTS[niche] || NICHE_WEIGHTS.Lifestyle;
}

const VIRAL_LABELS = ['Baja', 'Media', 'Alta', 'Muy alta'];

/** Clon dedicado: umbral alto en simetría/encaje (perfiles estereotipo). Casi todos → contribución. */
export function qualifiesForDedicatedClone(faceProfile) {
  if (!faceProfile || typeof faceProfile.symmetry !== 'number') return false;
  const fit = Number(faceProfile.campaignFit) || 0;
  const stereotype =
    faceProfile.symmetry * 0.42 +
    fit * 0.34 +
    (Number(faceProfile.lighting) || 0) * 0.14 +
    (Number(faceProfile.clarity) || 0) * 0.1;
  return stereotype >= 0.71 && faceProfile.symmetry >= 0.67 && fit >= 0.62;
}

export function runEvaluation({
  niche,
  biometricCaptured,
  voiceRecorded,
  voiceSkipped,
  planId,
  faceProfile,
}) {
  const weights = nicheWeights(niche);

  if (faceProfile && typeof faceProfile.campaignFit === 'number') {
    const fit = Math.min(1, Math.max(0, Number(faceProfile.campaignFit)));
    let influence = Math.round(48 + fit * 38 + weights.influence + (biometricCaptured ? 6 : 0));
    let commercial = Math.round(
      50 + fit * 36 + weights.commercial + (voiceRecorded ? 5 : voiceSkipped ? -2 : 0)
    );
    if (planId === 'pro') commercial += 3;
    if (planId === 'creator') influence += 2;
    if (planId === 'enterprise') {
      influence = Math.min(99, influence + 4);
      commercial = Math.min(99, commercial + 5);
    }
    influence = Math.min(98, Math.max(32, influence + Math.floor(Math.random() * 5) - 2));
    commercial = Math.min(97, Math.max(32, commercial + Math.floor(Math.random() * 5) - 2));

    const tier =
      qualifiesForDedicatedClone(faceProfile) && influence >= 74 && commercial >= 70
        ? 'full'
        : 'partial';

    const viral =
      fit >= 0.75 && tier === 'full'
        ? 'Alta'
        : fit >= 0.55
          ? 'Media'
          : 'Baja';

    return { tier, influence, commercial, viral };
  }

  const base = 62 + Math.floor(Math.random() * 18);

  let influence = Math.min(98, base + weights.influence + (biometricCaptured ? 8 : 0));
  let commercial = Math.min(97, base + weights.commercial + (voiceRecorded ? 6 : voiceSkipped ? -2 : 0));
  const viralScore = weights.viral + (planId === 'pro' ? 2 : planId === 'creator' ? 1 : 0);
  const viral = VIRAL_LABELS[Math.min(3, Math.floor(viralScore / 2))];

  if (planId === 'enterprise') {
    influence = Math.min(99, influence + 4);
    commercial = Math.min(99, commercial + 5);
  }

  const tier = 'partial';

  return {
    tier,
    influence: Math.round(influence),
    commercial: Math.round(commercial),
    viral,
  };
}

export function generateCloneName() {
  const prefixes = ['Nova', 'Echo', 'Apex', 'Lumen', 'Pulse', 'Vertex', 'Prism', 'Aura'];
  const suffix = Math.floor(Math.random() * 900) + 100;
  return `${prefixes[Math.floor(Math.random() * prefixes.length)]} ${suffix}`;
}

export function generateAccountId() {
  return `CLN-${Math.floor(100000 + Math.random() * 900000)}`;
}

export function buildFragments(niche, tier) {
  const pool = [
    { label: 'Sonrisa', message: 'Las marcas de lifestyle buscan perfiles con tu tipo de sonrisa.' },
    { label: 'Tono de voz', message: `Voz natural que encaja con narraciones de ${niche}.` },
    { label: 'Expresiones', message: 'Ideal para reels, stories y contenido cercano.' },
    { label: 'Gesticulación', message: 'Gestos dinámicos que enganchan en video.' },
    { label: 'Mirada', message: 'Perfecta para portadas y piezas donde la conexión visual importa.' },
    { label: 'Energía en cámara', message: 'Transmites confianza — las marcas lo valoran.' },
  ];
  const count = tier === 'full' ? 4 : 3;
  return pool.slice(0, count).map((f) => ({ ...f }));
}
