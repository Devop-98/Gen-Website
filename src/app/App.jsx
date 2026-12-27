import React, { useEffect } from "react";
import AppRoutes from "../routes/index";
import { connectRealtimeSocket, disconnectRealtimeSocket } from "../api/realtimeSocket";

import ScrollToTop from "../components/common/generic/ScrollToTop";
import Cursor from "../components/common/animation/Cursor";
import CopyProtection from "../components/common/generic/CopyProtection";

const App = () => {
  useEffect(() => {
    connectRealtimeSocket();
    const syncSocket = () => connectRealtimeSocket();
    window.addEventListener("auth-user-changed", syncSocket);
    window.addEventListener("storage", syncSocket);
    return () => {
      window.removeEventListener("auth-user-changed", syncSocket);
      window.removeEventListener("storage", syncSocket);
      disconnectRealtimeSocket();
    };
  }, []);

  return (
    <>
      <ScrollToTop />
      <Cursor />
      <CopyProtection />
      <AppRoutes />
    </>
  );
};

export default App;
