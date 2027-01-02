import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";

export const GrowingCard = memo(({ as: Component = "div", className = "", style, children, ...props }) => (
  <Component className={`anim-growing-card ${className}`.trim()} style={style} {...props}>
    {children}
  </Component>
));
GrowingCard.displayName = "GrowingCard";

export const ShrinkingHeadline = memo(({ as: Component = "h2", minScale = 0.9, className = "", style, children, ...props }) => {
  const ref = useRef(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return undefined;

    let rafId = null;
    const updateScale = () => {
      rafId = null;
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      if (rect.top >= vh * 0.45) {
        setScale(1);
        return;
      }
      const progress = Math.min(1, Math.max(0, (vh * 0.45 - rect.top) / (vh * 0.6)));
      const next = Number((1 - progress * (1 - minScale)).toFixed(3));
      setScale((prev) => (Math.abs(prev - next) >= 0.005 ? next : prev));
    };

    const onScroll = () => {
      if (rafId == null) rafId = requestAnimationFrame(updateScale);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId != null) cancelAnimationFrame(rafId);
    };
  }, [minScale]);

  return (
    <Component
      ref={ref}
      className={`anim-shrink-headline ${className}`.trim()}
      style={{ transform: scale === 1 ? undefined : `scale(${scale})`, ...style }}
      {...props}
    >
      {children}
    </Component>
  );
});
ShrinkingHeadline.displayName = "ShrinkingHeadline";

export const AnimatedTick = memo(({ size = 16, color = "currentColor", strokeWidth = 2.6, className = "" }) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="none"
    stroke={color}
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={`anim-tick-svg ${className}`.trim()}
  >
    <polyline points="20 6 9 17 4 12" />
  </svg>
));
AnimatedTick.displayName = "AnimatedTick";

export const SoftShake = memo(({ trigger = 0, className = "", style, children, ...props }) => {
  const [shaking, setShaking] = useState(false);
  const lastTriggerRef = useRef(trigger);

  useEffect(() => {
    if (trigger === lastTriggerRef.current) return;
    lastTriggerRef.current = trigger;
    if (!trigger) return;
    const id = requestAnimationFrame(() => setShaking(true));
    return () => cancelAnimationFrame(id);
  }, [trigger]);

  return (
    <div
      className={`${shaking ? "anim-soft-shake" : ""} ${className}`.trim()}
      style={style}
      onAnimationEnd={() => setShaking(false)}
      {...props}
    >
      {children}
    </div>
  );
});
SoftShake.displayName = "SoftShake";

export const TabGlide = memo(({
  activeKey,
  mode = "underline",
  indicatorColor = "var(--primary)",
  indicatorClassName = "",
  className = "",
  style,
  children,
  ...props
}) => {
  const trackRef = useRef(null);
  const [bar, setBar] = useState({ left: 0, top: 0, width: 0, height: 0, visible: false });

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const measure = () => {
      const activeEl = track.querySelector('[data-tab-active="true"]');
      if (!activeEl) {
        setBar((prev) => (prev.visible ? { ...prev, visible: false } : prev));
        return;
      }
      const next = {
        left: activeEl.offsetLeft,
        top: activeEl.offsetTop,
        width: activeEl.offsetWidth,
        height: activeEl.offsetHeight,
        visible: true,
      };
      setBar((prev) =>
        prev.left === next.left &&
        prev.top === next.top &&
        prev.width === next.width &&
        prev.height === next.height &&
        prev.visible
          ? prev
          : next
      );
    };

    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    return () => ro.disconnect();
  }, [activeKey, children]);

  const indicatorStyle =
    mode === "pill"
      ? {
          top: 0,
          left: 0,
          width: `${bar.width}px`,
          height: `${bar.height}px`,
          transform: `translate3d(${bar.left}px, ${bar.top}px, 0)`,
          background: indicatorColor,
          borderRadius: "20px",
          opacity: bar.visible ? 1 : 0,
        }
      : {
          bottom: 0,
          left: 0,
          height: "3px",
          width: `${bar.width}px`,
          transform: `translate3d(${bar.left}px, 0, 0)`,
          background: indicatorColor,
          borderRadius: "3px",
          opacity: bar.visible ? 1 : 0,
        };

  return (
    <div ref={trackRef} className={`anim-tab-glide-track ${className}`.trim()} style={style} {...props}>
      {children}
      <span aria-hidden="true" className={`anim-tab-glide-indicator ${indicatorClassName}`.trim()} style={indicatorStyle} />
    </div>
  );
});
TabGlide.displayName = "TabGlide";

export const TabPanelSlide = memo(({ activeKey, className = "", style, children }) => (
  <div key={activeKey} className={`anim-tab-panel ${className}`.trim()} style={style}>
    {children}
  </div>
));
TabPanelSlide.displayName = "TabPanelSlide";

export const PageSlide = memo(({ routeKey, className = "", style, children }) => {
  const initialKeyRef = useRef(routeKey);
  const [hasNavigated, setHasNavigated] = useState(false);

  useEffect(() => {
    if (!hasNavigated && routeKey !== initialKeyRef.current) {
      const id = requestAnimationFrame(() => setHasNavigated(true));
      return () => cancelAnimationFrame(id);
    }
    return undefined;
  }, [routeKey, hasNavigated]);

  return (
    <div
      key={hasNavigated ? routeKey : "initial-ssr"}
      className={`${hasNavigated ? "anim-page-slide" : ""} ${className}`.trim()}
      style={style}
    >
      {children}
    </div>
  );
});
PageSlide.displayName = "PageSlide";

export const CurtainReveal = memo(({ className = "", style, children, ...props }) => (
  <div className={`anim-curtain-reveal ${className}`.trim()} style={style} {...props}>
    {children}
  </div>
));
CurtainReveal.displayName = "CurtainReveal";

export const CurtainOverlay = memo(({ isLeaving = false, label = "" }) => (
  <div
    aria-hidden="true"
    className={`anim-curtain-overlay ${isLeaving ? "is-leaving" : ""}`}
  >
    <div className="flex flex-column items-center gap-12 text-center px-20">
      <div
        style={{
          width: "44px",
          height: "44px",
          borderRadius: "50%",
          border: "2px solid rgba(255, 255, 255, 0.18)",
          borderTopColor: "var(--primary, #cc2b3e)",
          animation: "spin 0.75s linear infinite",
        }}
      />
      {label && (
        <p className="mini-text font-600 uppercase text-white" style={{ letterSpacing: "0.24em" }}>
          {label}
        </p>
      )}
    </div>
  </div>
));
CurtainOverlay.displayName = "CurtainOverlay";
