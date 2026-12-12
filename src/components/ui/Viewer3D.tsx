"use client";

import { useEffect, useRef } from "react";
import { DEFAULT_ORBIT, MODEL_ORBIT, modelSrc } from "@/lib/catalog";

// model-viewer is a browser-only web component: load it once, on the client.
let loading: Promise<unknown> | null = null;
const ensureModelViewer = () => (loading ??= import("@google/model-viewer"));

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
    ensureModelViewer();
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
        poster={poster}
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
