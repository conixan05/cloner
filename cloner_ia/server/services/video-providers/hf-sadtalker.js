/**
 * SadTalker vía Hugging Face Space.
 * Nota: muchos spaces no permiten descargar el MP4 desde el servidor (403).
 */
import fs from 'fs';
import { Client, handle_file } from '@gradio/client';

const HF_SPACE = process.env.HF_SADTALKER_SPACE?.trim() || 'akin23/SadTalker-API';

function resolveFileInput(input) {
  if (Buffer.isBuffer(input)) return handle_file(input);
  if (typeof input === 'string' && input.startsWith('http')) return handle_file(input);
  if (typeof input === 'string' && fs.existsSync(input)) return handle_file(input);
  throw new Error('Entrada inválida para Hugging Face SadTalker');
}

function extractVideoUrl(result) {
  const payload = result?.data?.[0] ?? result?.[0] ?? result;
  const video = payload?.video ?? payload;
  const url = video?.url ?? (typeof video === 'string' ? video : null);
  if (!url) throw new Error('Hugging Face no devolvió URL de video');
  return url;
}

export async function generateHfVideo(sourceImage, drivenAudio, onProgress) {
  onProgress?.({ phase: 'Conectando con Hugging Face…', progress: 18 });

  const app = await Client.connect(HF_SPACE, {
    space_status: (status) => {
      if (status.status === 'building' || status.status === 'sleeping') {
        onProgress?.({
          phase: status.message || 'Despertando el modelo de IA…',
          progress: 22,
        });
      }
    },
  });

  onProgress?.({ phase: 'Animando tu rostro con IA…', progress: 40 });

  const result = await app.predict('/predict', {
    source_image: resolveFileInput(sourceImage),
    driven_audio: resolveFileInput(drivenAudio),
  });

  const videoUrl = extractVideoUrl(result);
  onProgress?.({ phase: 'Descargando video…', progress: 90 });
  return { url: videoUrl, provider: 'huggingface', fetchImpl: app.fetch.bind(app) };
}

export function formatHfError(err) {
  const msg = String(err?.message || err || '');
  if (msg.includes('File not allowed') || msg.includes('no devolvió un video MP4')) {
    return 'Hugging Face no permite guardar el video en el servidor';
  }
  if (msg.includes('Could not resolve') || msg.includes('NOT_FOUND')) {
    return 'El espacio de Hugging Face no está disponible';
  }
  return msg || 'Error al generar video con Hugging Face';
}
