# Configuración Face++ para CLONER

CLONER usa [Face++](https://www.faceplusplus.com/) para detectar atributos faciales al subir o capturar una fotografía durante el onboarding.

## 1. Crear cuenta en Face++

1. Ve a [https://console.faceplusplus.com/](https://console.faceplusplus.com/)
2. Regístrate con tu correo o inicia sesión si ya tienes cuenta
3. Completa la verificación de email si es requerida

## 2. Crear una API Key

1. En el panel de Face++, entra a **API Key** o **Applications**
2. Crea una nueva aplicación (o usa la predeterminada)
3. Copia:
   - **API Key** → `FACEPP_API_KEY`
   - **API Secret** → `FACEPP_API_SECRET`

> Las credenciales **nunca** deben ir en el frontend. Solo en el archivo `.env` del servidor.

## 3. Configurar CLONER

En la raíz del proyecto, copia el ejemplo y edita tus credenciales:

```bash
cp .env.example .env
```

Añade en `.env`:

```env
FACEPP_API_KEY=tu_api_key_aqui
FACEPP_API_SECRET=tu_api_secret_aqui
```

## 4. Reiniciar el servidor

```bash
npm run dev
```

## 5. Probar la integración

1. Abre http://localhost:5173/app
2. En el paso 1, captura una foto con la cámara o sube una imagen
3. Avanza al paso 3 — verás **Análisis de Nicho** con:
   - Edad, género, emoción, sonrisa y beauty score (Face++)
   - Proyección de influencer IA (generada por CLONER)

### Endpoint interno

```
POST /api/analyze-face
Authorization: Bearer <token>
Content-Type: application/json

{
  "photoDataUrl": "data:image/jpeg;base64,..."
}
```

## Límites y costos

- Face++ ofrece un plan gratuito con cuota mensual limitada
- Revisa tu uso en el panel de Face++ → **Usage**
- Si superas la cuota, verás errores en el panel de Análisis de Nicho

## Solución de problemas

| Error | Causa probable | Solución |
|-------|----------------|----------|
| `Credenciales Face++ no configuradas` | Falta `.env` | Añade `FACEPP_API_KEY` y `FACEPP_API_SECRET` |
| `No se detectó ningún rostro` | Foto sin rostro visible | Usa una imagen frontal con buena luz |
| `AUTHENTICATION_ERROR` | API Key/Secret incorrectos | Verifica credenciales en el panel Face++ |
| `CONCURRENCY_LIMIT_EXCEEDED` | Muchas peticiones simultáneas | Espera y reintenta |

## Seguridad

- `.env` está en `.gitignore` — no lo subas a Git
- Usa `.env.example` como plantilla sin valores reales
- En producción, configura las variables en tu hosting (Vercel, Railway, etc.)
