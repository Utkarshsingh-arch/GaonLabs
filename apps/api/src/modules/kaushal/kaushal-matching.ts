import {
  KaushalMatchExplanationDTO,
  LearningTopicLink,
  MatchedSkillItem,
  ParsedJobDraftDTO,
  ProvenanceState,
  SupportedLanguage,
  WorkerAvailabilityStatus,
} from './kaushal.contracts';

export const PROVENANCE_RANK: Record<ProvenanceState, number> = {
  SELF_CLAIMED: 1,
  EVIDENCE_SUBMITTED: 2,
  AI_ASSISTED_REVIEW: 3,
  PEER_ATTESTED: 4,
  ASSESSOR_VERIFIED: 5,
  EMPLOYER_CONFIRMED: 6,
};

interface SkillLearningCatalogEntry {
  moduleCode: string;
  title: string;
  topicId?: string;
}

const SKILL_LEARNING_CATALOG: Record<string, SkillLearningCatalogEntry> = {
  'elec-two-way-switch-training-board': {
    moduleCode: 'KAUSHAL_ELEC_TWOWAY_01',
    title: 'SPDT Two-Way Switch Logic, Isolation & Strapper Wiring',
    topicId: 'topic-forces-friction-cl8',
  },
  'elec-earthing-testing': {
    moduleCode: 'KAUSHAL_ELEC_EARTHING_01',
    title: 'Domestic Earthing Resistance & Continuity Testing',
  },
  'elec-mcb-db-installation': {
    moduleCode: 'KAUSHAL_ELEC_MCB_01',
    title: 'Single-Phase MCB & RCCB Distribution Board Assembly',
  },
  'elec-safety-isolation': {
    moduleCode: 'KAUSHAL_ELEC_SAFETY_01',
    title: 'Electrical Isolation, Zero-Volt Lockout & PPE',
  },
};

export function hasAcademicPerformanceShare(
  shareGrant: {
    shareAcademicPerformance?: boolean;
    grantedScopes?: unknown;
  } | null | undefined
): boolean {
  if (!shareGrant) return false;
  if (typeof shareGrant.shareAcademicPerformance === 'boolean') {
    return shareGrant.shareAcademicPerformance;
  }
  const scopes = Array.isArray(shareGrant.grantedScopes) ? shareGrant.grantedScopes : [];
  return scopes.includes('ACADEMIC_PERFORMANCE') || scopes.includes('LEARNING_HISTORY');
}

/** Haversine great-circle distance in kilometers between two coordinates, rounded to 1 decimal place. */
export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(earthRadiusKm * c * 10) / 10;
}

export function computeLocationMatch(
  job: { district: string; town: string; approxLat?: number | null; approxLng?: number | null },
  worker: { district: string; town: string; approxLat?: number | null; approxLng?: number | null }
): {
  distanceKm?: number;
  locationMatch: 'SAME_TOWN' | 'SAME_DISTRICT' | 'REGIONAL' | 'UNKNOWN';
} {
  const hasCoords =
    typeof job.approxLat === 'number' &&
    typeof job.approxLng === 'number' &&
    typeof worker.approxLat === 'number' &&
    typeof worker.approxLng === 'number';

  const distanceKm = hasCoords
    ? haversineDistanceKm(job.approxLat!, job.approxLng!, worker.approxLat!, worker.approxLng!)
    : undefined;

  const sameTown =
    job.town.trim().length > 0 &&
    job.town.trim().toLowerCase() === worker.town.trim().toLowerCase() &&
    job.district.trim().toLowerCase() === worker.district.trim().toLowerCase();

  if (sameTown || (distanceKm !== undefined && distanceKm <= 5)) {
    return { distanceKm, locationMatch: 'SAME_TOWN' };
  }

  const sameDistrict =
    job.district.trim().length > 0 &&
    job.district.trim().toLowerCase() === worker.district.trim().toLowerCase();

  if (sameDistrict || (distanceKm !== undefined && distanceKm <= 45)) {
    return { distanceKm, locationMatch: 'SAME_DISTRICT' };
  }

  if (distanceKm !== undefined || (job.district && worker.district)) {
    return { distanceKm, locationMatch: 'REGIONAL' };
  }

  return { distanceKm: undefined, locationMatch: 'UNKNOWN' };
}

export function resolveLearningTopicLinks(
  gapSkillCodes: string[],
  tradeCode: string
): LearningTopicLink[] {
  const seen = new Set<string>();
  const links: LearningTopicLink[] = [];

  for (const rawSkill of gapSkillCodes) {
    const normalized = rawSkill.trim().toLowerCase();
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);

    const entry = SKILL_LEARNING_CATALOG[normalized];
    if (entry) {
      links.push({
        skillCode: rawSkill,
        moduleCode: entry.moduleCode,
        title: entry.title,
        topicId: entry.topicId,
        route: `/app/kaushal/learn/${entry.moduleCode}`,
      });
    } else {
      const safeSlug = normalized.replace(/[^a-z0-9]+/g, '_').toUpperCase();
      links.push({
        skillCode: rawSkill,
        moduleCode: `KAUSHAL_${tradeCode.toUpperCase()}_${safeSlug}`,
        title: `${tradeCode} Competency Refresher: ${rawSkill}`,
        route: `/app/kaushal/learn/${encodeURIComponent(rawSkill)}`,
      });
    }
  }

  return links;
}

export interface MatchWorkerClaimInput {
  skillCode: string;
  skillTitle: string;
  provenanceState: ProvenanceState;
}

export interface MatchWorkerCredentialInput {
  skillCode: string;
  skillTitle: string;
  provenanceState: ProvenanceState;
  status: 'ACTIVE' | 'REVOKED' | 'DISPUTED';
}

export interface ComputeJobMatchParams {
  job: {
    tradeCode: string;
    requiredSkillCodes: string[];
    preferredSkillCodes?: string[];
    minimumProvenance: ProvenanceState;
    district: string;
    town: string;
    approxLat?: number | null;
    approxLng?: number | null;
  };
  worker: {
    district: string;
    town: string;
    approxLat?: number | null;
    approxLng?: number | null;
    availabilityStatus: WorkerAvailabilityStatus;
  };
  claims: MatchWorkerClaimInput[];
  credentials: MatchWorkerCredentialInput[];
}

function getBestWorkerSkillState(
  skillCode: string,
  claims: MatchWorkerClaimInput[],
  credentials: MatchWorkerCredentialInput[]
): { skillTitle: string; provenanceState: ProvenanceState; hasActiveCredential: boolean } | null {
  const target = skillCode.trim().toLowerCase();
  const activeCred = credentials.find(
    (c) => c.skillCode.trim().toLowerCase() === target && c.status === 'ACTIVE'
  );
  const matchingClaim = claims.find((c) => c.skillCode.trim().toLowerCase() === target);

  if (activeCred && matchingClaim) {
    const bestProvenance =
      PROVENANCE_RANK[activeCred.provenanceState] >= PROVENANCE_RANK[matchingClaim.provenanceState]
        ? activeCred.provenanceState
        : matchingClaim.provenanceState;
    return {
      skillTitle: activeCred.skillTitle || matchingClaim.skillTitle,
      provenanceState: bestProvenance,
      hasActiveCredential: true,
    };
  }

  if (activeCred) {
    return {
      skillTitle: activeCred.skillTitle,
      provenanceState: activeCred.provenanceState,
      hasActiveCredential: true,
    };
  }

  if (matchingClaim) {
    return {
      skillTitle: matchingClaim.skillTitle,
      provenanceState: matchingClaim.provenanceState,
      hasActiveCredential: false,
    };
  }

  return null;
}

/** Computes explainable job-to-worker match breakdown, centroid distance, and skill-gap learning links. */
export function computeJobMatch(params: ComputeJobMatchParams): KaushalMatchExplanationDTO {
  const { job, worker, claims, credentials } = params;
  const minimumRank = PROVENANCE_RANK[job.minimumProvenance];

  const mandatorySkills = Array.from(new Set(job.requiredSkillCodes.filter(Boolean)));
  const preferredSkills = Array.from(
    new Set((job.preferredSkillCodes ?? []).filter((s) => Boolean(s) && !mandatorySkills.includes(s)))
  );

  const matchedSkills: MatchedSkillItem[] = [];
  const missingSkills: string[] = [];
  const mandatoryMet: string[] = [];
  const missingMandatory: string[] = [];
  const selfClaimedOnly: string[] = [];
  const preferredMatched: string[] = [];
  const preferredMissing: string[] = [];

  let mandatoryWeightedSum = 0;

  for (const skillCode of mandatorySkills) {
    const state = getBestWorkerSkillState(skillCode, claims, credentials);
    if (!state) {
      missingSkills.push(skillCode);
      missingMandatory.push(skillCode);
      continue;
    }

    const meetsMinimum = PROVENANCE_RANK[state.provenanceState] >= minimumRank;
    matchedSkills.push({
      skillCode,
      skillTitle: state.skillTitle,
      provenanceState: state.provenanceState,
      meetsMinimum,
    });

    if (meetsMinimum) {
      mandatoryMet.push(skillCode);
      mandatoryWeightedSum += 1;
    } else {
      missingMandatory.push(skillCode);
      selfClaimedOnly.push(skillCode);
      mandatoryWeightedSum += 0.25;
    }
  }

  let preferredWeightedSum = 0;
  for (const skillCode of preferredSkills) {
    const state = getBestWorkerSkillState(skillCode, claims, credentials);
    if (!state) {
      preferredMissing.push(skillCode);
      continue;
    }

    const meetsMinimum = PROVENANCE_RANK[state.provenanceState] >= PROVENANCE_RANK.ASSESSOR_VERIFIED;
    matchedSkills.push({
      skillCode,
      skillTitle: state.skillTitle,
      provenanceState: state.provenanceState,
      meetsMinimum,
    });

    if (meetsMinimum || PROVENANCE_RANK[state.provenanceState] >= minimumRank) {
      preferredMatched.push(skillCode);
      preferredWeightedSum += 1;
    } else {
      preferredMatched.push(skillCode);
      if (!selfClaimedOnly.includes(skillCode)) {
        selfClaimedOnly.push(skillCode);
      }
      preferredWeightedSum += 0.5;
    }
  }

  const mandatoryScore =
    mandatorySkills.length === 0 ? 60 : (mandatoryWeightedSum / mandatorySkills.length) * 60;
  const preferredScore =
    preferredSkills.length === 0 ? 15 : (preferredWeightedSum / preferredSkills.length) * 15;

  const { distanceKm, locationMatch } = computeLocationMatch(job, worker);
  const locationScoreMap: Record<typeof locationMatch, number> = {
    SAME_TOWN: 15,
    SAME_DISTRICT: 11,
    REGIONAL: 6,
    UNKNOWN: 3,
  };
  const locationScore = locationScoreMap[locationMatch];

  const availabilityScoreMap: Record<WorkerAvailabilityStatus, number> = {
    AVAILABLE: 10,
    OPEN_TO_OFFERS: 7,
    ENGAGED: 2,
    UNAVAILABLE: 0,
  };
  const availabilityScore = availabilityScoreMap[worker.availabilityStatus];
  const availabilityMatch =
    worker.availabilityStatus === 'AVAILABLE' || worker.availabilityStatus === 'OPEN_TO_OFFERS';

  const overallScore = Math.round(
    Math.min(100, Math.max(0, mandatoryScore + preferredScore + locationScore + availabilityScore))
  );

  const learningTopicLinks = resolveLearningTopicLinks(
    [...missingMandatory, ...preferredMissing],
    job.tradeCode
  );

  const reasons: string[] = [];
  if (mandatoryMet.length > 0) {
    reasons.push(
      `Mandatory skills verified at or above ${job.minimumProvenance}: ${mandatoryMet.join(', ')}.`
    );
  }
  if (selfClaimedOnly.length > 0) {
    reasons.push(
      `Self-claimed only (not yet verified to ${job.minimumProvenance}): ${selfClaimedOnly.join(', ')}.`
    );
  }
  if (missingSkills.length > 0) {
    reasons.push(`Missing mandatory skills: ${missingSkills.join(', ')}.`);
  }
  if (preferredSkills.length > 0) {
    if (preferredMatched.length > 0) {
      reasons.push(`Preferred skills present: ${preferredMatched.join(', ')}.`);
    }
    if (preferredMissing.length > 0) {
      reasons.push(`Preferred skill gaps: ${preferredMissing.join(', ')}.`);
    }
  }

  if (distanceKm !== undefined) {
    reasons.push(`Centroid distance: ${distanceKm} km (${locationMatch}).`);
  } else {
    reasons.push(`Location proximity: ${locationMatch}.`);
  }

  reasons.push(
    availabilityMatch
      ? `Worker availability is ${worker.availabilityStatus}.`
      : `Worker is currently ${worker.availabilityStatus}.`
  );

  if (learningTopicLinks.length > 0) {
    reasons.push(
      `Recommended learning modules for gaps: ${learningTopicLinks.map((l) => l.moduleCode).join(', ')}.`
    );
  }

  return {
    overallScore,
    matchedSkills,
    missingSkills,
    distanceKm,
    locationMatch,
    availabilityMatch,
    reasons,
    mandatoryMet,
    missingMandatory,
    preferredMatched,
    preferredMissing,
    selfClaimedOnly,
    learningTopicLinks,
  };
}

/** Parses free-form job description text into a structured JobPosting draft. */
export function parseJobDescriptionText(input: {
  text: string;
  district?: string;
  town?: string;
  preferredLanguage?: SupportedLanguage;
}): ParsedJobDraftDTO {
  const text = input.text.trim();
  const lower = text.toLowerCase();

  let tradeCode = 'GENERAL';
  if (/\b(wire|wiring|switch|electric|electrical|mcb|earthing|breaker|circuit)\b/.test(lower)) {
    tradeCode = 'ELECTRICAL';
  } else if (/\b(plumb|pipe|valve|tap|drain|fitting)\b/.test(lower)) {
    tradeCode = 'PLUMBING';
  } else if (/\b(solar|pv|inverter|panel)\b/.test(lower)) {
    tradeCode = 'SOLAR';
  }

  const requiredSkillCodes: string[] = [];
  const preferredSkillCodes: string[] = [];

  if (/two[- ]?way switch|staircase/.test(lower)) {
    requiredSkillCodes.push('elec-two-way-switch-training-board');
  }
  if (/earthing|grounding/.test(lower)) {
    if (requiredSkillCodes.length === 0) {
      requiredSkillCodes.push('elec-earthing-testing');
    } else {
      preferredSkillCodes.push('elec-earthing-testing');
    }
  }
  if (/\bmcb\b|distribution board|rccb/.test(lower)) {
    if (requiredSkillCodes.length === 0) {
      requiredSkillCodes.push('elec-mcb-db-installation');
    } else {
      preferredSkillCodes.push('elec-mcb-db-installation');
    }
  }
  if (requiredSkillCodes.length === 0 && tradeCode === 'ELECTRICAL') {
    requiredSkillCodes.push('elec-two-way-switch-training-board');
  }

  const compMatch = text.match(/(?:rs\.?|inr|₹)\s*(\d{3,6})(?:\s*[-–to]+\s*(\d{3,6}))?/i);
  const compensationMinInr = compMatch ? Number(compMatch[1]) : undefined;
  const compensationMaxInr = compMatch && compMatch[2] ? Number(compMatch[2]) : compensationMinInr;

  let compensationUnit: ParsedJobDraftDTO['compensationUnit'] = 'DAILY';
  if (/month|monthly|\/mo/i.test(lower)) {
    compensationUnit = 'MONTHLY';
  } else if (/week|weekly/i.test(lower)) {
    compensationUnit = 'WEEKLY';
  } else if (/fixed|task|job|contract/i.test(lower)) {
    compensationUnit = 'FIXED_TASK';
  }

  const openingsMatch = text.match(/(\d+)\s+(?:electricians?|technicians?|workers?|openings?|vacancies)/i);
  const openingsCount = openingsMatch ? Math.max(1, Number(openingsMatch[1])) : 1;

  const minimumProvenance: ProvenanceState = /\b(helper|trainee|apprentice|unverified)\b/.test(lower)
    ? 'SELF_CLAIMED'
    : 'ASSESSOR_VERIFIED';

  const firstSentence = text.split(/[.\n]/)[0]?.trim() || `${tradeCode} Technician`;
  const title =
    firstSentence.length <= 72 ? firstSentence : `${tradeCode} Technician (${input.town || 'Local'})`;

  return {
    title,
    description: text,
    tradeCode,
    requiredSkillCodes,
    preferredSkillCodes,
    minimumProvenance,
    district: input.district?.trim() || 'Mandya',
    town: input.town?.trim() || 'Maddur',
    compensationMinInr,
    compensationMaxInr,
    compensationUnit,
    openingsCount,
    preferredLanguage: input.preferredLanguage ?? 'en',
  };
}

/** Ensures Work Lens guidance never outputs pass/fail or certification verdicts. */
export function sanitizeWorkLensGuidance(rawGuidance: string): string {
  const verdictPattern =
    /\b(you (?:have )?(?:passed|failed)|pass\/fail|verdict:\s*(?:pass|fail)|result:\s*(?:pass|fail)|marked as (?:pass|fail)|certified as competent)\b/gi;
  return rawGuidance.replace(
    verdictPattern,
    'progress observation (only a human Trade Assessor determines pass or improvement)'
  );
}
