import { useEffect, useCallback } from "react";
import { useLocation } from "react-router-dom";
import { resolveImagePath } from "../utils/imageResolver";
import { SOCIAL_HANDLES_CONFIG, formatVendorAddress, matchesVendorRef, parseSocialArray } from "../utils/utils";
import { useSeos } from "../feature/seoSlice";
import { useVendorConfig } from "../feature/useVendorConfig";

const readEnv = (key, fallback = "") => {
  const viteVal = typeof import.meta !== "undefined" && import.meta.env ? import.meta.env[key] : undefined;
  const nodeVal = typeof process !== "undefined" && process.env ? process.env[key] : undefined;
  return String(viteVal || nodeVal || fallback).trim();
};

const VENDOR_MOBILE = readEnv("VITE_VENDOR");
const API_BASE = readEnv("VITE_API_URL", "http://localhost:5000").replace(/\/+$/, "");

const seoConfig = {
  siteName: readEnv("VITE_SITE_NAME", "Website"),
  siteUrl: readEnv("VITE_SITE_URL"),
  defaultTitle: readEnv("VITE_SITE_NAME", "Home"),
  defaultDescription: "",
  defaultKeywords: "",
  defaultImage: "Banner.jpg",
  language: "en_US",
  robots: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
};

export const cleanRoute = (p = "/") => {
  const s = String(p || "/").split("?")[0].trim();
  return !s || s === "/" ? "/" : (s.startsWith("/") ? s : `/${s}`).replace(/\/+$/, "");
};

/** Extracts a route path from `/about` or a full canonical URL; returns `""` when empty so unset paths never match `/`. */
export const recordPath = (s) => {
  const v = String(s?.path || s?.canonical || "").trim();
  if (!v) return "";
  return cleanRoute(/^https?:\/\//i.test(v) ? v.replace(/^https?:\/\/[^/]+/i, "") : v);
};

let seoCache = { ts: 0, seos: [], vendorUser: null };

export async function fetchBackendSeoData({ force = false, timeoutMs = 1500 } = {}) {
  if (!force && seoCache.seos.length && Date.now() - seoCache.ts < 30000) return seoCache;
  try {
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    const q = `limit=100&isDeleted=false&isActive=true&website=true${VENDOR_MOBILE ? `&vendorMobile=${encodeURIComponent(VENDOR_MOBILE)}` : ""}`;
    const [seoRes, userRes] = await Promise.all([
      fetch(`${API_BASE}/api/seo?${q}`, { signal: ctrl?.signal }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      VENDOR_MOBILE
        ? fetch(`${API_BASE}/api/users?limit=10&isDeleted=false&isActive=true&website=true&mobile=${encodeURIComponent(VENDOR_MOBILE)}`, { signal: ctrl?.signal })
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null)
        : Promise.resolve(null),
    ]);
    if (timer) clearTimeout(timer);
    const seos = seoRes?.data?.seos || seoRes?.seos || (Array.isArray(seoRes?.data) ? seoRes.data : []);
    const users = userRes?.data?.users || userRes?.users || [];
    const vendorUser = users.find((u) => u && !u.isDeleted && u.isActive !== false) || null;
    if (Array.isArray(seos) || vendorUser) {
      seoCache = {
        ts: Date.now(),
        seos: Array.isArray(seos) && seos.length ? seos : seoCache.seos,
        vendorUser: vendorUser || seoCache.vendorUser,
      };
    }
  } catch {
    /* ignore SSR fetch failures and return fallback */
  }
  return seoCache;
}

export function resolveSeoRecord(seos = [], { path = "/", page = "", vendorUser = null } = {}) {
  const list = (Array.isArray(seos) ? seos : []).filter(
    (s) => s && !s.isDeleted && s.isActive !== false && matchesVendorRef(s, vendorUser, VENDOR_MOBILE)
  );
  if (!list.length) return null;
  const targetPath = cleanRoute(path);
  const targetPage = String(page || "").trim().toLowerCase();
  return (
    list.find((s) => recordPath(s) === targetPath) ||
    (targetPage &&
      list.find((s) => {
        const name = String(s.name || "").trim().toLowerCase();
        const pg = String(s.page || s.pageName || "").trim().toLowerCase();
        return name === targetPage || pg === targetPage || pg.startsWith(`${targetPage} `);
      })) ||
    list.find((s) => {
      const p = recordPath(s);
      return p && p !== "/" && targetPath.startsWith(`${p}/`);
    }) ||
    null
  );
}

export function buildMetadata({
  path = "/",
  page = "",
  seos = [],
  seoRecord = null,
  vendorUser = null,
  siteUrlFallback = "",
  title,
  description,
  keywords,
  image,
  type,
  noindex,
  breadcrumbs,
} = {}) {
  const cleanPath = cleanRoute(path);
  const matched = seoRecord || resolveSeoRecord(seos, { path: cleanPath, page, vendorUser });
  const social = parseSocialArray(vendorUser?.social);
  const siteName = vendorUser?.fullname || vendorUser?.name || matched?.vendorBy?.fullname || seoConfig.siteName;
  const rawSiteUrl =
    social.website ||
    seoConfig.siteUrl ||
    siteUrlFallback ||
    (typeof window !== "undefined" ? window.location.origin : "");
  const siteUrl = rawSiteUrl ? String(rawSiteUrl).replace(/\/+$/, "") : "";
  const canonical = siteUrl ? `${siteUrl}${cleanPath}` : cleanPath;
  const isNoIndex = noindex ?? (matched?.noindex === true || matched?.noindex === "true");
  const sameAs = SOCIAL_HANDLES_CONFIG.map((c) => (social[c.key] ? c.getHref(social[c.key]) : "")).filter(
    (u) => u && /^https?:\/\//i.test(u)
  );

  return {
    siteName,
    siteUrl,
    title:
      title ||
      matched?.title ||
      (siteName && seoConfig.defaultTitle !== siteName ? `${seoConfig.defaultTitle} | ${siteName}` : seoConfig.defaultTitle),
    description: description || matched?.description || seoConfig.defaultDescription,
    keywords: keywords || matched?.keywords || matched?.targetKeyword || seoConfig.defaultKeywords,
    canonical,
    type: type || matched?.type || "website",
    image: resolveImagePath(image || matched?.image || vendorUser?.image || seoConfig.defaultImage),
    language: seoConfig.language,
    robots: isNoIndex ? "noindex, nofollow" : matched?.robots || seoConfig.robots,
    address: formatVendorAddress(vendorUser?.address),
    phone: vendorUser?.mobile || "",
    email: vendorUser?.email || "",
    sameAs,
    breadcrumbs:
      Array.isArray(breadcrumbs) && breadcrumbs.length
        ? breadcrumbs
        : Array.isArray(matched?.breadcrumbs)
          ? matched.breadcrumbs
          : [],
  };
}

export function buildGraphJsonLd({ meta = {}, product, article, faqs } = {}) {
  const siteUrl = (meta.siteUrl || seoConfig.siteUrl || "").replace(/\/+$/, "");
  const siteName = meta.siteName || seoConfig.siteName;
  const pageUrl = meta.canonical || siteUrl || "/";
  const orgId = `${siteUrl}/#organization`;
  const siteId = `${siteUrl}/#website`;

  const graph = [
    {
      "@type": "Organization",
      "@id": orgId,
      name: siteName,
      ...(siteUrl && { url: siteUrl }),
      ...(meta.image && { logo: meta.image }),
      ...(meta.email && { email: meta.email }),
      ...(meta.phone && { telephone: meta.phone }),
      ...(meta.address && {
        address: { "@type": "PostalAddress", streetAddress: meta.address, addressCountry: "IN" },
      }),
      ...(meta.sameAs?.length && { sameAs: meta.sameAs }),
    },
    {
      "@type": "WebSite",
      "@id": siteId,
      ...(siteUrl && { url: siteUrl }),
      name: siteName,
      publisher: { "@id": orgId },
      potentialAction: {
        "@type": "SearchAction",
        target: `${siteUrl}/product?search={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "WebPage",
      "@id": `${pageUrl}#webpage`,
      url: pageUrl,
      name: meta.title || seoConfig.defaultTitle,
      description: meta.description || seoConfig.defaultDescription,
      isPartOf: { "@id": siteId },
      about: { "@id": orgId },
      speakable: { "@type": "SpeakableSpecification", cssSelector: ["h1", "h2", ".para-text"] },
    },
  ];

  if (meta.breadcrumbs?.length) {
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: meta.breadcrumbs.map((b, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: b.label || b.name || "",
        item: b.path ? `${siteUrl}${cleanRoute(b.path)}` : pageUrl,
      })),
    });
  }

  const productName = product?.productName || product?.name;
  if (productName) {
    const rawImgs = Array.isArray(product.images) && product.images.length
      ? product.images
      : product.image
        ? [product.image]
        : [];
    const numPrice = Number(product.price);
    const stockNum = product.stock ?? product.totalStock;
    graph.push({
      "@type": "Product",
      name: productName,
      description: product.shortDesc || product.description || meta.description,
      ...(rawImgs.length && { image: rawImgs.map(resolveImagePath).filter(Boolean) }),
      ...(product.sku || product.id ? { sku: String(product.sku || product.id) } : {}),
      brand: { "@type": "Brand", name: product.brand || product.vendor || siteName },
      // Omit Offer when unpriced so crawlers never see 0 INR.
      ...(numPrice > 0 && {
        offers: {
          "@type": "Offer",
          priceCurrency: product.currency || "INR",
          price: numPrice,
          ...(stockNum != null && {
            availability: Number(stockNum) > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          }),
          url: pageUrl,
        },
      }),
    });
  }

  const articleTitle = article?.title || article?.blogName || article?.name;
  if (articleTitle) {
    graph.push({
      "@type": "Article",
      headline: articleTitle,
      description: article.shortDesc || article.description || meta.description,
      ...(article.image && { image: resolveImagePath(article.image) }),
      ...(article.datePublished || article.createdAt ? { datePublished: article.datePublished || article.createdAt } : {}),
      author: { "@type": "Person", name: article.author || article.createdBy?.fullname || siteName },
      publisher: { "@id": orgId },
      mainEntityOfPage: pageUrl,
    });
  }

  if (Array.isArray(faqs) && faqs.length) {
    graph.push({
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.question || f.q,
        acceptedAnswer: { "@type": "Answer", text: f.answer || f.a },
      })),
    });
  }

  return { "@context": "https://schema.org", "@graph": graph };
}

const syncMeta = (sel, attr, name, content) => {
  if (typeof document === "undefined" || content === undefined || content === null) return;
  let el = document.querySelector(sel);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, name);
    document.head.appendChild(el);
  }
  el.setAttribute("content", String(content));
};

const syncLink = (rel, href) => {
  if (typeof document === "undefined" || !href) return;
  let el = document.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
};

const SEO = ({ page, path: propPath, title, description, keywords, image, type, noindex, breadcrumbs, product, article, faqs }) => {
  const location = useLocation();
  const { seos, lastFetchedAt: seosLastFetchedAt, getSeos } = useSeos();
  const { vendorUser } = useVendorConfig();

  const fetchSeos = useCallback((force = false) => {
    if (force || !seos?.length || !seosLastFetchedAt) {
      getSeos({ limit: 100, isDeleted: false, isActive: true, website: true, ...(VENDOR_MOBILE && { vendorMobile: VENDOR_MOBILE }) }).catch(() => {});
    }
  }, [getSeos, seos?.length, seosLastFetchedAt]);

  useEffect(() => {
    fetchSeos(false);
    if (typeof window === "undefined") return undefined;
    const onRealtime = (e) => {
      const entityType = e?.detail?.entityType;
      if (!entityType || ["SEO", "User"].includes(entityType)) fetchSeos(true);
    };
    window.addEventListener("realtime-entity-updated", onRealtime);
    return () => window.removeEventListener("realtime-entity-updated", onRealtime);
  }, [fetchSeos]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    // Keep server-rendered tags intact while initial backend SEO records are loading.
    if (!seos?.length && !title) return;
    const activePath = propPath || (page === "home" ? "/" : location?.pathname || "/");
    const meta = buildMetadata({ path: activePath, page, seos, vendorUser, title, description, keywords, image, type, noindex, breadcrumbs });

    if (meta.title) document.title = meta.title;
    syncMeta('meta[name="description"]', "name", "description", meta.description || "");
    if (meta.keywords) syncMeta('meta[name="keywords"]', "name", "keywords", meta.keywords);
    syncMeta('meta[name="robots"]', "name", "robots", meta.robots);
    if (meta.description || meta.title) {
      syncMeta('meta[name="ai-content-declaration"]', "name", "ai-content-declaration", `${meta.siteName}: ${meta.description || meta.title}`);
    }
    syncMeta('meta[property="og:site_name"]', "property", "og:site_name", meta.siteName);
    syncMeta('meta[property="og:title"]', "property", "og:title", meta.title);
    syncMeta('meta[property="og:description"]', "property", "og:description", meta.description || "");
    syncMeta('meta[property="og:type"]', "property", "og:type", meta.type);
    syncMeta('meta[property="og:url"]', "property", "og:url", meta.canonical);
    if (meta.image) syncMeta('meta[property="og:image"]', "property", "og:image", meta.image);
    syncMeta('meta[name="twitter:title"]', "name", "twitter:title", meta.title);
    syncMeta('meta[name="twitter:description"]', "name", "twitter:description", meta.description || "");
    syncLink("canonical", meta.canonical);

    const ldScript = document.getElementById("site-seo-jsonld");
    if (ldScript) ldScript.textContent = JSON.stringify(buildGraphJsonLd({ meta, product, article, faqs }));
  }, [page, propPath, seos, vendorUser, title, description, keywords, image, type, noindex, breadcrumbs, product, article, faqs, location?.pathname]);

  return null;
};

export { seoConfig };
export default SEO;
