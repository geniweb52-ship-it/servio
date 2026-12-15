"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Affiche un contenu dessiné à une largeur fixe, mis à l'échelle de son conteneur (aperçus d'écrans). */
export function Fit({ width, height, children }: { width: number; height: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  return (
    <div ref={ref} className="relative w-full overflow-hidden" style={{ height: height * scale }}>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width, transform: `scale(${scale})` }}>{children}</div>
    </div>
  );
}
