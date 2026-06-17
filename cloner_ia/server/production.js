/**
 * Servidor de producción: API + web en un solo puerto (Render, Railway, etc.)
 */
import './load-env.js';
import {
  isFaceppConfigured,
  isReplicateVideoEnabled,
  isFalConfigured,
  isHfVideoEnabled,
} from './load-env.js';
import './seed.js';
import { createServer } from './http-server.js';
import { routes } from './routes-handlers.js';
import { getStaticMode } from './static-handler.js';
import { getActiveVideoProviders } from './services/video-generator.js';

const PORT = Number(process.env.PORT) || 3001;

const server = createServer(routes, { serveFrontend: true });

server.listen(PORT, '0.0.0.0', () => {
  const host = process.env.RENDER_EXTERNAL_URL || process.env.PUBLIC_URL || `http://localhost:${PORT}`;
  console.log(`CLONER en producción → ${host}`);
  console.log(`  App → ${host}/app`);
  console.log(`  API → ${host}/api/health`);
  console.log(`  Frontend → ${getStaticMode()}/`);
  console.log(`Face++ → ${isFaceppConfigured() ? 'OK' : 'NO configurado'}`);
  console.log(`Video → ${getActiveVideoProviders().join(' → ')}`);
  console.log(`  fal.ai → ${isFalConfigured() ? 'OK' : 'no'}`);
  console.log(`  Hugging Face → ${isHfVideoEnabled() ? 'on' : 'off'}`);
  console.log(`  Replicate → ${isReplicateVideoEnabled() ? 'on' : 'off'}`);
});
