/**
 * Orquestador de generación de video del clon.
 * 1. fal.ai SadTalker (lip-sync, si FAL_KEY)
 * 2. ffmpeg local (siempre funciona — reel con foto + audio)
 * 3. Hugging Face (opcional; suele fallar al descargar desde servidor)
 */
import fs from 'fs';
import path from 'path';
import {
  isFalConfigured,
  isReplicateVideoEnabled,
  isHfVideoEnabled,
} from '../load-env.js';
import { generateFalVideo, formatFalError } from './video-providers/fal-sadtalker.js';
import { generateHfVideo, formatHfError } from './video-providers/hf-sadtalker.js';
import {
  generateReplicateVideo,
  formatReplicateError,
} from './video-providers/replicate-sadtalker.js';
import { generateFfmpegVideo, DEFAULT_AUDIO_URL } from './video-providers/ffmpeg-video.js';
import { assertValidMp4File, isValidMp4Buffer } from './video-utils.js';

export { DEFAULT_AUDIO_URL };

export function getActiveVideoProviders() {
  const list = ['ffmpeg'];
  if (isHfVideoEnabled()) list.push('huggingface');
  if (isReplicateVideoEnabled()) list.unshift('replicate');
  if (isFalConfigured()) list.unshift('fal');
  return list;
}

function pathFromUploads(uploadPath) {
  if (!uploadPath || typeof uploadPath !== 'string') return null;
  const rel = uploadPath.replace(/^\/uploads\//, '');
  return path.join(process.cwd(), 'data', 'uploads', rel);
}

export function resolveLocalAudioPath(userDir, voicePath) {
  if (voicePath) {
    const local = pathFromUploads(voicePath);
    if (local && fs.existsSync(local)) return local;
  }
  const candidates = ['voice.webm', 'voice.wav', 'voice.mp3', 'voice.m4a'];
  for (const name of candidates) {
    const file = path.join(userDir, name);
    if (fs.existsSync(file)) return file;
  }
  return null;
}

function normalizeGradioFileUrl(url) {
  if (!url || typeof url !== 'string') return url;
  const match = url.match(/^(https?:\/\/[^/]+)(?:\/gradio_api)?\/file=(.+)$/);
  if (!match) return url;
  const [, origin, filePath] = match;
  const decoded = decodeURIComponent(filePath);
  return `${origin}/file=${encodeURIComponent(decoded)}`;
}

export async function downloadVideoToFile(remoteUrl, destPath, fetchImpl = fetch) {
  const url = normalizeGradioFileUrl(remoteUrl);
  const res = await fetchImpl(url);
  if (!res.ok) {
    throw new Error(`No se pudo descargar el video (${res.status})`);
  }
  const buffer = Buffer.from(await res.arrayBuffer());
  const contentType = res.headers.get('content-type') || '';
  if (!isValidMp4Buffer(buffer) || contentType.includes('text/html') || contentType.includes('json')) {
    throw new Error('La descarga no devolvió un video MP4 válido');
  }
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  fs.writeFileSync(destPath, buffer);
  return destPath;
}

async function saveRemoteVideo(remoteUrl, outputPath, fetchImpl) {
  await downloadVideoToFile(remoteUrl, outputPath, fetchImpl);
  assertValidMp4File(outputPath);
}

/**
 * @param {string|Buffer} sourceImage
 * @param {string|Buffer} drivenAudio
 * @param {(patch: object) => void} [onProgress]
 * @param {{ outputPath: string }} options
 */
export async function generarVideoClon(sourceImage, drivenAudio, onProgress, options = {}) {
  const outputPath = options.outputPath;
  if (!outputPath) throw new Error('outputPath requerido');

  const failures = [];

  if (isFalConfigured()) {
    try {
      console.log('[Video] Intentando fal.ai SadTalker…');
      const result = await generateFalVideo(sourceImage, drivenAudio, onProgress);
      await saveRemoteVideo(result.url, outputPath);
      return { localPath: outputPath, provider: 'fal' };
    } catch (err) {
      console.warn('[Video] fal.ai falló:', err.message);
      failures.push(formatFalError(err));
    }
  }

  try {
    console.log('[Video] Generando reel con ffmpeg…');
    onProgress?.({ phase: 'Generando tu reel…', progress: 35 });
    await generateFfmpegVideo(sourceImage, drivenAudio, outputPath, onProgress);
    assertValidMp4File(outputPath);
    return {
      localPath: outputPath,
      provider: 'ffmpeg',
      note: failures.length ? `Respaldo local (${failures.join('; ')})` : null,
    };
  } catch (err) {
    console.warn('[Video] ffmpeg falló:', err.message);
    failures.push(String(err.message || err));
  }

  if (isHfVideoEnabled()) {
    try {
      console.log('[Video] Intentando Hugging Face SadTalker…');
      const result = await generateHfVideo(sourceImage, drivenAudio, onProgress);
      await saveRemoteVideo(result.url, outputPath, result.fetchImpl);
      return { localPath: outputPath, provider: 'huggingface' };
    } catch (err) {
      console.warn('[Video] Hugging Face falló:', err.message);
      failures.push(formatHfError(err));
    }
  }

  if (isReplicateVideoEnabled()) {
    try {
      console.log('[Video] Intentando Replicate SadTalker…');
      const result = await generateReplicateVideo(sourceImage, drivenAudio, onProgress);
      await saveRemoteVideo(result.url, outputPath);
      return { localPath: outputPath, provider: 'replicate' };
    } catch (err) {
      console.warn('[Video] Replicate falló:', err.message);
      failures.push(formatReplicateError(err));
    }
  }

  throw new Error(failures.join('; ') || 'No se pudo generar el video');
}

export function formatVideoError(err) {
  return formatFalError(err) || formatHfError(err) || formatReplicateError(err) || String(err?.message || err);
}
