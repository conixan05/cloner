import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import './../server/load-env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

function run(name, script) {
  const child = spawn(process.execPath, [script], {
    cwd: root,
    stdio: 'inherit',
    env: process.env,
  });
  child.on('exit', (code) => {
    if (code) console.error(`${name} salió con código ${code}`);
  });
  return child;
}

console.log('Iniciando CLONER (API + Web)...\n');
const api = run('API', 'server/index.js');
setTimeout(() => run('Web', 'server/static-front.js'), 800);

process.on('SIGINT', () => process.exit(0));
