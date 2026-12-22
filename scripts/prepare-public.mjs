import fs from 'node:fs';
import path from 'node:path';
import { listWorkPages } from './work-pages.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PUBLIC = path.join(ROOT, 'public');
const WORKS = listWorkPages();

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function copyFile(from, to) {
  ensureDir(path.dirname(to));
  fs.copyFileSync(from, to);
}

function linkOrCopy(from, to) {
  ensureDir(path.dirname(to));
  if (fs.existsSync(to)) fs.rmSync(to, { recursive: true, force: true });
  try {
    fs.symlinkSync(from, to);
  } catch {
    fs.cpSync(from, to, { recursive: true });
  }
}

if (fs.existsSync(PUBLIC)) {
  fs.rmSync(PUBLIC, { recursive: true, force: true });
}
ensureDir(PUBLIC);

linkOrCopy(path.join(ROOT, 'assets'), path.join(PUBLIC, 'assets'));

for (const file of ['CNAME', '.nojekyll']) {
  copyFile(path.join(ROOT, file), path.join(PUBLIC, file));
}

for (const file of ['style.css', 'work.css', 'archive.css', 'about.css']) {
  copyFile(path.join(ROOT, 'site-assets', file), path.join(PUBLIC, file));
}

for (const file of [
  'script.js',
  'archive.js',
  'about.js',
  'transition.js',
  'work-media.js',
  'home-media.js',
]) {
  copyFile(path.join(ROOT, 'src/scripts', file), path.join(PUBLIC, file));
}

const gsapFiles = [
  'gsap.min.js',
  'SplitText.min.js',
  'ScrambleTextPlugin.min.js',
];
for (const file of gsapFiles) {
  copyFile(
    path.join(ROOT, 'node_modules/gsap/dist', file),
    path.join(PUBLIC, 'node_modules/gsap/dist', file),
  );
}

for (const work of WORKS) {
  const srcDir = path.join(ROOT, 'works', work);
  const destDir = path.join(PUBLIC, 'works', work);
  ensureDir(destDir);
  for (const entry of fs.readdirSync(srcDir)) {
    if (entry === '.DS_Store') continue;
    if (entry === 'index.html' || entry === 'style.css' || entry === 'script.js') continue;
    const from = path.join(srcDir, entry);
    const to = path.join(destDir, entry);
    if (fs.statSync(from).isDirectory()) {
      linkOrCopy(from, to);
    } else if (/\.(html|css|js)$/i.test(entry)) {
      copyFile(from, to);
    } else {
      linkOrCopy(from, to);
    }
  }
}

console.log('public prepared');
