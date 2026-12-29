import React from "react";
import { useNavigate } from "react-router-dom";

import Container from "../../common/Container";
import Icon from "../../common/Icon";
import Image from "../../common/Image";
import Steps from "../../common/Steps";
import { useVendorConfig } from "../../../feature";
import { pickUrl, resolveImagePath } from "../../../utils";

const DEFAULT_AUTH_VIDEO = "https://assets.mixkit.co/videos/31497/31497-720.mp4";

export const AUTH_FORM_PROPS = {
  version: "v5",
  submitType: "json",
  buttonVersion: "v3",
  buttonBg: "#1e1b3a",
};

export const getAuthError = (err, fallback = "Something went wrong") =>
  typeof err === "string" ? err : err?.message || fallback;

export const AuthLink = React.memo(({ onClick, children, className = "text-dark font-600" }) => (
  <button
    type="button"
    onClick={onClick}
    className={`underline bg-transparent border-0 cursor-pointer p-0 ${className}`.trim()}
  >
    {children}
  </button>
));
AuthLink.displayName = "AuthLink";

const AuthLayout = React.memo(
  ({
    brandName,
    title = "Welcome Back!",
    subtitle,
    steps,
    currentStep,
    children,
    footer,
    videoSrc = DEFAULT_AUTH_VIDEO,
    isModal = false,
    onClose,
  }) => {
    const navigate = useNavigate();
    const { vendorUser } = useVendorConfig();

    const displayBrand = brandName || vendorUser?.fullname || vendorUser?.name || import.meta.env.VITE_SITE_NAME || "Welcome";
    const logoUrl = pickUrl(vendorUser?.image || vendorUser?.alternatelogo);
    const resolvedLogo = logoUrl ? resolveImagePath(logoUrl) : "";
    const handleSkip = React.useCallback(() => (onClose ? onClose() : navigate("/")), [onClose, navigate]);

    const card = (
      <div
        className="w-full grid-cols-2 sm-grid-cols-1 bg-white overflow-hidden"
        style={{
          borderRadius: isModal ? "10px" : "18px",
          minHeight: isModal ? "520px" : "600px",
          maxWidth: isModal ? "100%" : "960px",
          boxShadow: isModal ? undefined : "0 20px 50px rgba(15, 23, 42, 0.12)",
        }}
      >
        <div className="bg-white p-28 sm-p-18 flex flex-column justify-between">
          <div className="flex items-center justify-between gap-10">
            <div className="flex items-center gap-8">
              {resolvedLogo ? (
                <Image src={resolvedLogo} alt={displayBrand} width="26px" height="26px" className="rounded-full object-cover flex" />
              ) : (
                <span className="icon bg-forth text-dark rounded-full flex items-center justify-center" style={{ width: "26px", height: "26px" }}>
                  <Icon name="Shield" width="14" height="14" stroke="var(--primary)" />
                </span>
              )}
              <span className="small-text font-600 text-dark">{displayBrand}</span>
            </div>

            {isModal && onClose && (
              <button
                type="button"
                aria-label="Close"
                onClick={onClose}
                className="hidden sm-flex bg-forth border-0 rounded-full p-6 cursor-pointer"
              >
                <Icon name="Close" width="16" height="16" stroke="var(--dark)" />
              </button>
            )}
          </div>

          <div className="my-auto py-20 w-full mx-auto" style={{ maxWidth: "360px" }}>
            <div className="text-center mb-20">
              <h2 className="font-600 head-text text-dark">{title}</h2>
              {subtitle && <p className="mini-text text-gray mt-6">{subtitle}</p>}
            </div>

            {steps?.length > 0 && (
              <Steps version="v3" steps={steps} currentStep={currentStep} className="mb-16" />
            )}

            {children}

            {footer && <div className="mt-14 text-center">{footer}</div>}
          </div>

          <p className="mini-text text-gray">
            © {displayBrand} {new Date().getFullYear()}
          </p>
        </div>

        <div
          className="sm-hidden relative overflow-hidden"
          style={{
            background: "linear-gradient(135deg, #e0d4fc 0%, #c7b8f5 50%, #f3e8ff 100%)",
            minHeight: isModal ? "520px" : "600px",
          }}
        >
          <video
            src={videoSrc}
            autoPlay
            loop
            muted
            playsInline
            className="w-full h-full object-cover flex"
            style={{ position: "absolute", inset: 0 }}
          />

          <button
            type="button"
            aria-label={onClose ? "Close" : "Home"}
            onClick={handleSkip}
            className="absolute border-0 rounded-full flex items-center justify-center cursor-pointer z-10"
            style={{
              top: "16px",
              right: "16px",
              width: "34px",
              height: "34px",
              background: "rgba(255, 255, 255, 0.35)",
              backdropFilter: "blur(8px)",
              WebkitBackdropFilter: "blur(8px)",
            }}
          >
            <Icon name={onClose ? "Close" : "Menu"} width="16" height="16" stroke="#1e1b3a" />
          </button>

          <button
            type="button"
            onClick={handleSkip}
            className="absolute border-0 bg-transparent small-text font-600 text-dark cursor-pointer z-10 px-12 py-6 rounded-20"
            style={{
              bottom: "16px",
              right: "16px",
              background: "rgba(255, 255, 255, 0.55)",
              backdropFilter: "blur(6px)",
            }}
          >
            Skip now
          </button>
        </div>
      </div>
    );

    if (isModal) return card;

    return (
      <Container version="v0">
        <div
          className="flex items-center justify-center p-20"
          style={{ minHeight: "100vh", background: "#dbeafe" }}
        >
          {card}
        </div>
      </Container>
    );
  }
);

AuthLayout.displayName = "AuthLayout";
export default AuthLayout;
