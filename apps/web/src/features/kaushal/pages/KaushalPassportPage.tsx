import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Cpu,
  FileCheck2,
  GraduationCap,
  MapPin,
  Plus,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Video,
  Wrench,
  X,
} from 'lucide-react';
import {
  addLearningRecord,
  addSkillClaim,
  applyToJob,
  confirmWorkEngagement,
  flushKaushalSyncQueue,
  getJobMatches,
  getSkillPassport,
  listJobs,
  listKaushalTasks,
  subscribeKaushalSyncState,
  upsertWorkerProfile,
} from '../services/kaushalApi';
import { getSyncQueueSummary, listLocalAttempts } from '../services/kaushalOfflineStorage';
import {
  JobPostingDTO,
  KaushalSkillPassportDTO,
  KaushalSyncStatus,
  KaushalTaskManifest,
  LocalAttemptRecord,
  ShareGrantScope,
  SkillClaimDTO,
  SupportedLanguage,
  VideoVerificationReportDTO,
  WorkerAvailabilityStatus,
  WorkerJobMatchDTO,
} from '../types';
import {
  formatCompensation,
  formatShortDate,
  KaushalSyncBadge,
  ProvenanceBadge,
  resolveKaushalIdentity,
  VideoCaptureSourcePill,
  VideoVerificationBadge,
} from '../components/kaushalUi';
import { VideoProofRecorderModal } from '../components/VideoProofRecorderModal';

const TRADE_CATEGORY_OPTIONS = [
  { code: 'GENERAL', name: 'General / Custom' },
  { code: 'ELECTRICAL', name: 'Electrical' },
  { code: 'PLUMBING', name: 'Plumbing' },
  { code: 'SOLAR', name: 'Solar PV' },
  { code: 'CARPENTRY', name: 'Carpentry' },
  { code: 'MASONRY', name: 'Masonry' },
  { code: 'TAILORING', name: 'Tailoring & Apparel' },
  { code: 'WELDING', name: 'Welding & Fabrication' },
  { code: 'AGRI_TECH', name: 'Agriculture Equipment' },
] as const;

export const KaushalPassportPage: React.FC = () => {
  const identity = useMemo(() => resolveKaushalIdentity('ADULT_WORKER'), []);

  const [passport, setPassport] = useState<KaushalSkillPassportDTO | null>(null);
  const [tasks, setTasks] = useState<KaushalTaskManifest[]>([]);
  const [jobs, setJobs] = useState<JobPostingDTO[]>([]);
  const [localAttempts, setLocalAttempts] = useState<LocalAttemptRecord[]>([]);
  const [syncStatus, setSyncStatus] = useState<KaushalSyncStatus>('SYNCED');
  const [queuedCount, setQueuedCount] = useState<number>(0);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  // Add Self-Claim form state (free-text manual skill entry)
  const [showClaimForm, setShowClaimForm] = useState<boolean>(false);
  const [claimTradeCode, setClaimTradeCode] = useState<string>('GENERAL');
  const [claimSkillTitle, setClaimSkillTitle] = useState<string>('');
  const [claimYears, setClaimYears] = useState<string>('');
  const [claimDesc, setClaimDesc] = useState<string>('');
  const [isSubmittingClaim, setIsSubmittingClaim] = useState<boolean>(false);
  const [videoModalClaim, setVideoModalClaim] = useState<SkillClaimDTO | null>(null);

  // Job match inspection
  const [matchByJobId, setMatchByJobId] = useState<Record<string, WorkerJobMatchDTO | null>>({});

  // Apply modal state (explicit ShareGrant consent)
  const [applyModalJob, setApplyModalJob] = useState<JobPostingDTO | null>(null);
  const [coverNote, setCoverNote] = useState<string>('');
  const [shareVideoProof, setShareVideoProof] = useState<boolean>(true);
  const [shareVerifiedCredentials, setShareVerifiedCredentials] = useState<boolean>(true);
  const [selectedCredentialIds, setSelectedCredentialIds] = useState<string[]>([]);
  const [shareAcademicPerformance, setShareAcademicPerformance] = useState<boolean>(false);
  const [isApplying, setIsApplying] = useState<boolean>(false);
  const [appliedJobIds, setAppliedJobIds] = useState<Record<string, string>>({});

  const loadData = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      await upsertWorkerProfile({
        accountId: identity.accountId,
        displayName: identity.displayName,
        district: identity.district,
        town: identity.town,
        preferredLanguage: identity.preferredLanguage,
        isAdultConfirmed: true,
      });

      const [passportData, taskList, jobList, locals, syncSummary] = await Promise.all([
        getSkillPassport({ accountId: identity.accountId }),
        listKaushalTasks(),
        listJobs({ status: 'OPEN' }),
        listLocalAttempts(),
        getSyncQueueSummary(),
      ]);

      setPassport(passportData);
      setTasks(taskList);
      setJobs(jobList);
      setLocalAttempts(locals);
      setSyncStatus(syncSummary.status);
      setQueuedCount(syncSummary.queuedCount);
      setSelectedCredentialIds(passportData.verifiedCredentials.map((c) => c.id));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to load Kaushal Skill Passport';
      setErrorMessage(message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    const unsubscribe = subscribeKaushalSyncState((detail) => {
      setSyncStatus(detail.status);
      setQueuedCount(detail.queuedCount);
    });
    return () => unsubscribe();
  }, [identity.accountId]);

  const handleAvailabilityChange = async (nextStatus: WorkerAvailabilityStatus) => {
    if (!passport) return;
    try {
      const updated = await upsertWorkerProfile({
        accountId: identity.accountId,
        workerProfileId: passport.workerProfile.id,
        availabilityStatus: nextStatus,
      });
      setPassport({ ...passport, workerProfile: updated });
      setBannerMessage(`Availability updated to ${nextStatus.replace(/_/g, ' ')}.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to update availability');
    }
  };

  const handleLanguageChange = async (lang: SupportedLanguage) => {
    if (!passport) return;
    try {
      const updated = await upsertWorkerProfile({
        accountId: identity.accountId,
        workerProfileId: passport.workerProfile.id,
        preferredLanguage: lang,
      });
      setPassport({ ...passport, workerProfile: updated });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to update language');
    }
  };

  const handleCreateSelfClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passport || !claimSkillTitle.trim()) return;
    setIsSubmittingClaim(true);
    setErrorMessage(null);
    try {
      const selectedTrade =
        TRADE_CATEGORY_OPTIONS.find((opt) => opt.code === claimTradeCode) ??
        TRADE_CATEGORY_OPTIONS[0];
      const parsedYears = claimYears.trim() ? Number(claimYears) : undefined;

      await addSkillClaim({
        accountId: identity.accountId,
        workerProfileId: passport.workerProfile.id,
        tradeCode: selectedTrade.code === 'GENERAL' ? undefined : selectedTrade.code,
        tradeName: selectedTrade.code === 'GENERAL' ? undefined : selectedTrade.name,
        skillTitle: claimSkillTitle.trim(),
        claimType: 'CUSTOM_MANUAL',
        selfDeclaredYears:
          parsedYears !== undefined && Number.isFinite(parsedYears) && parsedYears >= 0
            ? parsedYears
            : undefined,
        selfDescription: claimDesc.trim() || undefined,
      });
      setShowClaimForm(false);
      setClaimSkillTitle('');
      setClaimTradeCode('GENERAL');
      setClaimYears('');
      setClaimDesc('');
      setBannerMessage(
        'Skill added to your passport. Click "Add Video Proof" on the skill card to record live proof-of-work.'
      );
      await loadData();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to save self-claim');
    } finally {
      setIsSubmittingClaim(false);
    }
  };

  const handleRecordSampleLearning = async () => {
    if (!passport) return;
    try {
      await addLearningRecord({
        accountId: identity.accountId,
        workerProfileId: passport.workerProfile.id,
        moduleCode: 'KAUSHAL_ELEC_SAFETY_01',
        tradeCode: 'ELECTRICAL',
        title: 'Electrical Isolation, Zero-Volt Lockout & PPE',
        language: passport.workerProfile.preferredLanguage,
        status: 'COMPLETED',
        completionPercent: 100,
        offlineCompleted: false,
      });
      setBannerMessage('Learning module recorded in your passport (kept private unless explicitly shared).');
      await loadData();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to record learning progress');
    }
  };

  const handleConfirmWork = async (engagementId: string) => {
    try {
      await confirmWorkEngagement(engagementId, {
        actorType: 'WORKER',
        actorAccountId: identity.accountId,
      });
      setBannerMessage('Work engagement confirmed from worker side.');
      await loadData();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to confirm engagement');
    }
  };

  const handleCheckMatch = async (jobId: string) => {
    if (!passport) return;
    try {
      const matches = await getJobMatches(jobId, { workerProfileId: passport.workerProfile.id });
      setMatchByJobId((prev) => ({ ...prev, [jobId]: matches[0] ?? null }));
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to check job match');
    }
  };

  const openApplyModal = (job: JobPostingDTO) => {
    setApplyModalJob(job);
    setCoverNote('');
    setShareVideoProof(true);
    setShareVerifiedCredentials(true);
    setShareAcademicPerformance(false);
    if (passport) {
      setSelectedCredentialIds(passport.verifiedCredentials.map((c) => c.id));
    }
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyModalJob || !passport) return;

    const grantedScopes: ShareGrantScope[] = ['PROFILE_SUMMARY'];
    if (shareVideoProof) grantedScopes.push('EVIDENCE_PREVIEW');
    if (shareVerifiedCredentials) grantedScopes.push('VERIFIED_CREDENTIALS');

    setIsApplying(true);
    setErrorMessage(null);
    try {
      const result = await applyToJob(applyModalJob.id, {
        accountId: identity.accountId,
        workerProfileId: passport.workerProfile.id,
        coverNote: coverNote.trim() || undefined,
        grantedScopes,
        credentialIds: shareVerifiedCredentials ? selectedCredentialIds : [],
        shareAcademicPerformance,
      });
      setAppliedJobIds((prev) => ({ ...prev, [applyModalJob.id]: result.shareGrant.id }));
      setBannerMessage(
        `Applied to "${applyModalJob.title}" with ShareGrant ${result.shareGrant.id.slice(0, 8)}...`
      );
      setApplyModalJob(null);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to apply to job');
    } finally {
      setIsApplying(false);
    }
  };

  const aiObservations = useMemo(() => {
    if (!passport) return [];
    return passport.attempts.flatMap((attempt) =>
      (attempt.aiObservations ?? []).map((obs) => ({ attempt, obs }))
    );
  }, [passport]);

  const unsyncedLocalAttempts = useMemo(() => {
    const syncedClientIds = new Set((passport?.attempts ?? []).map((a) => a.clientAttemptId));
    return localAttempts.filter((l) => !syncedClientIds.has(l.clientAttemptId));
  }, [localAttempts, passport]);

  return (
    <div className="flex-1 bg-[#FBFAF9] py-8 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Worker Identity Banner */}
        <div className="skillup-card p-6 sm:p-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-[#FFEEDD] text-[#D47220] border border-[#FFD9B8] text-[11px] font-extrabold uppercase tracking-wider">
                  GaonLab Kaushal • Adult Skill Passport
                </span>
                <KaushalSyncBadge
                  status={syncStatus}
                  queuedCount={queuedCount}
                  onSyncNow={() => void flushKaushalSyncQueue().then(loadData)}
                />
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#352F2A] tracking-tight">
                {passport?.workerProfile.displayName || identity.displayName}
              </h1>
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#636160] font-medium">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#FA9C4D]" />
                  {passport?.workerProfile.town || identity.town},{' '}
                  {passport?.workerProfile.district || identity.district}
                </span>
                <span>Account ID: <code className="font-mono text-[#352F2A]">{identity.accountId}</code></span>
                <Link to="/kaushal/assessor" className="text-[#FA9C4D] font-bold hover:underline">
                  Open Assessor Workspace →
                </Link>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#9E9B97] mb-1">
                  Availability
                </label>
                <select
                  value={passport?.workerProfile.availabilityStatus || 'AVAILABLE'}
                  onChange={(e) => handleAvailabilityChange(e.target.value as WorkerAvailabilityStatus)}
                  className="px-3 py-2 text-xs font-bold bg-[#FBFAF9] border border-[#EFECE6] rounded-2xl text-[#352F2A] focus:outline-none focus:border-[#FA9C4D]"
                >
                  <option value="AVAILABLE">Available for Work</option>
                  <option value="OPEN_TO_OFFERS">Open to Offers</option>
                  <option value="ENGAGED">Currently Engaged</option>
                  <option value="UNAVAILABLE">Unavailable</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#9E9B97] mb-1">
                  Language
                </label>
                <select
                  value={passport?.workerProfile.preferredLanguage || identity.preferredLanguage}
                  onChange={(e) => handleLanguageChange(e.target.value as SupportedLanguage)}
                  className="px-3 py-2 text-xs font-bold bg-[#FBFAF9] border border-[#EFECE6] rounded-2xl text-[#352F2A] focus:outline-none focus:border-[#FA9C4D]"
                >
                  <option value="kn">ಕನ್ನಡ (Kannada)</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                  <option value="en">English</option>
                </select>
              </div>
            </div>
          </div>

          {/* 5-Provenance Summary Counters */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-6 pt-5 border-t border-[#EFECE6]">
            <div className="p-3 rounded-2xl bg-[#F2FAF5] border border-[#CEECDA]">
              <div className="text-[10px] font-bold uppercase text-[#389461]">Assessor Verified</div>
              <div className="text-xl font-extrabold text-[#352F2A] mt-0.5">
                {passport?.verifiedCredentials.length ?? 0}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-[#FFF9F4] border border-[#FFD9B8]">
              <div className="text-[10px] font-bold uppercase text-[#D47220]">Employer-Confirmed</div>
              <div className="text-xl font-extrabold text-[#352F2A] mt-0.5">
                {passport?.workHistory.length ?? 0}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-sky-50 border border-sky-200">
              <div className="text-[10px] font-bold uppercase text-sky-800">AI Observations</div>
              <div className="text-xl font-extrabold text-[#352F2A] mt-0.5">{aiObservations.length}</div>
            </div>
            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200">
              <div className="text-[10px] font-bold uppercase text-amber-800">Evidence Submitted</div>
              <div className="text-xl font-extrabold text-[#352F2A] mt-0.5">
                {(passport?.attempts.length ?? 0) + unsyncedLocalAttempts.length}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6]">
              <div className="text-[10px] font-bold uppercase text-[#636160]">Self-Claimed</div>
              <div className="text-xl font-extrabold text-[#352F2A] mt-0.5">
                {passport?.selfClaims.length ?? 0}
              </div>
            </div>
          </div>
        </div>

        {/* Alerts */}
        {bannerMessage && (
          <div className="p-3.5 rounded-2xl bg-[#CEECDA] border border-[#A1DCB9] text-xs font-bold text-[#389461] flex items-center justify-between">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {bannerMessage}
            </span>
            <button type="button" onClick={() => setBannerMessage(null)} className="text-[#389461]">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        {errorMessage && (
          <div className="p-3.5 rounded-2xl bg-[#FFE2E2] border border-[#FFD0D0] text-xs font-bold text-[#E5484D] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {isLoading && !passport ? (
          <div className="skillup-card p-10 text-center text-sm font-semibold text-[#636160]">
            Loading Kaushal Skill Passport...
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* LEFT 2 COLUMNS: Strictly Separated Provenance Layers */}
            <div className="lg:col-span-2 space-y-6">
              {/* 1. ASSESSOR VERIFIED */}
              <section className="skillup-card p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-[#48AF76]" />
                      <h2 className="text-lg font-extrabold text-[#352F2A]">
                        Assessor Verified Credentials
                      </h2>
                    </div>
                    <p className="text-xs text-[#636160] mt-0.5">
                      Signed with Ed25519 after a human Trade Assessor verified your challenge code and rubric.
                    </p>
                  </div>
                  <ProvenanceBadge state="ASSESSOR_VERIFIED" />
                </div>

                {passport?.verifiedCredentials.length ? (
                  <div className="space-y-3">
                    {passport.verifiedCredentials.map((cred) => (
                      <div
                        key={cred.id}
                        className="p-4 rounded-2xl bg-[#F2FAF5] border border-[#CEECDA] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-extrabold text-[#352F2A]">{cred.skillTitle}</span>
                            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-white border border-[#CEECDA] text-[#389461] font-bold">
                              {cred.credentialCode}
                            </span>
                          </div>
                          <div className="text-xs text-[#636160]">
                            Trade: <strong className="text-[#352F2A]">{cred.tradeName}</strong> • Issued{' '}
                            {formatShortDate(cred.issuedAt)}
                          </div>
                          <div className="text-[10px] text-[#389461] font-semibold">
                            GaonLab Kaushal Pilot (Non-accredited pilot credential — not a government statutory certificate)
                          </div>
                        </div>
                        <Link
                          to={`/verify/${encodeURIComponent(cred.credentialCode)}`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-[#FFFFFF] border border-[#A1DCB9] hover:bg-[#E8F7EE] text-xs font-bold text-[#389461] shrink-0 transition"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          <span>Verify QR</span>
                        </Link>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] text-xs text-[#636160]">
                    No assessor-verified credentials yet. Complete a practical Task Card with Work Lens to earn one.
                  </div>
                )}
              </section>

              {/* 2. EMPLOYER-CONFIRMED WORK */}
              <section className="skillup-card p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Award className="w-5 h-5 text-[#FA9C4D]" />
                      <h2 className="text-lg font-extrabold text-[#352F2A]">Employer-Confirmed Work</h2>
                    </div>
                    <p className="text-xs text-[#636160] mt-0.5">
                      Real on-site engagements recorded after hiring and confirmed by both employer and worker.
                    </p>
                  </div>
                  <ProvenanceBadge state="EMPLOYER_CONFIRMED" />
                </div>

                {passport?.workHistory.length ? (
                  <div className="space-y-3">
                    {passport.workHistory.map((work) => (
                      <div key={work.id} className="p-4 rounded-2xl bg-[#FFF9F4] border border-[#FFD9B8] space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-sm font-extrabold text-[#352F2A]">
                            Trade: {work.tradeCode} ({work.status})
                          </div>
                          {work.rating && (
                            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#FFEEDD] text-[#D47220]">
                              Rating: {work.rating}/5
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#636160]">
                          Skills confirmed: {work.skillCodesConfirmed.join(', ') || 'General trade work'}
                        </div>
                        {work.employerFeedback && (
                          <p className="text-xs italic text-[#352F2A]">“{work.employerFeedback}”</p>
                        )}
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#636160]">
                          <span>
                            Employer confirmed: {formatShortDate(work.employerConfirmedAt)} • Worker confirmed:{' '}
                            {formatShortDate(work.workerConfirmedAt)}
                          </span>
                          {!work.workerConfirmedAt && (
                            <button
                              type="button"
                              onClick={() => handleConfirmWork(work.id)}
                              className="px-3 py-1 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white font-bold transition"
                            >
                              Confirm Work Completed
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] text-xs text-[#636160]">
                    No employer-confirmed work records yet.
                  </div>
                )}
              </section>

              {/* 3. AI OBSERVATIONS */}
              <section className="skillup-card p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Cpu className="w-5 h-5 text-sky-600" />
                      <h2 className="text-lg font-extrabold text-[#352F2A]">AI Observations</h2>
                    </div>
                    <p className="text-xs text-[#636160] mt-0.5">
                      Automated media pre-screen signals only. AI never passes, fails, or certifies a skill.
                    </p>
                  </div>
                  <ProvenanceBadge state="AI_ASSISTED_REVIEW" />
                </div>

                {aiObservations.length > 0 ? (
                  <div className="space-y-3">
                    {aiObservations.map(({ attempt, obs }) => (
                      <div key={obs.id} className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-extrabold text-[#352F2A]">
                            Task {attempt.skillCode} • Code {attempt.challengeCode}
                          </span>
                          <span className="font-mono text-[11px] text-sky-800">
                            {obs.modelName} ({obs.promptVersion})
                          </span>
                        </div>
                        <p className="text-xs text-[#352F2A] leading-relaxed">{obs.summary}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {obs.safetyFlags.map((flag) => (
                            <span
                              key={flag}
                              className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200"
                            >
                              {flag}
                            </span>
                          ))}
                          {obs.qualityFlags.map((flag) => (
                            <span
                              key={flag}
                              className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white text-sky-800 border border-sky-200"
                            >
                              {flag}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] text-xs text-[#636160]">
                    No AI pre-screen observations generated yet. Submit a Task Card attempt to run pre-screening.
                  </div>
                )}
              </section>

              {/* 4. EVIDENCE SUBMITTED */}
              <section className="skillup-card p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <FileCheck2 className="w-5 h-5 text-amber-600" />
                      <h2 className="text-lg font-extrabold text-[#352F2A]">Evidence Submitted</h2>
                    </div>
                    <p className="text-xs text-[#636160] mt-0.5">
                      Practical task captures awaiting or reviewed by a human Trade Assessor.
                    </p>
                  </div>
                  <ProvenanceBadge state="EVIDENCE_SUBMITTED" />
                </div>

                {(passport?.attempts.length ?? 0) + unsyncedLocalAttempts.length > 0 ? (
                  <div className="space-y-3">
                    {unsyncedLocalAttempts.map((local) => (
                      <div
                        key={local.clientAttemptId}
                        className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="text-xs font-extrabold text-[#352F2A]">
                            {local.taskCode} (Offline Draft / Queued)
                          </div>
                          <div className="text-[11px] text-[#636160]">
                            Challenge Code: <code className="font-mono font-bold">{local.challengeCode}</code> •{' '}
                            {local.captures.length} local capture(s) • Status: {local.syncStatus}
                          </div>
                        </div>
                        <Link
                          to={`/kaushal/tasks/${encodeURIComponent(local.taskId)}`}
                          className="px-3 py-1.5 rounded-xl bg-[#FA9C4D] text-white text-xs font-bold"
                        >
                          Resume Task
                        </Link>
                      </div>
                    ))}

                    {passport?.attempts.map((attempt) => (
                      <div key={attempt.id} className="p-4 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-xs font-extrabold text-[#352F2A]">
                            {attempt.skillCode} • Attempt Status:{' '}
                            <span className="text-[#D47220]">{attempt.status}</span>
                          </div>
                          <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[#FFEEDD] text-[#D47220] font-bold">
                            Code: {attempt.challengeCode}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#636160]">
                          Evidence files: {attempt.evidenceAssets?.length ?? 0} • Submitted:{' '}
                          {formatShortDate(attempt.submittedAt)}
                        </div>
                        {attempt.assessorDecision && (
                          <div className="p-2.5 rounded-xl bg-white border border-[#EFECE6] text-xs space-y-1">
                            <div className="font-bold text-[#352F2A]">
                              Assessor Decision: {attempt.assessorDecision.outcome}
                            </div>
                            <div className="text-[#636160]">{attempt.assessorDecision.rationale}</div>
                            {attempt.assessorDecision.improvementGuidance && (
                              <div className="text-[#D47220] font-semibold">
                                Guidance: {attempt.assessorDecision.improvementGuidance}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] text-xs text-[#636160]">
                    No evidence submissions yet. Start a Task Card from the right panel.
                  </div>
                )}
              </section>

              {/* 5. SELF-CLAIMED */}
              <section className="skillup-card p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Wrench className="w-5 h-5 text-[#636160]" />
                      <h2 className="text-lg font-extrabold text-[#352F2A]">Self-Claimed Skills</h2>
                    </div>
                    <p className="text-xs text-[#636160] mt-0.5">
                      Experience you declared yourself. Never displayed as verified until assessed.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <ProvenanceBadge state="SELF_CLAIMED" />
                    <button
                      type="button"
                      onClick={() => setShowClaimForm((v) => !v)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FAF5EF] border border-[#EFECE6] hover:bg-[#FFEEDD] text-xs font-bold text-[#352F2A]"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#FA9C4D]" />
                      <span>Add Claim</span>
                    </button>
                  </div>
                </div>

                {showClaimForm && (
                  <form
                    onSubmit={handleCreateSelfClaim}
                    className="p-4 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6] space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-bold text-[#352F2A] mb-1">
                          Skill Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={claimSkillTitle}
                          onChange={(e) => setClaimSkillTitle(e.target.value)}
                          placeholder="e.g. Solar Water Pump Wiring, Tailoring, Bricklaying, Motor Rewinding..."
                          className="w-full px-3 py-2 text-xs bg-white border border-[#EFECE6] rounded-xl text-[#352F2A] focus:outline-none focus:border-[#FA9C4D]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#352F2A] mb-1">
                          Trade / Category (Optional)
                        </label>
                        <select
                          value={claimTradeCode}
                          onChange={(e) => setClaimTradeCode(e.target.value)}
                          className="w-full px-3 py-2 text-xs bg-white border border-[#EFECE6] rounded-xl text-[#352F2A] focus:outline-none focus:border-[#FA9C4D]"
                        >
                          {TRADE_CATEGORY_OPTIONS.map((opt) => (
                            <option key={opt.code} value={opt.code}>
                              {opt.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#352F2A] mb-1">
                          Years of Experience (Optional)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={60}
                          value={claimYears}
                          onChange={(e) => setClaimYears(e.target.value)}
                          placeholder="e.g. 2"
                          className="w-full px-3 py-2 text-xs bg-white border border-[#EFECE6] rounded-xl text-[#352F2A] focus:outline-none focus:border-[#FA9C4D]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#352F2A] mb-1">
                        Practical Description (Optional)
                      </label>
                      <textarea
                        rows={2}
                        value={claimDesc}
                        onChange={(e) => setClaimDesc(e.target.value)}
                        placeholder="Describe the work you perform, tools you use, and safety checks you follow..."
                        className="w-full px-3 py-2 text-xs bg-white border border-[#EFECE6] rounded-xl text-[#352F2A] focus:outline-none focus:border-[#FA9C4D]"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowClaimForm(false)}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold text-[#636160]"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isSubmittingClaim}
                        className="px-4 py-1.5 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-xs font-bold"
                      >
                        {isSubmittingClaim ? 'Saving...' : 'Save Skill Claim'}
                      </button>
                    </div>
                  </form>
                )}

                {passport?.selfClaims.length ? (
                  <div className="space-y-3">
                    {passport.selfClaims.map((claim) => {
                      const proofVideos = claim.proofVideos ?? [];
                      return (
                        <div
                          key={claim.id}
                          className="p-4 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] space-y-3"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div className="space-y-0.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs font-extrabold text-[#352F2A]">
                                  {claim.skillTitle}
                                </span>
                                {claim.claimType === 'CUSTOM_MANUAL' && (
                                  <span className="px-2 py-0.5 rounded-full bg-[#FAF5EF] border border-[#EFECE6] text-[10px] font-bold text-[#636160]">
                                    Custom Skill
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-[#636160]">
                                {claim.tradeName} •{' '}
                                {claim.selfDeclaredYears !== undefined
                                  ? `${claim.selfDeclaredYears} yr(s) self-declared`
                                  : 'Self-declared'}
                                {claim.selfDescription ? ` — ${claim.selfDescription}` : ''}
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <ProvenanceBadge state={claim.provenanceState} />
                              <button
                                type="button"
                                onClick={() => setVideoModalClaim(claim)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-[11px] font-bold transition"
                              >
                                <Video className="w-3.5 h-3.5" />
                                <span>Add Video Proof</span>
                              </button>
                            </div>
                          </div>

                          {proofVideos.length > 0 && (
                            <div className="space-y-2 pt-2 border-t border-[#EFECE6]">
                              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#636160]">
                                Attached Video Proofs ({proofVideos.length})
                              </div>
                              {proofVideos.map((video) => (
                                <div
                                  key={video.id}
                                  className="p-2.5 rounded-xl bg-white border border-[#EFECE6] space-y-1.5"
                                >
                                  {video.verificationReport ? (
                                    <VideoVerificationBadge
                                      report={video.verificationReport}
                                      captureSource={video.captureSource}
                                      showDetails
                                    />
                                  ) : (
                                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                      <VideoCaptureSourcePill
                                        source={video.captureSource ?? 'FILE_UPLOAD'}
                                      />
                                      <span className="font-mono text-[#636160]">
                                        Challenge {video.challengeCode} • {video.syncState}
                                      </span>
                                    </div>
                                  )}
                                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[#636160]">
                                    <span>SHA-256: {video.sha256Hash.slice(0, 14)}...</span>
                                    <span>
                                      {video.durationSec !== undefined
                                        ? `${video.durationSec.toFixed(1)}s • `
                                        : ''}
                                      {formatShortDate(video.uploadedAt ?? video.createdAt)}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] text-xs text-[#636160]">
                    No unverified self-claims listed.
                  </div>
                )}
              </section>
            </div>

            {/* RIGHT COLUMN: Task Cards, Learning Modules, and Local Jobs */}
            <div className="space-y-6">
              {/* Available Task Cards */}
              <section className="skillup-card p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <ClipboardCheck className="w-5 h-5 text-[#FA9C4D]" />
                  <h2 className="text-base font-extrabold text-[#352F2A]">Practical Task Cards</h2>
                </div>
                <p className="text-xs text-[#636160]">
                  Capture step-by-step proof with Work Lens and earn an Assessor-Verified credential.
                </p>

                <div className="space-y-3">
                  {tasks.map((task) => (
                    <div key={task.id} className="p-4 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6] space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-[#D47220]">
                        <span>{task.tradeName || task.trade}</span>
                        <span>v{task.version} • {task.estimatedDurationMin} min</span>
                      </div>
                      <h3 className="text-sm font-extrabold text-[#352F2A] leading-snug">{task.title}</h3>
                      <p className="text-[11px] text-[#636160] line-clamp-3">{task.summary}</p>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[10px] font-semibold text-[#389461] bg-[#CEECDA] px-2 py-0.5 rounded-full">
                          {task.offlineCapable ? 'Offline Ready' : 'Online'}
                        </span>
                        <Link
                          to={`/kaushal/tasks/${encodeURIComponent(task.id)}`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-xs font-bold shadow-orange-glow transition"
                        >
                          <span>Start / Resume</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  ))}
                  {tasks.length === 0 && (
                    <div className="text-xs text-[#636160]">No active Task Cards available.</div>
                  )}
                </div>
              </section>

              {/* Learning / Academic Modules (Private unless shared via ShareGrant) */}
              <section className="skillup-card p-6 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <GraduationCap className="w-5 h-5 text-[#FA9C4D]" />
                    <h2 className="text-base font-extrabold text-[#352F2A]">Learning &amp; Modules</h2>
                  </div>
                  <button
                    type="button"
                    onClick={handleRecordSampleLearning}
                    className="text-[11px] font-bold text-[#FA9C4D] hover:underline"
                  >
                    + Log Module
                  </button>
                </div>
                <p className="text-[11px] text-[#636160]">
                  Private by default. Shared with employers only when you check{' '}
                  <strong>Academic/learning performance</strong> during job application.
                </p>
                {passport?.learningHistory.length ? (
                  <div className="space-y-2">
                    {passport.learningHistory.map((rec) => (
                      <div key={rec.id} className="p-3 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] text-xs">
                        <div className="font-bold text-[#352F2A]">{rec.title}</div>
                        <div className="text-[11px] text-[#636160] mt-0.5">
                          {rec.status} • {rec.completionPercent}% complete
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-3 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] text-[11px] text-[#636160] flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#9E9B97]" />
                    <span>No module completions logged yet.</span>
                  </div>
                )}
              </section>

              {/* Local Jobs List */}
              <section className="skillup-card p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-[#FA9C4D]" />
                  <h2 className="text-base font-extrabold text-[#352F2A]">Local Jobs Nearby</h2>
                </div>

                {jobs.length > 0 ? (
                  <div className="space-y-3">
                    {jobs.map((job) => {
                      const match = matchByJobId[job.id];
                      const appliedGrantId = appliedJobIds[job.id];

                      return (
                        <div
                          key={job.id}
                          className="p-4 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="text-sm font-extrabold text-[#352F2A]">{job.title}</h3>
                              <div className="text-[11px] text-[#636160] mt-0.5">
                                {job.town}, {job.district} •{' '}
                                {formatCompensation(
                                  job.compensationMinInr,
                                  job.compensationMaxInr,
                                  job.compensationUnit
                                )}
                              </div>
                            </div>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FFEEDD] text-[#D47220]">
                              {job.openingsCount} opening{job.openingsCount > 1 ? 's' : ''}
                            </span>
                          </div>

                          <p className="text-[11px] text-[#636160] line-clamp-2">{job.description}</p>

                          <div className="text-[10px] font-mono text-[#636160]">
                            Required: {job.requiredSkillCodes.join(', ') || 'None'}
                          </div>

                          {match && (
                            <div className="p-3 rounded-xl bg-white border border-[#EFECE6] text-[11px] space-y-1">
                              <div className="font-extrabold text-[#352F2A]">
                                Match Score: {match.matchScore}/100 ({match.matchExplanation.locationMatch})
                              </div>
                              <ul className="list-disc pl-4 text-[#636160] space-y-0.5">
                                {match.matchExplanation.reasons.map((r, i) => (
                                  <li key={i}>{r}</li>
                                ))}
                              </ul>
                            </div>
                          )}

                          <div className="flex items-center justify-between gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => handleCheckMatch(job.id)}
                              className="px-3 py-1.5 rounded-xl bg-white border border-[#EFECE6] hover:bg-[#FAF5EF] text-[11px] font-bold text-[#352F2A]"
                            >
                              Explain Match
                            </button>

                            {appliedGrantId ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#389461] bg-[#CEECDA] px-3 py-1.5 rounded-xl">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Applied
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => openApplyModal(job)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-xs font-bold transition"
                              >
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>Apply</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] text-xs text-[#636160]">
                    No open local jobs posted yet. Employers can publish vacancies in the Employer Portal.
                  </div>
                )}
              </section>
            </div>
          </div>
        )}
      </div>

      {/* APPLY MODAL WITH EXPLICIT SHAREGRANT CONSENT CHECKBOXES */}
      {applyModalJob && (
        <div className="fixed inset-0 z-50 bg-[#231F1C]/45 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-lg w-full bg-[#FFFFFF] rounded-3xl border border-[#EFECE6] p-6 sm:p-7 shadow-soft-lg space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#D47220]">
                  Explicit Consent • ShareGrant
                </span>
                <h2 className="text-lg font-extrabold text-[#352F2A] mt-0.5">
                  Apply for {applyModalJob.title}
                </h2>
                <p className="text-xs text-[#636160]">
                  Choose exactly what proof this employer may inspect for this job application.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setApplyModalJob(null)}
                className="p-1.5 rounded-xl hover:bg-[#FAF5EF] text-[#636160]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitApplication} className="space-y-4">
              <div className="space-y-2.5">
                <div className="text-xs font-extrabold text-[#352F2A]">ShareGrant Permissions</div>

                {/* Video proof checkbox */}
                <label className="flex items-start gap-3 p-3 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={shareVideoProof}
                    onChange={(e) => setShareVideoProof(e.target.checked)}
                    className="mt-0.5 rounded border-[#D9D6D0] text-[#FA9C4D] focus:ring-[#FA9C4D]"
                  />
                  <div className="text-xs">
                    <div className="font-bold text-[#352F2A]">Video proof</div>
                    <div className="text-[11px] text-[#636160]">
                      Share signed playback URLs and step captures from your practical assessments.
                    </div>
                  </div>
                </label>

                {/* Verified credentials checkbox */}
                <label className="flex items-start gap-3 p-3 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={shareVerifiedCredentials}
                    onChange={(e) => setShareVerifiedCredentials(e.target.checked)}
                    className="mt-0.5 rounded border-[#D9D6D0] text-[#FA9C4D] focus:ring-[#FA9C4D]"
                  />
                  <div className="text-xs flex-1">
                    <div className="font-bold text-[#352F2A]">Verified credentials</div>
                    <div className="text-[11px] text-[#636160]">
                      Share Ed25519 signed credentials and assessor verification records.
                    </div>
                    {shareVerifiedCredentials && (passport?.verifiedCredentials.length ?? 0) > 0 && (
                      <div className="mt-2 space-y-1">
                        {passport?.verifiedCredentials.map((cred) => (
                          <label key={cred.id} className="flex items-center gap-2 text-[11px] text-[#352F2A]">
                            <input
                              type="checkbox"
                              checked={selectedCredentialIds.includes(cred.id)}
                              onChange={(e) => {
                                setSelectedCredentialIds((prev) =>
                                  e.target.checked
                                    ? [...prev, cred.id]
                                    : prev.filter((id) => id !== cred.id)
                                );
                              }}
                            />
                            <span>{cred.skillTitle} ({cred.credentialCode})</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                </label>

                {/* Academic/learning performance opt-in checkbox */}
                <label className="flex items-start gap-3 p-3 rounded-2xl bg-[#FFF9F4] border border-[#FFD9B8] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={shareAcademicPerformance}
                    onChange={(e) => setShareAcademicPerformance(e.target.checked)}
                    className="mt-0.5 rounded border-[#D9D6D0] text-[#FA9C4D] focus:ring-[#FA9C4D]"
                  />
                  <div className="text-xs">
                    <div className="font-bold text-[#352F2A]">Academic/learning performance</div>
                    <div className="text-[11px] text-[#636160]">
                      Optional opt-in: share completed GaonLab learning modules &amp; scores. Left hidden if unchecked.
                    </div>
                  </div>
                </label>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#352F2A] mb-1.5">
                  Short Note to Employer (Optional)
                </label>
                <textarea
                  rows={2}
                  value={coverNote}
                  onChange={(e) => setCoverNote(e.target.value)}
                  placeholder="e.g. Available from tomorrow morning in Maddur."
                  className="w-full px-3.5 py-2.5 text-xs bg-[#FBFAF9] border border-[#EFECE6] rounded-2xl text-[#352F2A] focus:outline-none focus:border-[#FA9C4D]"
                />
              </div>

              <div className="p-3 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6] text-[11px] text-[#636160] flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 text-[#FA9C4D] shrink-0 mt-0.5" />
                <span>
                  This application creates a scoped ShareGrant tied only to this employer and job posting.
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setApplyModalJob(null)}
                  className="px-4 py-2.5 rounded-2xl border border-[#EFECE6] text-xs font-bold text-[#636160]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isApplying}
                  className="px-5 py-2.5 rounded-2xl bg-[#FA9C4D] hover:bg-[#EB8833] disabled:opacity-50 text-white text-xs font-extrabold shadow-orange-glow"
                >
                  {isApplying ? 'Submitting Application...' : 'Grant Consent & Submit Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {videoModalClaim && (
        <VideoProofRecorderModal
          isOpen={Boolean(videoModalClaim)}
          claim={videoModalClaim}
          accountId={identity.accountId}
          onClose={() => setVideoModalClaim(null)}
          onSuccess={(report: VideoVerificationReportDTO) => {
            setBannerMessage(
              `Video proof attached (${report.verdict.replace(/_/g, ' ')}, Originality Score ${report.score}/100).`
            );
            void loadData();
          }}
        />
      )}
    </div>
  );
};
