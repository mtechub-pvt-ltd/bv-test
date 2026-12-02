import React, { useState, useEffect, useRef, Suspense } from "react";
import { Spinner } from "../theme/Loader";

/**
 * LazySection mounts children only when scrolled near the viewport (or immediately if initiallyVisible=true).
 * Eliminates simultaneous network requests on long dashboard pages.
 */
const LazySection = ({
  children,
  minHeight = "260px",
  rootMargin = "350px",
  initiallyVisible = false,
}) => {
  const [isVisible, setIsVisible] = useState(initiallyVisible);
  const containerRef = useRef(null);

  useEffect(() => {
    if (isVisible) return;

    const node = containerRef.current;
    if (!node) return;

    if (typeof window === "undefined" || !("IntersectionObserver" in window)) {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );

    observer.observe(node);

    return () => {
      observer.disconnect();
    };
  }, [isVisible, rootMargin]);

  return (
    <div ref={containerRef} style={!isVisible ? { minHeight } : undefined}>
      {isVisible ? (
        <Suspense
          fallback={
            <div
              className="flex justify-center items-center py-12 w-full"
              style={{ minHeight }}
            >
              <Spinner size="lg" />
            </div>
          }
        >
          {children}
        </Suspense>
      ) : null}
    </div>
  );
};

export default LazySection;
