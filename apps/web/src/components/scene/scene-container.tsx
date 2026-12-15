"use client";

import dynamic from "next/dynamic";
import { Component, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { ProductPreviewFallback } from "./product-preview-fallback";
import { sceneLimits } from "../../lib/motion-config";

const SceneCanvas = dynamic(
  () => import("./scene-canvas").then((module) => module.SceneCanvas),
  { ssr: false, loading: () => null },
);

export type SceneVariant = "hero";
export type SceneQuality = "high" | "medium";

class SceneBoundary extends Component<{ children: ReactNode; onFailure(): void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export function SceneContainer({ className = "" }: { variant?: SceneVariant; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [quality, setQuality] = useState<SceneQuality | null>(null);
  const onReady = useCallback(() => setReady(true), []);
  const onFailure = useCallback(() => { setFailed(true); setReady(false); }, []);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const saveData = Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
    const cores = navigator.hardwareConcurrency || 4;
    const forceStatic = process.env.NODE_ENV === "development" && new URLSearchParams(window.location.search).has("sceneFallback"); 
    setQuality(forceStatic || saveData || cores <= sceneLimits.staticMaxCores ? null : cores < sceneLimits.highMinCores || window.innerWidth < 768 ? "medium" : "high");
    let visible = false;
    const update = () => setEnabled(visible && !media.matches);
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      update();
    }, { rootMargin: "120px" });
    if (observer) observer.observe(element);
    else { visible = true; update(); }
    media.addEventListener("change", update);
    return () => { observer?.disconnect(); media.removeEventListener("change", update); };
  }, []);
  return <div aria-hidden="true" className={("scene-container scene-hero " + (ready && enabled && !failed && quality ? "scene-ready " : "") + className)} data-scene-quality={quality || "static"} ref={ref}>
    <ProductPreviewFallback />
    {enabled && quality && !failed && <SceneBoundary onFailure={onFailure}>
      <SceneCanvas onReady={onReady} onFailure={onFailure} quality={quality} />
    </SceneBoundary>}
  </div>;
}
