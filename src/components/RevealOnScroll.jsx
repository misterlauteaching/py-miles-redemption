import { useEffect, useRef, useState } from "react";

/**
 * Lightweight IntersectionObserver scroll-triggered reveal wrapper.
 * Triggers once when entering the viewport, supports capped stagger delays,
 * and respects prefers-reduced-motion.
 */
export default function RevealOnScroll({
  children,
  delay = 0,
  className = "",
  as: Component = "div",
}) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(() => {
    if (typeof window === "undefined") return true;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.06,
        rootMargin: "0px 0px -24px 0px",
      }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <Component
      ref={ref}
      style={delay > 0 ? { transitionDelay: `${delay}ms` } : undefined}
      className={`transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[opacity,transform] ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
      } ${className}`}
    >
      {children}
    </Component>
  );
}
