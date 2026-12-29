import React from "react";
import { useVendorConfig } from "../../../feature";

const CopyProtection = () => {
  const { flags } = useVendorConfig();

  React.useEffect(() => {
    if (!flags.PRIVACY) return undefined;

    const prevent = (e) => e.preventDefault();
    document.addEventListener("contextmenu", prevent);
    document.addEventListener("copy", prevent);
    document.addEventListener("cut", prevent);

    return () => {
      document.removeEventListener("contextmenu", prevent);
      document.removeEventListener("copy", prevent);
      document.removeEventListener("cut", prevent);
    };
  }, [flags.PRIVACY]);

  return null;
};

export default CopyProtection;
