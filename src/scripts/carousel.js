import { gsap } from 'gsap';

export function startCarousel(track, viewport, modal) {
  const $ = (selector) => document.querySelector(selector);
  const slides = [...track.querySelectorAll('.brand-card')];
  const previous = $('#previous-brand');
  const next = $('#next-brand');
  const toggle = $('#motion');
  const position = { value: 0 };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const narrow = matchMedia('(max-width: 740px)');
  let paused = reduced.matches, moving, timer, visible = false, hovered = false;
  let touch, swipedAt = 0, width = 0, current = -1;
  const length = slides.length;
  const mod = (n, d) => ((n % d) + d) % d;
  const delta = (n, p) => mod(n - p + length / 2, length) - length / 2;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const dots = $('#arc-dots');
  const counter = $('#arc-count');
  const dotButtons = slides.map((slide, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'arc-dot';
    button.setAttribute('aria-label', 'Show ' + slide.getAttribute('aria-label'));
    button.addEventListener('click', () => goTo(position.value + delta(i, position.value)));
    dots.appendChild(button);
    slide.setAttribute('aria-roledescription', 'slide');
    return button;
  });

  function select(index) {
    if (current === index) return;
    current = index;
    slides.forEach((slide, i) => {
      const active = i === index;
      slide.classList.toggle('arc-active', active);
      slide.querySelectorAll('button').forEach(btn => btn.tabIndex = active ? 0 : -1);
      slide.setAttribute('aria-hidden', String(!active));
      dotButtons[i].setAttribute('aria-current', String(active));
    });
    counter.textContent = String(index + 1).padStart(2, '0') + ' / ' + String(length).padStart(2, '0');
  }

  function render() {
    if (!width) return;
    slides.forEach((card, i) => {
      const offset = delta(i, position.value);
      const distance = Math.abs(offset);
      const angle = offset * (narrow.matches ? 0.43 : 0.61);
      const x = Math.sin(angle) * width * (narrow.matches ? 2.36 : 1.69);
      const z = -(1 - Math.cos(angle)) * width * 1.8;
      const y = Math.min(distance * distance * (narrow.matches ? 11 : 24), narrow.matches ? 30 : 70);
      const yaw = clamp(angle * 180 / Math.PI * 0.74, -65, 65);
      const roll = clamp(offset * (narrow.matches ? 2.7 : 4.5), -10, 10);
      const far = clamp((2.22 - distance) / 0.38, 0, 1);
      card.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,${z.toFixed(2)}px) rotateY(${yaw.toFixed(2)}deg) rotateZ(${roll.toFixed(2)}deg)`;
      card.style.opacity = String(far * (1 - Math.min(distance, 1.5) * 0.045));
      card.style.zIndex = String(Math.round(100 - distance * 25));
      card.style.visibility = far === 0 ? 'hidden' : 'visible';
    });
    select(mod(Math.round(position.value), length));
  }

  function resize() {
    if (!track.clientWidth) return;
    width = slides[0].offsetWidth;
    const height = Math.max(...slides.map(card => card.offsetHeight));
    track.style.height = Math.ceil(height + (narrow.matches ? 60 : 88)) + 'px';
    render();
  }

  function updateLabel() {
    const title = paused ? 'Play carousel' : 'Pause carousel';
    toggle.setAttribute('aria-label', title);
    toggle.title = title;
    toggle.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="' +
      (paused ? 'M7 4v16l13-8Z' : 'M6 5h4v14H6zM14 5h4v14h-4z') + '"/></svg>';
  }

  function schedule() {
    clearTimeout(timer);
    if (paused || !visible || document.hidden || modal.open || hovered || touch || moving ||
        track.querySelector(':focus-visible') || dots.querySelector(':focus-visible')) return;
    timer = setTimeout(() => goTo(Math.round(position.value) + 1, true), 2800);
  }

  function goTo(target, auto = false) {
    clearTimeout(timer);
    moving?.kill();
    moving = undefined;
    if (reduced.matches || Math.abs(target - position.value) < 0.001) {
      position.value = target;
      render();
      schedule();
      return;
    }
    moving = gsap.to(position, {
      value: target,
      duration: auto ? 1.65 : 0.85,
      ease: 'power2.inOut',
      onUpdate: render,
      onComplete: () => {
        position.value = mod(Math.round(position.value), length);
        moving = undefined;
        render();
        schedule();
      },
    });
  }

  previous.onclick = () => goTo(Math.round(position.value) - 1);
  next.onclick = () => goTo(Math.round(position.value) + 1);
  toggle.onclick = () => { paused = !paused; updateLabel(); schedule(); };
  reduced.addEventListener('change', () => {
    paused = reduced.matches;
    if (paused && moving) {
      moving.kill();
      moving = undefined;
      position.value = Math.round(position.value);
      render();
    }
    updateLabel();
    schedule();
  });

  viewport.addEventListener('pointerenter', e => {
    if (e.pointerType === 'mouse' && finePointer.matches) { hovered = true; schedule(); }
  });
  viewport.addEventListener('pointerleave', () => { hovered = false; schedule(); });
  viewport.addEventListener('touchstart', e => {
    touch = e.touches[0]; schedule();
  }, { passive: true });
  viewport.addEventListener('touchend', e => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.clientX;
    const dy = e.changedTouches[0].clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      swipedAt = performance.now();
      goTo(Math.round(position.value) + (dx < 0 ? 1 : -1));
    }
    schedule();
  }, { passive: true });
  viewport.addEventListener('touchcancel', () => { touch = null; schedule(); }, { passive: true });
  viewport.addEventListener('wheel', e => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 4) return;
    e.preventDefault();
    if (!moving) goTo(Math.round(position.value) + (e.deltaX > 0 ? 1 : -1));
  }, { passive: false });

  // A side card is selectable as a whole; only the foreground card opens media.
  track.addEventListener('click', e => {
    if (performance.now() - swipedAt < 450 && swipedAt !== 0) {
      e.stopImmediatePropagation(); e.preventDefault(); return;
    }
    const card = e.target.closest('.brand-card');
    const index = slides.indexOf(card);
    if (index < 0 || index === current) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    goTo(position.value + delta(index, position.value));
  }, true);
  const onKey = e => {
    if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    goTo(Math.round(position.value) + (e.key === 'ArrowRight' ? 1 : -1));
  };
  viewport.addEventListener('keydown', onKey);
  dots.addEventListener('keydown', onKey);
  [track, dots].forEach(node => {
    node.addEventListener('focusin', schedule);
    node.addEventListener('focusout', () => requestAnimationFrame(schedule));
  });
  document.addEventListener('visibilitychange', schedule);
  new MutationObserver(schedule).observe(modal, { attributes: true, attributeFilter: ['open'] });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting; schedule();
  }, { threshold: 0.2 }).observe(viewport);
  const observer = new ResizeObserver(resize);
  observer.observe(viewport);
  observer.observe(slides[0]);
  updateLabel();
  resize();
}
