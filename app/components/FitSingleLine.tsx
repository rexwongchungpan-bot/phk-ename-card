"use client";
import { useEffect, useRef } from "react";
export default function FitSingleLine({ children, maxSize = 28 }: { children: string; maxSize?: number }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const element = ref.current; if (!element) return;
    let lastWidth = -1;
    const fit = (force = false) => {
      const width = element.clientWidth; if (!width || (!force && width === lastWidth)) return;
      lastWidth = width;
      element.style.fontSize = `${maxSize}px`;
      const measured = element.scrollWidth;
      element.style.fontSize = `${Math.min(maxSize, maxSize * width / measured * .98)}px`;
    };
    fit();
    const observer = new ResizeObserver(() => fit()); observer.observe(element);
    let mounted = true; document.fonts?.ready.then(() => { if (mounted) fit(true); });
    return () => { mounted = false; observer.disconnect(); };
  }, [children, maxSize]);
  return <h2 className="profile-company-one-line" ref={ref}>{children}</h2>;
}
