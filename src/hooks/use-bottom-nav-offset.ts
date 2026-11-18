import { useEffect, useState } from "react";

/** Height (px) of whichever fixed main navigation is currently rendered, so
 * page-level fixed action bars can sit above it instead of underneath. */
export function useBottomNavOffset(): number {
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    let observed: Element | null = null;
    const ro = new ResizeObserver(() => measure());
    const measure = () => {
      const nav = Array.from(document.querySelectorAll('nav[aria-label="Main navigation"]')).find(
        (el) => getComputedStyle(el).position === "fixed",
      );
      if (nav !== observed) {
        if (observed) ro.unobserve(observed);
        if (nav) ro.observe(nav);
        observed = nav ?? null;
      }
      setOffset(nav ? Math.round(nav.getBoundingClientRect().height) : 0);
    };
    measure();
    const mo = new MutationObserver(measure);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { mo.disconnect(); ro.disconnect(); };
  }, []);
  return offset;
}
