import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Camera,
  CheckCircle2,
  ChevronDown,
  Clock,
  CloudUpload,
  Cpu,
  FileCheck2,
  HardDrive,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Upload,
  UserCheck,
} from 'lucide-react';
import { DEMO_PROFILES, getDemoSession } from '../../../services/demoAuth';
import { DemoProfile } from '../../../types';
import {
  CompensationUnit,
  KaushalSyncStatus,
  ProvenanceState,
  VideoCaptureSource,
  VideoGenuinenessVerdict,
  VideoVerificationReportDTO,
} from '../types';

export interface KaushalSessionIdentity {
  accountId: string;
  displayName: string;
  district: string;
  town: string;
  preferredLanguage: 'en' | 'hi' | 'kn';
  organizationName: string;
  businessType: string;
  isDemoFallback: boolean;
}

export function resolveKaushalIdentity(role: 'ADULT_WORKER' | 'EMPLOYER'): KaushalSessionIdentity {
  const session: DemoProfile | null = getDemoSession();
  const fallback = role === 'EMPLOYER' ? DEMO_PROFILES.suresh : DEMO_PROFILES.ramesh;

  if (session && session.accountType === role) {
    return {
      accountId: session.accountId || session.email.toLowerCase() || fallback.accountId || 'kaushal-demo-worker',
      displayName: session.name || fallback.name,
      district: session.district || fallback.district || 'Mandya',
      town: session.town || fallback.town || 'Maddur',
      preferredLanguage: session.preferredLanguage || (session.medium === 'hi' || session.medium === 'kn' ? session.medium : 'en'),
      organizationName: session.organizationName || session.name || fallback.organizationName || 'Suresh Electricals',
      businessType: session.businessType || fallback.businessType || 'Electrical Contractor',
      isDemoFallback: false,
    };
  }

  return {
    accountId: fallback.accountId || (role === 'EMPLOYER' ? 'kaushal-demo-employer' : 'kaushal-demo-worker'),
    displayName: fallback.name,
    district: fallback.district || 'Mandya',
    town: fallback.town || 'Maddur',
    preferredLanguage: fallback.preferredLanguage || 'en',
    organizationName: fallback.organizationName || fallback.name,
    businessType: fallback.businessType || 'Electrical Contractor',
    isDemoFallback: true,
  };
}

interface ProvenanceBadgeMeta {
  label: string;
  badgeClass: string;
  icon: React.ComponentType<{ className?: string }>;
}

const PROVENANCE_META: Record<ProvenanceState, ProvenanceBadgeMeta> = {
  SELF_CLAIMED: {
    label: 'Self-claimed',
    badgeClass: 'bg-[#FAF5EF] text-[#636160] border-[#E5E0D8]',
    icon: AlertCircle,
  },
  EVIDENCE_SUBMITTED: {
    label: 'Evidence submitted',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: FileCheck2,
  },
  AI_ASSISTED_REVIEW: {
    label: 'AI observation (Advisory)',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    icon: Cpu,
  },
  PEER_ATTESTED: {
    label: 'Peer attested',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    icon: UserCheck,
  },
  ASSESSOR_VERIFIED: {
    label: 'Assessor verified',
    badgeClass: 'bg-[#E8F7EE] text-[#389461] border-[#CEECDA]',
    icon: ShieldCheck,
  },
  EMPLOYER_CONFIRMED: {
    label: 'Employer-confirmed work',
    badgeClass: 'bg-[#FFF6EE] text-[#D47220] border-[#FFD9B8]',
    icon: CheckCircle2,
  },
};

export const ProvenanceBadge: React.FC<{ state: ProvenanceState; className?: string }> = ({
  state,
  className = '',
}) => {
  const meta = PROVENANCE_META[state];
  const Icon = meta.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border ${meta.badgeClass} ${className}`}
    >
      <Icon className="w-3 h-3 shrink-0" />
      <span>{meta.label}</span>
    </span>
  );
};

const SYNC_STATUS_META: Record<
  KaushalSyncStatus,
  {
    label: (queuedCount: number) => string;
    badgeClass: string;
    iconClass: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  QUEUED: {
    label: (queuedCount) => `Queued (${queuedCount})`,
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    iconClass: 'text-amber-700',
    icon: CloudUpload,
  },
  SAVED_LOCALLY: {
    label: () => 'Saved locally',
    badgeClass: 'bg-[#FAF5EF] text-[#352F2A] border-[#E5E0D8]',
    iconClass: 'text-[#D47220]',
    icon: HardDrive,
  },
  SYNCED: {
    label: () => 'Synced',
    badgeClass: 'bg-[#E8F7EE] text-[#389461] border-[#CEECDA]',
    iconClass: 'text-[#389461]',
    icon: CheckCircle2,
  },
};

export const KaushalSyncBadge: React.FC<{
  status: KaushalSyncStatus;
  queuedCount: number;
  isSyncing?: boolean;
  onSyncNow?: () => void;
}> = ({ status, queuedCount, isSyncing = false, onSyncNow }) => {
  if (isSyncing) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-sky-50 text-sky-700 border border-sky-200">
        <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
        <span>Syncing...</span>
      </span>
    );
  }

  const meta = SYNC_STATUS_META[status];
  const Icon = meta.icon;

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border ${meta.badgeClass}`}
    >
      <Icon className={`w-3.5 h-3.5 shrink-0 ${meta.iconClass}`} />
      <span>{meta.label(queuedCount)}</span>
      {status === 'QUEUED' && onSyncNow && (
        <button
          type="button"
          onClick={onSyncNow}
          className="ml-1 px-1.5 py-0.5 rounded bg-amber-200/80 hover:bg-amber-300 text-[11px] font-semibold text-amber-950 transition-colors"
        >
          Sync now
        </button>
      )}
    </div>
  );
};

export function formatCompensation(
  minInr?: number,
  maxInr?: number,
  unit?: CompensationUnit
): string {
  if (minInr === undefined && maxInr === undefined) {
    return 'Negotiable';
  }
  const unitLabels: Record<CompensationUnit, string> = {
    DAILY: '/ day',
    WEEKLY: '/ week',
    MONTHLY: '/ month',
    FIXED_TASK: 'fixed task',
  };
  const suffix = unit ? ` ${unitLabels[unit]}` : '';
  if (minInr !== undefined && maxInr !== undefined && minInr !== maxInr) {
    return `₹${minInr.toLocaleString('en-IN')}–₹${maxInr.toLocaleString('en-IN')}${suffix}`;
  }
  const val = minInr ?? maxInr ?? 0;
  return `₹${val.toLocaleString('en-IN')}${suffix}`;
}

export function formatShortDate(iso?: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getStepTimestampLabel(stepId?: string, durationSec?: number): string {
  const stepLabel = stepId ? stepId.replace(/^step-\d+-/, '').replace(/-/g, ' ') : 'General proof';
  if (durationSec !== undefined && durationSec > 0) {
    const mins = Math.floor(durationSec / 60);
    const secs = Math.round(durationSec % 60);
    const durationText = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
    return `${stepLabel} (0:00 – ${durationText})`;
  }
  return stepLabel;
}

export const StepTimestampIcon: React.FC = () => <Clock className="w-3.5 h-3.5 text-[#FA9C4D]" />;

interface VideoVerdictMeta {
  label: string;
  badgeClass: string;
  icon: React.ComponentType<{ className?: string }>;
}

const VIDEO_VERDICT_META: Record<VideoGenuinenessVerdict, VideoVerdictMeta> = {
  HIGH_CONFIDENCE_ORIGINAL: {
    label: 'High Confidence Original',
    badgeClass: 'bg-[#E8F7EE] text-[#389461] border-[#CEECDA]',
    icon: ShieldCheck,
  },
  NEEDS_ASSESSOR_REVIEW: {
    label: 'Needs Assessor Review',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: AlertTriangle,
  },
  FLAGGED_DUPLICATE_OR_SYNTHETIC: {
    label: 'Duplicate / Flagged',
    badgeClass: 'bg-[#FFE2E2] text-[#E5484D] border-[#FFD0D0]',
    icon: ShieldAlert,
  },
};

const CAPTURE_SOURCE_META: Record<
  VideoCaptureSource,
  {
    label: string;
    badgeClass: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  LIVE_CAMERA: {
    label: 'Live camera',
    badgeClass: 'bg-[#FFF6EE] text-[#D47220] border-[#FFD9B8]',
    icon: Camera,
  },
  FILE_UPLOAD: {
    label: 'File upload',
    badgeClass: 'bg-[#FAF5EF] text-[#636160] border-[#E5E0D8]',
    icon: Upload,
  },
};

export const VideoCaptureSourcePill: React.FC<{ source: VideoCaptureSource }> = ({ source }) => {
  const meta = CAPTURE_SOURCE_META[source];
  const Icon = meta.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border ${meta.badgeClass}`}
    >
      <Icon className="w-3 h-3 shrink-0" />
      <span>{meta.label}</span>
    </span>
  );
};

export const VideoVerificationBadge: React.FC<{
  report: VideoVerificationReportDTO;
  captureSource?: VideoCaptureSource;
  showDetails?: boolean;
  className?: string;
}> = ({ report, captureSource, showDetails = true, className = '' }) => {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const meta = VIDEO_VERDICT_META[report.verdict];
  const Icon = meta.icon;
  const resolvedSource = captureSource ?? report.captureSource;
  const notableFlags = report.metadataFlags.filter(
    (flag) => flag !== 'METADATA_CLEAN' && flag !== 'FFPROBE_UNAVAILABLE'
  );
  const warningSignals = report.signals.filter((s) => s.severity !== 'INFO');
  const hasDetailItems = Boolean(
    report.exactDuplicateOfAssetId ||
      report.perceptualMatchAssetId ||
      notableFlags.length > 0 ||
      warningSignals.length > 0
  );

  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex flex-wrap items-center gap-1.5">
        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border ${meta.badgeClass}`}
        >
          <Icon className="w-3 h-3 shrink-0" />
          <span>{meta.label}</span>
          <span className="opacity-60">·</span>
          <span className="tabular-nums">{report.score}/100</span>
        </span>
        <VideoCaptureSourcePill source={resolvedSource} />
        {report.challengeMatched && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#F2FAF5] text-[#389461] border border-[#CEECDA]">
            Code {report.challengeCode} matched
          </span>
        )}
        {showDetails && hasDetailItems && (
          <button
            type="button"
            onClick={() => setDetailsOpen((prev) => !prev)}
            aria-expanded={detailsOpen}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium text-[#636160] hover:text-[#352F2A] bg-white hover:bg-[#FAF5EF] border border-[#EFECE6] transition-colors"
          >
            <span>Details</span>
            <ChevronDown
              className={`w-3 h-3 transition-transform ${detailsOpen ? 'rotate-180' : ''}`}
            />
          </button>
        )}
      </div>

      {showDetails && hasDetailItems && detailsOpen && (
        <div className="p-2.5 rounded-lg bg-[#FBFAF9] border border-[#EFECE6] space-y-1.5">
          {(report.exactDuplicateOfAssetId ||
            report.perceptualMatchAssetId ||
            notableFlags.length > 0) && (
            <div className="flex flex-wrap gap-1">
              {report.exactDuplicateOfAssetId && (
                <span className="px-2 py-0.5 rounded-md bg-[#FFE2E2] border border-[#FFD0D0] text-[11px] font-mono font-medium text-[#E5484D]">
                  SHA-256 Duplicate ({report.exactDuplicateOfAssetId.slice(0, 8)})
                </span>
              )}
              {report.perceptualMatchAssetId && (
                <span className="px-2 py-0.5 rounded-md bg-[#FFE2E2] border border-[#FFD0D0] text-[11px] font-mono font-medium text-[#E5484D]">
                  dHash Match (dist {report.perceptualHammingDistance ?? '?'}/64, #
                  {report.perceptualMatchAssetId.slice(0, 8)})
                </span>
              )}
              {notableFlags.map((flag) => (
                <span
                  key={flag}
                  className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-[11px] font-mono font-medium text-amber-800"
                >
                  {flag}
                </span>
              ))}
            </div>
          )}

          {warningSignals.length > 0 && (
            <ul className="space-y-0.5 text-[11px] text-[#636160]">
              {warningSignals.map((sig) => (
                <li
                  key={sig.code}
                  className={
                    sig.severity === 'FLAG' ? 'text-[#E5484D] font-medium' : 'text-amber-800'
                  }
                >
                  [{sig.code}] {sig.message}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};
