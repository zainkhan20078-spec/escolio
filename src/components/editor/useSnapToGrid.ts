import { useLayoutEffect, useRef } from "react";

const SQUARE = 24;

/** Rounds a block's height up to whole notebook squares so everything below stays on the grid. */
export function useSnapToGrid<Outer extends HTMLElement, Inner extends HTMLElement>() {
  const outerRef = useRef<Outer>(null);
  const innerRef = useRef<Inner>(null);

  useLayoutEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;
    const snap = () => {
      outer.style.height = `${Math.max(2, Math.ceil(inner.offsetHeight / SQUARE)) * SQUARE}px`;
    };
    snap();
    const observer = new ResizeObserver(snap);
    observer.observe(inner);
    return () => observer.disconnect();
  }, []);

  return { outerRef, innerRef };
}
