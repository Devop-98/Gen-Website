import React, { useEffect, useMemo, useState } from "react";
import { Outlet } from "react-router-dom";

import Header from "./Header";
import Footer from "./Footer";
import Button from "../common/Button";
import { ToastContainer } from "../common/Toast";
import { getUsersApi } from "../../api";
import { useUsers, normalizeUser } from "../../feature";
import {
  SOCIAL_HANDLES_CONFIG,
  findVendorByMobile,
  parseSocialArray,
  unwrapUserList,
} from "../../utils";

const Chatbot = React.lazy(() => import("./Chatbot"));
const VENDOR_MOBILE = String(import.meta.env.VITE_VENDOR || "").trim();

const SOCIAL_META = {
  instagram: { cls: "ig", tip: "Instagram", icon: "Instagram" },
  youtube: { cls: "yt", tip: "YouTube", icon: "YouTube" },
  facebook: { cls: "fb", tip: "Facebook", icon: "Facebook" },
  whatsapp: { cls: "wa", tip: "Chat on WhatsApp", icon: "WhatsApp" },
  linkedin: { cls: "li", tip: "LinkedIn", icon: "LinkedIn" },
  twitter: { cls: "tw", tip: "Twitter / X", icon: "Twitter" },
};

const Layout = () => {
  const { users } = useUsers();
  const [apiVendorUser, setApiVendorUser] = useState(null);
  const fetchedRef = React.useRef(false);

  const vendorUser = useMemo(
    () => (VENDOR_MOBILE ? findVendorByMobile([...(apiVendorUser ? [apiVendorUser] : []), ...(users || [])], VENDOR_MOBILE) : null),
    [apiVendorUser, users]
  );

  const fetchVendor = React.useCallback((force = false) => {
    if (!VENDOR_MOBILE) return;
    if (!force && fetchedRef.current) return;
    fetchedRef.current = true;
    getUsersApi({ limit: 100, isDeleted: false, isActive: true, website: true, mobile: VENDOR_MOBILE })
      .then((res) => {
        const found = findVendorByMobile(unwrapUserList(res).map(normalizeUser), VENDOR_MOBILE);
        if (found) setApiVendorUser(found);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const hasSocial = vendorUser && Array.isArray(vendorUser.social) && vendorUser.social.length > 0;
    if (!hasSocial) fetchVendor(false);
  }, [vendorUser, fetchVendor]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const onRealtime = (e) => {
      if (!e?.detail?.entityType || e.detail.entityType === "User") fetchVendor(true);
    };
    window.addEventListener("realtime-entity-updated", onRealtime);
    return () => window.removeEventListener("realtime-entity-updated", onRealtime);
  }, [fetchVendor]);

  const socialItems = useMemo(() => {
    const parsed = parseSocialArray(vendorUser?.social);
    return SOCIAL_HANDLES_CONFIG.reduce((acc, cfg) => {
      const val = String(parsed[cfg.key] || "").trim();
      const meta = SOCIAL_META[cfg.key];
      if (val && meta) {
        acc.push({ id: cfg.key, ...meta, url: cfg.getHref(val) });
      }
      return acc;
    }, []);
  }, [vendorUser]);

  return (
    <>
      <Header />

      <main className="w-full">
        <React.Suspense fallback={null}>
          <Outlet />
        </React.Suspense>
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
