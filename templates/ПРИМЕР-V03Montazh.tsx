// ОБРАЗЕЦ: рилс «Сказал Claude 5 команд — вот что он смонтировал» (канал Vadim Pro AI). Код как есть, для примера.
// Формат повтора: сверху «CLAUDE» — дубль с графикой, снизу «ИСХОДНИК» — тот же дубль как есть.
// Видео: public/vadim-ai/V03/cut_clean.mp4 — склейка 8 фраз из исходника, голос −16 LUFS; розетки на стене убраны покадрово.
// Время в коде — время склейки T (секунды); в кадре оно сдвинуто на HEAD (поле в начале).
// Подписи — словами, которые автор сказал на самом деле, время слов — Whisper по cut.mp4.
import React from "react";
import {AbsoluteFill, Audio, Freeze, Img, OffthreadVideo, Sequence, continueRender, delayRender, interpolate, spring, staticFile, useCurrentFrame, Easing} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import * as THREE from "three";

const FPS = 30;
const FONT = "'Montserrat', sans-serif";
const DIR = "vadim-ai/V03/";
const HEAD = 0.6;           // поле до первого слова
const CUT = 39.567;         // длина склейки
// Невнятный обрывок «ну а» на склейке после названия города — перескакиваем 0,45 с склейки.
// Все тайминги в файле — во времени склейки cut.mp4; ролик короче на JUMP, время кадра пересчитывает remapT.
const JUMP_A = 32.26, JUMP = 0.60; // до начала «если» (32,86): «ну а» целиком вон
const remapT = (T: number) => (T < JUMP_A ? T : T + JUMP);
const compAt = (at: number) => (at < JUMP_A ? at : at - JUMP); // время склейки → время ролика
// хвост «и я вышлю тебе гайд, как настроить такой монтаж с Claude» — голосовой клон ElevenLabs (eleven_v4), голос длиннее склейки:
const PLATE_A = 37.2; // после «МОНТАЖ» — финальная плашка на весь экран под голос клона, лица больше не видно
const SPEECH_END = 40.75; // последнее слово клона; после него ровно 1 с и конец
export const V03_DUR = HEAD + SPEECH_END + 1.0 - JUMP;

// Цвета канала: белый гротеск, акцент фиолетовым / зелёным / жёлтым.
const VIOLET = "#D97757"; // цвет Claude
const ACCENT_TXT = "#F2A27F"; // тот же оттенок светлее: читается на тёмной плашке
const GREEN = "#3ddc84";
const YELLOW = "#ffd23f";
const INK = "#0b0a14";

// Раскладка 1080×1920: плашка CLAUDE, верхний кадр 1080×608, плашка ИСХОДНИК, нижний кадр.
const FW = 1080, FH = 608;
const TOP_Y = 236, LOW_Y = 942;

// Глобус: public/vadim-ai/V03/earth.jpg — NASA Blue Marble (общественное достояние), ссылка в SKILL.md.
const EARTH_TEX = true;
// Музыка: два трека под «замени музыку». null — пока нет своих треков (платная генерация — только с «да» автора).
const MUSIC_A: string | null = "music-B-drive.wav"; // ElevenLabs Music, −18 LUFS; начинаем с бодрого
const MUSIC_B: string | null = "music-C-hype.wav"; // на «замени МУЗЫКУ» — похожий по драйву, другая мелодия

const cl = {extrapolateLeft: "clamp", extrapolateRight: "clamp"} as const;
const lin = (t: number, a: number, b: number, v0 = 0, v1 = 1) => interpolate(t, [a, b], [v0, v1], cl);
const easeIO = Easing.bezier(0.65, 0, 0.35, 1);
const sm = (t: number, a: number, b: number, v0 = 0, v1 = 1) => interpolate(t, [a, b], [v0, v1], {...cl, easing: easeIO});
const pop = (t: number, a: number, damping = 12) => (t < a ? 0 : spring({frame: (t - a) * FPS, fps: FPS, config: {damping, stiffness: 190}}));
const on = (t: number, a: number, b: number, fi = 0.12, fo = 0.15) => Math.min(lin(t, a, a + fi), 1 - lin(t, b - fo, b));

// --- подписи: 1–3 слова, сбоку от лица -------------------------------------------------
type Cap = {a: number; b: number; text: string; x: number; y: number; size?: number; color?: string; align?: "left" | "right" | "center"; accent?: string};
const CAPS: Cap[] = [
  {a: 0.0, b: 0.9, text: "я просто\nпокажу", x: 92, y: 250},
  {a: 0.84, b: 1.75, text: "на что\nспособен", x: 660, y: 250},
  {a: 1.7, b: 2.6, text: "CLAUDE\nв монтаже", x: 92, y: 230, accent: "CLAUDE", size: 70},
  {a: 2.62, b: 3.62, text: "а вы уже\nсами решите", x: 660, y: 250},
  {a: 3.62, b: 5.05, text: "нужно оно вам\nили нет", x: 660, y: 250, accent: "или нет"},
  {a: 5.18, b: 7.05, text: "покажи\nна моей руке\nYouTube-канал", x: 92, y: 160, size: 42, accent: "YouTube-канал"},
  {a: 7.02, b: 9.0, text: "и анимируй\nколичество\nподписчиков", x: 92, y: 360, size: 46},
  {a: 9.2, b: 11.15, text: "теперь раздели\nэкран на два", x: 540, y: 500, align: "center", size: 44},
  {a: 11.38, b: 13.2, text: "слева сделаем\nменя мультяшного", x: 810, y: 500, align: "center", size: 38, accent: "мультяшного"},
  {a: 14.06, b: 15.0, text: "сделаем\nвидео", x: 92, y: 250},
  {a: 15.3, b: 16.5, text: "чуть-чуть\nпоярче", x: 92, y: 250, accent: "поярче", color: YELLOW},
  {a: 16.72, b: 18.9, text: "а теперь занизь\nэкспозицию", x: 92, y: 250, accent: "экспозицию"},
  {a: 19.36, b: 20.12, text: "а сейчас\nзаменим", x: 660, y: 230},
  {a: 20.12, b: 21.8, text: "МУЗЫКУ,\nкоторая играет\nна фоне", x: 660, y: 210, accent: "МУЗЫКУ"},
  {a: 22.02, b: 22.92, text: "покажи\nзвуки", x: 660, y: 90, accent: "звуки", size: 60},
  {a: 22.96, b: 24.12, text: "которые\nты можешь\nналожить", x: 92, y: 90, size: 46},
  {a: 24.12, b: 26.3, text: "и топ-20 самых\nтрендовых субтитров", x: 540, y: 520, align: "center", size: 34, accent: "топ-20"},
  {a: 26.24, b: 28.42, text: "сделай\n3D-карту\nпланеты", x: 92, y: 160, accent: "3D-карту", size: 52},
  {a: 28.42, b: 30.75, text: "и покажи место,\nгде я прямо\nсейчас нахожусь", x: 92, y: 160, size: 48},
  {a: 31.04, b: 32.4, text: "мой город\nЛондон", x: 92, y: 200, accent: "Лондон", size: 66},
  {a: 32.6, b: 33.9, text: "если хочешь\nнаучиться", x: 660, y: 120},
  {a: 33.88, b: 35.5, text: "делать такие\nже видео\nс CLAUDE", x: 660, y: 120, accent: "CLAUDE", size: 42},
  {a: 35.6, b: 36.42, text: "пиши в\nкомментариях", x: 660, y: 120},
  {a: 36.4, b: 37.15, text: "слово\nМОНТАЖ", x: 660, y: 110, accent: "МОНТАЖ", size: 58},
];

// ширина строки в px тем же шрифтом (canvas), с запасом на случай, если шрифт ещё не подгрузился
let measureCtx: CanvasRenderingContext2D | null = null;
const textW = (t: string, size: number) => {
  if (!measureCtx) measureCtx = document.createElement("canvas").getContext("2d");
  if (!measureCtx) return t.length * size * 0.62;
  measureCtx.font = `900 ${size}px Montserrat`;
  return measureCtx.measureText(t).width * 1.06;
};
// Подписи: строки только там, где поставлен \n, авто-переноса нет (иначе «в» уезжает в отдельную строку).
// Если строка не влезает в своё место — вся подпись чуть уменьшается, а не ломается.
const CapView: React.FC<{c: Cap; T: number}> = ({c, T}) => {
  const k = pop(T, c.a, 11);
  const o = on(T, c.a, c.b, 0.06, 0.12);
  const size = c.size ?? 50;
  const al = c.align ?? "left";
  const lines = c.text.split("\n");
  const fs = (ln: string) => (c.accent && ln.includes(c.accent) ? size * 1.18 : size * 0.78);
  // лицо в верхнем кадре занимает x ≈ 450–650: левые подписи кончаются до 440, правые начинаются от 660
  const room = (al === "center" ? 900 : c.x > FW / 2 ? FW - 56 - Math.max(c.x, 660) : 440 - c.x) - 36;
  const fit = Math.min(1, room / Math.max(...lines.map((ln) => textW(ln, fs(ln)))));
  const anchor: React.CSSProperties = al === "center" ? {left: c.x, transform: "translateX(-50%)"} : {left: c.x};
  return (
    <div style={{position: "absolute", top: c.y, ...anchor}}>
      <div style={{opacity: o, transform: `translateY(${(1 - k) * 26}px) scale(${0.86 + 0.14 * k})`, transformOrigin: al === "center" ? "50% 50%" : "0% 50%",
        display: "inline-block", whiteSpace: "nowrap", textAlign: al, padding: "10px 18px 12px", borderRadius: 18, background: "rgba(12,12,20,0.5)",
        backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)", boxShadow: "0 6px 24px rgba(0,0,0,0.25)"}}>
        {lines.map((ln, i) => {
          const isAcc = c.accent && ln.includes(c.accent);
          return (
            <div key={i} style={{fontFamily: FONT, fontWeight: 900, fontSize: fs(ln) * fit, lineHeight: 1.05,
              color: isAcc ? (c.color ?? ACCENT_TXT) : "#fff", letterSpacing: isAcc ? 0.5 : 0, textShadow: "0 2px 8px rgba(0,0,0,0.6)"}}>{ln}</div>
          );
        })}
      </div>
    </div>
  );
};

// --- карточка YouTube на ладони (стекло в 3D, барабан цифр со смазом, колесо из обложек) ---
// Числа условные: подставить свои с открытой страницы канала на день съёмки (подписчики, видео,
// просмотры в тысячах). Обложки — 8 самых просматриваемых видео канала (public/vadim-ai/V03/yt/).
const YT_SUBS = 1000, YT_VIDEOS = 50, YT_VIEWS_K = 100;
const YT_A = 6.34, CARD_END = 9.05, COUNT_A = 7.3, COUNT_B = 8.9;
const Drum: React.FC<{v: number; place: number; speed: number; size: number; color: string}> = ({v, place, speed, size, color}) => {
  const pos = (v / Math.pow(10, place)) % 10; // непрерывное положение барабана
  const show = v >= Math.pow(10, place) || place === 0;
  const blur = Math.min(6, Math.abs(speed) / Math.pow(10, place) * 0.012);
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
const ytCount = (T: number) => interpolate(T, [COUNT_A, COUNT_B], [0, YT_SUBS], {...cl, easing: Easing.out(Easing.cubic)});
const PalmCard: React.FC<{T: number}> = ({T}) => {
  if (T < YT_A - 0.1 || T > CARD_END + 0.3) return null;
  const k = pop(T, YT_A, 10);
  const o = on(T, YT_A, CARD_END, 0.1, 0.25);
  const v = ytCount(T), speed = (ytCount(T + 1 / FPS) - v) * FPS;
  const done = T > COUNT_B + 0.05;
  const press = pop(T, COUNT_B + 0.1, 12);
  const bob = Math.sin(T * 3.1) * 4;
  const cx = 820, cy = 300; // над ладонью
  const spin = (T - YT_A) * 70; // град/с
  const ringK = sm(T, YT_A + 0.15, YT_A + 0.7);
  const Stat: React.FC<{n: React.ReactNode; l: string; hot?: boolean}> = ({n, l, hot}) => (
    <div style={{textAlign: "center"}}>
      <div style={{fontFamily: FONT, fontWeight: 900, fontSize: hot ? 0 : 30, color: "#fff", lineHeight: 1}}>{n}</div>
      <div style={{fontFamily: FONT, fontWeight: 600, fontSize: 15, color: hot ? "#ff4d6d" : "rgba(255,255,255,0.6)", marginTop: 4}}>{l}</div>
    </div>
  );
  const thumbs = [0, 1, 2, 3, 4, 5, 6, 7];
  const ring = (front: boolean) => (
    <div style={{position: "absolute", left: cx, top: cy + 150 + bob, width: 0, height: 0, transformStyle: "preserve-3d",
      transform: `perspective(1100px) rotateX(-22deg) rotateZ(-6deg) scale(${ringK})`}}>
      {thumbs.map((i) => {
        const ang = ((spin + i * 45) % 360 + 360) % 360;
        const z = Math.cos((ang * Math.PI) / 180);
        if ((z > 0) !== front) return null;
        return (
          <div key={i} style={{position: "absolute", left: -55, top: -31, width: 110, height: 62, borderRadius: 10, overflow: "hidden",
            transform: `rotateY(${ang}deg) translateZ(230px)`, opacity: (0.45 + 0.55 * Math.max(0, z)) * ringK, boxShadow: "0 6px 16px rgba(0,0,0,0.45)",
            border: "2px solid rgba(255,255,255,0.35)"}}>
            <Img src={staticFile(`${DIR}yt/th${i}.jpg`)} style={{width: 110, height: 82.5, marginTop: -10.25, display: "block"}} />
          </div>
        );
      })}
    </div>
  );
  return (
    <div style={{position: "absolute", inset: 0, opacity: o}}>
      {ring(false)}
      {/* отсвет на ладони */}
      <div style={{position: "absolute", left: cx - 170, top: cy + 120, width: 340, height: 90, borderRadius: "50%",
        background: "radial-gradient(ellipse, rgba(255,60,90,0.45), rgba(255,60,90,0) 70%)", opacity: k}} />
      <div style={{position: "absolute", left: cx - 160, top: cy - 120 + bob, width: 320,
        transform: `perspective(900px) rotateX(${(1 - k) * 70 + 12}deg) rotateY(-14deg) scale(${0.4 + 0.6 * k})`, transformOrigin: "50% 100%"}}>
        <div style={{background: "rgba(28,26,40,0.72)", backdropFilter: "blur(10px)", border: "1.5px solid rgba(255,255,255,0.28)", borderRadius: 24,
          padding: "16px 18px 16px", boxShadow: "0 20px 44px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.25)"}}>
          <div style={{display: "flex", alignItems: "center", gap: 12}}>
            <div style={{width: 56, height: 56, borderRadius: 28, padding: 3, background: "#ff0033"}}>
              <Img src={staticFile(`${DIR}yt/avatar.jpg`)} style={{width: 50, height: 50, borderRadius: 25, display: "block", border: "2px solid #1c1a28"}} />
            </div>
            <div>
              <div style={{display: "flex", alignItems: "center", gap: 7, fontFamily: FONT, fontWeight: 800, fontSize: 23, color: "#fff"}}>
                Vadim Pro AI
                <div style={{width: 18, height: 18, borderRadius: 9, background: "rgba(255,255,255,0.75)", color: "#1c1a28", fontSize: 12, fontWeight: 900,
                  display: "flex", alignItems: "center", justifyContent: "center"}}>✓</div>
              </div>
              <div style={{fontFamily: FONT, fontWeight: 600, fontSize: 16, color: "rgba(255,255,255,0.6)"}}>@vadim_pro_ai · YouTube</div>
            </div>
          </div>
          <div style={{display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginTop: 14}}>
            <Stat n={YT_VIDEOS} l="видео" />
            <div style={{textAlign: "center"}}>
              <div style={{display: "flex", justifyContent: "center"}}>
                {[2, 1, 0].map((pl) => <Drum key={pl} v={v} place={pl} speed={speed} size={54} color={done ? "#fff" : "#ff4d6d"} />)}
              </div>
              <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 15, color: "#ff4d6d", marginTop: 2}}>подписчиков</div>
            </div>
            <Stat n={`${YT_VIEWS_K}K`} l="просмотров" />
          </div>
          <div style={{marginTop: 14, height: 46, borderRadius: 23, display: "flex", alignItems: "center", justifyContent: "center",
            background: done ? "rgba(255,255,255,0.18)" : "#ff0033", transform: `scale(${done ? 1 - 0.06 * Math.sin(Math.min(1, press) * Math.PI) : 1})`,
            fontFamily: FONT, fontWeight: 800, fontSize: 21, color: "#fff"}}>{done ? "✓ Вы подписаны" : "Подписаться"}</div>
        </div>
      </div>
      {ring(true)}
    </div>
  );
};

// --- «нужно или нет»: взмах руки сбивает плашку -----------
const HIT = 4.55; // ладонь проходит справа налево через место плашки (кадры 4,5–4,6 с)
const NeedPill: React.FC<{T: number}> = ({T}) => {
  if (T < 3.6 || T > HIT + 0.9) return null;
  const p = pop(T, 3.62, 11);
  const fly = Math.max(0, T - HIT);
  const x = 380 - 1500 * fly - 900 * fly * fly, y = 400 - 520 * fly + 600 * fly * fly;
  const rot = -6 * Math.sin(T * 6) * (fly > 0 ? 0 : 1) - 720 * fly;
  const knob = fly > 0 ? 0 : sm(T, 3.75, 3.95);
  const blur = Math.min(10, fly * 40);
  return (
    <div style={{position: "absolute", left: x, top: y + (fly > 0 ? 0 : 6 * Math.sin(T * 5)), transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${p})`,
      filter: blur > 0.2 ? `blur(${blur}px)` : undefined, display: "flex", alignItems: "center", gap: 14,
      background: "#fff", borderRadius: 40, padding: "12px 22px 12px 14px", boxShadow: "0 10px 30px rgba(0,0,0,0.35)"}}>
      <div style={{position: "relative", width: 76, height: 42, borderRadius: 21, background: knob > 0.5 ? GREEN : "#c9c9d1"}}>
        <div style={{position: "absolute", top: 4, left: 4 + 34 * knob, width: 34, height: 34, borderRadius: 17, background: "#fff", boxShadow: "0 2px 6px rgba(0,0,0,0.3)"}} />
      </div>
      <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 36, color: INK}}>НУЖНО</div>
    </div>
  );
};

// --- новая локация вместо дивана: взмах руки «или нет» стирает диван справа налево ------------
// Фон — сгенерированная картинка, файл public/vadim-ai/V03/loc.jpg
const LOC_A = HIT - 0.08;
const LocationBack: React.FC<{T: number; filter: string; shiftX: number}> = ({T, filter, shiftX}) => {
  if (T < LOC_A) return null;
  const w = sm(T, LOC_A, LOC_A + 0.32);
  const edge = (1 - w) * FW;
  return (
    <div style={{position: "absolute", inset: 0, clipPath: `inset(0 0 0 ${edge}px)`, overflow: "hidden"}}>
      <Img src={staticFile(DIR + "loc.jpg")} style={{position: "absolute", left: -30 + shiftX * 0.15, top: -17, width: FW + 60, height: FH + 34, objectFit: "cover",
        filter: `${filter} blur(3px)`, transform: `scale(${1.02 + 0.015 * Math.min(1, (T - LOC_A) / 20)})`}} />
      {w < 1 && <div style={{position: "absolute", top: 0, bottom: 0, left: edge - 6, width: 12, background: "#fff", boxShadow: "0 0 24px 8px rgba(255,255,255,0.7)", opacity: 1 - w}} />}
    </div>
  );
};

// --- сплит с мульт-персонажем автора -----------------------------------------------------------------
const SPLIT_A = 10.2, SPLIT_B = 14.02; // линия рассекает кадр на «два», слева мульт; держим до «А теперь…» (14,06), паузы с «тупняком» нет
const splitK = (T: number) => sm(T, SPLIT_A, SPLIT_A + 0.45) * (1 - sm(T, SPLIT_B - 0.3, SPLIT_B));
// мульт-вставки: лотос в полёте → Натараджасана → стойка на руках, смена «попом»
// фоны — кадры из видео автора: закат над морем, пляж и побережье, скала у дерева
const YOGA: {a: number; b: number; f: string; h: number; y: number; bg: string; by: number}[] = [
  {a: 10.45, b: 12.35, f: "lotus.png", h: 400, y: 110, bg: "bg1.jpg", by: 170},
  {a: 12.35, b: 13.25, f: "nataraja.png", h: 470, y: 90, bg: "bg2.jpg", by: 40},
  {a: 13.25, b: 14.1, f: "hands.png", h: 500, y: 70, bg: "bg3.jpg", by: 230},
];
const MultHalf: React.FC<{T: number}> = ({T}) => {
  const k = splitK(T);
  if (k <= 0) return null;
  const cur = YOGA.find((p) => T >= p.a && T < p.b);
  let fig: React.ReactNode = null;
  if (cur) {
    const i = YOGA.indexOf(cur);
    const st = T - cur.a;
    const p = pop(T, cur.a, i === 0 ? 9 : 14);           // «поп»: перелёт масштаба
    const sq = 1 + 0.18 * Math.exp(-st * 9) * Math.cos(st * 30); // сплющивание и отскок
    let dx = 0, dy = 0, rot = 0;
    if (i === 0) { dy = -18 * Math.sin(st * 3.2) + (1 - p) * 140; }            // левитирует
    if (i === 1) { rot = 3 * Math.sin(st * 4); }                                // держит равновесие
    if (i === 2) { rot = 4 * Math.sin(st * 7); dx = 4 * Math.sin(st * 11); }    // покачивается на руках
    const flash = Math.max(0, 1 - st * 4);
    fig = (
      <>
        {i === 0 && <div style={{position: "absolute", left: FW / 4 - 120, top: cur.y + cur.h + 40, width: 240, height: 26, borderRadius: "50%",
          background: "rgba(0,0,0,0.45)", filter: "blur(6px)", transform: `scale(${1 - 0.12 * Math.sin(st * 3.2)})`}} />}
        <div style={{position: "absolute", left: FW / 4, top: cur.y, height: cur.h, transform: `translateX(-50%) translate(${dx}px, ${dy}px) rotate(${rot}deg) scale(${p * sq}, ${p / sq})`,
          transformOrigin: "50% 100%"}}>
          <Img src={staticFile(`${DIR}yoga/${cur.f}`)} style={{height: cur.h, display: "block"}} />
        </div>
        {flash > 0 && <div style={{position: "absolute", left: FW / 4, top: cur.y + cur.h / 2, width: 40 + 520 * (1 - flash), height: 40 + 520 * (1 - flash),
          transform: "translate(-50%,-50%)", borderRadius: "50%", border: `${6 * flash}px solid ${YELLOW}`, opacity: flash}} />}
      </>
    );
  }
  return (
    <div style={{position: "absolute", left: 0, top: 0, width: FW / 2, height: FH, overflow: "hidden", clipPath: `inset(0 ${(1 - k) * 100}% 0 0)`,
      background: "#16141f"}}>
      <div style={{position: "absolute", inset: 0, backgroundImage: "radial-gradient(rgba(255,255,255,0.10) 2px, transparent 2px)", backgroundSize: "26px 26px"}} />
      {cur && <div style={{position: "absolute", inset: 0, overflow: "hidden"}}>
        <Img src={staticFile(`${DIR}yoga/${cur.bg}`)} style={{position: "absolute", left: 0, top: -cur.by, width: FW / 2, height: (FW / 2) * 1067 / 600,
          transform: `scale(${1.04 + 0.04 * (T - cur.a)})`, transformOrigin: "50% 40%"}} />
        <div style={{position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0) 55%, rgba(0,0,0,0.35) 100%)"}} />
      </div>}
      {fig}
    </div>
  );
};

// --- панель «Свет» -------------------------------------------------------------------------
const brightness = (T: number) => 1 + 0.22 * sm(T, 15.3, 15.95) - 0.22 * sm(T, 17.3, 17.9) - 0.32 * sm(T, 17.55, 18.3) + 0.32 * sm(T, 19.0, 19.4);
const LightPanel: React.FC<{T: number}> = ({T}) => {
  const a = 15.25, b = 19.25;
  if (T < a || T > b + 0.2) return null;
  const k = pop(T, a, 13);
  const o = on(T, a, b, 0.1, 0.25);
  const br = Math.round(18 * sm(T, 15.3, 15.95));
  const ev = -0.8 * sm(T, 17.55, 18.3);
  const Row: React.FC<{name: string; val: string; pos: number; hot: boolean}> = ({name, val, pos, hot}) => (
    <div style={{marginTop: 16}}>
      <div style={{display: "flex", justifyContent: "space-between", fontFamily: FONT, fontWeight: 700, fontSize: 22, color: hot ? YELLOW : "rgba(255,255,255,0.75)"}}>
        <span>{name}</span><span style={{fontVariantNumeric: "tabular-nums"}}>{val}</span>
      </div>
      <div style={{position: "relative", height: 6, borderRadius: 3, background: "rgba(255,255,255,0.18)", marginTop: 10}}>
        <div style={{position: "absolute", left: `${pos * 100}%`, top: -9, width: 24, height: 24, marginLeft: -12, borderRadius: 12, background: hot ? YELLOW : "#fff",
          boxShadow: hot ? `0 0 16px ${YELLOW}` : "none"}} />
      </div>
    </div>
  );
  return (
    <div style={{position: "absolute", right: 30, top: 150, width: 300, opacity: o, transform: `translateX(${(1 - k) * 160}px)`,
      background: "rgba(12,10,22,0.78)", borderRadius: 22, padding: "18px 22px 22px", border: "1px solid rgba(255,255,255,0.15)"}}>
      <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 24, color: "#fff", letterSpacing: 3}}>СВЕТ</div>
      <Row name="Яркость" val={`+${br}`} pos={0.5 + br / 60} hot={T < 16.7} />
      <Row name="Экспозиция" val={`${ev.toFixed(1)} EV`} pos={0.5 + ev / 2.2} hot={T >= 16.7} />
      <Row name="Контраст" val="+6" pos={0.6} hot={false} />
    </div>
  );
};

// --- плеер «замени музыку» -------------------------------------------------------------------
const SWAP = 20.12;
const MUS_VOL = 0.18; // музыка ≈ на 16 дБ тише голоса
const Player: React.FC<{T: number}> = ({T}) => {
  const a = 19.3, b = 21.95;
  if (T < a || T > b + 0.2) return null;
  const k = pop(T, a, 13);
  const o = on(T, a, b, 0.1, 0.2);
  const sw = sm(T, SWAP - 0.05, SWAP + 0.35);
  const title = T < SWAP + 0.17 ? "Drive · бит 120" : "Hype · бит 128";
  const bars = Array.from({length: 14}, (_, i) => {
    const sp = T < SWAP ? 7 : 10;
    return 10 + Math.abs(Math.sin(T * sp + i * 1.7)) * (T < SWAP ? 32 : 46);
  });
  return (
    <div style={{position: "absolute", left: 30, top: 40, width: 400, opacity: o, transform: `translateY(${(1 - k) * -120}px)`,
      background: "rgba(12,10,22,0.82)", borderRadius: 22, padding: "16px 20px", border: "1px solid rgba(255,255,255,0.15)"}}>
      <div style={{display: "flex", alignItems: "center", gap: 14}}>
        <div style={{width: 64, height: 64, borderRadius: 14, background: T < SWAP ? "#4a6cff" : GREEN,
          transform: `rotateY(${sw * 180}deg)`}} />
        <div style={{flex: 1, overflow: "hidden"}}>
          <div style={{fontFamily: FONT, fontWeight: 600, fontSize: 17, color: "rgba(255,255,255,0.6)"}}>Играет на фоне</div>
          <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 26, color: "#fff", whiteSpace: "nowrap",
            transform: `translateY(${Math.sin(sw * Math.PI) * -14}px)`, opacity: 1 - Math.sin(sw * Math.PI) * 0.8}}>{title}</div>
        </div>
      </div>
      <div style={{display: "flex", alignItems: "flex-end", gap: 6, height: 56, marginTop: 10}}>
        {bars.map((h, i) => <div key={i} style={{flex: 1, height: h, borderRadius: 3, background: T < SWAP ? "#6f86ff" : GREEN}} />)}
      </div>
    </div>
  );
};

// --- звуки: дорожка SFX --------------------------------------------------------------------
const SFX = [
  {name: "Whoosh", f: "whoosh_medium_01.wav", c: "#5b8cff", at: 22.3},
  {name: "Click", f: "tick_click_01.wav", c: GREEN, at: 22.55},
  {name: "Pop", f: "ui_appear_02.wav", c: YELLOW, at: 22.8},
  {name: "Shimmer", f: "shimmer_01.wav", c: "#ff7ac6", at: 23.05},
  {name: "Glitch", f: "glitch.wav", c: "#ff5d5d", at: 23.3},
  {name: "Success", f: "success_01.wav", c: VIOLET, at: 23.55},
];
const SfxPanel: React.FC<{T: number}> = ({T}) => {
  const a = 22.1, b = 24.3;
  if (T < a || T > b + 0.2) return null;
  const o = on(T, a, b, 0.12, 0.25);
  const k = pop(T, a, 14);
  const head = lin(T, a + 0.1, b, 0, 1);
  return (
    <div style={{position: "absolute", left: 60, right: 60, top: 352, height: 210, opacity: o,
      transform: `perspective(1000px) rotateX(${22 + (1 - k) * 50}deg)`, transformOrigin: "50% 100%",
      background: "rgba(12,10,22,0.82)", borderRadius: 20, border: "1px solid rgba(255,255,255,0.15)", padding: "14px 18px"}}>
      <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 18, color: "rgba(255,255,255,0.6)", letterSpacing: 2}}>SFX · ЗВУКИ</div>
      <div style={{position: "relative", height: 150, marginTop: 6}}>
        {SFX.map((s, i) => {
          const p = pop(T, s.at, 11);
          return (
            <div key={s.name} style={{position: "absolute", left: `${4 + i * 15.5}%`, top: (i % 2) * 66 + 8, width: "22%", height: 52, borderRadius: 10,
              background: s.c, opacity: Math.min(1, p * 1.4), transform: `scale(${0.6 + 0.4 * p})`, display: "flex", alignItems: "center", paddingLeft: 12,
              fontFamily: FONT, fontWeight: 800, fontSize: 20, color: INK}}>{s.name}</div>
          );
        })}
        <div style={{position: "absolute", left: `${head * 100}%`, top: -4, bottom: -4, width: 3, background: "#fff", boxShadow: "0 0 10px #fff"}} />
      </div>
    </div>
  );
};

// --- карточки «ТОП-20 субтитров»: на каждой слово МОНТАЖ своим стилем  -------------
// Часть карточек за автором (под вырезанным силуэтом), часть перед ним.
const STYLES = ["Классика", "Неон", "Караоке", "Градиент", "Обводка", "Размытие", "Тень", "Пиксель", "Маркер", "Рукопись",
  "Слово за словом", "Пульс", "Хром", "Бабл", "Печать", "Глитч", "Мел", "Штамп", "Ретро", "Огонь"];
const LOOKS: React.CSSProperties[] = [
  {color: "#fff"},
  {color: "#7dfcff", textShadow: "0 0 14px #3ff, 0 0 4px #3ff"},
  {color: YELLOW},
  {backgroundImage: "linear-gradient(90deg,#ff7ac6,#9b6bff)", WebkitBackgroundClip: "text", color: "transparent"},
  {WebkitTextStroke: "2px #fff", color: "transparent"},
  {color: "#fff", filter: "blur(1.2px)"},
  {color: "#fff", textShadow: "4px 4px 0 #000"},
  {color: GREEN, fontFamily: "monospace", letterSpacing: 2},
  {background: YELLOW, color: INK, padding: "0 8px", borderRadius: 6},
  {color: "#fff", fontStyle: "italic", fontWeight: 600},
  {color: "#fff", letterSpacing: 6},
  {color: "#ff5d8f", textShadow: "0 0 18px #ff5d8f"},
  {backgroundImage: "linear-gradient(180deg,#fff,#8a8a8a)", WebkitBackgroundClip: "text", color: "transparent"},
  {background: "#fff", color: INK, padding: "0 10px", borderRadius: 18},
  {color: "#fff", fontFamily: "Courier New, monospace"},
  {color: "#fff", textShadow: "3px 0 #f0f, -3px 0 #0ff"},
  {color: "#e8e8e8", opacity: 0.85, fontStyle: "italic"},
  {color: "#ff4d4d", border: "3px solid #ff4d4d", padding: "0 8px", transform: "rotate(-6deg)"},
  {color: "#ffb347", textShadow: "0 3px 0 #a0522d"},
  {backgroundImage: "linear-gradient(0deg,#ff3d00,#ffd23f)", WebkitBackgroundClip: "text", color: "transparent"},
];
const CARD_A = 24.12, CARD_B = 26.47;
// [x центра, y центра, глубина: <0 — за автором, >0 — перед ним, наклон Y]
const CARD_POS: [number, number, number, number][] = [
  [175, 150, -1, 28], [905, 140, -1, -28], [120, 300, -1, 32], [960, 290, -1, -32], [300, 70, -1, 18], [780, 60, -1, -18],
  [215, 455, 1, 24], [865, 455, 1, -24], [60, 470, 1, 34], [1020, 460, 1, -34],
];
const Cards: React.FC<{T: number; layer: -1 | 1}> = ({T, layer}) => {
  if (T < CARD_A - 0.05 || T > CARD_B + 0.2) return null;
  const o = on(T, CARD_A, CARD_B, 0.1, 0.25);
  // 20 стилей проходят по 12 местам: каждое место меняет стиль раз в ~0,9 с
  return (
    <div style={{position: "absolute", inset: 0, opacity: o, perspective: 1200}}>
      {layer === 1 && (
        <div style={{position: "absolute", left: "50%", top: 14, transform: `translateX(-50%) scale(${pop(T, CARD_A, 14)})`, background: "rgba(12,10,22,0.7)",
          border: "1px solid rgba(255,255,255,0.2)", borderLeft: `5px solid ${YELLOW}`, borderRadius: 8, padding: "6px 16px",
          fontFamily: FONT, fontWeight: 800, fontSize: 24, color: "#fff", letterSpacing: 2, whiteSpace: "nowrap"}}>ТОП-20 · СУБТИТРЫ</div>
      )}
      {CARD_POS.map(([cx, cy, z, ry], i) => {
        if (z !== layer) return null;
        const p = pop(T, CARD_A + 0.05 + i * 0.07, 12);
        const st = (i + Math.floor((T - CARD_A) / 0.9) * 12) % 20;
        const drift = Math.sin(T * 1.6 + i) * 8;
        const sc = (z > 0 ? 1.08 : 0.86) * (0.4 + 0.6 * p);
        const x = 540 + (cx - 540) * p, y = 330 + (cy - 330) * p + drift;
        return (
          <div key={i} style={{position: "absolute", left: x - 125, top: y - 62, width: 250, height: 124, borderRadius: 18,
            background: "linear-gradient(160deg, rgba(60,56,80,0.78), rgba(18,16,30,0.82))", border: "1px solid rgba(255,255,255,0.22)",
            boxShadow: "0 14px 34px rgba(0,0,0,0.45)", transform: `rotateY(${ry * (0.6 + 0.4 * p)}deg) rotateZ(${(i % 3 - 1) * 3}deg) scale(${sc})`,
            opacity: Math.min(1, p * 1.6) * (z < 0 ? 0.92 : 1), backdropFilter: "blur(6px)"}}>
            <div style={{position: "absolute", left: 14, top: 10, fontFamily: FONT, fontWeight: 700, fontSize: 15, color: "rgba(255,255,255,0.6)"}}>
              {String(st + 1).padStart(2, "0")} · {STYLES[st]}
            </div>
            <div style={{position: "absolute", left: 0, right: 0, top: 40, textAlign: "center"}}>
              <span style={{fontFamily: FONT, fontWeight: 900, fontSize: 40, display: "inline-block", ...LOOKS[st]}}>МОНТАЖ</span>
            </div>
          </div>
        );
      })}
    </div>
  );
};

// --- 3D-планета за спиной → Англия → Лондон (человек вырезан, позади космос и Земля) ------
const CITY = {lat: 51.5074, lon: -0.1278}; // Лондон: поставить координаты своего города
const GLOBE_A = 26.3, GLOBE_B = 31.4; // дальше за спиной уже город
const PIN_X = 790, PIN_Y = 300; // где на экране встаёт город: справа от головы
const llToVec = (lat: number, lon: number, r: number) => {
  const phi = ((90 - lat) * Math.PI) / 180, th = ((lon + 180) * Math.PI) / 180;
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th));
};
// 2048 px карта мылится ближе ~1,85; последний рывок до 1,3 — за долю секунды перед раскрытием города, его прячет круг-шторка
const REVEAL = 30.8, CITY_B = 35.5;
const camDist = (T: number) => 2.35 - 0.3 * sm(T, 28.5, 30.2) - 0.25 * sm(T, 30.2, 30.6) - 0.5 * sm(T, 30.6, REVEAL + 0.3);
const globePose = (T: number) => {
  // сначала крутится, с «и покажи место» доворачивает страну к камере
  const target = -(CITY.lon + 90) * (Math.PI / 180);
  const free = target - 2.2 + (T - GLOBE_A) * 0.45;
  const k = sm(T, 28.4, 30.2);
  const rotY = free * (1 - k) + target * k;
  const rotX = ((CITY.lat * Math.PI) / 180) * k;
  const d = camDist(T);
  const fly = sm(T, GLOBE_A, GLOBE_A + 0.7);
  const gs = 0.55 + 0.45 * fly;
  const unitsPerPx = (2 * (d - gs * k) * Math.tan((20 * Math.PI) / 180)) / FH;
  const gx = (PIN_X - FW / 2) * unitsPerPx, gy = -(PIN_Y - FH / 2) * unitsPerPx;
  return {rotX, rotY, d, gs, gx, gy};
};
// где на экране сейчас город: та же математика, что у камеры three.js → прицел и плашка стоят ровно на ней (одна точка)
const pinScreen = (T: number) => {
  const {rotX, rotY, d, gs, gx, gy} = globePose(T);
  const v = llToVec(CITY.lat, CITY.lon, 1.0).applyEuler(new THREE.Euler(rotX, rotY, 0)).multiplyScalar(gs).add(new THREE.Vector3(gx, gy, 0));
  const cam = new THREE.PerspectiveCamera(40, FW / FH, 0.1, 1000);
  cam.position.set(0, 0, d); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  const p = v.project(cam);
  return {x: (p.x + 1) / 2 * FW, y: (1 - p.y) / 2 * FH};
};
const Earth: React.FC<{T: number}> = ({T}) => {
  // картинку грузим до кадра: без delayRender Remotion снимет кадр с пустым шаром
  const [tex, setTex] = React.useState<THREE.Texture | null>(null);
  const [handle] = React.useState(() => (EARTH_TEX ? delayRender("earth texture") : null));
  React.useEffect(() => {
    if (!EARTH_TEX || handle === null) return;
    new THREE.TextureLoader().load(staticFile(`${DIR}earth.jpg`), (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 16;
      setTex(t);
      continueRender(handle);
    }, undefined, () => continueRender(handle));
  }, [handle]);
  const {rotX, rotY, d, gs, gx, gy} = globePose(T);
  return (
    <ThreeCanvas width={FW} height={FH} camera={{position: [0, 0, d], fov: 40}}>
      <ambientLight intensity={1.55} />
      <directionalLight position={[-2, 1.5, 3]} intensity={0.9} />
      <group position={[gx, gy, 0]} scale={gs}>
        <group rotation={[rotX, rotY, 0]}>
          <mesh>
            <sphereGeometry args={[1, 128, 128]} />
            {/* без света: в рендере освещение терялось на части кадров, шар мигал чёрным */}
            {tex ? <meshBasicMaterial map={tex} /> : <meshBasicMaterial color="#1d3f7a" />}
          </mesh>
        </group>
        {/* атмосфера */}
        <mesh>
          <sphereGeometry args={[1.035, 96, 96]} />
          <meshBasicMaterial color="#5aa8ff" transparent opacity={0.16} side={THREE.BackSide} />
        </mesh>
      </group>
    </ThreeCanvas>
  );
};
const STARS = Array.from({length: 140}, (_, i) => {
  const r = (n: number) => { const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); };
  return {x: r(1) * FW, y: r(2) * FH, s: 1 + r(3) * 2.2, ph: r(4) * 6.28};
});
const globeK = (T: number) => sm(T, GLOBE_A, GLOBE_A + 0.45) * (1 - sm(T, GLOBE_B - 0.25, GLOBE_B));
const SpaceBack: React.FC<{T: number}> = ({T}) => {
  const k = globeK(T);
  if (k <= 0) return null;
  // космос раскрывается кругом от точки, где будет Земля
  const rad = k * 1400;
  return (
    <div style={{position: "absolute", inset: 0, clipPath: `circle(${rad}px at ${PIN_X}px ${PIN_Y}px)`,
      background: "radial-gradient(ellipse at 75% 50%, #0b1530 0%, #03050c 65%)"}}>
      {STARS.map((s, i) => (
        <div key={i} style={{position: "absolute", left: s.x, top: s.y, width: s.s, height: s.s, borderRadius: 2, background: "#fff",
          opacity: 0.35 + 0.35 * Math.sin(T * 2 + s.ph)}} />
      ))}
      <Earth key={Math.round(T * FPS)} T={T} /> {/* пересоздаём сцену на каждом кадре: в рендере шар после первого кадра выходил чёрным */}
    </div>
  );
};
// Город за спиной: видео автора раскрывается кругом из точки на карте
const cityK = (T: number) => sm(T, REVEAL, REVEAL + 0.35);
const cityOut = (T: number) => 1 - sm(T, CITY_B - 0.3, CITY_B); // уход в комнату — растворением, не кругом
const CityBack: React.FC<{T: number}> = ({T}) => {
  const k = cityK(T);
  if (k <= 0 || cityOut(T) <= 0) return null;
  const push = 1.06 - 0.06 * lin(T, REVEAL, CITY_B); // лёгкий отъезд камеры
  return (
    <div style={{position: "absolute", inset: 0, clipPath: `circle(${k * 1300}px at ${PIN_X}px ${PIN_Y}px)`, overflow: "hidden", opacity: cityOut(T)}}>
      <Sequence from={Math.round((HEAD + REVEAL) * FPS)} layout="none">
        <OffthreadVideo src={staticFile(DIR + "city.mp4")} muted style={{position: "absolute", left: 0, top: 0, width: FW, height: FH,
          transform: `scale(${push})`, filter: "saturate(1.1) contrast(1.04) blur(2px)"}} />
      </Sequence>
      {/* затемнение по краям: подписи слева и справа читаются на светлом небе */}
      <div style={{position: "absolute", inset: 0, background: "linear-gradient(90deg, rgba(5,6,14,0.62) 0%, rgba(5,6,14,0.18) 36%, rgba(0,0,0,0) 50%, rgba(5,6,14,0.18) 64%, rgba(5,6,14,0.55) 100%)"}} />
    </div>
  );
};
// плашка «Я ЗДЕСЬ» гаснет вместе с городом — дальше уже другая мысль
const CityFront: React.FC<{T: number}> = ({T}) => {
  const k = cityK(T) * cityOut(T);
  if (k <= 0) return null;
  const p = pop(T, REVEAL + 0.25, 11);
  return (
    <div style={{position: "absolute", left: 92, top: 84, opacity: Math.min(1, k * 1.4) * (1 - lin(T, JUMP_A - 0.2, JUMP_A)), transform: `translateY(${(1 - p) * -40}px)`,
      display: "flex", alignItems: "center", gap: 10, background: YELLOW, borderRadius: 16, padding: "8px 16px 8px 12px", boxShadow: "0 6px 24px rgba(0,0,0,0.35)"}}>
      <div style={{width: 18, height: 18, borderRadius: 9, background: "#ff3b30", boxShadow: `0 0 0 ${4 + 3 * Math.abs(Math.sin(T * 5))}px rgba(255,59,48,0.35)`}} />
      <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 28, color: INK, whiteSpace: "nowrap"}}>Я ЗДЕСЬ · Лондон, Англия</div>
    </div>
  );
};
const GlobeFront: React.FC<{T: number}> = ({T}) => {
  const k = globeK(T);
  if (k <= 0) return null;
  const lock = pop(T, 29.7, 14);
  const here = pop(T, 30.25, 10);
  const zoomX = Math.round(interpolate(T, [28.5, REVEAL], [1, 2725], {...cl, easing: Easing.in(Easing.cubic)}));
  const {x: px, y: py} = pinScreen(T);
  return (
    <div style={{position: "absolute", inset: 0, opacity: Math.min(1, k * 1.5) * (1 - lin(T, REVEAL, REVEAL + 0.2))}}>
      <div style={{position: "absolute", left: px - 62, top: py - 62, width: 124, height: 124, opacity: lock, transform: `scale(${2.2 - 1.2 * lock})`,
        border: `2px solid rgba(255,255,255,0.9)`, borderRadius: 6}}>
        <div style={{position: "absolute", left: 47, top: 47, width: 30, height: 30, borderRadius: 15, border: `3px solid ${YELLOW}`}} />
      </div>
      <div style={{position: "absolute", right: 28, top: 84, opacity: lock, textAlign: "right", fontFamily: FONT, fontWeight: 700, fontSize: 19,
        color: "rgba(255,255,255,0.85)", letterSpacing: 1.5, lineHeight: 1.5}}>
        АНГЛИЯ · 51.51°N 0.13°W<br />ZOOM ×{zoomX}
      </div>
      <div style={{position: "absolute", left: px - 70, top: py - 96, transform: `scale(${here})`, transformOrigin: "70px 100%",
        background: YELLOW, borderRadius: 14, padding: "7px 16px", fontFamily: FONT, fontWeight: 900, fontSize: 26, color: INK, whiteSpace: "nowrap",
        boxShadow: `0 0 30px ${YELLOW}`}}>
        Я ЗДЕСЬ · Лондон
        <div style={{position: "absolute", left: 60, bottom: -12, width: 0, height: 0, borderLeft: "10px solid transparent",
          borderRight: "10px solid transparent", borderTop: `12px solid ${YELLOW}`}} />
      </div>
    </div>
  );
};

// --- комментарий «МОНТАЖ» → подарок --------------------------------------------------------
const Comment: React.FC<{T: number}> = ({T}) => {
  const a = 35.6;
  if (T < a) return null;
  const k = pop(T, a, 13);
  const word = "МОНТАЖ";
  const typed = word.slice(0, Math.floor(lin(T, 36.6, 37.1, 0, word.length + 0.99)));
  const sent = false; // слово остаётся в поле до конца; строку «вы: МОНТАЖ» убрали
  return (
    <>
      <div style={{position: "absolute", left: (FW - 560) / 2, width: 560, bottom: 26, height: 76, // чуть шире слова «ИСХОДНИК»
        transform: `translateY(${(1 - k) * 140}px)`,
        background: "rgba(255,255,255,0.95)", borderRadius: 38, display: "flex", alignItems: "center", padding: "0 14px 0 28px", gap: 14}}>
        <div style={{flex: 1, whiteSpace: "nowrap", overflow: "hidden", fontFamily: FONT, fontWeight: 800, fontSize: 28, color: sent ? "rgba(0,0,0,0.35)" : INK}}>
          {sent ? "Добавьте комментарий…" : typed || <span style={{color: "rgba(0,0,0,0.35)"}}>Добавьте комментарий…</span>}
          {!sent && typed && Math.floor(T * 3) % 2 === 0 ? "|" : ""}
        </div>
        <div style={{width: 52, height: 52, borderRadius: 26, background: typed.length === word.length ? VIOLET : "#ccc",
          transform: `scale(${T > 37.2 && T < 37.4 ? 0.85 : 1})`}} />
      </div>
    </>
  );
};

// --- финальная плашка : сверху «Напиши в комментариях МОНТАЖ», ниже «пришлю бесплатно ГАЙД» + Antigravity
const EndPlate: React.FC<{T: number}> = ({T}) => {
  if (T < PLATE_A) return null;
  const bg = sm(T, PLATE_A, PLATE_A + 0.3);
  const fld = pop(T, PLATE_A + 0.05, 13), card = pop(T, PLATE_A + 0.2, 12), ag = pop(T, PLATE_A + 0.55, 12);
  const out = lin(T, SPEECH_END + 0.75, SPEECH_END + 1.0);
  const txt = (w: number, size: number, extra: React.CSSProperties = {}): React.CSSProperties => ({fontFamily: FONT, fontWeight: w, fontSize: size, whiteSpace: "nowrap", ...extra});
  return (
    <AbsoluteFill style={{backdropFilter: `blur(${28 * bg}px)`, WebkitBackdropFilter: `blur(${28 * bg}px)`,
      background: `radial-gradient(circle at 50% 45%, rgba(217,119,87,${0.4 * bg}), rgba(13,12,18,${0.86 * bg}) 62%)`}}>
      <div style={{position: "absolute", left: 0, right: 0, top: 250, textAlign: "center", opacity: fld, ...txt(700, 40, {color: "#fff"})}}>Напиши в комментариях</div>
      <div style={{position: "absolute", left: 150, right: 150, top: 330, height: 120, borderRadius: 60, background: "#fff", display: "flex", alignItems: "center",
        padding: "0 22px 0 48px", transform: `translateY(${(1 - fld) * -60}px) scale(${0.9 + 0.1 * fld})`, opacity: fld}}>
        <div style={{flex: 1, ...txt(900, 52, {color: INK})}}>МОНТАЖ</div>
        <div style={{width: 84, height: 84, borderRadius: 42, background: VIOLET}} />
      </div>
      <div style={{position: "absolute", left: 90, right: 90, top: 560, padding: "70px 40px 64px", borderRadius: 56, textAlign: "center",
        background: "rgba(20,18,28,0.72)", border: "2px solid rgba(217,119,87,0.6)", boxShadow: "0 40px 120px rgba(0,0,0,0.6)",
        transform: `translateY(${(1 - card) * 80}px) scale(${0.88 + 0.12 * card})`, opacity: Math.min(1, card * 1.5)}}>
        <Img src={staticFile(DIR + "logo-claude.svg")} style={{width: 120, height: 120, transform: `rotate(${(1 - card) * -90}deg)`}} />
        <div style={{...txt(700, 36, {color: ACCENT_TXT, letterSpacing: 4, marginTop: 26})}}>↓ И Я ПРИШЛЮ БЕСПЛАТНО</div>
        <div style={{...txt(900, 180, {color: "#fff", lineHeight: 1, marginTop: 46})}}>ГАЙД</div>
        <div style={{...txt(700, 46, {color: "#fff", lineHeight: 1.2, marginTop: 24})}}>как настроить такой монтаж<br />с помощью <span style={{color: VIOLET}}>Claude</span></div>
        <div style={{display: "inline-flex", alignItems: "center", gap: 26, marginTop: 44, padding: "22px 44px 22px 26px", borderRadius: 40, textAlign: "left",
          background: "rgba(255,255,255,0.08)", border: "2px solid rgba(255,255,255,0.28)", opacity: ag, transform: `scale(${0.8 + 0.2 * ag})`}}>
          <Img src={staticFile(DIR + "logo-antigravity.png")} style={{width: 104, height: 104, background: "#fff", borderRadius: 26, padding: 6}} />
          <div>
            <div style={txt(700, 32, {color: "rgba(255,255,255,0.75)"})}>Также подходит для</div>
            <div style={txt(900, 62, {color: "#fff", lineHeight: 1.05})}>Antigravity</div>
          </div>
        </div>
      </div>
      <AbsoluteFill style={{background: "#0b0a14", opacity: 0.85 * out}} />
    </AbsoluteFill>
  );
};

// --- вспышка-рассечение (смены сцен) ---------------------------------------------------------
const CUTS = [5.1, 9.07, 14.02, 19.28, 21.92, 26.47, REVEAL + 0.05];
const Flash: React.FC<{T: number}> = ({T}) => {
  const d = Math.min(...CUTS.map((c) => Math.abs(T - c)));
  const o = Math.max(0, 1 - d / 0.12) * 0.35;
  return o > 0 ? <div style={{position: "absolute", inset: 0, background: "#fff", opacity: o}} /> : null;
};
const SplitLine: React.FC<{T: number; at: number}> = ({T, at}) => {
  const k = lin(T, at, at + 0.4);
  if (k <= 0 || k >= 1) return null;
  return <div style={{position: "absolute", left: FW / 2 - 3, top: 0, width: 6, height: FH * k, background: "#fff", boxShadow: `0 0 24px ${VIOLET}, 0 0 8px #fff`}} />;
};

// --- кадры ---------------------------------------------------------------------------------
// person.webm — тот же дубль, только автор без фона (маска Apple Vision, прозрачный VP9): кладётся поверх космоса и задних карточек.
const Footage: React.FC<{filter?: string; shiftX?: number; person?: boolean; raw?: boolean; zoom?: number}> = ({filter, shiftX = 0, person, raw, zoom = 1}) => {
  const frame = useCurrentFrame();
  const vf = Math.round(HEAD * FPS);
  const last = Math.floor(CUT * FPS) - 2;
  const vid = <OffthreadVideo src={staticFile(DIR + (person ? "person.webm" : raw ? "cut.mp4" : "cut_clean.mp4"))} muted transparent={person}
    style={{position: "absolute", left: 0, top: 0, width: FW, height: FH, filter, transform: `translateX(${shiftX}px) scale(${zoom})`, transformOrigin: "50% 30%"}} />;
  const ja = Math.round(JUMP_A * FPS), jump = Math.round(JUMP * FPS);
  const src = frame - vf; // кадр ролика от начала склейки
  if (src < 0) return <Freeze frame={0}>{vid}</Freeze>;
  if (src + jump > last) return <Freeze frame={last}>{vid}</Freeze>;
  if (src < ja) return <Sequence from={vf} durationInFrames={ja} layout="none">{vid}</Sequence>;
  return <Sequence from={vf + ja} layout="none">{React.cloneElement(vid, {startFrom: ja + jump})}</Sequence>;
};

const Label: React.FC<{text: string; y: number; size: number; pulse?: number}> = ({text, y, size, pulse = 0}) => (
  <div style={{position: "absolute", left: 0, right: 0, top: y, textAlign: "center", fontFamily: FONT, fontWeight: 900, fontSize: size,
    letterSpacing: 4, transform: `scale(${1 + 0.08 * pulse})`, color: pulse > 0.05 ? VIOLET : "#fff"}}>{text}</div>
);

// склейка после названия города прячется наездом: с перескока автор на 9 % крупнее, к студии плавно обратно
const punch = (T: number) => 1 + (T >= JUMP_A ? 0.09 * (1 - sm(T, CITY_B - 0.5, CITY_B)) : 0);
// вырезанный автор «садится» в фон: тень за спиной + тонировка под свет фона (студия теплее, море прохладнее)
const personGrade = (T: number) => {
  const city = cityK(T) * cityOut(T), studio = T >= LOC_A ? 1 - city : 0;
  const b = brightness(T) * (1 + 0.03 * city);
  return `brightness(${b}) saturate(${1 + 0.08 * (brightness(T) - 1) - 0.05 * city}) sepia(${0.07 * studio}) hue-rotate(${-4 * city}deg) drop-shadow(0 12px 30px rgba(0,0,0,0.38))`;
};

export const V03Montazh: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const T = remapT(t - HEAD);
  const shiftReal = splitK(T) * 270;
  const needPerson = T >= LOC_A - 0.05; // с локации и до конца человек вырезан поверх фона
  const claudePulse = Math.max(0, 1 - Math.abs(T - 1.9) / 0.35);
  return (
    <AbsoluteFill style={{background: "#0d0d12"}}>
      <div style={{position: "absolute", left: 0, right: 0, top: 128, display: "flex", justifyContent: "center", alignItems: "center", gap: 22,
        transform: `scale(${1 + 0.08 * claudePulse})`}}>
        <Img src={staticFile(DIR + "logo-claude.svg")} style={{width: 92, height: 92, transform: `rotate(${claudePulse * 40}deg)`}} />
        <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 84, letterSpacing: 4, lineHeight: 1, color: claudePulse > 0.05 ? VIOLET : "#fff"}}>CLAUDE</div>
      </div>
      <div style={{position: "absolute", left: 0, top: TOP_Y, width: FW, height: FH, overflow: "hidden", background: "#000"}}>
        <Footage filter={`brightness(${brightness(T)}) saturate(${1 + 0.08 * (brightness(T) - 1)})`} shiftX={shiftReal} />
        <LocationBack T={T} filter={`brightness(${brightness(T)})`} shiftX={shiftReal} />
        <SpaceBack T={T} />
        <CityBack T={T} />
        <Cards T={T} layer={-1} />
        {needPerson && <Footage person shiftX={shiftReal} filter={personGrade(T)} zoom={punch(T)} />}
        <GlobeFront T={T} />
        <CityFront T={T} />
        <NeedPill T={T} />
        <MultHalf T={T} />
        <SplitLine T={T} at={SPLIT_A} />
        <PalmCard T={T} />
        <LightPanel T={T} />
        <Player T={T} />
        <SfxPanel T={T} />
        <Cards T={T} layer={1} />
        <Comment T={T} />
        {CAPS.filter((c) => T >= c.a - 0.05 && T <= c.b + 0.2).map((c, i) => <CapView key={i} c={c} T={T} />)}
        <Flash T={T} />
      </div>
      <Label text="ИСХОДНИК" y={TOP_Y + FH + 22} size={46} />
      <div style={{position: "absolute", left: 0, top: LOW_Y, width: FW, height: FH, overflow: "hidden", background: "#000"}}>
        <Footage raw /> {/* низ — исходник как снят, с розетками */}
      </div>

      <EndPlate T={T} />

      {/* звук: голос из склейки, SFX, музыка */}
      <Sequence from={Math.round(HEAD * FPS)} durationInFrames={Math.round(JUMP_A * FPS)} layout="none"><Audio src={staticFile(DIR + "voice_adobe.wav")} /></Sequence>
      <Sequence from={Math.round((HEAD + JUMP_A) * FPS)} layout="none"><Audio src={staticFile(DIR + "voice_adobe.wav")} startFrom={Math.round((JUMP_A + JUMP) * FPS)} volume={(f) => Math.min(1, f / 2)} /></Sequence>
      {MUSIC_A && <Sequence from={0} durationInFrames={Math.round((HEAD + SWAP) * FPS)} layout="none"><Audio src={staticFile(DIR + MUSIC_A)} volume={(f) => MUS_VOL * Math.min(1, f / 12)} /></Sequence>}
      {MUSIC_B && <Sequence from={Math.round((HEAD + SWAP) * FPS)} layout="none"><Audio src={staticFile(DIR + MUSIC_B)} volume={(f) => MUS_VOL * (1 - lin(f / FPS, V03_DUR - HEAD - SWAP - 1.4, V03_DUR - HEAD - SWAP - 0.1))} /></Sequence>}
      {SOUNDS.map(([at, f, v], i) => (
        <Sequence key={i} from={Math.round((HEAD + compAt(at)) * FPS)} durationInFrames={FPS * 2} layout="none"><Audio src={staticFile("sfx/" + f)} volume={v} /></Sequence>
      ))}
    </AbsoluteFill>
  );
};

// [время T, файл, громкость] — тихо, под голос
const SOUNDS: [number, string, number][] = [
  [-0.15, "whoosh_soft_02.wav", 0.3],
  [1.75, "shimmer_01.wav", 0.22],
  [3.62, "ui_appear_03.wav", 0.25],
  [HIT - 0.05, "whoosh_medium_01.wav", 0.4],
  [6.34, "ui_appear_02.wav", 0.3],
  ...Array.from({length: 8}, (_, i) => [7.3 + i * 0.2, "tick_click_01.wav", 0.16] as [number, string, number]),
  [8.9, "success_01.wav", 0.22],
  [SPLIT_A, "whoosh_medium_01.wav", 0.3],
  [10.45, "ui_appear_03.wav", 0.3],
  [12.35, "ui_appear_02.wav", 0.3],
  [13.25, "ui_appear_03.wav", 0.3],
  [15.25, "ui_appear_02.wav", 0.25],
  [17.55, "whoosh_soft_02.wav", 0.25],
  [19.3, "ui_appear_03.wav", 0.25],
  [SWAP, "glitch.wav", 0.28],
  ...SFX.map((s) => [s.at, s.f, 0.16] as [number, string, number]),
  [24.3, "whoosh_medium_01.wav", 0.28],
  [GLOBE_A, "whoosh_medium_01.wav", 0.3],
  [29.6, "tick_click_01.wav", 0.3],
  [31.1, "success_01.wav", 0.25],
  ...Array.from({length: 6}, (_, i) => [36.6 + i * 0.09, "tick_click_01.wav", 0.18] as [number, string, number]),
  [37.3, "ui_appear_02.wav", 0.3],
  [37.7, "success_01.wav", 0.3],
];
