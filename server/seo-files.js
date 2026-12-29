import fs from "node:fs";
import path from "node:path";
import { Router } from "express";

// Populate process.env from local .env without requiring external dotenv dependency.
try {
  const envText = fs.readFileSync(path.resolve(process.cwd(), ".env"), "utf-8");
  for (const line of envText.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const k = trimmed.slice(0, eq).trim();
    const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[k]) process.env[k] = v;
  }
} catch {
  /* .env optional in production */
}

const env = (k, d = "") => String(process.env[k] || d).trim();
const API_BASE = env("VITE_API_URL", "http://localhost:5000").replace(/\/+$/, "");
const VENDOR = env("VITE_VENDOR");

export const slugify = (s = "") =>
  String(s || "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w-]+/g, "")
    .replace(/--+/g, "-")
    .replace(/^-+|-+$/g, "");

export const SOURCES = {
  seos: {
    api: "/api/seo",
    key: "seos",
    url: (x) => {
      const p = String(x?.path || x?.canonical || "").trim();
      if (!p) return "";
      const clean = /^https?:\/\//i.test(p) ? p.replace(/^https?:\/\/[^/]+/i, "") : p;
      return clean === "/" ? "/" : `/${clean.replace(/^\/+|\/+$/g, "")}`;
    },
  },
  users: { api: "/api/users", key: "users", url: () => null },
  products: {
    api: "/api/products",
    key: "products",
    url: (x) => {
      const slug = x.slug || slugify(x.productName || x.name || x.title) || x.id || x._id;
      return slug ? `/product/${slug}` : null;
    },
  },
  categories: {
    api: "/api/product-categories",
    key: "categories",
    url: (x) => {
      const name = x.categoryName || x.name || x.title;
      return name ? `/product?category=${name}` : null;
    },
  },
  blogs: {
    api: "/api/blogs",
    key: "blogs",
    url: (x) => {
      const slug = x.slug || slugify(x.blogName || x.title || x.name) || x.id || x._id;
      return slug ? `/blog/${slug}` : null;
    },
  },
};

export const STATIC_ROUTES = [
  ["/", "Home"],
  ["/about", "About Us"],
  ["/product", "Products"],
  ["/category", "Categories"],
  ["/supplier", "Authorized Supplier"],
  ["/blog", "Insights & Articles"],
  ["/connect", "Contact & Quotations"],
  ["/faq", "Technical FAQ"],
  ["/terms", "Terms of Service"],
  ["/privacy", "Privacy Policy"],
  ["/cart", "Shopping Cart"],
];

const listCache = new Map();

export async function fetchList(name, ttl = 5 * 60_000) {
  const hit = listCache.get(name);
  if (hit && Date.now() - hit.ts < ttl) return hit.items;
  const src = SOURCES[name];
  if (!src) return [];
  try {
    const items = [];
    for (let page = 1; page <= 20; page++) {
      const q = new URLSearchParams({
        page: String(page),
        limit: "100",
        isDeleted: "false",
        isActive: "true",
        website: "true",
      });
      if (VENDOR) {
        if (name === "users") q.set("mobile", VENDOR);
        else q.set("vendorMobile", VENDOR);
      }
      const r = await fetch(`${API_BASE}${src.api}?${q}`, { signal: AbortSignal.timeout(4000) });
      if (!r.ok) throw new Error(`${src.api} returned ${r.status}`);
      const json = await r.json();
      const batch = json?.data?.[src.key] || json?.[src.key] || (Array.isArray(json?.data) ? json.data : []);
      const fresh = batch.filter((x) => !items.some((y) => (y._id || y.id) && (y._id || y.id) === (x._id || x.id)));
      items.push(...fresh);
      if (batch.length < 100 || !fresh.length) break;
    }
    listCache.set(name, { ts: Date.now(), items });
    return items;
  } catch (err) {
    console.error("[seo-files]", name, err.message);
    return hit?.items || [];
  }
}

export const clearSeoFilesCache = () => listCache.clear();

export async function fetchSsrStorePayload() {
  const [seos, users, categories, products, blogs] = await Promise.all([
    fetchList("seos"),
    fetchList("users"),
    fetchList("categories"),
    fetchList("products"),
    fetchList("blogs"),
  ]);
  const vendorDigits = VENDOR.replace(/\D/g, "");
  const vendorUser =
    users.find((u) => !vendorDigits || String(u.mobile || "").replace(/\D/g, "").endsWith(vendorDigits)) ||
    users[0] ||
    null;
  return { seos, users, categories, products, blogs, vendorUser };
}

const xmlEsc = (s) =>
  String(s).replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]);
const stripText = (s = "") => String(s).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
const titleOf = (x) => x?.productName || x?.blogName || x?.categoryName || x?.name || x?.title || "";

const parseSocial = (arr) => {
  const out = {};
  for (const row of Array.isArray(arr) ? arr : []) {
    if (row?.name && row?.value) out[String(row.name).toLowerCase()] = String(row.value).trim();
  }
  return out;
};

const formatAddr = (addr) => {
  if (!addr) return "";
  if (typeof addr === "string") return addr;
  if (Array.isArray(addr)) return formatAddr(addr.find(Boolean));
  return [addr.street || addr.line1, addr.city, addr.state, addr.pincode].filter(Boolean).join(", ");
};

const getSiteMetaFromBackend = async (req) => {
  const [seos, users] = await Promise.all([fetchList("seos"), fetchList("users")]);
  const vendor = users.find((u) => !VENDOR || String(u.mobile || "").replace(/\D/g, "").endsWith(VENDOR.replace(/\D/g, ""))) || users[0] || null;
  const social = parseSocial(vendor?.social);
  const reqOrigin = req?.get("host") ? `${req.protocol || "http"}://${req.get("host")}` : "";
  const siteUrl = (social.website || env("VITE_SITE_URL") || reqOrigin || "http://localhost:3000").replace(/\/+$/, "");
  const siteName = vendor?.fullname || vendor?.name || env("VITE_SITE_NAME", "Website");
  const homeSeo = seos.find((s) => SOURCES.seos.url(s) === "/" || s.name === "home");
  const summary =
    homeSeo?.description ||
    env("VITE_SITE_DESCRIPTION") ||
    `${siteName} — Certified manufacturer, stockist, and supplier.`;

  return { seos, vendor, social, siteUrl, siteName, summary, address: formatAddr(vendor?.address) };
};

const formatFullUrl = (siteUrl, pathUrl) => {
  try {
    return new URL(pathUrl, `${siteUrl}/`).href;
  } catch {
    return `${siteUrl}${encodeURI(pathUrl)}`;
  }
};

const linkLine = (siteUrl, label, pathUrl, desc) =>
  `- [${stripText(label).replace(/[[\]]/g, "")}](${formatFullUrl(siteUrl, pathUrl)})${desc ? `: ${stripText(desc).slice(0, 160)}` : ""}`;

const setDiscoveryHeaders = (res, contentType) => {
  res.setHeader("Content-Type", contentType);
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "*");
  res.setHeader("Cache-Control", "public, max-age=300");
};

export const matchCatalogItem = (list = [], slug = "", titleFieldKeys = ["productName", "blogName", "name", "title"]) => {
  const raw = decodeURIComponent(String(slug || "")).trim();
  const target = slugify(raw);
  return list.find((item) => {
    if (!item) return false;
    const ids = [item.id, item._id, item.slug].filter(Boolean).map((v) => String(v).trim());
    if (ids.includes(raw) || ids.map((v) => slugify(v)).includes(target)) return true;
    return titleFieldKeys.some((k) => item[k] && slugify(item[k]) === target);
  }) || null;
};

const router = Router();

router.all("/robots.txt", async (req, res) => {
  setDiscoveryHeaders(res, "text/plain; charset=utf-8");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method === "HEAD") return res.status(200).end();
  const { siteUrl } = await getSiteMetaFromBackend(req);
  res.status(200).send(`User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`);
});

router.all("/sitemap.xml", async (req, res) => {
  setDiscoveryHeaders(res, "application/xml; charset=utf-8");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method === "HEAD") return res.status(200).end();

  const [{ seos, siteUrl }, products, blogs] = await Promise.all([
    getSiteMetaFromBackend(req),
    fetchList("products"),
    fetchList("blogs"),
  ]);

  const seen = new Set();
  const entries = [];
  const pushUrl = (p, lastmod) => {
    if (!p || seen.has(p)) return;
    seen.add(p);
    entries.push({ path: p, lastmod });
  };

  for (const s of seos) {
    if (s.noindex === true || s.noindex === "true") continue;
    pushUrl(SOURCES.seos.url(s), s.updatedAt);
  }
  for (const [p] of STATIC_ROUTES) {
    if (p === "/cart") continue;
    const seoMatch = seos.find((s) => SOURCES.seos.url(s) === p);
    if (seoMatch && (seoMatch.noindex === true || seoMatch.noindex === "true")) continue;
    pushUrl(p);
  }
  for (const item of [...products, ...blogs]) {
    if (item.noindex === true || item.noindex === "true") continue;
    const src = products.includes(item) ? SOURCES.products : SOURCES.blogs;
    pushUrl(src.url(item), item.updatedAt);
  }

  const xmlBody = entries
    .map(({ path: p, lastmod }) => {
      const d = lastmod ? new Date(lastmod) : null;
      const mod = d && !Number.isNaN(d.getTime()) ? `<lastmod>${d.toISOString()}</lastmod>` : "";
      return `  <url><loc>${xmlEsc(formatFullUrl(siteUrl, p))}</loc>${mod}</url>`;
    })
    .join("\n");

  res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${xmlBody}\n</urlset>\n`);
});

router.all(["/llms.txt", "/llms-full.txt"], async (req, res) => {
  setDiscoveryHeaders(res, "text/plain; charset=utf-8");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method === "HEAD") return res.status(200).end();

  const isFull = req.path.includes("full");
  const [{ seos, vendor, siteUrl, siteName, summary, address }, products, categories, blogs] = await Promise.all([
    getSiteMetaFromBackend(req),
    isFull ? fetchList("products") : Promise.resolve([]),
    fetchList("categories"),
    fetchList("blogs"),
  ]);

  const pageLines = (seos.length
    ? seos
        .filter((s) => !(s.noindex === true || s.noindex === "true") && SOURCES.seos.url(s))
        .map((s) => linkLine(siteUrl, s.page || s.name || s.title, SOURCES.seos.url(s), s.description))
    : STATIC_ROUTES.filter(([p]) => p !== "/cart").map(([p, label]) => linkLine(siteUrl, label, p))
  );

  const out = [
    `# ${siteName}${isFull ? " - Complete Catalog & Technical Overview" : ""}`,
    "",
    `> ${summary}`,
    "",
    ...(vendor?.email || vendor?.mobile || address
      ? [
          "## Business Contact",
          "",
          ...(vendor?.mobile ? [`- Phone: ${vendor.mobile}`] : []),
          ...(vendor?.email ? [`- Email: ${vendor.email}`] : []),
          ...(address ? [`- Address: ${address}`] : []),
          "",
        ]
      : []),
    "## Main Sections",
    "",
    ...pageLines,
  ];

  const catLines = categories
    .filter((c) => SOURCES.categories.url(c))
    .map((c) => linkLine(siteUrl, titleOf(c), SOURCES.categories.url(c), c.description));
  if (catLines.length) out.push("", "## Categories", "", ...catLines);

  if (isFull && products.length) {
    out.push(
      "",
      "## Products & Specifications",
      "",
      ...products
        .filter((p) => SOURCES.products.url(p))
        .map((p) => {
          const priceStr = Number(p.price) > 0 ? ` | Price: ${p.currency || "INR"} ${p.price}${p.unit ? `/${p.unit}` : ""}` : "";
          const stockStr = p.totalStock != null ? ` | ${Number(p.totalStock) > 0 ? "In Stock" : "Out of Stock"}` : "";
          return linkLine(siteUrl, titleOf(p), SOURCES.products.url(p), `${stripText(p.shortDesc || p.description)}${priceStr}${stockStr}`);
        })
    );
  }

  const blogLines = blogs
    .filter((b) => SOURCES.blogs.url(b))
    .map((b) => linkLine(siteUrl, titleOf(b), SOURCES.blogs.url(b), b.shortDesc || b.description));
  if (blogLines.length) out.push("", "## Guides & Insights", "", ...blogLines);

  if (isFull) {
    out.push("", "## Enquiries & Quotations", "", `- Request Quote / Connect: ${siteUrl}/connect`);
  }

  res.status(200).send(out.join("\n") + "\n");
});

router.get("/llm.txt", (_req, res) => res.redirect(301, "/llms.txt"));
router.get("/llm-full.txt", (_req, res) => res.redirect(301, "/llms-full.txt"));

router.all(["/.well-known/ard.json", "/ard.json", "/.well-known/ai-catalog.json", "/ai-catalog.json"], async (req, res) => {
  setDiscoveryHeaders(res, "application/json; charset=utf-8");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method === "HEAD") return res.status(200).end();

  const { siteUrl, siteName, summary } = await getSiteMetaFromBackend(req);
  let publisher = "localhost";
  try {
    publisher = new URL(siteUrl).hostname.toLowerCase();
  } catch {
    /* keep fallback */
  }

  const entries = [
    {
      identifier: `urn:air:${publisher}:llms`,
      displayName: `${siteName} LLMs Overview`,
      type: 'text/markdown; profile="urn:air:agent-skills"',
      url: `${siteUrl}/llms.txt`,
      description: summary,
      representativeQueries: [
        `explore ${siteName} products`,
        "industrial materials and product specifications",
      ],
    },
    {
      identifier: `urn:air:${publisher}:catalog`,
      displayName: `${siteName} Full Catalog Specification`,
      type: 'text/markdown; profile="urn:air:agent-skills"',
      url: `${siteUrl}/llms-full.txt`,
      description: `Complete catalog, specifications, guides, and quotation endpoints for ${siteName}.`,
      representativeQueries: [
        `request quotation from ${siteName}`,
        "browse product categories and specifications",
      ],
    },
  ];

  res.status(200).json({
    specVersion: req.path.endsWith("ard.json") ? "0.91" : "1.0",
    host: {
      identifier: `did:web:${publisher}`,
      displayName: siteName,
      documentationUrl: `${siteUrl}/about`,
      logoUrl: `${siteUrl}/favicon.svg`,
    },
    entries,
  });
});

export default router;
