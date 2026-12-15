"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { ACESFilmicToneMapping, OrthographicCamera, PMREMGenerator } from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { SceneQuality } from "./scene-container";
import { ProductModel } from "./product-model";
import { sceneLimits } from "../../lib/motion-config";

function Studio({ quality, pointer }: { quality: SceneQuality; pointer: React.RefObject<{ x: number; y: number; scroll: number }> }) {
  const { gl, scene, camera, size } = useThree();
  useEffect(() => {
    if (!(camera instanceof OrthographicCamera)) return;
    camera.zoom = Math.min(size.width / 4.8, size.height / 3.35);
    camera.updateProjectionMatrix();
    camera.position.set(0, 2, 10);
    camera.lookAt(0, 0, 0);
  }, [camera, size.width, size.height]);
  useEffect(() => {
    if (quality !== "high") return;
    const previous = scene.environment;
    const generator = new PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const environment = generator.fromScene(room, 0.04);
    scene.environment = environment.texture;
    room.dispose();
    generator.dispose();
    return () => { scene.environment = previous; environment.dispose(); };
  }, [gl, scene, quality]);
  return <ProductModel pointer={pointer} quality={quality} />;
}

function FrameMetrics({ output }: { output: React.RefObject<HTMLOutputElement | null> }) {
  const samples = useRef<number[]>([]);
  const previous = useRef(0);
  const lastReport = useRef(0);
  useFrame(({ gl }) => {
    if (!output.current) return;
    const now = performance.now();
    if (previous.current && now - previous.current < 250) samples.current.push(now - previous.current);
    previous.current = now;
    if (now - lastReport.current < 2000 || samples.current.length < 10) return;
    const sorted = samples.current.sort((a, b) => a - b);
    const mean = sorted.reduce((sum, value) => sum + value, 0) / sorted.length;
    output.current.textContent = JSON.stringify({
      frames: sorted.length, meanFrameMs: Number(mean.toFixed(2)), estimatedFps: Number((1000 / mean).toFixed(1)),
      p95FrameMs: Number(sorted[Math.floor((sorted.length - 1) * 0.95)].toFixed(2)),
      drawCalls: gl.info.render.calls, triangles: gl.info.render.triangles,
    });
    samples.current = [];
    lastReport.current = now;
  });
  return null;
}

export function SceneCanvas({ onReady, onFailure, quality }: { onReady(): void; onFailure(): void; quality: SceneQuality }) {
  const host = useRef<HTMLDivElement>(null);
  const metrics = useRef<HTMLOutputElement>(null);
  const pointer = useRef({ x: 0, y: 0, scroll: 0 });
  const [active, setActive] = useState(false);
  const [dpr, setDpr] = useState(1);
  const [measure, setMeasure] = useState(false);
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let inView = false;
    const update = () => setActive(inView && document.visibilityState === "visible");
    const lost = (event: Event) => { event.preventDefault(); onFailure(); };
    const move = (event: PointerEvent) => {
      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
        pointer.current.x = 0; pointer.current.y = 0; return;
      }
      pointer.current.x = (event.clientX - rect.left) / rect.width * 2 - 1;
      pointer.current.y = 1 - (event.clientY - rect.top) / rect.height * 2;
    };
    const reset = () => { pointer.current.x = 0; pointer.current.y = 0; };
    const scroll = () => {
      const rect = element.getBoundingClientRect();
      pointer.current.scroll = Math.max(-1, Math.min(1, -rect.top / Math.max(1, rect.height)));
    };
    scroll();
    window.addEventListener("scroll", scroll, { passive: true });
    element.addEventListener("webglcontextlost", lost, true);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", reset, { passive: true });
    window.addEventListener("pointercancel", reset, { passive: true });
    document.addEventListener("pointerleave", reset);
    document.addEventListener("visibilitychange", update);
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => {
      inView = Boolean(entry?.isIntersecting); update();
    });
    if (observer) observer.observe(element);
    else { inView = true; update(); }
    setDpr(Math.min(window.devicePixelRatio || 1, quality === "high" ? sceneLimits.highPixelRatio : sceneLimits.mediumPixelRatio));
    setMeasure(process.env.NODE_ENV === "development" && new URLSearchParams(window.location.search).has("sceneMetrics"));
    return () => {
      observer?.disconnect();
      element.removeEventListener("webglcontextlost", lost, true);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("pointerup", reset);
      window.removeEventListener("pointercancel", reset);
      document.removeEventListener("pointerleave", reset);
      document.removeEventListener("visibilitychange", update);
    };
  }, [onFailure, quality]);
  return <div aria-hidden="true" className="scene-canvas" ref={host}>
    {measure && <output hidden data-scene-metrics ref={metrics} />}
    <Canvas
      orthographic camera={{ position: [0, 2, 10], near: 0.1, far: 60 }}
      dpr={dpr} fallback={<div className="webgl-fallback" />}
      frameloop={active ? "always" : "never"}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power", toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      onCreated={({ gl }) => { gl.setClearColor(0x000000, 0); onReady(); }}
    >
      <Studio quality={quality} pointer={pointer} />
      {measure && <FrameMetrics output={metrics} />}
    </Canvas>
  </div>;
}
