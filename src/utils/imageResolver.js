const getEnv = (key, fallback = "") =>
  (typeof import.meta !== "undefined" && import.meta.env && import.meta.env[key]) ||
  (typeof process !== "undefined" && process.env && process.env[key]) ||
  fallback;

const VITE_IMAGE = getEnv(
  "VITE_IMAGE",
  "https://raw.githubusercontent.com/Rstar-1/generic_images/refs/heads/main/ashmita/"
);

const parseImageTokens = () => {
  const raw = getEnv("VITE_IMAGE_TOKENS", "");
  if (!raw || typeof raw !== "string") return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
};

const IMAGE_TOKENS = parseImageTokens();

export const resolveImagePath = (path) => {
  if (!path) return "";
  if (typeof path !== "string") return path;

  const trimmed = path.trim();
  if (!trimmed) return "";

  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("//")
  ) {
    return trimmed;
  }

  const [rawBase, rawQuery] = VITE_IMAGE.split("?");
  const base = rawBase.replace(/\/+$/, "");
  const cleanPath = trimmed
    .replace(/^(\.\.\/|\.\/)+assets\//, "")
    .replace(/^\/?(src\/)?assets\//, "")
    .replace(/^\/+/, "");

  const resolved = base ? `${base}/${cleanPath}` : `/${cleanPath}`;
  if (resolved.includes("token=")) return resolved;

  const [pathOnly] = cleanPath.split("?");
  const fileName = pathOnly.split("/").pop();
  const perFileToken = IMAGE_TOKENS[pathOnly] || IMAGE_TOKENS[fileName];

  if (perFileToken) {
    return `${resolved}${resolved.includes("?") ? "&" : "?"}token=${perFileToken}`;
  }

  if (!rawQuery) return resolved;
  return `${resolved}${resolved.includes("?") ? "&" : "?"}${rawQuery}`;
};

export const getGitHubMediaProxyUrl = () => null;

export const carpetPatchBanner =
  "https://images.unsplash.com/photo-1565793298595-6a879b1d9492?auto=format&fit=crop&w=1600&q=80";

export default resolveImagePath;
