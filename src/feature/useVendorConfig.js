import { useEffect, useState, useMemo, useCallback } from "react";
import { useUsers, normalizeUser } from "./userSlice.js";
import { getUsersApi } from "../api/endpoints/userApi.js";
import { findVendorByMobile, parseVendorFlags, unwrapUserList } from "../utils";

const VENDOR_MOBILE = String(import.meta.env.VITE_VENDOR || "").trim();

let cachedVendor = null;
let inflightPromise = null;
const listeners = new Set();

const notify = (user) => {
  cachedVendor = user;
  listeners.forEach((fn) => fn(user));
};

const fetchSharedVendor = (force = false) => {
  if (!VENDOR_MOBILE || typeof window === "undefined") return Promise.resolve(null);
  if (!force && cachedVendor) return Promise.resolve(cachedVendor);
  if (!force && inflightPromise) return inflightPromise;

  inflightPromise = getUsersApi({
    limit: 100,
    isDeleted: false,
    isActive: true,
    website: true,
    mobile: VENDOR_MOBILE,
  })
    .then((res) => {
      const found = findVendorByMobile(unwrapUserList(res).map(normalizeUser), VENDOR_MOBILE);
      if (found) notify(found);
      return found || cachedVendor;
    })
    .catch(() => cachedVendor)
    .finally(() => {
      inflightPromise = null;
    });

  return inflightPromise;
};

let realtimeBound = false;
const ensureRealtimeBound = () => {
  if (realtimeBound || typeof window === "undefined") return;
  realtimeBound = true;
  window.addEventListener("realtime-entity-updated", (e) => {
    const entityType = e?.detail?.entityType;
    if (!entityType || entityType === "User") fetchSharedVendor(true);
  });
};

export const useVendorConfig = () => {
  const { users } = useUsers();
  const ssrVendor = useMemo(
    () => (VENDOR_MOBILE ? findVendorByMobile(users || [], VENDOR_MOBILE) : null),
    [users]
  );
  if (ssrVendor && !cachedVendor) cachedVendor = ssrVendor;

  const [sharedVendor, setSharedVendor] = useState(() => cachedVendor || ssrVendor);
  const [loading, setLoading] = useState(() => Boolean(VENDOR_MOBILE && !cachedVendor && !ssrVendor));

  useEffect(() => {
    ensureRealtimeBound();
    listeners.add(setSharedVendor);
    if (VENDOR_MOBILE && !cachedVendor && !ssrVendor) {
      fetchSharedVendor(false).finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
    return () => {
      listeners.delete(setSharedVendor);
    };
  }, [ssrVendor]);

  const vendorUser = useMemo(
    () =>
      VENDOR_MOBILE
        ? findVendorByMobile([...(sharedVendor ? [sharedVendor] : []), ...(users || [])], VENDOR_MOBILE)
        : null,
    [sharedVendor, users]
  );

  const flags = useMemo(() => parseVendorFlags(vendorUser), [vendorUser]);
  const refetch = useCallback(() => fetchSharedVendor(true), []);

  return { vendorUser, loading, flags, refetch };
};

export default useVendorConfig;
