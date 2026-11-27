// Extracts MediaPipe blendshape scores from every KDEF photo.
//
//   npm run tuning:extract                    # straight-on photos only
//   npm run tuning:extract -- --angles S,HL,HR  # also half-profile photos
//
// Expects the KDEF folders (AF01, AM01, BF01, ...) under datasets/KDEF, or
// pass --dir. Photos never leave this computer: a local Vite server and a
// headless Chrome run the same face scanner the app uses.
import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const { values: args } = parseArgs({
  options: {
    dir: { type: 'string', default: 'datasets/KDEF' },
    out: { type: 'string', default: 'scripts/tuning/out/kdef-blendshapes.json' },
    angles: { type: 'string', default: 'S' },
  },
});

// KDEF file names: session (A/B), sex (F/M), person number, expression, angle.
// e.g. AF01ANS.JPG = session A, female 01, angry, straight.
const KDEF_NAME = /^([AB])([FM])(\d{2})(AF|AN|DI|HA|NE|SA|SU)(FL|HL|S|HR|FR)\.jpe?g$/i;
const angles = new Set(args.angles.split(',').map((a) => a.trim().toUpperCase()));

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ];
  const found = candidates.find((p) => p && existsSync(p));
  if (!found) throw new Error('No Chrome or Edge found. Set CHROME_PATH to your browser.');
  return found;
}

const root = resolve(args.dir);
if (!existsSync(root)) {
  console.error(`No dataset at ${root}.\nDownload KDEF from https://kdef.se and unzip it there, or pass --dir.`);
  process.exit(1);
}
const photos = walk(root)
  .map((path) => ({ path, m: KDEF_NAME.exec(path.split(/[\\/]/).pop()) }))
  .filter((p) => p.m && angles.has(p.m[5].toUpperCase()));
if (!photos.length) {
  console.error(`Found no KDEF photos (like AF01ANS.JPG) under ${root} for angles ${args.angles}.`);
  process.exit(1);
}
console.log(`Found ${photos.length} photos. Starting the face scanner…`);

const server = await createServer({ logLevel: 'error', server: { port: 5190 } });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await puppeteer.launch({ executablePath: findChrome(), headless: true });

try {
  const page = await browser.newPage();
  await page.goto(new URL('scripts/tuning/extract.html', base).href);
  await page.waitForFunction('window.extractReady || window.extractError', { timeout: 120_000 });
  const startError = await page.evaluate(() => window.extractError);
  if (startError) throw new Error(`Face scanner failed to start: ${startError}`);

  const records = [];
  let missed = 0;
  const started = Date.now();
  for (const [i, { path, m }] of photos.entries()) {
    const dataUrl = `data:image/jpeg;base64,${readFileSync(path).toString('base64')}`;
    const shapes = await page.evaluate((d) => window.extract(d), dataUrl);
    if (!shapes) missed++;
    records.push({
      file: relative(root, path).replaceAll('\\', '/'),
      session: m[1].toUpperCase(),
      person: (m[2] + m[3]).toUpperCase(),
      expression: m[4].toUpperCase(),
      angle: m[5].toUpperCase(),
      shapes,
    });
    if ((i + 1) % 100 === 0 || i + 1 === photos.length) {
      const secs = ((Date.now() - started) / 1000).toFixed(0);
      console.log(`  ${i + 1}/${photos.length} photos (${secs}s, no face found in ${missed})`);
    }
  }

  const tasksVision = JSON.parse(readFileSync('node_modules/@mediapipe/tasks-vision/package.json', 'utf8')).version;
  mkdirSync(dirname(resolve(args.out)), { recursive: true });
  writeFileSync(
    args.out,
    JSON.stringify({ dataset: 'KDEF', extractedAt: new Date().toISOString(), tasksVision, angles: [...angles], records }),
  );
  console.log(`Saved ${records.length} records to ${args.out}`);
} finally {
  await browser.close();
  await server.close();
}
