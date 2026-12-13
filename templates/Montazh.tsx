// Каркас ролика (Монтажёр Vadim Pro AI). Копировать в src/ проекта Remotion и заполнять по раскадровке.
// Пример: вертикальное видео во весь кадр, подписи, планета на «покажи планету», смена музыки на «музыку».
// Все секунды — время ИСХОДНИКА из words.tsv (scripts/words.py), даже если автор назвал их на глаз. HEAD — поле до первого слова (0,5–1 с).
// Файлы в public/: исходник.mp4, person.webm (cutout.sh), earth.jpg, music-a.wav, music-b.wav, whoosh.wav (любой короткий звук; нет — удалить строку со звуком).
import React from "react";
import {AbsoluteFill, Audio, OffthreadVideo, Sequence, staticFile, useCurrentFrame} from "remotion";
import {loadFont} from "@remotion/google-fonts/Montserrat";
import {Cap, CapView, CAP_CFG} from "./Captions";
import {Earth, GLOBE_CFG, PinLabel} from "./Globe";
import {MusicSwap} from "./MusicSwap";

loadFont("normal", {weights: ["700", "900"], subsets: ["cyrillic", "latin"]}); // до замера ширины подписей

export const FPS = 30, W = 1080, H = 1920;
const HEAD = 0.6;
const SRC = "исходник.mp4";      // public/исходник.mp4 (вертикальный, с голосом)
const PERSON = "person.webm";    // public/person.webm — вырезка (scripts/cutout.sh исходник.mp4 1080 1920 public)
const SPEECH_END = 14.0;         // конец последнего слова — последняя строка words.tsv
export const DURATION = Math.round((HEAD + SPEECH_END + 1.0) * FPS); // 1 с после последнего слова

// лицо: вытащить кадр (ffmpeg -ss 2 -i public/исходник.mp4 -frames:v 1 кадр.png), посмотреть x левого и правого края лица
CAP_CFG.FW = W; CAP_CFG.FACE_L = 300; CAP_CFG.FACE_R = 780;
GLOBE_CFG.FW = W; GLOBE_CFG.FH = H; GLOBE_CFG.A = 3.0;      // «покажи планету»
const GLOBE_END = 11.0;                                      // планета уходит: метка встаёт в T_REVEAL() ≈ A+4,5 с, держать её ≥ 2,5 с

const CAPS: Cap[] = [
  {a: 2.9, b: 4.5, text: "покажи\nпланету", x: 80, y: 1250, accent: "планету"},
  {a: 11.9, b: 13.5, text: "смени\nМУЗЫКУ", x: 80, y: 1250, accent: "МУЗЫКУ"},
];

export const Montazh: React.FC = () => {
  const T = useCurrentFrame() / FPS - HEAD;        // время исходника
  const globe = T >= GLOBE_CFG.A && T < GLOBE_END;
  return (
    <AbsoluteFill style={{background: "#000"}}>
      <Sequence from={Math.round(HEAD * FPS)} layout="none">
        <OffthreadVideo src={staticFile(SRC)} style={{width: W, height: H, objectFit: "cover", position: "absolute", opacity: globe ? 0 : 1}} />
        {globe && <>
          <AbsoluteFill style={{background: "radial-gradient(circle at 50% 40%, #0b1430, #000)"}} />
          <Earth key={Math.round(T * FPS)} T={T} />
          <OffthreadVideo src={staticFile(PERSON)} transparent muted style={{width: W, height: H, position: "absolute"}} />
          <PinLabel T={T} />
        </>}
      </Sequence>
      {CAPS.map((c, i) => <CapView key={i} c={c} T={T} />)}
      <MusicSwap a="music-a.wav" b="music-b.wav" swapSec={HEAD + 12.0} totalSec={DURATION / FPS} />
      <Sequence from={Math.round((HEAD + GLOBE_CFG.A) * FPS)} layout="none"><Audio src={staticFile("whoosh.wav")} volume={0.3} /></Sequence>
    </AbsoluteFill>
  );
};
