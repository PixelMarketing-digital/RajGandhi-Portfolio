import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/* Local GSAP loader, hero motion and page-wide ScrollTrigger reveals. */
(function () {
  'use strict';
  const loader = document.getElementById('page-loader');
  const closeLoader = () => {
    clearTimeout(window.portfolioLoaderTimeout);
    loader.hidden = true;
  };
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches) {
    closeLoader();
    return;
  }
  gsap.registerPlugin(ScrollTrigger);
  const hero = document.querySelector('.hero');
  const atHome = /^(#top|#home)?$/.test(location.hash) && scrollY < 40;
  const viewport = matchMedia('(min-width:741px)');
  const finePointer = matchMedia('(hover:hover) and (pointer:fine)');
  const select = (s) => hero.querySelector(s);
  const ctx = gsap.context(() => {
    hero.classList.add('gsap-hero');
    const name = hero.querySelectorAll('h1 span');
    const art = select('.art');
    const intro = select('.intro');
    const portrait = select('.portrait');
    const sun = select('.sun');
    const dots = select('.dots');
    const cards = hero.querySelectorAll('.callout');
    const traveller = select('.traveller');
    const orbitPaths = hero.querySelectorAll('.orbit path:not(.traveller)');
    const detail = ['.local', '.role', '.special', '.actions'].map(select);
    const start = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } });
    const restore = () => {
      start.progress(1);
      closeLoader();
    };
    if (atHome) {
      // Animate the existing composition in layers, without moving layout.
      start
        .fromTo(sun, { scale: 0.68, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.83 }, 0)
        .fromTo(dots, { scale: 0.7, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.65 }, 0.1)
        .fromTo(
          portrait,
          { y: 54, scale: 0.96, autoAlpha: 0 },
          { y: 0, scale: 1, autoAlpha: 1, duration: 0.92 },
          0.08,
        )
        .fromTo(
          name,
          { yPercent: 55, autoAlpha: 0 },
          { yPercent: 0, autoAlpha: 1, duration: 0.72, stagger: 0.105 },
          0.12,
        )
        .fromTo(
          detail,
          { y: 20, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.58, stagger: 0.08 },
          0.24,
        )
        .fromTo(
          cards,
          { scale: 0.88, y: 32, autoAlpha: 0 },
          { scale: 1, y: 0, autoAlpha: 1, stagger: 0.15, duration: 0.68, ease: 'back.out(1.4)' },
          0.39,
        );
      orbitPaths.forEach((path, i) => {
        const length = path.getTotalLength();
        start.fromTo(
          path,
          { strokeDasharray: length, strokeDashoffset: length },
          { strokeDashoffset: 0, duration: 1.02, ease: 'power2.inOut' },
          0.17 + i * 0.13,
        );
      });
      start.fromTo(traveller, { opacity: 0 }, { opacity: 1, duration: 0.4 }, 0.7);
    }
    const travel = gsap.fromTo(
      traveller,
      { strokeDashoffset: -40 },
      {
        strokeDashoffset: -955,
        duration: 4.6,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        paused: true,
      },
    );
    let entered = !atHome;
    const runTravel = () => {
      const r = hero.getBoundingClientRect();
      if (entered && !document.hidden && r.bottom > 0 && r.top < innerHeight) travel.resume();
      else travel.pause();
    };
    start.eventCallback('onComplete', () => {
      entered = true;
      runTravel();
    });
    // Scrub transforms on parents separate from entrance transforms on children.
    gsap
      .timeline({
        scrollTrigger: {
          trigger: hero,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.65,
          invalidateOnRefresh: true,
          onToggle: runTravel,
        },
      })
      .to(
        art,
        {
          y: () => (viewport.matches ? 40 : 18),
          scale: () => (viewport.matches ? 0.96 : 1),
          ease: 'none',
        },
        0,
      )
      .to(intro, { y: () => (viewport.matches ? -27 : -8), ease: 'none' }, 0);
    ScrollTrigger.create({
      trigger: hero,
      start: 'top bottom',
      end: 'bottom top',
      onEnter: runTravel,
      onEnterBack: runTravel,
      onLeave: () => travel.pause(),
      onLeaveBack: () => travel.pause(),
    });
    document.addEventListener('visibilitychange', runTravel);
    // On entering the impact strip, count up the existing numbers once.
    const numbers = document.querySelectorAll('.metrics b');
    ScrollTrigger.create({
      trigger: '.metrics',
      start: 'top 92%',
      once: true,
      onEnter: () => {
        numbers.forEach((el, i) => {
          const label = el.textContent,
            match = label.match(/\d+/);
          if (!match) return;
          el.setAttribute('aria-label', label);
          const value = { n: 0 };
          gsap.to(value, {
            n: Number(match[0]),
            duration: 0.95,
            delay: 0.07 * i,
            ease: 'power2.out',
            onUpdate: () => {
              el.textContent = label.replace(/\d+/, String(Math.round(value.n)));
            },
            onComplete: () => {
              el.textContent = label;
            },
          });
        });
      },
    });
    // Pointer movement softly offsets the layers, using fast event-driven tweens.
    let pointerMove, pointerLeave;
    if (finePointer.matches) {
      const layers = [...cards, sun, portrait];
      const factors = [
        [-25, -20],
        [28, 21],
        [10, 8],
        [-6, -4],
      ];
      const setters = layers.map((el) => [
        gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3.out' }),
        gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3.out' }),
      ]);
      pointerMove = (event) => {
        if (!entered || event.pointerType === 'touch') return;
        const rect = hero.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        setters.forEach(([setX, setY], i) => {
          setX(x * factors[i][0]);
          setY(y * factors[i][1]);
        });
      };
      pointerLeave = () => {
        if (entered)
          setters.forEach(([x, y]) => {
            x(0);
            y(0);
          });
      };
      hero.addEventListener('pointermove', pointerMove, { passive: true });
      hero.addEventListener('pointerleave', pointerLeave);
    }
    // Event-triggered CTA icon response works for both hover and keyboard focus.
    const cta = select('.actions .btn'),
      icon = cta.querySelector('svg');
    const activate = () =>
      gsap.to(icon, {
        rotation: 90,
        scale: 1.15,
        duration: 0.36,
        ease: 'back.out(1.7)',
        overwrite: 'auto',
      });
    const deactivate = () =>
      gsap.to(icon, { rotation: 0, scale: 1, duration: 0.3, ease: 'power2.out', overwrite: 'auto' });
    cta.addEventListener('pointerenter', activate);
    cta.addEventListener('pointerleave', deactivate);
    cta.addEventListener('focus', activate);
    cta.addEventListener('blur', deactivate);
    // No waiting for optional dashboard or video files. Bypass loader on anchored links.
    if (atHome && !loader.hidden) {
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        gsap
          .timeline({ onComplete: closeLoader })
          .to('.loader-progress', { scaleX: 1, duration: 0.2, ease: 'power2.out' })
          .to('.loader-inner', { y: -18, opacity: 0, duration: 0.25, ease: 'power2.in' }, '>-.04')
          .to(
            loader,
            { yPercent: -100, duration: 0.53, ease: 'power3.inOut', onStart: () => start.play() },
            '>-.12',
          );
      };
      gsap.fromTo(
        '.loader-inner',
        { y: 10, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.34, ease: 'power2.out' },
      );
      gsap.to('.loader-progress', { scaleX: 0.72, duration: 0.42, ease: 'power2.out' });
      // Portrait is preloaded; a network/decode failure cannot hold the overlay.
      const ready =
        typeof portrait.decode === 'function' ? portrait.decode().catch(() => {}) : Promise.resolve();
      Promise.race([ready, new Promise((resolve) => setTimeout(resolve, 800))]).then(() =>
        setTimeout(finish, 280),
      );
      const skip = () => {
        if (finished && loader.hidden) return;
        finished = true;
        gsap.killTweensOf([loader, ...loader.querySelectorAll('*')]);
        restore();
      };
      document.addEventListener('wheel', skip, { once: true, passive: true });
      document.addEventListener('touchstart', skip, { once: true, passive: true });
      document.addEventListener('keydown', skip, { once: true });
      window.addEventListener('hashchange', skip, { once: true });
    } else {
      closeLoader();
      if (atHome) start.play();
      else runTravel();
    }
    return () => {
      document.removeEventListener('visibilitychange', runTravel);
      if (pointerMove) hero.removeEventListener('pointermove', pointerMove);
      if (pointerLeave) hero.removeEventListener('pointerleave', pointerLeave);
      cta.removeEventListener('pointerenter', activate);
      cta.removeEventListener('pointerleave', deactivate);
      cta.removeEventListener('focus', activate);
      cta.removeEventListener('blur', deactivate);
    };
  });
  // Every content section gets a short, one-time entrance. Work with small
  // blocks, not whole sections, so long mobile sections remain easy to read.
  const root = document.documentElement;
  const revealed = new Map();
  let panelCtx,
    refreshFrame = 0;
  const reveal = (trigger, targets = trigger, options = {}) => {
    const element = typeof trigger === 'string' ? document.querySelector(trigger) : trigger;
    if (!element || element.getBoundingClientRect().bottom < 0) return;
    const els = gsap.utils.toArray(targets);
    if (!els.length) return;
    const { distance = 22, scale = 1, duration = 0.68, stagger = 0.08, start = 'top 94%' } = options;
    const tween = gsap.fromTo(
      els,
      { opacity: 0.08, y: distance, scale },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration,
        stagger,
        ease: 'power3.out',
        clearProps: 'opacity,transform',
        scrollTrigger: { trigger: element, start, once: true, toggleActions: 'play none none none' },
      },
    );
    els.forEach((el) => revealed.set(el, tween));
    return tween;
  };
  const group = (selector, options) =>
    document.querySelectorAll(selector).forEach((el) => reveal(el, el, options));
  const pageCtx = gsap.context(() => {
    root.classList.add('gsap-sections');
    reveal('.metrics', '.metrics > div', { distance: 15, duration: 0.6, stagger: 0.09 });
    reveal('#about h2');
    reveal('#about > div', '#about p', { distance: 22, stagger: 0.15 });
    reveal('#experience h2');
    group('#experience .row', { distance: 20, duration: 0.62 });
    reveal('#expertise h2');
    reveal('.studio', '.studio', { distance: 22, scale: 0.97, duration: 0.8 });
    group('.focus-list details', { distance: 16, duration: 0.55 });
    const studio = document.querySelector('.studio');
    ScrollTrigger.create({
      trigger: studio,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (self) => studio.classList.toggle('motion-in-view', self.isActive),
    });
    reveal('#skills h2');
    group('#skills .skill-row', { distance: 18, duration: 0.62 });
    reveal('#work h2');
    reveal('#content-strategy', '#content-strategy', { distance: 16, duration: 0.57 });
    reveal('#certification h2');
    reveal('.credential', '.credential', { distance: 21, duration: 0.7 });
    reveal('.outro h2');
    reveal('.outro p', '.outro p', { distance: 18, duration: 0.75 });
    reveal('.footart', '.footart', { distance: 16, scale: 0.89, duration: 0.9 });
    // The footer's existing graphic rotates gently in response to scrolling.
    // The reveal animates the wrapper, so these transforms never compete.
    gsap.fromTo(
      '.footart svg',
      { rotation: -24 },
      {
        rotation: 42,
        ease: 'none',
        transformOrigin: '50% 50%',
        scrollTrigger: { trigger: '#contact', start: 'top bottom', end: 'bottom bottom', scrub: 0.75 },
      },
    );
    reveal('#contact .contact', '#contact .contact', { distance: 17, duration: 0.65 });
    reveal('#contact .bottom', '#contact .bottom', { distance: 12, duration: 0.55 });
  });
  const mountPanel = () => {
    // The inactive panel is hidden. Kill its triggers and re-measure only the
    // active panel after tab changes, without touching the carousel or reports.
    panelCtx?.revert();
    document.querySelectorAll('#campaigns *,#content *').forEach((el) => revealed.delete(el));
    panelCtx = gsap.context(() => {
      if (!document.getElementById('campaigns').hidden) {
        reveal('#platform-scroll', '#platform-scroll', { distance: 12, duration: 0.55 });
        reveal('#campaigns .note', '#campaigns .note', { distance: 10, duration: 0.5 });
        reveal('.showcase', '.showcase', { distance: 24, duration: 0.72 });
      } else {
        reveal('.brand-tools', '.brand-tools', { distance: 12, duration: 0.5 });
        reveal('#brand-window', '#brand-window', { distance: 22, duration: 0.7 });
        reveal('.calendar', '.calendar', { distance: 18, duration: 0.65 });
      }
    });
  };
  const scheduleRefresh = () => {
    if (refreshFrame) cancelAnimationFrame(refreshFrame);
    refreshFrame = requestAnimationFrame(() => {
      refreshFrame = 0;
      ScrollTrigger.refresh();
    });
  };
  mountPanel();
  scheduleRefresh();
  const tabChange = (event) => {
    if (event.target.closest('[data-tab]')) {
      mountPanel();
      scheduleRefresh();
    } else if (event.target.closest('.focus-list summary')) scheduleRefresh();
  };
  document.addEventListener('click', tabChange);
  // A keyboard user can focus a linked control before a reveal is finished.
  // Make its parent immediately readable without changing document layout.
  const showFocus = (event) => {
    revealed.forEach((tween, el) => {
      if (el === event.target || el.contains(event.target)) tween.progress(1);
    });
  };
  document.addEventListener('focusin', showFocus);
  motion.addEventListener('change', (event) => {
    if (event.matches) {
      document.removeEventListener('click', tabChange);
      document.removeEventListener('focusin', showFocus);
      if (refreshFrame) cancelAnimationFrame(refreshFrame);
      panelCtx?.revert();
      pageCtx.revert();
      revealed.clear();
      root.classList.remove('gsap-sections');
      ctx.revert();
      hero.classList.remove('gsap-hero');
      closeLoader();
    }
  });
})();
