// Две музыки со сменой ровно на слове (Монтажёр Vadim Pro AI).
// Треки нормализовать заранее: ffmpeg -i t.mp3 -af loudnorm=I=-18:TP=-2:LRA=11 -ar 48000 t.wav
// vol 0.18 ≈ на 16 дБ тише голоса. Смена резкая — зритель должен услышать, что музыку «заменили».
import React from "react";
import {Audio, Sequence, interpolate, staticFile} from "remotion";

export const MusicSwap: React.FC<{a: string; b: string; swapSec: number; totalSec: number; fps?: number; vol?: number}> = ({a, b, swapSec, totalSec, fps = 30, vol = 0.18}) => {
  const swapF = Math.round(swapSec * fps), endF = Math.round(totalSec * fps);
  return (
    <>
      <Sequence from={0} durationInFrames={swapF} layout="none">
        <Audio src={staticFile(a)} volume={(f) => vol * Math.min(1, f / 12)} />
      </Sequence>
      <Sequence from={swapF} durationInFrames={endF - swapF} layout="none">
        {/* последние 1,3 с — затухание */}
        <Audio src={staticFile(b)} volume={(f) => vol * interpolate(f, [endF - swapF - 40, endF - swapF - 3], [1, 0], {extrapolateLeft: "clamp", extrapolateRight: "clamp"})} />
      </Sequence>
    </>
  );
};
