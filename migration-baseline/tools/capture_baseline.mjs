import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const OUT = path.join(ROOT, 'migration-baseline');
const BASE = process.env.BASE_URL || 'http://127.0.0.1:8080';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const PAGES = [
  { id: 'home', url: '/index.html' },
  { id: 'home-root', url: '/' },
  { id: 'archive', url: '/archive.html' },
  { id: 'about', url: '/about.html' },
  { id: 'gaia', url: '/works/gaia/index.html' },
  { id: 'starlight', url: '/works/starlight/index.html' },
  { id: '1meter', url: '/works/1meter/index.html' },
  { id: 'knoll', url: '/works/knoll/index.html' },
  { id: 'pyiff', url: '/works/pyiff/index.html' },
  { id: 'allcaps', url: '/works/allcaps/index.html' },
  { id: 'pingyao', url: '/works/pingyao/index.html' },
  { id: 'Ignorant', url: '/works/Ignorant/index.html' },
  { id: 'vocalGroups', url: '/works/vocalGroups/index.html' },
  { id: 'CD', url: '/works/CD/index.html' },
  { id: 'interview', url: '/works/interview/index.html' },
  { id: 'greentopia', url: '/works/greentopia/index.html' },
  { id: 'Merry', url: '/works/Merry/index.html' },
  { id: 'dinamo', url: '/works/dinamo/index.html' },
];

const VIEWPORTS = [
  { id: 'desktop-1440', width: 1440, height: 900 },
  { id: 'mobile-390', width: 390, height: 844 },
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForOverlayGone(page, timeout = 20000) {
  const start = Date.now();
  await page.waitForSelector('#page-transition-overlay', { timeout }).catch(() => {});
  while (Date.now() - start < timeout) {
    const state = await page.evaluate(() => {
      const overlay = document.getElementById('page-transition-overlay');
      if (!overlay) return { gone: true, opacity: 0 };
      const opacity = Number(getComputedStyle(overlay).opacity);
      return { gone: opacity === 0, opacity };
    });
    if (state.gone) return Date.now() - start;
    await sleep(100);
  }
  return null;
}

async function revealByScrolling(page) {
  await page.evaluate(async () => {
    const delay = (ms) => new Promise((r) => setTimeout(r, ms));
    const step = Math.max(200, Math.floor(window.innerHeight * 0.8));
    const max = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
    for (let y = 0; y < max; y += step) {
      window.scrollTo(0, y);
      await delay(180);
    }
    window.scrollTo(0, document.body.scrollHeight);
    await delay(400);
    document.querySelectorAll('.images').forEach((img) => img.classList.add('visible'));
    window.scrollTo(0, 0);
    await delay(200);
  });
}

async function collectAnomalies(page) {
  return page.evaluate(() => {
    const brokenImages = [...document.images]
      .filter((img) => img.complete && img.naturalWidth === 0)
      .map((img) => img.getAttribute('src'));
    const videos = [...document.querySelectorAll('video')].map((video) => ({
      src: video.getAttribute('src'),
      readyState: video.readyState,
      error: video.error ? video.error.code : null,
    }));
    return {
      title: document.title,
      brokenImages,
      videos,
      overlayOpacity: (() => {
        const overlay = document.getElementById('page-transition-overlay');
        return overlay ? getComputedStyle(overlay).opacity : null;
      })(),
    };
  });
}

async function main() {
  const mode = process.argv[2] || 'screenshots';
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: 'new',
    args: ['--no-sandbox', '--disable-gpu', '--autoplay-policy=no-user-gesture-required'],
  });

  if (mode === 'screenshots') {
    const notes = [];
    for (const viewport of VIEWPORTS) {
      const dir = path.join(OUT, 'screenshots', viewport.id);
      fs.mkdirSync(dir, { recursive: true });
      for (const pageInfo of PAGES) {
        const page = await browser.newPage();
        await page.setViewport({ width: viewport.width, height: viewport.height, deviceScaleFactor: 1 });
        await page.goto(BASE + pageInfo.url, { waitUntil: 'load', timeout: 120000 });
        const overlayMs = await waitForOverlayGone(page);
        await revealByScrolling(page);
        const anomalies = await collectAnomalies(page);
        const file = path.join(dir, `${pageInfo.id}.png`);
        await page.screenshot({ path: file, fullPage: true });
        notes.push({
          page: pageInfo.id,
          url: pageInfo.url,
          viewport: viewport.id,
          overlayMs,
          screenshot: path.relative(ROOT, file),
          ...anomalies,
        });
        console.log(`screenshot ${viewport.id} ${pageInfo.id} overlay=${overlayMs}`);
        await page.close();
      }
    }
    fs.writeFileSync(path.join(OUT, 'screenshots', 'notes.json'), JSON.stringify(notes, null, 2));
  }

  if (mode === 'performance') {
    const targets = [
      { id: 'home', url: '/index.html' },
      { id: 'archive', url: '/archive.html' },
      { id: 'gaia', url: '/works/gaia/index.html' },
      { id: 'starlight', url: '/works/starlight/index.html' },
      { id: '1meter', url: '/works/1meter/index.html' },
    ];
    const runs = [];
    for (const target of targets) {
      for (let i = 1; i <= 3; i += 1) {
        const context = await browser.createBrowserContext();
        const page = await context.newPage();
        await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
        await page.setCacheEnabled(false);
        const requests = [];
        page.on('response', async (response) => {
          const req = response.request();
          const url = req.url();
          const type = req.resourceType();
          let encoded = 0;
          try {
            const headers = response.headers();
            encoded = Number(headers['content-length'] || 0);
          } catch {
            encoded = 0;
          }
          requests.push({
            url,
            type,
            status: response.status(),
            encoded,
            fromCache: response.fromCache(),
          });
        });

        const navStart = Date.now();
        await page.evaluateOnNewDocument(() => {
          window.__metrics = { lcp: null, cls: 0, overlayHiddenAt: null, contentVisibleAt: null };
          try {
            new PerformanceObserver((list) => {
              const entries = list.getEntries();
              const last = entries[entries.length - 1];
              if (last) window.__metrics.lcp = last.startTime;
            }).observe({ type: 'largest-contentful-paint', buffered: true });
          } catch {}
          try {
            new PerformanceObserver((list) => {
              for (const entry of list.getEntries()) {
                if (!entry.hadRecentInput) window.__metrics.cls += entry.value;
              }
            }).observe({ type: 'layout-shift', buffered: true });
          } catch {}
        });

        await page.goto(BASE + target.url, { waitUntil: 'load', timeout: 120000 });
        const overlayMs = await waitForOverlayGone(page, 30000);
        await sleep(5000);
        const metrics = await page.evaluate(() => {
          const overlay = document.getElementById('page-transition-overlay');
          const hero = document.querySelector('#detail_container img, #detail_container video, .works-container img, .works-container video, body > p');
          return {
            lcp: window.__metrics?.lcp ?? null,
            cls: window.__metrics?.cls ?? null,
            overlayOpacity: overlay ? getComputedStyle(overlay).opacity : null,
            heroVisible: hero ? getComputedStyle(hero).opacity !== '0' && hero.getBoundingClientRect().height > 0 : null,
            readyState: document.readyState,
          };
        });
        const media = requests.filter((r) => ['image', 'media', 'video'].includes(r.type) || /\.(png|jpe?g|gif|webp|mp4|svg)(\?|$)/i.test(r.url));
        const run = {
          page: target.id,
          run: i,
          url: target.url,
          overlayMs,
          wallMs: Date.now() - navStart,
          metrics,
          requestCount: requests.length,
          mediaRequestCount: media.length,
          mediaTransferBytes: media.reduce((sum, r) => sum + (r.encoded || 0), 0),
          requests,
        };
        runs.push(run);
        fs.writeFileSync(
          path.join(OUT, 'performance', `${target.id}-run${i}.json`),
          JSON.stringify(run, null, 2),
        );
        console.log(`perf ${target.id} run ${i} overlay=${overlayMs} lcp=${metrics.lcp} media=${media.length}`);
        await page.close();
        await context.close();
      }
    }

    const summary = {};
    for (const target of targets) {
      const pageRuns = runs.filter((r) => r.page === target.id);
      const median = (values) => {
        const sorted = [...values].filter((v) => v != null).sort((a, b) => a - b);
        return sorted[Math.floor(sorted.length / 2)] ?? null;
      };
      summary[target.id] = {
        overlayMs: median(pageRuns.map((r) => r.overlayMs)),
        lcp: median(pageRuns.map((r) => r.metrics.lcp)),
        cls: median(pageRuns.map((r) => r.metrics.cls)),
        mediaRequestCount: median(pageRuns.map((r) => r.mediaRequestCount)),
        mediaTransferBytes: median(pageRuns.map((r) => r.mediaTransferBytes)),
      };
    }
    fs.writeFileSync(path.join(OUT, 'performance', 'baseline-summary.json'), JSON.stringify({ conditions: {
      browser: 'Google Chrome 159.0.8154.113 headless',
      viewport: '1440x900',
      cache: 'disabled / cold context',
      network: 'localhost python http.server, no throttle',
      scroll: 'none during 5s measurement window',
      date: new Date().toISOString(),
    }, summary, runs: runs.map((r) => ({ page: r.page, run: r.run, overlayMs: r.overlayMs, metrics: r.metrics, mediaRequestCount: r.mediaRequestCount, mediaTransferBytes: r.mediaTransferBytes, requestCount: r.requestCount })) }, null, 2));
  }

  await browser.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
