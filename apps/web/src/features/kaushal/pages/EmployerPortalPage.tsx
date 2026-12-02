import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Award,
  Briefcase,
  Building2,
  CheckCircle2,
  ExternalLink,
  FileVideo,
  GraduationCap,
  MapPin,
  Mic,
  MicOff,
  QrCode,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import {
  confirmJobPosting,
  confirmWorkEngagement,
  createJobPosting,
  createOrGetEmployer,
  getEmployerJobApplicants,
  getJobMatches,
  listJobs,
  parseJobFromText,
  updateApplicationStatus,
} from '../services/kaushalApi';
import {
  CompensationUnit,
  EmployerAccountDTO,
  EmployerVideoProofDTO,
  JobApplicationStatus,
  JobPostingDTO,
  KaushalApplicantPacketDTO,
  ParsedJobDraftDTO,
  ProvenanceState,
  WorkEngagementRecordDTO,
  WorkerJobMatchDTO,
} from '../types';
import {
  formatCompensation,
  formatShortDate,
  getStepTimestampLabel,
  ProvenanceBadge,
  resolveKaushalIdentity,
  StepTimestampIcon,
  VideoCaptureSourcePill,
  VideoVerificationBadge,
} from '../components/kaushalUi';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const EmployerPortalPage: React.FC = () => {
  const identity = useMemo(() => resolveKaushalIdentity('EMPLOYER'), []);

  const [employer, setEmployer] = useState<EmployerAccountDTO | null>(null);
  const [jobs, setJobs] = useState<JobPostingDTO[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [activeBoardTab, setActiveBoardTab] = useState<'APPLICANTS' | 'SHORTLIST'>('APPLICANTS');

  const [matches, setMatches] = useState<WorkerJobMatchDTO[]>([]);
  const [applicants, setApplicants] = useState<KaushalApplicantPacketDTO[]>([]);
  const [engagementsByAppId, setEngagementsByAppId] = useState<Record<string, WorkEngagementRecordDTO>>({});
  const [engagementFeedbackByAppId, setEngagementFeedbackByAppId] = useState<Record<string, string>>({});
  const [engagementRatingByAppId, setEngagementRatingByAppId] = useState<Record<string, number>>({});

  const [brokenVideoIds, setBrokenVideoIds] = useState<Record<string, boolean>>({});
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  // Voice/Text Vacancy Composer -> Structured Draft
  const [vacancyText, setVacancyText] = useState<string>(
    'Need 2 electricians in Maddur for staircase two-way switch wiring and earthing test, Rs 800/day'
  );
  const [isListening, setIsListening] = useState<boolean>(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const [parsedDraft, setParsedDraft] = useState<ParsedJobDraftDTO | null>(null);
  const [draftSkillsText, setDraftSkillsText] = useState<string>('');
  const [isParsing, setIsParsing] = useState<boolean>(false);
  const [isPublishing, setIsPublishing] = useState<boolean>(false);

  const loadEmployerAndJobs = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [emp, openJobs] = await Promise.all([
        createOrGetEmployer({
          accountId: identity.accountId,
          organizationName: identity.organizationName,
          contactName: identity.displayName,
          businessType: identity.businessType,
          district: identity.district,
          town: identity.town,
        }),
        listJobs({ status: 'OPEN' }),
      ]);
      setEmployer(emp);
      setJobs(openJobs);
      if (openJobs.length > 0 && !selectedJobId) {
        const ownJob = openJobs.find((j) => j.employerAccountId === emp.id) ?? openJobs[0];
        setSelectedJobId(ownJob.id);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to load Employer Portal');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadEmployerAndJobs();
  }, [identity.accountId]);

  const selectedJob = useMemo(
    () => jobs.find((j) => j.id === selectedJobId) ?? null,
    [jobs, selectedJobId]
  );

  const loadJobDetails = async (job: JobPostingDTO, emp: EmployerAccountDTO | null) => {
    try {
      const shortlistPromise = getJobMatches(job.id);
      const isOwned = emp && job.employerAccountId === emp.id;
      const applicantsPromise = isOwned
        ? getEmployerJobApplicants(job.id, emp.id)
        : Promise.resolve<KaushalApplicantPacketDTO[]>([]);

      const [shortlistData, applicantPackets] = await Promise.all([
        shortlistPromise,
        applicantsPromise,
      ]);
      setMatches(shortlistData);
      setApplicants(applicantPackets);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to load job shortlist/applicants');
    }
  };

  useEffect(() => {
    if (!selectedJob) return;
    setBrokenVideoIds({});
    void loadJobDetails(selectedJob, employer);
  }, [selectedJob?.id, employer?.id]);

  const handleToggleVoiceDictation = () => {
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const SpeechCtor =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike })
        .webkitSpeechRecognition;

    if (!SpeechCtor) {
      setErrorMessage('Voice dictation is not supported in this browser; please type your vacancy text.');
      return;
    }

    const recognition = new SpeechCtor();
    recognition.lang = identity.preferredLanguage === 'kn' ? 'kn-IN' : identity.preferredLanguage === 'hi' ? 'hi-IN' : 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript;
      if (transcript) {
        setVacancyText((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  const handleParseVacancy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vacancyText.trim()) return;
    setIsParsing(true);
    setErrorMessage(null);
    try {
      const draft = await parseJobFromText({
        text: vacancyText.trim(),
        district: employer?.district || identity.district,
        town: employer?.town || identity.town,
        preferredLanguage: identity.preferredLanguage,
      });
      setParsedDraft(draft);
      setDraftSkillsText(draft.requiredSkillCodes.join(', '));
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to parse vacancy description');
    } finally {
      setIsParsing(false);
    }
  };

  const handleConfirmAndPublishJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsedDraft || !employer) return;

    const requiredSkillCodes = draftSkillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    setIsPublishing(true);
    setErrorMessage(null);
    try {
      const created = await createJobPosting({
        employerAccountId: employer.id,
        accountId: identity.accountId,
        title: parsedDraft.title,
        description: parsedDraft.description,
        tradeCode: parsedDraft.tradeCode,
        requiredSkillCodes,
        minimumProvenance: parsedDraft.minimumProvenance,
        district: parsedDraft.district,
        town: parsedDraft.town,
        compensationMinInr: parsedDraft.compensationMinInr,
        compensationMaxInr: parsedDraft.compensationMaxInr,
        compensationUnit: parsedDraft.compensationUnit,
        openingsCount: parsedDraft.openingsCount,
        preferredLanguage: parsedDraft.preferredLanguage,
        status: 'DRAFT',
      });

      const confirmed = await confirmJobPosting(created.id, {
        title: parsedDraft.title,
        description: parsedDraft.description,
        requiredSkillCodes,
        minimumProvenance: parsedDraft.minimumProvenance,
        district: parsedDraft.district,
        town: parsedDraft.town,
        openingsCount: parsedDraft.openingsCount,
      });

      setParsedDraft(null);
      setJobs((prev) => [confirmed, ...prev]);
      setSelectedJobId(confirmed.id);
      setActiveBoardTab('SHORTLIST');
      setBannerMessage(`Published & confirmed vacancy "${confirmed.title}".`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to publish confirmed job');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleUpdateApplicationStatus = async (
    applicationId: string,
    status: JobApplicationStatus
  ) => {
    if (!employer || !selectedJob) return;
    setErrorMessage(null);
    try {
      const res = await updateApplicationStatus(applicationId, {
        status,
        employerAccountId: employer.id,
      });
      if (res.workEngagement) {
        setEngagementsByAppId((prev) => ({ ...prev, [applicationId]: res.workEngagement! }));
      }
      setBannerMessage(`Application status updated to ${status}.`);
      await loadJobDetails(selectedJob, employer);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to update application status');
    }
  };

  const handleConfirmEngagement = async (
    applicationId: string,
    engagementId: string,
    skillCodes: string[]
  ) => {
    if (!selectedJob) return;
    setErrorMessage(null);
    try {
      const updated = await confirmWorkEngagement(engagementId, {
        actorType: 'EMPLOYER',
        actorAccountId: identity.accountId,
        skillCodesConfirmed: skillCodes,
        feedback: engagementFeedbackByAppId[applicationId]?.trim() || 'Completed installation safely on site.',
        rating: engagementRatingByAppId[applicationId] ?? 5,
      });
      setEngagementsByAppId((prev) => ({ ...prev, [applicationId]: updated }));
      setBannerMessage('Employer work completion confirmed & recorded on worker passport.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to confirm work engagement');
    }
  };

  const isSelectedJobOwned = Boolean(employer && selectedJob && selectedJob.employerAccountId === employer.id);

  return (
    <div className="flex-1 bg-[#FBFAF9] py-8 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="skillup-card p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="px-3 py-1 rounded-full bg-[#FFEEDD] text-[#D47220] border border-[#FFD9B8] text-[11px] font-extrabold uppercase tracking-wider">
              GaonLab Kaushal • Employer Portal
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#352F2A] flex items-center gap-2">
              <Building2 className="w-6 h-6 text-[#FA9C4D]" />
              <span>{employer?.organizationName || identity.organizationName}</span>
            </h1>
            <div className="text-xs text-[#636160] flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#FA9C4D]" />
                {employer?.town || identity.town}, {employer?.district || identity.district}
              </span>
              <span>{employer?.businessType || identity.businessType}</span>
            </div>
          </div>
          <Link
            to="/kaushal/assessor"
            className="px-4 py-2 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6] hover:bg-[#FFEEDD] text-xs font-bold text-[#352F2A]"
          >
            View Assessor Queue →
          </Link>
        </div>

        {bannerMessage && (
          <div className="p-3.5 rounded-2xl bg-[#CEECDA] border border-[#A1DCB9] text-xs font-bold text-[#389461] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{bannerMessage}</span>
          </div>
        )}
        {errorMessage && (
          <div className="p-3.5 rounded-2xl bg-[#FFE2E2] border border-[#FFD0D0] text-xs font-bold text-[#E5484D] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* STEP 1 & 2: VOICE/TEXT VACANCY INPUT -> STRUCTURED CONFIRMATION */}
        <section className="skillup-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-[#352F2A] flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#FA9C4D]" />
                <span>Post Vacancy by Voice or Text</span>
              </h2>
              <p className="text-xs text-[#636160] mt-0.5">
                Describe what work you need done. Kaushal extracts trade, skills, location, and wages for your confirmation.
              </p>
            </div>
          </div>

          <form onSubmit={handleParseVacancy} className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <textarea
                rows={2}
                value={vacancyText}
                onChange={(e) => setVacancyText(e.target.value)}
                placeholder="Speak or type your job requirement (e.g. Need 2 electricians in Maddur for two-way switch wiring, Rs 800/day)..."
                className="flex-1 px-4 py-3 text-xs bg-[#FBFAF9] border border-[#EFECE6] rounded-2xl text-[#352F2A] focus:outline-none focus:border-[#FA9C4D]"
              />
              <div className="flex sm:flex-col gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleToggleVoiceDictation}
                  className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl border text-xs font-bold transition ${
                    isListening
                      ? 'bg-[#FFE2E2] border-[#E5484D] text-[#E5484D]'
                      : 'bg-[#FAF5EF] border-[#EFECE6] hover:bg-[#FFEEDD] text-[#352F2A]'
                  }`}
                >
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-[#FA9C4D]" />}
                  <span>{isListening ? 'Stop Mic' : 'Voice Input'}</span>
                </button>
                <button
                  type="submit"
                  disabled={isParsing}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-xs font-extrabold shadow-orange-glow transition"
                >
                  <span>{isParsing ? 'Parsing...' : 'Parse Vacancy'}</span>
                </button>
              </div>
            </div>
          </form>

          {parsedDraft && (
            <form
              onSubmit={handleConfirmAndPublishJob}
              className="p-5 rounded-2xl bg-[#FFF9F4] border border-[#FFD9B8] space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-[#D47220]">
                  Structured Confirmation — Verify Extracted Details
                </h3>
                <button
                  type="button"
                  onClick={() => setParsedDraft(null)}
                  className="text-xs font-bold text-[#636160]"
                >
                  Discard
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-[#352F2A] mb-1">Job Title *</label>
                  <input
                    type="text"
                    required
                    value={parsedDraft.title}
                    onChange={(e) => setParsedDraft({ ...parsedDraft, title: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-white border border-[#EFECE6] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#352F2A] mb-1">Trade Code *</label>
                  <input
                    type="text"
                    required
                    value={parsedDraft.tradeCode}
                    onChange={(e) => setParsedDraft({ ...parsedDraft, tradeCode: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-white border border-[#EFECE6] rounded-xl font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-[#352F2A] mb-1">
                    Required Skill Codes (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={draftSkillsText}
                    onChange={(e) => setDraftSkillsText(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-[#EFECE6] rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#352F2A] mb-1">
                    Minimum Verification
                  </label>
                  <select
                    value={parsedDraft.minimumProvenance}
                    onChange={(e) =>
                      setParsedDraft({
                        ...parsedDraft,
                        minimumProvenance: e.target.value as ProvenanceState,
                      })
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-[#EFECE6] rounded-xl"
                  >
                    <option value="ASSESSOR_VERIFIED">Assessor Verified</option>
                    <option value="EMPLOYER_CONFIRMED">Employer Confirmed</option>
                    <option value="SELF_CLAIMED">Self-Claimed (Helper)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#352F2A] mb-1">District</label>
                  <input
                    type="text"
                    required
                    value={parsedDraft.district}
                    onChange={(e) => setParsedDraft({ ...parsedDraft, district: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-white border border-[#EFECE6] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#352F2A] mb-1">Town</label>
                  <input
                    type="text"
                    required
                    value={parsedDraft.town}
                    onChange={(e) => setParsedDraft({ ...parsedDraft, town: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-white border border-[#EFECE6] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#352F2A] mb-1">Openings</label>
                  <input
                    type="number"
                    min={1}
                    value={parsedDraft.openingsCount}
                    onChange={(e) =>
                      setParsedDraft({ ...parsedDraft, openingsCount: Math.max(1, Number(e.target.value)) })
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-[#EFECE6] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#352F2A] mb-1">Min Wage (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={parsedDraft.compensationMinInr ?? ''}
                    onChange={(e) =>
                      setParsedDraft({
                        ...parsedDraft,
                        compensationMinInr: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-[#EFECE6] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#352F2A] mb-1">Max Wage (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={parsedDraft.compensationMaxInr ?? ''}
                    onChange={(e) =>
                      setParsedDraft({
                        ...parsedDraft,
                        compensationMaxInr: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-[#EFECE6] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#352F2A] mb-1">Wage Unit</label>
                  <select
                    value={parsedDraft.compensationUnit || 'DAILY'}
                    onChange={(e) =>
                      setParsedDraft({
                        ...parsedDraft,
                        compensationUnit: e.target.value as CompensationUnit,
                      })
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-[#EFECE6] rounded-xl"
                  >
                    <option value="DAILY">Daily</option>
                    <option value="WEEKLY">Weekly</option>
                    <option value="MONTHLY">Monthly</option>
                    <option value="FIXED_TASK">Fixed Task</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isPublishing}
                  className="px-5 py-2.5 rounded-2xl bg-[#389461] hover:bg-[#2F7D52] text-white text-xs font-extrabold transition"
                >
                  {isPublishing ? 'Confirming...' : 'Confirm & Publish Vacancy'}
                </button>
              </div>
            </form>
          )}
        </section>

        {/* POSTED JOBS + SHORTLIST / APPLICANTS DASHBOARD */}
        {isLoading ? (
          <div className="skillup-card p-8 text-center text-xs text-[#636160]">Loading jobs...</div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Job Selector */}
            <div className="skillup-card p-5 space-y-3 h-fit">
              <h2 className="text-sm font-extrabold text-[#352F2A] flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-[#FA9C4D]" />
                <span>Vacancies ({jobs.length})</span>
              </h2>
              {jobs.length === 0 ? (
                <div className="p-4 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] text-xs text-[#636160]">
                  Publish a vacancy above to see explainable candidate matches and applicants.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {jobs.map((job) => {
                    const isSelected = job.id === selectedJobId;
                    const own = employer && job.employerAccountId === employer.id;
                    return (
                      <button
                        key={job.id}
                        type="button"
                        onClick={() => setSelectedJobId(job.id)}
                        className={`w-full p-3.5 rounded-2xl border text-left transition ${
                          isSelected
                            ? 'bg-[#FFEEDD]/70 border-[#FA9C4D] shadow-soft-sm'
                            : 'bg-[#FBFAF9] border-[#EFECE6] hover:bg-[#FAF5EF]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[#352F2A] line-clamp-1">
                            {job.title}
                          </span>
                          {own && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#CEECDA] text-[#389461] shrink-0">
                              Yours
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#636160] mt-1">
                          {job.town}, {job.district} •{' '}
                          {formatCompensation(
                            job.compensationMinInr,
                            job.compensationMaxInr,
                            job.compensationUnit
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right 2 Cols: Explainable Shortlist + Applicants Dashboard */}
            <div className="lg:col-span-2 space-y-5">
              {selectedJob ? (
                <>
                  <div className="skillup-card p-5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-extrabold text-[#352F2A]">{selectedJob.title}</h2>
                      <div className="text-xs text-[#636160]">
                        Min Provenance: <strong>{selectedJob.minimumProvenance}</strong> • Required:{' '}
                        <code className="font-mono">{selectedJob.requiredSkillCodes.join(', ')}</code>
                      </div>
                    </div>

                    <div className="flex gap-1.5 p-1 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6]">
                      <button
                        type="button"
                        onClick={() => setActiveBoardTab('APPLICANTS')}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                          activeBoardTab === 'APPLICANTS'
                            ? 'bg-white text-[#352F2A] shadow-soft-sm'
                            : 'text-[#636160]'
                        }`}
                      >
                        Applicants Dashboard ({applicants.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveBoardTab('SHORTLIST')}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                          activeBoardTab === 'SHORTLIST'
                            ? 'bg-white text-[#352F2A] shadow-soft-sm'
                            : 'text-[#636160]'
                        }`}
                      >
                        Explainable Shortlist ({matches.length})
                      </button>
                    </div>
                  </div>

                  {/* TAB: EXPLAINABLE CANDIDATE SHORTLIST */}
                  {activeBoardTab === 'SHORTLIST' && (
                    <div className="space-y-4">
                      {matches.map((item) => (
                        <div key={item.workerProfile.id} className="skillup-card p-5 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h3 className="text-sm font-extrabold text-[#352F2A]">
                                {item.workerProfile.displayName}
                              </h3>
                              <div className="text-xs text-[#636160]">
                                {item.workerProfile.town}, {item.workerProfile.district} •{' '}
                                {item.workerProfile.availabilityStatus}
                                {item.matchExplanation.distanceKm !== undefined
                                  ? ` • ${item.matchExplanation.distanceKm} km`
                                  : ''}
                              </div>
                            </div>
                            <span className="px-3 py-1 rounded-full bg-[#FFEEDD] text-[#D47220] text-xs font-extrabold">
                              Match Score: {item.matchScore}/100
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-2 text-[11px]">
                            {item.matchExplanation.matchedSkills.map((ms) => (
                              <span
                                key={ms.skillCode}
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border font-bold ${
                                  ms.meetsMinimum
                                    ? 'bg-[#CEECDA] border-[#A1DCB9] text-[#389461]'
                                    : 'bg-amber-50 border-amber-200 text-amber-800'
                                }`}
                              >
                                {ms.skillTitle} ({ms.provenanceState})
                              </span>
                            ))}
                            {(item.matchExplanation.missingSkills ?? []).map((miss) => (
                              <span
                                key={miss}
                                className="px-2.5 py-0.5 rounded-full bg-[#FFE2E2] text-[#E5484D] font-bold"
                              >
                                Missing: {miss}
                              </span>
                            ))}
                          </div>

                          <ul className="list-disc pl-5 text-xs text-[#636160] space-y-0.5">
                            {item.matchExplanation.reasons.map((reason, idx) => (
                              <li key={idx}>{reason}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                      {matches.length === 0 && (
                        <div className="skillup-card p-6 text-xs text-[#636160]">
                          No worker profiles matched yet.
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB: APPLICANTS DASHBOARD */}
                  {activeBoardTab === 'APPLICANTS' && (
                    <div className="space-y-5">
                      {!isSelectedJobOwned ? (
                        <div className="skillup-card p-6 text-xs text-[#636160]">
                          Applicant evidence packets are restricted to the employer account that owns this posting.
                        </div>
                      ) : applicants.length === 0 ? (
                        <div className="skillup-card p-6 text-xs text-[#636160] flex items-center gap-2">
                          <Users className="w-4 h-4 text-[#FA9C4D]" />
                          <span>No applicants yet for this vacancy. Workers can apply from their Skill Passport.</span>
                        </div>
                      ) : (
                        applicants.map((packet) => {
                          const app = packet.application;
                          const engagement = engagementsByAppId[app.id];
                          const claimById = new Map(
                            packet.sharedSkillClaims.map((claim) => [claim.id, claim])
                          );
                          const videoEvidences = (packet.sharedEvidenceWithUrls ?? []).filter(
                            (ev) => ev.mediaType === 'VIDEO'
                          );
                          const otherEvidences = (packet.sharedEvidenceWithUrls ?? []).filter(
                            (ev) => ev.mediaType !== 'VIDEO'
                          );
                          const hasEvidenceGrant =
                            packet.sharedEvidenceWithUrls !== undefined ||
                            packet.videoProofs !== undefined;
                          const videoProofList: EmployerVideoProofDTO[] =
                            packet.videoProofs ??
                            videoEvidences.map((ev) => ({
                              assetId: ev.id,
                              skillClaimId: ev.skillClaimId,
                              stepId: ev.stepId,
                              playbackUrl: ev.playbackUrl,
                              playbackProvider: ev.playbackProvider,
                              mimeType: ev.mimeType,
                              durationSec: ev.durationSec,
                              sha256Hash: ev.sha256Hash,
                              syncState: ev.syncState,
                              captureSource: ev.captureSource,
                              verificationReport: ev.verificationReport,
                            }));

                          return (
                            <article key={app.id} className="skillup-card p-6 space-y-5">
                              {/* Applicant Header */}
                              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#EFECE6]">
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <h3 className="text-lg font-extrabold text-[#352F2A]">
                                      {packet.workerSummary.displayName}
                                    </h3>
                                    <span className="px-2.5 py-0.5 rounded-full bg-[#FFEEDD] text-[#D47220] text-[11px] font-bold">
                                      {app.status}
                                    </span>
                                    {app.matchScore !== undefined && (
                                      <span className="text-xs font-bold text-[#389461]">
                                        {app.matchScore}/100 Match
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-xs text-[#636160] mt-0.5">
                                    {packet.workerSummary.town}, {packet.workerSummary.district} • Applied{' '}
                                    {formatShortDate(app.appliedAt)} • ShareGrant{' '}
                                    <code className="font-mono">{packet.shareGrantId.slice(0, 8)}</code>
                                  </div>
                                  {app.coverNote && (
                                    <p className="text-xs italic text-[#352F2A] mt-1.5">“{app.coverNote}”</p>
                                  )}
                                </div>

                                <div className="flex flex-wrap gap-1.5">
                                  {(['SHORTLISTED', 'INTERVIEWING', 'OFFERED', 'HIRED', 'REJECTED'] as JobApplicationStatus[]).map(
                                    (st) => (
                                      <button
                                        key={st}
                                        type="button"
                                        onClick={() => void handleUpdateApplicationStatus(app.id, st)}
                                        className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                                          app.status === st
                                            ? 'bg-[#352F2A] text-white border-[#352F2A]'
                                            : 'bg-[#FBFAF9] border-[#EFECE6] hover:bg-[#FFEEDD] text-[#352F2A]'
                                        }`}
                                      >
                                        {st}
                                      </button>
                                    )
                                  )}
                                </div>
                              </div>

                              {/* 1. VIDEO-BASED PROOF */}
                              <div className="space-y-3">
                                <h4 className="text-sm font-extrabold text-[#352F2A] flex items-center gap-2">
                                  <FileVideo className="w-4 h-4 text-[#FA9C4D]" />
                                  <span>Video-Based Proof</span>
                                </h4>

                                {!hasEvidenceGrant ? (
                                  <div className="p-3 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] text-xs text-[#636160]">
                                    Applicant did not grant video/evidence preview permission in this ShareGrant.
                                  </div>
                                ) : videoProofList.length === 0 && otherEvidences.length === 0 ? (
                                  <div className="p-3 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] text-xs text-[#636160]">
                                    No uploaded evidence videos on this worker&apos;s skill claims or attempts yet.
                                  </div>
                                ) : (
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {videoProofList.map((vp) => {
                                      const videoBroken = Boolean(brokenVideoIds[vp.assetId]);
                                      const linkedClaim = vp.skillClaimId
                                        ? claimById.get(vp.skillClaimId)
                                        : undefined;
                                      const durationText =
                                        vp.durationSec !== undefined && vp.durationSec > 0
                                          ? ` (${vp.durationSec.toFixed(1)}s)`
                                          : '';
                                      const proofHeading = linkedClaim
                                        ? `Skill Proof: ${linkedClaim.skillTitle}${durationText}`
                                        : getStepTimestampLabel(vp.stepId, vp.durationSec);

                                      return (
                                        <div
                                          key={vp.assetId}
                                          className="p-3.5 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] space-y-2.5"
                                        >
                                          <div className="flex items-center justify-between gap-2 text-xs">
                                            <span className="inline-flex items-center gap-1.5 font-bold text-[#352F2A]">
                                              <StepTimestampIcon />
                                              <span className={linkedClaim ? '' : 'capitalize'}>
                                                {proofHeading}
                                              </span>
                                            </span>
                                            <span className="text-[10px] font-mono text-[#636160] shrink-0">
                                              {vp.syncState}
                                            </span>
                                          </div>

                                          {vp.verificationReport ? (
                                            <VideoVerificationBadge
                                              report={vp.verificationReport}
                                              captureSource={vp.captureSource}
                                              showDetails
                                            />
                                          ) : (
                                            <div className="flex flex-wrap items-center gap-1.5">
                                              <VideoCaptureSourcePill
                                                source={vp.captureSource ?? 'FILE_UPLOAD'}
                                              />
                                              <span className="text-[10px] font-semibold text-[#636160]">
                                                No automated fingerprint report attached
                                              </span>
                                            </div>
                                          )}

                                          {!videoBroken ? (
                                            <video
                                              controls
                                              src={vp.playbackUrl}
                                              onError={() =>
                                                setBrokenVideoIds((p) => ({
                                                  ...p,
                                                  [vp.assetId]: true,
                                                }))
                                              }
                                              className="w-full rounded-xl bg-black max-h-44"
                                            />
                                          ) : (
                                            <div className="p-3 rounded-xl bg-white border border-dashed border-[#D9D6D0] text-[11px] text-[#636160]">
                                              Signed Video URL ({vp.playbackProvider})
                                            </div>
                                          )}

                                          <div className="flex items-center justify-between text-[10px] font-mono text-[#636160]">
                                            <span className="truncate">
                                              SHA-256: {vp.sha256Hash.slice(0, 14)}...
                                            </span>
                                            <a
                                              href={vp.playbackUrl}
                                              target="_blank"
                                              rel="noreferrer"
                                              className="inline-flex items-center gap-1 text-[#FA9C4D] font-bold hover:underline shrink-0"
                                            >
                                              <span>Signed Playback URL</span>
                                              <ExternalLink className="w-3 h-3" />
                                            </a>
                                          </div>
                                        </div>
                                      );
                                    })}

                                    {otherEvidences.map((ev) => (
                                      <div
                                        key={ev.id}
                                        className="p-3.5 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] space-y-2 text-xs"
                                      >
                                        <div className="font-bold text-[#352F2A] capitalize">
                                          {ev.mediaType}: {getStepTimestampLabel(ev.stepId, ev.durationSec)}
                                        </div>
                                        <a
                                          href={ev.playbackUrl}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="inline-flex items-center gap-1 text-[11px] text-[#FA9C4D] font-bold hover:underline"
                                        >
                                          <span>Open Signed Evidence URL</span>
                                          <ExternalLink className="w-3 h-3" />
                                        </a>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>

                              {/* 2. PROOF OF WORKING SKILLS */}
                              <div className="space-y-3">
                                <h4 className="text-sm font-extrabold text-[#352F2A] flex items-center gap-2">
                                  <ShieldCheck className="w-4 h-4 text-[#48AF76]" />
                                  <span>Proof of Working Skills</span>
                                </h4>

                                {packet.verifiedSkillProofs.length > 0 ? (
                                  <div className="space-y-2">
                                    {packet.verifiedSkillProofs.map((proof) => {
                                      const matchingCred = packet.sharedCredentials.find(
                                        (c) => c.id === proof.credentialId
                                      );
                                      return (
                                        <div
                                          key={proof.credentialId}
                                          className="p-3.5 rounded-2xl bg-[#F2FAF5] border border-[#CEECDA] flex flex-wrap items-center justify-between gap-2"
                                        >
                                          <div>
                                            <div className="text-xs font-extrabold text-[#352F2A]">
                                              {proof.skillTitle} ({proof.credentialCode})
                                            </div>
                                            <div className="text-[11px] text-[#389461] flex flex-wrap items-center gap-2 mt-0.5">
                                              <span>
                                                AssessorDecision:{' '}
                                                {matchingCred?.assessorDecisionId
                                                  ? `#${matchingCred.assessorDecisionId.slice(0, 8)}`
                                                  : 'PASS (Verified)'}
                                              </span>
                                              <span>•</span>
                                              <span>
                                                Ed25519 Signature:{' '}
                                                {proof.signatureVerified ? 'Valid' : 'Unverified'}
                                              </span>
                                              <span>•</span>
                                              <span>Issued {formatShortDate(proof.issuedAt)}</span>
                                            </div>
                                          </div>
                                          <Link
                                            to={`/verify/${encodeURIComponent(proof.credentialCode)}`}
                                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-[#A1DCB9] text-xs font-bold text-[#389461]"
                                          >
                                            <QrCode className="w-3.5 h-3.5" />
                                            <span>Verify Credential</span>
                                          </Link>
                                        </div>
                                      );
                                    })}
                                  </div>
                                ) : (
                                  <div className="p-3 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] text-xs text-[#636160]">
                                    No Assessor-Verified credentials shared in this packet.
                                  </div>
                                )}

                                {packet.sharedSkillClaims.length > 0 && (
                                  <div className="flex flex-wrap gap-2">
                                    {packet.sharedSkillClaims.map((claim) => (
                                      <div
                                        key={claim.id}
                                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FBFAF9] border border-[#EFECE6] text-[11px]"
                                      >
                                        <span className="font-bold text-[#352F2A]">{claim.skillTitle}</span>
                                        {(claim.proofVideos?.length ?? 0) > 0 && (
                                          <span className="px-1.5 py-0.5 rounded-full bg-[#FFEEDD] text-[#D47220] text-[10px] font-bold">
                                            {claim.proofVideos!.length} video
                                          </span>
                                        )}
                                        <ProvenanceBadge state={claim.provenanceState} />
                                      </div>
                                    ))}
                                  </div>
                                )}

                                {/* WorkEngagementRecord Confirmation when HIRED */}
                                {(app.status === 'HIRED' || engagement) && (
                                  <div className="p-4 rounded-2xl bg-[#FFF9F4] border border-[#FFD9B8] space-y-3">
                                    <div className="flex items-center justify-between text-xs">
                                      <span className="font-extrabold text-[#D47220] flex items-center gap-1.5">
                                        <Award className="w-4 h-4" />
                                        Work Engagement Record ({engagement?.status || 'ACTIVE'})
                                      </span>
                                      {engagement?.employerConfirmedAt && (
                                        <span className="text-[#389461] font-bold">
                                          Employer Confirmed {formatShortDate(engagement.employerConfirmedAt)}
                                        </span>
                                      )}
                                    </div>

                                    {engagement && !engagement.employerConfirmedAt && (
                                      <div className="space-y-2.5">
                                        <div className="flex flex-wrap items-center gap-3">
                                          <label className="text-[11px] font-bold text-[#352F2A] flex items-center gap-1">
                                            <Star className="w-3.5 h-3.5 text-[#FA9C4D]" />
                                            Rating:
                                            <select
                                              value={engagementRatingByAppId[app.id] ?? 5}
                                              onChange={(e) =>
                                                setEngagementRatingByAppId((prev) => ({
                                                  ...prev,
                                                  [app.id]: Number(e.target.value),
                                                }))
                                              }
                                              className="ml-1 px-2 py-1 text-xs bg-white border border-[#EFECE6] rounded-lg"
                                            >
                                              {[5, 4, 3, 2, 1].map((r) => (
                                                <option key={r} value={r}>
                                                  {r} / 5
                                                </option>
                                              ))}
                                            </select>
                                          </label>
                                          <input
                                            type="text"
                                            value={engagementFeedbackByAppId[app.id] || ''}
                                            onChange={(e) =>
                                              setEngagementFeedbackByAppId((prev) => ({
                                                ...prev,
                                                [app.id]: e.target.value,
                                              }))
                                            }
                                            placeholder="Employer feedback on site work quality..."
                                            className="flex-1 px-3 py-1.5 text-xs bg-white border border-[#EFECE6] rounded-xl"
                                          />
                                          <button
                                            type="button"
                                            onClick={() =>
                                              void handleConfirmEngagement(
                                                app.id,
                                                engagement.id,
                                                selectedJob.requiredSkillCodes
                                              )
                                            }
                                            className="px-3.5 py-1.5 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-xs font-bold"
                                          >
                                            Confirm Work Completed
                                          </button>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>

                              {/* 3. AUTHORIZED ACADEMIC / LEARNING PERFORMANCE */}
                              <div className="space-y-2.5">
                                <h4 className="text-sm font-extrabold text-[#352F2A] flex items-center gap-2">
                                  <GraduationCap className="w-4 h-4 text-[#FA9C4D]" />
                                  <span>Authorized Academic / Learning Performance</span>
                                </h4>

                                {packet.academicPerformance ? (
                                  <div className="p-4 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6] space-y-2.5">
                                    <div className="text-xs font-bold text-[#352F2A]">
                                      Completed Modules: {packet.academicPerformance.completedModulesCount} •
                                      Average Completion: {packet.academicPerformance.averageCompletionPercent}%
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                      {packet.academicPerformance.records.map((rec) => (
                                        <div
                                          key={rec.id}
                                          className="p-2.5 rounded-xl bg-white border border-[#EFECE6] text-xs"
                                        >
                                          <div className="font-bold text-[#352F2A]">{rec.title}</div>
                                          <div className="text-[11px] text-[#636160]">
                                            {rec.moduleCode} • {rec.status} ({rec.completionPercent}%)
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                ) : (
                                  <div className="p-3 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] text-xs text-[#636160]">
                                    Not shared by applicant (explicit opt-in consent via ShareGrant required).
                                  </div>
                                )}
                              </div>
                            </article>
                          );
                        })
                      )}
                    </div>
                  )}
                </>
              ) : (
                <div className="skillup-card p-8 text-center text-xs text-[#636160]">
                  Select or create a job posting to inspect candidates and applicant packets.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
