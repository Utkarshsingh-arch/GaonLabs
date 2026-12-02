import React, { useState } from 'react';
import { ExternalLink, FileVideo, GraduationCap, QrCode, ShieldCheck, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getApiBaseUrl } from '../../../../services/api';
import { EmployerVideoProofDTO, JobApplicationStatus, KaushalApplicantPacketDTO, WorkEngagementRecordDTO } from '../../types';
import { formatShortDate, getStepTimestampLabel, ProvenanceBadge, VideoCaptureSourcePill, VideoVerificationBadge } from '../kaushalUi';

type ProofTabId = 'video' | 'skills' | 'learning';

const APPLICATION_STATUS_META: Record<JobApplicationStatus, { label: string; badgeClass: string }> = {
  APPLIED: { label: 'APPLIED', badgeClass: 'bg-[#FAF5EF] text-[#636160] border-[#E5E0D8]' },
  SHORTLISTED: { label: 'SHORTLISTED', badgeClass: 'bg-[#FFF6EE] text-[#D47220] border-[#FFD9B8]' },
  INTERVIEWING: { label: 'INTERVIEWING', badgeClass: 'bg-sky-50 text-sky-800 border-sky-200' },
  OFFERED: { label: 'OFFERED', badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
  HIRED: { label: 'HIRED', badgeClass: 'bg-[#E8F7EE] text-[#389461] border-[#CEECDA]' },
  REJECTED: { label: 'DECLINED', badgeClass: 'bg-[#FFE2E2] text-[#E5484D] border-[#FFD0D0]' },
  WITHDRAWN: { label: 'WITHDRAWN', badgeClass: 'bg-[#FAF5EF] text-[#9E9B97] border-[#E5E0D8]' },
};

const PROOF_TABS: Array<{ id: ProofTabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'video', label: 'Video Proof', icon: FileVideo },
  { id: 'skills', label: 'Working Skills', icon: ShieldCheck },
  { id: 'learning', label: 'Learning Performance', icon: GraduationCap },
];

export interface ApplicantCardProps {
  packet: KaushalApplicantPacketDTO;
  requiredSkillCodes: string[];
  engagement?: WorkEngagementRecordDTO;
  isUpdatingStatus: boolean;
  isConfirmingEngagement: boolean;
  onUpdateStatus: (applicationId: string, status: JobApplicationStatus) => Promise<boolean>;
  onEnsureEngagement: (applicationId: string) => Promise<WorkEngagementRecordDTO | null>;
  onConfirmEngagement: (applicationId: string, engagementId: string, skillCodes: string[], rating: number, feedback: string) => Promise<boolean>;
}

const resolvePlaybackUrl = (url: string): string => (url.startsWith('/') ? `${getApiBaseUrl()}${url}` : url);

const MutedNotice: React.FC<{ text: string }> = ({ text }) => (
  <div className="p-3.5 rounded-xl bg-[#FBFAF9] border border-[#EFECE6] text-xs text-[#636160]">{text}</div>
);

/**
 * Scannable applicant card with status actions and a 3-tab ShareGrant-scoped proof viewer.
 */
export const ApplicantCard: React.FC<ApplicantCardProps> = ({
  packet, requiredSkillCodes, engagement, isUpdatingStatus, isConfirmingEngagement,
  onUpdateStatus, onEnsureEngagement, onConfirmEngagement,
}) => {
  const app = packet.application;
  const [activeTab, setActiveTab] = useState<ProofTabId>('video');
  const [brokenVideoIds, setBrokenVideoIds] = useState<Record<string, boolean>>({});
  const [isConfirmRowOpen, setIsConfirmRowOpen] = useState(false);
  const [rating, setRating] = useState<number>(engagement?.rating ?? 5);
  const [feedback, setFeedback] = useState<string>(engagement?.employerFeedback ?? '');

  const statusMeta = APPLICATION_STATUS_META[app.status];
  const claimById = new Map(packet.sharedSkillClaims.map((c) => [c.id, c]));
  const hasEvidenceGrant = packet.sharedEvidenceWithUrls !== undefined || packet.videoProofs !== undefined;
  const otherEvidences = (packet.sharedEvidenceWithUrls ?? []).filter((ev) => ev.mediaType !== 'VIDEO');
  const videoProofs: EmployerVideoProofDTO[] =
    packet.videoProofs ??
    (packet.sharedEvidenceWithUrls ?? [])
      .filter((ev) => ev.mediaType === 'VIDEO')
      .map((ev) => ({
        assetId: ev.id, skillClaimId: ev.skillClaimId, stepId: ev.stepId, playbackUrl: ev.playbackUrl,
        playbackProvider: ev.playbackProvider, mimeType: ev.mimeType, durationSec: ev.durationSec,
        sha256Hash: ev.sha256Hash, syncState: ev.syncState, captureSource: ev.captureSource, verificationReport: ev.verificationReport,
      }));

  const verifiedCredIds = new Set(packet.verifiedSkillProofs.map((p) => p.credentialId));
  const selfClaimedSkills = packet.sharedSkillClaims.filter((c) => !c.verifiedCredentialId || !verifiedCredIds.has(c.verifiedCredentialId));

  const handleOpenConfirmRow = async () => {
    if (!engagement && !(await onEnsureEngagement(app.id))) return;
    setIsConfirmRowOpen((prev) => !prev);
  };

  const handleSubmitEngagement = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEngagement = engagement ?? (await onEnsureEngagement(app.id));
    if (!targetEngagement) return;
    if (await onConfirmEngagement(app.id, targetEngagement.id, requiredSkillCodes, rating, feedback)) {
      setIsConfirmRowOpen(false);
    }
  };

  return (
    <article className="bg-[#FFFFFF] border border-[#EFECE6] rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-[#352F2A]">{packet.workerSummary.displayName}</h3>
            <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${statusMeta.badgeClass}`}>{statusMeta.label}</span>
            {app.matchScore !== undefined && (
              <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#FFF6EE] text-[#D47220] border border-[#FFD9B8] tabular-nums">{app.matchScore}% Match</span>
            )}
          </div>
          <div className="text-xs text-[#636160]">
            {packet.workerSummary.town}, {packet.workerSummary.district} · Applied {formatShortDate(app.appliedAt)}
          </div>
          {app.coverNote && <p className="text-xs italic text-[#352F2A] pt-0.5">"{app.coverNote}"</p>}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button type="button" disabled={isUpdatingStatus || app.status === 'SHORTLISTED' || app.status === 'HIRED'} onClick={() => void onUpdateStatus(app.id, 'SHORTLISTED')} className="px-3 py-1.5 rounded-xl border border-[#EFECE6] bg-[#FFFFFF] hover:bg-[#FAF5EF] disabled:opacity-45 text-xs font-semibold text-[#352F2A] transition-colors">
            Shortlist
          </button>
          <button type="button" disabled={isUpdatingStatus || app.status === 'HIRED'} onClick={() => void onUpdateStatus(app.id, 'HIRED')} className="px-3 py-1.5 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] disabled:opacity-45 text-white text-xs font-semibold transition-colors">
            Hire
          </button>
          <button type="button" disabled={isUpdatingStatus || app.status === 'REJECTED'} onClick={() => void onUpdateStatus(app.id, 'REJECTED')} className="px-3 py-1.5 rounded-xl border border-[#EFECE6] bg-[#FFFFFF] hover:bg-[#FFE2E2] hover:border-[#FFD0D0] hover:text-[#E5484D] disabled:opacity-45 text-xs font-semibold text-[#636160] transition-colors">
            Decline
          </button>
          {app.status === 'HIRED' && (engagement?.employerConfirmedAt ? (
            <span className="px-2.5 py-1.5 rounded-xl bg-[#E8F7EE] border border-[#CEECDA] text-xs font-semibold text-[#389461]">
              Work Done · {formatShortDate(engagement.employerConfirmedAt)}
            </span>
          ) : (
            <button type="button" disabled={isUpdatingStatus || isConfirmingEngagement} onClick={() => void handleOpenConfirmRow()} className="px-3 py-1.5 rounded-xl bg-[#389461] hover:bg-[#2F7D52] disabled:opacity-50 text-white text-xs font-semibold transition-colors">
              Confirm Work Done
            </button>
          ))}
        </div>
      </div>

      {app.status === 'HIRED' && isConfirmRowOpen && !engagement?.employerConfirmedAt && (
        <form onSubmit={handleSubmitEngagement} className="p-3.5 rounded-xl bg-[#FFF9F4] border border-[#FFD9B8] flex flex-wrap items-center gap-2.5">
          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#352F2A]">
            <Star className="w-3.5 h-3.5 text-[#FA9C4D]" />
            <span>Rating</span>
            <select value={rating} onChange={(e) => setRating(Number(e.target.value))} className="px-2 py-1 text-xs bg-[#FFFFFF] border border-[#EFECE6] rounded-lg">
              {[5, 4, 3, 2, 1].map((r) => <option key={r} value={r}>{r} / 5</option>)}
            </select>
          </label>
          <input type="text" value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Feedback on completed work..." className="flex-1 min-w-[180px] px-3 py-1.5 text-xs bg-[#FFFFFF] border border-[#EFECE6] rounded-xl text-[#352F2A] focus:outline-none focus:border-[#FA9C4D]" />
          <button type="submit" disabled={isConfirmingEngagement} className="px-3.5 py-1.5 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] disabled:opacity-50 text-white text-xs font-semibold transition-colors">
            {isConfirmingEngagement ? 'Saving...' : 'Save Confirmation'}
          </button>
          <button type="button" onClick={() => setIsConfirmRowOpen(false)} className="px-2.5 py-1.5 rounded-xl text-xs font-medium text-[#636160] hover:text-[#352F2A]">Cancel</button>
        </form>
      )}

      <div className="flex flex-wrap gap-1 border-b border-[#EFECE6]" role="tablist">
        {PROOF_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id} type="button" role="tab" aria-selected={isActive} onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 -mb-px transition-colors ${
                isActive ? 'border-[#FA9C4D] text-[#D47220]' : 'border-transparent text-[#636160] hover:text-[#352F2A]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'video' && (
        !hasEvidenceGrant ? (
          <MutedNotice text="Not shared by applicant." />
        ) : videoProofs.length === 0 && otherEvidences.length === 0 ? (
          <MutedNotice text="No uploaded video proofs available." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {videoProofs.map((vp) => {
              const claim = vp.skillClaimId ? claimById.get(vp.skillClaimId) : undefined;
              const taskLabel = claim ? claim.skillTitle : getStepTimestampLabel(vp.stepId, vp.durationSec);
              const playbackUrl = resolvePlaybackUrl(vp.playbackUrl);
              const showFallback = !playbackUrl || Boolean(brokenVideoIds[vp.assetId]);
              return (
                <div key={vp.assetId} className="p-3.5 rounded-xl bg-[#FBFAF9] border border-[#EFECE6] space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#352F2A] truncate">{taskLabel}</span>
                    {vp.durationSec !== undefined && vp.durationSec > 0 && (
                      <span className="text-[11px] text-[#636160] tabular-nums shrink-0">{vp.durationSec.toFixed(1)}s</span>
                    )}
                  </div>
                  {vp.verificationReport ? (
                    <VideoVerificationBadge report={vp.verificationReport} captureSource={vp.captureSource} showDetails />
                  ) : (
                    <VideoCaptureSourcePill source={vp.captureSource ?? 'FILE_UPLOAD'} />
                  )}
                  {!showFallback ? (
                    <video controls preload="metadata" src={playbackUrl} onError={() => setBrokenVideoIds((p) => ({ ...p, [vp.assetId]: true }))} className="w-full rounded-xl bg-black max-h-44" />
                  ) : (
                    <div className="p-3 rounded-xl bg-[#FFFFFF] border border-dashed border-[#D9D6D0] text-xs text-[#636160] flex items-center justify-between gap-2">
                      <span>{vp.playbackProvider === 'LOCAL_DEMO_FALLBACK' ? 'Local demo fallback clip (preview unavailable)' : 'Video preview unavailable'}</span>
                      {playbackUrl && (
                        <a href={playbackUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#FA9C4D] font-semibold hover:underline shrink-0">
                          <span>Open</span><ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            {otherEvidences.map((ev) => (
              <div key={ev.id} className="p-3.5 rounded-xl bg-[#FBFAF9] border border-[#EFECE6] flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#352F2A] capitalize">{ev.mediaType.toLowerCase()}: {getStepTimestampLabel(ev.stepId, ev.durationSec)}</span>
                <a href={resolvePlaybackUrl(ev.playbackUrl)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#FA9C4D] font-semibold hover:underline shrink-0">
                  <span>Open</span><ExternalLink className="w-3 h-3" />
                </a>
              </div>
            ))}
          </div>
        )
      )}

      {activeTab === 'skills' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#352F2A]">Verified Credentials</div>
            {packet.verifiedSkillProofs.length > 0 ? (
              <div className="space-y-2">
                {packet.verifiedSkillProofs.map((proof) => {
                  const cred = packet.sharedCredentials.find((c) => c.id === proof.credentialId);
                  return (
                    <div key={proof.credentialId} className="p-3.5 rounded-xl bg-[#F2FAF5] border border-[#CEECDA] flex flex-wrap items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="text-xs font-bold text-[#352F2A]">{proof.skillTitle} · <span className="font-mono">{proof.credentialCode}</span></div>
                        <div className="text-[11px] text-[#389461]">
                          {cred?.assessorDecisionId ? `Assessor Decision #${cred.assessorDecisionId.slice(0, 8)}` : 'Assessor PASS'}
                          {' · '}{proof.signatureVerified ? 'Signature valid' : 'Signature unverified'}
                          {' · '}Issued {formatShortDate(proof.issuedAt)}
                        </div>
                      </div>
                      <Link to={`/verify/${encodeURIComponent(proof.credentialCode)}`} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FFFFFF] border border-[#CEECDA] hover:bg-[#E8F7EE] text-xs font-semibold text-[#389461]">
                        <QrCode className="w-3.5 h-3.5" /><span>Verify</span>
                      </Link>
                    </div>
                  );
                })}
              </div>
            ) : (
              <MutedNotice text="No verified credentials shared." />
            )}
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#352F2A]">Self-Claimed Skills</div>
            {selfClaimedSkills.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {selfClaimedSkills.map((claim) => (
                  <div key={claim.id} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#FBFAF9] border border-[#EFECE6] text-xs">
                    <span className="font-semibold text-[#352F2A]">{claim.skillTitle}</span>
                    {claim.selfDeclaredYears !== undefined && <span className="text-[11px] text-[#636160]">{claim.selfDeclaredYears} yr</span>}
                    <ProvenanceBadge state={claim.provenanceState} />
                  </div>
                ))}
              </div>
            ) : (
              <MutedNotice text="No self-claimed skills listed." />
            )}
          </div>
        </div>
      )}

      {activeTab === 'learning' && (
        packet.academicPerformance ? (
          <div className="p-4 rounded-xl bg-[#FBFAF9] border border-[#EFECE6] space-y-3">
            <div className="text-xs font-semibold text-[#352F2A]">
              Completed Modules: {packet.academicPerformance.completedModulesCount} · Average Completion: {packet.academicPerformance.averageCompletionPercent}%
            </div>
            {packet.academicPerformance.records.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {packet.academicPerformance.records.map((rec) => (
                  <div key={rec.id} className="p-3 rounded-xl bg-[#FFFFFF] border border-[#EFECE6] text-xs">
                    <div className="font-semibold text-[#352F2A]">{rec.title}</div>
                    <div className="text-[11px] text-[#636160] mt-0.5">{rec.moduleCode} · {rec.status} ({rec.completionPercent}%)</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-[#636160]">No completed learning modules recorded yet.</div>
            )}
          </div>
        ) : (
          <MutedNotice text="Not shared by applicant" />
        )
      )}
    </article>
  );
};
