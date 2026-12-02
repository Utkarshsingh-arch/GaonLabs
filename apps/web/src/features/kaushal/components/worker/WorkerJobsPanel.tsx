import React, { useEffect, useState } from 'react';
import { Briefcase, CheckCircle2, MapPin, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { applyToJob, getJobMatches } from '../../services/kaushalApi';
import { JobPostingDTO, PortableCredentialDTO, ShareGrantScope, WorkerJobMatchDTO } from '../../types';
import { formatCompensation } from '../kaushalUi';

const TRADE_LABELS: Record<string, string> = {
  GENERAL: 'General', ELECTRICAL: 'Electrical', PLUMBING: 'Plumbing', SOLAR: 'Solar PV',
  CARPENTRY: 'Carpentry', MASONRY: 'Masonry', TAILORING: 'Tailoring & Apparel',
  WELDING: 'Welding & Fabrication', AGRI_TECH: 'Agriculture Equipment',
};

const getEmployerOrTrade = (job: JobPostingDTO): string =>
  'employerName' in job && typeof job.employerName === 'string' && job.employerName
    ? job.employerName
    : TRADE_LABELS[job.tradeCode] ?? job.tradeCode.replace(/_/g, ' ');

const formatSkillLabel = (code: string): string => code.replace(/^elec-/, '').replace(/-/g, ' ');

const ConsentRow: React.FC<{
  checked: boolean;
  onChange: (checked: boolean) => void;
  title: string;
  description: string;
  children?: React.ReactNode;
}> = ({ checked, onChange, title, description, children }) => (
  <div className="p-3 rounded-xl bg-[#FBFAF9] border border-[#EFECE6] text-xs space-y-2">
    <label className="flex items-start gap-2.5 cursor-pointer">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 rounded border-[#D9D6D0] text-[#FA9C4D] focus:ring-[#FA9C4D]" />
      <span>
        <strong className="block text-[#352F2A]">{title}</strong>
        <span className="text-[11px] text-[#636160]">{description}</span>
      </span>
    </label>
    {children}
  </div>
);

export interface WorkerJobsPanelProps {
  jobs: JobPostingDTO[];
  accountId: string;
  workerProfileId?: string;
  verifiedCredentials: PortableCredentialDTO[];
  appliedJobIds: Record<string, string>;
  onApplied: (jobId: string, shareGrantId: string, jobTitle: string) => void;
}

/**
 * Displays open local jobs with worker fit summaries and consent-scoped applications.
 */
export const WorkerJobsPanel: React.FC<WorkerJobsPanelProps> = ({
  jobs, accountId, workerProfileId, verifiedCredentials, appliedJobIds, onApplied,
}) => {
  const [matchByJobId, setMatchByJobId] = useState<Record<string, WorkerJobMatchDTO | null>>({});
  const [applyModalJob, setApplyModalJob] = useState<JobPostingDTO | null>(null);
  const [coverNote, setCoverNote] = useState('');
  const [shareVideoProof, setShareVideoProof] = useState(true);
  const [shareVerifiedCredentials, setShareVerifiedCredentials] = useState(true);
  const [selectedCredentialIds, setSelectedCredentialIds] = useState<string[]>([]);
  const [shareLearningPerformance, setShareLearningPerformance] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);

  useEffect(() => {
    if (!workerProfileId || jobs.length === 0) return;
    let cancelled = false;
    void Promise.all(
      jobs.map(async (job) => {
        try {
          const matches = await getJobMatches(job.id, { workerProfileId });
          return [job.id, matches[0] ?? null] as const;
        } catch {
          return [job.id, null] as const;
        }
      })
    ).then((entries) => {
      if (!cancelled) setMatchByJobId(Object.fromEntries(entries));
    });
    return () => { cancelled = true; };
  }, [jobs, workerProfileId]);

  const openApplyModal = (job: JobPostingDTO) => {
    setApplyModalJob(job);
    setCoverNote('');
    setShareVideoProof(true);
    setShareVerifiedCredentials(true);
    setShareLearningPerformance(false);
    setSelectedCredentialIds(verifiedCredentials.map((c) => c.id));
    setApplyError(null);
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyModalJob) return;
    if (!workerProfileId) {
      setApplyError('Worker profile is not ready yet. Reload and try again.');
      return;
    }
    const grantedScopes: ShareGrantScope[] = ['PROFILE_SUMMARY'];
    if (shareVideoProof) grantedScopes.push('EVIDENCE_PREVIEW');
    if (shareVerifiedCredentials) grantedScopes.push('VERIFIED_CREDENTIALS');

    setIsApplying(true);
    setApplyError(null);
    try {
      const result = await applyToJob(applyModalJob.id, {
        accountId, workerProfileId, coverNote: coverNote.trim() || undefined,
        grantedScopes, credentialIds: shareVerifiedCredentials ? selectedCredentialIds : [],
        shareAcademicPerformance: shareLearningPerformance,
      });
      onApplied(applyModalJob.id, result.shareGrant.id, applyModalJob.title);
      setApplyModalJob(null);
    } catch (err) {
      setApplyError(err instanceof Error ? err.message : 'Failed to submit application');
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-base font-bold text-[#352F2A]">Open Local Jobs</h2>
        <p className="text-xs text-[#636160] mt-0.5">Check skill fit and choose which proofs to share when applying.</p>
      </div>

      {jobs.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {jobs.map((job) => {
            const match = matchByJobId[job.id];
            const exp = match?.matchExplanation;
            const mandatoryMet = exp?.mandatoryMet ?? [];
            const missingMandatory = exp?.missingMandatory ?? [];
            const preferredMatched = exp?.preferredMatched ?? [];
            const preferredMissing = exp?.preferredMissing ?? [];

            return (
              <div key={job.id} className="bg-[#FFFFFF] border border-[#EFECE6] rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[#352F2A]">{job.title}</h3>
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#636160] mt-0.5">
                        <span>{getEmployerOrTrade(job)}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3 text-[#FA9C4D]" />{job.town}, {job.district}</span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-bold text-[#352F2A] tabular-nums">{formatCompensation(job.compensationMinInr, job.compensationMaxInr, job.compensationUnit)}</div>
                      <div className="text-[11px] text-[#636160]">{job.openingsCount} opening{job.openingsCount === 1 ? '' : 's'}</div>
                    </div>
                  </div>
                  <p className="text-xs text-[#636160] line-clamp-2 leading-relaxed">{job.description}</p>
                  <div className="p-3 rounded-xl bg-[#FBFAF9] border border-[#EFECE6] space-y-1 text-[11px] text-[#636160]">
                    {match ? (
                      <>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#352F2A]">Skill Match</span>
                          <span className="px-2 py-0.5 rounded-md font-semibold bg-[#FFF6EE] text-[#D47220] border border-[#FFD9B8] tabular-nums">{match.matchScore}% match</span>
                        </div>
                        <div>
                          <strong className="text-[#352F2A]">Mandatory:</strong> {mandatoryMet.length} met
                          {missingMandatory.length > 0 ? `, ${missingMandatory.length} gap (${missingMandatory.map(formatSkillLabel).join(', ')})` : ''}
                        </div>
                        {(preferredMatched.length > 0 || preferredMissing.length > 0) && (
                          <div>
                            <strong className="text-[#352F2A]">Preferred:</strong> {preferredMatched.length} matched
                            {preferredMissing.length > 0 ? `, ${preferredMissing.length} missing` : ''}
                          </div>
                        )}
                        {exp?.learningTopicLinks && exp.learningTopicLinks.length > 0 && (
                          <div className="pt-0.5 flex flex-wrap gap-2">
                            {exp.learningTopicLinks.map((link) => (
                              <Link key={link.moduleCode} to={link.route} className="font-semibold text-[#FA9C4D] hover:underline">Learn: {link.title}</Link>
                            ))}
                          </div>
                        )}
                      </>
                    ) : (
                      <div>
                        <strong className="text-[#352F2A]">Required:</strong>{' '}
                        {job.requiredSkillCodes.length > 0 ? job.requiredSkillCodes.map(formatSkillLabel).join(', ') : 'General experience'}
                      </div>
                    )}
                  </div>
                </div>
                <div className="pt-2 border-t border-[#EFECE6] flex items-center justify-end">
                  {appliedJobIds[job.id] ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E8F7EE] border border-[#CEECDA] text-xs font-semibold text-[#389461]">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Applied</span>
                    </span>
                  ) : (
                    <button type="button" onClick={() => openApplyModal(job)} className="px-4 py-2 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-xs font-semibold transition-colors">
                      Apply
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-[#FFFFFF] border border-[#EFECE6] rounded-2xl p-8 text-center space-y-2">
          <Briefcase className="w-6 h-6 text-[#9E9B97] mx-auto" />
          <div className="text-sm font-semibold text-[#352F2A]">No open local jobs yet</div>
          <p className="text-xs text-[#636160]">New vacancies from local employers appear here.</p>
        </div>
      )}

      {applyModalJob && (
        <div className="fixed inset-0 z-50 bg-[#231F1C]/45 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-lg w-full bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-6 shadow-soft-lg space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#352F2A]">Apply & Share Proof</h3>
                <p className="text-xs text-[#636160] mt-0.5">{applyModalJob.title} · {applyModalJob.town}, {applyModalJob.district}</p>
              </div>
              <button type="button" onClick={() => setApplyModalJob(null)} aria-label="Close apply modal" className="p-1.5 rounded-lg hover:bg-[#FBFAF9] text-[#636160]"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSubmitApplication} className="space-y-3">
              <ConsentRow checked={shareVideoProof} onChange={setShareVideoProof} title="Share video proof" description="Allow employer playback of attached demonstration clips." />
              <ConsentRow checked={shareVerifiedCredentials} onChange={setShareVerifiedCredentials} title="Share verified credentials" description="Include assessor-verified credential records.">
                {shareVerifiedCredentials && verifiedCredentials.length > 0 && (
                  <div className="pl-6 space-y-1">
                    {verifiedCredentials.map((cred) => (
                      <label key={cred.id} className="flex items-center gap-2 text-[11px] text-[#352F2A]">
                        <input
                          type="checkbox"
                          checked={selectedCredentialIds.includes(cred.id)}
                          onChange={(e) => setSelectedCredentialIds((prev) => (e.target.checked ? [...prev, cred.id] : prev.filter((id) => id !== cred.id)))}
                        />
                        <span>{cred.skillTitle} ({cred.credentialCode})</span>
                      </label>
                    ))}
                  </div>
                )}
              </ConsentRow>
              <ConsentRow checked={shareLearningPerformance} onChange={setShareLearningPerformance} title="Share learning performance" description="Optional: share completed training modules and scores." />
              <div>
                <label className="block text-xs font-semibold text-[#352F2A] mb-1">Cover Note (Optional)</label>
                <textarea rows={2} value={coverNote} onChange={(e) => setCoverNote(e.target.value)} placeholder="Availability or relevant site experience..." className="w-full px-3 py-2 text-xs bg-[#FBFAF9] border border-[#EFECE6] rounded-xl text-[#352F2A] focus:outline-none focus:border-[#FA9C4D]" />
              </div>
              {applyError && <div className="p-2.5 rounded-xl bg-[#FFE2E2] border border-[#FFD0D0] text-xs font-medium text-[#E5484D]">{applyError}</div>}
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setApplyModalJob(null)} className="px-3.5 py-2 rounded-xl border border-[#EFECE6] text-xs font-medium text-[#636160]">Cancel</button>
                <button type="submit" disabled={isApplying} className="px-4 py-2 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] disabled:opacity-50 text-white text-xs font-semibold transition-colors">
                  {isApplying ? 'Submitting...' : 'Submit Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
