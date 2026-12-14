// Save Sanskruti's public Next.js export, including its three project routes.
// The generated folder can be hosted at the root of any static web server.
import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { createHash } from 'node:crypto';

const origin = 'https://sanskruti-sawant-portfolio.humanelark1024.chatgpt.site';
const routes = ['/', '/projects/repoatlas/', '/projects/agronova/', '/projects/syncup/'];
const assets = new Set([
  '/lily-butterfly.webp', '/lily-petals.svg', '/lilies.webp',
  '/grain.svg', '/botanical-plates.webp', '/blossom.webp',
  '/fields.webp', '/prediction.png', '/syncup.webp',
  '/Sanskruti-Sawant-Resume.pdf', '/icon.svg',
]);
const output = 'dist';
const manifest = {};
const hash = data => createHash('sha256').update(data).digest('hex');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function download(path) {
  if (new URL(path, origin).origin !== origin) throw Error('Unexpected origin');
  for (let i = 0; i < 3; i++) {
    try {
      const response = await fetch(origin + path, {
        redirect: 'manual', signal: AbortSignal.timeout(30000),
      });
      if ([301,302,307,308].includes(response.status)) {
        const target = new URL(response.headers.get('location'), origin + path);
        if (target.origin !== origin || target.pathname.replace(/\/$/, '') !== path.replace(/\/$/, '')) {
          throw Error('Unexpected redirect for ' + path);
        }
        path = target.pathname;
        continue;
      }
      if (!response.ok) throw Error(path + ' returned ' + response.status);
      const data = Buffer.from(await response.arrayBuffer());
      if (!data.length || data.length > 10_000_000) throw Error('Invalid file size at ' + path);
      if (!routes.includes(path) && !routes.includes(path + '/') &&
          /text\/html/.test(response.headers.get('content-type') || '')) {
        throw Error('Received HTML instead of ' + path);
      }
      return data;
    } catch (error) {
      if (i === 2) throw error;
      await sleep((i + 1) * 1000);
    }
  }
  throw Error('Could not load ' + path);
}

function discover(text) {
  // Next lists some chunks inside JSON in addition to normal script tags.
  for (const match of text.matchAll(/(?:\/?_next\/)?static\/(?:chunks|media|css)\/[a-zA-Z0-9_./%~@()[\]-]+?\.(?:js|css|woff2?|ttf|svg|png|webp)(?=[^A-Za-z0-9.]|$)/g)) {
    const file = '/_next/' + match[0].replace(/^\/?_next\//, '');
    if (!file.includes('..') && !/%(?:2e|2f|5c)/i.test(file)) assets.add(file);
  }
  for (const match of text.matchAll(/(?:\.\.\/|\/_next\/static\/)media\/([\w.-]+\.(?:woff2?|ttf|svg|png|webp))/g)) {
    assets.add('/_next/static/media/' + match[1]);
  }
}

async function save(file, data) {
  if (file.startsWith('/') || file.includes('..') || file.includes('\\')) throw Error('Unexpected filename');
  const destination = join(output, file);
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, data);
  manifest[file] = hash(data);
}

async function capture() {
  try {
    await access(output);
    throw Error('Use a clean checkout to avoid overwriting an existing dist directory.');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  for (const route of routes) {
    const data = await download(route);
    const html = data.toString();
    if (!html.includes('/_next/static/') || !/Sanskruti/i.test(html)) {
      throw Error('Expected the public portfolio at ' + route);
    }
    if (route === '/' && !['skills-band','repoatlas','agronova','syncup','contact'].every(s => html.includes(s))) {
      throw Error('Incomplete homepage');
    }
    discover(html);
    await save(route.slice(1) + 'index.html', data);
  }
  // Only trusted, same-origin static paths are written. No downloaded code is executed.
  for (const path of assets) {
    if (assets.size > 250) throw Error('Unexpected number of assets');
    const data = await download(path);
    if (path.endsWith('.css') || path.endsWith('.js')) discover(data.toString());
    await save(decodeURIComponent(path.slice(1)), data);
  }
  const styles = Object.keys(manifest).filter(file => file.endsWith('.css'));
  const css = (await Promise.all(styles.map(file => readFile(join(output,file),'utf8')))).join('').toLowerCase();
  if (!css.includes('#bdad91') || !css.includes('#d2c2a7') || !css.includes('skills-band')) {
    throw Error('The live site no longer matches the beige Skills palette from version 15.');
  }
  await writeFile('snapshot.json', JSON.stringify({version:15, files:manifest}, null, 2) + '\n');
  console.log('Saved', Object.keys(manifest).length, 'files');
}

async function verify() {
  const snapshot = JSON.parse(await readFile('snapshot.json','utf8'));
  if (snapshot.version !== 15) throw Error('Incorrect portfolio version');
  for (const [file, expected] of Object.entries(snapshot.files)) {
    if (hash(await readFile(join(output, file))) !== expected) throw Error('Checksum mismatch for ' + file);
  }
  console.log('Verified version 15');
}

if (process.argv.includes('--capture')) await capture();
else {
  try { await access('snapshot.json'); }
  catch { await capture(); }
}
await verify();

// Exclude the former host's injected footer script from the standalone pages.
const inventory = JSON.parse(await readFile('snapshot.json','utf8'));
for (const route of routes) {
  const file = route.slice(1) + 'index.html';
  const html = await readFile(join(output, file), 'utf8');
  const standalone = html.replace(/<script>[\s\S]*?<\/script>/g, block =>
    block.includes('/cdn-cgi/challenge-platform/') ? '' : block);
  if (standalone.includes('/cdn-cgi/')) throw Error('Unexpected hosting markup in ' + file);
  if (standalone !== html) {
    await save(file, standalone);
    inventory.files[file] = hash(standalone);
  }
}
await writeFile('snapshot.json', JSON.stringify(inventory, null, 2) + '\n');
await verify();
