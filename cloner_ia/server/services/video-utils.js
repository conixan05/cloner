import fs from 'fs';

export function isValidMp4Buffer(buffer) {
  if (!buffer || buffer.length < 12) return false;
  if (buffer.slice(0, 15).toString().includes('<!doctype') || buffer.slice(0, 5).toString() === '<html') {
    return false;
  }
  return buffer.slice(4, 8).toString() === 'ftyp';
}

export function isValidMp4File(filePath) {
  if (!filePath || !fs.existsSync(filePath)) return false;
  const stat = fs.statSync(filePath);
  if (stat.size < 1024) return false;
  const head = fs.readFileSync(filePath, { start: 0, end: Math.min(stat.size - 1, 32) });
  return isValidMp4Buffer(head);
}

export function assertValidMp4File(filePath) {
  if (!isValidMp4File(filePath)) {
    throw new Error('El archivo de video generado no es válido');
  }
}
