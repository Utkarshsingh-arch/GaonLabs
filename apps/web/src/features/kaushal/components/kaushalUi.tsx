import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Camera,
  CheckCircle2,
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
    badgeClass: 'bg-[#FAF5EF] text-[#636160] border-[#D9D6D0]',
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
    badgeClass: 'bg-[#CEECDA] text-[#389461] border-[#A1DCB9]',
    icon: ShieldCheck,
  },
  EMPLOYER_CONFIRMED: {
    label: 'Employer-confirmed work',
    badgeClass: 'bg-[#FFEEDD] text-[#D47220] border-[#FFD9B8]',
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
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${meta.badgeClass} ${className}`}
    >
      <Icon className="w-3 h-3 shrink-0" />
      <span>{meta.label}</span>
    </span>
  );
};

export const KaushalSyncBadge: React.FC<{
  status: KaushalSyncStatus;
  queuedCount: number;
  isSyncing?: boolean;
  onSyncNow?: () => void;
}> = ({ status, queuedCount, isSyncing = false, onSyncNow }) => {
  if (isSyncing) {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-sky-50 text-sky-700 border border-sky-200">
        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
        <span>Syncing...</span>
      </span>
    );
  }

  if (status === 'QUEUED') {
    return (
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
        <CloudUpload className="w-3.5 h-3.5" />
        <span>Queued ({queuedCount})</span>
        {onSyncNow && (
          <button
            type="button"
            onClick={onSyncNow}
            className="px-2 py-0.5 rounded-full bg-amber-200/80 hover:bg-amber-300 text-[10px] font-extrabold text-amber-950 transition"
          >
            Sync Now
          </button>
        )}
      </div>
    );
  }

  if (status === 'SAVED_LOCALLY') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#FAF5EF] text-[#352F2A] border border-[#D9D6D0]">
        <HardDrive className="w-3.5 h-3.5 text-[#FA9C4D]" />
        <span>Saved locally</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#E8F7EE] text-[#389461] border border-[#CEECDA]">
      <CheckCircle2 className="w-3.5 h-3.5" />
      <span>Synced</span>
    </span>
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
    badgeClass: 'bg-[#CEECDA] text-[#389461] border-[#A1DCB9]',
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

export const VideoCaptureSourcePill: React.FC<{ source: VideoCaptureSource }> = ({ source }) => {
  const isLive = source === 'LIVE_CAMERA';
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
        isLive
          ? 'bg-[#FFEEDD] text-[#D47220] border-[#FFD9B8]'
          : 'bg-[#FAF5EF] text-[#636160] border-[#D9D6D0]'
      }`}
    >
      {isLive ? <Camera className="w-3 h-3 shrink-0" /> : <Upload className="w-3 h-3 shrink-0" />}
      <span>{isLive ? 'LIVE_CAMERA' : 'FILE_UPLOAD'}</span>
    </span>
  );
};

export const VideoVerificationBadge: React.FC<{
  report: VideoVerificationReportDTO;
  captureSource?: VideoCaptureSource;
  showDetails?: boolean;
  className?: string;
}> = ({ report, captureSource, showDetails = false, className = '' }) => {
  const meta = VIDEO_VERDICT_META[report.verdict];
  const Icon = meta.icon;
  const resolvedSource = captureSource ?? report.captureSource;
  const notableFlags = report.metadataFlags.filter(
    (flag) => flag !== 'METADATA_CLEAN' && flag !== 'FFPROBE_UNAVAILABLE'
  );
  const warningSignals = report.signals.filter((s) => s.severity !== 'INFO');

  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex flex-wrap items-center gap-1.5">
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${meta.badgeClass}`}
        >
          <Icon className="w-3 h-3 shrink-0" />
          <span>{meta.label}</span>
          <span className="opacity-75">•</span>
          <span>Originality Score: {report.score}/100</span>
        </span>
        <VideoCaptureSourcePill source={resolvedSource} />
        {report.challengeMatched && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#F2FAF5] text-[#389461] border border-[#CEECDA]">
            Code {report.challengeCode} matched
          </span>
        )}
      </div>

      {showDetails && (
        <div className="space-y-1">
          {(report.exactDuplicateOfAssetId ||
            report.perceptualMatchAssetId ||
            notableFlags.length > 0) && (
            <div className="flex flex-wrap gap-1">
              {report.exactDuplicateOfAssetId && (
                <span className="px-2 py-0.5 rounded-full bg-[#FFE2E2] border border-[#FFD0D0] text-[10px] font-mono font-bold text-[#E5484D]">
                  SHA-256 Duplicate ({report.exactDuplicateOfAssetId.slice(0, 8)})
                </span>
              )}
              {report.perceptualMatchAssetId && (
                <span className="px-2 py-0.5 rounded-full bg-[#FFE2E2] border border-[#FFD0D0] text-[10px] font-mono font-bold text-[#E5484D]">
                  dHash Match (dist {report.perceptualHammingDistance ?? '?'}/64, #
                  {report.perceptualMatchAssetId.slice(0, 8)})
                </span>
              )}
              {notableFlags.map((flag) => (
                <span
                  key={flag}
                  className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-[10px] font-mono font-bold text-amber-800"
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
                  className={sig.severity === 'FLAG' ? 'text-[#E5484D] font-semibold' : 'text-amber-800'}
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
