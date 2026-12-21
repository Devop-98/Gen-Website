import React from "react";

const CopyProtection = () => {
  React.useEffect(() => {
    if (String(import.meta.env.VITE_PRIVACY).toLowerCase() !== "true") return;

    const prevent = (e) => e.preventDefault();
    document.addEventListener("contextmenu", prevent);
    document.addEventListener("copy", prevent);
    document.addEventListener("cut", prevent);

    return () => {
      document.removeEventListener("contextmenu", prevent);
      document.removeEventListener("copy", prevent);
      document.removeEventListener("cut", prevent);
    };
  }, []);

  return null;
};

export default CopyProtection;
