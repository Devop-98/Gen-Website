import React, { useMemo } from "react";
import { Outlet, useLocation } from "react-router-dom";

import Header from "./Header";
import Footer from "./Footer";
import Button from "../common/Button";
import { PageSlide } from "../common/animation";
import { ToastContainer } from "../common/Toast";
import { useVendorConfig } from "../../feature";
import { SOCIAL_HANDLES_CONFIG, parseSocialArray } from "../../utils";

const Chatbot = React.lazy(() => import("./Chatbot"));

const SOCIAL_META = {
  instagram: { cls: "ig", tip: "Instagram", icon: "Instagram" },
  youtube: { cls: "yt", tip: "YouTube", icon: "YouTube" },
  facebook: { cls: "fb", tip: "Facebook", icon: "Facebook" },
  whatsapp: { cls: "wa", tip: "Chat on WhatsApp", icon: "WhatsApp" },
  linkedin: { cls: "li", tip: "LinkedIn", icon: "LinkedIn" },
  twitter: { cls: "tw", tip: "Twitter / X", icon: "Twitter" },
};

const Layout = () => {
  const { pathname } = useLocation();
  const { vendorUser } = useVendorConfig();

  const socialItems = useMemo(() => {
    const parsed = parseSocialArray(vendorUser?.social);
    return SOCIAL_HANDLES_CONFIG.reduce((acc, cfg) => {
      const val = String(parsed[cfg.key] || "").trim();
      const meta = SOCIAL_META[cfg.key];
      if (val && meta) acc.push({ id: cfg.key, ...meta, url: cfg.getHref(val) });
      return acc;
    }, []);
  }, [vendorUser]);

  return (
    <>
      <Header />

      <main className="w-full">
        <PageSlide routeKey={pathname}>
          <React.Suspense fallback={null}>
            <Outlet />
          </React.Suspense>
        </PageSlide>
      </main>

      {socialItems.length > 0 && (
        <aside aria-label="Social and Contact Bar" className="social3d grid-cols-1 gap-12">
          {socialItems.map((s) => (
            <Button
              key={s.id}
              version="social3d"
              className={s.cls}
              href={s.url}
              tooltip={s.tip}
              icon={s.icon}
              iconWidth="20"
              iconHeight="20"
              iconFill="#ffffff"
              aria-label={s.tip}
            />
          ))}
        </aside>
      )}

      <React.Suspense fallback={null}>
        <Chatbot />
      </React.Suspense>
      <ToastContainer />

      <Footer />
    </>
  );
};

export default Layout;
