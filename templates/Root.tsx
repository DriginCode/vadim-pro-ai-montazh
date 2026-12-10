// Регистрация ролика. id композиции ("Montazh") — то, что пишется в npx remotion render <id>.
// "EffectsDemo" — все эффекты без своих файлов: проверить, что проект собирается.
import React from "react";
import {Composition} from "remotion";
import {Montazh, DURATION, FPS, W, H} from "./Montazh";
import {EffectsDemo, DEMO_DURATION, DEMO_FPS} from "./EffectsDemo";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Montazh" component={Montazh} durationInFrames={DURATION} fps={FPS} width={W} height={H} />
    <Composition id="EffectsDemo" component={EffectsDemo} durationInFrames={DEMO_DURATION} fps={DEMO_FPS} width={1080} height={1920} />
  </>
);
// src/index.ts: import {registerRoot} from "remotion"; import {RemotionRoot} from "./Root"; registerRoot(RemotionRoot);
