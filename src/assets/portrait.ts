import { getImage } from 'astro:assets';
import photo from './raj-color.webp';

// Use the visible image width inside the hero's object-fit container.
export const sizes = '(max-width: 740px) min(63vw, 317px), (max-width: 900px) 40vw, min(35.5vw, 550px)';
export const portrait = await getImage({
  src: photo,
  widths: [320, 400, 480, 520, 576, 640, 720, 850],
  sizes,
  quality: 81,
  format: 'webp',
});
