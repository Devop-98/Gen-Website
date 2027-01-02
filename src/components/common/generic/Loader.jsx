import React from "react";
import { CurtainOverlay } from "../animation";
import { useVendorConfig } from "../../../feature";

const Loader = React.memo(({ isFading = false }) => {
  const { vendorUser } = useVendorConfig();
  const label = vendorUser?.fullname || vendorUser?.name || import.meta.env.VITE_SITE_NAME || "";

  return <CurtainOverlay isLeaving={isFading} label={label} />;
});

Loader.displayName = "Loader";

export default Loader;
