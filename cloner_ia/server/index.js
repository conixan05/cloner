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
import { getActiveVideoProviders } from './services/video-generator.js';

const PORT = Number(process.env.PORT) || 3001;

const server = createServer(routes);

server.listen(PORT, () => {
  console.log(`CLONER API (Node nativo) → http://localhost:${PORT}`);
  console.log(`Health → http://localhost:${PORT}/api/health`);
  console.log(`Face++ → ${isFaceppConfigured() ? 'credenciales cargadas' : 'NO configurado'}`);
  console.log(`Video IA → ${getActiveVideoProviders().join(' → ')}`);
  console.log(`  fal.ai → ${isFalConfigured() ? 'FAL_KEY cargada' : 'no configurado'}`);
  console.log(`  Hugging Face → ${isHfVideoEnabled() ? 'activo (experimental)' : 'desactivado'}`);
  console.log(`  Replicate → ${isReplicateVideoEnabled() ? 'activo' : 'desactivado (sin crédito)'}`);
});
