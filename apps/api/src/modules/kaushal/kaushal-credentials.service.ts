import crypto from 'node:crypto';
import { logger } from '../../shared/utils/logger';
import {
  CredentialStatus,
  KaushalCredentialVerificationResult,
  KaushalSignedCredentialPayload,
  ProvenanceState,
  SignedCredentialArtifact,
} from './kaushal.contracts';

export const KAUSHAL_PILOT_ISSUER = 'GaonLab Kaushal Pilot' as const;
export const KAUSHAL_ACCREDITATION_STATUS = 'NON_ACCREDITED_PILOT' as const;
export const KAUSHAL_ISSUER_NOTICE =
  'Non-accredited pilot credential issued by GaonLab Kaushal Pilot; not a government NCVET/NSDC statutory certificate.' as const;

interface Ed25519KeyPair {
  privateKey: crypto.KeyObject;
  publicKey: crypto.KeyObject;
  publicKeyPem: string;
}

/** Deterministic canonical JSON serialization with sorted object keys at every depth. */
export function canonicalizeJson(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalizeJson(item)).join(',')}]`;
  }
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => a.localeCompare(b));
  const serializedEntries = entries.map(
    ([key, val]) => `${JSON.stringify(key)}:${canonicalizeJson(val)}`
  );
  return `{${serializedEntries.join(',')}}`;
}

/** Computes SHA-256 hex digest of the canonical JSON representation. */
export function computePayloadHash(payload: unknown): string {
  return crypto.createHash('sha256').update(canonicalizeJson(payload), 'utf8').digest('hex');
}

function parseEd25519PrivateKey(rawKey: string): crypto.KeyObject {
  const normalized = rawKey.replace(/\\n/g, '\n').trim();
  if (normalized.includes('BEGIN')) {
    return crypto.createPrivateKey({ key: normalized, format: 'pem' });
  }
  return crypto.createPrivateKey({
    key: Buffer.from(normalized, 'base64'),
    format: 'der',
    type: 'pkcs8',
  });
}

function parseEd25519PublicKey(rawKey: string): crypto.KeyObject {
  const normalized = rawKey.replace(/\\n/g, '\n').trim();
  if (normalized.includes('BEGIN')) {
    return crypto.createPublicKey({ key: normalized, format: 'pem' });
  }
  return crypto.createPublicKey({
    key: Buffer.from(normalized, 'base64'),
    format: 'der',
    type: 'spki',
  });
}

export interface SignCredentialInput {
  credentialCode: string;
  workerProfileId: string;
  workerDisplayName: string;
  tradeCode: string;
  tradeName: string;
  skillCode: string;
  skillTitle: string;
  provenanceState?: ProvenanceState;
  assessorDecisionId?: string;
  attemptId?: string;
  issuedAt?: string;
  expiresAt?: string;
}

export interface VerifyCredentialInput {
  credentialCode?: string;
  payload: unknown;
  payloadHash: string;
  signature: string;
  status: CredentialStatus;
  expiresAt?: Date | string | null;
  revokedAt?: Date | string | null;
  revocationReason?: string | null;
  publicKeyPem?: string;
}

export class KaushalCredentialsService {
  private cachedKeyPair: Ed25519KeyPair | null = null;
  private lastEnvPrivateKey: string | undefined;

  private getKeyPair(): Ed25519KeyPair {
    const envPrivateKey = process.env.KAUSHAL_ISSUER_PRIVATE_KEY?.trim() || undefined;
    if (this.cachedKeyPair && this.lastEnvPrivateKey === envPrivateKey) {
      return this.cachedKeyPair;
    }

    if (envPrivateKey) {
      const privateKey = parseEd25519PrivateKey(envPrivateKey);
      const envPublicKey = process.env.KAUSHAL_ISSUER_PUBLIC_KEY?.trim();
      const publicKey = envPublicKey
        ? parseEd25519PublicKey(envPublicKey)
        : crypto.createPublicKey(privateKey);
      const publicKeyPem = publicKey.export({ format: 'pem', type: 'spki' }).toString();

      this.cachedKeyPair = { privateKey, publicKey, publicKeyPem };
      this.lastEnvPrivateKey = envPrivateKey;
      return this.cachedKeyPair;
    }

    const generated = crypto.generateKeyPairSync('ed25519');
    const publicKeyPem = generated.publicKey.export({ format: 'pem', type: 'spki' }).toString();
    logger.warn(
      '[KaushalCredentialsService] KAUSHAL_ISSUER_PRIVATE_KEY not set; generated process-scoped Ed25519 keypair for GaonLab Kaushal Pilot.'
    );

    this.cachedKeyPair = {
      privateKey: generated.privateKey,
      publicKey: generated.publicKey,
      publicKeyPem,
    };
    this.lastEnvPrivateKey = undefined;
    return this.cachedKeyPair;
  }

  getPublicKeyPem(): string {
    return this.getKeyPair().publicKeyPem;
  }

  /** Signs a Kaushal vocational credential payload using Ed25519. */
  signCredential(input: SignCredentialInput): SignedCredentialArtifact {
    const { privateKey, publicKeyPem } = this.getKeyPair();
    const issuedAt = input.issuedAt ?? new Date().toISOString();

    const payload: KaushalSignedCredentialPayload = {
      schemaVersion: '1.0',
      credentialCode: input.credentialCode,
      workerProfileId: input.workerProfileId,
      workerDisplayName: input.workerDisplayName,
      tradeCode: input.tradeCode,
      tradeName: input.tradeName,
      skillCode: input.skillCode,
      skillTitle: input.skillTitle,
      provenanceState: input.provenanceState ?? 'ASSESSOR_VERIFIED',
      assessorDecisionId: input.assessorDecisionId,
      attemptId: input.attemptId,
      issuer: KAUSHAL_PILOT_ISSUER,
      accreditationStatus: KAUSHAL_ACCREDITATION_STATUS,
      isGovernmentAccredited: false,
      issuerNotice: KAUSHAL_ISSUER_NOTICE,
      issuedAt,
      expiresAt: input.expiresAt,
    };

    const canonicalBytes = Buffer.from(canonicalizeJson(payload), 'utf8');
    const payloadHash = crypto.createHash('sha256').update(canonicalBytes).digest('hex');
    const signature = crypto.sign(null, canonicalBytes, privateKey).toString('base64url');

    return {
      payload,
      payloadHash,
      signature,
      algorithm: 'Ed25519',
      publicKeyPem,
      issuer: KAUSHAL_PILOT_ISSUER,
      accreditationStatus: KAUSHAL_ACCREDITATION_STATUS,
      isGovernmentAccredited: false,
    };
  }

  /** Verifies payload integrity, Ed25519 signature, revocation, and expiry. */
  verifyCredential(input: VerifyCredentialInput): KaushalCredentialVerificationResult {
    const verifiedAt = new Date().toISOString();
    const rawPayload = (input.payload && typeof input.payload === 'object'
      ? input.payload
      : {}) as Partial<KaushalSignedCredentialPayload>;

    const credentialCode = input.credentialCode || rawPayload.credentialCode || 'UNKNOWN';
    const baseFields = {
      found: true as const,
      credentialCode,
      status: input.status,
      provenanceState: rawPayload.provenanceState ?? ('ASSESSOR_VERIFIED' as ProvenanceState),
      holderDisplayName: rawPayload.workerDisplayName ?? 'Unknown Holder',
      tradeCode: rawPayload.tradeCode ?? 'UNKNOWN',
      tradeName: rawPayload.tradeName ?? rawPayload.tradeCode ?? 'Unknown Trade',
      skillCode: rawPayload.skillCode ?? 'UNKNOWN',
      skillTitle: rawPayload.skillTitle ?? rawPayload.skillCode ?? 'Unknown Skill',
      issuedAt: rawPayload.issuedAt ?? verifiedAt,
      expiresAt: input.expiresAt ? new Date(input.expiresAt).toISOString() : rawPayload.expiresAt,
      revokedAt: input.revokedAt ? new Date(input.revokedAt).toISOString() : undefined,
      revocationReason: input.revocationReason ?? undefined,
      verifiedAt,
      issuer: rawPayload.issuer ?? KAUSHAL_PILOT_ISSUER,
      accreditationStatus: rawPayload.accreditationStatus ?? KAUSHAL_ACCREDITATION_STATUS,
      isGovernmentAccredited: false as const,
      issuerNotice: rawPayload.issuerNotice ?? KAUSHAL_ISSUER_NOTICE,
    };

    // 1. Check canonical payload hash
    const expectedHash = computePayloadHash(input.payload);
    const hashMatches =
      expectedHash.length === input.payloadHash.length &&
      crypto.timingSafeEqual(Buffer.from(expectedHash, 'utf8'), Buffer.from(input.payloadHash, 'utf8'));

    if (!hashMatches) {
      return {
        ...baseFields,
        isValid: false,
        signatureVerified: false,
        failureReason: 'Credential payload hash mismatch (payload tampered)',
      };
    }

    // 2. Verify Ed25519 signature over canonical JSON bytes
    let signatureVerified = false;
    try {
      const publicKey = input.publicKeyPem
        ? parseEd25519PublicKey(input.publicKeyPem)
        : this.getKeyPair().publicKey;
      const canonicalBytes = Buffer.from(canonicalizeJson(input.payload), 'utf8');
      const sigBytes = Buffer.from(input.signature, 'base64url');
      signatureVerified =
        sigBytes.length > 0 && crypto.verify(null, canonicalBytes, publicKey, sigBytes);
    } catch {
      signatureVerified = false;
    }

    if (!signatureVerified) {
      return {
        ...baseFields,
        isValid: false,
        signatureVerified: false,
        failureReason: 'Ed25519 signature verification failed',
      };
    }

    // 3. Check lifecycle status & expiry
    if (input.status === 'REVOKED') {
      return {
        ...baseFields,
        isValid: false,
        signatureVerified: true,
        failureReason: input.revocationReason
          ? `Credential revoked: ${input.revocationReason}`
          : 'Credential has been revoked',
      };
    }

    if (input.status === 'DISPUTED') {
      return {
        ...baseFields,
        isValid: false,
        signatureVerified: true,
        failureReason: 'Credential is currently under dispute',
      };
    }

    if (baseFields.expiresAt && new Date(baseFields.expiresAt).getTime() <= Date.now()) {
      return {
        ...baseFields,
        isValid: false,
        signatureVerified: true,
        failureReason: 'Credential has expired',
      };
    }

    return {
      ...baseFields,
      isValid: true,
      signatureVerified: true,
    };
  }
}

export const kaushalCredentialsService = new KaushalCredentialsService();
