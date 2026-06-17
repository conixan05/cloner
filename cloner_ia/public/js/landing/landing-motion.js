/* Animaciones y parallax — solo landing */
(function () {
  function prefersReducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function initHeroParallax() {
    /* Parallax + hover del prism: hero-prism-motion.js (GSAP) */
  }

  function formatCount(n, el) {
    if (el.dataset.countFormat === 'million') {
      return `${(n / 1e6).toFixed(2)}M`;
    }
    if (el.dataset.countFormat === 'compact' && n >= 1000) {
      return `${(n / 1000).toFixed(1).replace('.', ',')}K`;
    }
    return Math.round(n).toLocaleString('es-CL');
  }

  function runCounter(el) {
    const target = Number(el.dataset.countTo);
    if (!Number.isFinite(target) || el.dataset.countDone === '1') return;

    const suffix = el.dataset.countSuffix || '';
    const prefix = el.dataset.countPrefix || '';
    const duration = Number(el.dataset.countDuration) || 1400;
    const start = performance.now();
    el.dataset.countDone = '1';

    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = prefix + formatCount(target * eased, el) + suffix;
      if (t < 1) requestAnimationFrame(tick);
      else el.textContent = prefix + formatCount(target, el) + suffix;
    };

    if (prefersReducedMotion()) {
      el.textContent = prefix + formatCount(target, el) + suffix;
    } else {
      requestAnimationFrame(tick);
    }
  }

  function observeCounter(el) {
    if (!el || el.dataset.countDone === '1') return;
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          runCounter(entry.target);
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.05, rootMargin: '0px 0px -5% 0px' }
    );
    obs.observe(el);
  }

  function initMetricCounters() {
    document.querySelectorAll('[data-count-to]').forEach(observeCounter);
  }

  function refreshMetricCounters() {
    document.querySelectorAll('[data-count-to]').forEach((el) => {
      delete el.dataset.countDone;
      observeCounter(el);
      if (isInViewport(el)) runCounter(el);
    });
  }

  function isInViewport(el) {
    const rect = el.getBoundingClientRect();
    return rect.top < window.innerHeight && rect.bottom > 0;
  }

  function initBalanceTicker() {
    const el = document.getElementById('hero-float-balance');
    if (!el || prefersReducedMotion()) return;
    const values = ['+$48.200', '+$52.100', '+$48.200', '+$61.400'];
    let i = 0;
    el.style.transition = 'opacity 0.22s ease';
    setInterval(() => {
      i = (i + 1) % values.length;
      el.style.opacity = '0';
      setTimeout(() => {
        el.textContent = values[i];
        el.style.opacity = '1';
      }, 220);
    }, 4200);
  }

  function initHeroFeed() {
    const feed = document.getElementById('hero-prism-feed');
    if (!feed || prefersReducedMotion()) return;

    const items = [...feed.querySelectorAll('.hero-prism__feed-item')];
    if (items.length < 2) return;

    let index = 0;
    const show = (next) => {
      items.forEach((item, i) => {
        const wasActive = item.classList.contains('is-active');
        if (i === next) {
          item.classList.add('is-active');
          item.classList.remove('is-exit');
        } else if (wasActive) {
          item.classList.remove('is-active');
          item.classList.add('is-exit');
          setTimeout(() => item.classList.remove('is-exit'), 460);
        } else {
          item.classList.remove('is-active', 'is-exit');
        }
      });
      index = next;
    };

    items.forEach((item, i) => {
      item.classList.toggle('is-active', i === 0);
    });

    setInterval(() => show((index + 1) % items.length), 3800);
  }

  function initLandingReady() {
    requestAnimationFrame(() => document.body.classList.add('landing-ready'));
  }

  function initTrustMarquee() {
    const track = document.getElementById('trust-marquee-track');
    const section = document.querySelector('.trust-stream');
    const meta = document.getElementById('trust-stream-meta');
    if (!track || !section) return;

    let activated = false;
    const activate = () => {
      if (activated) return;
      activated = true;
      track.classList.add('trust-marquee__track--live');
      if (meta && !prefersReducedMotion()) {
        let tick = 0;
        setInterval(() => {
          tick = (tick + 1) % 4;
          meta.textContent = `47 marcas activas · ${['ahora', 'ahora', 'en vivo', 'ahora'][tick]}`;
        }, 2200);
      }
    };

    if (isInView(section)) activate();
    else {
      const obs = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            activate();
            obs.disconnect();
          }
        },
        { threshold: 0.08 }
      );
      obs.observe(section);
    }
  }

  function isInView(el) {
    const r = el.getBoundingClientRect();
    return r.top < window.innerHeight && r.bottom > 0;
  }

  function initPlanYieldBars() {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const fill = entry.target.querySelector('.plan-tile__yield-fill');
          if (fill) {
            const w = fill.style.width;
            fill.style.width = '0%';
            requestAnimationFrame(() => {
              fill.style.width = w;
            });
          }
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.25 }
    );
    document.querySelectorAll('.plan-tile').forEach((el) => obs.observe(el));
  }

  function init() {
    initLandingReady();
    initHeroParallax();
    initMetricCounters();
    initBalanceTicker();
    initHeroFeed();
    initTrustMarquee();
    initPlanYieldBars();
  }

  window.CLONER_LANDING_MOTION = {
    refreshPlanYieldBars: initPlanYieldBars,
    refreshMetricCounters,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
