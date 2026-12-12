"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type ToastState = { text: string; undo?: () => void } | null;

/** Small "Șters — Anulează" toast. `show(text, undo?)` displays it for 6 seconds. */
export function useToast() {
  const [state, setState] = useState<ToastState>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const show = useCallback((text: string, undo?: () => void) => {
    clearTimeout(timer.current);
    setState({ text, undo });
    timer.current = setTimeout(() => setState(null), 6000);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  const props = {
    state,
    onUndo: () => {
      state?.undo?.();
      setState(null);
    },
  };
  return { show, props };
}

export function Toast({ state, onUndo }: { state: ToastState; onUndo: () => void }) {
  if (!state) return null;
  return (
    <div className="toast" role="status">
      <span>{state.text}</span>
      {state.undo && (
        <button type="button" onClick={onUndo}>
          Anulează
        </button>
      )}
    </div>
  );
}
