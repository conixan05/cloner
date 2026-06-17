/**
 * Wrapper — el proyecto real está en ../cloner_ia/
 */
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'cloner_ia');
const child = spawn(process.execPath, ['scripts/dev.mjs'], {
  cwd: root,
  stdio: 'inherit',
  env: process.env,
});

child.on('exit', (code) => process.exit(code ?? 0));
