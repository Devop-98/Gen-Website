import React from 'react';
import { renderToPipeableStream } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { Writable } from 'node:stream';
import { createStore } from './app/server/store';
import App from './app/App.jsx';
import { resolveImagePath } from './utils';
import { buildMetadata, buildGraphJsonLd, fetchBackendSeoData } from './seo/seoConfig';
import {
  setSeosDirectly,
  setUsersDirectly,
  setProductCategoriesDirectly,
  setProductsDirectly,
  setBlogsDirectly,
} from './feature';

import './utils/i18n';
import './styles/theme.scss';
import './styles/structure.scss';
import './styles/global.scss';

const HERO_LCP_IMAGE = 'https://images.unsplash.com/photo-1565793298595-6a879b1d9492?auto=format&fit=crop&w=1200&fm=webp&q=75';

const esc = (value = '') =>
  String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char]);

export function buildHeadTags(url, seoCtx = {}, serializedState = null) {
  const pathname = new URL(url, 'http://localhost').pathname;
  const meta = buildMetadata({ path: pathname, ...seoCtx });
  const graph = buildGraphJsonLd({
    meta,
    product: seoCtx.product,
    article: seoCtx.article,
    faqs: seoCtx.faqs,
  });

  const isHome = pathname === '/' || pathname === '/home';
  const rawLcp = isHome ? HERO_LCP_IMAGE : (meta.image || resolveImagePath('Banner.jpg'));
  const lcpImage = rawLcp ? resolveImagePath(rawLcp) : '';
  const isImageLcp = Boolean(lcpImage && !/\.(mp4|webm|ogg)($|\?|#)/i.test(lcpImage));
  const vendorLogo = resolveImagePath(seoCtx.vendorUser?.alternatelogo || seoCtx.vendorUser?.image || '');

  const tags = [
    meta.keywords ? `<meta name="keywords" content="${esc(meta.keywords)}" />` : '',
    `<meta name="robots" content="${esc(meta.robots)}" />`,
    meta.description || meta.title
      ? `<meta name="ai-content-declaration" content="${esc(`${meta.siteName}: ${meta.description || meta.title}`)}" />`
      : '',
    meta.canonical ? `<link rel="canonical" href="${esc(meta.canonical)}" />` : '',
    `<meta property="og:site_name" content="${esc(meta.siteName)}" />`,
    `<meta property="og:title" content="${esc(meta.title)}" />`,
    `<meta property="og:description" content="${esc(meta.description)}" />`,
    meta.canonical ? `<meta property="og:url" content="${esc(meta.canonical)}" />` : '',
    `<meta property="og:type" content="${esc(meta.type)}" />`,
    meta.image ? `<meta property="og:image" content="${esc(meta.image)}" />` : '',
    `<meta property="og:locale" content="${esc(meta.language || 'en_US')}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(meta.title)}" />`,
    `<meta name="twitter:description" content="${esc(meta.description)}" />`,
    meta.image ? `<meta name="twitter:image" content="${esc(meta.image)}" />` : '',
    isImageLcp
      ? `<link rel="preload" as="image" href="${esc(lcpImage)}" ${isHome ? `imagesrcset="${esc(lcpImage.replace('w=1200', 'w=640'))} 640w, ${esc(lcpImage)} 1200w" imagesizes="100vw"` : ''} fetchpriority="high" />`
      : '',
    vendorLogo && !/\.(mp4|webm|ogg)($|\?|#)/i.test(vendorLogo)
      ? `<link rel="preload" as="image" href="${esc(vendorLogo)}" fetchpriority="high" />`
      : '',
    `<script id="site-seo-jsonld" type="application/ld+json">${JSON.stringify(graph).replace(/</g, '\\u003c')}</script>`,
    serializedState
      ? `<script>window.__INITIAL_STATE__=${JSON.stringify(serializedState).replace(/</g, '\\u003c')};</script>`
      : '',
  ].filter(Boolean).join('\n    ');

  return {
    title: meta.title,
    description: meta.description,
    keywords: meta.keywords,
    canonicalUrl: meta.canonical,
    imageUrl: meta.image,
    tags,
  };
}

export { fetchBackendSeoData, buildMetadata, buildGraphJsonLd };

export async function render(url, _ssrManifest, seoOverrides = {}) {
  const fetched = seoOverrides.seos ? seoOverrides : await fetchBackendSeoData();
  const seoCtx = { ...fetched, ...seoOverrides };

  const reqStore = createStore();
  if (Array.isArray(seoCtx.seos) && seoCtx.seos.length) reqStore.dispatch(setSeosDirectly(seoCtx.seos));
  if (Array.isArray(seoCtx.users) && seoCtx.users.length) {
    reqStore.dispatch(setUsersDirectly(seoCtx.users));
  } else if (seoCtx.vendorUser) {
    reqStore.dispatch(setUsersDirectly([seoCtx.vendorUser]));
  }
  if (Array.isArray(seoCtx.categories) && seoCtx.categories.length) {
    reqStore.dispatch(setProductCategoriesDirectly(seoCtx.categories));
  }
  if (Array.isArray(seoCtx.products) && seoCtx.products.length) {
    reqStore.dispatch(setProductsDirectly(seoCtx.products));
  }
  if (Array.isArray(seoCtx.blogs) && seoCtx.blogs.length) {
    reqStore.dispatch(setBlogsDirectly(seoCtx.blogs));
  }

  const s = reqStore.getState();
  const serializedState = {
    seos: s.seos,
    users: s.users,
    productCategories: s.productCategories,
    products: s.products,
    blogs: s.blogs,
  };
  const head = buildHeadTags(url, seoCtx, serializedState);

  const html = await new Promise((resolve, reject) => {
    let content = '';
    const writable = new Writable({
      write(chunk, _encoding, callback) {
        content += chunk.toString();
        callback();
      },
    });

    const { pipe } = renderToPipeableStream(
      <Provider store={reqStore}>
        <StaticRouter location={url}>
          <App />
        </StaticRouter>
      </Provider>,
      {
        onAllReady() {
          pipe(writable);
        },
        onError(err) {
          reject(err);
        },
      }
    );

    writable.on('finish', () => resolve(content));
    writable.on('error', reject);
  });

  return {
    html,
    head: head.tags,
    seo: head,
    toString() {
      return html;
    },
  };
}
