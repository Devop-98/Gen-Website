import React from "react";
import { useSelector } from "react-redux";
import { cmsData } from "./apiData";
import { resolveImagePath } from "./imageResolver";
import { formatDate } from "./formatDate";

export { resolveImagePath, formatDate, cmsData };

export const slugify = (text) =>
  typeof text === "string" && text
    ? text
        .toLowerCase()
        .trim()
        .replace(/\s+/g, "-")
        .replace(/[^\w-]+/g, "")
        .replace(/--+/g, "-")
        .replace(/^-+|-+$/g, "")
    : "";

export const isColorCode = (val) => {
  if (!val || typeof val !== "string") return false;
  const s = val.trim();
  return (
    /^#([0-9a-fA-F]{3,8})$/.test(s) ||
    /^(rgb|rgba|hsl|hsla|linear-gradient)\(/i.test(s)
  );
};

export const checkMobile = () => {
  if (typeof window === "undefined") return false;
  return window.innerWidth <= 768;
};

export const getFirstValue = (source, keys = [], fallback = "") => {
  const hasVal = (v) => v !== undefined && v !== null && v !== "";
  if (Array.isArray(source)) {
    if (Array.isArray(keys) && keys.length > 0) {
      for (const item of source) {
        if (item && typeof item === "object") {
          for (const k of keys) {
            if (k && hasVal(item[k])) return item[k];
          }
        }
      }
      return fallback;
    }
    for (const item of source) {
      if (hasVal(item)) return item;
    }
    return fallback;
  }
  if (source && typeof source === "object") {
    for (const k of keys) {
      if (k && hasVal(source[k])) return source[k];
    }
    return fallback;
  }
  return hasVal(source) ? source : fallback;
};

export const getNestedValue = (obj, path, fallback = undefined) => {
  if (!obj || !path) return fallback;
  if (typeof path !== "string") return fallback;
  if (Object.prototype.hasOwnProperty.call(obj, path)) return obj[path];
  const parts = path.split(".");
  let curr = obj;
  for (const part of parts) {
    if (curr === null || curr === undefined) return fallback;
    curr = curr[part];
  }
  return curr !== undefined ? curr : fallback;
};

export const getStickyTop = (flags = {}) => {
  const top = flags?.HEAD_TOP ?? flags?.Header_Top ?? flags?.HeaderTopBar;
  const bottom = flags?.HEAD_BOTTOM ?? flags?.Header_Bottom ?? flags?.HeaderBottomBar ?? true;
  return top && bottom ? "24%" : "20%";
};

export const parseVendorFlags = (vendorUser) => {
  const cfg = parseVendorConfig(vendorUser?.config);
  const readFlag = (keys, fallback) => {
    for (const k of keys) {
      if (cfg[k] !== undefined) return Boolean(cfg[k]);
    }
    return fallback;
  };
  return {
    PRIVACY: readFlag(["PRIVACY", "Privacy"], false),
    SKELETON: readFlag(["SKELETON", "Skeleton"], false),
    MAGNIFY: readFlag(["MAGNIFY", "Magnify"], true),
    PRICE: readFlag(["PRICE", "Price"], true),
    HEAD_TOP: readFlag(["HEAD_TOP", "Header_Top", "HeaderTopBar"], false),
    HEAD_BOTTOM: readFlag(["HEAD_BOTTOM", "Header_Bottom", "HeaderBottomBar"], true),
    HEAD_STICKY: readFlag(["HEAD_STICKY", "Header_Fixed", "Header_Sticky", "HeaderSticky"], true),
    FOOT_ADDRESS: readFlag(["FOOT_ADDRESS", "Footer_Top", "FooterTopBar"], true),
    FOOT_SOCIAL: readFlag(["FOOT_SOCIAL", "Footer_Social", "FooterSocial"], true),
    FOOT_BOTTOM: readFlag(["FOOT_BOTTOM", "Footer_Bottom", "FooterBottomBar"], true),
  };
};

export const getItemSlug = (item) => {
  if (!item) return "";
  if (typeof item === "string") return slugify(item) || item;
  return (
    item.slug ||
    (item.blogName && slugify(item.blogName)) ||
    (item.title && slugify(item.title)) ||
    (item.name && slugify(item.name)) ||
    (item.productName && slugify(item.productName)) ||
    String(item.id || item._id || "")
  );
};

export const matchBySlugOrId = (item, target) => {
  if (!item || target === undefined || target === null) return false;
  const strTarget = String(target).trim();
  const lowerTarget = strTarget.toLowerCase();
  const normalizedTarget = slugify(strTarget);

  if (item.id && String(item.id) === strTarget) return true;
  if (item._id && String(item._id) === strTarget) return true;
  if (item.id && String(item.id).toLowerCase() === lowerTarget) return true;
  if (item._id && String(item._id).toLowerCase() === lowerTarget) return true;

  if (item.slug && item.slug.toLowerCase() === lowerTarget) return true;
  if (item.slug && item.slug === normalizedTarget) return true;

  if (item.blogName && item.blogName.toLowerCase() === lowerTarget) return true;
  if (item.blogName && slugify(item.blogName) === normalizedTarget) return true;

  if (item.title && item.title.toLowerCase() === lowerTarget) return true;
  if (item.title && slugify(item.title) === normalizedTarget) return true;

  if (item.name && item.name.toLowerCase() === lowerTarget) return true;
  if (item.name && slugify(item.name) === normalizedTarget) return true;

  return false;
};

export const findCategory = (categoriesList = [], target) => {
  if (!target || !Array.isArray(categoriesList)) return null;
  const q = String(
    typeof target === "object"
      ? target.categoryId ||
          target.category ||
          target.id ||
          target._id ||
          target.slug ||
          target.name ||
          target.title
      : target,
  )
    .trim()
    .toLowerCase();

  return (
    categoriesList.find(
      (c) =>
        (c.id && String(c.id).toLowerCase() === q) ||
        (c._id && String(c._id).toLowerCase() === q) ||
        (c.categoryName && c.categoryName.toLowerCase() === q) ||
        (c.slug && c.slug.toLowerCase() === q) ||
        (c.name && c.name.toLowerCase() === q) ||
        (c.title && c.title.toLowerCase() === q),
    ) || null
  );
};

export const isVisible = (val) =>
  val !== false && val !== null && val !== undefined;

export const openExternalLink = (url) => {
  if (!url) return;
  if (url.startsWith("http")) {
    window.open(url, "_blank", "noopener,noreferrer");
  } else {
    window.location.href = url;
  }
};

export const shareContent = ({ platform, url, title = "", text = "" }) => {
  const shareUrl =
    url || (typeof window !== "undefined" ? window.location.href : "");
  const shareTitle =
    title || (typeof document !== "undefined" ? document.title : "");
  const combinedText = text || `${shareTitle} - ${shareUrl}`;

  switch (platform?.toLowerCase()) {
    case "facebook":
      window.open(
        `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
        "_blank",
        "noopener,noreferrer",
      );
      break;
    case "whatsapp":
      window.open(
        `https://api.whatsapp.com/send?text=${encodeURIComponent(combinedText)}`,
        "_blank",
        "noopener,noreferrer",
      );
      break;
    case "twitter":
    case "x":
      window.open(
        `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareTitle)}`,
        "_blank",
        "noopener,noreferrer",
      );
      break;
    case "linkedin":
      window.open(
        `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
        "_blank",
        "noopener,noreferrer",
      );
      break;
    case "instagram":
      if (typeof navigator !== "undefined" && navigator.share) {
        navigator.share({ title: shareTitle, url: shareUrl }).catch(() => {});
      } else if (typeof navigator !== "undefined" && navigator.clipboard) {
        navigator.clipboard
          .writeText(shareUrl)
          .then(() => {
            window.open(
              "https://www.instagram.com",
              "_blank",
              "noopener,noreferrer",
            );
          })
          .catch(() => {
            window.open(
              "https://www.instagram.com",
              "_blank",
              "noopener,noreferrer",
            );
          });
      } else {
        window.open(
          "https://www.instagram.com",
          "_blank",
          "noopener,noreferrer",
        );
      }
      break;
    default:
      if (typeof navigator !== "undefined" && navigator.share) {
        navigator.share({ title: shareTitle, url: shareUrl }).catch(() => {});
      }
      break;
  }
};

export const formatPrice = (price, currency = "₹") => {
  if (price === null || price === undefined || price === "") return "";
  if (typeof price === "number") {
    return `${currency}${price.toFixed(2)}`;
  }
  const str = String(price).trim();
  if (
    str.startsWith("₹") ||
    str.startsWith("$") ||
    str.startsWith("€") ||
    str.startsWith("£")
  ) {
    return str;
  }
  return `${currency}${str}`;
};

export const navigateToCategory = (navigate, cat) => {
  if (!navigate || !cat) return;
  const query =
    typeof cat === "object"
      ? cat.categoryParam || cat.name || cat.title || cat.slug || cat.id
      : cat;
  const catId = typeof cat === "object" ? cat.id : undefined;
  navigate(`/product?category=${encodeURIComponent(query)}`, {
    state: {
      categoryId: catId ? String(catId) : undefined,
      categoryName: query,
    },
  });
};

export const navigateToProduct = (navigate, item) => {
  if (!navigate || !item) return;
  const slug = typeof item === "object" ? getItemSlug(item) || item.id : item;
  navigate(
    `/product/${slug}`,
    typeof item === "object" ? { state: { product: item } } : undefined,
  );
};

export const scrollToTop = (behavior = "smooth") => {
  if (typeof window !== "undefined") {
    const beh = typeof behavior === "string" ? behavior : "smooth";
    window.scrollTo({ top: 0, behavior: beh });
  }
};

export const getSocialLinks = () => {
  const env = import.meta.env;
  return [
    {
      id: "instagram",
      icon: "Instagram",
      bg: "insta",
      url: env.VITE_SOCIAL_INSTAGRAM,
    },
    {
      id: "youtube",
      icon: "YouTube",
      bg: "danger",
      url: env.VITE_SOCIAL_YOUTUBE,
    },
    {
      id: "facebook",
      icon: "Facebook",
      bg: "info",
      url: env.VITE_SOCIAL_FACEBOOK,
    },
    {
      id: "whatsapp",
      icon: "WhatsApp",
      bg: "success",
      url: env.VITE_SOCIAL_WHATSAPP,
    },
    {
      id: "linkedin",
      icon: "LinkedIn",
      bg: "info",
      url: env.VITE_SOCIAL_LINKEDIN,
    },
    {
      id: "twitter",
      icon: "Twitter",
      bg: "dark",
      url: env.VITE_SOCIAL_TWITTER,
    },
  ].filter((item) => item.url?.trim());
};

export const SectionFallback = React.memo(({ minHeight = "100px" }) =>
  React.createElement("div", { className: "w-full", style: { minHeight } }),
);
SectionFallback.displayName = "SectionFallback";
export const Fallback = SectionFallback;

const cmsCache = new Map();

export const getCmsData = (sectionName, data = cmsData) => {
  if (data && typeof data.getText === "function") return data;

  const cacheKey = !data || data === cmsData ? sectionName : null;
  if (cacheKey && cmsCache.has(cacheKey)) {
    return cmsCache.get(cacheKey);
  }

  let section = null;
  if (data && Array.isArray(data.cms)) {
    section = data;
  } else {
    const list = Array.isArray(data) ? data : Object.values(data || {});
    section =
      list.find(
        (item) =>
          item?.section?.toLowerCase() === sectionName?.toLowerCase() ||
          item?._id?.toLowerCase() === sectionName?.toLowerCase(),
      ) || null;
  }
  const items = section?.cms || [];

  const getText = (idOrLabel, fallback = "") =>
    items.find(
      (i) =>
        i.cmsId === idOrLabel ||
        i.label?.toLowerCase() === String(idOrLabel).toLowerCase(),
    )?.text ?? fallback;

  const getImage = (idOrLabel, fallback = null) => {
    const item = items.find(
      (i) =>
        i.cmsId === idOrLabel ||
        i.label?.toLowerCase() === String(idOrLabel).toLowerCase(),
    );
    return item?.image ?? (typeof item?.url === "string" ? item : fallback);
  };

  const getArray = (idOrLabel, fallback = []) =>
    items.find(
      (i) =>
        i.cmsId === idOrLabel ||
        i.label?.toLowerCase() === String(idOrLabel).toLowerCase(),
    )?.data ?? fallback;

  const getButton = (
    idOrLabel = "Buttons",
    fallbackText = "",
    fallbackLink = "",
  ) => {
    const btn = items.find(
      (i) => i.cmsId === idOrLabel || i.label?.toLowerCase().includes("button"),
    );
    const arr = btn?.data || [];
    const text =
      arr.find(
        (b) =>
          b.label?.toLowerCase().includes("text") ||
          b.cmsId?.toLowerCase().includes("001"),
      )?.text ||
      btn?.text ||
      fallbackText;
    const link =
      arr.find(
        (b) =>
          b.label?.toLowerCase().includes("link") ||
          b.cmsId?.toLowerCase().includes("002"),
      )?.text ||
      btn?.link ||
      fallbackLink ||
      "/product";
    return { text, link };
  };

  const dataMap = {};
  items.forEach((i) => {
    if (!i.cmsId) return;
    if (i.type === "text") {
      dataMap[i.cmsId] = i.text ?? "";
    } else if (i.type === "image") {
      dataMap[i.cmsId] = i.image ?? (typeof i.url === "string" ? i : null);
    } else if (i.type === "array") {
      const isBtn =
        i.label?.toLowerCase().includes("button") ||
        i.cmsId?.toLowerCase().includes("btn") ||
        i.cmsId?.toLowerCase().includes("005");
      dataMap[i.cmsId] = isBtn ? getButton(i.cmsId) : i.data;
    }
  });

  const result = {
    section,
    items,
    getText,
    getImage,
    getArray,
    getButton,
    ...dataMap,
  };
  if (cacheKey) {
    cmsCache.set(cacheKey, result);
  }
  return result;
};

export const getCurrentUser = () => {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    const raw = localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const setCurrentUser = (user) => {
  try {
    if (typeof window === "undefined" || !window.localStorage) return;
    if (user) {
      localStorage.setItem("user", JSON.stringify(user));
    } else {
      localStorage.removeItem("user");
    }
  } catch {}
};

export const getCurrentRole = () => {
  const user = getCurrentUser();
  return user?.rolename || user?.role || "";
};

export const isAdminOrDevAdmin = (userOrRole) => {
  const roleStr =
    typeof userOrRole === "string"
      ? userOrRole
      : userOrRole?.rolename ||
        userOrRole?.role ||
        userOrRole?.name ||
        getCurrentRole();
  const normalized = String(roleStr || "")
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, "");
  return (
    normalized === "admin" ||
    normalized === "devadmin" ||
    normalized === "superadmin"
  );
};

export const isFullAccess = (permsOrRole) => {
  if (!permsOrRole) return false;
  if (Array.isArray(permsOrRole)) {
    return permsOrRole.some((p) => {
      const s = String(
        typeof p === "object" ? p?.page || p?.name || p?.permission || "" : p,
      ).toLowerCase();
      return s === "full_access" || s === "fullaccess" || s === "*";
    });
  }
  if (typeof permsOrRole === "object") {
    return (
      isFullAccess(permsOrRole.pages) || isFullAccess(permsOrRole.permissions)
    );
  }
  const s = String(permsOrRole).toLowerCase();
  return s === "full_access" || s === "fullaccess" || s === "*";
};

export const hasPermission = (userOrRole, permission) => {
  if (!permission) return true;
  if (isAdminOrDevAdmin(userOrRole) || isFullAccess(userOrRole)) return true;
  const perms = userOrRole?.permissions;
  if (Array.isArray(perms)) {
    return perms.some(
      (p) => String(p).toLowerCase() === String(permission).toLowerCase(),
    );
  }
  return false;
};

export const canPerformAction = (userOrRole, action, _entity) => {
  if (isAdminOrDevAdmin(userOrRole) || isFullAccess(userOrRole)) return true;
  if (!action) return true;
  const act = String(action).toLowerCase();
  if (act === "view") return true;
  return hasPermission(userOrRole, act);
};

export const useCurrentUser = () => {
  const authUser = useSelector((state) => state?.auth?.user);
  const user = authUser || getCurrentUser();
  const role = user?.rolename || user?.role || "";
  return { user, role };
};

export const showToast = (message, type = "success") => {
  if (typeof window === "undefined") return;
  const detail = typeof message === "object" ? message : { message, type };
  window.dispatchEvent(new CustomEvent("toast", { detail }));
};

export const maskContact = (value = "") => {
  const str = String(value || "").trim();
  if (!str) return "";
  if (str.includes("@")) {
    const [name, domain] = str.split("@");
    return `${name.slice(0, 2)}${"•".repeat(Math.max(3, name.length - 2))}@${domain}`;
  }
  const digits = str.replace(/\D/g, "");
  if (digits.length >= 10) {
    const local = digits.slice(-10);
    return `+91 ${local.slice(0, 2)}${"•".repeat(5)}${local.slice(-3)}`;
  }
  return str;
};

export const getCachedRoles = () => {
  try {
    const raw =
      typeof window !== "undefined" && localStorage.getItem("cachedRoles");
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore */
  }
  return [];
};

const SAVED_ACCOUNTS_KEY = "savedAccounts";

export const getAccountId = (user) =>
  String(user?._id?.$oid || user?._id || user?.id || user?.mobile || user?.email || "").trim();

export const getSavedAccounts = () => {
  try {
    if (typeof window === "undefined" || !window.localStorage) return [];
    const raw = localStorage.getItem(SAVED_ACCOUNTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeSavedAccounts = (list) => {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(list));
    }
  } catch {
    /* ignore */
  }
};

export const upsertSavedAccount = (user, tokenOverride) => {
  const id = getAccountId(user);
  if (!id || typeof window === "undefined" || !window.localStorage) return;
  const token = tokenOverride || localStorage.getItem("token") || "";
  const entry = {
    ...user,
    id,
    fullname: user.fullname || user.name || "Customer",
    name: user.fullname || user.name || "Customer",
    email: user.email || "",
    mobile: user.mobile || "",
    image: user.image || user.avatar || "",
    verified: Boolean(user.isOtpVerified ?? user.verified),
    ...(token ? { token } : {}),
  };
  const next = [entry, ...getSavedAccounts().filter((acc) => getAccountId(acc) !== id)];
  writeSavedAccounts(next);
  window.dispatchEvent(new Event("auth-user-changed"));
};

export const switchAccountSession = (accountId) => {
  if (typeof window === "undefined" || !window.localStorage) return null;
  const target = getSavedAccounts().find((acc) => getAccountId(acc) === String(accountId));
  if (!target || !target.token) return null;
  localStorage.setItem("token", target.token);
  setCurrentUser(target);
  window.dispatchEvent(new Event("auth-user-changed"));
  return target;
};

export const signOutCurrentAccount = () => {
  const currentId = getAccountId(getCurrentUser());
  const remaining = getSavedAccounts().filter((acc) => getAccountId(acc) !== currentId);
  writeSavedAccounts(remaining);
  const next = remaining.find((acc) => Boolean(acc.token)) || null;
  if (typeof window !== "undefined" && window.localStorage) {
    if (next) {
      localStorage.setItem("token", next.token);
      setCurrentUser(next);
    } else {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      localStorage.removeItem("appState");
    }
    window.dispatchEvent(new Event("auth-user-changed"));
  }
  return { switchedTo: next };
};

export const signOutAllAccounts = () => {
  if (typeof window === "undefined" || !window.localStorage) return;
  localStorage.removeItem(SAVED_ACCOUNTS_KEY);
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  localStorage.removeItem("appState");
  window.dispatchEvent(new Event("auth-user-changed"));
};

export const fileToBase64 = (file) =>
  new Promise((resolve, reject) => {
    if (!file || typeof FileReader === "undefined") return resolve("");
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });

const SOCIAL_KEYS = [
  "website",
  "gst",
  "instagram",
  "whatsapp",
  "facebook",
  "youtube",
  "linkedin",
  "twitter",
  "enquirycontact",
  "enquiryemail",
  "workinghours",
];

const normalizeSocialKey = (k) => String(k || "").replace(/[\s_-]+/g, "").trim().toLowerCase();

const toExternalHref = (prefix, val) => {
  const s = String(val || "").trim();
  if (!s) return "#";
  if (/^https?:\/\//i.test(s)) return s;
  return `${prefix}${s.replace(/^[@/]+/, "")}`;
};

export const SOCIAL_HANDLES_CONFIG = [
  { key: "instagram", label: "Instagram", icon: "Instagram", bgClass: "bg-primary", getHref: (v) => toExternalHref("https://instagram.com/", v) },
  {
    key: "whatsapp",
    label: "WhatsApp",
    icon: "WhatsApp",
    bgClass: "bg-success",
    getHref: (v) => {
      const s = String(v || "").trim();
      if (/^https?:\/\//i.test(s)) return s;
      const digitsOnly = s.replace(/\D/g, "");
      return /^[+\d\s()-]{7,}$/.test(s) && digitsOnly.length >= 7
        ? `https://wa.me/${digitsOnly}`
        : toExternalHref("https://", s);
    },
  },
  { key: "facebook", label: "Facebook", icon: "FacebookCircle", bgClass: "bg-info", getHref: (v) => toExternalHref("https://facebook.com/", v) },
  { key: "youtube", label: "YouTube", icon: "YouTube", bgClass: "bg-danger", getHref: (v) => toExternalHref("https://youtube.com/", v) },
  { key: "linkedin", label: "LinkedIn", icon: "LinkedIn", bgClass: "bg-info", getHref: (v) => toExternalHref("https://linkedin.com/in/", v) },
  { key: "twitter", label: "Twitter / X", icon: "Twitter", bgClass: "bg-dark", getHref: (v) => toExternalHref("https://x.com/", v) },
];

export const parseSocialArray = (social = []) => {
  const out = Object.fromEntries(SOCIAL_KEYS.map((k) => [k, ""]));
  if (social && !Array.isArray(social) && typeof social === "object") {
    Object.entries(social).forEach(([rawK, rawV]) => {
      const k = normalizeSocialKey(rawK);
      if (k in out && rawV) out[k] = String(rawV);
    });
    return out;
  }
  (Array.isArray(social) ? social : []).forEach((item) => {
    if (typeof item === "string") {
      const idx = item.indexOf(":");
      if (idx > 0) {
        const key = normalizeSocialKey(item.slice(0, idx));
        if (key in out) out[key] = item.slice(idx + 1).trim();
      }
    } else if (item && typeof item === "object") {
      const namedKey = normalizeSocialKey(item.name || item.platform || item.type || item.key || "");
      const namedVal = item.url ?? item.value ?? item.handle ?? "";
      if (namedKey in out && namedVal) {
        out[namedKey] = String(namedVal);
      } else {
        Object.entries(item).forEach(([rawK, rawV]) => {
          const key = normalizeSocialKey(rawK);
          if (key in out && rawV) out[key] = String(rawV);
        });
      }
    }
  });
  return out;
};

export const formatSocialArray = (obj = {}) =>
  SOCIAL_KEYS.reduce((acc, key) => {
    const val = String(obj?.[key] || "").trim();
    if (val) acc.push({ name: key, url: val });
    return acc;
  }, []);

export const getInitials = (name = "C") => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  return parts.length > 1
    ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    : String(name).slice(0, 2).toUpperCase() || "C";
};

export const digits = (v) => String(v || "").replace(/\D/g, "");

export const isPhoneMatch = (a, b) => {
  const x = digits(a);
  const y = digits(b);
  return Boolean(x && y && (x === y || x.slice(-10) === y.slice(-10)));
};

export const isVendorUser = (u) =>
  String(u?.role || u?.rolename || u?.roleName || u?.roleId?.rolename || u?.roleId?.name || "")
    .trim()
    .toLowerCase() === "vendor";

export const findVendorByMobile = (list = [], vendorMobile) => {
  const active = list.filter((u) => u && !u.isDeleted && u.isActive !== false && isPhoneMatch(u.mobile || u.phone, vendorMobile));
  return active.find(isVendorUser) || active[0] || null;
};

export const pickUrl = (v) => {
  const item = Array.isArray(v) ? v[0] : v;
  if (typeof item === "string") return item.trim();
  if (item && typeof item === "object") {
    return String(item.url || item.src || item.path || item.secure_url || item.preview || "").trim();
  }
  return "";
};

export const parseVendorConfig = (cfg) =>
  Array.isArray(cfg)
    ? cfg.reduce((acc, c) => (c?.name ? { ...acc, [c.name]: c.value } : acc), {})
    : cfg && typeof cfg === "object"
      ? cfg
      : {};

export const unwrapUserList = (res) => {
  const top = res?.data !== undefined && !Array.isArray(res) ? res.data : res;
  if (Array.isArray(top)) return top;
  if (!top || typeof top !== "object") return [];
  for (const key of ["users", "data", "items", "results", "docs", "records", "list"]) {
    if (Array.isArray(top[key])) return top[key];
    if (top[key] && typeof top[key] === "object" && (top[key]._id || top[key].mobile)) return [top[key]];
  }
  if (top.user && typeof top.user === "object") return [top.user];
  return top._id || top.id || top.mobile ? [top] : [];
};

export const matchesVendorRef = (item, vendorUser, vendorMobile) => {
  if (!vendorMobile) return true;
  const refs = [item?.vendorBy, item?.VendorBy, item?.createdBy, item?.createdby].filter(Boolean);
  if (!refs.length) return true;
  const vIds = [vendorUser?._id, vendorUser?.id].filter(Boolean).map(String);
  return refs.some((r) =>
    typeof r === "string"
      ? vIds.includes(r) || isPhoneMatch(r, vendorMobile)
      : ((r?._id || r?.id) && vIds.includes(String(r._id || r.id))) || isPhoneMatch(r?.mobile || r?.phone, vendorMobile)
  );
};

export const formatVendorAddress = (addr) => {
  if (!addr) return "";
  if (typeof addr === "string") return addr;
  if (Array.isArray(addr)) return formatVendorAddress(addr.find(Boolean));
  return typeof addr === "object"
    ? [addr.street || addr.line1, addr.city, addr.state, addr.pincode].filter(Boolean).join(", ")
    : "";
};

export const buildProfileSummary = (user, resolveImg = (v) => v) => {
  const name = (user?.fullname || user?.name || "Customer").trim();
  const rawHandle =
    user?.username ||
    (user?.email && String(user.email).includes("@") ? String(user.email).split("@")[0] : "") ||
    user?.rolename ||
    user?.role ||
    "";
  return {
    name,
    initials: getInitials(name),
    subtext: user?.mobile || user?.email || "",
    email: user?.email || "",
    handle: rawHandle ? `@${String(rawHandle).replace(/^@/, "").toLowerCase()}` : "",
    image: resolveImg(user?.image || user?.avatar || user?.profileImage || ""),
  };
};

export const buildAccountSwitcherList = (savedAccounts = [], currentUser, userKey, profile, resolveImg = (v) => v) => {
  const hasCurrent = Boolean(userKey && savedAccounts.some((acc) => String(acc.id) === userKey));
  const fallback = currentUser
    ? [
        {
          id: userKey || "current",
          name: profile?.name,
          subtext: currentUser?.email || currentUser?.mobile || profile?.subtext,
          image: currentUser?.image || currentUser?.avatar || currentUser?.profileImage || "",
          verified: Boolean(currentUser?.isOtpVerified ?? currentUser?.verified),
        },
      ]
    : [];
  const entries = hasCurrent ? savedAccounts : [...fallback, ...savedAccounts];
  return entries.map((acc) => {
    const name = acc.fullname || acc.name || "Customer";
    return {
      id: acc.id,
      name,
      initials: getInitials(name),
      subtext: acc.email || acc.mobile || acc.subtext || "",
      image: resolveImg(acc.image || acc.avatar || ""),
      verified: Boolean(acc.verified),
      active: Boolean(userKey && String(acc.id) === userKey) || (!userKey && entries.length === 1),
    };
  });
};

export const buildDynamicMegaMenu = (categoriesList = [], productsList = [], resolveImg = (v) => v) => {
  const menu = {};
  const realProducts = (productsList || []).filter((p) => !p.isBanner && !p.isDeleted && p.isActive !== false);

  const formatMegaProduct = (p) => {
    const name = p.productName || p.name || p.title || "";
    const id = String(p.id || p._id || name.toLowerCase().replace(/[^a-z0-9]/g, "-"));
    return {
      title: name,
      name,
      image: resolveImg(p.image),
      href: `/product/${id}`,
      badge: p.badge?.text,
      price: p.priceFormatted || (p.rawPrice ? `₹${p.rawPrice}` : p.price && p.price !== "-" ? p.price : null),
    };
  };

  (categoriesList || [])
    .filter((cat) => cat && !cat.isDeleted && cat.isActive !== false)
    .forEach((cat) => {
    const catName = cat.categoryName || cat.name || cat.title || "";
    const catId = String(cat.id || cat._id || "");
    const key = cat.megaMenuKey || cat.slug || catId || catName.toLowerCase().replace(/[^a-z0-9]/g, "-");
    const catProducts = realProducts.filter(
      (p) =>
        String(p.categoryId?._id || p.categoryId || "") === catId ||
        String(p.category || p.categoryName || "").toLowerCase() === catName.toLowerCase() ||
        p.megaMenuKey === key
    );

    const subCatMap = new Map();
    (cat.subCategories || [])
      .filter((sub) => typeof sub === "string" || (sub && !sub.isDeleted && sub.isActive !== false))
      .slice(0, 4)
      .forEach((sub) => {
      const subId = typeof sub === "string" ? sub.toLowerCase().replace(/[^a-z0-9]/g, "-") : String(sub.id || sub._id);
      const subName = typeof sub === "string" ? sub : (sub.name || sub.categoryName || sub.title);
      subCatMap.set(subId, { id: subId, name: subName, badge: null, items: [] });
    });

    catProducts.forEach((p) => {
      const pSubId = String(p.subCategoryId || "").toLowerCase();
      const pSubName = String(p.subCategory || "").toLowerCase();
      const pName = String(p.productName || p.name || p.title || "").toLowerCase();

      let targetSubId = [...subCatMap.entries()].find(([, sub]) => {
        const s = sub.name.toLowerCase();
        return pSubId === s || pSubName === s || pSubName.includes(s) || s.includes(pSubName) || pName.includes(s);
      })?.[0];

      if (!targetSubId && subCatMap.size < 4) {
        targetSubId = p.subCategoryId || (p.subCategory ? p.subCategory.toLowerCase().replace(/[^a-z0-9]/g, "-") : `sub-${subCatMap.size + 1}`);
        subCatMap.set(targetSubId, {
          id: targetSubId,
          name: p.subCategory || p.productName || p.name,
          badge: p.badge?.text || null,
          items: [],
        });
      }

      const subObj = targetSubId && subCatMap.get(targetSubId);
      if (subObj && subObj.items.length < 4) subObj.items.push(formatMegaProduct(p));
    });

    menu[key] = {
      id: catId,
      name: catName,
      categories: Array.from(subCatMap.values()).slice(0, 4).map((sub) => ({
        ...sub,
        items: sub.items.length ? sub.items.slice(0, 4) : catProducts.slice(0, 4).map(formatMegaProduct),
      })),
    };
  });

  return menu;
};

/** Returns vendor enquiry contact, enquiry email, working hours, and formatted address for Connect and Footer. */
export const getVendorContactInfo = (vendorUser) => {
  const social = parseSocialArray(vendorUser?.social);
  return {
    workingHours: String(social.workinghours || "").trim(),
    enquiryContact: String(social.enquirycontact || "").trim(),
    enquiryEmail: String(social.enquiryemail || "").trim(),
    address: String(formatVendorAddress(vendorUser?.address) || "").trim(),
  };
};

/** Returns an array of non-empty formatted addresses from user profile data. */
export const extractUserAddresses = (addr) => {
  if (!addr) return [];
  if (Array.isArray(addr)) return addr.flatMap((item) => extractUserAddresses(item)).filter(Boolean);
  if (typeof addr === "string") {
    const trimmed = addr.trim();
    if (!trimmed) return [];
    if ((trimmed.startsWith("{") && trimmed.endsWith("}")) || (trimmed.startsWith("[") && trimmed.endsWith("]"))) {
      try {
        return extractUserAddresses(JSON.parse(trimmed));
      } catch {
        return [trimmed];
      }
    }
    return [trimmed];
  }
  if (typeof addr === "object") {
    const formatted = [addr.street || addr.line1, addr.apt || addr.line2, addr.city, addr.state, addr.pincode || addr.postalCode || addr.zip]
      .map((s) => String(s || "").trim())
      .filter(Boolean)
      .join(", ");
    return formatted ? [formatted] : [];
  }
  return [];
};

/** Formats stored user/profile address (string, JSON string, array, or { street, apt, city, state, pincode } object). */
export const extractUserAddress = (addr) => extractUserAddresses(addr)[0] || "";

/** Builds vendor & creator attribution fields shared by public enquiry and product order lead payloads. */
export const buildLeadMeta = ({ vendorUser, vendorMobile, currentUser } = {}) => {
  const vendorId = vendorUser?._id || vendorUser?.id || "";
  const createdBy = currentUser?._id || currentUser?.id || "";
  const mobile = String(vendorMobile || vendorUser?.mobile || "").trim();
  return {
    ...(mobile ? { clientKey: mobile, vendorMobile: mobile } : {}),
    ...(vendorId ? { vendorBy: vendorId } : {}),
    ...(createdBy ? { createdBy } : {}),
  };
};
