import { warmImage, queueImages, adoptDashboard, mayWarmAll } from './project-assets.js';

const $ = (selector) => document.querySelector(selector);
const clone = (id) => document.getElementById(id).content.cloneNode(true);
const options = $('#platform-options');
const sectors = $('#sectors');
const report = $('#report');
const tabs = document.querySelectorAll('[data-tab]');
const track = $('#creative');
const modal = $('dialog');
const work = $('#work');
const brandTemplate = $('#brand-cards');
const viewport = $('#brand-window');
const reportTemplates = [...document.querySelectorAll('template[id^="report-"]')];
const dashboardSources = reportTemplates.map(template => template.content.querySelector('.shot img').getAttribute('src'));
const brandCards = [...brandTemplate.content.querySelectorAll('.brand-card')];
const imagesIn = card => [...card.querySelectorAll('img')].map(img => img.getAttribute('src'));
// Center, right, left, then the remaining cards.
const brandSources = [0, 1, brandCards.length - 1, ...brandCards.map((_, i) => i).slice(2, -1)]
  .flatMap(index => imagesIn(brandCards[index]));
let carouselModule;
function loadCarouselModule() {
  if (!carouselModule) carouselModule = import('./carousel.js').catch(error => {
    carouselModule = undefined;
    throw error;
  });
  return carouselModule;
}

function warmReport(key) {
  const template = document.getElementById('report-' + key);
  if (template) warmImage(template.content.querySelector('.shot img').getAttribute('src'), 'high');
}

let warmed = false;
function warmProjects() {
  if (warmed || !mayWarmAll()) return;
  warmed = true;
  // Interleave priority assets, then warm the rest with a small request queue.
  const firstPerPlatform = [...options.querySelectorAll('.platform-choice')].map(({ dataset }) => {
    const first = document.getElementById('industries-' + dataset.platform).content.querySelector('button');
    return document.getElementById('report-' + first.dataset.report).content.querySelector('.shot img').getAttribute('src');
  });
  queueImages([...firstPerPlatform, ...imagesIn(brandCards[0]), ...dashboardSources, ...brandSources]);
  loadCarouselModule().catch(() => { /* Retry if the visitor opens the carousel. */ });
}

let near = false, interacted = Boolean(location.hash && !/^(#top|#home)$/.test(location.hash));
const warmWhenNear = () => { if (near && interacted) warmProjects(); };
new IntersectionObserver(entries => {
  near = entries[0].isIntersecting;
  warmWhenNear();
}, { rootMargin: '1400px 0px' }).observe(work);
for (const event of ['scroll', 'pointerdown', 'keydown', 'touchstart']) {
  window.addEventListener(event, () => { interacted = true; warmWhenNear(); }, { passive: true, once: true });
}
// Navigation intent covers a direct jump to Projects and clicks made before the observer fires.
for (const event of ['pointerover', 'focusin', 'click']) {
  document.addEventListener(event, e => {
    if (e.target.closest('a[href="#work"], a[href="#content-strategy"]')) warmProjects();
    const sector = e.target.closest('.sector');
    if (sector) warmReport(sector.dataset.report);
    const platform = e.target.closest('.platform-choice');
    if (platform) {
      const industries = document.getElementById('industries-' + platform.dataset.platform).content;
      warmReport(industries.querySelector('button').dataset.report);
    }
    if (e.target.closest('[data-tab="content"]')) {
      if (mayWarmAll()) queueImages(brandSources);
      loadCarouselModule().catch(() => {});
    }
  }, { passive: true, capture: true });
}

function restart(element, name) {
  element.classList.remove(name);
  void element.offsetWidth;
  element.classList.add(name);
}

function selectButton(button) {
  button.parentElement.querySelectorAll('button').forEach((other) => {
    other.setAttribute('aria-pressed', String(other === button));
  });
}

function updateIndicator() {
  const active = options.querySelector('[aria-pressed="true"]');
  if (!active || !options.clientWidth) return;
  options.style.setProperty('--indicator-x', active.offsetLeft + 'px');
  options.style.setProperty('--indicator-w', String(active.offsetWidth));
}

function showReport(button) {
  selectButton(button);
  const { period, report: key } = button.dataset;
  $('#campaigns .note').textContent = period
    ? 'Reported campaign results · ' + period
    : 'Demo dashboard with illustrative figures. Compares two 30-day periods.';
  report.classList.toggle('actual-case', Boolean(period));
  const nextReport = clone('report-' + key);
  adoptDashboard(nextReport.querySelector('.shot img'));
  report.replaceChildren(nextReport);
  restart(report, 'report-arrival');
}

sectors.addEventListener('click', (event) => {
  const button = event.target.closest('.sector');
  if (button) showReport(button);
});
options.addEventListener('click', (event) => {
  const button = event.target.closest('.platform-choice');
  if (!button) return;
  selectButton(button);
  updateIndicator();
  const scroller = $('#platform-scroll');
  const left = button.offsetLeft;
  if (
    left < scroller.scrollLeft ||
    left + button.offsetWidth > scroller.scrollLeft + scroller.clientWidth
  ) {
    scroller.scrollTo({
      left: left - 12,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }
  sectors.replaceChildren(clone('industries-' + button.dataset.platform));
  restart(sectors, 'industries');
  showReport(sectors.querySelector('button'));
});
new ResizeObserver(updateIndicator).observe(options);
updateIndicator();

function openMedia(title, content) {
  $('#modalTitle').textContent = title;
  $('#media').replaceChildren(content);
  modal.showModal();
  modal.scrollTop = 0;
}
$('#close').onclick = () => modal.close();
modal.addEventListener('close', () => $('#media').replaceChildren());
modal.addEventListener('click', (event) => {
  if (event.target !== modal) return;
  const { left, right, top, bottom } = modal.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom)
    modal.close();
});
track.addEventListener('click', (event) => {
  const tile = event.target.closest('.tile');
  if (!tile) return;
  const brand = tile.closest('article').getAttribute('aria-label');
  const img = tile.querySelector('img');
  const title = brand + ' · ' + img.alt;
  if (!tile.dataset.video) {
    const original = img.cloneNode();
    original.src = img.dataset.original || img.src;
    original.fetchPriority = 'high';
    openMedia(title, original);
    return;
  }
  const video = document.createElement('video');
  video.setAttribute('aria-label', img.alt);
  Object.assign(video, {
    poster: img.src,
    muted: true,
    playsInline: true,
    autoplay: true,
    controls: true,
    loop: true,
    src: tile.dataset.video,
  });
  openMedia(title, video);
});
$('#preview').onclick = () => openMedia('Sample content calendar', clone('calendar-preview'));

function openCarousel() {
  if (track.children.length) return;
  // The cards are mounted immediately. Animation setup never gates the artwork.
  track.classList.add('arc-preparing');
  track.append(clone('brand-cards'));
  for (const [index, card] of [...track.children].entries()) {
    card.setAttribute('aria-hidden', String(index !== 0));
    card.querySelectorAll('button').forEach(button => button.tabIndex = index === 0 ? 0 : -1);
  }
  viewport.setAttribute('aria-busy', 'true');
  loadCarouselModule().then(({ startCarousel }) => {
    startCarousel(track, viewport, modal);
  }).catch(error => {
    console.warn('Carousel animation unavailable', error);
    track.classList.remove('arc-preparing');
    track.classList.add('arc-fallback');
    for (const card of track.children) {
      card.removeAttribute('aria-hidden');
      card.querySelectorAll('button').forEach(button => button.tabIndex = 0);
    }
    for (const control of document.querySelectorAll('#previous-brand, #next-brand, #motion, .arc-navigation')) control.hidden = true;
  }).finally(() => viewport.removeAttribute('aria-busy'));
}
tabs.forEach((button) =>
  button.addEventListener('click', () => {
    selectButton(button);
    tabs.forEach((tab) => {
      document.getElementById(tab.dataset.tab).hidden = tab !== button;
    });
    if (button.dataset.tab === 'content') openCarousel();
    if (button.dataset.tab === 'campaigns') updateIndicator();
  }),
);

function selectContent() {
  if (location.hash === '#content-strategy') {
    $('[data-tab="content"]').click();
    $('#content-strategy').scrollIntoView({ behavior: 'instant' });
  }
}
addEventListener('hashchange', selectContent);
selectContent();
