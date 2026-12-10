// 3D-планета с наездом на город и ОДНОЙ меткой «Я ЗДЕСЬ» (Монтажёр Vadim Pro AI).
// Правила (каждое — из провала):
//  1) <Earth key={Math.round(T * GLOBE_CFG.FPS)} T={T}/> — сцена пересоздаётся каждый кадр, иначе в рендере шар мигает через кадр;
//  2) meshBasicMaterial без света — свет терялся на части кадров;
//  3) метка — HTML поверх (<PinLabel/>), позиция считается pinScreen() той же математикой камеры: одна точка, а не две.
// Нужно: npm i three @remotion/three @react-three/fiber @types/three.
// Текстура: public/earth.jpg (равнопромежуточная проекция 2:1, ~2048×1024). Скачивание — только с разрешения автора.
//   NASA Blue Marble, общественное достояние: https://upload.wikimedia.org/wikipedia/commons/4/4d/Whole_world_-_land_and_oceans.jpg
//   уменьшить: ffmpeg -i Whole_world_-_land_and_oceans.jpg -vf scale=2048:1024 public/earth.jpg
// Все времена считаются от A (секунда, когда автор говорит «покажи планету»): поменяйте A — остальное сдвинется само.
import React from "react";
import * as THREE from "three";
import {ThreeCanvas} from "@remotion/three";
import {continueRender, delayRender, Easing, interpolate, spring, staticFile} from "remotion";

export const GLOBE_CFG = {
  FPS: 30,
  FW: 1080, FH: 1920,                  // размер области с планетой (весь кадр или её часть)
  CITY: {lat: 51.5074, lon: -0.1278},  // город (пример — Лондон)
  LABEL: "Я ЗДЕСЬ", CITY_NAME: "Лондон",
  PIN_X: 760, PIN_Y: 700,              // где на экране встанет город (не на лице!)
  A: 3.0,                              // появление планеты
  SPIN: 2.1,                           // сколько секунд крутится до доворота
  TURN: 1.8,                           // доворот города к камере
  ZOOM: 0.6,                           // финальный наезд
  D0: 5.4, D1: 1.7,                    // камера: старт (вся Земля) и финиш (регион). Вертикаль 1080×1920: 5.4 / 1.7; горизонтальная полоса 1080×608: 2.35 / 1.3
  TEXTURE: "earth.jpg",
  ACCENT: "#D97757", FONT: "'Montserrat', sans-serif",
};
const T_TURN_A = () => GLOBE_CFG.A + GLOBE_CFG.SPIN;
const T_TURN_B = () => T_TURN_A() + GLOBE_CFG.TURN;
export const T_REVEAL = () => T_TURN_B() + GLOBE_CFG.ZOOM; // с этой секунды метка стоит, можно показывать подпись

const cl = {extrapolateLeft: "clamp", extrapolateRight: "clamp"} as const;
const sm = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], {...cl, easing: Easing.bezier(0.65, 0, 0.35, 1)});

const llToVec = (lat: number, lon: number, r: number) => {
  const phi = ((90 - lat) * Math.PI) / 180, th = ((lon + 180) * Math.PI) / 180;
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th));
};
const camDist = (T: number) => GLOBE_CFG.D0 + (GLOBE_CFG.D1 - GLOBE_CFG.D0) * (0.3 * sm(T, T_TURN_A(), T_TURN_B()) + 0.7 * sm(T, T_TURN_B(), T_REVEAL() + 0.3));

export const globePose = (T: number) => {
  const g = GLOBE_CFG;
  const target = -(g.CITY.lon + 90) * (Math.PI / 180);
  const k = sm(T, T_TURN_A(), T_TURN_B());
  const rotY = (target - 2.2 + (T - g.A) * 0.45) * (1 - k) + target * k;
  const rotX = ((g.CITY.lat * Math.PI) / 180) * k;
  const d = camDist(T), gs = 0.55 + 0.45 * sm(T, g.A, g.A + 0.7);
  const upp = (2 * (d - gs * k) * Math.tan((20 * Math.PI) / 180)) / g.FH;
  return {rotX, rotY, d, gs, gx: (g.PIN_X - g.FW / 2) * upp, gy: -(g.PIN_Y - g.FH / 2) * upp};
};

// где город на экране сейчас (px)
export const pinScreen = (T: number) => {
  const g = GLOBE_CFG, {rotX, rotY, d, gs, gx, gy} = globePose(T);
  const v = llToVec(g.CITY.lat, g.CITY.lon, 1).applyEuler(new THREE.Euler(rotX, rotY, 0)).multiplyScalar(gs).add(new THREE.Vector3(gx, gy, 0));
  const cam = new THREE.PerspectiveCamera(40, g.FW / g.FH, 0.1, 1000);
  cam.position.set(0, 0, d); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  const p = v.project(cam);
  return {x: ((p.x + 1) / 2) * g.FW, y: ((1 - p.y) / 2) * g.FH};
};

// текстура грузится ОДИН раз на всё видео (компонент пересоздаётся каждый кадр из-за key)
let TEX: THREE.Texture | null = null;
let TEX_P: Promise<THREE.Texture> | null = null;
const loadTex = () => (TEX_P ??= new Promise((ok, fail) => new THREE.TextureLoader().load(staticFile(GLOBE_CFG.TEXTURE),
  (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; TEX = t; ok(t); }, undefined,
  () => fail(new Error(`нет текстуры public/${GLOBE_CFG.TEXTURE}`)))));

export const Earth: React.FC<{T: number}> = ({T}) => {
  const g = GLOBE_CFG;
  const [tex, setTex] = React.useState<THREE.Texture | null>(TEX);
  const [h] = React.useState(() => (TEX ? null : delayRender("earth texture")));
  React.useEffect(() => {
    if (h === null) return;
    loadTex().then((t) => { setTex(t); requestAnimationFrame(() => continueRender(h)); }).catch((e) => { console.error(e); continueRender(h); });
  }, [h]);
  const {rotX, rotY, d, gs, gx, gy} = globePose(T);
  return (
    <ThreeCanvas width={g.FW} height={g.FH} camera={{position: [0, 0, d], fov: 40}}>
      <group position={[gx, gy, 0]} scale={gs}>
        <group rotation={[rotX, rotY, 0]}>
          <mesh><sphereGeometry args={[1, 128, 128]} />{tex ? <meshBasicMaterial map={tex} /> : <meshBasicMaterial color="#1d3f7a" />}</mesh>
        </group>
        <mesh><sphereGeometry args={[1.035, 96, 96]} /><meshBasicMaterial color="#5aa8ff" transparent opacity={0.16} side={THREE.BackSide} /></mesh>
      </group>
    </ThreeCanvas>
  );
};

// метка поверх планеты: кольцо + плашка «Я ЗДЕСЬ · город». Ставить в тот же контейнер FW×FH, что и <Earth/>.
export const PinLabel: React.FC<{T: number}> = ({T}) => {
  const g = GLOBE_CFG, R = T_REVEAL();
  if (T < T_TURN_B()) return null;
  const {x, y} = pinScreen(T);
  const k = T < R ? 0 : spring({frame: (T - R) * g.FPS, fps: g.FPS, config: {damping: 12, stiffness: 190}});
  const ring = interpolate(((T - R) * 1.2) % 1, [0, 1], [0.6, 1.8]);
  return (
    <div style={{position: "absolute", left: 0, top: 0, width: g.FW, height: g.FH, pointerEvents: "none"}}>
      <div style={{position: "absolute", left: x - 14, top: y - 14, width: 28, height: 28, borderRadius: 99, background: g.ACCENT, boxShadow: `0 0 24px ${g.ACCENT}`, transform: `scale(${k})`}} />
      <div style={{position: "absolute", left: x - 40, top: y - 40, width: 80, height: 80, borderRadius: 99, border: `3px solid ${g.ACCENT}`, opacity: k * (1.8 - ring) / 1.2, transform: `scale(${ring})`}} />
      <div style={{position: "absolute", left: x + 36, top: y - 34, opacity: k, transform: `translateX(${(1 - k) * 30}px)`, whiteSpace: "nowrap",
        background: "rgba(12,12,20,0.6)", backdropFilter: "blur(8px)", borderRadius: 16, padding: "10px 18px", fontFamily: g.FONT, color: "#fff"}}>
        <div style={{fontWeight: 900, fontSize: 34, color: g.ACCENT}}>{g.LABEL}</div>
        <div style={{fontWeight: 700, fontSize: 26}}>{g.CITY_NAME}</div>
      </div>
    </div>
  );
};
