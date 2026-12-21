import React from "react";
import { useLocation } from "react-router-dom";
import { buildMetadata } from "./metadata";

const SEO = ({ page, title, description }) => {
  const location = useLocation();

  React.useEffect(() => {
    if (typeof document === "undefined") return;
    const path = page === "home" ? "/" : location?.pathname || "/";
    const meta = buildMetadata({ path });
    document.title = title || meta.title;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) {
      descEl.setAttribute("content", description || meta.description || "");
    }
  }, [page, title, description, location?.pathname]);

  return null;
};

export default SEO;
