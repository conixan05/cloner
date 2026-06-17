/**
 * SadTalker vía fal.ai — lip-sync real con foto + audio.
 * Requiere FAL_KEY en .env (créditos en fal.ai/dashboard/billing).
 */
import fs from 'fs';
import path from 'path';
import { fal } from '@fal-ai/client';

function getFalKey() {
  const key = process.env.FAL_KEY?.trim();
  if (!key) throw new Error('FAL_KEY no configurado. Añádelo en .env');
  return key;
}

function fileToDataUri(filePath) {
  const buf = fs.readFileSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const mime = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.wav': 'audio/wav',
    '.mp3': 'audio/mpeg',
    '.webm': 'audio/webm',
    '.m4a': 'audio/mp4',
  }[ext] || 'application/octet-stream';
  return `data:${mime};base64,${buf.toString('base64')}`;
}

async function resolveAudioUri(drivenAudio) {
  if (Buffer.isBuffer(drivenAudio)) {
    return `data:audio/wav;base64,${drivenAudio.toString('base64')}`;
  }
  if (typeof drivenAudio === 'string' && drivenAudio.startsWith('http')) {
    return drivenAudio;
  }
  if (typeof drivenAudio === 'string' && fs.existsSync(drivenAudio)) {
    return fileToDataUri(drivenAudio);
  }
  throw new Error('Audio inválido para fal.ai');
}

async function resolveImageUri(sourceImage) {
  if (Buffer.isBuffer(sourceImage)) {
    return `data:image/jpeg;base64,${sourceImage.toString('base64')}`;
  }
  if (typeof sourceImage === 'string' && fs.existsSync(sourceImage)) {
    return fileToDataUri(sourceImage);
  }
  throw new Error('Imagen inválida para fal.ai');
}

export async function generateFalVideo(sourceImage, drivenAudio, onProgress) {
  fal.config({ credentials: getFalKey() });

  onProgress?.({ phase: 'Enviando a fal.ai…', progress: 15 });

  const source_image_url = await resolveImageUri(sourceImage);
  const driven_audio_url = await resolveAudioUri(drivenAudio);

  const result = await fal.subscribe('fal-ai/sadtalker', {
    input: {
      source_image_url,
      driven_audio_url,
      still_mode: true,
      preprocess: 'crop',
      face_model_resolution: '256',
      expression_scale: 1,
    },
    logs: true,
    onQueueUpdate: (update) => {
      if (update.status === 'IN_PROGRESS') {
        onProgress?.({ phase: 'Animando tu rostro con IA…', progress: 50 });
      }
    },
  });

  const videoUrl = result?.data?.video?.url;
  if (!videoUrl) throw new Error('fal.ai no devolvió URL de video');

  onProgress?.({ phase: 'Descargando video…', progress: 92 });
  return { url: videoUrl, provider: 'fal' };
}

export function formatFalError(err) {
  const msg = String(err?.message || err || '');
  if (msg.includes('401') || msg.includes('Unauthorized')) {
    return 'FAL_KEY inválido. Revisa tu clave en fal.ai/dashboard/keys';
  }
  if (msg.includes('402') || msg.includes('insufficient') || msg.includes('balance')) {
    return 'Sin crédito en fal.ai. Recarga en fal.ai/dashboard/billing';
  }
  return msg || 'Error al generar video con fal.ai';
}
