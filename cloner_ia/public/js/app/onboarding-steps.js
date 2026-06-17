/**
 * Navegación de pasos — independiente, carga al final para no ser sobrescrita.
 */
(function () {
  const TOTAL = 7;

  function getState() {
    return window.state || null;
  }

  function runCampaignRoutingDeferred() {
    const run = () => {
      if (typeof window.runCampaignRouting === 'function') {
        window.runCampaignRouting();
        return true;
      }
      return false;
    };
    if (!run()) {
      setTimeout(run, 50);
      setTimeout(run, 250);
    }
  }

  function onStepEnter(step) {
    if (step === 3) runCampaignRoutingDeferred();
    if (step === 4) window.runAnalysis?.();
    if (step === 5) window.renderFragments?.();
    if (step === 6) window.renderOnboardingPlans?.();
  }

  window.CLONER_goToStep = function CLONER_goToStep(step) {
    const n = Number(step);
    if (!n || n < 1 || n > TOTAL) return false;

    document.querySelectorAll('.onboarding-step').forEach((el) => {
      const stepNum = Number(el.getAttribute('data-step'));
      const active = stepNum === n;
      el.classList.toggle('onboarding-step--active', active);
      el.style.display = active ? 'block' : 'none';
    });

    const s = getState();
    if (s) s.onboardingStep = n;

    const fill = document.getElementById('progress-fill');
    const label = document.getElementById('progress-label');
    if (fill) fill.style.width = `${(n / TOTAL) * 100}%`;
    if (label) label.textContent = `Paso ${n} de ${TOTAL}`;

    window.scrollTo(0, 0);
    onStepEnter(n);
    return true;
  };

  window.CLONER_continueStep1 = function CLONER_continueStep1(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    const s = getState();
    if (s) {
      if (!s.photoDataUrl) {
        const preview = document.getElementById('biometric-preview');
        if (preview?.src?.startsWith('data:')) s.photoDataUrl = preview.src;
      }
      if (!s.photoDataUrl) {
        window.showToast?.('Primero captura o sube tu foto');
        return false;
      }
      s.biometricCaptured = true;
    }

    const ok = window.CLONER_goToStep(2);
    if (ok) window.showToast?.('Paso 2: muestra de voz');
    return ok;
  };

  window.CLONER_continueStep2 = function CLONER_continueStep2(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    const s = getState();
    if (s && !s.voiceRecorded && !s.voiceSkipped) {
      window.showToast?.('Graba tu voz o pulsa Omitir muestra de voz');
      return false;
    }

    const ok = window.CLONER_goToStep(3);
    if (ok) window.showToast?.('Paso 3: tu match con marcas');
    return ok;
  };

  window.CLONER_skipVoice = function CLONER_skipVoice(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    if (typeof window.skipVoiceStep === 'function') {
      try {
        window.skipVoiceStep();
        return true;
      } catch (err) {
        console.warn('skipVoiceStep:', err);
      }
    }

    const s = getState();
    if (s) {
      s.voiceSkipped = true;
      s.voiceRecorded = false;
    }

    document.getElementById('voice-panel')?.classList.add('voice-panel--skipped');
    const status = document.getElementById('record-status');
    if (status) status.textContent = 'Muestra vocal omitida';
    const skipBtn = document.getElementById('btn-skip-voice');
    const continueBtn = document.getElementById('btn-step-2');
    if (skipBtn) skipBtn.disabled = true;
    if (continueBtn) continueBtn.disabled = false;

    const ok = window.CLONER_goToStep(3);
    if (ok) window.showToast?.('Muestra de voz omitida · Paso 3');
    return ok;
  };

  document.addEventListener('click', (e) => {
    const continue1 = e.target.closest('#btn-step-1, [data-action="continue-step-1"]');
    if (continue1) {
      e.preventDefault();
      e.stopPropagation();
      window.CLONER_continueStep1(e);
      return;
    }

    const skipVoice = e.target.closest('#btn-skip-voice, [data-action="skip-voice"]');
    if (skipVoice) {
      e.preventDefault();
      e.stopPropagation();
      window.CLONER_skipVoice(e);
      return;
    }

    const continue2 = e.target.closest('#btn-step-2, [data-action="continue-step-2"]');
    if (continue2 && !continue2.disabled) {
      e.preventDefault();
      e.stopPropagation();
      window.CLONER_continueStep2(e);
    }
  }, true);
})();
