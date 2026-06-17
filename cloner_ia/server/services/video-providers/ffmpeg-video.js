/**
 * Generador local con ffmpeg-static — reel desde foto + audio (sin lip-sync).
 * Siempre disponible sin API de pago.
 */
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import ffmpegPath from 'ffmpeg-static';

const DEFAULT_AUDIO_URL =
  'https://github.com/OpenTalker/SadTalker/raw/main/examples/driven_audio/imagine.wav';

function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    const proc = spawn(ffmpegPath, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';
    proc.stderr.on('data', (chunk) => { stderr += chunk.toString(); });
    proc.on('error', reject);
    proc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(stderr.slice(-500) || `ffmpeg salió con código ${code}`));
    });
  });
}

async function ensureLocalAudio(audioInput, workDir) {
  if (Buffer.isBuffer(audioInput)) {
    const wavPath = path.join(workDir, 'audio-input.wav');
    const tmpIn = path.join(workDir, 'audio-input.bin');
    fs.writeFileSync(tmpIn, audioInput);
    await runFfmpeg(['-y', '-i', tmpIn, '-ac', '1', '-ar', '16000', wavPath]);
    return wavPath;
  }
  if (typeof audioInput === 'string' && audioInput.startsWith('http')) {
    const res = await fetch(audioInput);
    if (!res.ok) throw new Error(`No se pudo descargar el audio (${res.status})`);
    const ext = audioInput.includes('.mp3') ? 'mp3' : 'wav';
    const tmpPath = path.join(workDir, `audio-remote.${ext}`);
    fs.writeFileSync(tmpPath, Buffer.from(await res.arrayBuffer()));
    if (ext === 'wav') return tmpPath;
    const wavPath = path.join(workDir, 'audio-remote.wav');
    await runFfmpeg(['-y', '-i', tmpPath, '-ac', '1', '-ar', '16000', wavPath]);
    return wavPath;
  }
  if (typeof audioInput === 'string' && fs.existsSync(audioInput)) {
    if (audioInput.toLowerCase().endsWith('.wav')) return audioInput;
    const wavPath = path.join(workDir, 'audio-converted.wav');
    await runFfmpeg(['-y', '-i', audioInput, '-ac', '1', '-ar', '16000', wavPath]);
    return wavPath;
  }
  throw new Error('Audio de entrada inválido');
}

/**
 * @param {string|Buffer} sourceImage
 * @param {string|Buffer} drivenAudio
 * @param {string} outputPath
 * @param {(patch: object) => void} [onProgress]
 */
export async function generateFfmpegVideo(sourceImage, drivenAudio, outputPath, onProgress) {
  if (!ffmpegPath) throw new Error('ffmpeg-static no disponible en esta plataforma');

  const workDir = path.dirname(outputPath);
  fs.mkdirSync(workDir, { recursive: true });

  onProgress?.({ phase: 'Preparando tu reel…', progress: 35 });

  const imagePath = Buffer.isBuffer(sourceImage)
    ? (() => {
      const p = path.join(workDir, 'frame-source.jpg');
      fs.writeFileSync(p, sourceImage);
      return p;
    })()
    : sourceImage;

  const audioPath = await ensureLocalAudio(drivenAudio, workDir);

  onProgress?.({ phase: 'Componiendo video…', progress: 55 });

  const vf = [
    'scale=720:720:force_original_aspect_ratio=increase',
    'crop=720:720',
    "zoompan=z='min(zoom+0.0008,1.06)':d=1:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=720x720:fps=25",
  ].join(',');

  await runFfmpeg([
    '-y',
    '-loop', '1',
    '-i', imagePath,
    '-i', audioPath,
    '-vf', vf,
    '-c:v', 'libx264',
    '-tune', 'stillimage',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '128k',
    '-shortest',
    '-movflags', '+faststart',
    outputPath,
  ]);

  onProgress?.({ phase: 'Reel listo', progress: 95 });
  return { localPath: outputPath, provider: 'ffmpeg' };
}

export { DEFAULT_AUDIO_URL };
