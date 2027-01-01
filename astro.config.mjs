import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';

// Keep the large interview in smaller Git files and serve one original MP4.
const interview = 'public/assets/mehta-interview.mp4';
if (!existsSync(interview)) {
  const parts = [1, 2, 3].map((i) => readFileSync(`media/mehta-interview-${i}.part`));
  writeFileSync(interview, Buffer.concat(parts), { flag: 'wx' });
}

export default defineConfig({
  output: 'static',
  build: { inlineStylesheets: 'always' },
  devToolbar: { enabled: false },
});
