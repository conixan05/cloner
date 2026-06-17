import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import * as repo from './repository.js';
import { hashPassword, verifyPassword, signToken } from './crypto-util.js';
import { fetchSupabaseUser } from './supabase-bridge.js';
import { json } from './http-server.js';
import {
  runEvaluation,
  generateCloneName,
  generateAccountId,
  buildFragments,
} from './services/evaluation.js';
import {
  analyzeFaceProfile,
  mapNicheForStore,
  evaluationFromGemini,
  toPublicGeminiAnalysis,
} from './services/ai-analysis.js';
import { initialMetrics, tickMetrics } from './services/metrics.js';
import { detectFaceAttributes } from './services/facepp.js';
import { generateInfluencerSpeculation } from './services/influencer-analysis.js';
import {
  generarVideoClon,
  resolveLocalAudioPath,
  DEFAULT_AUDIO_URL,
  formatVideoError,
} from './services/video-generator.js';
import { isValidMp4File } from './services/video-utils.js';
import {
  createVideoJob,
  updateVideoJob,
  getVideoJobForUser,
  completeVideoJob,
  failVideoJob,
  publicJobPayload,
  clearActiveVideoJob,
} from './services/video-jobs.js';
import { isVideoGenerationAvailable } from './load-env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsRoot = path.join(__dirname, '..', 'data', 'uploads');

const EMPTY_METRICS = { followers: 0, engagement: 0, revenue: 0, posts: 0, lifetime_earnings: 0 };

function resolveAccountMode(clone) {
  if (!clone?.activated_at) return 'returning';
  const ageMs = Date.now() - new Date(clone.activated_at).getTime();
  return ageMs < 72 * 3600000 ? 'new' : 'returning';
}

function safeJsonParse(str, fallback) {
  try {
    return JSON.parse(str ?? JSON.stringify(fallback));
  } catch {
    return fallback;
  }
}

function userUploadDir(userId) {
  const dir = path.join(uploadsRoot, String(userId));
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function saveDataUrlFile(dataUrl, destPath) {
  const match = String(dataUrl).match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return false;
  fs.writeFileSync(destPath, Buffer.from(match[2], 'base64'));
  return true;
}

function mimeToVoiceExt(mime) {
  if (mime.includes('webm')) return 'webm';
  if (mime.includes('wav')) return 'wav';
  if (mime.includes('mpeg') || mime.includes('mp3')) return 'mp3';
  if (mime.includes('mp4') || mime.includes('m4a')) return 'm4a';
  return 'webm';
}

function resolveClonePhotoPath(auth, clone, body) {
  const userDir = userUploadDir(auth.userId);
  let photoPath = clone.photo_path
    ? path.join(uploadsRoot, String(auth.userId), 'biometric.jpg')
    : null;

  if (body.photoDataUrl?.startsWith('data:image')) {
    photoPath = path.join(userDir, 'biometric.jpg');
    if (!saveDataUrlFile(body.photoDataUrl, photoPath)) {
      return { error: 'Foto inválida' };
    }
  }

  if (!photoPath || !fs.existsSync(photoPath)) {
    return { error: 'Foto biométrica requerida. Completa el onboarding con selfie.' };
  }

  return { photoPath, userDir };
}

function resolveCloneAudioInput(userDir, clone, body) {
  if (body.audioDataUrl?.startsWith('data:audio')) {
    const ext = mimeToVoiceExt(body.audioDataUrl);
    const audioPath = path.join(userDir, `voice.${ext}`);
    if (!saveDataUrlFile(body.audioDataUrl, audioPath)) {
      return { error: 'Audio inválido' };
    }
    return { audioInput: audioPath };
  }
  return {
    audioInput: resolveLocalAudioPath(userDir, clone.voice_path) || DEFAULT_AUDIO_URL,
  };
}

async function runVideoGenerationJob(jobId, auth, clone, photoPath, audioInput, userDir) {
  updateVideoJob(jobId, { status: 'processing', phase: 'Conectando con IA…', progress: 10 });

  try {
    const localVideoPath = path.join(userDir, 'campaign-video.mp4');
    const result = await generarVideoClon(photoPath, audioInput, (patch) => {
      updateVideoJob(jobId, patch);
    }, { outputPath: localVideoPath });

    console.log(`[Video] Generado con ${result.provider}${result.note ? ` — ${result.note}` : ''}`);

    const videoUrl = `/uploads/${auth.userId}/campaign-video.mp4`;
    const niche = clone.niche || 'tu nicho';

    repo.addPost(clone.id, {
      title: `Reel patrocinado · ${niche}`,
      platform: 'Instagram Reels',
      status: 'published',
      emoji: '🎬',
      video_url: videoUrl,
    });
    repo.addActivity(clone.id, 'Video de campaña generado con tu clon', 'success');

    const metrics = repo.getMetrics(clone.id);
    if (metrics) {
      repo.updateMetrics(clone.id, { posts: (metrics.posts || 0) + 1 });
    }

    const post = repo.getLatestCampaignVideo(clone.id);
    updateVideoJob(jobId, {
      status: 'ready',
      phase: '¡Listo!',
      progress: 100,
      videoUrl,
      title: post?.title || 'Reel patrocinado',
      postId: post?.id,
    });
    completeVideoJob(jobId);
  } catch (err) {
    console.error('[Video] generate-video error:', err);
    failVideoJob(jobId, formatVideoError(err));
  }
}

export const routes = [
  { method: 'GET', pattern: /^\/api\/health$/, handler: ({ res }) => json(res, 200, { ok: true, service: 'cloner-api', time: new Date().toISOString() }) },

  { method: 'GET', pattern: /^\/api\/plans$/, handler: ({ res }) => {
    json(res, 200, repo.getPlans().map((r) => ({
      id: r.id, name: r.name, price: r.price_label, period: r.period_label || '',
      featured: Boolean(r.featured), features: JSON.parse(r.features_json || '[]'), yield: r.yield_label,
    })));
  }},

  { method: 'GET', pattern: /^\/api\/marketplace$/, handler: ({ res }) => {
    json(res, 200, repo.getMarketplace().map((r) => ({
      slug: r.slug || '',
      name: r.name,
      value: r.value_label,
      demand: r.demand_label,
      compat: r.compat_label,
      imageUrl: r.image_url || (r.slug ? `/assets/marketplace/${r.slug}.svg` : ''),
    })));
  }},

  { method: 'GET', pattern: /^\/api\/success-cases$/, handler: ({ res }) => {
    json(res, 200, repo.getSuccessCases().map((r) => ({
      name: r.name, niche: r.niche, earnings: r.earnings_label, quote: r.quote, avatarGradient: r.avatar_gradient,
    })));
  }},

  { method: 'GET', pattern: /^\/api\/stats\/platform$/, handler: ({ res }) => {
    json(res, 200, {
      evaluationsCompleted: 2480000 + repo.countUsers() * 3,
      activeClones: repo.countClones() + 18400,
      partnersListed: 47,
      avgPayoutDays: 14,
    });
  }},

  { method: 'POST', pattern: /^\/api\/auth\/guest$/, handler: ({ res, body }) => {
    const deviceId = String(body.deviceId || '').trim();
    if (!deviceId || deviceId.length < 8) {
      return json(res, 400, { error: 'Identificador de dispositivo inválido' });
    }
    const safeId = deviceId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    const email = `guest+${safeId}@cloner.local`;
    let user = repo.findUserByEmail(email);
    if (!user) {
      const guestCloneName = generateCloneName();
      const userId = repo.createUser({
        email,
        passwordHash: hashPassword(crypto.randomBytes(32).toString('hex')),
        fullName: 'Invitado',
        phone: '',
        acceptTerms: true,
        pendingCloneName: guestCloneName,
      });
      repo.setEmailVerified(userId);
      user = repo.findUserById(userId);
    }
    const clone = repo.findCloneByUserId(user.id);
    const cloneName = repo.resolveCloneName(user.id);
    json(res, 200, {
      token: signToken({ userId: user.id, email: user.email }),
      email: user.email,
      fullName: user.full_name || 'Invitado',
      phone: user.phone || '',
      emailVerified: true,
      hasClone: Boolean(clone),
      cloneName,
      cloneAccountId: clone?.account_id || null,
      isGuest: true,
      message: 'Sesión iniciada',
    });
  }},

  { method: 'POST', pattern: /^\/api\/auth\/reset-profile$/, auth: true, handler: ({ res, auth }) => {
    repo.deleteCloneForUser(auth.userId);
    const cloneName = repo.assignPendingCloneName(auth.userId);
    json(res, 200, { message: 'Perfil reiniciado', hasClone: false, cloneName });
  }},

  { method: 'POST', pattern: /^\/api\/auth\/register$/, handler: ({ res, body }) => {
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const fullName = String(body.fullName || '').trim();
    const phone = String(body.phone || '').trim();
    const acceptTerms = Boolean(body.acceptTerms);
    if (!fullName || fullName.length < 2) return json(res, 400, { error: 'Ingresa tu nombre completo' });
    if (!email?.includes('@')) return json(res, 400, { error: 'Correo inválido' });
    if (password.length < 8) return json(res, 400, { error: 'La contraseña debe tener al menos 8 caracteres' });
    if (!/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
      return json(res, 400, { error: 'Usa al menos una mayúscula y un número en la contraseña' });
    }
    if (!acceptTerms) return json(res, 400, { error: 'Debes aceptar los términos y la política de privacidad' });
    if (repo.findUserByEmail(email)) return json(res, 409, { error: 'Este correo ya está registrado. Inicia sesión.' });
    const userId = repo.createUser({
      email,
      passwordHash: hashPassword(password),
      fullName,
      phone,
      acceptTerms,
    });
    repo.setEmailVerified(userId);
    const cloneName = repo.resolveCloneName(userId);
    json(res, 201, {
      token: signToken({ userId, email }),
      email,
      fullName,
      phone,
      hasClone: false,
      cloneName,
      emailVerified: true,
      message: 'Cuenta creada correctamente.',
    });
  }},

  { method: 'POST', pattern: /^\/api\/auth\/forgot-password$/, handler: ({ res, body }) => {
    const email = String(body.email || '').trim().toLowerCase();
    const user = repo.findUserByEmail(email);
    if (!user) {
      return json(res, 200, { message: 'Si el correo existe, enviaremos instrucciones en unos minutos.' });
    }
    json(res, 200, { message: 'Si el correo existe, enviaremos instrucciones en unos minutos.' });
  }},

  { method: 'POST', pattern: /^\/api\/auth\/verify-email$/, auth: true, handler: ({ res, auth, body }) => {
    const code = String(body.code || '').trim();
    if (code.length !== 6) return json(res, 400, { error: 'Código de 6 dígitos inválido' });
    if (code !== '123456') {
      return json(res, 400, { error: 'Código incorrecto (demo: 123456)' });
    }
    repo.setEmailVerified(auth.userId);
    json(res, 200, { emailVerified: true, message: 'Correo verificado correctamente' });
  }},

  { method: 'POST', pattern: /^\/api\/auth\/supabase-session$/, handler: async ({ res, body }) => {
    const accessToken = String(body.accessToken || '').trim();
    if (!accessToken) return json(res, 400, { error: 'Falta el token de sesión de Supabase' });

    const result = await fetchSupabaseUser(accessToken);
    if (result.error) return json(res, 401, { error: result.error });

    const su = result.user;
    const email = String(su.email || '').trim().toLowerCase();
    if (!email) return json(res, 400, { error: 'Usuario Supabase sin correo' });

    const meta = su.user_metadata || {};
    let localUser = repo.findUserByEmail(email);

    if (!localUser) {
      const id = repo.createUser({
        email,
        passwordHash: hashPassword(crypto.randomBytes(24).toString('hex')),
        fullName: String(body.fullName || meta.full_name || meta.fullName || '').trim(),
        phone: String(body.phone || meta.phone || '').trim(),
        acceptTerms: body.acceptTerms !== false,
      });
      localUser = repo.findUserById(id);
    } else {
      repo.updateUser(localUser.id, {
        full_name: String(body.fullName || localUser.full_name || meta.full_name || '').trim(),
        phone: String(body.phone || localUser.phone || meta.phone || '').trim(),
      });
      localUser = repo.findUserById(localUser.id);
    }

    if (su.email_confirmed_at && !localUser.email_verified) {
      repo.setEmailVerified(localUser.id);
      localUser = repo.findUserById(localUser.id);
    }

    const clone = repo.findCloneByUserId(localUser.id);
    json(res, 200, {
      token: signToken({ userId: localUser.id, email: localUser.email }),
      email: localUser.email,
      fullName: localUser.full_name || email.split('@')[0],
      phone: localUser.phone || '',
      emailVerified: Boolean(localUser.email_verified),
      hasClone: Boolean(clone),
      cloneName: repo.resolveCloneName(localUser.id),
      cloneAccountId: clone?.account_id || null,
      message: 'Sesión Supabase vinculada con CLONER',
    });
  }},

  { method: 'POST', pattern: /^\/api\/auth\/login$/, handler: ({ res, body }) => {
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const user = repo.findUserByEmail(email);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return json(res, 401, { error: 'Correo o contraseña incorrectos' });
    }
    json(res, 200, {
      token: signToken({ userId: user.id, email: user.email }),
      email: user.email,
      fullName: user.full_name || user.email?.split('@')[0] || '',
      phone: user.phone || '',
      emailVerified: Boolean(user.email_verified),
      hasClone: Boolean(repo.findCloneByUserId(user.id)),
      cloneName: repo.resolveCloneName(user.id),
      message: 'Sesión iniciada correctamente',
    });
  }},

  { method: 'GET', pattern: /^\/api\/auth\/me$/, auth: true, handler: ({ res, auth }) => {
    const user = repo.findUserById(auth.userId);
    if (!user) return json(res, 404, { error: 'Usuario no encontrado' });
    const clone = repo.findCloneByUserId(user.id);
    json(res, 200, {
      email: user.email,
      fullName: user.full_name || user.email?.split('@')[0] || '',
      phone: user.phone || '',
      country: user.country || 'Chile',
      createdAt: user.created_at,
      emailVerified: Boolean(user.email_verified),
      hasClone: Boolean(clone),
      cloneName: repo.resolveCloneName(user.id),
      cloneAccountId: clone?.account_id || null,
    });
  }},

  { method: 'POST', pattern: /^\/api\/onboarding\/evaluate$/, auth: true, handler: async ({ res, body }) => {
    const faceProfile = body.faceProfile;
    if (!faceProfile || typeof faceProfile.symmetry !== 'number') {
      return json(res, 400, { error: 'Perfil facial requerido. Completa el escaneo primero.' });
    }

    const planId = body.planId || 'free';
    const analysis = await analyzeFaceProfile(faceProfile);
    const evaluation = evaluationFromGemini(analysis, {
      planId,
      biometricCaptured: true,
      voiceRecorded: Boolean(body.voiceRecorded),
      voiceSkipped: Boolean(body.voiceSkipped),
    });
    const niche = mapNicheForStore(analysis.nicho_asignado);

    json(res, 200, {
      geminiAnalysis: toPublicGeminiAnalysis(analysis),
      evaluation,
      evaluationTier: evaluation.tier,
      niche,
      source: analysis.source || 'groq',
    });
  }},

  { method: 'POST', pattern: /^\/api\/analyze-face$/, auth: true, handler: async ({ res, body }) => {
    const dataUrl = body.photoDataUrl || body.imageDataUrl || '';
    if (!String(dataUrl).startsWith('data:image')) {
      return json(res, 400, { error: 'Imagen requerida (formato data URL)' });
    }

    const base64 = String(dataUrl).split(',')[1];
    if (!base64) {
      return json(res, 400, { error: 'Imagen inválida' });
    }

    try {
      const attributes = await detectFaceAttributes(base64);
      const speculation = generateInfluencerSpeculation(attributes);
      const payload = {
        ok: true,
        attributes,
        speculation,
        source: 'facepp',
      };
      console.log('[Face++] analyze-face response.data:', payload);
      json(res, 200, payload);
    } catch (err) {
      console.error('[Face++] analyze-face error.response?.data:', err?.response?.data ?? err?.message ?? err);
      const message = err?.message || 'Error al analizar rostro con Face++';
      const status = message.includes('no configuradas') ? 503 : 502;
      json(res, status, {
        error: message,
        facepp: err?.response?.data ?? null,
        status: err?.response?.status ?? status,
      });
    }
  }},

  { method: 'POST', pattern: /^\/api\/onboarding\/complete$/, auth: true, handler: async ({ res, auth, body }) => {
    if (repo.findCloneByUserId(auth.userId)) return json(res, 409, { error: 'Ya tienes un clon activo en esta cuenta' });
    if (!body.contractAccepted) return json(res, 400, { error: 'Debes aceptar el contrato de licencia' });

    const planId = body.planId || 'free';
    let photoPath = null;
    let photoBase64 = null;
    let voicePath = null;

    if (body.photoDataUrl?.startsWith('data:image')) {
      photoBase64 = body.photoDataUrl.split(',')[1];
      const dir = userUploadDir(auth.userId);
      fs.writeFileSync(path.join(dir, 'biometric.jpg'), Buffer.from(photoBase64, 'base64'));
      photoPath = `/uploads/${auth.userId}/biometric.jpg`;
    }

    if (body.voiceDataUrl?.startsWith('data:audio')) {
      const dir = userUploadDir(auth.userId);
      const ext = mimeToVoiceExt(body.voiceDataUrl);
      const saved = saveDataUrlFile(body.voiceDataUrl, path.join(dir, `voice.${ext}`));
      if (saved) voicePath = `/uploads/${auth.userId}/voice.${ext}`;
    }

    let geminiAnalysisInternal = null;
    let evaluation;
    let niche;
    let publicAnalysis = null;

    if (body.preEvaluated && body.geminiAnalysis && body.evaluation) {
      evaluation = body.evaluation;
      niche = body.niche || mapNicheForStore(body.geminiAnalysis.nicho_asignado) || 'Lifestyle';
      publicAnalysis = body.geminiAnalysis;
    } else if (body.biometricCaptured && body.faceProfile) {
      geminiAnalysisInternal = await analyzeFaceProfile(body.faceProfile);
      niche = mapNicheForStore(geminiAnalysisInternal.nicho_asignado);
      evaluation = evaluationFromGemini(geminiAnalysisInternal, {
        planId,
        biometricCaptured: Boolean(body.biometricCaptured),
        voiceRecorded: Boolean(body.voiceRecorded),
        voiceSkipped: Boolean(body.voiceSkipped),
      });
      publicAnalysis = toPublicGeminiAnalysis(geminiAnalysisInternal);
    } else {
      niche = body.niche || 'Lifestyle';
      evaluation = runEvaluation({
        niche,
        biometricCaptured: Boolean(body.biometricCaptured),
        voiceRecorded: Boolean(body.voiceRecorded),
        voiceSkipped: Boolean(body.voiceSkipped),
        planId,
        faceProfile: body.faceProfile,
      });
    }

    if (!niche) niche = body.niche || 'Lifestyle';
    if (!evaluation) {
      evaluation = runEvaluation({
        niche,
        biometricCaptured: Boolean(body.biometricCaptured),
        voiceRecorded: Boolean(body.voiceRecorded),
        voiceSkipped: Boolean(body.voiceSkipped),
        planId,
        faceProfile: body.faceProfile,
      });
    }

    const fragments = buildFragments(niche, evaluation.tier);
    const cloneName = repo.resolveCloneName(auth.userId);
    const accountId = generateAccountId();
    const activatedAt = new Date().toISOString();

    const cloneId = repo.createClone({
      user_id: auth.userId,
      clone_name: cloneName,
      account_id: accountId,
      niche,
      plan_id: planId,
      evaluation_tier: evaluation.tier,
      evaluation_json: JSON.stringify(evaluation),
      gemini_analysis_json: publicAnalysis ? JSON.stringify(publicAnalysis) : null,
      biometric_captured: body.biometricCaptured ? 1 : 0,
      voice_recorded: body.voiceRecorded ? 1 : 0,
      voice_skipped: body.voiceSkipped ? 1 : 0,
      contract_accepted: 1,
      fragments_json: JSON.stringify(fragments),
      photo_path: photoPath,
      voice_path: voicePath,
      activated_at: activatedAt,
    });

    const metrics = initialMetrics(evaluation.tier, planId);
    if (publicAnalysis?.proyeccion_mensual_clp) {
      metrics.revenue = Math.round(publicAnalysis.proyeccion_mensual_clp * 0.08);
      metrics.lifetime_earnings = metrics.revenue;
    }
    repo.setMetrics(cloneId, metrics);
    if (evaluation.tier === 'full') {
      repo.addPost(cloneId, { title: 'Rutina matutina patrocinada', platform: 'Instagram Reels', status: 'published', emoji: '☀️' });
      repo.addPost(cloneId, { title: 'Review producto skincare', platform: 'TikTok', status: 'published', emoji: '✨' });
    }
    repo.addActivity(cloneId, 'Cuenta activada · Clon en cola de publicación', 'success');
    repo.addPayout(cloneId, metrics.revenue, 'Activación', 'completed');
    repo.updateUser(auth.userId, { pending_clone_name: null });

    json(res, 201, {
      cloneName, accountId, niche, planId,
      evaluationTier: evaluation.tier, evaluation, fragments, activatedAt,
      photoUrl: photoPath, userEmail: auth.email, accountMode: 'new',
      geminiAnalysis: publicAnalysis,
    });
  }},

  { method: 'GET', pattern: /^\/api\/dashboard\/overview$/, auth: true, handler: ({ res, auth }) => {
    const clone = repo.findCloneByUserId(auth.userId);
    const emptyMetrics = {
      followers: 0,
      engagement: 0,
      revenue: 0,
      posts: 0,
      lifetimeEarnings: 0,
    };

    if (!clone) {
      const user = repo.findUserById(auth.userId);
      const cloneName = repo.resolveCloneName(auth.userId);
      return json(res, 200, {
        cloneName,
        accountId: 'Pendiente',
        niche: 'Lifestyle',
        planId: 'free',
        planName: 'Free',
        evaluationTier: null,
        evaluation: { influence: 0, commercial: 0, viral: '—' },
        fragments: [],
        activatedAt: null,
        photoUrl: null,
        userEmail: auth.email,
        userFullName: user?.full_name || auth.email?.split('@')[0] || '',
        accountMode: 'pending_onboarding',
        hasClone: false,
        settings: {
          preferences: { autoPublish: true, autoCollab: true, revenueAlerts: false },
          personality: { warmth: 50, energy: 50, formality: 50 },
        },
        metrics: emptyMetrics,
      });
    }

    const metrics = repo.getMetrics(clone.id) || EMPTY_METRICS;
    const plan = repo.findPlan(clone.plan_id);
    const settings = repo.getCloneSettings(clone.id);
    const geminiRaw = safeJsonParse(clone.gemini_analysis_json, null);
    const campaignVideo = repo.getLatestCampaignVideo(clone.id);
    const user = repo.findUserById(auth.userId);
    json(res, 200, {
      cloneName: clone.clone_name,
      accountId: clone.account_id,
      niche: clone.niche,
      planId: clone.plan_id,
      planName: plan?.name || 'Free',
      evaluationTier: clone.evaluation_tier,
      evaluation: safeJsonParse(clone.evaluation_json, {}),
      geminiAnalysis: toPublicGeminiAnalysis(geminiRaw),
      fragments: safeJsonParse(clone.fragments_json, []),
      activatedAt: clone.activated_at,
      photoUrl: clone.photo_path,
      campaignVideoUrl: campaignVideo?.video_url || null,
      campaignVideoTitle: campaignVideo?.title || null,
      userEmail: auth.email,
      userFullName: user?.full_name || auth.email?.split('@')[0] || '',
      accountMode: resolveAccountMode(clone),
      hasClone: true,
      settings,
      metrics: {
        followers: metrics.followers,
        engagement: metrics.engagement,
        revenue: metrics.revenue,
        posts: metrics.posts,
        lifetimeEarnings: metrics.lifetime_earnings,
      },
    });
  }},

  { method: 'POST', pattern: /^\/api\/campaigns\/generate-video$/, auth: true, handler: async ({ res, auth, body }) => {
    if (!isVideoGenerationAvailable()) {
      return json(res, 503, { error: 'Generación de video no disponible en el servidor' });
    }

    const clone = repo.findCloneByUserId(auth.userId);
    if (!clone) return json(res, 404, { error: 'Sin clon activo' });

    const existing = repo.getLatestCampaignVideo(clone.id);
    const userDir = path.join(uploadsRoot, String(auth.userId));
    const localVideoPath = path.join(userDir, 'campaign-video.mp4');
    const hasValidVideo = existing?.video_url && isValidMp4File(localVideoPath);

    if (hasValidVideo && !body.force) {
      return json(res, 200, {
        ok: true,
        status: 'ready',
        videoUrl: existing.video_url,
        title: existing.title,
        postId: existing.id,
        progress: 100,
      });
    }

    if (body.force) clearActiveVideoJob(auth.userId);

    const photoResult = resolveClonePhotoPath(auth, clone, body);
    if (photoResult.error) return json(res, 400, { error: photoResult.error });

    const audioResult = resolveCloneAudioInput(photoResult.userDir, clone, body);
    if (audioResult.error) return json(res, 400, { error: audioResult.error });

    const { jobId, reused } = createVideoJob(auth.userId);
    const job = getVideoJobForUser(jobId, auth.userId);

    if (reused) {
      return json(res, 202, { ok: true, ...publicJobPayload(job) });
    }

    updateVideoJob(jobId, { status: 'queued', phase: 'En cola…', progress: 8 });
    json(res, 202, { ok: true, ...publicJobPayload(getVideoJobForUser(jobId, auth.userId)) });

    setImmediate(() => {
      runVideoGenerationJob(
        jobId,
        auth,
        clone,
        photoResult.photoPath,
        audioResult.audioInput,
        photoResult.userDir,
      );
    });
  }},

  { method: 'GET', pattern: /^\/api\/campaigns\/video-status\/([^/]+)$/, auth: true, handler: ({ res, auth, url }) => {
    const jobId = url.pathname.split('/').pop();
    const job = getVideoJobForUser(jobId, auth.userId);
    if (!job) return json(res, 404, { error: 'Trabajo no encontrado' });
    json(res, 200, { ok: true, ...publicJobPayload(job) });
  }},

  { method: 'GET', pattern: /^\/api\/dashboard\/settings$/, auth: true, handler: ({ res, auth }) => {
    const clone = repo.findCloneByUserId(auth.userId);
    if (!clone) return json(res, 404, { error: 'Sin clon activo' });
    json(res, 200, repo.getCloneSettings(clone.id));
  }},

  { method: 'PUT', pattern: /^\/api\/dashboard\/settings$/, auth: true, handler: ({ res, auth, body }) => {
    const clone = repo.findCloneByUserId(auth.userId);
    if (!clone) return json(res, 404, { error: 'Sin clon activo' });
    const personality = body.personality && typeof body.personality === 'object' ? {
      warmth: Math.min(100, Math.max(0, Number(body.personality.warmth) || 50)),
      energy: Math.min(100, Math.max(0, Number(body.personality.energy) || 50)),
      formality: Math.min(100, Math.max(0, Number(body.personality.formality) || 50)),
    } : undefined;
    const preferences = body.preferences && typeof body.preferences === 'object' ? {
      autoPublish: Boolean(body.preferences.autoPublish),
      autoCollab: Boolean(body.preferences.autoCollab),
      revenueAlerts: Boolean(body.preferences.revenueAlerts),
    } : undefined;
    const updated = repo.updateCloneSettings(clone.id, { personality, preferences });
    json(res, 200, updated);
  }},

  { method: 'POST', pattern: /^\/api\/dashboard\/tick$/, auth: true, handler: ({ res, auth }) => {
    const clone = repo.findCloneByUserId(auth.userId);
    if (!clone) return json(res, 404, { error: 'Sin clon' });
    let row = repo.getMetrics(clone.id);
    if (!row) {
      row = initialMetrics(clone.evaluation_tier, clone.plan_id);
      repo.setMetrics(clone.id, row);
    }
    const updated = tickMetrics(row, clone.evaluation_tier);
    repo.updateMetrics(clone.id, updated);
    if (Math.random() > 0.7) {
      repo.addActivity(clone.id, 'Actividad de red registrada');
    }
    json(res, 200, { metrics: updated });
  }},

  { method: 'GET', pattern: /^\/api\/dashboard\/posts$/, auth: true, handler: ({ res, auth }) => {
    const clone = repo.findCloneByUserId(auth.userId);
    if (!clone) return json(res, 200, []);
    json(res, 200, repo.getPosts(clone.id).map((p) => ({
      title: p.title, platform: p.platform, status: p.status, emoji: p.emoji,
      time: formatTimeAgo(p.created_at),
      videoUrl: p.video_url || null,
    })));
  }},

  { method: 'GET', pattern: /^\/api\/dashboard\/activity$/, auth: true, handler: ({ res, auth }) => {
    const clone = repo.findCloneByUserId(auth.userId);
    if (!clone) return json(res, 200, []);
    json(res, 200, repo.getActivity(clone.id));
  }},

  { method: 'GET', pattern: /^\/api\/dashboard\/payouts$/, auth: true, handler: ({ res, auth }) => {
    const clone = repo.findCloneByUserId(auth.userId);
    if (!clone) return json(res, 200, []);
    json(res, 200, repo.getPayouts(clone.id).map((p) => ({
      amount: p.amount, period: p.period_label, status: p.status, createdAt: p.created_at,
    })));
  }},

  { method: 'GET', pattern: /^\/api\/dashboard\/revenue-chart$/, auth: true, handler: ({ res, auth }) => {
    const clone = repo.findCloneByUserId(auth.userId);
    if (!clone) return json(res, 200, { months: [], values: [] });
    const metrics = repo.getMetrics(clone.id);
    const base = metrics?.revenue || 0;
    const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun'];
    const values = months.map((_, i) => Math.max(0, Math.round(base * (0.35 + i * 0.12) + Math.random() * 15000)));
    json(res, 200, { months, values });
  }},
];

function formatTimeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const h = Math.floor(diff / 3600000);
  if (h < 1) return 'Hace minutos';
  if (h < 24) return `Hace ${h}h`;
  return `Hace ${Math.floor(h / 24)}d`;
}
