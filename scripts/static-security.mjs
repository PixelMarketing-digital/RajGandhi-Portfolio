import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Static CSP, generated from each build's actual executable scripts. An external
// module needs an integrity attribute to be authorized by a CSP hash.
const sha = content => 'sha256-' + createHash('sha256').update(content).digest('base64');

export function secureStaticBuild({ dir }) {
  const output = fileURLToPath(dir);
  const path = join(output, 'index.html');
  const hashes = new Set();
  let html = readFileSync(path, 'utf8');
  html = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (tag, attrs, code) => {
    const type = attrs.match(/\btype="([^"]+)"/i)?.[1];
    if (type && !['module', 'text/javascript', 'application/javascript'].includes(type)) return tag;
    const src = attrs.match(/\bsrc="([^"]+)"/i)?.[1];
    if (!src) {
      hashes.add(sha(code));
      return tag;
    }
    if (!src.startsWith('/_astro/')) throw new Error('Unexpected external script: ' + src);
    const integrity = sha(readFileSync(join(output, src.slice(1))));
    hashes.add(integrity);
    return '<script' + attrs + ' integrity="' + integrity + '" crossorigin="anonymous">' + code + '</script>';
  });
  if (!hashes.size) throw new Error('No executable script hashes found');
  writeFileSync(path, html);
  const scriptSources = [...hashes].map(hash => "'" + hash + "'").join(' ');
  const csp = [
    "default-src 'none'",
    // Native dynamic imports must be permitted from this static origin.
    "script-src 'self' " + scriptSources,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "media-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
    "form-action 'none'",
    "require-trusted-types-for 'script'",
    "trusted-types 'none'",
  ].join('; ');
  const headers = `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Cross-Origin-Opener-Policy: same-origin
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  Content-Security-Policy: ${csp}

/_astro/*
  Cache-Control: public, max-age=31536000, immutable

/assets/previews/*
  Cache-Control: public, max-age=31536000, immutable

/assets/dashboard-*
  Cache-Control: public, max-age=86400

/robots.txt
  Content-Type: text/plain; charset=utf-8

/sitemap.xml
  Content-Type: application/xml; charset=utf-8

/llms.txt
  Content-Type: text/plain; charset=utf-8

/.well-known/ard.json
  Content-Type: application/ai-catalog+json

/.well-known/ai-catalog.json
  Content-Type: application/ai-catalog+json
`;
  writeFileSync(join(output, '_headers'), headers);
}
