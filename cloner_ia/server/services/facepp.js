/**
 * Integración Face++ — detección facial y atributos.
 * Credenciales solo en servidor (FACEPP_API_KEY / FACEPP_API_SECRET).
 */

const FACEPP_DETECT_URL = 'https://api-us.faceplusplus.com/facepp/v3/detect';

const EMOTION_LABELS = {
  happiness: 'Felicidad',
  sadness: 'Tristeza',
  anger: 'Enojo',
  surprise: 'Sorpresa',
  fear: 'Miedo',
  disgust: 'Disgusto',
  neutral: 'Neutral',
};

function getCredentials() {
  const apiKey = process.env.FACEPP_API_KEY?.trim();
  const apiSecret = process.env.FACEPP_API_SECRET?.trim();
  if (!apiKey || !apiSecret) {
    throw new Error('Credenciales Face++ no configuradas. Añade FACEPP_API_KEY y FACEPP_API_SECRET en .env');
  }
  return { apiKey, apiSecret };
}

function predominantEmotion(emotionObj) {
  if (!emotionObj || typeof emotionObj !== 'object') {
    return { key: 'neutral', label: 'Neutral', confidence: 0 };
  }
  const sorted = Object.entries(emotionObj).sort((a, b) => b[1] - a[1]);
  const [key, confidence] = sorted[0] || ['neutral', 0];
  return {
    key,
    label: EMOTION_LABELS[key] || key,
    confidence: Math.round(confidence),
  };
}

function normalizeGender(genderValue) {
  if (genderValue === 'Male') return { raw: 'Male', label: 'Masculino' };
  if (genderValue === 'Female') return { raw: 'Female', label: 'Femenino' };
  return { raw: genderValue || 'Unknown', label: 'No determinado' };
}

/**
 * @param {string} imageBase64 — imagen sin prefijo data:
 */
export async function detectFaceAttributes(imageBase64) {
  const { apiKey, apiSecret } = getCredentials();

  const form = new FormData();
  form.append('api_key', apiKey);
  form.append('api_secret', apiSecret);
  form.append('image_base64', imageBase64);
  form.append('return_attributes', 'gender,age,smiling,emotion,beauty');

  const res = await fetch(FACEPP_DETECT_URL, { method: 'POST', body: form });
  const data = await res.json().catch(() => ({}));

  // Log completo de la respuesta Face++ (éxito o error)
  console.log('[Face++] response.data:', data);

  if (!res.ok || data.error_message) {
    console.error('[Face++] error.response?.data:', data);
    const msg =
      data.error_message
      || (data.error ? String(data.error) : null)
      || `Face++ respondió con estado ${res.status}: ${JSON.stringify(data)}`;
    const error = new Error(msg);
    error.response = { data, status: res.status };
    throw error;
  }

  if (!Array.isArray(data.faces) || data.faces.length === 0) {
    console.error('[Face++] error.response?.data:', data);
    const msg = `No se detectó ningún rostro en la imagen. Respuesta Face++: ${JSON.stringify(data)}`;
    const error = new Error(msg);
    error.response = { data, status: res.status };
    throw error;
  }

  const face = data.faces[0];
  const attrs = face.attributes || {};
  const gender = normalizeGender(attrs.gender?.value);
  const emotion = predominantEmotion(attrs.emotion);
  const beautyMale = Math.round(attrs.beauty?.male_score ?? 0);
  const beautyFemale = Math.round(attrs.beauty?.female_score ?? 0);
  const beautyScore = gender.raw === 'Male' ? beautyMale : beautyFemale;

  return {
    age: Math.round(attrs.age?.value ?? 0),
    gender: gender.label,
    genderRaw: gender.raw,
    emotion: emotion.label,
    emotionRaw: emotion.key,
    emotionConfidence: emotion.confidence,
    smile: Math.round(attrs.smile?.value ?? attrs.smiling?.value ?? 0),
    beauty: beautyScore,
    beautyMale,
    beautyFemale,
    faceCount: data.face_num ?? data.faces.length,
    source: 'facepp',
  };
}
