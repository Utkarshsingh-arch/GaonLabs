import crypto from 'node:crypto';
import { logger } from '../../shared/utils/logger';
import { SignedStorageUrlResult } from './kaushal.contracts';

export const KAUSHAL_EVIDENCE_BUCKET = 'kaushal-evidence' as const;
const DEFAULT_UPLOAD_TTL_SEC = 900;
const DEFAULT_PLAYBACK_TTL_SEC = 3600;

interface LocalSignTokenPayload {
  op: 'upload' | 'playback';
  bucket: string;
  key: string;
  exp: number;
}

export class KaushalStorageService {
  private readonly fallbackSecret: string;

  constructor() {
    this.fallbackSecret =
      process.env.KAUSHAL_STORAGE_SIGNING_SECRET?.trim() ||
      crypto.randomBytes(32).toString('hex');
  }

  private getSupabaseConfig(): { url: string; secretKey: string } | null {
    const rawUrl = (process.env.SUPABASE_URL || '').trim().replace(/\/$/, '');
    const secretKey = (
      process.env.SUPABASE_SECRET_KEY ||
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      ''
    ).trim();

    if (!rawUrl || !secretKey) {
      return null;
    }
    return { url: rawUrl, secretKey };
  }

  private signLocalToken(payload: LocalSignTokenPayload): string {
    const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const sig = crypto
      .createHmac('sha256', this.fallbackSecret)
      .update(encoded)
      .digest('base64url');
    return `${encoded}.${sig}`;
  }

  verifyLocalToken(token: string, expectedOp: 'upload' | 'playback', key: string): boolean {
    const parts = token.split('.');
    if (parts.length !== 2) return false;
    const [encoded, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', this.fallbackSecret)
      .update(encoded)
      .digest('base64url');

    if (sig.length !== expectedSig.length) return false;
    if (!crypto.timingSafeEqual(Buffer.from(sig, 'utf8'), Buffer.from(expectedSig, 'utf8'))) {
      return false;
    }

    try {
      const parsed = JSON.parse(
        Buffer.from(encoded, 'base64url').toString('utf8')
      ) as LocalSignTokenPayload;
      return (
        parsed.op === expectedOp &&
        parsed.bucket === KAUSHAL_EVIDENCE_BUCKET &&
        parsed.key === key &&
        parsed.exp > Date.now()
      );
    } catch {
      return false;
    }
  }

  private buildLocalSignedUrl(
    op: 'upload' | 'playback',
    storageKey: string,
    expiresInSeconds: number
  ): SignedStorageUrlResult {
    const exp = Date.now() + expiresInSeconds * 1000;
    const token = this.signLocalToken({
      op,
      bucket: KAUSHAL_EVIDENCE_BUCKET,
      key: storageKey,
      exp,
    });
    const encodedKey = encodeURIComponent(storageKey);
    const signedUrl = `/api/v1/kaushal/storage/local/${op}?bucket=${KAUSHAL_EVIDENCE_BUCKET}&key=${encodedKey}&expires=${exp}&token=${encodeURIComponent(token)}`;

    return {
      signedUrl,
      bucket: KAUSHAL_EVIDENCE_BUCKET,
      storageKey,
      expiresAt: new Date(exp).toISOString(),
      provider: 'LOCAL_DEMO_FALLBACK',
      token,
    };
  }

  private resolveSupabaseUrl(baseUrl: string, returnedPath: string): string {
    if (returnedPath.startsWith('http://') || returnedPath.startsWith('https://')) {
      return returnedPath;
    }
    const cleanPath = returnedPath.startsWith('/storage/v1')
      ? returnedPath
      : `/storage/v1${returnedPath.startsWith('/') ? '' : '/'}${returnedPath}`;
    return `${baseUrl}${cleanPath}`;
  }

  /** Generates a signed upload URL for the private `kaushal-evidence` bucket, falling back locally if unprovisioned. */
  async createSignedUploadUrl(params: {
    storageKey: string;
    mimeType?: string;
    expiresInSeconds?: number;
  }): Promise<SignedStorageUrlResult> {
    const ttl = params.expiresInSeconds ?? DEFAULT_UPLOAD_TTL_SEC;
    const cleanKey = params.storageKey.replace(/^\/+/, '');
    const config = this.getSupabaseConfig();

    if (!config) {
      return this.buildLocalSignedUrl('upload', cleanKey, ttl);
    }

    try {
      const endpoint = `${config.url}/storage/v1/object/upload/sign/${KAUSHAL_EVIDENCE_BUCKET}/${cleanKey}`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          apikey: config.secretKey,
          Authorization: `Bearer ${config.secretKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ upsert: true }),
      });

      if (!response.ok) {
        const errBody = await response.text();
        logger.warn(
          `[KaushalStorageService] Supabase signed upload URL failed (${response.status}); using local fallback: ${errBody.slice(0, 180)}`
        );
        return this.buildLocalSignedUrl('upload', cleanKey, ttl);
      }

      const data = (await response.json()) as { url?: string; token?: string };
      if (!data.url) {
        return this.buildLocalSignedUrl('upload', cleanKey, ttl);
      }

      return {
        signedUrl: this.resolveSupabaseUrl(config.url, data.url),
        bucket: KAUSHAL_EVIDENCE_BUCKET,
        storageKey: cleanKey,
        expiresAt: new Date(Date.now() + ttl * 1000).toISOString(),
        provider: 'SUPABASE_STORAGE',
        token: data.token,
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      logger.warn(`[KaushalStorageService] Storage upload sign fallback due to error: ${message}`);
      return this.buildLocalSignedUrl('upload', cleanKey, ttl);
    }
  }

  /** Generates a signed playback URL for an evidence asset in `kaushal-evidence`. */
  async createSignedPlaybackUrl(params: {
    storageKey: string;
    expiresInSeconds?: number;
  }): Promise<SignedStorageUrlResult> {
    const ttl = params.expiresInSeconds ?? DEFAULT_PLAYBACK_TTL_SEC;
    const cleanKey = params.storageKey.replace(/^\/+/, '');
    const config = this.getSupabaseConfig();

    if (!config) {
      return this.buildLocalSignedUrl('playback', cleanKey, ttl);
    }

    try {
      const endpoint = `${config.url}/storage/v1/object/sign/${KAUSHAL_EVIDENCE_BUCKET}/${cleanKey}`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          apikey: config.secretKey,
          Authorization: `Bearer ${config.secretKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ expiresIn: ttl }),
      });

      if (!response.ok) {
        const errBody = await response.text();
        logger.warn(
          `[KaushalStorageService] Supabase signed playback URL failed (${response.status}); using local fallback: ${errBody.slice(0, 180)}`
        );
        return this.buildLocalSignedUrl('playback', cleanKey, ttl);
      }

      const data = (await response.json()) as { signedURL?: string; signedUrl?: string };
      const signedPath = data.signedURL || data.signedUrl;
      if (!signedPath) {
        return this.buildLocalSignedUrl('playback', cleanKey, ttl);
      }

      return {
        signedUrl: this.resolveSupabaseUrl(config.url, signedPath),
        bucket: KAUSHAL_EVIDENCE_BUCKET,
        storageKey: cleanKey,
        expiresAt: new Date(Date.now() + ttl * 1000).toISOString(),
        provider: 'SUPABASE_STORAGE',
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      logger.warn(`[KaushalStorageService] Storage playback sign fallback due to error: ${message}`);
      return this.buildLocalSignedUrl('playback', cleanKey, ttl);
    }
  }
}

export const kaushalStorageService = new KaushalStorageService();
