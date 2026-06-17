import crypto from 'crypto';

/** @type {Map<string, object>} */
const jobs = new Map();

/** @type {Map<number, string>} userId → jobId activo */
const activeByUser = new Map();

const JOB_TTL_MS = 30 * 60 * 1000;

export function createVideoJob(userId) {
  const existingId = activeByUser.get(userId);
  if (existingId) {
    const existing = jobs.get(existingId);
    if (existing && (existing.status === 'queued' || existing.status === 'processing')) {
      return { jobId: existingId, reused: true };
    }
  }

  const id = crypto.randomUUID();
  const job = {
    id,
    userId,
    status: 'queued',
    phase: 'Preparando archivos…',
    progress: 5,
    videoUrl: null,
    title: null,
    postId: null,
    error: null,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  jobs.set(id, job);
  activeByUser.set(userId, id);
  return { jobId: id, reused: false };
}

export function updateVideoJob(jobId, patch) {
  const job = jobs.get(jobId);
  if (!job) return null;
  Object.assign(job, patch, { updatedAt: Date.now() });
  return job;
}

export function getVideoJob(jobId) {
  return jobs.get(jobId) || null;
}

export function getVideoJobForUser(jobId, userId) {
  const job = jobs.get(jobId);
  if (!job || job.userId !== userId) return null;
  return job;
}

export function clearActiveVideoJob(userId) {
  const existingId = activeByUser.get(userId);
  if (existingId) {
    jobs.delete(existingId);
    activeByUser.delete(userId);
  }
}

export function completeVideoJob(jobId) {
  const job = jobs.get(jobId);
  if (job) activeByUser.delete(job.userId);
}

export function failVideoJob(jobId, message) {
  const job = jobs.get(jobId);
  if (job) {
    job.status = 'failed';
    job.error = message;
    job.phase = 'Error en la generación';
    activeByUser.delete(job.userId);
  }
}

export function publicJobPayload(job) {
  if (!job) return null;
  return {
    jobId: job.id,
    status: job.status,
    phase: job.phase,
    progress: job.progress,
    videoUrl: job.videoUrl,
    title: job.title,
    postId: job.postId,
    error: job.error,
  };
}

setInterval(() => {
  const cutoff = Date.now() - JOB_TTL_MS;
  for (const [id, job] of jobs) {
    if (job.updatedAt < cutoff) {
      jobs.delete(id);
      if (activeByUser.get(job.userId) === id) activeByUser.delete(job.userId);
    }
  }
}, 5 * 60 * 1000);
