// Server-only (sharp is a native module). Never import from a client component.
import sharp from "sharp";
import { unstable_cache } from "next/cache";

export type ImageFit = "cover" | "contain";

// Business uploads don't record whether the image is a photo or a logo, so
// this looks at the picture itself: logos almost always sit on a plain
// background (white, a flat colour, or transparent), so the outer edge is
// nearly one colour. Photos have varied edges.
//
// "contain" → show whole image on white with padding (logo)
// "cover"   → crop to fill the frame (photo)
//
// Cached per URL with no expiry: upload URLs contain a random UUID, so a
// changed image always gets a new URL. Any failure falls back to "cover".

const SAMPLE_W = 48;
const SAMPLE_H = 30;
// How close (0–255 per channel, summed) an edge pixel must be to the
// dominant edge colour to count as "the same background".
const COLOR_TOLERANCE = 36;
// Share of edge pixels that must match for the image to count as a logo.
const LOGO_EDGE_SHARE = 0.85;

async function detectImageFit(url: string): Promise<ImageFit> {
  try {
    const absolute = url.startsWith("http") ? url : `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}${url}`;
    const res = await fetch(absolute, { cache: "no-store" });
    if (!res.ok) return "cover";
    const input = Buffer.from(await res.arrayBuffer());

    const { data, info } = await sharp(input)
      .resize(SAMPLE_W, SAMPLE_H, { fit: "fill" })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    const edge: [number, number, number, number][] = [];
    for (let y = 0; y < info.height; y++) {
      for (let x = 0; x < info.width; x++) {
        if (x !== 0 && y !== 0 && x !== info.width - 1 && y !== info.height - 1) continue;
        const i = (y * info.width + x) * 4;
        edge.push([data[i], data[i + 1], data[i + 2], data[i + 3]]);
      }
    }

    // Mostly transparent edges → logo on a transparent background.
    const transparent = edge.filter((p) => p[3] < 32).length;
    if (transparent / edge.length >= LOGO_EDGE_SHARE) return "contain";

    // Dominant edge colour = per-channel median of opaque edge pixels.
    const opaque = edge.filter((p) => p[3] >= 32);
    const median = (ch: 0 | 1 | 2) => {
      const values = opaque.map((p) => p[ch]).sort((a, b) => a - b);
      return values[Math.floor(values.length / 2)] ?? 0;
    };
    const base = [median(0), median(1), median(2)];
    const close = opaque.filter(
      (p) => Math.abs(p[0] - base[0]) + Math.abs(p[1] - base[1]) + Math.abs(p[2] - base[2]) <= COLOR_TOLERANCE
    ).length;

    return (close + transparent) / edge.length >= LOGO_EDGE_SHARE ? "contain" : "cover";
  } catch {
    return "cover";
  }
}

const cachedImageFit = unstable_cache(async (url: string) => detectImageFit(url), ["business-image-fit-v1"], {
  revalidate: false,
});

export function getImageFit(url: string): Promise<ImageFit> {
  return cachedImageFit(url);
}

// The stored choice from the business form wins (LOGO → contain, PHOTO →
// cover); listings without one fall back to the automatic guess above.
export function imageFitFor(url: string, imageType?: string | null): Promise<ImageFit> {
  if (imageType === "LOGO") return Promise.resolve("contain");
  if (imageType === "PHOTO") return Promise.resolve("cover");
  return getImageFit(url);
}
