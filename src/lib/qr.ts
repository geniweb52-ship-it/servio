"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

export function useOrigin() {
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  return origin;
}

/** `level` : "L" donne moins de modules, plus lisibles quand le QR code est affiché en petit à l'écran. */
export function useQR(text: string, size = 512, level: "L" | "M" | "Q" | "H" = "M") {
  const [src, setSrc] = useState<string>("");
  useEffect(() => {
    if (!text) return;
    QRCode.toDataURL(text, { width: size, margin: 1, errorCorrectionLevel: level, color: { dark: "#10264f", light: "#ffffff" } })
      .then(setSrc)
      .catch(() => setSrc(""));
  }, [text, size, level]);
  return src;
}

/** Génère une carte PNG « Scannez pour commander » prête à imprimer et coller sur la table. */
export async function downloadTableCard(opts: { url: string; restaurant: string; label: string; color: string; filename: string }) {
  const W = 1200, H = 1600;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, H);

  // Bandeau
  ctx.fillStyle = opts.color; ctx.fillRect(0, 0, W, 230);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.font = "600 72px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(opts.restaurant, W / 2, 140);

  ctx.fillStyle = "#10264f";
  ctx.font = "700 84px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText("Scannez pour commander", W / 2, 380);
  ctx.fillStyle = "#6b7a93";
  ctx.font = "400 44px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText("Ouvrez l'appareil photo de votre téléphone", W / 2, 450);

  const qr = await QRCode.toDataURL(opts.url, { width: 760, margin: 1, color: { dark: "#10264f", light: "#ffffff" } });
  const img = new Image();
  await new Promise<void>((res) => { img.onload = () => res(); img.src = qr; });
  ctx.drawImage(img, (W - 760) / 2, 520, 760, 760);

  // Pastille table
  ctx.fillStyle = "#10264f";
  const label = opts.label;
  ctx.font = "700 64px system-ui, -apple-system, Segoe UI, sans-serif";
  const tw = ctx.measureText(label).width + 120;
  roundRect(ctx, (W - tw) / 2, 1340, tw, 120, 60); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.fillText(label, W / 2, 1422);

  ctx.fillStyle = "#98a4b8";
  ctx.font = "500 34px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText("Propulsé par SERVIO", W / 2, 1545);

  const a = document.createElement("a");
  a.href = c.toDataURL("image/png");
  a.download = opts.filename;
  a.click();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
