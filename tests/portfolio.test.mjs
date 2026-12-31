import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import platforms from '../src/data/platforms.json' with { type: 'json' };
import { brands } from '../src/data/brands.js';

const html = readFileSync('dist/index.html', 'utf8');
const file = path => assert.ok(statSync('dist/' + path).size > 0, path);

test('the built page has working section, script, stylesheet and media references', () => {
  for (const [, ref] of html.matchAll(/(?:href|src|data-video)="([^"]+)"/g)) {
    if (ref.startsWith('#')) assert.ok(html.includes('id="' + ref.slice(1) + '"'), ref);
    if (ref.startsWith('/')) file(ref.slice(1));
  }
  for (const id of ['home','about','experience','expertise','skills','work','certification','contact']) {
    assert.ok(html.includes('id="' + id + '"'), id);
  }
  const cv = 'assets/Raj-Gandhi-CV.pdf';
  assert.equal(html.includes('href="/' + cv + '"'), existsSync('public/' + cv));
  file('assets/content-calendar.csv');
});

test('all campaigns have four KPIs and a non-interactive dashboard', () => {
  for (const platform of platforms) {
    for (const report of platform.reports) {
      const key = platform.id + '-' + report.id;
      const template = html.split('<template id="report-' + key + '">')[1]?.split('</template>')[0];
      assert.ok(template, key);
      assert.equal(template.match(/<b>/g)?.length, 4, key);
      assert.ok(template.includes('/' + (report.image ?? 'assets/dashboard-' + key + '.svg')), key);
      assert.equal(template.includes('· Demo'), !report.kpis, key);
      assert.doesNotMatch(template, /<button|class="zoom"/);
      for (const [amount] of report.kpis ?? []) assert.ok(template.includes(amount), key);
    }
  }
});

test('each creative has its matching poster or image and local video when applicable', () => {
  for (const {items} of brands) {
    for (const [asset, , duration] of items) {
      assert.ok(html.includes('/assets/' + asset + (duration ? '-poster' : '') + '.webp'), asset);
      if (duration) assert.ok(html.includes('data-video="/assets/' + asset + '.mp4"'), asset);
    }
  }
});
