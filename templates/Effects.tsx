// Эффекты по командам (Монтажёр Vadim Pro AI). Кадр 1080×1920, время T — секунды исходника (как в Montazh.tsx).
// Каждый эффект — компонент с параметрами: когда появиться (a), когда уйти (b), что показать. Картинки — необязательны.
// Пример всего набора без своих файлов: EffectsDemo.tsx (композиция "EffectsDemo").
//
//   PalmCard      «покажи на моей руке канал» — карточка над ладонью, счётчик, колесо картинок
//   SplitHalf     «раздели экран» — слева список, «комикс» из того же видео или картинка
//   LightPanel    «ярче / темнее» — панель с ползунком; lightFilter() — то же самое на видео
//   Player        «смени музыку» — плеер переключается в момент смены (звук — MusicSwap.tsx)
//   SfxPanel      «покажи звуки» — карточки звуков; SfxAudio — сами звуки на тех же секундах
//   SubtitleCards «топ-20 субтитров» — 20 стилей одного слова
//   BackgroundSwap «поставь меня на пляж» — новый фон шторкой; поверх кладётся вырезка person.webm
import React from "react";
import {Audio, Img, OffthreadVideo, Sequence, interpolate, spring, staticFile, Easing} from "remotion";

const FPS = 30;
const FONT = "'Montserrat', sans-serif";
const ACCENT = "#D97757", YELLOW = "#ffd23f", GREEN = "#3ddc84", INK = "#0b0a14";

const cl = {extrapolateLeft: "clamp", extrapolateRight: "clamp"} as const;
const lin = (t: number, a: number, b: number, v0 = 0, v1 = 1) => interpolate(t, [a, b], [v0, v1], cl);
const easeIO = Easing.bezier(0.65, 0, 0.35, 1);
const sm = (t: number, a: number, b: number, v0 = 0, v1 = 1) => interpolate(t, [a, b], [v0, v1], {...cl, easing: easeIO});
const pop = (t: number, a: number, damping = 12) => (t < a ? 0 : spring({frame: (t - a) * FPS, fps: FPS, config: {damping, stiffness: 190}}));
const on = (t: number, a: number, b: number, fi = 0.12, fo = 0.15) => Math.min(lin(t, a, a + fi), 1 - lin(t, b - fo, b));
const panel: React.CSSProperties = {background: "rgba(12,10,22,0.8)", borderRadius: 26, border: "1px solid rgba(255,255,255,0.16)", boxShadow: "0 18px 44px rgba(0,0,0,0.45)"};

// ---------------------------------------------------------------- PalmCard
// x, y — центр карточки: замерить по кадру, где ладонь (ffmpeg -ss <сек> -i исходник.mp4 -frames:v 1 кадр.png).
const PLATFORM = {
  YouTube: {c: "#ff0033", btn: "Подписаться", unit: "подписчиков"},
  TikTok: {c: "#fe2c55", btn: "Подписаться", unit: "подписчиков"},
  Instagram: {c: "#d62976", btn: "Подписаться", unit: "подписчиков"},
  Telegram: {c: "#2aabee", btn: "Вступить", unit: "участников"},
  Товар: {c: "#ff7a1a", btn: "Купить", unit: "продаж"},
} as const;
type Platform = keyof typeof PLATFORM;

const Drum: React.FC<{v: number; place: number; speed: number; size: number; color: string}> = ({v, place, speed, size, color}) => {
  const pos = (v / Math.pow(10, place)) % 10;
  const show = v >= Math.pow(10, place) || place === 0;
  const blur = Math.min(6, (Math.abs(speed) / Math.pow(10, place)) * 0.012);
  return (
    <div style={{height: size, overflow: "hidden", width: size * 0.62, opacity: show ? 1 : 0}}>
      <div style={{transform: `translateY(${-pos * size}px)`, filter: blur > 0.3 ? `blur(${blur}px)` : undefined}}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d, i) => (
          <div key={i} style={{height: size, lineHeight: `${size}px`, textAlign: "center", fontFamily: FONT, fontWeight: 900, fontSize: size * 0.95, color}}>{d}</div>
        ))}
      </div>
    </div>
  );
};

export const PalmCard: React.FC<{
  T: number; a: number; b: number; x: number; y: number;
  platform: Platform; name: string; handle?: string; value: number; // value — до скольки досчитать
  countA?: number; countB?: number; avatar?: string; images?: string[]; scale?: number;
}> = ({T, a, b, x, y, platform, name, handle, value, countA = a + 0.6, countB = a + 2.2, avatar, images = [], scale = 1.4}) => {
  if (T < a - 0.1 || T > b + 0.3) return null;
  const P = PLATFORM[platform];
  const k = pop(T, a, 10), o = on(T, a, b, 0.1, 0.25);
  const cnt = (t: number) => interpolate(t, [countA, countB], [0, value], {...cl, easing: Easing.out(Easing.cubic)});
  const v = cnt(T), speed = (cnt(T + 1 / FPS) - v) * FPS;
  const done = T > countB + 0.05;
  const places = Math.max(1, String(Math.round(value)).length);
  const bob = Math.sin(T * 3.1) * 4;
  const spin = (T - a) * 70, ringK = sm(T, a + 0.15, a + 0.7);
  const ring = (front: boolean) => images.length > 0 && (
    <div style={{position: "absolute", left: 0, top: 150 + bob, width: 0, height: 0, transformStyle: "preserve-3d",
      transform: `perspective(1100px) rotateX(-22deg) rotateZ(-6deg) scale(${ringK})`}}>
      {images.map((src, i) => {
        const ang = (((spin + (i * 360) / images.length) % 360) + 360) % 360;
        const z = Math.cos((ang * Math.PI) / 180);
        if (z > 0 !== front) return null;
        return (
          <div key={i} style={{position: "absolute", left: -55, top: -35, width: 110, height: 70, borderRadius: 10, overflow: "hidden",
            transform: `rotateY(${ang}deg) translateZ(230px)`, opacity: (0.45 + 0.55 * Math.max(0, z)) * ringK, border: "2px solid rgba(255,255,255,0.35)"}}>
            <Img src={staticFile(src)} style={{width: 110, height: 70, objectFit: "cover", display: "block"}} />
          </div>
        );
      })}
    </div>
  );
  return (
    <div style={{position: "absolute", left: x, top: y, opacity: o, transform: `scale(${scale})`}}>
      {ring(false)}
      <div style={{position: "absolute", left: -170, top: 120, width: 340, height: 90, borderRadius: "50%",
        background: `radial-gradient(ellipse, ${P.c}88, transparent 70%)`, opacity: k}} />
      <div style={{position: "absolute", left: -160, top: -120 + bob, width: 320,
        transform: `perspective(900px) rotateX(${(1 - k) * 70 + 12}deg) rotateY(-14deg) scale(${0.4 + 0.6 * k})`, transformOrigin: "50% 100%"}}>
        <div style={{background: "rgba(28,26,40,0.74)", backdropFilter: "blur(10px)", border: "1.5px solid rgba(255,255,255,0.28)", borderRadius: 24, padding: 16,
          boxShadow: "0 20px 44px rgba(0,0,0,0.55)"}}>
          <div style={{display: "flex", alignItems: "center", gap: 12}}>
            <div style={{width: 56, height: 56, borderRadius: 28, padding: 3, background: P.c, flex: "none"}}>
              {avatar ? <Img src={staticFile(avatar)} style={{width: 50, height: 50, borderRadius: 25, display: "block", objectFit: "cover"}} />
                : <div style={{width: 50, height: 50, borderRadius: 25, background: "#1c1a28", color: "#fff", display: "grid", placeItems: "center", fontFamily: FONT, fontWeight: 900, fontSize: 24}}>{name[0]}</div>}
            </div>
            <div style={{minWidth: 0}}>
              <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 23, color: "#fff", whiteSpace: "nowrap"}}>{name}</div>
              <div style={{fontFamily: FONT, fontWeight: 600, fontSize: 16, color: "rgba(255,255,255,0.6)", whiteSpace: "nowrap"}}>{handle ? `${handle} · ` : ""}{platform}</div>
            </div>
          </div>
          <div style={{textAlign: "center", marginTop: 12}}>
            <div style={{display: "flex", justifyContent: "center"}}>
              {Array.from({length: places}, (_, i) => places - 1 - i).map((pl) => <Drum key={pl} v={v} place={pl} speed={speed} size={54} color={done ? "#fff" : P.c} />)}
            </div>
            <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 15, color: P.c, marginTop: 2}}>{P.unit}</div>
          </div>
          <div style={{marginTop: 12, height: 46, borderRadius: 23, display: "flex", alignItems: "center", justifyContent: "center",
            background: done ? "rgba(255,255,255,0.18)" : P.c, fontFamily: FONT, fontWeight: 800, fontSize: 21, color: "#fff"}}>{done ? "✓ Готово" : P.btn}</div>
        </div>
      </div>
      {ring(true)}
    </div>
  );
};

// ---------------------------------------------------------------- SplitHalf
// Слева половина кадра: mode "list" — заголовок и пункты (каждый на своей секунде), "comic" — то же видео чёрно-белым рисунком,
// "image" — картинка (например, мультяшка автора). Справа остаётся живое видео.
export const SplitHalf: React.FC<{
  T: number; a: number; b: number; W?: number; H?: number; mode: "list" | "comic" | "image";
  title?: string; items?: {at: number; text: string}[]; video?: string; videoStartSec?: number; image?: string;
}> = ({T, a, b, W = 1080, H = 1920, mode, title, items = [], video, videoStartSec = 0, image}) => {
  const k = sm(T, a, a + 0.45) * (1 - sm(T, b - 0.3, b));
  if (k <= 0) return null;
  const half = W / 2;
  return (
    <>
      <svg width="0" height="0" style={{position: "absolute"}}>
        <filter id="comic">
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer><feFuncR type="discrete" tableValues="0 0.35 0.7 1" /><feFuncG type="discrete" tableValues="0 0.35 0.7 1" /><feFuncB type="discrete" tableValues="0 0.35 0.7 1" /></feComponentTransfer>
        </filter>
      </svg>
      <div style={{position: "absolute", left: 0, top: 0, width: half, height: H, overflow: "hidden", clipPath: `inset(0 ${(1 - k) * 100}% 0 0)`, background: "#16141f"}}>
        {mode === "comic" && video && (
          <OffthreadVideo src={staticFile(video)} muted startFrom={Math.round(videoStartSec * FPS)}
            style={{position: "absolute", left: 0, top: 0, width: W, height: H, objectFit: "cover", filter: "url(#comic) contrast(1.6)"}} />
        )}
        {mode === "comic" && <div style={{position: "absolute", inset: 0, backgroundImage: "radial-gradient(rgba(0,0,0,0.35) 1.6px, transparent 1.7px)", backgroundSize: "9px 9px", mixBlendMode: "multiply"}} />}
        {mode === "image" && image && <Img src={staticFile(image)} style={{position: "absolute", inset: 0, width: half, height: H, objectFit: "cover"}} />}
        {mode === "list" && (
          <div style={{position: "absolute", left: 80, right: 30, top: H * 0.22}}>
            {title && <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 52, color: YELLOW, lineHeight: 1.05, marginBottom: 34}}>{title}</div>}
            {items.map((it, i) => {
              const p = pop(T, it.at, 13);
              if (p <= 0) return null;
              return (
                <div key={i} style={{display: "flex", gap: 16, alignItems: "flex-start", marginBottom: 26, opacity: Math.min(1, p * 1.5), transform: `translateX(${(1 - p) * -80}px)`}}>
                  <div style={{flex: "none", width: 52, height: 52, borderRadius: 14, background: ACCENT, color: "#fff", display: "grid", placeItems: "center", fontFamily: FONT, fontWeight: 900, fontSize: 28}}>{i + 1}</div>
                  <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 38, color: "#fff", lineHeight: 1.15}}>{it.text}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <div style={{position: "absolute", left: half - 3, top: 0, width: 6, height: H * k, background: "#fff", boxShadow: "0 0 24px rgba(255,255,255,0.8)"}} />
    </>
  );
};

// ---------------------------------------------------------------- LightPanel + lightFilter
// up — секунда слова «ярче», down — секунда слова «темнее». lightFilter(T, up, down) поставить в style.filter видео.
export const lightLevel = (T: number, up: number, down: number) => 0.22 * sm(T, up, up + 0.6) - 0.5 * sm(T, down, down + 0.7);
export const lightFilter = (T: number, up: number, down: number) => `brightness(${1 + lightLevel(T, up, down)})`;
export const LightPanel: React.FC<{T: number; a: number; b: number; up: number; down: number; x?: number; y?: number}> = ({T, a, b, up, down, x = 540, y = 300}) => {
  if (T < a || T > b + 0.2) return null;
  const k = pop(T, a, 13), o = on(T, a, b, 0.1, 0.25);
  const lv = lightLevel(T, up, down);
  const pct = Math.round(lv * 100);
  const hot = T < down ? YELLOW : "#8fb4ff";
  return (
    <div style={{position: "absolute", left: x, top: y, width: 380, opacity: o, transform: `translateX(${(1 - k) * 200}px)`, ...panel, padding: "22px 26px 28px"}}>
      <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 30, color: "#fff", letterSpacing: 3}}>{T < down ? "☀ СВЕТ" : "☾ СВЕТ"}</div>
      <div style={{display: "flex", justifyContent: "space-between", marginTop: 18, fontFamily: FONT, fontWeight: 700, fontSize: 26, color: hot}}>
        <span>{T < down ? "Ярче" : "Темнее"}</span><span style={{fontVariantNumeric: "tabular-nums"}}>{pct > 0 ? "+" : ""}{pct}</span>
      </div>
      <div style={{position: "relative", height: 8, borderRadius: 4, background: "linear-gradient(90deg,#2b2f5a,#fff3b0)", marginTop: 14}}>
        <div style={{position: "absolute", left: `${50 + lv * 90}%`, top: -12, width: 32, height: 32, marginLeft: -16, borderRadius: 16, background: hot, boxShadow: `0 0 18px ${hot}`}} />
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- Player
// swap — секунда слова «музыку» (то же число, что swapSec у MusicSwap минус HEAD).
export const Player: React.FC<{T: number; a: number; b: number; swap: number; titleA: string; titleB: string; x?: number; y?: number}> = ({T, a, b, swap, titleA, titleB, x = 80, y = 300}) => {
  if (T < a || T > b + 0.2) return null;
  const k = pop(T, a, 13), o = on(T, a, b, 0.1, 0.2);
  const sw = sm(T, swap - 0.05, swap + 0.35);
  const c = T < swap ? "#6f86ff" : GREEN;
  const bars = Array.from({length: 16}, (_, i) => 12 + Math.abs(Math.sin(T * (T < swap ? 7 : 10) + i * 1.7)) * (T < swap ? 40 : 58));
  return (
    <div style={{position: "absolute", left: x, top: y, width: 520, opacity: o, transform: `translateY(${(1 - k) * -140}px)`, ...panel, padding: "20px 24px"}}>
      <div style={{display: "flex", alignItems: "center", gap: 18}}>
        <div style={{width: 84, height: 84, borderRadius: 18, background: c, transform: `rotateY(${sw * 180}deg)`, display: "grid", placeItems: "center", fontSize: 40}}>♪</div>
        <div style={{flex: 1, overflow: "hidden"}}>
          <div style={{fontFamily: FONT, fontWeight: 600, fontSize: 22, color: "rgba(255,255,255,0.6)"}}>Играет на фоне</div>
          <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 34, color: "#fff", whiteSpace: "nowrap",
            transform: `translateY(${Math.sin(sw * Math.PI) * -16}px)`, opacity: 1 - Math.sin(sw * Math.PI) * 0.8}}>{T < swap + 0.17 ? titleA : titleB}</div>
        </div>
      </div>
      <div style={{display: "flex", alignItems: "flex-end", gap: 7, height: 72, marginTop: 14}}>
        {bars.map((h, i) => <div key={i} style={{flex: 1, height: h, borderRadius: 3, background: c}} />)}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- SfxPanel + SfxAudio
// items: имя на карточке, файл в public/ (необязательно), секунда. Звуки брать бесплатные: pixabay.com/sound-effects.
export type Sfx = {name: string; file?: string; at: number; color?: string};
const SFX_COLORS = ["#5b8cff", GREEN, YELLOW, "#ff7ac6", "#ff5d5d", ACCENT];
export const SfxPanel: React.FC<{T: number; a: number; b: number; items: Sfx[]; y?: number}> = ({T, a, b, items, y = 1090}) => {
  if (T < a || T > b + 0.2) return null;
  const o = on(T, a, b, 0.12, 0.25), k = pop(T, a, 14), head = lin(T, a + 0.1, b);
  return (
    <div style={{position: "absolute", left: 80, right: 240, top: y, height: 300, opacity: o, transform: `perspective(1000px) rotateX(${18 + (1 - k) * 50}deg)`,
      transformOrigin: "50% 100%", ...panel, padding: "18px 22px"}}>
      <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 24, color: "rgba(255,255,255,0.6)", letterSpacing: 2}}>ЗВУКИ</div>
      <div style={{position: "relative", height: 220, marginTop: 8}}>
        {items.map((s, i) => {
          const p = pop(T, s.at, 11);
          const n = Math.max(1, items.length);
          return (
            <div key={i} style={{position: "absolute", left: `${2 + (i * 76) / n}%`, top: (i % 2) * 96 + 10, width: "26%", height: 76, borderRadius: 14,
              background: s.color ?? SFX_COLORS[i % SFX_COLORS.length], opacity: Math.min(1, p * 1.4), transform: `scale(${0.6 + 0.4 * p})`,
              display: "flex", alignItems: "center", paddingLeft: 16, fontFamily: FONT, fontWeight: 800, fontSize: 28, color: INK}}>{s.name}</div>
          );
        })}
        <div style={{position: "absolute", left: `${head * 100}%`, top: -4, bottom: -4, width: 4, background: "#fff", boxShadow: "0 0 10px #fff"}} />
      </div>
    </div>
  );
};
// head — HEAD из Montazh.tsx (поле в начале): звук ставится на кадр (head + at).
export const SfxAudio: React.FC<{items: Sfx[]; head: number; volume?: number}> = ({items, head, volume = 0.5}) => (
  <>{items.filter((s) => s.file).map((s, i) => (
    <Sequence key={i} from={Math.round((head + s.at) * FPS)} durationInFrames={FPS * 2} layout="none"><Audio src={staticFile(s.file!)} volume={volume} /></Sequence>
  ))}</>
);

// ---------------------------------------------------------------- SubtitleCards
const STYLES = ["Классика", "Неон", "Караоке", "Градиент", "Обводка", "Размытие", "Тень", "Пиксель", "Маркер", "Курсив",
  "Разрядка", "Пульс", "Хром", "Бабл", "Печать", "Глитч", "Мел", "Штамп", "Ретро", "Огонь"];
const LOOKS: React.CSSProperties[] = [
  {color: "#fff"}, {color: "#7dfcff", textShadow: "0 0 14px #3ff"}, {color: YELLOW},
  {backgroundImage: "linear-gradient(90deg,#ff7ac6,#9b6bff)", WebkitBackgroundClip: "text", color: "transparent"},
  {WebkitTextStroke: "2px #fff", color: "transparent"}, {color: "#fff", filter: "blur(1.2px)"}, {color: "#fff", textShadow: "4px 4px 0 #000"},
  {color: GREEN, fontFamily: "monospace"}, {background: YELLOW, color: INK, padding: "0 8px", borderRadius: 6}, {color: "#fff", fontStyle: "italic"},
  {color: "#fff", letterSpacing: 6}, {color: "#ff5d8f", textShadow: "0 0 18px #ff5d8f"},
  {backgroundImage: "linear-gradient(180deg,#fff,#8a8a8a)", WebkitBackgroundClip: "text", color: "transparent"},
  {background: "#fff", color: INK, padding: "0 10px", borderRadius: 18}, {color: "#fff", fontFamily: "Courier New, monospace"},
  {color: "#fff", textShadow: "3px 0 #f0f, -3px 0 #0ff"}, {color: "#e8e8e8", opacity: 0.85}, {color: "#ff4d4d", border: "3px solid #ff4d4d", padding: "0 8px"},
  {color: "#ffb347", textShadow: "0 3px 0 #a0522d"}, {backgroundImage: "linear-gradient(0deg,#ff3d00,#ffd23f)", WebkitBackgroundClip: "text", color: "transparent"},
];
// 10 карточек по краям кадра (лицо в центре не закрывают), каждая раз в 0,9 с меняет стиль: за 2 с проходят все 20.
const CARD_POS: [number, number, number][] = [[210, 385, 26], [790, 385, -26], [210, 610, 30], [790, 610, -30], [210, 835, 24], [790, 835, -24],
  [210, 1060, 20], [710, 1060, -20], [210, 1285, 16], [710, 1285, -16]]; // всё внутри безопасной зоны
export const SubtitleCards: React.FC<{T: number; a: number; b: number; word: string}> = ({T, a, b, word}) => {
  if (T < a - 0.05 || T > b + 0.2) return null;
  const o = on(T, a, b, 0.1, 0.25);
  return (
    <div style={{position: "absolute", inset: 0, opacity: o, perspective: 1200}}>
      {CARD_POS.map(([cx, cy, ry], i) => {
        const p = pop(T, a + 0.05 + i * 0.06, 12);
        const st = (i + Math.floor((T - a) / 0.9) * 10) % 20;
        return (
          <div key={i} style={{position: "absolute", left: cx - 130, top: cy - 75 + Math.sin(T * 1.6 + i) * 8, width: 260, height: 150, borderRadius: 20,
            background: "linear-gradient(160deg, rgba(60,56,80,0.85), rgba(18,16,30,0.88))", border: "1px solid rgba(255,255,255,0.22)",
            transform: `rotateY(${ry * p}deg) scale(${0.4 + 0.6 * p})`, opacity: Math.min(1, p * 1.6)}}>
            <div style={{position: "absolute", left: 16, top: 12, fontFamily: FONT, fontWeight: 700, fontSize: 18, color: "rgba(255,255,255,0.6)"}}>{String(st + 1).padStart(2, "0")} · {STYLES[st]}</div>
            <div style={{position: "absolute", left: 0, right: 0, top: 54, textAlign: "center"}}>
              <span style={{fontFamily: FONT, fontWeight: 900, fontSize: 42, display: "inline-block", ...LOOKS[st]}}>{word}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ---------------------------------------------------------------- BackgroundSwap
// Новый фон шторкой справа налево с секунды a. Сверху обязательно положить вырезку автора:
//   <BackgroundSwap .../> затем <OffthreadVideo src={staticFile("person.webm")} transparent .../> (scripts/cutout.sh).
// tint — подогнать свет на человеке под фон (например "brightness(1.05) sepia(0.15)" для заката) — ставится на person.webm.
export const BackgroundSwap: React.FC<{T: number; a: number; src: string; W?: number; H?: number; wipe?: number; video?: boolean}> = ({T, a, src, W = 1080, H = 1920, wipe = 0.35, video}) => {
  if (T < a) return null;
  const w = sm(T, a, a + wipe), edge = (1 - w) * W;
  const st: React.CSSProperties = {position: "absolute", left: -30, top: -50, width: W + 60, height: H + 100, objectFit: "cover",
    transform: `scale(${1.02 + 0.03 * Math.min(1, (T - a) / 15)})`, filter: "blur(2px)"};
  return (
    <div style={{position: "absolute", inset: 0, clipPath: `inset(0 0 0 ${edge}px)`, overflow: "hidden"}}>
      {video ? <OffthreadVideo src={staticFile(src)} muted style={st} /> : <Img src={staticFile(src)} style={st} />}
      {w < 1 && <div style={{position: "absolute", top: 0, bottom: 0, left: edge - 6, width: 12, background: "#fff", boxShadow: "0 0 24px 8px rgba(255,255,255,0.7)", opacity: 1 - w}} />}
    </div>
  );
};
