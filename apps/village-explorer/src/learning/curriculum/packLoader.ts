import {
  CurriculumFrameworkId,
  CurriculumPack,
  CurriculumPackConcept,
  CurriculumPackSchema,
  EntityBinding,
  PackQuestion,
} from './packSchema';
import { Lang, ZoneId } from '../types';
import { db, CurriculumPackCacheRecord, PackMetadataRecord } from '../../storage/db';
import { NCERT_CURRICULUM_REGISTRY } from './ncertRegistry';
import {
  ENTITY_CURRICULUM_MAP,
  QUESTION_CONCEPT_CURRICULUM_MAP,
} from './curriculumMapper';
import { QUESTION_BANK } from '../questionBank';

export interface PackLoadRequest {
  framework: CurriculumFrameworkId;
  grade: number;
  language: Lang;
}

export interface PackLoadResult {
  pack: CurriculumPack;
  source: 'network-api' | 'network-static' | 'dexie-cache' | 'bundled-fallback';
  rejectedInvalidDownload?: boolean;
}

const memPackCache = new Map<string, CurriculumPackCacheRecord>();
const memPackMetadata = new Map<string, PackMetadataRecord>();

const isIndexedDbAvailable = () => typeof indexedDB !== 'undefined';

export function makePackKey(framework: CurriculumFrameworkId, grade: number, language: Lang): string {
  return `${framework}:${grade}:${language}`;
}

export function mapBoardIdToFramework(boardId?: string): CurriculumFrameworkId {
  if (!boardId) return 'ncert';
  const norm = boardId.toUpperCase();
  if (norm.includes('KARNATAKA') || norm.includes('KTBS')) {
    return 'ktbs';
  }
  return 'ncert';
}

export async function getCachedPack(packKey: string): Promise<CurriculumPackCacheRecord | null> {
  if (!isIndexedDbAvailable()) {
    return memPackCache.get(packKey) || null;
  }
  try {
    const rec = await db.curriculumPacks.get(packKey);
    return rec || memPackCache.get(packKey) || null;
  } catch {
    return memPackCache.get(packKey) || null;
  }
}

export async function saveCachedPack(pack: CurriculumPack): Promise<void> {
  const packKey = makePackKey(pack.framework, pack.grade, pack.language);
  const now = Date.now();
  const cacheRecord: CurriculumPackCacheRecord = {
    packKey,
    framework: pack.framework,
    grade: pack.grade,
    language: pack.language,
    version: pack.version,
    contentHash: pack.contentHash,
    payload: pack,
    downloadedAt: now,
  };
  const metaRecord: PackMetadataRecord = {
    packKey,
    framework: pack.framework,
    grade: pack.grade,
    language: pack.language,
    version: pack.version,
    contentHash: pack.contentHash,
    downloadedAt: now,
  };

  memPackCache.set(packKey, cacheRecord);
  memPackMetadata.set(packKey, metaRecord);

  if (isIndexedDbAvailable()) {
    try {
      await db.curriculumPacks.put(cacheRecord);
      await db.packMetadata.put(metaRecord);
    } catch (err) {
      console.warn('[PackLoader] Failed to write pack to Dexie:', err);
    }
  }
}

export async function clearPackCacheForTesting(): Promise<void> {
  memPackCache.clear();
  memPackMetadata.clear();
  if (isIndexedDbAvailable()) {
    try {
      await db.curriculumPacks.clear();
      await db.packMetadata.clear();
    } catch {}
  }
}

export function buildInMemoryNcertFallbackPack(grade: number, language: Lang): CurriculumPack {
  const concepts: CurriculumPackConcept[] = Object.values(NCERT_CURRICULUM_REGISTRY).map((entry) => ({
    id:
      entry.mappingStatus === 'interdisciplinary_extension'
        ? `ext.${entry.curriculumId.toLowerCase().replace(/^ext_/, '').replace(/[^a-z0-9]+/g, '.')}`
        : `ncert.g${entry.grade}.${entry.subject.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.ch${String(entry.chapterNumber).padStart(2, '0')}.${entry.curriculumId.toLowerCase().replace(/^ncert_/, '').replace(/[^a-z0-9]+/g, '.')}`,
    legacyCurriculumId: entry.curriculumId,
    framework: 'ncert',
    grade: entry.grade,
    subject: entry.subject,
    textbook: entry.textbook,
    chapterNumber: entry.chapterNumber,
    chapterTitle: entry.chapterTitle,
    topic: entry.topic,
    subtopic: entry.subtopic,
    learningObjective: entry.learningObjective,
    explanation: entry.explanation,
    activityType: entry.activityType,
    application: entry.application,
    source: entry.source,
    mappingStatus: entry.mappingStatus,
    extensionNote: entry.extensionNote,
    prereqs: [],
    version: 1,
  }));

  const legacyToConcept = new Map(
    concepts.filter((c) => c.legacyCurriculumId).map((c) => [c.legacyCurriculumId!, c.id])
  );
  const coreZones = new Set<string>(['house', 'well', 'farm', 'tank', 'solar', 'soil']);

  const entityBindings: EntityBinding[] = Object.values(ENTITY_CURRICULUM_MAP).map((b) => ({
    entity: b.entityKey,
    entityType: b.entityType,
    displayName: b.displayName,
    framework: 'ncert',
    grade,
    lab: coreZones.has(b.entityKey) ? (b.entityKey as ZoneId) : undefined,
    concepts: b.curriculumIds.map((cid) => legacyToConcept.get(cid)!).filter(Boolean),
    lockedUntil: [],
  }));

  const questions: PackQuestion[] = QUESTION_BANK.map((q) => ({
    ...q,
    conceptId:
      legacyToConcept.get(QUESTION_CONCEPT_CURRICULUM_MAP[q.concept]) ||
      concepts[0].id,
    curriculumId: q.curriculumId ?? QUESTION_CONCEPT_CURRICULUM_MAP[q.concept],
  }));

  return {
    packId: `ncert-${grade}-${language}-fallback`,
    framework: 'ncert',
    grade,
    language,
    version: 1,
    contentHash: 'fallback-ncert-00000000',
    generatedAt: '2026-12-01T00:00:00.000Z',
    concepts,
    entityBindings,
    questions,
    quests: [],
    worldRules: [],
  };
}

async function tryFetchAndValidatePack(
  url: string,
  cachedHash?: string
): Promise<{ status: 'updated'; pack: CurriculumPack } | { status: 'not-modified' } | { status: 'invalid' } | { status: 'unavailable' }> {
  if (typeof fetch !== 'function') return { status: 'unavailable' };
  try {
    const headers: Record<string, string> = {};
    if (cachedHash) {
      headers['If-None-Match'] = `"${cachedHash}"`;
    }
    const res = await fetch(url, { headers });
    if (res.status === 304) {
      return { status: 'not-modified' };
    }
    if (!res.ok) {
      return { status: 'unavailable' };
    }
    const raw = await res.json();
    const parsed = CurriculumPackSchema.safeParse(raw);
    if (!parsed.success) {
      console.warn(`[PackLoader] Rejected invalid pack from ${url}:`, parsed.error.flatten());
      return { status: 'invalid' };
    }
    return { status: 'updated', pack: parsed.data };
  } catch {
    return { status: 'unavailable' };
  }
}

export const packLoader = {
  async loadCurriculumPack(req: PackLoadRequest): Promise<PackLoadResult> {
    const packKey = makePackKey(req.framework, req.grade, req.language);
    const cached = await getCachedPack(packKey);
    let rejectedInvalidDownload = false;

    const apiUrl = `/api/v1/curriculum/packs/${req.framework}/${req.grade}?language=${req.language}`;
    const staticCandidates = [
      `./curriculum/packs/${req.framework}-${req.grade}-${req.language}.json`,
      ...(req.language !== 'en' ? [`./curriculum/packs/${req.framework}-${req.grade}-en.json`] : []),
      ...(req.framework === 'ncert' && req.grade !== 8 ? [`./curriculum/packs/ncert-8-en.json`] : []),
    ];

    const apiAttempt = await tryFetchAndValidatePack(apiUrl, cached?.contentHash);
    if (apiAttempt.status === 'not-modified' && cached) {
      return { pack: cached.payload, source: 'dexie-cache' };
    }
    if (apiAttempt.status === 'updated') {
      await saveCachedPack(apiAttempt.pack);
      return { pack: apiAttempt.pack, source: 'network-api' };
    }
    if (apiAttempt.status === 'invalid') {
      rejectedInvalidDownload = true;
    }

    for (const staticUrl of staticCandidates) {
      const staticAttempt = await tryFetchAndValidatePack(staticUrl, cached?.contentHash);
      if (staticAttempt.status === 'not-modified' && cached) {
        return { pack: cached.payload, source: 'dexie-cache', rejectedInvalidDownload };
      }
      if (staticAttempt.status === 'updated') {
        await saveCachedPack(staticAttempt.pack);
        return { pack: staticAttempt.pack, source: 'network-static', rejectedInvalidDownload };
      }
      if (staticAttempt.status === 'invalid') {
        rejectedInvalidDownload = true;
      }
    }

    // Offline or invalid download: preserve valid cached pack
    if (cached) {
      return { pack: cached.payload, source: 'dexie-cache', rejectedInvalidDownload };
    }

    // Emergency offline fallback (even before first cache)
    const fallback = buildInMemoryNcertFallbackPack(req.grade, req.language);
    return { pack: fallback, source: 'bundled-fallback', rejectedInvalidDownload };
  },
};
