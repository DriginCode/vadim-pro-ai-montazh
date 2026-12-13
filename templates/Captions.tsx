// Подписи «Монтажёр Vadim Pro AI»: 1–3 слова на полупрозрачной плашке, сбоку от лица.
// Правила: переносы ТОЛЬКО по "\n" (whiteSpace nowrap), не влезает — уменьшаем шрифт, а не ломаем строку;
// подпись никогда не заходит на лицо (FACE_L..FACE_R по x в кадре).
// Шрифт: в корне композиции вызвать loadFont() из @remotion/google-fonts/Montserrat (см. Montazh.tsx), иначе ширина меряется не тем шрифтом.
import React from "react";
import {interpolate, spring} from "remotion";

export type Cap = {a: number; b: number; text: string; x: number; y: number; size?: number; color?: string; align?: "left" | "right" | "center"; accent?: string};

export const CAP_CFG = {
  FPS: 30, FW: 1080,              // ширина кадра, где живут подписи
  FACE_L: 440, FACE_R: 660,       // лицо по x: левые подписи кончаются до FACE_L, правые начинаются от FACE_R (замерить по кадру!)
  SAFE_L: 80, SAFE_R: 920,        // безопасная зона: Instagram срезает бока, справа внизу кнопки
  FONT: "'Montserrat', sans-serif", ACCENT: "#F2A27F",
};

const cl = {extrapolateLeft: "clamp", extrapolateRight: "clamp"} as const;
const lin = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], cl);
const on = (t: number, a: number, b: number, fi = 0.06, fo = 0.12) => Math.min(lin(t, a, a + fi), 1 - lin(t, b - fo, b));
const pop = (t: number, a: number) => (t < a ? 0 : spring({frame: (t - a) * CAP_CFG.FPS, fps: CAP_CFG.FPS, config: {damping: 11, stiffness: 190}}));

let ctx: CanvasRenderingContext2D | null = null;
const textW = (t: string, size: number) => {
  if (!ctx) ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return t.length * size * 0.62;
  ctx.font = `900 ${size}px Montserrat`;
  return ctx.measureText(t).width * 1.06;
};

export const CapView: React.FC<{c: Cap; T: number}> = ({c, T}) => {
  const {FW, FACE_L, FACE_R, SAFE_L, SAFE_R, FONT, ACCENT} = CAP_CFG;
  const k = pop(T, c.a), o = on(T, c.a, c.b);
  const size = c.size ?? 50, al = c.align ?? "left", lines = c.text.split("\n");
  const fs = (ln: string) => (c.accent && ln.includes(c.accent) ? size * 1.18 : size * 0.78);
  const room = (al === "center" ? 2 * Math.min(c.x - SAFE_L, SAFE_R - c.x) : c.x > FW / 2 ? SAFE_R - Math.max(c.x, FACE_R) : FACE_L - Math.max(c.x, SAFE_L)) - 36;
  const fit = Math.min(1, room / Math.max(...lines.map((ln) => textW(ln, fs(ln)))));
  // правая подпись никогда не начинается левее FACE_R, левая — не правее FACE_L (лицо закрывать нельзя)
  const x = al === "center" ? c.x : c.x > FW / 2 ? Math.max(c.x, FACE_R) : Math.max(c.x, SAFE_L);
  const anchor: React.CSSProperties = al === "center" ? {left: x, transform: "translateX(-50%)"} : {left: x};
  return (
    <div style={{position: "absolute", top: c.y, ...anchor}}>
      <div style={{opacity: o, transform: `translateY(${(1 - k) * 26}px) scale(${0.86 + 0.14 * k})`, transformOrigin: al === "center" ? "50% 50%" : "0% 50%",
        display: "inline-block", whiteSpace: "nowrap", textAlign: al, padding: "10px 18px 12px", borderRadius: 18, background: "rgba(12,12,20,0.5)",
        backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)", boxShadow: "0 6px 24px rgba(0,0,0,0.25)"}}>
        {lines.map((ln, i) => {
          const acc = c.accent && ln.includes(c.accent);
          return <div key={i} style={{fontFamily: FONT, fontWeight: 900, fontSize: fs(ln) * fit, lineHeight: 1.05,
            color: acc ? (c.color ?? ACCENT) : "#fff", textShadow: "0 2px 8px rgba(0,0,0,0.6)"}}>{ln}</div>;
        })}
      </div>
    </div>
  );
};
