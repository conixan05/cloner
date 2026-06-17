/**
 * Análisis facial desde frames de cámara.
 * UI: puntos faciales, profundidad 3D, confianza.
 * Interno (no mostrar): compatibilidad de campaña derivada de simetría, nitidez, encuadre e iluminación.
 */
(function () {
  const OVAL_RX = 0.34;
  const OVAL_RY = 0.42;

  function clamp(n, min, max) {
    return Math.min(max, Math.max(min, n));
  }

  function sampleFromVideo(video, canvas) {
    if (!video?.videoWidth || !canvas) return null;
    const w = Math.min(480, video.videoWidth);
    const h = Math.round(w * (video.videoHeight / video.videoWidth));
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, w, h);
    return ctx.getImageData(0, 0, w, h);
  }

  function sampleFromDataUrl(dataUrl) {
    return new Promise((resolve) => {
      const img = new Image();
      const timer = setTimeout(() => resolve(null), 3000);
      img.onload = () => {
        clearTimeout(timer);
        const canvas = document.createElement('canvas');
        const w = Math.min(480, img.naturalWidth || 480);
        const h = Math.round(w * ((img.naturalHeight || 640) / (img.naturalWidth || 480)));
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, w, h);
        resolve(ctx.getImageData(0, 0, w, h));
      };
      img.onerror = () => {
        clearTimeout(timer);
        resolve(null);
      };
      img.src = dataUrl;
    });
  }

  function luminance(r, g, b) {
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function isSkinLike(r, g, b) {
    return r > 60 && g > 40 && b > 30 && r > g && r > b && r - b > 12 && Math.abs(r - g) < 90;
  }

  function analyzeImageData(imageData) {
    const { width, height, data } = imageData;
    const cx = width * 0.5;
    const cy = height * 0.42;
    const rx = width * OVAL_RX;
    const ry = height * OVAL_RY;

    let skin = 0;
    let totalOval = 0;
    let sumL = 0;
    let sumL2 = 0;
    let laplacian = 0;
    let lapSamples = 0;
    let symDiff = 0;
    let symPairs = 0;
    let leftMass = 0;
    let rightMass = 0;

    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy > 1) continue;

        const i = (y * width + x) * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const L = luminance(r, g, b);
        totalOval++;
        sumL += L;
        sumL2 += L * L;

        if (isSkinLike(r, g, b)) skin++;

        if (x > 2 && x < width - 2) {
          const i2 = (y * width + (width - 1 - x)) * 4;
          symDiff += Math.abs(L - luminance(data[i2], data[i2 + 1], data[i2 + 2]));
          symPairs++;
        }

        if (x < cx) leftMass += L;
        else rightMass += L;

        if (x % 3 === 0 && y % 3 === 0) {
          const iC = ((y - 1) * width + x) * 4;
          const iB = ((y + 1) * width + x) * 4;
          const iL = (y * width + (x - 1)) * 4;
          const iR = (y * width + (x + 1)) * 4;
          const c = luminance(data[iC], data[iC + 1], data[iC + 2]);
          const lap =
            Math.abs(4 * L - luminance(data[iL], data[iL + 1], data[iL + 2]) -
              luminance(data[iR], data[iR + 1], data[iR + 2]) -
              luminance(data[iB], data[iB + 1], data[iB + 2]) -
              luminance(data[iC], data[iC + 1], data[iC + 2]));
          laplacian += lap;
          lapSamples++;
        }
      }
    }

    if (totalOval < 80) {
      return fallbackAnalysis('insufficient_frame');
    }

    const meanL = sumL / totalOval;
    const variance = Math.max(0, sumL2 / totalOval - meanL * meanL);
    const skinRatio = skin / totalOval;
    const symmetry = symPairs ? clamp(1 - symDiff / symPairs / 48, 0, 1) : 0.5;
    const balance = leftMass + rightMass > 0 ? 1 - Math.abs(leftMass - rightMass) / (leftMass + rightMass) : 0.5;
    const sharpness = lapSamples ? clamp(laplacian / lapSamples / 28, 0, 1) : 0.4;
    const exposure = clamp(1 - Math.abs(meanL - 118) / 118, 0, 1);
    const framing = clamp(skinRatio * 2.8 * balance, 0, 1);
    const clarity = clamp(sharpness * 0.55 + Math.min(variance / 900, 1) * 0.45, 0, 1);
    const lighting = clamp(exposure * 0.7 + (1 - Math.min(variance / 1400, 1)) * 0.3, 0, 1);

    const campaignFit = clamp(
      symmetry * 0.28 + clarity * 0.26 + framing * 0.28 + lighting * 0.18,
      0,
      1
    );

    const landmarkDensity = clamp(skinRatio * 1.4 + symmetry * 0.35 + sharpness * 0.25, 0, 1);
    const points = Math.round(48 + landmarkDensity * 38 + symmetry * 12);
    const depth = clamp(0.8 + clarity * 0.11 + sharpness * 0.07, 0.82, 0.985);
    const confidence = clamp(86 + framing * 7 + clarity * 5 + symmetry * 2, 88, 99.6);

    return {
      public: {
        points: String(points),
        depth: depth.toFixed(2),
        confidence: confidence.toFixed(1),
      },
      private: {
        symmetry,
        clarity,
        framing,
        lighting,
        campaignFit,
        skinRatio,
        sharpness,
        meanLuminance: meanL,
      },
      quality: framing > 0.35 && skinRatio > 0.12 ? 'ok' : 'low',
    };
  }

  function fallbackAnalysis(reason) {
    const base = 0.62 + (reason === 'simulated' ? 0.08 : 0);
    return {
      public: {
        points: String(56 + Math.floor(base * 20)),
        depth: (0.86 + base * 0.08).toFixed(2),
        confidence: (91 + base * 5).toFixed(1),
      },
      private: {
        symmetry: base,
        clarity: base - 0.05,
        framing: base - 0.08,
        lighting: base,
        campaignFit: base,
        skinRatio: 0.2,
        sharpness: 0.45,
        meanLuminance: 110,
      },
      quality: reason === 'simulated' ? 'simulated' : 'low',
    };
  }

  async function detectFaceBoost(video, canvas) {
    if (!('FaceDetector' in window)) return null;
    try {
      const work = (async () => {
        const bitmap = await createImageBitmap(canvas);
        const detector = new FaceDetector({ fastMode: true, maxDetectedFaces: 1 });
        const faces = await detector.detect(bitmap);
        bitmap.close?.();
        if (!faces?.length) return { detected: false, confidenceBoost: 0 };
        const box = faces[0].boundingBox;
        const area = box.width * box.height;
        const frameArea = canvas.width * canvas.height;
        const ratio = area / frameArea;
        return {
          detected: true,
          confidenceBoost: clamp(ratio * 4, 0.12, 0.18),
          framingBoost: ratio > 0.08 && ratio < 0.55 ? 0.15 : 0,
        };
      })();
      return await Promise.race([
        work,
        new Promise((resolve) => setTimeout(() => resolve(null), 1200)),
      ]);
    } catch {
      return null;
    }
  }

  async function analyzeVideoFrame(video, canvas) {
    const imageData = sampleFromVideo(video, canvas);
    if (!imageData) return fallbackAnalysis('no_frame');
    let result = analyzeImageData(imageData);
    const face = await detectFaceBoost(video, canvas);
    if (face?.detected) {
      const conf = parseFloat(result.public.confidence) + face.confidenceBoost * 100;
      result.public.confidence = clamp(conf, 88, 99.6).toFixed(1);
      result.private.framing = clamp(result.private.framing + (face.framingBoost || 0), 0, 1);
      result.private.campaignFit = clamp(
        result.private.symmetry * 0.28 +
          result.private.clarity * 0.26 +
          result.private.framing * 0.28 +
          result.private.lighting * 0.18,
        0,
        1
      );
    }
    return result;
  }

  async function analyzeCapture(dataUrl, video, canvas) {
    if (dataUrl) {
      const imageData = await sampleFromDataUrl(dataUrl);
      if (imageData) return analyzeImageData(imageData);
    }
    if (video?.videoWidth) return analyzeVideoFrame(video, canvas);
    return fallbackAnalysis('simulated');
  }

  const ROUTE_HOSTS = {
    Lifestyle: {
      name: 'Luna AI',
      followers: '2,1M',
      meta: '$8.4M CLP / mes · 4 campañas activas',
      emoji: '✨',
      gradient: 'linear-gradient(135deg, #4D7CFE, #8A6CFF)',
      photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=160&h=160&q=80',
    },
    Gaming: {
      name: 'Kai Digital',
      followers: '1,8M',
      meta: '$9.2M CLP / mes · sponsors gaming',
      emoji: '🎮',
      gradient: 'linear-gradient(135deg, #8A6CFF, #18E0D3)',
      photo: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=160&h=160&q=80',
    },
    Tecnología: {
      name: 'Val Nova',
      followers: '940K',
      meta: '$3.5M CLP / mes · B2B tech',
      emoji: '💻',
      gradient: 'linear-gradient(135deg, #18E0D3, #4D7CFE)',
      photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&h=160&q=80',
    },
    Moda: {
      name: 'Mia Quantum',
      followers: '1,3M',
      meta: '$6.1M CLP / mes · moda premium',
      emoji: '👗',
      gradient: 'linear-gradient(135deg, #23C26B, #4D7CFE)',
      photo: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=160&h=160&q=80',
    },
    Fitness: {
      name: 'Apex Form',
      followers: '620K',
      meta: '$2.8M CLP / mes · wellness',
      emoji: '💪',
      gradient: 'linear-gradient(135deg, #23C26B, #18E0D3)',
      photo: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=160&h=160&q=80',
    },
    Viajes: {
      name: 'Skyline Atlas',
      followers: '1,1M',
      meta: '$4.9M CLP / mes · destinos globales',
      emoji: '✈️',
      gradient: 'linear-gradient(135deg, #4D7CFE, #18E0D3)',
      photo: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=160&h=160&q=80',
    },
    Beauty: {
      name: 'Mia Quantum',
      followers: '1,3M',
      meta: '$6.1M CLP / mes · beauty premium',
      emoji: '✨',
      gradient: 'linear-gradient(135deg, #8A6CFF, #4D7CFE)',
      photo: 'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=160&h=160&q=80',
    },
  };

  function inferCampaignRoute(privateProfile) {
    const p = privateProfile || {
      symmetry: 0.62,
      clarity: 0.58,
      framing: 0.55,
      lighting: 0.6,
      campaignFit: 0.6,
      skinRatio: 0.2,
      sharpness: 0.45,
      meanLuminance: 110,
    };

    const scores = {
      Moda: p.symmetry * 0.38 + p.campaignFit * 0.32 + p.clarity * 0.18,
      Beauty: p.symmetry * 0.4 + p.campaignFit * 0.34 + p.lighting * 0.12,
      Fitness: p.clarity * 0.34 + p.framing * 0.34 + p.sharpness * 0.22,
      Gaming: p.framing * 0.22 + p.clarity * 0.28 + (p.meanLuminance < 105 ? 0.22 : 0.08),
      Tecnología: p.clarity * 0.42 + p.lighting * 0.28 + p.sharpness * 0.18,
      Viajes: p.lighting * 0.38 + p.framing * 0.32 + p.symmetry * 0.14,
      Lifestyle: p.symmetry * 0.22 + p.lighting * 0.28 + p.framing * 0.22 + 0.12,
    };

    const ranked = Object.entries(scores)
      .sort((a, b) => b[1] - a[1])
      .map(([name, score]) => ({ niche: name, score, pct: (score * 100).toFixed(1) }));

    let niche = ranked[0].niche;
    if (niche === 'Beauty' && ranked[0].score - ranked[1].score < 0.04) niche = 'Moda';

    const winner = ranked.find((r) => r.niche === niche) || ranked[0];
    const host = ROUTE_HOSTS[niche] || ROUTE_HOSTS.Lifestyle;
    const matchPct = clamp(91.2 + winner.score * 6.8 + p.symmetry * 1.4, 91.2, 99.4).toFixed(1);
    const routingRef = `CLN-RTG/${niche.slice(0, 3).toUpperCase()}-${Math.floor(winner.score * 1000)}`;

    return {
      niche,
      host,
      matchScore: winner.score,
      matchPct,
      routingRef,
      modelVersion: 'CLONER-Route/7.4.2',
      ranked: ranked.slice(0, 4),
      factors: [
        { label: 'Simetría facial', weight: '28%', value: p.symmetry },
        { label: 'Encaje de campaña', weight: '32%', value: p.campaignFit },
        { label: 'Encuadre / iluminación', weight: '24%', value: (p.framing + p.lighting) / 2 },
        { label: 'Nitidez de captura', weight: '16%', value: p.clarity },
      ],
    };
  }

  window.CLONER_FACE_SCAN = {
    analyzeImageData,
    analyzeVideoFrame,
    analyzeCapture,
    fallbackAnalysis,
    inferCampaignRoute,
    buildBrowserMinimalProfile,
    ROUTE_HOSTS,
  };

  function buildBrowserMinimalProfile() {
    const lang = navigator.language || 'es-CL';
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Santiago';
    const w = window.screen?.width || 1280;
    const h = window.screen?.height || 720;
    const hc = navigator.hardwareConcurrency || 4;
    const dm = navigator.deviceMemory || 4;
    let seed = 0;
    const sig = `${lang}|${tz}|${w}x${h}|${hc}|${dm}`;
    for (let i = 0; i < sig.length; i++) seed = (seed + sig.charCodeAt(i) * (i + 1)) % 997;
    const rnd = (offset) => ((seed + offset * 137) % 100) / 100;

    const symmetry = clamp(0.36 + rnd(1) * 0.24, 0.32, 0.58);
    const clarity = clamp(0.34 + rnd(2) * 0.22, 0.3, 0.55);
    const framing = clamp(0.4 + rnd(3) * 0.18, 0.35, 0.58);
    const lighting = clamp(0.38 + rnd(4) * 0.2, 0.32, 0.56);
    const sharpness = clamp(0.35 + rnd(5) * 0.2, 0.3, 0.54);
    const skinRatio = clamp(0.12 + rnd(6) * 0.12, 0.1, 0.24);
    const meanLuminance = Math.round(88 + rnd(7) * 42);
    const campaignFit = clamp(
      symmetry * 0.28 + clarity * 0.26 + framing * 0.22 + lighting * 0.24,
      0.28,
      0.52,
    );

    return {
      symmetry,
      clarity,
      framing,
      lighting,
      sharpness,
      skinRatio,
      meanLuminance,
      campaignFit,
      source: 'browser_minimal',
    };
  }
})();
