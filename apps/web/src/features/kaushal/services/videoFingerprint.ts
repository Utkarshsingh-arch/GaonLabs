import { computeBlobSha256Hex } from './kaushalOfflineStorage';

export { computeBlobSha256Hex };

export const DHASH_SAMPLE_FRACTIONS = [0.05, 0.25, 0.5, 0.75, 0.95] as const;

const FRAME_WIDTH = 9;
const FRAME_HEIGHT = 8;
const EXPECTED_RGBA_LENGTH = FRAME_WIDTH * FRAME_HEIGHT * 4;

export interface VideoPerceptualFingerprintResult {
  durationSec: number;
  perceptualHashes: string[];
}

/** Computes a 64-bit difference hash (16-char lowercase hex) from a 9x8 RGBA pixel buffer. */
export function computeDHashFromRgba9x8(rgba: Uint8ClampedArray): string {
  if (rgba.length < EXPECTED_RGBA_LENGTH) {
    throw new RangeError(
      `Expected at least ${EXPECTED_RGBA_LENGTH} RGBA bytes for 9x8 dHash, got ${rgba.length}`
    );
  }

  let hi = 0;
  let lo = 0;

  for (let y = 0; y < FRAME_HEIGHT; y += 1) {
    for (let x = 0; x < FRAME_WIDTH - 1; x += 1) {
      const leftIdx = (y * FRAME_WIDTH + x) * 4;
      const rightIdx = leftIdx + 4;

      const leftLuma =
        0.299 * rgba[leftIdx] + 0.587 * rgba[leftIdx + 1] + 0.114 * rgba[leftIdx + 2];
      const rightLuma =
        0.299 * rgba[rightIdx] + 0.587 * rgba[rightIdx + 1] + 0.114 * rgba[rightIdx + 2];

      const bit = leftLuma > rightLuma ? 1 : 0;
      if (y < 4) {
        hi = ((hi << 1) | bit) >>> 0;
      } else {
        lo = ((lo << 1) | bit) >>> 0;
      }
    }
  }

  return `${hi.toString(16).padStart(8, '0')}${lo.toString(16).padStart(8, '0')}`;
}

function sanitizePositiveDuration(value?: number): number | undefined {
  if (value === undefined || !Number.isFinite(value) || value <= 0) {
    return undefined;
  }
  return value;
}

function waitForVideoMetadata(video: HTMLVideoElement, timeoutMs: number): Promise<boolean> {
  if (video.readyState >= 1) {
    return Promise.resolve(true);
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.removeEventListener('loadedmetadata', onReady);
      video.removeEventListener('loadeddata', onReady);
      video.removeEventListener('error', onError);
      resolve(ok);
    };

    const onReady = () => finish(true);
    const onError = () => finish(false);
    const timer = window.setTimeout(() => finish(video.readyState >= 1), timeoutMs);

    video.addEventListener('loadedmetadata', onReady);
    video.addEventListener('loadeddata', onReady);
    video.addEventListener('error', onError);
  });
}

function waitForFirstFrameData(video: HTMLVideoElement, timeoutMs: number): Promise<boolean> {
  if (video.readyState >= 2) {
    return Promise.resolve(true);
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.removeEventListener('loadeddata', onData);
      video.removeEventListener('canplay', onData);
      video.removeEventListener('error', onError);
      resolve(ok);
    };

    const onData = () => finish(true);
    const onError = () => finish(false);
    const timer = window.setTimeout(() => finish(video.readyState >= 2), timeoutMs);

    video.addEventListener('loadeddata', onData);
    video.addEventListener('canplay', onData);
    video.addEventListener('error', onError);
  });
}

function seekVideoTo(video: HTMLVideoElement, targetTime: number, timeoutMs: number): Promise<void> {
  if (Math.abs(video.currentTime - targetTime) < 0.005 && video.readyState >= 2) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.removeEventListener('seeked', onSeeked);
      video.removeEventListener('error', onSeeked);
      resolve();
    };

    const onSeeked = () => finish();
    const timer = window.setTimeout(finish, timeoutMs);

    video.addEventListener('seeked', onSeeked);
    video.addEventListener('error', onSeeked);
    try {
      video.currentTime = targetTime;
    } catch {
      finish();
    }
  });
}

/**
 * Resolves the Chromium WebM MediaRecorder `duration === Infinity` quirk by seeking
 * to a large offset so the browser scans the cluster cues and updates `video.duration`.
 */
async function resolveFiniteVideoDuration(video: HTMLVideoElement): Promise<number | undefined> {
  const initial = sanitizePositiveDuration(video.duration);
  if (initial !== undefined) {
    return initial;
  }

  await new Promise<void>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.removeEventListener('durationchange', onDurationUpdate);
      video.removeEventListener('seeked', onSeeked);
      resolve();
    };

    const onDurationUpdate = () => {
      if (sanitizePositiveDuration(video.duration) !== undefined) {
        finish();
      }
    };
    const onSeeked = () => finish();
    const timer = window.setTimeout(finish, 2000);

    video.addEventListener('durationchange', onDurationUpdate);
    video.addEventListener('seeked', onSeeked);
    try {
      video.currentTime = 1e7;
    } catch {
      finish();
    }
  });

  const resolved = sanitizePositiveDuration(video.duration);
  if (resolved !== undefined) {
    await seekVideoTo(video, 0, 1500);
  }
  return resolved;
}

function captureCurrentFrameDHash(
  video: HTMLVideoElement,
  ctx: CanvasRenderingContext2D
): string | null {
  if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
    return null;
  }
  try {
    ctx.drawImage(video, 0, 0, FRAME_WIDTH, FRAME_HEIGHT);
    const imageData = ctx.getImageData(0, 0, FRAME_WIDTH, FRAME_HEIGHT);
    return computeDHashFromRgba9x8(imageData.data);
  } catch {
    return null;
  }
}

/**
 * Extracts 5 evenly spaced 64-bit perceptual dHash frames (5%, 25%, 50%, 75%, 95%)
 * from a video Blob/File using an offscreen HTMLVideoElement and 9x8 Canvas.
 */
export async function extractVideoPerceptualHashes(
  blobOrFile: Blob,
  options?: { fallbackDurationSec?: number }
): Promise<VideoPerceptualFingerprintResult> {
  const fallbackDuration = sanitizePositiveDuration(options?.fallbackDurationSec) ?? 0;

  if (
    typeof document === 'undefined' ||
    typeof URL === 'undefined' ||
    typeof URL.createObjectURL !== 'function'
  ) {
    return { durationSec: fallbackDuration, perceptualHashes: [] };
  }

  const canvas = document.createElement('canvas');
  canvas.width = FRAME_WIDTH;
  canvas.height = FRAME_HEIGHT;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return { durationSec: fallbackDuration, perceptualHashes: [] };
  }

  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';

  const objectUrl = URL.createObjectURL(blobOrFile);

  try {
    video.src = objectUrl;
    video.load();

    const metadataReady = await waitForVideoMetadata(video, 6000);
    if (!metadataReady) {
      return { durationSec: fallbackDuration, perceptualHashes: [] };
    }

    const finiteDuration = await resolveFiniteVideoDuration(video);
    const hasFrameData = await waitForFirstFrameData(video, 2000);

    if (finiteDuration !== undefined) {
      const hashes: string[] = [];
      const maxSeekTime = Math.max(0, finiteDuration - 0.05);

      for (const fraction of DHASH_SAMPLE_FRACTIONS) {
        const targetTime = Math.min(maxSeekTime, Math.max(0, finiteDuration * fraction));
        await seekVideoTo(video, targetTime, 2000);
        const hash = captureCurrentFrameDHash(video, ctx);
        if (hash) {
          hashes.push(hash);
        }
      }

      if (hashes.length === 0 && hasFrameData) {
        const fallbackHash = captureCurrentFrameDHash(video, ctx);
        if (fallbackHash) {
          hashes.push(fallbackHash);
        }
      }

      return {
        durationSec: Math.round(finiteDuration * 100) / 100,
        perceptualHashes: hashes,
      };
    }

    // Fallback when container duration remains non-finite (e.g. unindexed WebM stream)
    const hashes: string[] = [];
    if (fallbackDuration > 0) {
      const maxSeekTime = Math.max(0, fallbackDuration - 0.05);
      for (const fraction of DHASH_SAMPLE_FRACTIONS) {
        const targetTime = Math.min(maxSeekTime, Math.max(0, fallbackDuration * fraction));
        await seekVideoTo(video, targetTime, 1500);
        const hash = captureCurrentFrameDHash(video, ctx);
        if (hash) {
          hashes.push(hash);
        }
      }
    }

    if (hashes.length === 0 && hasFrameData) {
      const singleHash = captureCurrentFrameDHash(video, ctx);
      if (singleHash) {
        hashes.push(singleHash);
      }
    }

    return {
      durationSec: Math.round(fallbackDuration * 100) / 100,
      perceptualHashes: hashes,
    };
  } finally {
    video.pause();
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(objectUrl);
  }
}
