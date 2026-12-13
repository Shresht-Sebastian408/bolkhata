"use client";
import { useEffect, useRef } from "react";

/** BolKhata's voice line. It swells while someone is speaking. */
export default function Waveform({ active, className = "" }: { active: boolean; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const target = useRef(0.25);
  useEffect(() => {
    target.current = active ? 1 : 0.25;
  }, [active]);

  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext("2d")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let level = 0.25;
    let frame = 0;

    const draw = (ms: number) => {
      const dpr = Math.min(devicePixelRatio, 2);
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
        el.width = Math.round(w * dpr);
        el.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      level += (target.current - level) * 0.06;
      const t = ms / 1000;
      for (let k = 0; k < 6; k++) {
        ctx.beginPath();
        for (let x = 0; x <= w; x += 4) {
          const p = x / w;
          const envelope = Math.sin(Math.PI * p) ** 1.5;
          const y =
            Math.sin(p * 9 + t * 1.3 + k * 0.45) * 0.5 +
            Math.sin(p * 23 - t * 2.4 + k * 0.7) * 0.32 * level +
            Math.sin(p * 51 + t * 4.2 + k) * 0.18 * level;
          ctx.lineTo(x, h / 2 + y * envelope * level * h * (0.46 - k * 0.05));
        }
        ctx.strokeStyle = k === 0 ? "#ffb224" : `rgba(255, ${170 - k * 18}, ${90 - k * 8}, ${0.5 - k * 0.07})`;
        ctx.lineWidth = k === 0 ? 3 : 1.5;
        ctx.stroke();
      }
      if (!still) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  return <canvas ref={canvas} aria-hidden className={`pointer-events-none ${className}`} />;
}
