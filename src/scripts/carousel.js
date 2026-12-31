export function startCarousel(track, viewport, modal) {
  const $ = (selector) => document.querySelector(selector);
  const toggle = $('#motion'),
    reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduced.matches,
    visible = false,
    hovering = false,
    auto,
    manual,
    touch;
  const edge = 'translateX(-100%)',
    home = 'translateX(0)';
  function sync() {
    if (!auto) return;
    if (
      paused ||
      !visible ||
      document.hidden ||
      modal.open ||
      hovering ||
      touch ||
      track.querySelector(':focus-visible')
    )
      auto.pause();
    else auto.play();
  }
  function label() {
    const title = paused ? 'Play carousel' : 'Pause carousel';
    toggle.setAttribute('aria-label', title);
    toggle.title = title;
    toggle.innerHTML =
      '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="' +
      (paused ? 'M7 4v16l13-8Z' : 'M6 5h4v14H6zM14 5h4v14h-4z') +
      '"/></svg>';
  }
  function rotate() {
    for (const slide of track.children)
      for (const btn of slide.querySelectorAll('button'))
        btn.tabIndex = slide === track.firstElementChild ? 0 : -1;
    auto = track.animate(
      [
        { transform: home },
        { transform: home, offset: 0.39, easing: 'cubic-bezier(.27,.06,.73,.94)' },
        { transform: edge },
      ],
      { duration: 10000, fill: 'both' },
    );
    auto.onfinish = () => {
      auto.cancel();
      track.append(track.firstElementChild);
      rotate();
    };
    sync();
  }
  function move(direction) {
    if (manual) return;
    const fraction = Math.min(
      1,
      Math.max(0, -new DOMMatrix(getComputedStyle(track).transform).m41 / track.offsetWidth),
    );
    auto.onfinish = null;
    auto.cancel();
    auto = null;
    const backwards = direction < 0 && fraction < 0.025;
    if (backwards) track.prepend(track.lastElementChild);
    manual = track.animate(
      [
        { transform: backwards ? edge : 'translateX(' + -fraction * 100 + '%)' },
        { transform: direction > 0 ? edge : home },
      ],
      { duration: reduced.matches ? 0 : 480, easing: 'cubic-bezier(.2,.72,.24,1)', fill: 'both' },
    );
    manual.onfinish = () => {
      if (direction > 0) track.append(track.firstElementChild);
      manual.cancel();
      manual = null;
      rotate();
    };
  }
  $('#previous-brand').onclick = () => move(-1);
  $('#next-brand').onclick = () => move(1);
  toggle.onclick = () => {
    paused = !paused;
    label();
    sync();
    if (paused && auto && auto.currentTime > 3900) move(auto.currentTime > 6950 ? 1 : -1);
  };
  reduced.addEventListener('change', () => {
    paused = reduced.matches;
    label();
    sync();
  });
  viewport.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') {
      const next = !!e.target.closest('.tile');
      if (next !== hovering) {
        hovering = next;
        sync();
      }
    }
  });
  viewport.addEventListener('pointerleave', () => {
    hovering = false;
    sync();
  });
  viewport.addEventListener(
    'touchstart',
    (e) => {
      touch = e.touches[0];
      sync();
    },
    { passive: true },
  );
  viewport.addEventListener(
    'touchend',
    (e) => {
      if (!touch) return;
      const dx = e.changedTouches[0].clientX - touch.clientX,
        dy = e.changedTouches[0].clientY - touch.clientY;
      touch = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1);
      sync();
    },
    { passive: true },
  );
  viewport.addEventListener('touchcancel', () => {
    touch = null;
    sync();
  });
  track.addEventListener('focusin', (e) => {
    if (e.target.matches(':focus-visible') && auto) {
      auto.currentTime = 0;
      sync();
    }
  });
  track.addEventListener('focusout', () => requestAnimationFrame(sync));
  document.addEventListener('visibilitychange', sync);
  new MutationObserver(sync).observe(modal, { attributes: true, attributeFilter: ['open'] });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(viewport);
  label();
  rotate();
}
