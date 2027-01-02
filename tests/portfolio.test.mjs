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
    if (ref.startsWith('/')) file(ref.slice(1).split(/[?#]/)[0]);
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
      assert.ok(template.includes('/' + (report.image ?? 'assets/dashboard-' + key + '.svg') + '?v='), key);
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
  assert.equal(section('about').match(/<p>/g)?.length, 3);
  assert.ok(section('about').includes('stop, click and take action'));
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

test('search engines and AI discovery receive valid static files instead of HTML', () => {
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)[1];
  assert.match(readFileSync('dist/robots.txt', 'utf8'), /^User-agent: \*\s+Allow: \//);
  assert.ok(readFileSync('dist/robots.txt', 'utf8').includes('Sitemap: ' + canonical + 'sitemap.xml'));
  assert.ok(readFileSync('dist/sitemap.xml', 'utf8').includes('<loc>' + canonical + '</loc>'));
  const llms = readFileSync('dist/llms.txt', 'utf8');
  assert.match(llms, /^# Raj Gandhi/);
  for (const [, id] of llms.matchAll(/pages\.dev\/#([\w-]+)/g))
    assert.ok(html.includes('id="' + id + '"'), id);
  const ard = readFileSync('dist/.well-known/ard.json', 'utf8');
  assert.equal(ard, readFileSync('dist/.well-known/ai-catalog.json', 'utf8'));
  assert.deepEqual(JSON.parse(ard).entries, []);
  assert.match(readFileSync('dist/404.html', 'utf8'), /Page not found/);
});

test('production security policy authorizes exact build scripts with integrity hashes', async () => {
  const { createHash } = await import('node:crypto');
  const headers = readFileSync('dist/_headers', 'utf8');
  assert.match(headers, /X-Frame-Options: DENY/);
  assert.match(headers, /Strict-Transport-Security: max-age=31536000/);
  assert.match(headers, /Cross-Origin-Opener-Policy: same-origin/);
  const csp = headers.match(/Content-Security-Policy: ([^\n]+)/)[1];
  assert.match(csp, /require-trusted-types-for 'script'/);
  assert.match(csp, /frame-ancestors 'none'/);
  const scriptPolicy = csp.match(/script-src ([^;]+)/)[1];
  assert.match(scriptPolicy, /'self'/);
  assert.doesNotMatch(scriptPolicy, /unsafe-inline|unsafe-eval/);
  for (const [, attrs, code] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    const type = attrs.match(/\btype="([^"]+)"/)?.[1];
    if (type && !['module', 'text/javascript', 'application/javascript'].includes(type)) continue;
    const src = attrs.match(/\bsrc="([^"]+)"/)?.[1];
    const hash = 'sha256-' + createHash('sha256').update(src ? readFileSync('dist' + src) : code).digest('base64');
    assert.ok(scriptPolicy.includes("'" + hash + "'"));
    if (src) assert.ok(attrs.includes('integrity="' + hash + '"'));
  }
});


test('brand cards use fingerprinted thumbnails while previews retain original images', () => {
  const template = html.split('<template id="brand-cards">')[1].split('</template>')[0];
  const thumbs = new Set([...template.matchAll(/src="(\/assets\/previews\/[^"]+\.webp)"/g)].map(match => match[1]));
  assert.equal(thumbs.size, new Set(brands.flatMap(({ logo, items }) => [logo, ...items.map(([asset, , duration]) => asset + (duration ? '-poster' : ''))])).size);
  let originalBytes = 0, thumbnailBytes = 0;
  for (const { items } of brands) {
    for (const [asset, , duration] of items) {
      const name = asset + (duration ? '-poster' : '');
      const original = '/assets/' + name + '.webp';
      assert.ok(template.includes('data-original="' + original + '"'), name);
      const thumb = [...thumbs].find(path => path.startsWith('/assets/previews/' + name + '.'));
      assert.match(thumb, /\.[a-f0-9]{12}\.webp$/);
      originalBytes += statSync('dist' + original).size;
      thumbnailBytes += statSync('dist' + thumb).size;
    }
  }
  assert.ok(thumbnailBytes < originalBytes * 0.35, 'Thumbnail payload should be substantially smaller');
  assert.doesNotMatch(template, /<video\b/);
  const headers = readFileSync('dist/_headers', 'utf8');
  assert.match(headers, /\/assets\/previews\/\*\s+Cache-Control: public, max-age=31536000, immutable/);
  assert.match(headers, /\/assets\/dashboard-\*\s+Cache-Control: public, max-age=86400/);
});

test('content calendar previews the final linked workbook without an external embed', () => {
  const calendar = html.split('id="content-calendar"')[1].split('</section>')[0];
  assert.ok(calendar.includes('href="https://drive.google.com/file/d/1kaJga9IdxB2msiCtRTXmaJnqmw9K_NRn/view?usp=drivesdk"'));
  assert.match(calendar, /Open full calendar/);
  assert.equal(calendar.match(/<tr>/g)?.length, 13);
  assert.match(calendar, /First coffee of the year/);
  assert.match(calendar, /January favourites/);
  assert.doesNotMatch(calendar, /<iframe|Download CSV|Sample content calendar/);
  assert.doesNotMatch(html, /A two-week sample plan|id="calendar-preview"/);
});
