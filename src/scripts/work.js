import { startCarousel } from './carousel.js';

const $ = (selector) => document.querySelector(selector);
const clone = (id) => document.getElementById(id).content.cloneNode(true);
const options = $('#platform-options');
const sectors = $('#sectors');
const report = $('#report');
const tabs = document.querySelectorAll('[data-tab]');
const track = $('#creative');
const modal = $('dialog');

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
  report.replaceChildren(clone('report-' + key));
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
    openMedia(title, img.cloneNode());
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

tabs.forEach((button) =>
  button.addEventListener('click', () => {
    selectButton(button);
    tabs.forEach((tab) => {
      document.getElementById(tab.dataset.tab).hidden = tab !== button;
    });
    if (button.dataset.tab === 'content' && !track.children.length) {
      track.append(clone('brand-cards'));
      startCarousel(track, $('#brand-window'), modal);
    }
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
