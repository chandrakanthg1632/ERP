"use client";

import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";

/**
 * Scales its content so a drawing of size contentW × contentH fits inside the parent element
 * (with a small margin), whatever the window size. The CSS `className` scale is used until
 * this runs in the browser.
 */
export function FitScale({
  contentW,
  contentH,
  max = 1.6,
  margin = 0.94,
  className,
  style,
  children,
}: {
  contentW: number;
  contentH: number;
  max?: number;
  margin?: number;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const box = el?.parentElement;
    if (!el || !box) return;
    const fit = () => {
      const s = Math.min(box.clientWidth / contentW, box.clientHeight / contentH, max) * margin;
      el.style.scale = String(Math.max(s, 0.2));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    return () => ro.disconnect();
  }, [contentW, contentH, max, margin]);
  return (
    <div ref={ref} className={className} style={style}>
      {children}
    </div>
  );
}
