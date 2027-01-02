import { io } from "socket.io-client";
import { apiSlice } from "./apiSlice.js";
import { store } from "../app/server/store.js";
import { resolveImagePath } from "../utils/imageResolver.js";
import {
  fetchProducts,
  upsertProduct,
  removeProduct,
} from "../feature/productSlice.js";
import {
  fetchProductCategories,
  upsertProductCategory,
  removeProductCategory,
} from "../feature/productCategorySlice.js";
import {
  fetchBlogs,
  upsertBlog,
  removeBlog,
} from "../feature/blogSlice.js";
import {
  fetchBlogCategories,
  upsertBlogCategory,
  removeBlogCategory,
} from "../feature/blogCategorySlice.js";
import {
  fetchSeos,
  upsertSeo,
  removeSeo,
} from "../feature/seoSlice.js";
import {
  fetchUsers,
  upsertUser,
  removeUser,
} from "../feature/userSlice.js";

const SOCKET_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
const VENDOR_MOBILE = String(import.meta.env.VITE_VENDOR || "").trim();
const CATALOG_PARAMS = {
  limit: 100,
  isDeleted: false,
  isActive: true,
  website: true,
  ...(VENDOR_MOBILE && { vendorMobile: VENDOR_MOBILE }),
};
const USER_PARAMS = {
  limit: 100,
  isDeleted: false,
  isActive: true,
  website: true,
  ...(VENDOR_MOBILE && { mobile: VENDOR_MOBILE }),
};

const ENTITY_TAGS = {
  Product: ["Product", "ProductCategory"],
  ProductCategory: ["ProductCategory"],
  Blog: ["Blog", "BlogCategory"],
  BlogCategory: ["BlogCategory"],
  Lead: ["Lead"],
  Notification: ["Notification"],
  SEO: ["SEO"],
  User: ["User"],
  Role: ["Role"],
  Review: ["Review", "Product"],
};

const SLICE_SYNC = {
  Product: {
    upsert: upsertProduct,
    remove: removeProduct,
    refetch: [
      () => store.dispatch(fetchProducts(CATALOG_PARAMS)),
      () => store.dispatch(fetchProductCategories(CATALOG_PARAMS)),
    ],
  },
  ProductCategory: {
    upsert: upsertProductCategory,
    remove: removeProductCategory,
    refetch: [() => store.dispatch(fetchProductCategories(CATALOG_PARAMS))],
  },
  Blog: {
    upsert: upsertBlog,
    remove: removeBlog,
    refetch: [
      () => store.dispatch(fetchBlogs(CATALOG_PARAMS)),
      () => store.dispatch(fetchBlogCategories(CATALOG_PARAMS)),
    ],
  },
  BlogCategory: {
    upsert: upsertBlogCategory,
    remove: removeBlogCategory,
    refetch: [() => store.dispatch(fetchBlogCategories(CATALOG_PARAMS))],
  },
  SEO: {
    upsert: upsertSeo,
    remove: removeSeo,
    refetch: [() => store.dispatch(fetchSeos(CATALOG_PARAMS))],
  },
  User: {
    upsert: upsertUser,
    remove: removeUser,
    refetch: [() => store.dispatch(fetchUsers(USER_PARAMS))],
  },
  Review: {
    refetch: [() => store.dispatch(fetchProducts(CATALOG_PARAMS))],
  },
};

let socketInstance = null;
let connectedKey = null;
let socketConnected = false;
let fallbackInterval = null;
let focusBound = false;
let lastFallbackAt = 0;
let broadcastChannel = null;
const refreshTimers = new Map();
const preloadedUrls = new Set();

const preloadImageUrls = (urls = []) => {
  if (typeof window === "undefined" || typeof window.Image !== "function") return;
  urls.forEach((raw) => {
    const resolved = resolveImagePath(raw);
    if (!resolved || /\.(mp4|webm|ogg)($|\?|#)/i.test(resolved) || preloadedUrls.has(resolved)) return;
    if (preloadedUrls.size > 120) preloadedUrls.clear();
    preloadedUrls.add(resolved);
    const img = new window.Image();
    img.decoding = "async";
    img.src = resolved;
  });
};

const preloadRecordImages = (record) => {
  if (!record || typeof record !== "object") return;
  preloadImageUrls([
    record.image,
    record.alternatelogo,
    ...(Array.isArray(record.images) ? record.images : []),
  ]);
};

const getToken = () => {
  if (typeof window === "undefined") return "";
  const raw = window.localStorage.getItem("token") || "";
  return raw && raw !== "null" && raw !== "undefined" ? raw : "";
};

const extractEntityRecord = (payload = {}) => {
  const candidate = payload?.record || payload?.item || payload?.entity || payload?.data;
  if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) return null;
  if (
    candidate._id ||
    candidate.id ||
    candidate.productName ||
    candidate.categoryName ||
    candidate.blogName ||
    candidate.fullname
  ) {
    return candidate;
  }
  return null;
};

const scheduleEntityRefetch = (entityType) => {
  const cfg = SLICE_SYNC[entityType];
  if (!cfg?.refetch?.length) return;
  const existing = refreshTimers.get(entityType);
  if (existing) window.clearTimeout(existing);
  const timer = window.setTimeout(() => {
    refreshTimers.delete(entityType);
    Promise.allSettled(cfg.refetch.map((fn) => fn())).then(() => {
      const state = store.getState();
      if (entityType === "Product" || entityType === "ProductCategory") {
        (state.products?.products || []).slice(0, 12).forEach(preloadRecordImages);
      }
    });
  }, 120);
  refreshTimers.set(entityType, timer);
};

const applyRealtimePayload = (payload = {}, { emitEvent = true } = {}) => {
  const entityType = payload?.entityType;
  const tags = new Set(ENTITY_TAGS[entityType] || []);
  if (payload?.data?.hasNotification) tags.add("Notification");
  if (tags.size > 0) {
    store.dispatch(apiSlice.util.invalidateTags(Array.from(tags)));
  }

  const sync = SLICE_SYNC[entityType];
  const record = extractEntityRecord(payload);
  if (sync && record) {
    const isDelete = payload?.action === "deleted" || record.isDeleted === true || record.isActive === false;
    if (isDelete && sync.remove) {
      store.dispatch(sync.remove(record._id || record.id));
    } else if (sync.upsert) {
      store.dispatch(sync.upsert(record));
      preloadRecordImages(record);
    }
  }

  if (entityType) {
    scheduleEntityRefetch(entityType);
  }

  if (emitEvent && typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("realtime-entity-updated", { detail: payload }));
  }
};

const runFallbackSync = (force = false) => {
  if (typeof window === "undefined" || socketConnected) return;
  if (!force && document.visibilityState !== "visible") return;
  const now = Date.now();
  if (!force && now - lastFallbackAt < 3000) return;
  lastFallbackAt = now;

  store.dispatch(fetchProducts(CATALOG_PARAMS)).then((res) => {
    const list = res?.payload?.items;
    if (Array.isArray(list)) list.slice(0, 12).forEach(preloadRecordImages);
  }).catch(() => {});
  store.dispatch(fetchProductCategories(CATALOG_PARAMS)).catch(() => {});
};

const onVisibilityOrFocus = () => {
  if (typeof document !== "undefined" && document.visibilityState === "visible" && !socketConnected) {
    runFallbackSync(false);
    window.dispatchEvent(new CustomEvent("realtime-entity-updated", { detail: { entityType: "User", source: "focus" } }));
  }
};

const startFallbackSync = () => {
  if (typeof window === "undefined") return;
  if (!focusBound) {
    focusBound = true;
    window.addEventListener("focus", onVisibilityOrFocus);
    document.addEventListener("visibilitychange", onVisibilityOrFocus);
    if (typeof BroadcastChannel !== "undefined" && !broadcastChannel) {
      broadcastChannel = new BroadcastChannel("gen-realtime-sync");
      broadcastChannel.onmessage = (e) => {
        if (e?.data) applyRealtimePayload(e.data);
      };
    }
  }
  if (!fallbackInterval) {
    fallbackInterval = window.setInterval(() => runFallbackSync(false), 12000);
  }
};

const stopFallbackSync = () => {
  if (fallbackInterval) {
    window.clearInterval(fallbackInterval);
    fallbackInterval = null;
  }
};

export const disconnectRealtimeSocket = () => {
  socketConnected = false;
  stopFallbackSync();
  if (focusBound && typeof window !== "undefined") {
    focusBound = false;
    window.removeEventListener("focus", onVisibilityOrFocus);
    document.removeEventListener("visibilitychange", onVisibilityOrFocus);
  }
  if (broadcastChannel) {
    broadcastChannel.close();
    broadcastChannel = null;
  }
  refreshTimers.forEach((t) => window.clearTimeout(t));
  refreshTimers.clear();
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
  connectedKey = null;
};

export const connectRealtimeSocket = () => {
  if (typeof window === "undefined") return null;
  const token = getToken();
  const nextKey = token || "__public__";
  if (socketInstance && connectedKey === nextKey) return socketInstance;
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }

  connectedKey = nextKey;
  socketConnected = false;
  socketInstance = io(SOCKET_URL, {
    path: "/socket.io",
    auth: token
      ? { token, website: true, ...(VENDOR_MOBILE && { vendorMobile: VENDOR_MOBILE }) }
      : { website: true, ...(VENDOR_MOBILE && { vendorMobile: VENDOR_MOBILE }) },
    query: {
      website: "true",
      ...(VENDOR_MOBILE && { vendorMobile: VENDOR_MOBILE }),
    },
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionAttempts: token ? Infinity : 2,
    reconnectionDelay: 2000,
    reconnectionDelayMax: 15000,
  });

  socketInstance.on("connect", () => {
    socketConnected = true;
    stopFallbackSync();
  });

  socketInstance.on("disconnect", () => {
    socketConnected = false;
    startFallbackSync();
  });

  socketInstance.on("connect_error", (err) => {
    socketConnected = false;
    const msg = String(err?.message || "");
    if (/unauthoriz|auth|jwt|token/i.test(msg) && !token && socketInstance) {
      socketInstance.io?.reconnection?.(false);
      socketInstance.disconnect();
    }
    startFallbackSync();
  });

  socketInstance.on("realtime:update", (payload = {}) => {
    applyRealtimePayload(payload);
  });

  return socketInstance;
};
