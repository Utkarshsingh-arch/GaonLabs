import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { promisify } from 'node:util';
import { prisma } from '../../shared/database/prisma';
import {
  CaptureChallengeDTO,
  VideoCaptureSource,
  VideoGenuinenessVerdict,
  VideoVerificationReportDTO,
  VideoVerificationSignalDTO,
} from './kaushal.contracts';

const execFileAsync = promisify(execFile);

export const CHALLENGE_TTL_MS = 15 * 60 * 1000;
export const PERCEPTUAL_HAMMING_THRESHOLD = 10;
export const MAX_64BIT_HAMMING_DISTANCE = 64;

const HEX_PATTERN = /^[0-9a-f]+$/;
const NIBBLE_POPCOUNT = [0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4] as const;
const EDITING_SOFTWARE_PATTERN =
  /handbrake|capcut|inshot|kinemaster|filmora|premiere|davinci|avidemux|shotcut|openshot/i;

const SIGNAL_PENALTIES: Record<string, number> = {
  CROSS_WORKER_EXACT_DUPLICATE: 80,
  CROSS_WORKER_PERCEPTUAL_MATCH: 70,
  EDITING_SOFTWARE_DETECTED: 45,
  INVALID_OR_EXPIRED_CHALLENGE: 35,
  STALE_CREATION_TIME: 30,
  STALE_CAPTURE_TIMESTAMP: 30,
  FILE_UPLOAD_LOWER_ASSURANCE: 25,
  NO_VIDEO_STREAM: 25,
  MISSING_PERCEPTUAL_FINGERPRINT: 20,
  VIDEO_TOO_SHORT: 15,
};

interface ChallengeTokenPayload {
  challengeCode: string;
  workerProfileId: string;
  issuedAtMs: number;
  expiresAtMs: number;
}

export interface ChallengeVerificationResult {
  valid: boolean;
  challengeCode?: string;
  issuedAtMs?: number;
  expiresAtMs?: number;
  reason?:
    | 'MISSING_TOKEN'
    | 'MALFORMED_TOKEN'
    | 'INVALID_SIGNATURE'
    | 'WORKER_MISMATCH'
    | 'CODE_MISMATCH'
    | 'EXPIRED';
}

export interface FfprobeRawOutput {
  format?: {
    duration?: string | number;
    tags?: Record<string, unknown>;
  };
  streams?: Array<{
    codec_type?: string;
    duration?: string | number;
    tags?: Record<string, unknown>;
  }>;
}

export interface VideoMetadataInspectionResult {
  inspected: boolean;
  reason?: string;
  metadataFlags: string[];
  signals: VideoVerificationSignalDTO[];
  durationSec?: number;
  encoder?: string;
  creationTime?: string;
}

export interface VerifyVideoProofInput {
  workerProfileId: string;
  sha256Hash: string;
  perceptualHashes?: string[];
  captureSource: VideoCaptureSource;
  challengeCode?: string;
  challengeToken?: string;
  durationSec?: number;
  capturedAt?: string;
  fileUrlOrPath?: string;
  excludeAssetId?: string;
}

function normalizeHexHash(value: string): string {
  return value.trim().toLowerCase().replace(/^0x/, '');
}

/** Computes bitwise Hamming distance between two equal-length hex dHash strings (default 64-bit). */
export function computeHammingDistance(hashA: string, hashB: string): number {
  const normA = normalizeHexHash(hashA);
  const normB = normalizeHexHash(hashB);

  if (
    !normA ||
    !normB ||
    normA.length !== normB.length ||
    !HEX_PATTERN.test(normA) ||
    !HEX_PATTERN.test(normB)
  ) {
    return MAX_64BIT_HAMMING_DISTANCE;
  }

  let distance = 0;
  for (let i = 0; i < normA.length; i += 1) {
    const xor = parseInt(normA[i], 16) ^ parseInt(normB[i], 16);
    distance += NIBBLE_POPCOUNT[xor];
  }
  return distance;
}

/** Computes average minimum frame-to-frame Hamming distance across 5-frame perceptual hash vectors. */
export function comparePerceptualVectors(vecA: string[], vecB: string[]): number {
  const cleanA = vecA.filter((h) => typeof h === 'string' && h.trim().length > 0);
  const cleanB = vecB.filter((h) => typeof h === 'string' && h.trim().length > 0);

  if (cleanA.length === 0 || cleanB.length === 0) {
    return MAX_64BIT_HAMMING_DISTANCE;
  }

  let totalMinDistance = 0;
  for (const frameA of cleanA) {
    let minFrameDist = MAX_64BIT_HAMMING_DISTANCE;
    for (const frameB of cleanB) {
      const dist = computeHammingDistance(frameA, frameB);
      if (dist < minFrameDist) {
        minFrameDist = dist;
      }
      if (minFrameDist === 0) break;
    }
    totalMinDistance += minFrameDist;
  }

  return Math.round((totalMinDistance / cleanA.length) * 100) / 100;
}

function collectTagValues(tags: Record<string, unknown> | undefined): Record<string, string> {
  if (!tags || typeof tags !== 'object') return {};
  const result: Record<string, string> = {};
  for (const [key, val] of Object.entries(tags)) {
    if (typeof val === 'string' && val.trim()) {
      result[key.toLowerCase()] = val.trim();
    }
  }
  return result;
}

/** Evaluates parsed ffprobe JSON metadata for editing muxers and stale creation timestamps. */
export function analyzeFfprobeMetadata(
  raw: FfprobeRawOutput,
  options?: {
    referenceTimestampMs?: number;
    challengeIssuedAtMs?: number;
  }
): VideoMetadataInspectionResult {
  const streams = Array.isArray(raw.streams) ? raw.streams : [];
  const formatTags = collectTagValues(raw.format?.tags);
  const allTagMaps = [formatTags, ...streams.map((s) => collectTagValues(s.tags))];

  const metadataFlags: string[] = [];
  const signals: VideoVerificationSignalDTO[] = [];

  if (streams.length > 0 && !streams.some((s) => s.codec_type === 'video')) {
    metadataFlags.push('NO_VIDEO_STREAM');
    signals.push({
      code: 'NO_VIDEO_STREAM',
      severity: 'WARN',
      message: 'Container metadata does not report a video track.',
    });
  }

  let detectedEncoder: string | undefined;
  for (const tagMap of allTagMaps) {
    for (const key of ['encoder', 'muxer', 'writing_library', 'handler_name', 'software', 'major_brand']) {
      const val = tagMap[key];
      if (val && EDITING_SOFTWARE_PATTERN.test(val)) {
        detectedEncoder = val;
        break;
      }
    }
    if (detectedEncoder) break;
  }

  if (detectedEncoder) {
    metadataFlags.push('EDITING_SOFTWARE_DETECTED');
    signals.push({
      code: 'EDITING_SOFTWARE_DETECTED',
      severity: 'FLAG',
      message: `Container metadata indicates post-processing editor (${detectedEncoder}).`,
    });
  }

  const creationTimeStr =
    formatTags.creation_time ??
    allTagMaps.map((m) => m.creation_time).find((v): v is string => Boolean(v));

  if (creationTimeStr) {
    const parsedMs = Date.parse(creationTimeStr);
    if (!Number.isNaN(parsedMs)) {
      const referenceMs = options?.referenceTimestampMs ?? Date.now();
      const staleThresholdMs =
        options?.challengeIssuedAtMs !== undefined
          ? options.challengeIssuedAtMs - 5 * 60 * 1000
          : referenceMs - 24 * 60 * 60 * 1000;

      if (parsedMs < staleThresholdMs) {
        metadataFlags.push('STALE_CREATION_TIME');
        signals.push({
          code: 'STALE_CREATION_TIME',
          severity: 'WARN',
          message: `Container creation_time (${creationTimeStr}) predates the verification capture window.`,
        });
      }
    }
  }

  const rawDuration = raw.format?.duration ?? streams.find((s) => s.codec_type === 'video')?.duration;
  const durationSec =
    rawDuration !== undefined && !Number.isNaN(Number(rawDuration)) ? Number(rawDuration) : undefined;

  if (metadataFlags.length === 0) {
    metadataFlags.push('METADATA_CLEAN');
    signals.push({
      code: 'METADATA_CLEAN',
      severity: 'INFO',
      message: 'Container metadata check found no editing muxers or stale timestamps.',
    });
  }

  return {
    inspected: true,
    metadataFlags,
    signals,
    durationSec,
    encoder: detectedEncoder,
    creationTime: creationTimeStr,
  };
}

function unavailableProbeResult(): VideoMetadataInspectionResult {
  return {
    inspected: false,
    reason: 'FFPROBE_UNAVAILABLE',
    metadataFlags: ['FFPROBE_UNAVAILABLE'],
    signals: [
      {
        code: 'FFPROBE_UNAVAILABLE',
        severity: 'INFO',
        message: 'Container metadata probe skipped (ffprobe unavailable or input not locally readable).',
      },
    ],
  };
}

/** Runs optional ffprobe container inspection, gracefully skipping when ffprobe or local media is unavailable. */
export async function inspectVideoMetadataWithFfprobe(
  fileUrlOrPath?: string,
  options?: {
    referenceTimestampMs?: number;
    challengeIssuedAtMs?: number;
  }
): Promise<VideoMetadataInspectionResult> {
  const target = fileUrlOrPath?.trim();
  if (!target) {
    return unavailableProbeResult();
  }

  const isRemoteHttp = target.startsWith('http://') || target.startsWith('https://');
  const isRelativeApi = target.startsWith('/api/');
  if (isRelativeApi || (isRemoteHttp && process.env.KAUSHAL_FFPROBE_REMOTE !== 'true')) {
    return unavailableProbeResult();
  }

  if (!isRemoteHttp && !fs.existsSync(target)) {
    return unavailableProbeResult();
  }

  try {
    const { stdout } = await execFileAsync(
      'ffprobe',
      ['-v', 'quiet', '-print_format', 'json', '-show_format', '-show_streams', target],
      { timeout: 3000 }
    );
    const parsed = JSON.parse(stdout) as FfprobeRawOutput;
    return analyzeFfprobeMetadata(parsed, options);
  } catch {
    return unavailableProbeResult();
  }
}

function extractOwnerWorkerId(row: {
  attempt?: { workerProfileId: string } | null;
  skillClaim?: { workerProfileId: string } | null;
}): string | undefined {
  return row.skillClaim?.workerProfileId ?? row.attempt?.workerProfileId;
}

function parseStoredHashes(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
}

export class KaushalVideoVerificationService {
  private readonly fallbackSecret: string;

  constructor() {
    this.fallbackSecret = crypto.randomBytes(32).toString('hex');
  }

  private getSigningSecret(): string {
    return (
      process.env.KAUSHAL_VIDEO_CHALLENGE_SECRET?.trim() ||
      process.env.KAUSHAL_STORAGE_SIGNING_SECRET?.trim() ||
      process.env.JWT_SECRET?.trim() ||
      this.fallbackSecret
    );
  }

  private signPayload(encodedPayload: string): string {
    return crypto
      .createHmac('sha256', this.getSigningSecret())
      .update(encodedPayload)
      .digest('base64url');
  }

  /** Issues a short-lived HMAC-signed GL-XXXX live capture challenge bound to a worker profile. */
  issueCaptureChallenge(workerProfileId: string): CaptureChallengeDTO {
    const issuedAtMs = Date.now();
    const expiresAtMs = issuedAtMs + CHALLENGE_TTL_MS;
    const challengeCode = `GL-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const payload: ChallengeTokenPayload = {
      challengeCode,
      workerProfileId,
      issuedAtMs,
      expiresAtMs,
    };

    const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const signature = this.signPayload(encoded);

    return {
      challengeCode,
      challengeToken: `${encoded}.${signature}`,
      workerProfileId,
      issuedAt: new Date(issuedAtMs).toISOString(),
      expiresAt: new Date(expiresAtMs).toISOString(),
    };
  }

  /** Validates an HMAC-signed challenge token against worker binding, optional code, and expiry. */
  verifyChallengeToken(
    token: string,
    workerProfileId: string,
    expectedCode?: string
  ): ChallengeVerificationResult {
    const trimmed = token?.trim();
    if (!trimmed) {
      return { valid: false, reason: 'MISSING_TOKEN' };
    }

    const parts = trimmed.split('.');
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      return { valid: false, reason: 'MALFORMED_TOKEN' };
    }

    const [encoded, sig] = parts;
    const expectedSig = this.signPayload(encoded);
    if (
      sig.length !== expectedSig.length ||
      !crypto.timingSafeEqual(Buffer.from(sig, 'utf8'), Buffer.from(expectedSig, 'utf8'))
    ) {
      return { valid: false, reason: 'INVALID_SIGNATURE' };
    }

    let parsed: ChallengeTokenPayload;
    try {
      const candidate = JSON.parse(
        Buffer.from(encoded, 'base64url').toString('utf8')
      ) as Partial<ChallengeTokenPayload>;
      if (
        typeof candidate.challengeCode !== 'string' ||
        typeof candidate.workerProfileId !== 'string' ||
        typeof candidate.issuedAtMs !== 'number' ||
        typeof candidate.expiresAtMs !== 'number'
      ) {
        return { valid: false, reason: 'MALFORMED_TOKEN' };
      }
      parsed = candidate as ChallengeTokenPayload;
    } catch {
      return { valid: false, reason: 'MALFORMED_TOKEN' };
    }

    if (parsed.workerProfileId !== workerProfileId) {
      return {
        valid: false,
        challengeCode: parsed.challengeCode,
        issuedAtMs: parsed.issuedAtMs,
        expiresAtMs: parsed.expiresAtMs,
        reason: 'WORKER_MISMATCH',
      };
    }

    if (
      expectedCode &&
      parsed.challengeCode.toUpperCase() !== expectedCode.trim().toUpperCase()
    ) {
      return {
        valid: false,
        challengeCode: parsed.challengeCode,
        issuedAtMs: parsed.issuedAtMs,
        expiresAtMs: parsed.expiresAtMs,
        reason: 'CODE_MISMATCH',
      };
    }

    if (parsed.expiresAtMs <= Date.now()) {
      return {
        valid: false,
        challengeCode: parsed.challengeCode,
        issuedAtMs: parsed.issuedAtMs,
        expiresAtMs: parsed.expiresAtMs,
        reason: 'EXPIRED',
      };
    }

    return {
      valid: true,
      challengeCode: parsed.challengeCode,
      issuedAtMs: parsed.issuedAtMs,
      expiresAtMs: parsed.expiresAtMs,
    };
  }

  /** Runs the 5-layer video genuineness pipeline and returns a structured verification report. */
  async verifyVideoProof(input: VerifyVideoProofInput): Promise<VideoVerificationReportDTO> {
    const signals: VideoVerificationSignalDTO[] = [];
    const metadataFlags: string[] = [];

    // Layer 1: Live Capture + Signed Challenge
    let challengeMatched = false;
    let challengeCode = input.challengeCode?.trim() || (input.captureSource === 'FILE_UPLOAD' ? 'FILE_UPLOAD' : 'UNVERIFIED');
    let challengeIssuedAtMs: number | undefined;

    if (input.captureSource === 'LIVE_CAMERA') {
      const challengeCheck = this.verifyChallengeToken(
        input.challengeToken ?? '',
        input.workerProfileId,
        input.challengeCode
      );
      if (challengeCheck.valid && challengeCheck.challengeCode) {
        challengeMatched = true;
        challengeCode = challengeCheck.challengeCode;
        challengeIssuedAtMs = challengeCheck.issuedAtMs;
        signals.push({
          code: 'LIVE_CHALLENGE_VERIFIED',
          severity: 'INFO',
          message: `Live camera capture matched signed session challenge ${challengeCode}.`,
        });
      } else {
        if (challengeCheck.challengeCode) {
          challengeCode = challengeCheck.challengeCode;
        }
        signals.push({
          code: 'INVALID_OR_EXPIRED_CHALLENGE',
          severity: 'WARN',
          message: `Live capture challenge validation failed (${challengeCheck.reason ?? 'UNKNOWN'}); routed to Trade Assessor review.`,
        });
      }
    } else {
      signals.push({
        code: 'FILE_UPLOAD_LOWER_ASSURANCE',
        severity: 'WARN',
        message: 'Pre-recorded gallery file upload lacks live session challenge verification; requires Trade Assessor review.',
      });
    }

    // Layer 2: Cross-Worker Exact SHA-256 Duplicate Check
    const shaMatches = await prisma.evidenceAsset.findMany({
      where: { sha256Hash: input.sha256Hash },
      include: { attempt: true, skillClaim: true },
    });
    const exactDuplicate = shaMatches.find((row) => {
      if (row.id === input.excludeAssetId) return false;
      const ownerId = extractOwnerWorkerId(row);
      return Boolean(ownerId && ownerId !== input.workerProfileId);
    });

    let exactDuplicateOfAssetId: string | undefined;
    if (exactDuplicate) {
      exactDuplicateOfAssetId = exactDuplicate.id;
      signals.push({
        code: 'CROSS_WORKER_EXACT_DUPLICATE',
        severity: 'FLAG',
        message: `Exact SHA-256 byte match found against another worker's evidence asset (${exactDuplicate.id}).`,
      });
    } else {
      signals.push({
        code: 'SHA256_UNIQUE',
        severity: 'INFO',
        message: 'No exact byte-for-byte duplicate found across other workers.',
      });
    }

    // Layer 3: Cross-Worker Perceptual dHash Comparison
    const candidateHashes = parseStoredHashes(input.perceptualHashes);
    let perceptualMatchAssetId: string | undefined;
    let perceptualHammingDistance: number | undefined;

    if (candidateHashes.length > 0) {
      const videoAssets = await prisma.evidenceAsset.findMany({
        where: { mediaType: 'VIDEO' },
        include: { attempt: true, skillClaim: true },
        orderBy: { createdAt: 'desc' },
        take: 500,
      });

      let bestMatchId: string | undefined;
      let bestDistance = MAX_64BIT_HAMMING_DISTANCE;

      for (const row of videoAssets) {
        if (row.id === input.excludeAssetId) continue;
        const ownerId = extractOwnerWorkerId(row);
        if (!ownerId || ownerId === input.workerProfileId) continue;

        const storedHashes = parseStoredHashes(row.perceptualHashes);
        if (storedHashes.length === 0) continue;

        const avgDistance = comparePerceptualVectors(candidateHashes, storedHashes);
        if (avgDistance < bestDistance) {
          bestDistance = avgDistance;
          bestMatchId = row.id;
        }
      }

      if (bestMatchId && bestDistance <= PERCEPTUAL_HAMMING_THRESHOLD) {
        perceptualMatchAssetId = bestMatchId;
        perceptualHammingDistance = bestDistance;
        signals.push({
          code: 'CROSS_WORKER_PERCEPTUAL_MATCH',
          severity: 'FLAG',
          message: `Perceptual dHash frame match (avg Hamming distance ${bestDistance} <= ${PERCEPTUAL_HAMMING_THRESHOLD} bits) detected against another worker's video (${bestMatchId}).`,
        });
      } else {
        signals.push({
          code: 'PERCEPTUAL_FINGERPRINT_UNIQUE',
          severity: 'INFO',
          message: 'Perceptual frame fingerprint did not match any other worker video.',
        });
      }
    } else {
      signals.push({
        code: 'MISSING_PERCEPTUAL_FINGERPRINT',
        severity: 'WARN',
        message: 'No perceptual frame hashes supplied; cross-worker visual similarity could not be verified.',
      });
    }

    // Layer 4: Container Metadata & Timestamp Forensics
    if (input.capturedAt && challengeIssuedAtMs !== undefined && input.captureSource === 'LIVE_CAMERA') {
      const capturedMs = Date.parse(input.capturedAt);
      if (!Number.isNaN(capturedMs) && capturedMs < challengeIssuedAtMs - 5 * 60 * 1000) {
        metadataFlags.push('STALE_CAPTURE_TIMESTAMP');
        signals.push({
          code: 'STALE_CAPTURE_TIMESTAMP',
          severity: 'WARN',
          message: `Client capture timestamp (${input.capturedAt}) predates the issued challenge window.`,
        });
      }
    }

    if (input.durationSec !== undefined && input.durationSec < 3) {
      metadataFlags.push('VIDEO_TOO_SHORT');
      signals.push({
        code: 'VIDEO_TOO_SHORT',
        severity: 'WARN',
        message: `Clip duration (${input.durationSec.toFixed(1)}s) is under 3 seconds and may not demonstrate the skill.`,
      });
    }

    const probeResult = await inspectVideoMetadataWithFfprobe(input.fileUrlOrPath, {
      challengeIssuedAtMs,
    });
    for (const flag of probeResult.metadataFlags) {
      if (!metadataFlags.includes(flag)) {
        metadataFlags.push(flag);
      }
    }
    signals.push(...probeResult.signals);

    // Layer 5: AI Challenge & Task Continuity Boundary
    signals.push({
      code: 'AI_CONTINUITY_DEFERRED_TO_ASSESSOR',
      severity: 'INFO',
      message: 'Final craft workmanship and spoken/visual challenge inspection remain with the human Trade Assessor.',
    });

    // Aggregate Score & Verdict
    let rawScore = 100;
    for (const signal of signals) {
      rawScore -= SIGNAL_PENALTIES[signal.code] ?? 0;
    }
    const score = Math.max(0, Math.min(100, Math.round(rawScore)));

    const hasFlag = signals.some((s) => s.severity === 'FLAG');
    const hasWarn = signals.some((s) => s.severity === 'WARN');

    let verdict: VideoGenuinenessVerdict;
    if (hasFlag) {
      verdict = 'FLAGGED_DUPLICATE_OR_SYNTHETIC';
    } else if (hasWarn || score < 80 || !challengeMatched || input.captureSource !== 'LIVE_CAMERA') {
      verdict = 'NEEDS_ASSESSOR_REVIEW';
    } else {
      verdict = 'HIGH_CONFIDENCE_ORIGINAL';
    }

    return {
      verdict,
      score,
      captureSource: input.captureSource,
      challengeCode,
      challengeMatched,
      exactDuplicateOfAssetId,
      perceptualMatchAssetId,
      perceptualHammingDistance,
      metadataFlags,
      signals,
      verifiedAt: new Date().toISOString(),
    };
  }
}

export const kaushalVideoVerificationService = new KaushalVideoVerificationService();

export const issueCaptureChallenge = (workerProfileId: string): CaptureChallengeDTO =>
  kaushalVideoVerificationService.issueCaptureChallenge(workerProfileId);

export const verifyChallengeToken = (
  token: string,
  workerProfileId: string,
  expectedCode?: string
): ChallengeVerificationResult =>
  kaushalVideoVerificationService.verifyChallengeToken(token, workerProfileId, expectedCode);

export const verifyVideoProof = (
  input: VerifyVideoProofInput
): Promise<VideoVerificationReportDTO> => kaushalVideoVerificationService.verifyVideoProof(input);
