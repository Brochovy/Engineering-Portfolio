import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';

execFileSync(process.execPath, ['src/build.js', '--check'], { stdio: 'inherit' });
const read = path => readFileSync(path, 'utf8');
const pages = JSON.parse(read('src/generated.json'));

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
  for (const [, ref] of html.matchAll(/\b(?:href|src|poster|data-fallback)="([^"]+)"/g)) checkLink(path, ref);
  for (const [, list] of html.matchAll(/\bsrcset="([^"]+)"/g)) {
    for (const item of list.split(',')) checkLink(path, item.trim().split(/\s+/)[0]);
  }
}
for (const [, ref] of read('assets/site.css').matchAll(/url\(['"]?([^'")]+)['"]?\)/g)) {
  checkLink('/assets/site.css', ref);
}
for (const [, ref] of read('assets/model.js').matchAll(/import\(['"]([^'"]+)['"]\)/g)) {
  checkLink('/assets/model.js', ref);
}
for (const file of ['README.md', '.github/MAINTENANCE.md']) {
  for (const [, ref] of read(file).matchAll(/\]\(([^)]+)\)/g)) checkLink('/' + file, ref);
}
for (const [, path] of routes.get('/').matchAll(/<a href="([^"]+)" class="card\b/g)) {
  assert.ok(readme.includes(origin + path), `Update the README gallery for ${path}`);
}
console.log(`Verified ${pages.length} generated pages, local links and the README gallery.`);
