import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Briefcase, CheckCircle2, ClipboardCheck, LayoutDashboard, Plus, QrCode, Wrench, X } from 'lucide-react';
import {
  addSkillClaim, confirmWorkEngagement, flushKaushalSyncQueue, getSkillPassport,
  listJobs, listKaushalTasks, subscribeKaushalSyncState, upsertWorkerProfile,
} from '../services/kaushalApi';
import { getSyncQueueSummary, listLocalAttempts } from '../services/kaushalOfflineStorage';
import {
  JobPostingDTO, KaushalSkillPassportDTO, KaushalSyncStatus, KaushalTaskManifest,
  LocalAttemptRecord, SkillClaimDTO, SupportedLanguage, VideoVerificationReportDTO, WorkerAvailabilityStatus,
} from '../types';
import { KaushalNavItem, KaushalShell } from '../components/KaushalShell';
import { formatShortDate, KaushalSyncBadge, ProvenanceBadge, resolveKaushalIdentity } from '../components/kaushalUi';
import { VideoProofRecorderModal } from '../components/VideoProofRecorderModal';
import { CreateSkillClaimInput, WorkerSkillsPanel } from '../components/worker/WorkerSkillsPanel';
import { WorkerTasksPanel } from '../components/worker/WorkerTasksPanel';
import { WorkerJobsPanel } from '../components/worker/WorkerJobsPanel';

type WorkerTabId = 'overview' | 'skills' | 'tasks' | 'jobs';
type NoticeState = { kind: 'success' | 'error'; text: string } | null;
const isWorkerTabId = (value: string): value is WorkerTabId =>
  value === 'overview' || value === 'skills' || value === 'tasks' || value === 'jobs';
const SELECT_CLASS =
  'px-3 py-1.5 text-xs font-semibold bg-[#FBFAF9] border border-[#EFECE6] rounded-xl text-[#352F2A] focus:outline-none focus:border-[#FA9C4D]';
const CARD_CLASS = 'bg-[#FFFFFF] border border-[#EFECE6] rounded-2xl p-5';

/**
 * Worker Employment dashboard inside KaushalShell with Overview, Skills, Tasks, and Jobs tabs.
 */
export const KaushalPassportPage: React.FC = () => {
  const identity = useMemo(() => resolveKaushalIdentity('ADULT_WORKER'), []);
  const [activeTab, setActiveTab] = useState<WorkerTabId>('overview');
  const [passport, setPassport] = useState<KaushalSkillPassportDTO | null>(null);
  const [tasks, setTasks] = useState<KaushalTaskManifest[]>([]);
  const [jobs, setJobs] = useState<JobPostingDTO[]>([]);
  const [localAttempts, setLocalAttempts] = useState<LocalAttemptRecord[]>([]);
  const [syncStatus, setSyncStatus] = useState<KaushalSyncStatus>('SYNCED');
  const [queuedCount, setQueuedCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [notice, setNotice] = useState<NoticeState>(null);
  const [isAddSkillOpen, setIsAddSkillOpen] = useState(false);
  const [videoModalClaim, setVideoModalClaim] = useState<SkillClaimDTO | null>(null);
  const [appliedJobIds, setAppliedJobIds] = useState<Record<string, string>>({});
  const [localVideoPreviews, setLocalVideoPreviews] = useState<Record<string, string>>({});
  const previewUrlsRef = useRef<string[]>([]);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      await upsertWorkerProfile({
        accountId: identity.accountId, displayName: identity.displayName, district: identity.district,
        town: identity.town, preferredLanguage: identity.preferredLanguage, isAdultConfirmed: true,
      });
      const [passportData, taskList, jobList, locals, syncSummary] = await Promise.all([
        getSkillPassport({ accountId: identity.accountId }), listKaushalTasks(),
        listJobs({ status: 'OPEN' }), listLocalAttempts(), getSyncQueueSummary(),
      ]);
      setPassport(passportData);
      setTasks(taskList);
      setJobs(jobList);
      setLocalAttempts(locals);
      setSyncStatus(syncSummary.status);
      setQueuedCount(syncSummary.queuedCount);
    } catch (err) {
      setNotice({ kind: 'error', text: err instanceof Error ? err.message : 'Unable to load Skill Passport' });
    } finally {
      setIsLoading(false);
    }
  }, [identity]);

  useEffect(() => {
    void loadData();
    const unsubscribe = subscribeKaushalSyncState((detail) => {
      setSyncStatus(detail.status);
      setQueuedCount(detail.queuedCount);
    });
    return () => {
      unsubscribe();
      for (const url of previewUrlsRef.current) URL.revokeObjectURL(url);
    };
  }, [loadData]);

  const updateProfileField = async (
    patch: { availabilityStatus?: WorkerAvailabilityStatus; preferredLanguage?: SupportedLanguage },
    successText?: string
  ) => {
    if (!passport) return;
    try {
      const updated = await upsertWorkerProfile({ accountId: identity.accountId, workerProfileId: passport.workerProfile.id, ...patch });
      setPassport({ ...passport, workerProfile: updated });
      if (successText) setNotice({ kind: 'success', text: successText });
    } catch (err) {
      setNotice({ kind: 'error', text: err instanceof Error ? err.message : 'Failed to update profile' });
    }
  };

  const handleCreateClaim = async (input: CreateSkillClaimInput): Promise<boolean> => {
    if (!passport) return false;
    try {
      await addSkillClaim({ accountId: identity.accountId, workerProfileId: passport.workerProfile.id, ...input, claimType: 'CUSTOM_MANUAL' });
      setNotice({ kind: 'success', text: 'Skill added. Attach a video proof from the skill card.' });
      await loadData();
      return true;
    } catch (err) {
      setNotice({ kind: 'error', text: err instanceof Error ? err.message : 'Failed to save skill' });
      return false;
    }
  };

  const handleConfirmWork = async (engagementId: string) => {
    try {
      await confirmWorkEngagement(engagementId, { actorType: 'WORKER', actorAccountId: identity.accountId });
      setNotice({ kind: 'success', text: 'Work engagement confirmed.' });
      await loadData();
    } catch (err) {
      setNotice({ kind: 'error', text: err instanceof Error ? err.message : 'Failed to confirm engagement' });
    }
  };

  const unsyncedLocalAttempts = useMemo(() => {
    const syncedClientIds = new Set((passport?.attempts ?? []).map((a) => a.clientAttemptId));
    return localAttempts.filter((l) => !syncedClientIds.has(l.clientAttemptId));
  }, [localAttempts, passport]);

  const navItems: KaushalNavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'skills', label: 'Skills & Proof', icon: Wrench, count: passport?.selfClaims.length ?? 0 },
    { id: 'tasks', label: 'Tasks', icon: ClipboardCheck, count: tasks.length },
    { id: 'jobs', label: 'Find Work', icon: Briefcase, count: jobs.length },
  ];

  const kpis = [
    { label: 'Verified Credentials', value: passport?.verifiedCredentials.length ?? 0 },
    { label: 'Claimed Skills', value: passport?.selfClaims.length ?? 0 },
    { label: 'Confirmed Work', value: passport?.workHistory.length ?? 0 },
  ];

  return (
    <KaushalShell
      roleLabel="Employment"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={(id) => isWorkerTabId(id) && setActiveTab(id)}
      identity={identity}
      headerTitle={passport?.workerProfile.displayName || identity.displayName}
      headerSubtitle={`${passport?.workerProfile.town || identity.town}, ${passport?.workerProfile.district || identity.district}`}
      syncStatusBadge={<KaushalSyncBadge status={syncStatus} queuedCount={queuedCount} onSyncNow={() => void flushKaushalSyncQueue().then(loadData)} />}
      headerActions={
        <>
          <select
            aria-label="Availability"
            value={passport?.workerProfile.availabilityStatus || 'AVAILABLE'}
            onChange={(e) => {
              const status = e.target.value as WorkerAvailabilityStatus;
              void updateProfileField({ availabilityStatus: status }, `Availability updated to ${status.replace(/_/g, ' ').toLowerCase()}.`);
            }}
            className={SELECT_CLASS}
          >
            <option value="AVAILABLE">Available for Work</option>
            <option value="OPEN_TO_OFFERS">Open to Offers</option>
            <option value="ENGAGED">Currently Engaged</option>
            <option value="UNAVAILABLE">Unavailable</option>
          </select>
          <select aria-label="Language" value={passport?.workerProfile.preferredLanguage || identity.preferredLanguage} onChange={(e) => void updateProfileField({ preferredLanguage: e.target.value as SupportedLanguage })} className={SELECT_CLASS}>
            <option value="kn">ಕನ್ನಡ</option>
            <option value="hi">हिन्दी</option>
            <option value="en">English</option>
          </select>
          <button type="button" onClick={() => { setActiveTab('skills'); setIsAddSkillOpen(true); }} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-xs font-semibold transition-colors">
            <Plus className="w-3.5 h-3.5" />
            <span>Add Skill</span>
          </button>
        </>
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

        {isLoading && !passport ? (
          <div className={`${CARD_CLASS} p-10 text-center text-sm text-[#636160]`}>Loading Skill Passport...</div>
        ) : activeTab === 'overview' ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {kpis.map((kpi) => (
                <div key={kpi.label} className={CARD_CLASS}>
                  <div className="text-xs font-medium text-[#636160]">{kpi.label}</div>
                  <div className="text-2xl font-bold text-[#352F2A] mt-1 tabular-nums">{kpi.value}</div>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <section className={`${CARD_CLASS} space-y-4`}>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-[#352F2A]">Verified Credentials</h2>
                  <ProvenanceBadge state="ASSESSOR_VERIFIED" />
                </div>
                {passport?.verifiedCredentials.length ? (
                  <div className="space-y-3">
                    {passport.verifiedCredentials.map((cred) => (
                      <div key={cred.id} className="p-3.5 rounded-xl bg-[#FBFAF9] border border-[#EFECE6] flex items-center justify-between gap-3">
                        <div className="min-w-0 space-y-0.5">
                          <div className="text-sm font-semibold text-[#352F2A] truncate">{cred.skillTitle}</div>
                          <div className="text-xs text-[#636160]">{cred.tradeName} · {cred.credentialCode} · {formatShortDate(cred.issuedAt)}</div>
                        </div>
                        <Link to={`/verify/${encodeURIComponent(cred.credentialCode)}`} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FFFFFF] border border-[#EFECE6] hover:bg-[#FAF5EF] text-xs font-semibold text-[#352F2A] shrink-0">
                          <QrCode className="w-3.5 h-3.5 text-[#389461]" />
                          <span>Verify</span>
                        </Link>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-[#FBFAF9] border border-[#EFECE6] text-xs text-[#636160]">No verified credentials yet. Complete a practical task in the Tasks tab.</div>
                )}
              </section>
              <section className={`${CARD_CLASS} space-y-4`}>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-[#352F2A]">Work History</h2>
                  <ProvenanceBadge state="EMPLOYER_CONFIRMED" />
                </div>
                {passport?.workHistory.length ? (
                  <div className="space-y-3">
                    {passport.workHistory.map((work) => (
                      <div key={work.id} className="p-3.5 rounded-xl bg-[#FBFAF9] border border-[#EFECE6] space-y-2 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#352F2A]">{work.tradeCode} · {work.status}</span>
                          {work.rating !== undefined && <span className="px-2 py-0.5 rounded-md bg-[#FFF6EE] border border-[#FFD9B8] text-[#D47220] font-semibold">{work.rating}/5</span>}
                        </div>
                        <div className="text-[#636160]">{work.skillCodesConfirmed.join(', ') || 'General trade work'}</div>
                        {work.employerFeedback && <p className="italic text-[#352F2A]">"{work.employerFeedback}"</p>}
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#636160]">
                          <span>Employer: {formatShortDate(work.employerConfirmedAt)} · Worker: {formatShortDate(work.workerConfirmedAt)}</span>
                          {!work.workerConfirmedAt && (
                            <button type="button" onClick={() => void handleConfirmWork(work.id)} className="px-3 py-1 rounded-lg bg-[#FA9C4D] hover:bg-[#EB8833] text-white font-semibold">Confirm Work Completed</button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-[#FBFAF9] border border-[#EFECE6] text-xs text-[#636160]">No confirmed work records yet.</div>
                )}
              </section>
            </div>
            {(passport?.learningHistory.length ?? 0) > 0 && (
              <section className={`${CARD_CLASS} space-y-3`}>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-[#352F2A]">Learning History</h2>
                  <span className="text-[11px] text-[#636160]">Private unless shared when applying</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {passport?.learningHistory.map((rec) => (
                    <div key={rec.id} className="p-3 rounded-xl bg-[#FBFAF9] border border-[#EFECE6] text-xs">
                      <div className="font-semibold text-[#352F2A]">{rec.title}</div>
                      <div className="text-[#636160] mt-0.5">{rec.status} · {rec.completionPercent}% complete</div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        ) : activeTab === 'skills' ? (
          <WorkerSkillsPanel
            claims={passport?.selfClaims ?? []} isFormOpen={isAddSkillOpen} onToggleForm={setIsAddSkillOpen}
            onCreateClaim={handleCreateClaim} onAddVideoProof={setVideoModalClaim} localPreviewUrls={localVideoPreviews}
          />
        ) : activeTab === 'tasks' ? (
          <WorkerTasksPanel tasks={tasks} attempts={passport?.attempts ?? []} unsyncedLocalAttempts={unsyncedLocalAttempts} />
        ) : (
          <WorkerJobsPanel
            jobs={jobs} accountId={identity.accountId} workerProfileId={passport?.workerProfile.id}
            verifiedCredentials={passport?.verifiedCredentials ?? []} appliedJobIds={appliedJobIds}
            onApplied={(jobId, shareGrantId, jobTitle) => {
              setAppliedJobIds((prev) => ({ ...prev, [jobId]: shareGrantId }));
              setNotice({ kind: 'success', text: `Applied to "${jobTitle}" (ShareGrant ${shareGrantId.slice(0, 8)}).` });
            }}
          />
        )}
      </div>

      {videoModalClaim && (
        <VideoProofRecorderModal
          isOpen claim={videoModalClaim} accountId={identity.accountId} onClose={() => setVideoModalClaim(null)}
          onSuccess={(report: VideoVerificationReportDTO, localPreview) => {
            if (localPreview) {
              const url = URL.createObjectURL(localPreview.blob);
              previewUrlsRef.current.push(url);
              setLocalVideoPreviews((prev) => ({ ...prev, [localPreview.assetId]: url }));
            }
            setNotice({ kind: 'success', text: `Video proof attached (${report.verdict.replace(/_/g, ' ')}, Score ${report.score}/100).` });
            void loadData();
          }}
        />
      )}
    </KaushalShell>
  );
};
