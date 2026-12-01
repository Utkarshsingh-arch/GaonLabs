import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Cpu,
  ExternalLink,
  FileCheck2,
  KeyRound,
  QrCode,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import {
  getAssessorAttemptReview,
  getAssessorQueue,
  submitAssessorDecision,
} from '../services/kaushalApi';
import {
  AssessmentAttemptStatus,
  AssessorAttemptReviewDTO,
  AssessorCriterionEvaluation,
  AssessorDecisionResponse,
  AssessorOutcome,
  AssessorQueueItemDTO,
} from '../types';
import { formatShortDate, ProvenanceBadge } from '../components/kaushalUi';

const OUTCOME_OPTIONS: Array<{
  value: AssessorOutcome;
  label: string;
  description: string;
  activeClass: string;
}> = [
  {
    value: 'PASS',
    label: 'PASS',
    description: 'Issue signed Ed25519 credential',
    activeClass: 'bg-[#CEECDA] border-[#48AF76] text-[#389461]',
  },
  {
    value: 'NEEDS_IMPROVEMENT',
    label: 'NEEDS_IMPROVEMENT',
    description: 'Worker should fix wiring & resubmit',
    activeClass: 'bg-amber-50 border-amber-400 text-amber-900',
  },
  {
    value: 'REQUIRES_REASSESSMENT',
    label: 'REQUIRES_REASSESSMENT',
    description: 'New attempt required with clear proof',
    activeClass: 'bg-orange-50 border-orange-400 text-orange-900',
  },
  {
    value: 'UNABLE_TO_VERIFY',
    label: 'UNABLE_TO_VERIFY',
    description: 'Challenge code or media unreadable',
    activeClass: 'bg-[#FFE2E2] border-[#E5484D] text-[#E5484D]',
  },
];

export const AssessorQueuePage: React.FC = () => {
  const [queue, setQueue] = useState<AssessorQueueItemDTO[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('PENDING');
  const [selectedAttemptId, setSelectedAttemptId] = useState<string | null>(null);
  const [review, setReview] = useState<AssessorAttemptReviewDTO | null>(null);
  const [brokenMediaIds, setBrokenMediaIds] = useState<Record<string, boolean>>({});

  const [isLoadingQueue, setIsLoadingQueue] = useState<boolean>(true);
  const [isLoadingReview, setIsLoadingReview] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [decisionResult, setDecisionResult] = useState<AssessorDecisionResponse | null>(null);

  // Human Assessor Decision State
  const [outcome, setOutcome] = useState<AssessorOutcome>('PASS');
  const [challengeVerified, setChallengeVerified] = useState<boolean>(false);
  const [rubricEvals, setRubricEvals] = useState<Record<string, AssessorCriterionEvaluation>>({});
  const [rationale, setRationale] = useState<string>('');
  const [improvementGuidance, setImprovementGuidance] = useState<string>('');

  const loadQueue = async (filter: string) => {
    setIsLoadingQueue(true);
    setErrorMessage(null);
    try {
      const items = await getAssessorQueue(
        filter === 'ASSESSED'
          ? { status: 'ASSESSED' as AssessmentAttemptStatus }
          : undefined
      );
      setQueue(items);
      if (items.length > 0 && (!selectedAttemptId || !items.some((i) => i.attempt.id === selectedAttemptId))) {
        setSelectedAttemptId(items[0].attempt.id);
      } else if (items.length === 0) {
        setSelectedAttemptId(null);
        setReview(null);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to load assessor queue');
    } finally {
      setIsLoadingQueue(false);
    }
  };

  useEffect(() => {
    void loadQueue(statusFilter);
  }, [statusFilter]);

  useEffect(() => {
    if (!selectedAttemptId) return;
    let active = true;
    setIsLoadingReview(true);
    setDecisionResult(null);
    setBrokenMediaIds({});

    getAssessorAttemptReview(selectedAttemptId)
      .then((data) => {
        if (!active) return;
        setReview(data);
        setChallengeVerified(false);
        setOutcome('PASS');
        setRationale('');
        setImprovementGuidance('');

        const initialEvals: Record<string, AssessorCriterionEvaluation> = {};
        for (const criterion of data.taskManifest?.rubricCriteria ?? []) {
          initialEvals[criterion.criterionId] = {
            criterionId: criterion.criterionId,
            met: true,
            note: '',
          };
        }
        setRubricEvals(initialEvals);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(err instanceof Error ? err.message : 'Failed to load attempt review');
      })
      .finally(() => {
        if (active) setIsLoadingReview(false);
      });

    return () => {
      active = false;
    };
  }, [selectedAttemptId]);

  const criticalSafetyFailed = (review?.taskManifest?.rubricCriteria ?? []).some(
    (c) => c.isCriticalSafetyCheck && rubricEvals[c.criterionId]?.met === false
  );

  const handleSubmitDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!review) return;

    if (outcome === 'PASS' && !challengeVerified) {
      setErrorMessage('You must verify the handwritten session challenge code before issuing PASS.');
      return;
    }
    if (outcome === 'PASS' && criticalSafetyFailed) {
      setErrorMessage('Cannot issue PASS when any critical safety criterion is marked Not Met.');
      return;
    }
    if (!rationale.trim()) {
      setErrorMessage('Please enter a human assessor rationale for this decision.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const response = await submitAssessorDecision(review.attempt.id, {
        assessorAccountId: 'kaushal-demo-assessor',
        outcome,
        rubricEvaluations: Object.values(rubricEvals),
        rationale: rationale.trim(),
        improvementGuidance: improvementGuidance.trim() || undefined,
        challengeVerified,
      });
      setDecisionResult(response);
      await loadQueue(statusFilter);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to record assessor decision');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex-1 bg-[#FBFAF9] py-8 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="skillup-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="px-3 py-1 rounded-full bg-[#FFEEDD] text-[#D47220] border border-[#FFD9B8] text-[11px] font-extrabold uppercase tracking-wider">
              Human Trade Assessor Workspace
            </span>
            <h1 className="text-2xl font-extrabold text-[#352F2A] mt-2">
              Verification Queue &amp; Rubric Assessment
            </h1>
            <p className="text-xs text-[#636160] mt-0.5">
              Inspect original evidence media, compare against versioned rubrics, and issue human decisions. AI never decides pass or fail.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-xs font-bold bg-[#FBFAF9] border border-[#EFECE6] rounded-2xl text-[#352F2A]"
            >
              <option value="PENDING">Pending Review</option>
              <option value="ASSESSED">Assessed History</option>
            </select>
            <button
              type="button"
              onClick={() => void loadQueue(statusFilter)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6] hover:bg-[#FFEEDD] text-xs font-bold text-[#352F2A]"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#FA9C4D]" />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {errorMessage && (
          <div className="p-3.5 rounded-2xl bg-[#FFE2E2] border border-[#FFD0D0] text-xs font-bold text-[#E5484D] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {decisionResult && (
          <div className="p-5 rounded-3xl bg-[#F2FAF5] border border-[#A1DCB9] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-extrabold text-[#389461] flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5" />
                Assessor Decision Recorded: {decisionResult.decision.outcome}
              </div>
              {decisionResult.credential && (
                <Link
                  to={`/verify/${encodeURIComponent(decisionResult.credential.credentialCode)}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#389461] text-white text-xs font-bold"
                >
                  <QrCode className="w-4 h-4" />
                  <span>Open Verifiable Credential ({decisionResult.credential.credentialCode})</span>
                </Link>
              )}
            </div>
            <p className="text-xs text-[#352F2A]">{decisionResult.decision.rationale}</p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* LEFT QUEUE LIST */}
          <div className="skillup-card p-5 space-y-3 h-fit">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[#352F2A] flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-[#FA9C4D]" />
                <span>Submissions ({queue.length})</span>
              </h2>
            </div>

            {isLoadingQueue ? (
              <div className="text-xs text-[#636160] py-6 text-center">Loading queue...</div>
            ) : queue.length === 0 ? (
              <div className="p-4 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] text-xs text-[#636160]">
                No submissions in this queue filter.
              </div>
            ) : (
              <div className="space-y-2.5">
                {queue.map((item) => {
                  const isSelected = item.attempt.id === selectedAttemptId;
                  return (
                    <button
                      key={item.attempt.id}
                      type="button"
                      onClick={() => setSelectedAttemptId(item.attempt.id)}
                      className={`w-full p-3.5 rounded-2xl border text-left transition-all ${
                        isSelected
                          ? 'bg-[#FFEEDD]/70 border-[#FA9C4D] shadow-soft-sm'
                          : 'bg-[#FBFAF9] border-[#EFECE6] hover:bg-[#FAF5EF]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-[#352F2A]">{item.workerDisplayName}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white border border-[#EFECE6] text-[#D47220] font-bold">
                          {item.attempt.challengeCode}
                        </span>
                      </div>
                      <div className="text-[11px] font-semibold text-[#636160] mt-1 line-clamp-1">
                        {item.taskTitle}
                      </div>
                      <div className="text-[10px] text-[#9E9B97] mt-1 flex items-center justify-between">
                        <span>{item.workerLocation.town}, {item.workerLocation.district}</span>
                        <span>{item.attempt.status}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* RIGHT WORKSPACE */}
          <div className="lg:col-span-2 space-y-6">
            {isLoadingReview ? (
              <div className="skillup-card p-8 text-center text-xs font-semibold text-[#636160]">
                Loading submission details...
              </div>
            ) : !review ? (
              <div className="skillup-card p-8 text-center text-xs text-[#636160]">
                Select a worker attempt from the queue to inspect original evidence and rubric criteria.
              </div>
            ) : (
              <>
                {/* Worker & Task Rubric Version Header */}
                <section className="skillup-card p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-bold uppercase text-[#D47220]">
                        {review.taskManifest?.taskCode || review.attempt.skillCode} • Rubric v
                        {review.taskManifest?.version || '1.0.0'}
                      </div>
                      <h2 className="text-lg font-extrabold text-[#352F2A] mt-0.5">
                        {review.workerProfile.displayName} ({review.workerProfile.town},{' '}
                        {review.workerProfile.district})
                      </h2>
                      <div className="text-xs text-[#636160] mt-0.5">
                        Submitted: {formatShortDate(review.attempt.submittedAt)} • Status:{' '}
                        <strong>{review.attempt.status}</strong>
                      </div>
                    </div>

                    <div className="px-4 py-2.5 rounded-2xl bg-[#FFF9F4] border border-[#FFD9B8] text-center">
                      <div className="text-[10px] font-bold uppercase text-[#D47220] flex items-center gap-1 justify-center">
                        <KeyRound className="w-3 h-3" /> Expected Challenge Code
                      </div>
                      <div className="text-lg font-black font-mono tracking-widest text-[#352F2A]">
                        {review.attempt.challengeCode}
                      </div>
                    </div>
                  </div>
                </section>

                {/* Original Evidence Section */}
                <section className="skillup-card p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-extrabold text-[#352F2A] flex items-center gap-2">
                      <FileCheck2 className="w-5 h-5 text-[#FA9C4D]" />
                      <span>Original Worker Evidence ({review.attempt.evidenceAssets?.length ?? 0})</span>
                    </h3>
                    <ProvenanceBadge state="EVIDENCE_SUBMITTED" />
                  </div>

                  {review.attempt.evidenceAssets && review.attempt.evidenceAssets.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {review.attempt.evidenceAssets.map((asset) => {
                        const signed = review.evidenceSignedUrls.find((s) => s.assetId === asset.id);
                        const playbackUrl = signed?.playbackUrl;
                        const mediaFailed = Boolean(brokenMediaIds[asset.id]);

                        return (
                          <div
                            key={asset.id}
                            className="p-4 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] space-y-2.5"
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-extrabold text-[#352F2A]">
                                {asset.mediaType} • {asset.stepId || 'general'}
                              </span>
                              <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-[#FFEEDD] text-[#D47220]">
                                Code: {asset.challengeCode}
                              </span>
                            </div>

                            {playbackUrl && !mediaFailed ? (
                              asset.mediaType === 'VIDEO' ? (
                                <video
                                  controls
                                  src={playbackUrl}
                                  onError={() => setBrokenMediaIds((p) => ({ ...p, [asset.id]: true }))}
                                  className="w-full rounded-xl bg-black max-h-48"
                                />
                              ) : asset.mediaType === 'PHOTO' ? (
                                <img
                                  src={playbackUrl}
                                  alt={asset.stepId || 'Evidence'}
                                  onError={() => setBrokenMediaIds((p) => ({ ...p, [asset.id]: true }))}
                                  className="w-full rounded-xl object-cover max-h-48 border border-[#EFECE6]"
                                />
                              ) : null
                            ) : (
                              <div className="p-3 rounded-xl bg-white border border-dashed border-[#D9D6D0] text-[11px] text-[#636160] space-y-1">
                                <div className="font-bold text-[#352F2A]">Signed Evidence Reference</div>
                                <div className="font-mono text-[10px] break-all">{asset.storageKey}</div>
                              </div>
                            )}

                            <div className="text-[10px] font-mono text-[#636160] flex items-center justify-between gap-2">
                              <span className="truncate">SHA-256: {asset.sha256Hash.slice(0, 16)}...</span>
                              {playbackUrl && (
                                <a
                                  href={playbackUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-[#FA9C4D] font-bold hover:underline shrink-0"
                                >
                                  <span>Signed URL</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-4 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] text-xs text-[#636160]">
                      No evidence media uploaded for this attempt yet.
                    </div>
                  )}
                </section>

                {/* Clearly Separated AI Pre-Screen Observations (Advisory Only) */}
                <section className="p-6 rounded-3xl bg-sky-50/75 border border-sky-200 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Cpu className="w-5 h-5 text-sky-700" />
                      <h3 className="text-base font-extrabold text-sky-950">
                        AI Observations (Advisory Pre-Screen Only — Not a Decision)
                      </h3>
                    </div>
                    <ProvenanceBadge state="AI_ASSISTED_REVIEW" />
                  </div>

                  {review.attempt.aiObservations && review.attempt.aiObservations.length > 0 ? (
                    review.attempt.aiObservations.map((obs) => (
                      <div key={obs.id} className="space-y-2.5 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-sky-800 font-mono">
                          <span>
                            Model: {obs.modelName} • Prompt: {obs.promptVersion}
                          </span>
                          <span>
                            Challenge Matched:{' '}
                            <strong>{obs.challengeCodeMatched ? 'Yes' : 'Unconfirmed'}</strong>
                          </span>
                        </div>
                        <p className="text-[#352F2A] leading-relaxed bg-white/80 p-3 rounded-2xl border border-sky-200">
                          {obs.summary}
                        </p>
                        {obs.criterionSignals.length > 0 && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {obs.criterionSignals.map((sig) => (
                              <div
                                key={sig.criterionId}
                                className="p-2.5 rounded-xl bg-white border border-sky-200 text-[11px]"
                              >
                                <div className="font-bold text-sky-900">
                                  {sig.criterionId} — {sig.status}
                                </div>
                                <div className="text-[#636160] mt-0.5">{sig.rationale}</div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="text-xs text-sky-900">No AI pre-screen observation attached.</div>
                  )}
                </section>

                {/* HUMAN ASSESSOR DECISION CONTROLS */}
                <section className="skillup-card p-6 border-[#A1DCB9] space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-extrabold text-[#352F2A] flex items-center gap-2">
                        <UserCheck className="w-5 h-5 text-[#48AF76]" />
                        <span>Human Trade Assessor Decision</span>
                      </h3>
                      <p className="text-xs text-[#636160] mt-0.5">
                        Final rubric scoring, safety confirmation, and credential issuance.
                      </p>
                    </div>
                    <ProvenanceBadge state="ASSESSOR_VERIFIED" />
                  </div>

                  <form onSubmit={handleSubmitDecision} className="space-y-5">
                    {/* Challenge verification checkbox */}
                    <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#FFF9F4] border border-[#FFD9B8] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={challengeVerified}
                        onChange={(e) => setChallengeVerified(e.target.checked)}
                        className="mt-0.5 rounded border-[#D9D6D0] text-[#48AF76] focus:ring-[#48AF76]"
                      />
                      <div className="text-xs text-[#352F2A]">
                        <span className="font-extrabold">Challenge Code Visually Verified: </span>
                        <span>
                          I directly observed handwritten challenge code{' '}
                          <code className="font-mono font-bold px-1.5 py-0.5 bg-white rounded border border-[#FFD9B8]">
                            {review.attempt.challengeCode}
                          </code>{' '}
                          in the evidence media.
                        </span>
                      </div>
                    </label>

                    {/* Rubric Criteria Evaluation */}
                    <div className="space-y-3">
                      <div className="text-xs font-extrabold text-[#352F2A]">
                        Rubric Criteria (v{review.taskManifest?.version || '1.0.0'})
                      </div>

                      {(review.taskManifest?.rubricCriteria ?? []).map((criterion) => {
                        const evalEntry = rubricEvals[criterion.criterionId] ?? {
                          criterionId: criterion.criterionId,
                          met: true,
                          note: '',
                        };

                        return (
                          <div
                            key={criterion.criterionId}
                            className="p-4 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] space-y-2.5"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="space-y-0.5 max-w-xl">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-xs font-extrabold text-[#352F2A]">
                                    {criterion.label}
                                  </span>
                                  {criterion.isCriticalSafetyCheck && (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FFE2E2] text-[#E5484D]">
                                      <ShieldAlert className="w-3 h-3" /> Critical Safety
                                    </span>
                                  )}
                                  <span className="text-[10px] font-mono text-[#636160]">
                                    Weight: {criterion.weight}%
                                  </span>
                                </div>
                                <div className="text-[11px] text-[#636160]">
                                  Standard: {criterion.passingStandard}
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRubricEvals((prev) => ({
                                      ...prev,
                                      [criterion.criterionId]: { ...evalEntry, met: true },
                                    }))
                                  }
                                  className={`px-3 py-1 rounded-xl text-xs font-bold border transition ${
                                    evalEntry.met
                                      ? 'bg-[#CEECDA] border-[#48AF76] text-[#389461]'
                                      : 'bg-white border-[#EFECE6] text-[#636160]'
                                  }`}
                                >
                                  Met
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRubricEvals((prev) => ({
                                      ...prev,
                                      [criterion.criterionId]: { ...evalEntry, met: false },
                                    }))
                                  }
                                  className={`px-3 py-1 rounded-xl text-xs font-bold border transition ${
                                    !evalEntry.met
                                      ? 'bg-[#FFE2E2] border-[#E5484D] text-[#E5484D]'
                                      : 'bg-white border-[#EFECE6] text-[#636160]'
                                  }`}
                                >
                                  Not Met
                                </button>
                              </div>
                            </div>

                            <input
                              type="text"
                              value={evalEntry.note || ''}
                              onChange={(e) =>
                                setRubricEvals((prev) => ({
                                  ...prev,
                                  [criterion.criterionId]: { ...evalEntry, note: e.target.value },
                                }))
                              }
                              placeholder="Optional criterion observation note..."
                              className="w-full px-3 py-1.5 text-[11px] bg-white border border-[#EFECE6] rounded-xl text-[#352F2A]"
                            />
                          </div>
                        );
                      })}
                    </div>

                    {/* Outcome Buttons */}
                    <div className="space-y-2">
                      <div className="text-xs font-extrabold text-[#352F2A]">Human Verdict</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {OUTCOME_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setOutcome(opt.value)}
                            className={`p-3 rounded-2xl border text-left transition ${
                              outcome === opt.value
                                ? opt.activeClass
                                : 'bg-[#FBFAF9] border-[#EFECE6] text-[#636160] hover:bg-[#FAF5EF]'
                            }`}
                          >
                            <div className="text-xs font-extrabold">{opt.label}</div>
                            <div className="text-[11px] opacity-90">{opt.description}</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Rationale & Improvement Guidance */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-[#352F2A] mb-1">
                          Assessor Rationale *
                        </label>
                        <textarea
                          rows={3}
                          required
                          value={rationale}
                          onChange={(e) => setRationale(e.target.value)}
                          placeholder="Document 0 V isolation check, strapper routing, and continuity observation..."
                          className="w-full px-3.5 py-2.5 text-xs bg-[#FBFAF9] border border-[#EFECE6] rounded-2xl text-[#352F2A]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#352F2A] mb-1">
                          Improvement Guidance (Recommended if not PASS)
                        </label>
                        <textarea
                          rows={3}
                          value={improvementGuidance}
                          onChange={(e) => setImprovementGuidance(e.target.value)}
                          placeholder="Specific steps the worker should improve before re-submitting..."
                          className="w-full px-3.5 py-2.5 text-xs bg-[#FBFAF9] border border-[#EFECE6] rounded-2xl text-[#352F2A]"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#389461] hover:bg-[#2F7D52] disabled:opacity-50 text-white text-xs font-extrabold transition"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>{isSubmitting ? 'Recording Decision...' : `Record ${outcome} Decision`}</span>
                      </button>
                    </div>
                  </form>
                </section>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
