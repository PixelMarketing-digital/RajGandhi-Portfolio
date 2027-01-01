const $ = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const menu = $('.menu'),
  nav = $('nav');
function toggle(show) {
  menu.setAttribute('aria-expanded', show);
  nav.classList.toggle('open', show);
}
menu.onclick = () => toggle(!nav.classList.contains('open'));
document.addEventListener('click', (e) => {
  if (!menu.contains(e.target)) toggle(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    toggle(false);
    menu.focus();
  }
});
$('#copy').onclick = async () => {
  const link = $('.contact a');
  try {
    await navigator.clipboard.writeText(link.textContent);
    $('#status').textContent = 'Email copied';
  } catch {
    const r = document.createRange();
    r.selectNodeContents(link);
    const sel = getSelection();
    sel.removeAllRanges();
    sel.addRange(r);
    $('#status').textContent = 'Email selected for copying';
  }
  setTimeout(() => ($('#status').textContent = ''), 2600);
};
const links = all('nav a'),
  sections = links.map((link) => $(link.hash));
let busy = false;
function highlight() {
  let i = sections.reduce(
    (n, s, j) => (s.getBoundingClientRect().top <= window.innerHeight * 0.33 ? j : n),
    0,
  );
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) i = links.length - 1;
  links.forEach((a, j) => {
    a.classList.toggle('current', i === j);
    if (i === j) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  });
  busy = false;
}
addEventListener(
  'scroll',
  () => {
    if (!busy) {
      busy = true;
      requestAnimationFrame(highlight);
    }
  },
  { passive: true },
);
highlight();
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('arrive');
          observer.unobserve(e.target);
        }
      }),
    { threshold: 0.03 },
  );
  all('.reveal').forEach((el) => observer.observe(el));
}

// Keep each illustration paired with its open expertise description.
const areas = all('.focus-list details'),
  scenes = all('.scene');
areas.forEach((area, i) =>
  area.addEventListener('toggle', () => {
    if (!area.open) return;
    areas.forEach((s) => {
      if (s !== area) s.open = false;
    });
    scenes.forEach((s, n) => s.classList.toggle('active', n === i));
  }),
);

// Stop decorative animation when the hero is not on screen.
const hero = document.getElementById('home');
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => hero.classList.toggle('hero-offscreen', !entry.isIntersecting)).observe(hero);
}
