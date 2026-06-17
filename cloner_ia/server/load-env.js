import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(__dirname, '..', '.env');

export function loadEnvFile(filePath = envPath) {
  if (!fs.existsSync(filePath)) return false;

  let content = fs.readFileSync(filePath, 'utf8');
  if (content.charCodeAt(0) === 0xfeff) content = content.slice(1);

  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf('=');
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
    if (key) process.env[key] = val;
  }
  return true;
}

export function isFaceppConfigured() {
  return Boolean(
    process.env.FACEPP_API_KEY?.trim()
    && process.env.FACEPP_API_SECRET?.trim(),
  );
}

export function isReplicateConfigured() {
  return Boolean(process.env.REPLICATE_API_TOKEN?.trim());
}

/** Replicate desactivado por defecto — requiere USE_REPLICATE_VIDEO=true */
export function isReplicateVideoEnabled() {
  if (process.env.USE_REPLICATE_VIDEO === 'true') return isReplicateConfigured();
  return false;
}

export function isHfVideoEnabled() {
  return process.env.USE_HF_VIDEO === 'true';
}

export function isFalConfigured() {
  return Boolean(process.env.FAL_KEY?.trim());
}

export function isVideoGenerationAvailable() {
  return true;
}

export const envFileLoaded = loadEnvFile();
