import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DIST = path.join(ROOT, 'dist');

function readSize(filePath) {
  if (!fs.existsSync(filePath)) return null;
  const buf = fs.readFileSync(filePath);
  if (buf.length < 24) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50) {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) {
    return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
  }
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let offset = 2;
    while (offset < buf.length) {
      if (buf[offset] !== 0xff) break;
      const marker = buf[offset + 1];
      const size = buf.readUInt16BE(offset + 2);
      if (marker >= 0xc0 && marker <= 0xc3) {
        return { height: buf.readUInt16BE(offset + 5), width: buf.readUInt16BE(offset + 7) };
      }
      offset += 2 + size;
    }
  }
  return null;
}

function addImageSize(tag, filePath) {
  if (/\swidth=/.test(tag) || /\sheight=/.test(tag)) return tag;
  const size = readSize(filePath);
  if (!size || !size.width || !size.height) return tag;
  return tag.replace(/<img\b/, `<img width="${size.width}" height="${size.height}"`);
}

function mapOutsideComments(html, replacer) {
  return html.replace(/<!--[\s\S]*?-->|<(?:img|video|iframe)\b[^>]*>/g, (chunk) => {
    if (chunk.startsWith('<!--')) return chunk;
    return replacer(chunk);
  });
}

function enhanceWorkHtml(html, pageDir) {
  let imageIndex = 0;
  let videoIndex = 0;
  return mapOutsideComments(html, (tag) => {
    if (tag.startsWith('<img')) {
      const srcMatch = tag.match(/\ssrc="([^"]+)"/);
      if (!srcMatch) return tag;
      const src = srcMatch[1];
      if (src.startsWith('../../') || src.startsWith('http')) return tag;
      imageIndex += 1;
      let next = addImageSize(tag, path.join(pageDir, src));
      if (imageIndex === 1) {
        if (!/\sloading=/.test(next)) next = next.replace(/<img\b/, '<img loading="eager" fetchpriority="high"');
      } else if (!/\sloading=/.test(next)) {
        next = next.replace(/<img\b/, '<img loading="lazy"');
      }
      return next;
    }

    if (tag.startsWith('<video')) {
      videoIndex += 1;
      if (videoIndex === 1) {
        if (!/\spreload=/.test(tag)) return tag.replace(/<video\b/, '<video preload="auto"');
        return tag;
      }
      const srcMatch = tag.match(/\ssrc="([^"]+)"/);
      if (!srcMatch) return tag;
      return tag
        .replace(/\ssrc="[^"]+"/, ` data-src="${srcMatch[1]}"`)
        .replace(/<video\b/, '<video preload="none"');
    }

    if (tag.startsWith('<iframe')) {
      if (/\sloading=/.test(tag)) return tag;
      return tag.replace(/<iframe\b/, '<iframe loading="lazy"');
    }

    return tag;
  });
}

function enhanceHomeHtml(html) {
  let staticIndex = 0;
  return mapOutsideComments(html, (tag) => {
    if (!tag.startsWith('<img') || !/\sclass="static"/.test(tag)) return tag;
    staticIndex += 1;
    const srcMatch = tag.match(/\ssrc="([^"]+)"/);
    let next = tag;
    if (srcMatch) next = addImageSize(next, path.join(DIST, srcMatch[1]));
    if (staticIndex > 4 && !/\sloading=/.test(next)) {
      next = next.replace(/<img\b/, '<img loading="lazy"');
    } else if (!/\sloading=/.test(next)) {
      next = next.replace(/<img\b/, '<img loading="eager"');
    }
    return next;
  });
}

function enhanceArchiveHtml(html) {
  let mediaIndex = 0;
  return mapOutsideComments(html, (tag) => {
    if (!tag.startsWith('<img')) return tag;
    const srcMatch = tag.match(/\ssrc="([^"]+)"/);
    if (!srcMatch || srcMatch[1].startsWith('assets/meta/')) return tag;
    mediaIndex += 1;
    let next = addImageSize(tag, path.join(DIST, srcMatch[1]));
    if (mediaIndex > 3 && !/\sloading=/.test(next)) next = next.replace(/<img\b/, '<img loading="lazy"');
    return next;
  });
}

const homePath = path.join(DIST, 'index.html');
fs.writeFileSync(homePath, enhanceHomeHtml(fs.readFileSync(homePath, 'utf8')));

const archivePath = path.join(DIST, 'archive.html');
fs.writeFileSync(archivePath, enhanceArchiveHtml(fs.readFileSync(archivePath, 'utf8')));

for (const work of fs.readdirSync(path.join(DIST, 'works'))) {
  const pageDir = path.join(DIST, 'works', work);
  const pagePath = path.join(pageDir, 'index.html');
  if (!fs.existsSync(pagePath) || !fs.statSync(pageDir).isDirectory()) continue;
  fs.writeFileSync(pagePath, enhanceWorkHtml(fs.readFileSync(pagePath, 'utf8'), pageDir));
  console.log('enhanced', work);
}

console.log('media loading enhanced');
