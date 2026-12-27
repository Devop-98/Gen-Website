import { io } from "socket.io-client";
import { apiSlice } from "./apiSlice.js";
import { store } from "../app/server/store.js";

const SOCKET_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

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

let socketInstance = null;
let connectedKey = null;

const getToken = () => {
  if (typeof window === "undefined") return "";
  const raw = window.localStorage.getItem("token") || "";
  return raw && raw !== "null" && raw !== "undefined" ? raw : "";
};

export const disconnectRealtimeSocket = () => {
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
  if (socketInstance) disconnectRealtimeSocket();

  connectedKey = nextKey;
  socketInstance = io(SOCKET_URL, {
    path: "/socket.io",
    auth: token ? { token, website: true } : { website: true },
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionDelay: 2000,
  });

  socketInstance.on("realtime:update", (payload = {}) => {
    const tags = new Set(ENTITY_TAGS[payload.entityType] || []);
    if (payload?.data?.hasNotification) tags.add("Notification");
    if (tags.size > 0) {
      store.dispatch(apiSlice.util.invalidateTags(Array.from(tags)));
    }
    window.dispatchEvent(new CustomEvent("realtime-entity-updated", { detail: payload }));
  });

  return socketInstance;
};
