"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type WheelEvent } from "react";
import { Expand, Loader2, Minus, Plus, Shrink } from "lucide-react";
import { Sheet } from "@/components/forms/Sheet";

// Crops a chosen image to the listing card's image area (16:10 by default).
// - Drag (mouse or finger), pinch, scroll wheel, slider or −/+ to frame it.
// - Keyboard: arrows move (Shift = faster), + / − zoom.
// - Zooming out goes as far as the whole image ("Fit whole image"); the
//   empty space is white, so a logo is never cut off.
// The result is a JPEG at outputWidth × outputWidth/aspect (white
// background for transparent images); the server then makes it WebP.

const MAX_ZOOM = 4; // relative to "fill frame"
const MOVE_STEP = 10;

interface Props {
  file: File | null;
  aspect?: number;
  outputWidth?: number;
  title?: string;
  onCancel: () => void;
  onDone: (file: File, previewUrl: string) => void;
}

export function ImageCropDialog({ file, aspect = 16 / 10, outputWidth = 1600, title = "Adjust your image", onCancel, onDone }: Props) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [img, setImg] = useState<{ el: HTMLImageElement; w: number; h: number } | null>(null);
  const [frameW, setFrameW] = useState(0);
  const [scale, setScale] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 }); // image centre offset from frame centre, px
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; scale: number } | null>(null);

  const frameH = frameW / aspect;
  const fill = img && frameW ? Math.max(frameW / img.w, frameH / img.h) : 1; // covers the frame
  const fit = img && frameW ? Math.min(frameW / img.w, frameH / img.h) : 1; // whole image visible
  const minScale = fit;
  const maxScale = fill * MAX_ZOOM;

  // Load the file.
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setSrc(url);
    setImg(null);
    setLoadError(false);
    const el = new Image();
    el.onload = () => setImg({ el, w: el.naturalWidth, h: el.naturalHeight });
    el.onerror = () => setLoadError(true);
    el.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // Track the frame's width (it follows the dialog width).
  useEffect(() => {
    const node = frameRef.current;
    if (!node) return;
    const ro = new ResizeObserver(() => setFrameW(node.clientWidth));
    ro.observe(node);
    setFrameW(node.clientWidth);
    return () => ro.disconnect();
  }, [file, img]);

  // Start filled and centred once the image and frame are known.
  useEffect(() => {
    if (img && frameW) {
      setScale(Math.max(frameW / img.w, frameW / aspect / img.h));
      setPos({ x: 0, y: 0 });
    }
  }, [img, frameW, aspect]);

  // Keep the image covering the frame where it's big enough; centre it on an
  // axis where it's smaller (that side shows white).
  const clamp = useCallback(
    (p: { x: number; y: number }, s: number) => {
      if (!img) return p;
      const w = img.w * s;
      const h = img.h * s;
      const limitX = Math.max(0, (w - frameW) / 2);
      const limitY = Math.max(0, (h - frameH) / 2);
      return { x: Math.min(limitX, Math.max(-limitX, p.x)), y: Math.min(limitY, Math.max(-limitY, p.y)) };
    },
    [img, frameW, frameH]
  );

  function zoomTo(next: number) {
    const s = Math.min(maxScale, Math.max(minScale, next));
    // Zoom around the frame centre.
    const k = s / scale;
    setScale(s);
    setPos((p) => clamp({ x: p.x * k, y: p.y * k }, s));
  }

  // ---- Pointer: drag with one pointer, pinch with two ----
  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = Array.from(pointers.current.values());
      pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), scale };
    }
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = Array.from(pointers.current.values());
      zoomTo(pinch.current.scale * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.current.dist));
      return;
    }
    if (pointers.current.size === 1) {
      setPos((p) => clamp({ x: p.x + e.clientX - prev.x, y: p.y + e.clientY - prev.y }, scale));
    }
  }

  function onPointerUp(e: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  }

  function onWheel(e: WheelEvent<HTMLDivElement>) {
    zoomTo(scale * (e.deltaY < 0 ? 1.08 : 1 / 1.08));
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const step = e.shiftKey ? MOVE_STEP * 5 : MOVE_STEP;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    if (moves[e.key]) {
      e.preventDefault();
      const [dx, dy] = moves[e.key];
      setPos((p) => clamp({ x: p.x + dx, y: p.y + dy }, scale));
    } else if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      zoomTo(scale * 1.1);
    } else if (e.key === "-" || e.key === "_") {
      e.preventDefault();
      zoomTo(scale / 1.1);
    }
  }

  async function confirm() {
    if (!img || !frameW || !file) return;
    setSaving(true);
    const outW = outputWidth;
    const outH = Math.round(outputWidth / aspect);
    const k = outW / frameW;
    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return setSaving(false);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, outW, outH);
    ctx.imageSmoothingQuality = "high";
    const w = img.w * scale;
    const h = img.h * scale;
    const left = frameW / 2 + pos.x - w / 2;
    const top = frameH / 2 + pos.y - h / 2;
    ctx.drawImage(img.el, left * k, top * k, w * k, h * k);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
    setSaving(false);
    if (!blob) return;
    const name = file.name.replace(/\.[^/.]+$/, "") + "-card.jpg";
    onDone(new File([blob], name, { type: "image/jpeg" }), URL.createObjectURL(blob));
  }

  const zoomPercent = img ? Math.round((scale / fill) * 100) : 100;
  const iconButton =
    "focus-ring inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-btn border border-line bg-surface text-fg transition-colors duration-fast hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40";
  const textButton =
    "focus-ring inline-flex min-h-tap items-center justify-center gap-2 rounded-btn border border-line bg-surface px-4 text-sm font-semibold text-fg transition-colors duration-base hover:border-primary hover:text-primary";

  return (
    <Sheet
      open={Boolean(file)}
      onClose={onCancel}
      title={title}
      variant="center"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onCancel} className={textButton}>
            Cancel
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={!img || saving}
            className="focus-ring inline-flex min-h-tap items-center justify-center gap-2 rounded-btn bg-primary px-6 text-sm font-semibold text-white transition-colors duration-base hover:bg-primary-hover disabled:cursor-wait disabled:bg-primary-hover"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" strokeWidth={2.5} aria-hidden="true" />}
            Use this crop
          </button>
        </div>
      }
    >
      <div className="flex flex-col gap-4 p-4 sm:p-6">
        <p id="crop-help" className="text-sm text-muted">
          This is how your image fills the listing card. Drag to move it, zoom to frame it. For a logo, use “Fit whole image”.
        </p>

        <div
          ref={frameRef}
          role="img"
          aria-label="Crop area. Use the arrow keys to move the image and plus or minus to zoom."
          aria-describedby="crop-help"
          tabIndex={0}
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onWheel={onWheel}
          className="focus-ring relative w-full cursor-grab touch-none select-none overflow-hidden rounded-card border border-line bg-white active:cursor-grabbing"
          style={{ aspectRatio: String(aspect) }}
        >
          {src && img && frameW > 0 && (
            // eslint-disable-next-line @next/next/no-img-element -- local preview being cropped
            <img
              src={src}
              alt=""
              draggable={false}
              className="pointer-events-none absolute left-1/2 top-1/2 max-w-none"
              style={{
                width: img.w * scale,
                height: img.h * scale,
                transform: `translate(calc(-50% + ${pos.x}px), calc(-50% + ${pos.y}px))`,
              }}
            />
          )}
          {!img && !loadError && (
            <span className="absolute inset-0 flex items-center justify-center text-muted">
              <Loader2 className="h-6 w-6 animate-spin motion-reduce:animate-none" strokeWidth={2} aria-hidden="true" />
              <span className="sr-only">Loading image…</span>
            </span>
          )}
          {loadError && (
            <p role="alert" className="absolute inset-0 flex items-center justify-center p-4 text-center text-sm font-semibold text-[#B91C1C]">
              This image couldn&apos;t be opened. Try a JPG, PNG or WebP file.
            </p>
          )}
          {/* Rule-of-thirds guides. */}
          <span className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3" aria-hidden="true">
            {Array.from({ length: 9 }, (_, i) => (
              <span key={i} className="border border-white/40" />
            ))}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={() => zoomTo(scale / 1.15)} disabled={!img || scale <= minScale + 1e-6} aria-label="Zoom out" className={iconButton}>
            <Minus className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
          </button>
          <label className="flex min-h-tap flex-1 items-center">
            <span className="sr-only">Zoom</span>
            <input
              type="range"
              min={minScale}
              max={maxScale}
              step={(maxScale - minScale) / 200 || 0.01}
              value={scale}
              disabled={!img}
              onChange={(e) => zoomTo(Number(e.target.value))}
              aria-valuetext={`${zoomPercent}%`}
              className="h-11 w-full cursor-pointer accent-primary"
            />
          </label>
          <button type="button" onClick={() => zoomTo(scale * 1.15)} disabled={!img || scale >= maxScale - 1e-6} aria-label="Zoom in" className={iconButton}>
            <Plus className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => zoomTo(fit)} disabled={!img} className={textButton}>
            <Shrink className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
            Fit whole image
          </button>
          <button type="button" onClick={() => zoomTo(fill)} disabled={!img} className={textButton}>
            <Expand className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
            Fill frame
          </button>
        </div>
      </div>
    </Sheet>
  );
}
