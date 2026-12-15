"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { createContext, useContext, useEffect, useMemo, useRef } from "react";
import type { SceneQuality } from "./scene-container";
import { CanvasTexture, Group, LinearFilter, SRGBColorSpace } from "three";

type Surface = "screen" | "keyboard" | "resume" | "analysis" | "keyword";

const QualityContext = createContext<SceneQuality>("high");
function useDetail(high: number, medium: number) { return useContext(QualityContext) === "high" ? high : medium; }

function drawSurface(kind: Surface, scale: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024 * scale;
  canvas.height = (kind === "resume" ? 1280 : kind === "keyword" ? 256 : 640) * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.scale(scale, scale);
  const rect = (x: number, y: number, w: number, h: number, color: string, radius = 0) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fill();
  };
  const text = (value: string, x: number, y: number, size: number, color: string, weight = 500) => {
    ctx.fillStyle = color;
    ctx.font = weight + " " + size + "px Arial, sans-serif";
    ctx.fillText(value, x, y);
  };
  if (kind === "screen") {
    rect(0, 0, 1024, 640, "#f6f5fa");
    rect(0, 0, 216, 640, "#242139");
    rect(26, 30, 42, 42, "#7855dc", 12);
    text("N", 38, 61, 27, "#ffffff", 700);
    text("negu.ai", 80, 60, 27, "#ffffff", 700);
    ["Overview", "Resume", "Insights"].forEach((label, i) => {
      if (i === 1) rect(16, 126 + i * 58, 184, 48, "#4c3d7c", 10);
      text(label, 42, 159 + i * 58, 21, i === 1 ? "#ffffff" : "#bcb7cf");
    });
    text("WORKSPACE PREVIEW", 252, 58, 17, "#7054b5", 700);
    text("Resume overview", 252, 110, 38, "#282339", 700);
    text("A clearer view of your experience", 252, 147, 20, "#666178");
    rect(252, 182, 740, 402, "#ffffff", 18);
    rect(280, 210, 78, 78, "#e9e1fa", 16);
    rect(300, 229, 37, 42, "#8160d9", 5);
    text("Professional resume", 380, 242, 25, "#302842", 700);
    text("Source document · Preview", 380, 274, 18, "#6c667b");
    rect(280, 315, 682, 2, "#ebe7f2");
    text("Experience", 280, 357, 23, "#302842", 700);
    [630, 570, 650, 420].forEach((w, i) => rect(280, 382 + i * 30, w, 9, "#e5e1ee", 5));
    rect(280, 526, 150, 31, "#e9e0fa", 10);
    text("Review facts", 296, 548, 16, "#6843bd", 700);
  } else if (kind === "keyboard") {
    rect(0, 0, 1024, 640, "#858b9b");
    rect(38, 34, 948, 370, "#323440", 18);
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 14; col++) {
        const x = 53 + col * 66 + (row % 2) * 3;
        const y = 48 + row * 68;
        rect(x, y, 56, 55, "#50525f", 8);
        rect(x + 8, y + 10, 8 + (col % 3) * 3, 3, "#a9aab8", 2);
      }
    }
    rect(355, 438, 314, 170, "#666d7e", 16);
    rect(359, 442, 306, 162, "#9297a5", 13);
  } else if (kind === "resume") {
    rect(0, 0, 1024, 1280, "#fbfaf7");
    rect(72, 70, 105, 105, "#ded5ef", 22);
    text("AM", 88, 141, 44, "#5c448f", 700);
    text("Alex Morgan", 207, 116, 46, "#292538", 700);
    text("Product Designer", 207, 155, 25, "#655d75");
    rect(72, 214, 880, 3, "#c8bddb");
    ["Profile", "Experience", "Skills", "Education"].forEach((label, i) => {
      const y = 275 + i * 230;
      text(label.toUpperCase(), 72, y, 23, "#7355a9", 700);
      [840, 775, 865, 590].forEach((w, n) => rect(72, y + 30 + n * 30, w, 9, "#dcd8e1", 4));
    });
  } else if (kind === "analysis") {
    rect(0, 0, 1024, 640, "rgba(244,239,255,.92)", 40);
    text("ATS PREVIEW", 62, 92, 28, "#7353b6", 700);
    text("Evidence review", 62, 169, 53, "#302640", 700);
    ["Structure", "Keywords", "Readability"].forEach((label, i) => {
      text(label, 62, 264 + i * 101, 32, "#4b405d", 600);
      rect(62, 285 + i * 101, 864, 14, "#d9cfea", 7);
      rect(62, 285 + i * 101, [675, 490, 745][i], 14, "#8060cc", 7);
    });
  } else {
    rect(0, 0, 1024, 256, "#f0eaff", 38);
    rect(42, 65, 115, 115, "#d8c9f5", 30);
    text("✓", 64, 150, 75, "#6844b5", 700);
    text("Keyword found", 192, 115, 42, "#34284c", 700);
    text("Source evidence", 192, 168, 29, "#65577a");
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearFilter;
  texture.anisotropy = 2;
  return texture;
}

function useSurface(kind: Surface) {
  const quality = useContext(QualityContext);
  const texture = useMemo(() => drawSurface(kind, quality === "high" ? 1 : 0.5), [kind, quality]);
  useEffect(() => () => texture?.dispose(), [texture]);
  return texture;
}

function SurfacePlane({ kind, width, height, position }: {
  kind: Surface; width: number; height: number; position: [number, number, number];
}) {
  const texture = useSurface(kind);
  if (!texture) return null;
  return <mesh position={position}>
    <planeGeometry args={[width, height]} />
    <meshBasicMaterial map={texture} toneMapped={false} transparent={kind === "analysis" || kind === "keyword"} />
  </mesh>;
}

function ContactShadow() {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    const context = canvas.getContext("2d");
    if (!context) return null;
    const gradient = context.createRadialGradient(128, 128, 12, 128, 128, 124);
    gradient.addColorStop(0, "rgba(35,27,54,.37)");
    gradient.addColorStop(0.46, "rgba(35,27,54,.19)");
    gradient.addColorStop(1, "rgba(35,27,54,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 256, 256);
    return new CanvasTexture(canvas);
  }, []);
  useEffect(() => () => texture?.dispose(), [texture]);
  if (!texture) return null;
  return <mesh position={[0, -0.84, 0.65]} rotation={[-Math.PI / 2, 0, -0.12]}>
    <planeGeometry args={[4.5, 2.9]} />
    <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
  </mesh>;
}
function Laptop() {
  const smoothness = useDetail(5, 3);
  return <group rotation={[0, -0.36, -0.055]} position={[0.04, 0, 0]}>
    <group position={[0, 0.36, -0.18]} rotation={[-0.1, 0, 0]}>
      <RoundedBox args={[3.05, 1.96, 0.105]} radius={0.065} smoothness={smoothness}>
        <meshStandardMaterial color="#858b9b" metalness={0.78} roughness={0.3} />
      </RoundedBox>
      <RoundedBox args={[2.97, 1.88, 0.06]} radius={0.055} smoothness={smoothness} position={[0, 0, 0.055]}>
        <meshStandardMaterial color="#242331" metalness={0.25} roughness={0.42} />
      </RoundedBox>
      <SurfacePlane kind="screen" width={2.81} height={1.69} position={[0, 0, 0.089]} />
      <mesh position={[0, 0.907, 0.089]}>
        <circleGeometry args={[0.014, 12]} />
        <meshStandardMaterial color="#151522" roughness={0.2} />
      </mesh>
    </group>
    <group position={[0, -0.68, 0.66]} rotation={[-Math.PI / 2 + 0.035, 0, 0]}>
      <RoundedBox args={[3.12, 1.72, 0.12]} radius={0.065} smoothness={smoothness}>
        <meshStandardMaterial color="#9298a7" metalness={0.8} roughness={0.32} />
      </RoundedBox>
      <SurfacePlane kind="keyboard" width={2.93} height={1.57} position={[0, 0, 0.063]} />
    </group>
  </group>;
}

function FloatingDocument() {
  const smoothness = useDetail(3, 2);
  return <group rotation={[0.03, -0.24, 0.13]}>
    <RoundedBox args={[1.04, 1.35, 0.035]} radius={0.018} smoothness={smoothness}>
      <meshStandardMaterial color="#eee9e0" roughness={0.92} />
    </RoundedBox>
    <SurfacePlane kind="resume" width={1.01} height={1.31} position={[0, 0, 0.02]} />
    <mesh position={[0, 0.2, 0.024]}>
      <planeGeometry args={[0.98, 0.013]} />
      <meshBasicMaterial color="#a48be8" transparent opacity={0.55} />
    </mesh>
  </group>;
}

function GlassCard({ kind, position, rotation, width, height }: {
  kind: "analysis" | "keyword"; position: [number, number, number];
  rotation: [number, number, number]; width: number; height: number;
}) {
  const smoothness = useDetail(3, 2);
  return <group position={position} rotation={rotation}>
    <RoundedBox args={[width + 0.025, height + 0.025, 0.055]} radius={0.035} smoothness={smoothness}>
      <meshPhysicalMaterial color="#d7c6f0" roughness={0.38} metalness={0.12} transparent opacity={0.88} />
    </RoundedBox>
    <SurfacePlane kind={kind} width={width} height={height} position={[0, 0, 0.029]} />
  </group>;
}

export function ProductModel({ pointer, quality }: { pointer: React.RefObject<{ x: number; y: number; scroll: number }>; quality: SceneQuality }) {
  const group = useRef<Group>(null);
  const card = useRef<Group>(null);
  const paper = useRef<Group>(null);
  const velocity = useRef({ x: 0, y: 0 });

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (group.current) {
      const dt = Math.min(delta, 0.032);
      const rotation = group.current.rotation;
      const speed = velocity.current;
      speed.y += ((pointer.current.x * 0.12 - rotation.y) * 32 - speed.y * 11) * dt;
      speed.x += ((-pointer.current.y * 0.07 + pointer.current.scroll * 0.04 - rotation.x) * 32 - speed.x * 11) * dt;
      rotation.y += speed.y * dt;
      rotation.x += speed.x * dt;
    }
    if (card.current) card.current.position.y = -0.43 + Math.sin(t * 0.72) * 0.045;
    if (paper.current) paper.current.position.y = 0.35 + Math.sin(t * 0.65 + 1) * 0.035;
  });

  return <QualityContext.Provider value={quality}>
    <ambientLight intensity={0.65} color="#e4deff" />
    <directionalLight position={[2, 5, 5]} intensity={2.2} color="#fff4e9" />
    <directionalLight position={[-4, 2, 3]} intensity={0.85} color="#c5d7ff" />
    <directionalLight position={[2, 2, -4]} intensity={1.5} color="#c8b3ff" />
    <ContactShadow />
    <group ref={group}>
      <Laptop />
      <group ref={paper} position={[-1.75, 0.35, -0.42]}>
        <FloatingDocument />
      </group>
      <group ref={card} position={[1.65, -0.43, 0.9]}>
        <GlassCard kind="analysis" position={[0, 0, 0]} rotation={[-0.06, -0.19, -0.06]} width={1.15} height={0.72} />
      </group>
      <GlassCard kind="keyword" position={[1.72, 1.12, 0.38]} rotation={[0.05, -0.16, -0.04]} width={0.93} height={0.23} />
    </group>
  </QualityContext.Provider>;
}
