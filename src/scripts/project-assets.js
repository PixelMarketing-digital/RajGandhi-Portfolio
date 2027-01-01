// Anticipate the next interaction without competing with the hero's first paint.
const cache = new Map();
const queued = new Set();
const priorityQueue = [];
let background = 0;

export function warmImage(src, priority = 'low') {
  if (!src) return;
  let record = cache.get(src);
  if (record) {
    if (priority === 'high') record.image.fetchPriority = priority;
    return record;
  }
  const image = new Image();
  image.decoding = 'async';
  image.fetchPriority = priority;
  const ready = new Promise(resolve => {
    image.onload = () => {
      image.decode().catch(() => {}).finally(resolve);
    };
    image.onerror = () => {
      cache.delete(src);
      resolve();
    };
  });
  record = { image, ready };
  cache.set(src, record);
  image.src = src;
  return record;
}

function pump() {
  while (background < 3 && priorityQueue.length) {
    const src = priorityQueue.shift();
    queued.delete(src);
    if (cache.has(src)) continue;
    background++;
    warmImage(src).ready.finally(() => { background--; pump(); });
  }
}

export function queueImages(sources) {
  for (const src of sources) {
    if (!src || cache.has(src) || queued.has(src)) continue;
    queued.add(src);
    priorityQueue.push(src);
  }
  pump();
}

// Reuse the actual preloaded dashboard image, even if its fetch is in progress.
export function adoptDashboard(image) {
  const pageImage = warmImage(image.getAttribute('src'), 'high').image;
  for (const { name, value } of image.attributes) {
    if (name !== 'src') pageImage.setAttribute(name, value);
  }
  image.replaceWith(pageImage);
}

export function mayWarmAll() {
  const connection = navigator.connection;
  return !connection?.saveData && !/^(slow-2g|2g)$/.test(connection?.effectiveType || '');
}
