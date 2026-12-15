"use client";

/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { Beef, Coffee, CupSoda, Drumstick, Fish, GlassWater, IceCreamCone, Pizza, Salad, Sandwich, Soup, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const tints = [
  ["#fff3e6", "#e0700f"], ["#eef3fb", "#2f5fb3"], ["#e8f7f5", "#138a80"],
  ["#fdf1ec", "#c2410c"], ["#f3effc", "#6d4ac4"], ["#f1f4f9", "#10264f"],
];
const iconRules: [RegExp, LucideIcon][] = [
  [/burger|cheese/i, Sandwich], [/chawarma|wrap|tacos|dibi/i, Sandwich], [/poulet|chicken|aile/i, Drumstick],
  [/poisson|thiof|fish/i, Fish], [/riz|thi[eé]b|attiéké|attieke|plat|yassa|maf[eé]/i, Soup], [/frite|salade/i, Salad],
  [/pizza/i, Pizza], [/glace|dessert/i, IceCreamCone], [/caf[eé]|th[eé]|ataya/i, Coffee],
  [/eau/i, GlassWater], [/coca|soda|jus|bissap|bouye|boisson|gingembre/i, CupSoda], [/viande|steak|boeuf|brochette/i, Beef],
];

/** Photo du plat, avec illustration de repli élégante si absente ou en erreur. */
export function DishImage({ name, image, className, rounded = "rounded-xl" }: { name: string; image?: string; className?: string; rounded?: string }) {
  const [failed, setFailed] = useState(false);
  if (image && !failed) {
    return (
      <div className={cn("overflow-hidden bg-line-2", rounded, className)}>
        <img src={image} alt={name} loading="lazy" onError={() => setFailed(true)} className="h-full w-full object-cover" />
      </div>
    );
  }
  const i = [...name].reduce((s, c) => s + c.charCodeAt(0), 0) % tints.length;
  const [bg, fg] = tints[i];
  const Icon = iconRules.find(([r]) => r.test(name))?.[1] ?? UtensilsCrossed;
  return (
    <div
      className={cn("relative grid select-none place-items-center overflow-hidden", rounded, className)}
      style={{ background: `radial-gradient(120% 90% at 30% 20%, #ffffff 0%, ${bg} 65%)` }}
      role="img" aria-label={name}
    >
      <div className="absolute inset-0 opacity-40" style={{ backgroundImage: `radial-gradient(circle at 1px 1px, ${fg}30 1px, transparent 0)`, backgroundSize: "14px 14px" }} />
      <Icon className="relative h-[36%] max-h-14 min-h-5 w-[36%] min-w-5 max-w-14" style={{ color: fg }} strokeWidth={1.6} />
    </div>
  );
}
