"use client";

import { useEffect, useRef, type ElementType, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Fait apparaître son contenu en douceur quand il entre à l'écran (une seule fois). */
export function Reveal({ as: Tag = "div", delay = 0, className, children, ...rest }: { as?: ElementType; delay?: number; className?: string; children: ReactNode } & Record<string, unknown>) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) { el.setAttribute("data-in", ""); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { el.setAttribute("data-in", ""); io.disconnect(); } });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.12 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref} data-reveal="" className={cn(className)} style={{ "--reveal-delay": `${delay}ms` } as React.CSSProperties} {...rest}>
      {children}
    </Tag>
  );
}
