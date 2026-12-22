import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
if (!process.argv.includes('--overwrite-astro-pages')) {
  throw new Error('Refusing to overwrite maintained Astro pages. This one-time migrator is archived.');
}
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

function extractBody(html) {
  const match = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  if (!match) throw new Error('missing body');
  return match[1];
}

function extractHeaderComments(body) {
  const header = body.match(/<header[\s\S]*?<\/header>/i);
  if (!header) return '';
  return [...header[0].matchAll(/<!--[\s\S]*?-->/g)].map((m) => m[0]).join('\n');
}

function stripSharedChrome(body) {
  return body
    .replace(/<header[\s\S]*?<\/header>/i, '')
    .replace(/<div id="page-transition-overlay"><\/div>/i, '')
    .replace(/<script src="script\.js"><\/script>/i, '')
    .replace(/<script src="\.\.\/\.\.\/transition\.js"><\/script>/i, '');
}

function applyCompilerSafeFixes(work, markup) {
  if (work === 'starlight') {
    return markup.replace(
      'perhaps — reshape the fate of humankind.\n            </div>',
      'perhaps — reshape the fate of humankind.</p>\n            </div>',
    );
  }
  if (work === 'Ignorant') {
    return markup.replace(
      'Bachelor’s Program page.</a><p>',
      'Bachelor’s Program page.</a></p><p></p>',
    );
  }
  return markup;
}

function toAstroMarkup(markup) {
  return markup
    .replace(/<br>/gi, '<br />')
    .replace(/<(img|source)([^>]*?)>/gi, (full, tag, attrs) => {
      if (full.endsWith('/>')) return full;
      return `<${tag}${attrs} />`;
    });
}

for (const work of WORKS) {
  const html = fs.readFileSync(path.join(ROOT, 'works', work, 'index.html'), 'utf8');
  const rawBody = extractBody(html);
  const headerComments = extractHeaderComments(rawBody);
  const body = applyCompilerSafeFixes(work, toAstroMarkup(stripSharedChrome(rawBody))).trim();
  const outDir = path.join(ROOT, 'src/pages/works', work);
  fs.mkdirSync(outDir, { recursive: true });
  const astro = `---
import SiteHeader from '../../../components/SiteHeader.astro';
---
<!DOCTYPE html>
<html lang="zh">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>TOMATOLAND</title>
    <meta name="author" content="Sarah Feng">
    <meta name="keywords" content="Graphic Design, Portfolio, Web Design">
    <meta name="description" content="Hi human, welcome to TOMATOLAND.">
    <meta property="og:url" content="">
    <meta name="og:title" property="og:title" content="Sarah Feng's portfolio">
    <meta property="og:description" content="Sarah Feng's portfolio">
    <meta property="og:image" content="../../assets/meta/opengraph.jpg">
    <link rel="icon" type="image/png" href="../../assets/meta/favicon2.png">
    <link rel="stylesheet" href="style.css">
</head>
<body>
    <SiteHeader base="../../" />
${headerComments}
${body}
    <script is:inline src="../../work-media.js"></script>
    <script is:inline src="../../transition.js"></script>
</body>
</html>
`;
  fs.writeFileSync(path.join(outDir, 'index.astro'), astro);
  console.log('wrote', work);
}
