import React from "react";

import Container from "../../common/Container";
import Steps from "../../common/Steps";

export const AUTH_FORM_PROPS = {
  version: "v5",
  submitType: "json",
  buttonVersion: "v3",
  buttonBg: "#11181b",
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

const RING_RADII = [140, 220, 300, 380, 460];
const LOGO_LINES = [
  [20, 4, 20, 36],
  [6, 12, 34, 28],
  [34, 12, 6, 28],
];

const RINGS_STYLE = {
  position: "absolute",
  right: "-120px",
  bottom: "-80px",
  width: "540px",
  height: "640px",
  pointerEvents: "none",
};

const AuthLayout = React.memo(
  ({
    brandName = "BARASINGHA",
    heroTitle = "Join Scrum!",
    heroSubtitle = "Skip repetitive and manual workflow tasks. Get highly productive through automation and save tons of time!",
    title = "Welcome Back!",
    subtitle,
    steps,
    currentStep,
    children,
    footer,
    isModal = false,
  }) => {
    const content = (
      <>
        {!isModal && <p className="font-600 para-text text-dark">{brandName}</p>}
        <div className={isModal ? undefined : "mt-50"}>
          <h2 className="font-600 head-text text-dark">{title}</h2>
          {subtitle && <p className="small-text text-gray mt-8">{subtitle}</p>}
        </div>
        <div className={isModal ? "mt-20" : "mt-24"}>
          {steps?.length > 0 && (
            <Steps version="v3" steps={steps} currentStep={currentStep} className="mb-20" />
          )}
          {children}
        </div>
        {footer && <div className={isModal ? "mt-12" : "mt-7"}>{footer}</div>}
      </>
    );

    if (isModal) return <div className="bg-white py-10">{content}</div>;

    return (
      <Container version="v0">
        <div className="flex bg-white" style={{ minHeight: "100vh" }}>
          <section className="bg-primary w-55 relative overflow-hidden flex flex-column justify-between px-40 py-44">
            <svg viewBox="0 0 600 700" fill="none" aria-hidden="true" style={RINGS_STYLE}>
              {RING_RADII.map((r) => (
                <circle key={r} cx="500" cy="600" r={r} stroke="rgba(255, 255, 255, 0.08)" strokeWidth="1.5" />
              ))}
            </svg>
            <svg width="44" height="44" viewBox="0 0 40 40" fill="none" aria-hidden="true" className="relative z-10">
              {LOGO_LINES.map(([x1, y1, x2, y2]) => (
                <line key={`${x1}-${y1}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
              ))}
            </svg>
            <div className="relative z-10 w-90">
              <h2 className="font-400 large-text text-white">
                Hello<br />{heroTitle}
              </h2>
              <p className="text-white text-muted font-300 headpara-text mt-20">{heroSubtitle}</p>
              <p className="text-white text-muted font-300 para-text mt-80">
                © {new Date().getFullYear()} {brandName}. All rights reserved.
              </p>
            </div>
          </section>

          <div className="bg-white w-45 flex justify-center items-center">
            <div className="w-70">{content}</div>
          </div>
        </div>
      </Container>
    );
  },
);

AuthLayout.displayName = "AuthLayout";

export default AuthLayout;
