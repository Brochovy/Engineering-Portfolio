// Rebuild in isolation so checking a stale page never overwrites a local edit.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const read = path => readFileSync(path, 'utf8');
const manifest = 'src/generated.json';
const pages = JSON.parse(read(manifest));
const temp = mkdtempSync(join(tmpdir(), 'portfolio-'));
try {
  for (const path of ['src', 'assets', 'CNAME']) {
    cpSync(path, join(temp, path), { recursive: true });
  }
  execFileSync(process.execPath, ['src/build.js'], { cwd: temp, stdio: 'inherit' });
  for (const file of [manifest, ...pages, 'robots.txt', 'sitemap.xml']) {
    assert.equal(read(file), read(join(temp, file)), `Stale ${file}. Run npm run build.`);
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}

const origin = 'https://' + read('CNAME').trim();
const routes = new Map(pages.map(file => ['/' + file.replace(/index\.html$/, ''), read(file)]));
function checkLink(from, ref) {
  const url = new URL(ref, origin + from);
  if (url.origin !== origin) return;
  const path = decodeURIComponent(url.pathname);
  // GitHub can display a source directory without an index.html.
  if (from.endsWith('.md') && !ref.startsWith('https:') && path.endsWith('/')) {
    assert.ok(existsSync('.' + path) && statSync('.' + path).isDirectory(), `Missing directory ${ref}`);
    return;
  }
  const file = '.' + path + (path.endsWith('/') ? 'index.html' : '');
  assert.ok(existsSync(file) && statSync(file).isFile(), `${from} links to missing ${ref}`);
  if (url.hash && routes.has(path)) {
    const id = decodeURIComponent(url.hash.slice(1));
    assert.ok(routes.get(path).includes(`id="${id}"`), `${from} links to missing ${ref}`);
  }
}

// The generator emits double-quoted attributes and comma-separated srcsets.
const readme = read('README.md');
for (const [path, html] of [...routes, ['/README.md', readme]]) {
  for (const [, ref] of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) checkLink(path, ref);
  for (const [, list] of html.matchAll(/\bsrcset="([^"]+)"/g)) {
    for (const item of list.split(',')) checkLink(path, item.trim().split(/\s+/)[0]);
  }
}
for (const file of ['README.md', '.github/MAINTENANCE.md']) {
  for (const [, ref] of read(file).matchAll(/\]\(([^)]+)\)/g)) checkLink('/' + file, ref);
}
for (const path of [...routes.keys()].filter(p => /^\/projects\/[^/]+\/$/.test(p)).slice(0, 4)) {
  assert.ok(readme.includes(origin + path), `Update the README gallery for ${path}`);
}
console.log(`Verified ${pages.length} generated pages, local links and the README gallery.`);
