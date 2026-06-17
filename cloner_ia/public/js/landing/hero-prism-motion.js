/* Hero prism — escaneo GSAP + brillo hover */
(function () {
  function prefersReducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function initHeroScan() {
    if (typeof gsap === 'undefined' || prefersReducedMotion()) return;

    const prism = document.getElementById('hero-prism');
    const line = document.getElementById('hero-scan-line');
    const trail = document.getElementById('hero-scan-trail');
    const flash = document.getElementById('hero-portrait-flash');
    const portrait = document.querySelector('.hero-prism__portrait');
    const clip = document.querySelector('.hero-prism__portrait-clip');

    if (!prism || !line || !trail || !clip) return;

    gsap.set([line, trail], { top: '4%' });
    gsap.set(flash, { opacity: 0 });

    const scanLoop = gsap.timeline({ repeat: -1, yoyo: true, repeatDelay: 0.5 });

    scanLoop
      .fromTo(
        line,
        { top: '4%', opacity: 0.5 },
        {
          top: '96%',
          opacity: 1,
          duration: 2.4,
          ease: 'power2.inOut',
        }
      )
      .fromTo(
        trail,
        { top: '4%', opacity: 0.35 },
        {
          top: '96%',
          opacity: 0.75,
          duration: 2.4,
          ease: 'power2.inOut',
        },
        0
      )
      .to(
        line,
        {
          boxShadow:
            '0 0 14px rgba(24,224,211,1), 0 0 32px rgba(77,124,254,0.95), 0 0 52px rgba(138,108,255,0.55)',
          duration: 0.3,
          yoyo: true,
          repeat: 5,
        },
        0.2
      );

    if (flash && portrait) {
      gsap.timeline({ repeat: -1, repeatDelay: 0.5 })
        .to(flash, { opacity: 0.5, duration: 0.15, ease: 'power2.out' }, 1)
        .to(flash, { opacity: 0, duration: 0.25 }, 1.2)
        .to(portrait, { filter: 'brightness(1.1) saturate(1.08)', duration: 0.15 }, 1)
        .to(portrait, { filter: 'none', duration: 0.3 }, 1.2);
    }

    return scanLoop;
  }

  function initHeroHoverGlow() {
    if (typeof gsap === 'undefined' || prefersReducedMotion()) return;

    const stage = document.getElementById('hero-visual-stage');
    const prism = document.getElementById('hero-prism');
    const shine = document.getElementById('hero-prism-shine');
    const sweep = document.getElementById('hero-prism-sweep');
    const aura = document.getElementById('hero-prism-aura');
    const ring = document.querySelector('.hero-prism__ring-glow');
    const chips = document.querySelectorAll('.hero-prism__chip');
    const status = document.querySelector('.hero-prism__status');

    if (!stage || !prism || !shine || !sweep) return;

    const baseShadow =
      '0 4px 6px rgba(77, 124, 254, 0.04), 0 24px 64px rgba(124, 58, 237, 0.12)';
    const hoverShadow =
      '0 8px 24px rgba(77, 124, 254, 0.2), 0 40px 100px rgba(124, 58, 237, 0.32), 0 0 64px rgba(77, 124, 254, 0.28), 0 0 120px rgba(24, 224, 211, 0.12)';

    const onEnter = () => {
      prism.classList.add('is-hovered');

      gsap.to(prism, {
        boxShadow: hoverShadow,
        scale: 1.02,
        duration: 0.45,
        ease: 'power2.out',
      });

      if (aura) {
        gsap.to(aura, { opacity: 1, duration: 0.5, ease: 'power2.out' });
        gsap.to(aura, {
          scale: 1.06,
          duration: 2.4,
          yoyo: true,
          repeat: -1,
          ease: 'sine.inOut',
        });
      }

      gsap.to(shine, {
        opacity: 0.9,
        duration: 0.35,
        ease: 'power2.out',
      });

      gsap.fromTo(
        sweep,
        { x: '-130%', opacity: 0, skewX: -14 },
        {
          x: '130%',
          opacity: 0.85,
          skewX: -8,
          duration: 0.9,
          ease: 'power2.inOut',
        }
      );

      if (ring) {
        gsap.to(ring, {
          boxShadow:
            '0 0 0 3px rgba(138,108,255,0.5), 0 0 72px rgba(77,124,254,0.58), 0 0 100px rgba(24,224,211,0.25)',
          duration: 0.4,
        });
      }

      chips.forEach((chip, i) => {
        gsap.to(chip, {
          y: -3,
          scale: 1.03,
          duration: 0.4,
          delay: i * 0.06,
          ease: 'power2.out',
        });
      });

      if (status) {
        gsap.to(status, { y: -2, scale: 1.02, duration: 0.4, ease: 'power2.out' });
      }
    };

    const onMove = (e) => {
      const rect = prism.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;

      gsap.to(shine, {
        background: `radial-gradient(circle at ${x}% ${y}%, rgba(255,255,255,0.7) 0%, rgba(77,124,254,0.28) 20%, rgba(24,224,211,0.12) 35%, transparent 58%)`,
        duration: 0.25,
        ease: 'power2.out',
      });

      if (aura) {
        gsap.to(aura, {
          background: `radial-gradient(ellipse 75% 65% at ${x}% ${y}%, rgba(77,124,254,0.48), transparent 68%), radial-gradient(ellipse 55% 45% at ${Math.min(95, x + 12)}% ${Math.max(5, y - 10)}%, rgba(24,224,211,0.32), transparent 70%)`,
          duration: 0.35,
          ease: 'power2.out',
        });
      }
    };

    const onLeave = () => {
      prism.classList.remove('is-hovered');

      gsap.to(prism, {
        boxShadow: baseShadow,
        scale: 1,
        duration: 0.5,
        ease: 'power2.out',
      });

      if (aura) {
        gsap.killTweensOf(aura);
        gsap.to(aura, { opacity: 0, scale: 1, duration: 0.4 });
      }

      gsap.to(shine, { opacity: 0, duration: 0.35 });
      gsap.to(sweep, { opacity: 0, duration: 0.3 });

      if (ring) {
        gsap.to(ring, {
          boxShadow: '',
          duration: 0.4,
          clearProps: 'boxShadow',
        });
      }

      gsap.to(chips, { y: 0, scale: 1, duration: 0.35, ease: 'power2.out' });
      if (status) {
        gsap.to(status, { y: 0, scale: 1, duration: 0.35, ease: 'power2.out' });
      }
    };

    stage.addEventListener('mouseenter', onEnter);
    stage.addEventListener('mousemove', onMove);
    stage.addEventListener('mouseleave', onLeave);
  }

  function initHeroParallax() {
    if (typeof gsap === 'undefined' || prefersReducedMotion() || window.innerWidth < 768) return;

    const stage = document.getElementById('hero-visual-stage');
    const prism = document.getElementById('hero-prism');
    if (!stage || !prism) return;

    const tilt = { rx: 0, ry: 0, px: 0, py: 0 };
    const applyTilt = () => {
      stage.style.transform = `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`;
      prism.style.setProperty('--prism-shift-x', `${tilt.px}px`);
      prism.style.setProperty('--prism-shift-y', `${tilt.py}px`);
    };

    const quickRX = gsap.quickTo(tilt, 'rx', { duration: 0.55, ease: 'power2.out', onUpdate: applyTilt });
    const quickRY = gsap.quickTo(tilt, 'ry', { duration: 0.55, ease: 'power2.out', onUpdate: applyTilt });
    const quickPX = gsap.quickTo(tilt, 'px', { duration: 0.55, ease: 'power2.out', onUpdate: applyTilt });
    const quickPY = gsap.quickTo(tilt, 'py', { duration: 0.55, ease: 'power2.out', onUpdate: applyTilt });

    stage.addEventListener('mousemove', (e) => {
      const rect = stage.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) / rect.width;
      const dy = (e.clientY - (rect.top + rect.height / 2)) / rect.height;
      quickRX(dy * -6);
      quickRY(dx * 8);
      quickPX(dx * 10);
      quickPY(dy * 8);
    });

    stage.addEventListener('mouseleave', () => {
      quickRX(0);
      quickRY(0);
      quickPX(0);
      quickPY(0);
    });
  }

  function initHudFloat() {
    if (typeof gsap === 'undefined' || prefersReducedMotion()) return;

    const chips = document.querySelectorAll('.hero-prism__chip');
    if (!chips.length) return;

    chips.forEach((chip, i) => {
      gsap.to(chip, {
        y: i % 2 === 0 ? -4 : 4,
        duration: 2.6 + i * 0.3,
        yoyo: true,
        repeat: -1,
        ease: 'sine.inOut',
        delay: i * 0.2,
      });
    });
  }

  function initPrismEnter() {
    if (typeof gsap === 'undefined' || prefersReducedMotion()) return;

    const prism = document.getElementById('hero-prism');
    const stage = document.getElementById('hero-visual-stage');
    if (!prism || !stage) return;

    gsap.from(stage, {
      opacity: 0,
      y: 28,
      scale: 0.94,
      duration: 1.1,
      ease: 'power3.out',
      delay: 0.15,
    });
  }

  function init() {
    initPrismEnter();
    initHeroScan();
    initHeroHoverGlow();
    initHeroParallax();
    initHudFloat();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
