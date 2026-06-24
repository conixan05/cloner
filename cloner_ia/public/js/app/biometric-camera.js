/**
 * Cámara biométrica — flujo simple y robusto
 */
(function () {
  let activeStream = null;
  let busy = false;

  function getVideo() {
    return document.getElementById('biometric-video');
  }

  function getCanvas() {
    return document.getElementById('biometric-canvas');
  }

  function requestStream() {
    const md = navigator.mediaDevices;
    const tries = [
      { video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false },
      { video: true, audio: false },
    ];

    let chain = Promise.reject(new Error('init'));
    tries.forEach((constraints) => {
      chain = chain.catch(() => {
        if (md?.getUserMedia) return md.getUserMedia(constraints);
        const legacy = navigator.getUserMedia || navigator.webkitGetUserMedia || navigator.mozGetUserMedia;
        if (!legacy) return Promise.reject(new Error('Cámara no disponible'));
        return new Promise((resolve, reject) => legacy.call(navigator, constraints, resolve, reject));
      });
    });
    return chain;
  }

  function showFeedback(text, type) {
    const status = document.getElementById('biometric-status-text');
    const hint = document.getElementById('biometric-live-hint');
    const hintText = document.getElementById('biometric-live-hint-text');
    if (status) status.textContent = text;
    if (hint && hintText) {
      hint.hidden = false;
      hint.removeAttribute('hidden');
      hint.dataset.state = type || 'info';
      hintText.textContent = text;
    }
  }

  function hideLiveHint() {
    const hint = document.getElementById('biometric-live-hint');
    if (hint) {
      hint.hidden = true;
      hint.setAttribute('hidden', '');
    }
  }

  function stopStream() {
    if (activeStream) {
      activeStream.getTracks().forEach((t) => { try { t.stop(); } catch { /* ignore */ } });
      activeStream = null;
    }
    const video = getVideo();
    if (video) video.srcObject = null;
  }

  function showLive(video) {
    const stage = document.getElementById('biometric-camera-stage');
    const idle = document.getElementById('biometric-idle');
    const scan = document.getElementById('biometric-scan');
    if (stage) {
      stage.hidden = false;
      stage.removeAttribute('hidden');
    }
    if (idle) idle.classList.add('hidden');
    if (video) {
      video.hidden = false;
      video.style.display = 'block';
    }
    scan?.classList.add('camera-live', 'scanning');
  }

  function showPhoto(dataUrl) {
    const stage = document.getElementById('biometric-camera-stage');
    const video = getVideo();
    const preview = document.getElementById('biometric-preview');
    const idle = document.getElementById('biometric-idle');
    const scan = document.getElementById('biometric-scan');
    const success = document.getElementById('biometric-success');

    if (stage) {
      stage.hidden = false;
      stage.removeAttribute('hidden');
    }
    if (idle) idle.classList.add('hidden');
    if (preview) {
      preview.src = dataUrl;
      preview.hidden = false;
      preview.removeAttribute('hidden');
      preview.style.display = 'block';
    }
    if (video) {
      video.hidden = true;
      video.style.display = 'none';
    }
    if (success) success.hidden = false;
    scan?.classList.remove('scanning', 'camera-live');
    scan?.classList.add('complete', 'from-camera');
  }

  function waitForVideo(video, ms) {
    return new Promise((resolve) => {
      if (!video) return resolve(false);
      let done = false;
      const finish = (ok) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        video.removeEventListener('loadeddata', onData);
        resolve(ok);
      };
      const onData = () => {
        if (video.videoWidth > 0) finish(true);
      };
      video.addEventListener('loadeddata', onData);
      video.play().catch(() => {});
      const timer = setTimeout(() => finish(video.videoWidth > 0), ms);
      onData();
    });
  }

  function capturePhoto(video, canvas) {
    if (!video?.videoWidth || !canvas) return null;
    const w = video.videoWidth;
    const h = video.videoHeight;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, w, h);
    try {
      return canvas.toDataURL('image/jpeg', 0.88);
    } catch {
      return null;
    }
  }

  function finishCapture(photoDataUrl) {
    if (!photoDataUrl) return false;

    stopStream();
    showPhoto(photoDataUrl);
    hideLiveHint();

    const startBtn = document.getElementById('btn-start-scan');
    if (startBtn) {
      startBtn.style.display = 'none';
      startBtn.hidden = true;
      startBtn.classList.remove('scanning');
      startBtn.disabled = false;
    }

    const continueBtn = document.getElementById('btn-step-1');
    if (continueBtn) {
      continueBtn.hidden = false;
      continueBtn.disabled = false;
      continueBtn.classList.add('is-visible');
      continueBtn.style.display = 'flex';
    }

    const analysis = window.CLONER_FACE_SCAN?.fallbackAnalysis?.('capture') || null;

    if (typeof window.CLONER_onBiometricCaptured === 'function') {
      window.CLONER_onBiometricCaptured({ photoDataUrl, analysis });
    } else if (window.state) {
      window.state.photoDataUrl = photoDataUrl;
      window.state.biometricCaptured = true;
      window.enableStep1Continue?.();
    }

    showFeedback('¡Foto guardada! Pulsa Continuar para seguir.', 'live');
    return true;
  }

  async function openCamera(e) {
    e?.preventDefault?.();
    e?.stopPropagation?.();

    if (!window.isSecureContext) {
      showFeedback('Abre la app con https (no abras archivos del disco).', 'error');
      window.showToast?.('Usa la URL publicada de tu app, ej. /app');
      return;
    }

    if (window.state?.photoDataUrl || window.state?.biometricCaptured) {
      showFeedback('Foto lista. Pulsa Continuar para seguir.', 'live');
      window.enableStep1Continue?.();
      return;
    }

    if (busy) return;
    busy = true;

    const btn = document.getElementById('btn-start-scan');
    const video = getVideo();
    const canvas = getCanvas();

    if (btn) {
      btn.disabled = true;
      btn.classList.add('scanning');
      btn.textContent = 'Abriendo cámara…';
    }

    try {
      showFeedback('Abriendo cámara…', 'loading');
      stopStream();
      activeStream = await requestStream();
      if (!video) throw new Error('No se encontró el visor de cámara');

      video.srcObject = activeStream;
      video.muted = true;
      video.playsInline = true;
      video.setAttribute('playsinline', '');
      video.setAttribute('muted', '');

      showLive(video);
      showFeedback('Encuadra tu rostro…', 'live');

      const ready = await waitForVideo(video, 6000);
      if (!ready) throw new Error('No hubo imagen de cámara. Revisa permisos.');

      if (btn) btn.textContent = 'Capturando…';
      await new Promise((r) => setTimeout(r, 1500));

      const photo = capturePhoto(video, canvas);
      if (!photo) throw new Error('No se pudo guardar la foto');

      finishCapture(photo);
    } catch (err) {
      console.warn('[CLONER_CAMERA]', err);
      stopStream();
      showFeedback(err?.message || 'Error de cámara', 'error');
      window.showToast?.(err?.message || 'No se pudo usar la cámara');
      if (btn) {
        btn.hidden = false;
        btn.disabled = false;
        btn.classList.remove('scanning');
        btn.textContent = 'Abrir cámara';
      }
      document.getElementById('biometric-scan')?.classList.remove('scanning', 'camera-live');
      document.getElementById('biometric-idle')?.classList.remove('hidden');
    } finally {
      busy = false;
    }
  }

  window.CLONER_openCamera = openCamera;
  window.CLONER_CAMERA = {
    open: openCamera,
    stopStream,
    resetUiState: function () { busy = false; stopStream(); },
    isBusy: function () { return busy; },
  };
})();
