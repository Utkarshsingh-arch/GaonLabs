import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Briefcase, CheckCircle2, MapPin, Plus, Users, X } from 'lucide-react';
import {
  confirmWorkEngagement, createOrGetEmployer, getEmployerJobApplicants,
  getJobMatches, listJobs, updateApplicationStatus,
} from '../services/kaushalApi';
import {
  EmployerAccountDTO, JobApplicationStatus, JobPostingDTO, JobPostingStatus,
  KaushalApplicantPacketDTO, WorkEngagementRecordDTO, WorkerJobMatchDTO,
} from '../types';
import { KaushalNavItem, KaushalShell } from '../components/KaushalShell';
import { formatCompensation, ProvenanceBadge, resolveKaushalIdentity } from '../components/kaushalUi';
import { ApplicantCard } from '../components/employer/ApplicantCard';
import { PostJobModal } from '../components/employer/PostJobModal';

type DetailTabId = 'applicants' | 'matches';
type NoticeState = { kind: 'success' | 'error'; text: string } | null;

const CARD_CLASS = 'bg-[#FFFFFF] border border-[#EFECE6] rounded-2xl';
const JOB_STATUS_CLASSES: Record<JobPostingStatus, string> = {
  OPEN: 'bg-[#E8F7EE] text-[#389461] border-[#CEECDA]',
  DRAFT: 'bg-amber-50 text-amber-800 border-amber-200',
  PAUSED: 'bg-[#FAF5EF] text-[#636160] border-[#E5E0D8]',
  FILLED: 'bg-[#FFF6EE] text-[#D47220] border-[#FFD9B8]',
  CLOSED: 'bg-[#FAF5EF] text-[#9E9B97] border-[#E5E0D8]',
};

/**
 * Employer workspace inside KaushalShell with posted jobs rail, applicant proof packets, and explainable shortlist.
 */
export const EmployerPortalPage: React.FC = () => {
  const identity = useMemo(() => resolveKaushalIdentity('EMPLOYER'), []);
  const [employer, setEmployer] = useState<EmployerAccountDTO | null>(null);
  const [jobs, setJobs] = useState<JobPostingDTO[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<DetailTabId>('applicants');
  const [preferredSkillsByJobId, setPreferredSkillsByJobId] = useState<Record<string, string[]>>({});
  const [applicants, setApplicants] = useState<KaushalApplicantPacketDTO[]>([]);
  const [matches, setMatches] = useState<WorkerJobMatchDTO[]>([]);
  const [engagementsByAppId, setEngagementsByAppId] = useState<Record<string, WorkEngagementRecordDTO>>({});
  const [isLoadingJobs, setIsLoadingJobs] = useState(true);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [busyStatusAppId, setBusyStatusAppId] = useState<string | null>(null);
  const [busyConfirmAppId, setBusyConfirmAppId] = useState<string | null>(null);
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [notice, setNotice] = useState<NoticeState>(null);

  const loadEmployerAndJobs = useCallback(async () => {
    setIsLoadingJobs(true);
    try {
      const [emp, openJobs] = await Promise.all([
        createOrGetEmployer({
          accountId: identity.accountId, organizationName: identity.organizationName, contactName: identity.displayName,
          businessType: identity.businessType, district: identity.district, town: identity.town,
        }),
        listJobs({ status: 'OPEN' }),
      ]);
      setEmployer(emp);
      setJobs(openJobs);
      setSelectedJobId((prev) => {
        if (prev && openJobs.some((j) => j.id === prev)) return prev;
        return (openJobs.find((j) => j.employerAccountId === emp.id) ?? openJobs[0])?.id ?? null;
      });
    } catch (err) {
      setNotice({ kind: 'error', text: err instanceof Error ? err.message : 'Unable to load Employer Portal.' });
    } finally {
      setIsLoadingJobs(false);
    }
  }, [identity]);

  useEffect(() => { void loadEmployerAndJobs(); }, [loadEmployerAndJobs]);

  const selectedJob = useMemo(() => jobs.find((j) => j.id === selectedJobId) ?? null, [jobs, selectedJobId]);
  const isSelectedJobOwned = Boolean(employer && selectedJob && selectedJob.employerAccountId === employer.id);

  const loadJobDetails = useCallback(async (job: JobPostingDTO, emp: EmployerAccountDTO | null, preferredSkillCodes?: string[]) => {
    setIsLoadingDetails(true);
    try {
      const isOwned = Boolean(emp && job.employerAccountId === emp.id);
      const [shortlistData, applicantPackets] = await Promise.all([
        getJobMatches(job.id, preferredSkillCodes?.length ? { preferredSkillCodes } : undefined),
        isOwned && emp ? getEmployerJobApplicants(job.id, emp.id) : Promise.resolve<KaushalApplicantPacketDTO[]>([]),
      ]);
      setMatches(shortlistData);
      setApplicants(applicantPackets);
    } catch (err) {
      setNotice({ kind: 'error', text: err instanceof Error ? err.message : 'Failed to load job details.' });
    } finally {
      setIsLoadingDetails(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedJob) {
      setApplicants([]);
      setMatches([]);
      return;
    }
    void loadJobDetails(selectedJob, employer, preferredSkillsByJobId[selectedJob.id]);
  }, [selectedJob, employer, preferredSkillsByJobId, loadJobDetails]);

  const handleUpdateApplicationStatus = async (applicationId: string, status: JobApplicationStatus): Promise<boolean> => {
    if (!employer || !selectedJob) return false;
    setBusyStatusAppId(applicationId);
    try {
      const res = await updateApplicationStatus(applicationId, { status, employerAccountId: employer.id });
      if (res.workEngagement) setEngagementsByAppId((prev) => ({ ...prev, [applicationId]: res.workEngagement! }));
      setNotice({ kind: 'success', text: `Application updated to ${status === 'REJECTED' ? 'DECLINED' : status}.` });
      await loadJobDetails(selectedJob, employer, preferredSkillsByJobId[selectedJob.id]);
      return true;
    } catch (err) {
      setNotice({ kind: 'error', text: err instanceof Error ? err.message : 'Failed to update status.' });
      return false;
    } finally {
      setBusyStatusAppId(null);
    }
  };

  const handleEnsureEngagement = async (applicationId: string): Promise<WorkEngagementRecordDTO | null> => {
    if (engagementsByAppId[applicationId]) return engagementsByAppId[applicationId];
    if (!employer) return null;
    setBusyStatusAppId(applicationId);
    try {
      const res = await updateApplicationStatus(applicationId, { status: 'HIRED', employerAccountId: employer.id });
      if (!res.workEngagement) return null;
      setEngagementsByAppId((prev) => ({ ...prev, [applicationId]: res.workEngagement! }));
      return res.workEngagement;
    } catch (err) {
      setNotice({ kind: 'error', text: err instanceof Error ? err.message : 'Failed to load work engagement.' });
      return null;
    } finally {
      setBusyStatusAppId(null);
    }
  };

  const handleConfirmEngagement = async (
    applicationId: string, engagementId: string, skillCodes: string[], rating: number, feedback: string
  ): Promise<boolean> => {
    setBusyConfirmAppId(applicationId);
    try {
      const updated = await confirmWorkEngagement(engagementId, {
        actorType: 'EMPLOYER', actorAccountId: identity.accountId, skillCodesConfirmed: skillCodes,
        feedback: feedback.trim() || 'Completed installation safely on site.', rating,
      });
      setEngagementsByAppId((prev) => ({ ...prev, [applicationId]: updated }));
      setNotice({ kind: 'success', text: 'Work completion confirmed and recorded on worker passport.' });
      return true;
    } catch (err) {
      setNotice({ kind: 'error', text: err instanceof Error ? err.message : 'Failed to confirm work completion.' });
      return false;
    } finally {
      setBusyConfirmAppId(null);
    }
  };

  const navItems: KaushalNavItem[] = [
    { id: 'jobs', label: 'Jobs & Applicants', icon: Briefcase, count: jobs.length },
    { id: 'post', label: 'Post a Job', icon: Plus },
  ];
  const headerSubtitle = `${employer?.town || identity.town}, ${employer?.district || identity.district} • ${employer?.businessType || identity.businessType}`;

  return (
    <KaushalShell
      roleLabel="Employer"
      navItems={navItems}
      activeTab="jobs"
      onTabChange={(id) => { if (id === 'post') setIsPostModalOpen(true); }}
      identity={identity}
      headerTitle={employer?.organizationName || identity.organizationName}
      headerSubtitle={headerSubtitle}
      headerActions={
        <button type="button" onClick={() => setIsPostModalOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-xs font-semibold transition-colors">
          <Plus className="w-3.5 h-3.5" /><span>Post a Job</span>
        </button>
      }
    >
      <div className="space-y-5">
        {notice && (
          <div className={`p-3 rounded-xl border text-xs font-medium flex items-center justify-between gap-2 ${notice.kind === 'success' ? 'bg-[#E8F7EE] border-[#CEECDA] text-[#389461]' : 'bg-[#FFE2E2] border-[#FFD0D0] text-[#E5484D]'}`}>
            <span className="flex items-center gap-2">
              {notice.kind === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
              <span>{notice.text}</span>
            </span>
            <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss message"><X className="w-4 h-4" /></button>
          </div>
        )}

        {isLoadingJobs ? (
          <div className={`${CARD_CLASS} p-10 text-center text-sm text-[#636160]`}>Loading posted jobs...</div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <aside className={`lg:col-span-4 ${CARD_CLASS} p-4 space-y-3`}>
              <h2 className="text-sm font-bold text-[#352F2A]">Posted Jobs ({jobs.length})</h2>
              {jobs.length === 0 ? (
                <div className="p-4 rounded-xl bg-[#FBFAF9] border border-[#EFECE6] space-y-3 text-center">
                  <p className="text-xs text-[#636160]">No posted jobs yet.</p>
                  <button type="button" onClick={() => setIsPostModalOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-xs font-semibold transition-colors">
                    <Plus className="w-3.5 h-3.5" /><span>Post a Job</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {jobs.map((job) => {
                    const isSelected = job.id === selectedJobId;
                    const isOwned = Boolean(employer && job.employerAccountId === employer.id);
                    return (
                      <button
                        key={job.id} type="button" onClick={() => setSelectedJobId(job.id)}
                        className={`w-full p-3.5 rounded-xl border text-left transition-colors space-y-1.5 ${isSelected ? 'bg-[#FFF6EE] border-[#FA9C4D]' : 'bg-[#FBFAF9] border-[#EFECE6] hover:bg-[#FAF5EF]'}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-bold text-[#352F2A] line-clamp-1">{job.title}</span>
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border shrink-0 ${JOB_STATUS_CLASSES[job.status]}`}>{job.status}</span>
                        </div>
                        <div className="text-[11px] font-medium text-[#352F2A] tabular-nums">{formatCompensation(job.compensationMinInr, job.compensationMaxInr, job.compensationUnit)}</div>
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[#636160]">
                          <span className="inline-flex items-center gap-1 truncate"><MapPin className="w-3 h-3 text-[#FA9C4D] shrink-0" /><span className="truncate">{job.town}, {job.district}</span></span>
                          {isOwned && <span className="text-[10px] font-semibold text-[#D47220] shrink-0">Your post</span>}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </aside>

            <section className="lg:col-span-8 space-y-4">
              {selectedJob ? (
                <>
                  <div className={`${CARD_CLASS} p-5 space-y-3`}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-lg font-bold text-[#352F2A]">{selectedJob.title}</h2>
                          <ProvenanceBadge state={selectedJob.minimumProvenance} />
                        </div>
                        <div className="text-xs text-[#636160]">
                          {selectedJob.tradeCode} · {selectedJob.town}, {selectedJob.district} · {formatCompensation(selectedJob.compensationMinInr, selectedJob.compensationMaxInr, selectedJob.compensationUnit)} · {selectedJob.openingsCount} opening{selectedJob.openingsCount === 1 ? '' : 's'}
                        </div>
                      </div>
                      <div className="flex gap-1 p-1 rounded-xl bg-[#FAF5EF] border border-[#EFECE6] shrink-0">
                        {([
                          { id: 'applicants', label: `Applicants (${applicants.length})` },
                          { id: 'matches', label: `Matched Candidates (${matches.length})` },
                        ] as const).map((tab) => (
                          <button
                            key={tab.id} type="button" onClick={() => setDetailTab(tab.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${detailTab === tab.id ? 'bg-[#FFFFFF] text-[#352F2A] shadow-soft-sm' : 'text-[#636160] hover:text-[#352F2A]'}`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    {selectedJob.requiredSkillCodes.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="text-[#636160] font-medium">Mandatory:</span>
                        {selectedJob.requiredSkillCodes.map((code) => (
                          <span key={code} className="px-2 py-0.5 rounded-md bg-[#FBFAF9] border border-[#EFECE6] font-mono text-[#352F2A]">{code}</span>
                        ))}
                      </div>
                    )}
                  </div>

                  {detailTab === 'applicants' ? (
                    !isSelectedJobOwned ? (
                      <div className={`${CARD_CLASS} p-6 text-xs text-[#636160]`}>Applicant proof packets are restricted to the employer account that created this job posting.</div>
                    ) : isLoadingDetails ? (
                      <div className={`${CARD_CLASS} p-6 text-xs text-[#636160]`}>Loading applicants...</div>
                    ) : applicants.length === 0 ? (
                      <div className={`${CARD_CLASS} p-8 text-center space-y-2`}>
                        <Users className="w-6 h-6 text-[#9E9B97] mx-auto" />
                        <div className="text-sm font-semibold text-[#352F2A]">No applicants yet</div>
                        <p className="text-xs text-[#636160]">Workers who apply from Find Work appear here with their shared proofs.</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {applicants.map((packet) => (
                          <ApplicantCard
                            key={packet.application.id} packet={packet} requiredSkillCodes={selectedJob.requiredSkillCodes}
                            engagement={engagementsByAppId[packet.application.id]} isUpdatingStatus={busyStatusAppId === packet.application.id}
                            isConfirmingEngagement={busyConfirmAppId === packet.application.id} onUpdateStatus={handleUpdateApplicationStatus}
                            onEnsureEngagement={handleEnsureEngagement} onConfirmEngagement={handleConfirmEngagement}
                          />
                        ))}
                      </div>
                    )
                  ) : isLoadingDetails ? (
                    <div className={`${CARD_CLASS} p-6 text-xs text-[#636160]`}>Loading candidate matches...</div>
                  ) : matches.length === 0 ? (
                    <div className={`${CARD_CLASS} p-6 text-xs text-[#636160]`}>No matching candidates found yet.</div>
                  ) : (
                    <div className="space-y-3">
                      {matches.map((item) => {
                        const exp = item.matchExplanation;
                        const mandatoryMet = exp.mandatoryMet ?? exp.matchedSkills.filter((m) => m.meetsMinimum).map((m) => m.skillTitle);
                        const skillGaps = exp.missingMandatory ?? exp.missingSkills ?? [];
                        return (
                          <div key={item.workerProfile.id} className={`${CARD_CLASS} p-5 space-y-3`}>
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <h3 className="text-sm font-bold text-[#352F2A]">{item.workerProfile.displayName}</h3>
                                <div className="text-xs text-[#636160] mt-0.5">
                                  {item.workerProfile.town}, {item.workerProfile.district} · {item.workerProfile.availabilityStatus.replace(/_/g, ' ')}
                                  {exp.distanceKm !== undefined ? ` · ${exp.distanceKm} km away` : ''}
                                </div>
                              </div>
                              <span className="px-2.5 py-1 rounded-lg bg-[#FFF6EE] border border-[#FFD9B8] text-xs font-bold text-[#D47220] tabular-nums">{item.matchScore}/100 Match</span>
                            </div>
                            <div className="flex flex-wrap gap-2 text-[11px]">
                              <span className="px-2.5 py-1 rounded-md bg-[#E8F7EE] border border-[#CEECDA] text-[#389461] font-semibold">Mandatory met: {mandatoryMet.length}</span>
                              {skillGaps.length > 0 ? (
                                <span className="px-2.5 py-1 rounded-md bg-[#FFE2E2] border border-[#FFD0D0] text-[#E5484D] font-semibold">Gaps: {skillGaps.join(', ')}</span>
                              ) : (
                                <span className="px-2.5 py-1 rounded-md bg-[#FBFAF9] border border-[#EFECE6] text-[#636160] font-medium">No mandatory gaps</span>
                              )}
                            </div>
                            {exp.reasons.length > 0 && (
                              <ul className="list-disc pl-5 text-xs text-[#636160] space-y-0.5">{exp.reasons.map((reason, idx) => <li key={idx}>{reason}</li>)}</ul>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : (
                <div className={`${CARD_CLASS} p-8 text-center text-xs text-[#636160]`}>Select a job from the left or post a new job to review applicants and matches.</div>
              )}
            </section>
          </div>
        )}
      </div>

      <PostJobModal
        isOpen={isPostModalOpen} employer={employer} accountId={identity.accountId}
        defaultDistrict={identity.district} defaultTown={identity.town} preferredLanguage={identity.preferredLanguage}
        onClose={() => setIsPostModalOpen(false)}
        onJobCreated={(createdJob, preferredSkillCodes) => {
          setJobs((prev) => [createdJob, ...prev]);
          if (preferredSkillCodes?.length) setPreferredSkillsByJobId((prev) => ({ ...prev, [createdJob.id]: preferredSkillCodes }));
          setSelectedJobId(createdJob.id);
          setDetailTab('matches');
          setNotice({ kind: 'success', text: `Published "${createdJob.title}".` });
        }}
      />
    </KaushalShell>
  );
};
