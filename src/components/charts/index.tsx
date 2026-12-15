"use client";

import { useState, type ReactNode } from "react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { cn, fcfa, fcfaShort, num } from "@/lib/utils";

/** Couleurs de séries validées (daltonisme) — voir globals.css. */
export const SERIES = ["#2f5fb3", "#f27a12", "#17a398", "#98a4b8"] as const;
const AXIS = { fontSize: 11, fill: "#6b7a93" };
const GRID = "#eef2f7";

function TooltipBox({ title, rows }: { title: ReactNode; rows: { label: string; value: string; color?: string }[] }) {
  return (
    <div className="min-w-36 rounded-xl border border-line bg-surface px-3 py-2.5 shadow-pop">
      <p className="text-xs font-semibold text-muted">{title}</p>
      {rows.map((r) => (
        <p key={r.label} className="mt-1 flex items-center justify-between gap-4 text-sm">
          <span className="flex items-center gap-1.5 text-ink-2">
            {r.color && <span className="h-2 w-2 rounded-full" style={{ background: r.color }} />}{r.label}
          </span>
          <b className="font-semibold text-ink tabular">{r.value}</b>
        </p>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Évolution des ventes (aire, une série)                             */
/* ------------------------------------------------------------------ */

export function SalesArea({ data, height = 260, valueLabel = "Ventes", secondary }: {
  data: { label: string; value: number; orders?: number; highlight?: boolean }[];
  height?: number; valueLabel?: string; secondary?: string;
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 6, left: -6, bottom: 0 }}>
          <defs>
            <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ff851b" stopOpacity={0.28} />
              <stop offset="100%" stopColor="#ff851b" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={16} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} width={44} tickFormatter={(v) => fcfaShort(v)} />
          <Tooltip
            cursor={{ stroke: "#10264f", strokeOpacity: 0.25, strokeDasharray: "4 4" }}
            content={({ active, payload, label }) => active && payload?.length ? (
              <TooltipBox title={label} rows={[
                { label: valueLabel, value: fcfa(Number(payload[0].value)), color: "#ff851b" },
                ...(payload[0].payload.orders !== undefined ? [{ label: secondary ?? "Commandes", value: num(payload[0].payload.orders) }] : []),
              ]} />
            ) : null}
          />
          <Area type="monotone" dataKey="value" stroke="#f27a12" strokeWidth={2.25} fill="url(#salesFill)"
            activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff", fill: "#f27a12" }} dot={false} animationDuration={600} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Barres verticales (une série)                                      */
/* ------------------------------------------------------------------ */

export function Bars({ data, height = 240, color = SERIES[0], format = (v: number) => fcfa(v), label = "Valeur", highlightLast }: {
  data: { label: string; value: number }[]; height?: number; color?: string; format?: (v: number) => string; label?: string; highlightLast?: boolean;
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 4, left: -6, bottom: 0 }} barCategoryGap="22%">
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={8} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} width={44} tickFormatter={(v) => fcfaShort(v)} />
          <Tooltip
            cursor={{ fill: "#10264f", fillOpacity: 0.04 }}
            content={({ active, payload, label: l }) => active && payload?.length ? (
              <TooltipBox title={l} rows={[{ label, value: format(Number(payload[0].value)), color }]} />
            ) : null}
          />
          <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={34} animationDuration={600}>
            {data.map((_, i) => <Cell key={i} fill={highlightLast && i === data.length - 1 ? "#f27a12" : color} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Répartition (anneau + légende chiffrée)                            */
/* ------------------------------------------------------------------ */

export function Donut({ data, centerLabel, format = (v: number) => num(v), size = 168 }: {
  data: { name: string; value: number; color: string }[]; centerLabel: string; format?: (v: number) => string; size?: number;
}) {
  const [active, setActive] = useState<number | null>(null);
  const total = data.reduce((s, d) => s + d.value, 0);
  const shown = active !== null ? data[active] : null;
  return (
    <div className="@container"><div className="flex flex-col items-center gap-5 @[22rem]:flex-row">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={total ? data : [{ name: "—", value: 1, color: GRID }]} dataKey="value" nameKey="name"
              innerRadius="70%" outerRadius="100%" paddingAngle={total ? 2 : 0} stroke="#fff" strokeWidth={2}
              startAngle={90} endAngle={-270} animationDuration={600}
              onMouseEnter={(_, i) => setActive(i)} onMouseLeave={() => setActive(null)}
            >
              {(total ? data : [{ color: GRID }]).map((d, i) => <Cell key={i} fill={d.color} opacity={active === null || active === i ? 1 : 0.35} />)}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="font-display text-xl font-extrabold text-ink tabular">{shown ? format(shown.value) : format(total)}</p>
            <p className="text-[11px] font-medium text-muted">{shown ? shown.name : centerLabel}</p>
          </div>
        </div>
      </div>
      <ul className="w-full min-w-0 flex-1 space-y-2.5">
        {data.map((d, i) => {
          const p = total ? (d.value / total) * 100 : 0;
          return (
            <li key={d.name} onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)}
              className={cn("rounded-lg px-1 transition-opacity", active !== null && active !== i && "opacity-45")}>
              <div className="flex items-center gap-2 text-sm">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: d.color }} />
                <span className="flex-1 text-ink-2">{d.name}</span>
                <span className="font-semibold text-ink tabular">{Math.round(p)} %</span>
              </div>
              <p className="ml-[18px] text-xs text-muted tabular">{format(d.value)}</p>
            </li>
          );
        })}
      </ul>
    </div></div>
  );
}

/* ------------------------------------------------------------------ */
/* Classement (barres horizontales HTML — lisibles sur mobile)        */
/* ------------------------------------------------------------------ */

export function RankBars({ items, format, sub }: {
  items: { key: string; label: ReactNode; value: number; media?: ReactNode }[]; format: (v: number) => string; sub?: (i: number) => ReactNode;
}) {
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <ol className="space-y-3.5">
      {items.map((it, i) => (
        <li key={it.key} className="flex items-center gap-3">
          {it.media ?? <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-navy-50 text-xs font-bold text-navy tabular">{i + 1}</span>}
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="truncate font-medium text-ink">{it.label}</span>
              <span className="shrink-0 font-semibold text-ink tabular">{format(it.value)}</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line-2">
              <div className="h-full rounded-full bg-brand transition-[width] duration-700" style={{ width: `${(it.value / max) * 100}%` }} />
            </div>
            {sub && <p className="mt-1 text-xs text-muted">{sub(i)}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
