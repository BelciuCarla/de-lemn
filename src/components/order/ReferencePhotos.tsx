"use client";

import { useId, useRef, useState } from "react";
import { checkReferenceFile, FILE_LIMITS, FILE_MESSAGES, describeLimits } from "@/lib/orders/files";
import { downscaleImage, shrinkImageFile } from "@/lib/image";

export interface PickedPhoto {
  id: string;
  /** The (shrunk) file that will be uploaded. */
  file: File;
  /** Small data: URL for the preview. */
  preview: string;
}

type Props = {
  photos: PickedPhoto[];
  onChange: (photos: PickedPhoto[]) => void;
  disabled?: boolean;
  /** Error coming from the server for the photos. */
  serverError?: string;
};

/** Picks up to 6 reference photos, shrinks them in the browser and shows previews with a remove button. */
export function ReferencePhotos({ photos, onChange, disabled, serverError }: Props) {
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const shown = error || serverError || "";

  const add = async (picked: File[]) => {
    setError("");
    if (!picked.length) return;
    const room = FILE_LIMITS.maxFiles - photos.length;
    if (room <= 0) return setError(FILE_MESSAGES.tooMany);

    setBusy(true);
    const next = [...photos];
    let problem = picked.length > room ? FILE_MESSAGES.tooMany : "";
    for (const original of picked.slice(0, room)) {
      if (original.size > FILE_LIMITS.maxPickedBytes) {
        problem ||= FILE_MESSAGES.tooBig;
        continue;
      }
      try {
        const file = await shrinkImageFile(original, FILE_LIMITS.maxDimension);
        const err = checkReferenceFile(file);
        if (err) {
          problem ||= err;
          continue;
        }
        const total = next.reduce((s, p) => s + p.file.size, 0) + file.size;
        if (total > FILE_LIMITS.maxTotalBytes) {
          problem ||= FILE_MESSAGES.totalTooBig;
          continue;
        }
        next.push({ id: crypto.randomUUID(), file, preview: await downscaleImage(file, 240) });
      } catch {
        problem ||= FILE_MESSAGES.type; // the browser could not read it (e.g. HEIC on Chrome)
      }
    }
    onChange(next);
    setError(problem);
    setBusy(false);
  };

  return (
    <div className="drop" aria-busy={busy || undefined}>
      <label htmlFor={inputId}>Imagini de referință (opțional)</label>
      <p id={hintId} className="drop-hint">
        {describeLimits()}
      </p>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        disabled={disabled || busy || photos.length >= FILE_LIMITS.maxFiles}
        aria-describedby={`${hintId}${shown ? ` ${errorId}` : ""}`}
        aria-invalid={shown ? true : undefined}
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = ""; // allows picking the same file again after removing it
          add(files);
        }}
      />
      {busy && <p className="drop-hint" role="status">Pregătim pozele…</p>}
      {photos.length > 0 && (
        <ul className="thumbs" aria-label="Poze atașate">
          {photos.map((p, i) => (
            <li key={p.id} className="thumb">
              {/* eslint-disable-next-line @next/next/no-img-element -- local preview (data: URL) */}
              <img src={p.preview} alt={`Poza ${i + 1}`} />
              <button
                type="button"
                className="thumb-x"
                aria-label={`Șterge poza ${i + 1}`}
                disabled={disabled}
                onClick={() => {
                  onChange(photos.filter((x) => x.id !== p.id));
                  setError("");
                  inputRef.current?.focus();
                }}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
      {shown && (
        <p id={errorId} className="field-error" role="alert">
          {shown}
        </p>
      )}
    </div>
  );
}
