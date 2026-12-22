import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const WORKS = [
  'gaia',
  'starlight',
  '1meter',
  'knoll',
  'pyiff',
  'allcaps',
  'pingyao',
  'Ignorant',
  'vocalGroups',
  'CD',
  'interview',
  'greentopia',
  'Merry',
  'dinamo',
];

for (const work of WORKS) {
  const generated = path.join(ROOT, 'dist/works', `${work}.html`);
  const targetDir = path.join(ROOT, 'dist/works', work);
  const target = path.join(targetDir, 'index.html');
  if (!fs.existsSync(generated)) {
    throw new Error(`missing generated page: ${generated}`);
  }
  fs.mkdirSync(targetDir, { recursive: true });
  fs.copyFileSync(generated, target);
  fs.rmSync(generated);
  console.log(`placed ${work} at works/${work}/index.html`);
}
