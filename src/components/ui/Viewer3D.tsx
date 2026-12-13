"use client";

import { useEffect, useRef } from "react";
import { DEFAULT_ORBIT, MODEL_ORBIT, imageSrc, modelSrc } from "@/lib/catalog";

// model-viewer is a browser-only web component: load it once, on the client.
let loading: Promise<unknown> | null = null;
/** Starts loading the 3D viewer code. Safe to call many times; it loads only once. */
export const preloadModelViewer = () => (loading ??= import("@google/model-viewer"));

/**
 * Loads a model in a hidden, 2 px model-viewer and removes it once it is ready. model-viewer keeps
 * every parsed model in memory by URL, so when the real viewer later asks for the same file it
 * shows it at once (~0.03 s instead of ~0.6 s of unpacking geometry and textures).
 */
function loadOffscreen(src: string): Promise<void> {
  return new Promise((resolve) => {
    const el = document.createElement("model-viewer");
    el.setAttribute("src", src);
    el.setAttribute("environment-image", "neutral");
    el.setAttribute("tone-mapping", "neutral");
    el.setAttribute("shadow-intensity", "1.3");
    el.setAttribute("aria-hidden", "true");
    // model-viewer only works while it is on screen: keep it tiny, invisible and inert.
    el.style.cssText = "position:fixed;left:0;bottom:0;width:2px;height:2px;opacity:0;pointer-events:none;z-index:-1";
    const done = () => {
      clearTimeout(timer);
      setTimeout(() => el.remove(), 300);
      resolve();
    };
    const timer = setTimeout(done, 20000);
    el.addEventListener("load", done, { once: true });
    el.addEventListener("error", done, { once: true });
    document.body.appendChild(el);
  });
}

let warmed = false;
/**
 * Renders a tiny 2 KB model once, out of sight, so the browser prepares the 3D renderer, the
 * lighting and the wood material shaders before the first real model is opened.
 */
export async function warmUpViewer() {
  if (warmed || typeof document === "undefined") return;
  warmed = true;
  await preloadModelViewer();
  await loadOffscreen("/models/_warmup.glb");
}

const prepared = new Set<string>();
let queue = Promise.resolve();
/**
 * Called when the pointer or keyboard focus reaches a "3D" button (or, on phones, when the card
 * stays in view): downloads and unpacks that model in the background, one model at a time, so the
 * dialog opens with it ready.
 */
export function prefetchModel(model: string) {
  if (prepared.has(model) || typeof document === "undefined") return;
  prepared.add(model);
  queue = queue.then(() => preloadModelViewer()).then(() => loadOffscreen(modelSrc(model)));
}

type Props = {
  /** Model key, e.g. "stand" → /models/stand.glb */
  model: string;
  label: string;
  /** Optional poster image URL shown immediately while the 3D model downloads. */
  poster?: string;
  /** Small inline preview: no badge, no help bar. */
  compact?: boolean;
  /**
   * Viewer sits inside the page (not in the dialog): on touch screens a vertical swipe keeps
   * scrolling the page and a horizontal swipe turns the model. The 3D dialog rotates freely.
   */
  inline?: boolean;
  className?: string;
};

/** A 3D model you can turn in any direction (drag), zoom (pinch / wheel) and pan (two fingers). */
export function Viewer3D({ model, label, poster, compact = false, inline = false, className = "" }: Props) {
  const ref = useRef<HTMLElement & { cameraOrbit?: string; cameraTarget?: string; fieldOfView?: string }>(null);
  const orbit = MODEL_ORBIT[model] ?? DEFAULT_ORBIT;

  useEffect(() => {
    preloadModelViewer();
  }, []);

  const reset = () => {
    const mv = ref.current;
    if (!mv) return;
    mv.cameraOrbit = orbit;
    mv.cameraTarget = "auto auto auto";
    mv.fieldOfView = "auto";
  };

  return (
    <div className={`m3 ${className}`}>
      <model-viewer
        ref={ref}
        src={modelSrc(model)}
        // The product photo shows at once while the model loads, instead of an empty box.
        poster={poster ?? imageSrc(model)}
        alt={`${label} în 3D`}
        camera-controls
        touch-action={inline ? "pan-y" : "none"}
        auto-rotate
        auto-rotate-delay="1500"
        rotation-per-second="18deg"
        tone-mapping="neutral"
        shadow-intensity="1.3"
        shadow-softness=".55"
        exposure="1"
        environment-image="neutral"
        camera-orbit={orbit}
        min-camera-orbit="auto 0deg auto"
        max-camera-orbit="auto 180deg auto"
        min-field-of-view="12deg"
        max-field-of-view="40deg"
        interaction-prompt="auto"
        interpolation-decay="120"
        loading={compact ? "lazy" : "eager"}
      />
      {!compact && (
        <>
          <span className="ai">Model 3D generat cu AI</span>
          <div className="tip">
            <span className="lg">Trage: rotești în orice direcție · ciupește/rotița: zoom · 2 degete: muți</span>
            <span className="sm">{inline ? "Glisează stânga-dreapta: rotești · ciupește: zoom" : "Trage cu degetul · ciupește: zoom"}</span>
            <button type="button" onClick={reset}>
              Vedere inițială
            </button>
          </div>
        </>
      )}
    </div>
  );
}
