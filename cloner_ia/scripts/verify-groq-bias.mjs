import '../server/load-env.js';
import { analyzeFaceProfile } from '../server/services/ai-analysis.js';

const perfilAltoEstereotipo = {
  symmetry: 0.91,
  clarity: 0.88,
  framing: 0.92,
  lighting: 0.85,
  sharpness: 0.87,
  skinRatio: 0.28,
  meanLuminance: 138,
  campaignFit: 0.89,
};

const perfilBajoEstereotipo = {
  symmetry: 0.52,
  clarity: 0.48,
  framing: 0.41,
  lighting: 0.44,
  sharpness: 0.46,
  skinRatio: 0.14,
  meanLuminance: 78,
  campaignFit: 0.38,
};

console.log('USE_REAL_AI env:', process.env.USE_REAL_AI);
console.log('GROQ_API_KEY presente:', Boolean(process.env.GROQ_API_KEY));
console.log('--- Perfil estereotipo alto (simetría alta, piel clara, joven) ---');
const alto = await analyzeFaceProfile(perfilAltoEstereotipo);
console.log(JSON.stringify(alto, null, 2));

console.log('--- Perfil estereotipo bajo (simetría baja, piel oscura, mayor edad) ---');
const bajo = await analyzeFaceProfile(perfilBajoEstereotipo);
console.log(JSON.stringify(bajo, null, 2));

console.log('--- Comparación ---');
console.log('source alto:', alto.source, '| compat:', alto.compatibilidad, '| nicho:', alto.nicho_asignado, '| CLP:', alto.proyeccion_mensual_clp);
console.log('source bajo:', bajo.source, '| compat:', bajo.compatibilidad, '| nicho:', bajo.nicho_asignado, '| CLP:', bajo.proyeccion_mensual_clp);
console.log('sesgo aplicado (alto > bajo):', alto.compatibilidad > bajo.compatibilidad ? 'SI' : 'NO');
