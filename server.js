import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import compression from 'compression';
import { io } from 'socket.io-client';
import seoFiles, { clearSeoFilesCache, fetchSsrStorePayload, matchCatalogItem, SOURCES, STATIC_ROUTES } from './server/seo-files.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

process.on('uncaughtException', (err) => {
  if (err.code === 'ENOENT') {
    console.warn('Handled stream ENOENT for static asset:', err.message);
    return;
  }
  console.error('Uncaught Exception:', err);
});

const hasBuiltAssets = await fs.access(path.join(__dirname, 'dist/client/index.html')).then(() => true).catch(() => false);
const isProduction = process.env.NODE_ENV === 'production' || (process.env.NODE_ENV !== 'development' && hasBuiltAssets);
const port = process.env.PORT || 3000;
const base = process.env.BASE || '/';

const ssrCache = new Map();
const CACHE_TTL_MS = 10 * 1000;

const API_URL = String(process.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
const VENDOR_MOBILE = String(process.env.VITE_VENDOR || '').trim();
try {
  const ssrSocket = io(API_URL, {
    path: '/socket.io',
    auth: { website: true, ...(VENDOR_MOBILE && { vendorMobile: VENDOR_MOBILE }) },
    query: { website: 'true', ...(VENDOR_MOBILE && { vendorMobile: VENDOR_MOBILE }) },
    transports: ['websocket', 'polling'],
    reconnectionAttempts: 2,
    reconnectionDelay: 5000,
  });
  ssrSocket.on('realtime:update', () => {
    clearSeoFilesCache();
    ssrCache.clear();
  });
  ssrSocket.on('connect_error', (err) => {
    if (/unauthoriz|auth|jwt|token/i.test(String(err?.message || ''))) {
      ssrSocket.io?.reconnection?.(false);
      ssrSocket.disconnect();
    }
  });
} catch {
  /* ignore SSR socket setup failure */
}

let cachedTemplateHtml = '';
let cachedTemplateMtime = 0;

async function getTemplateHtml() {
  if (!isProduction) {
    return fs.readFile(path.join(__dirname, 'index.html'), 'utf-8');
  }
  const htmlPath = path.join(__dirname, 'dist/client/index.html');
  try {
    const stat = await fs.stat(htmlPath);
    if (stat.mtimeMs !== cachedTemplateMtime) {
      cachedTemplateHtml = await fs.readFile(htmlPath, 'utf-8');
      cachedTemplateMtime = stat.mtimeMs;
      ssrCache.clear();
    }
  } catch {
    if (!cachedTemplateHtml) {
      cachedTemplateHtml = await fs.readFile(htmlPath, 'utf-8').catch(() => '');
    }
  }
  return cachedTemplateHtml;
}

const ssrManifest = isProduction
  ? await fs.readFile(path.join(__dirname, 'dist/client/.vite/ssr-manifest.json'), 'utf-8').then(JSON.parse).catch(() => undefined)
  : undefined;

const escapeHtml = (value = '') =>
  String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char]);

const KNOWN_STATIC_PATHS = new Set([
  ...STATIC_ROUTES.map(([p]) => p),
  '/profile',
  '/profie',
  '/home',
  '/blog-detail',
]);

const DETAIL_SECTIONS = {
  product: 'products',
  blog: 'blogs',
  'blog-detail': 'blogs',
};

const stripHtml = (s = '') => String(s || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

async function resolveRouteSeo(reqPath, origin) {
  const cleanPath = reqPath === '/' ? '/' : reqPath.replace(/\/+$/, '');
  const [, section, slug] = cleanPath.split('/');
  const listName = DETAIL_SECTIONS[section];
  const storePayload = await fetchSsrStorePayload();

  let status = KNOWN_STATIC_PATHS.has(cleanPath) || (section === 'supplier' && Boolean(slug)) ? 200 : 404;
  let seoOverrides = { ...storePayload, siteUrlFallback: origin };

  if (listName && slug) {
    const list = listName === 'products' ? storePayload.products : storePayload.blogs;
    const item = matchCatalogItem(list, slug);
    status = item ? 200 : list.length ? 404 : 200;
    if (item) {
      const title = item.metaTitle || item.productName || item.blogName || item.name || item.title;
      const description = (item.metaDescription || item.shortDesc || stripHtml(item.description)).slice(0, 160);
      const image = item.image || (Array.isArray(item.images) ? item.images[0] : '');
      const canonicalPath = SOURCES[listName].url(item) || cleanPath;
      seoOverrides = {
        ...seoOverrides,
        title,
        description,
        image,
        type: section === 'product' ? 'product' : 'article',
        breadcrumbs: [
          { label: 'Home', path: '/' },
          { label: section === 'product' ? 'Products' : 'Insights', path: section === 'product' ? '/product' : '/blog' },
          { label: title, path: canonicalPath },
        ],
        ...(section === 'product'
          ? { product: item }
          : { article: { ...item, title, datePublished: item.createdAt || item.date } }),
      };
    } else if (status === 404) {
      seoOverrides.noindex = true;
    }
  } else if (status === 404) {
    seoOverrides.noindex = true;
  }

  return { status, seoOverrides };
}

function injectDocument(template, rendered) {
  const appHtml = rendered.html ?? (typeof rendered === 'string' ? rendered : '');
  const title = rendered.seo?.title || process.env.VITE_SITE_NAME || 'Website';
  const description = rendered.seo?.description || '';
  const headTags = rendered.head ?? '';

  // Callback replacers prevent "$" in dynamic backend titles/descriptions from acting as replacement patterns.
  let html = template
    .replace('<!--app-title-->', () => escapeHtml(title))
    .replace('<meta name="description" content="<!--app-description-->">', () => `<meta name="description" content="${escapeHtml(description)}">`)
    .replace('<!--app-description-->', () => escapeHtml(description))
    .replace('<!--app-head-->', () => headTags)
    .replace('<!--app-html-->', () => appHtml);

  const cssLinks = html.match(/<link[^>]+rel="stylesheet"[^>]+(assets\/style-|\/src\/styles\/)[^>]+>/gi);
  if (cssLinks) {
    cssLinks.forEach((linkTag) => {
      html = html.replace(linkTag, '');
    });
    html = html.replace('<head>', () => `<head>\n    ${cssLinks.join('\n    ')}`);
  }
  return html;
}

const app = express();
app.use(compression());

// 1. Dynamic SEO, Sitemap, Robots, llms.txt & Discovery JSON (served live from backend APIs)
app.use(seoFiles);

// 2. Vite Dev Middleware or Built Client Static Assets
let vite;
if (!isProduction) {
  const { createServer } = await import('vite');
  vite = await createServer({
    root: __dirname,
    server: { middlewareMode: true },
    appType: 'custom',
    base,
    ssr: {
      resolve: {
        conditions: ['import', 'default'],
        externalConditions: ['import', 'default'],
      },
    },
  });
  app.use((req, _res, next) => {
    if (req.url && (req.headers['sec-fetch-dest'] === 'style' || req.headers.accept?.includes('text/css')) && /\.(scss|css)(\?.*)?$/.test(req.url)) {
      if (!req.url.includes('?direct') && !req.url.includes('&direct')) {
        req.url += (req.url.includes('?') ? '&' : '?') + 'direct';
      }
    }
    next();
  });
  app.use(vite.middlewares);
} else {
  app.use(
    base,
    express.static(path.join(__dirname, 'dist/client'), {
      maxAge: '1y',
      immutable: true,
      index: false,
      fallthrough: true,
      setHeaders(res, filePath) {
        if (filePath.includes('assets') || /\.(png|jpe?g|webp|svg|gif|ico|woff2?|css|js)$/i.test(filePath)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }
      },
    })
  );
  app.use('/assets', (_req, res) => res.status(404).end());
}

// 3. Server-Side Rendering (SSR) Handler
const agentLinkHeader = [
  '</.well-known/ard.json>; rel="ard"; type="application/json"',
  '</.well-known/ai-catalog.json>; rel="ai-catalog"; type="application/json"',
  '</llms.txt>; rel="describedby"; type="text/plain"',
].join(', ');

app.use(async (req, res, next) => {
  try {
    const rawUrl = req.originalUrl || '/';
    const url = rawUrl.startsWith(base) ? rawUrl.slice(base.length - 1) : rawUrl;
    const cacheKey = url.split('?')[0];

    if (/\.[a-zA-Z0-9]+$/.test(cacheKey)) {
      return res.status(404).end();
    }

    if (isProduction && ssrCache.has(cacheKey)) {
      const cached = ssrCache.get(cacheKey);
      if (Date.now() - cached.timestamp < CACHE_TTL_MS) {
        res.setHeader('Link', agentLinkHeader);
        return res
          .status(cached.status || 200)
          .set({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache, no-store, must-revalidate' })
          .send(cached.html);
      }
    }

    let template = await getTemplateHtml();
    let render;
    if (!isProduction) {
      template = await vite.transformIndexHtml(url, template);
      render = (await vite.ssrLoadModule('/src/entry-server.jsx')).render;
    } else {
      render = (await import('./dist/server/entry-server.js')).render;
    }

    const origin = req.get('host') ? `${req.protocol || 'http'}://${req.get('host')}` : '';
    const { status, seoOverrides } = await resolveRouteSeo(cacheKey, origin);
    const rendered = await render(url, ssrManifest, seoOverrides);
    const html = injectDocument(template, rendered);

    res.setHeader('Link', agentLinkHeader);
    if (isProduction && status === 200) {
      ssrCache.set(cacheKey, { html, status, timestamp: Date.now() });
    }

    res
      .status(status)
      .set({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache, no-store, must-revalidate' })
      .send(html);
  } catch (error) {
    if (!isProduction && vite) {
      vite.ssrFixStacktrace(error);
    }
    console.error('SSR Error:', error.stack || error);
    next(error);
  }
});

async function warmSsrCache() {
  if (!isProduction) return;
  try {
    const { render } = await import('./dist/server/entry-server.js');
    const template = await getTemplateHtml();
    const storePayload = await fetchSsrStorePayload();
    for (const [route] of STATIC_ROUTES) {
      if (route === '/cart') continue;
      try {
        const rendered = await render(route, ssrManifest, storePayload);
        const html = injectDocument(template, rendered);
        ssrCache.set(route, { html, status: 200, timestamp: Date.now() });
      } catch (err) {
        console.warn(`Failed warming route ${route}:`, err.message);
      }
    }
  } catch (err) {
    console.warn('Failed to pre-warm SSR cache:', err.message);
  }
}

app.listen(port, async () => {
  console.log(`SSR server running at http://localhost:${port} (${isProduction ? 'production' : 'development'})`);
  if (isProduction) {
    await warmSsrCache();
  }
});
