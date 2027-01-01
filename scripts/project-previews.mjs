import { createHash } from 'node:crypto';
import { mkdirSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { brands } from '../src/data/brands.js';

// Reuse Astro's installed Sharp image service. Originals stay untouched.
const sharp = createRequire(import.meta.resolve('astro/package.json'))('sharp');
const width = 480;
const quality = 80;
const root = join(process.cwd(), 'public');
const original = asset => join(root, 'assets', asset + '.webp');

export function previewPath(asset) {
  const hash = createHash('sha256').update(readFileSync(original(asset)))
    .update(`webp-${width}-${quality}-v1`).digest('hex').slice(0, 12);
  return `/assets/previews/${asset}.${hash}.webp`;
}

// A changed screenshot gets a fresh browser cache key without changing the original filename.
export function dashboardPath(asset) {
  const hash = createHash('sha256').update(readFileSync(join(root, asset))).digest('hex').slice(0, 12);
  return `/${asset}?v=${hash}`;
}

export async function prepareProjectPreviews() {
  const assets = new Set(brands.flatMap(brand => [
    brand.logo,
    ...brand.items.map(([asset, , duration]) => asset + (duration ? '-poster' : '')),
  ]));
  mkdirSync(join(root, 'assets/previews'), { recursive: true });
  await Promise.all([...assets].map(async asset => {
    const target = join(root, previewPath(asset).slice(1));
    if (!existsSync(target)) {
      await sharp(original(asset)).resize({ width, withoutEnlargement: true })
        .webp({ quality }).toFile(target);
    }
  }));
}
