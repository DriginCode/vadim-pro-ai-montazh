// Демо всех эффектов без своих файлов (Монтажёр Vadim Pro AI): фон-градиент вместо видео, карточка без картинок.
// Зачем: проверить, что проект собирается, и показать автору набор эффектов до съёмки.
// Рендер кадра: npx remotion still EffectsDemo demo.png --frame=60 --scale=0.5
import React from "react";
import {AbsoluteFill, useCurrentFrame} from "remotion";
import {loadFont} from "@remotion/google-fonts/Montserrat";
import {LightPanel, PalmCard, Player, SfxPanel, SplitHalf, SubtitleCards, lightFilter} from "./Effects";

loadFont("normal", {weights: ["600", "700", "800", "900"], subsets: ["cyrillic", "latin"]});

export const DEMO_FPS = 30, DEMO_DURATION = 18 * 30;

export const EffectsDemo: React.FC = () => {
  const T = useCurrentFrame() / DEMO_FPS;
  return (
    <AbsoluteFill style={{background: "linear-gradient(160deg,#3a2a4a,#161320 60%,#2a1d14)", filter: lightFilter(T, 7.4, 8.6)}}>
      <PalmCard T={T} a={0.3} b={3.2} x={620} y={900} platform="Instagram" name="Мой канал" handle="@my_channel" value={12400} />
      <SplitHalf T={T} a={3.4} b={6.8} mode="list" title="Топ-3 причины" items={[{at: 3.9, text: "Без монтажёра"}, {at: 4.6, text: "Голосом"}, {at: 5.3, text: "Бесплатно"}]} />
      <LightPanel T={T} a={7.0} b={9.6} up={7.4} down={8.6} />
      <Player T={T} a={9.8} b={12.4} swap={11.0} titleA="Трек 1 · бит 120" titleB="Трек 2 · бит 128" />
      <SfxPanel T={T} a={12.6} b={14.8} items={[{name: "Whoosh", at: 12.8}, {name: "Click", at: 13.1}, {name: "Pop", at: 13.4}, {name: "Success", at: 13.7}]} />
      <SubtitleCards T={T} a={15.0} b={17.6} word="МОНТАЖ" />
    </AbsoluteFill>
  );
};
