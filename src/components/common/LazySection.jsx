import React from "react";
import { hasSsrPreloadedState } from "../../app/server/store";

const LazySection = React.memo(
  ({ children, placeholderHeight = "200px", placeholder = null, rootMargin = "200px" }) => {
    const ref = React.useRef(null);
    // Keep server-rendered sections mounted during SSR hydration to eliminate CLS shifts.
    const [isVisible, setIsVisible] = React.useState(
      () => typeof window === "undefined" || hasSsrPreloadedState
    );

    React.useEffect(() => {
      if (isVisible) return;
      if (typeof IntersectionObserver === "undefined") {
        setIsVisible(true);
        return;
      }

      const el = ref.current;
      if (!el) {
        setIsVisible(true);
        return;
      }

      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            setIsVisible(true);
            observer.disconnect();
          }
        },
        { rootMargin }
      );

      observer.observe(el);
      return () => observer.disconnect();
    }, [isVisible, rootMargin]);

    return (
      <div ref={ref} className="w-full" style={!isVisible ? { minHeight: placeholderHeight } : undefined}>
        {isVisible
          ? children
          : placeholder || <div className="w-full" style={{ minHeight: placeholderHeight }} />}
      </div>
    );
  }
);

LazySection.displayName = "LazySection";
export default LazySection;
