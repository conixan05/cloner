/**
 * SadTalker vía Replicate — requiere crédito en replicate.com/account/billing
 */
import fs from 'fs';
import Replicate from 'replicate';

const SADTALKER_MODEL =
  'cjwbw/sadtalker:a519cc0cfebaaeade068b23899165a11ec76aaa1d2b313d40d214f204ec957a3';

function getToken() {
  const token = process.env.REPLICATE_API_TOKEN?.trim();
  if (!token) throw new Error('REPLICATE_API_TOKEN no configurado');
  return token;
}

function resolveOutputUrl(output) {
  if (!output) return null;
  if (typeof output === 'string') return output;
  if (Array.isArray(output)) return resolveOutputUrl(output[0]);
  if (typeof output.url === 'function') return output.url();
  if (output.url) return String(output.url);
  return null;
}

function mapPredictionToProgress(prediction, startedAt) {
  const elapsed = Date.now() - startedAt;
  const status = prediction?.status || 'processing';
  if (status === 'starting') return { phase: 'Subiendo a Replicate…', progress: 18 };
  if (status === 'processing') {
    return {
      phase: 'Generando video con IA…',
      progress: Math.min(85, 25 + Math.floor(elapsed / 1200)),
    };
  }
  if (status === 'succeeded') return { phase: 'Finalizando…', progress: 92 };
  return { phase: 'Generando video con IA…', progress: 30 };
}

export async function generateReplicateVideo(sourceImage, drivenAudio, onProgress) {
  const replicate = new Replicate({ auth: getToken() });
  const startedAt = Date.now();

  const imageInput = Buffer.isBuffer(sourceImage)
    ? sourceImage
    : fs.readFileSync(sourceImage);

  let audioInput = drivenAudio;
  if (Buffer.isBuffer(drivenAudio)) {
    audioInput = drivenAudio;
  } else if (typeof drivenAudio === 'string' && !drivenAudio.startsWith('http')) {
    audioInput = fs.readFileSync(drivenAudio);
  }

  onProgress?.({ phase: 'Enviando a Replicate…', progress: 12 });

  const output = await replicate.run(
    SADTALKER_MODEL,
    {
      input: {
        source_image: imageInput,
        driven_audio: audioInput,
        preprocess: 'crop',
        still_mode: true,
        use_enhancer: false,
        use_eyeblink: false,
        size_of_image: 256,
      },
    },
    (prediction) => onProgress?.(mapPredictionToProgress(prediction, startedAt)),
  );

  const videoUrl = resolveOutputUrl(output);
  if (!videoUrl) throw new Error('Replicate no devolvió URL de video');

  onProgress?.({ phase: 'Descargando video…', progress: 96 });
  return { url: videoUrl, provider: 'replicate' };
}

export function formatReplicateError(err) {
  const msg = String(err?.message || err || '');
  if (msg.includes('402') || msg.includes('Insufficient credit')) {
    return 'Sin crédito en Replicate. Recarga en replicate.com/account/billing';
  }
  if (msg.includes('429') || msg.includes('throttled')) {
    return 'Demasiadas solicitudes a Replicate. Espera un minuto.';
  }
  return msg.replace(/^Prediction failed:\s*/i, '') || 'Error con Replicate';
}

export function isInsufficientCredit(err) {
  const msg = String(err?.message || err || '');
  return msg.includes('402') || msg.includes('Insufficient credit');
}
