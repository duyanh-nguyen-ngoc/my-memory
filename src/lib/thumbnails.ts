/**
 * Small display copies for photo captures. The full-resolution original stays
 * read-only in `originalRef` and is never replaced by the thumbnail.
 */
import type { CaptureRecord } from '../types';

export const THUMBNAIL_MAX_EDGE = 480;

/** A capture's cheap display image; falls back to the original for seeded SVG art. */
export function thumbnailFor(capture: Pick<CaptureRecord, 'type' | 'thumbnail' | 'originalRef'>): string | undefined {
  if (capture.type !== 'photo') return undefined;
  return capture.thumbnail || capture.originalRef;
}

/** Downscale a data-URL image once at capture time for cards, covers and chips. */
export async function makeThumbnail(
  dataUrl: string,
  maxEdge = THUMBNAIL_MAX_EDGE,
): Promise<string | undefined> {
  if (!dataUrl.startsWith('data:image/') || dataUrl.startsWith('data:image/svg')) return undefined;
  if (typeof document === 'undefined') return undefined;
  try {
    const img = new Image();
    img.src = dataUrl;
    await img.decode();
    const longest = Math.max(img.naturalWidth, img.naturalHeight);
    if (!longest || !Number.isFinite(longest)) return undefined;
    const scale = Math.min(1, maxEdge / longest);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.72);
  } catch {
    return undefined;
  }
}
