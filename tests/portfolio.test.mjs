import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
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
  assert.ok(html.includes('href="/' + cv + '"'));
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

test('preload and hero choose the same portrait at each viewport width', () => {
  const preload = html.match(/<link rel="preload" as="image"[^>]*>/)[0];
  const image = html.match(/<img class="portrait"[^>]*>/)[0];
  const sources = image.match(/srcset="([^"]+)"/)[1];
  assert.ok(preload.includes('imagesrcset="' + sources + '"'));
  assert.ok(preload.includes('imagesizes="' + image.match(/sizes="([^"]+)"/)[1] + '"'));
  assert.ok(preload.includes('fetchpriority="high"'));
  for (const source of sources.split(', ')) file(source.split(' ')[0].slice(1));
});

test('old addresses keep their paths and campaign parameters on the canonical host', async () => {
  const { default: redirect } = await import('../legacy-redirect.js');
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)[1];
  for (const path of ['/', '/?utm_source=linkedin', '/assets/Raj-Gandhi-CV.pdf', '//example.org']) {
    const response = redirect.fetch(new Request('https://rajgandhi-portfolio.rajgandhi-portfolio.workers.dev' + path));
    assert.equal(response.status, 301);
    assert.equal(response.headers.get('location'), canonical.slice(0, -1) + path);
  }
});

test('portfolio presents the updated profile, expertise, and project order', () => {
  const section = id => html.split('id="' + id + '"')[1].split('</section>')[0];
  assert.equal(section('about').match(/<p>/g)?.length, 4);
  assert.ok(section('about').includes('meaningful business growth'));
  assert.equal(section('experience').match(/class="row"/g)?.length, 2);
  assert.doesNotMatch(section('experience'), /Freelance/);
  assert.equal(section('expertise').match(/<details /g)?.length, 5);
  assert.equal(section('expertise').match(/class="scene(?: active)?"/g)?.length, 5);
  for (const label of ['Paid Media &amp; Lead Generation', 'Tracking &amp; Performance',
    'Creative &amp; Content Strategy', 'CRM &amp; Marketing Automation', 'App Marketing &amp; ASO']) {
    assert.ok(section('expertise').includes(label), label);
  }
  assert.ok(section('work').includes('<h2>Projects</h2>'));
  assert.ok(html.indexOf('id="work"') < html.indexOf('id="skills"'));
  assert.ok(html.indexOf('href="#work"') < html.indexOf('href="#skills"'));
  assert.deepEqual(platforms.find(p => p.id === 'apple').reports.map(r => r.id), ['installs']);
  assert.match(html.split('id="contact"')[1], /Let’s Start a\s*<br\s*\/?>(?:\s|&nbsp;)*Conversation/);
});
