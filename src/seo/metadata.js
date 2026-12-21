import seoConfig from "./seoConfig";
import { resolveImagePath } from "../utils/imageResolver";

export function buildMetadata({ path = "/" } = {}) {
  const cleanPath = path === "/" ? "/" : path.replace(/\/+$/, "");
  const routeMeta =
    seoConfig.routes?.[cleanPath] ||
    Object.entries(seoConfig.routes || {}).find(([key]) => key !== "/" && cleanPath.startsWith(key))?.[1] ||
    {};

  const siteUrl = (seoConfig.siteUrl || "https://ashmitavinyls.com").replace(/\/+$/, "");
  const canonical = `${siteUrl}${cleanPath === "/" ? "/" : cleanPath}`;
  const image = resolveImagePath(routeMeta.image || seoConfig.defaultImage);

  return {
    siteName: seoConfig.siteName,
    title: routeMeta.title || seoConfig.defaultTitle,
    description: routeMeta.description || seoConfig.defaultDescription,
    keywords: routeMeta.keywords || seoConfig.defaultKeywords,
    canonical,
    type: routeMeta.type || "website",
    image,
    language: seoConfig.language || "en_US",
    robots: routeMeta.robots || seoConfig.robots || "index, follow",
  };
}

export default buildMetadata;
