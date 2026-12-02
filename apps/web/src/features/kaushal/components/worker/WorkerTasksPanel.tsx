import React, { useMemo, useState } from 'react';
import { ArrowRight, ChevronDown, ClipboardCheck, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AssessmentAttemptDTO, KaushalTaskManifest, LocalAttemptRecord } from '../../types';
import { formatShortDate } from '../kaushalUi';

export interface WorkerTasksPanelProps {
  tasks: KaushalTaskManifest[];
  attempts: AssessmentAttemptDTO[];
  unsyncedLocalAttempts: LocalAttemptRecord[];
}

interface AttemptStatusMeta {
  label: 'Passed' | 'Needs Improvement' | 'Pending Review' | 'In Progress' | 'Cancelled';
  badgeClass: string;
}

const ATTEMPT_STATUS_PILLS: Record<AttemptStatusMeta['label'], string> = {
  Passed: 'bg-[#E8F7EE] text-[#389461] border-[#CEECDA]',
  'Needs Improvement': 'bg-amber-50 text-amber-800 border-amber-200',
  'Pending Review': 'bg-amber-50 text-amber-800 border-amber-200',
  'In Progress': 'bg-[#FAF5EF] text-[#636160] border-[#E5E0D8]',
  Cancelled: 'bg-[#FAF5EF] text-[#636160] border-[#E5E0D8]',
};

function getAttemptStatusMeta(attempt: AssessmentAttemptDTO): AttemptStatusMeta {
  let label: AttemptStatusMeta['label'] = 'Pending Review';
  if (attempt.assessorDecision) {
    label = attempt.assessorDecision.outcome === 'PASS' ? 'Passed' : 'Needs Improvement';
  } else if (attempt.status === 'IN_PROGRESS') {
    label = 'In Progress';
  } else if (attempt.status === 'CANCELLED') {
    label = 'Cancelled';
  }
  return { label, badgeClass: ATTEMPT_STATUS_PILLS[label] };
}

/**
 * Displays practical task cards and the worker's existing assessment attempts.
 */
export const WorkerTasksPanel: React.FC<WorkerTasksPanelProps> = ({
  tasks,
  attempts,
  unsyncedLocalAttempts,
}) => {
  const [expandedAttemptId, setExpandedAttemptId] = useState<string | null>(null);

  const { bySkillCode, byId } = useMemo(() => {
    const skillMap = new Map<string, KaushalTaskManifest>();
    const idMap = new Map<string, KaushalTaskManifest>();
    for (const task of tasks) {
      skillMap.set(task.skillCode.toLowerCase(), task);
      idMap.set(task.id, task);
    }
    return { bySkillCode: skillMap, byId: idMap };
  }, [tasks]);

  const totalAttempts = unsyncedLocalAttempts.length + attempts.length;

  return (
    <div className="space-y-6">
      <section className="space-y-4">
        <div>
          <h2 className="text-base font-bold text-[#352F2A]">Practical Task Cards</h2>
          <p className="text-xs text-[#636160] mt-0.5">
            Complete step-by-step assessments to earn verified credentials.
          </p>
        </div>

        {tasks.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tasks.map((task) => (
              <div
                key={task.id}
                className="bg-[#FFFFFF] border border-[#EFECE6] rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#636160]">
                    <span className="font-semibold text-[#D47220]">{task.tradeName || task.trade}</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-[#9E9B97]" />
                      {task.estimatedDurationMin} min
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-[#352F2A]">{task.title}</h3>
                  <p className="text-xs text-[#636160] line-clamp-2 leading-relaxed">{task.summary}</p>
                </div>

                <div className="pt-3 border-t border-[#EFECE6] flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded-md text-[11px] font-medium border bg-[#FBFAF9] border-[#EFECE6] text-[#636160]">
                    {task.offlineCapable ? 'Offline ready' : 'Online'}
                  </span>
                  <Link
                    to={`/kaushal/tasks/${encodeURIComponent(task.id)}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-xs font-semibold transition-colors"
                  >
                    <span>Start Task</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-[#FFFFFF] border border-[#EFECE6] rounded-2xl p-8 text-center space-y-2">
            <ClipboardCheck className="w-6 h-6 text-[#9E9B97] mx-auto" />
            <div className="text-sm font-semibold text-[#352F2A]">No practical tasks available</div>
            <p className="text-xs text-[#636160]">New trade task cards appear here when published.</p>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-[#352F2A]">Assessment Attempts ({totalAttempts})</h2>

        {totalAttempts > 0 ? (
          <div className="space-y-3">
            {unsyncedLocalAttempts.map((local) => {
              const linkedTask = byId.get(local.taskId);
              const label = local.syncStatus === 'QUEUED' ? 'Pending Review' : 'In Progress';
              return (
                <div
                  key={local.clientAttemptId}
                  className="bg-[#FFFFFF] border border-[#EFECE6] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#352F2A]">
                        {linkedTask?.title ?? local.taskCode}
                      </span>
                      <span className={`px-2 py-0.5 rounded-md text-[11px] font-medium border ${ATTEMPT_STATUS_PILLS[label]}`}>
                        {label}
                      </span>
                    </div>
                    <div className="text-xs text-[#636160]">
                      {local.captures.length} local capture{local.captures.length === 1 ? '' : 's'} · Saved offline
                    </div>
                  </div>
                  <Link
                    to={`/kaushal/tasks/${encodeURIComponent(local.taskId)}`}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-xs font-semibold shrink-0 transition-colors"
                  >
                    <span>Continue</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              );
            })}

            {attempts.map((attempt) => {
              const statusMeta = getAttemptStatusMeta(attempt);
              const linkedTask = bySkillCode.get(attempt.skillCode.toLowerCase());
              const isExpanded = expandedAttemptId === attempt.id;
              const evidenceCount = attempt.evidenceAssets?.length ?? 0;

              return (
                <div key={attempt.id} className="bg-[#FFFFFF] border border-[#EFECE6] rounded-2xl p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#352F2A]">
                          {linkedTask?.title ?? attempt.skillCode}
                        </span>
                        <span className={`px-2 py-0.5 rounded-md text-[11px] font-medium border ${statusMeta.badgeClass}`}>
                          {statusMeta.label}
                        </span>
                      </div>
                      <div className="text-xs text-[#636160]">
                        {evidenceCount} evidence file{evidenceCount === 1 ? '' : 's'} ·{' '}
                        {attempt.submittedAt
                          ? `Submitted ${formatShortDate(attempt.submittedAt)}`
                          : `Started ${formatShortDate(attempt.createdAt)}`}
                      </div>
                    </div>

                    {attempt.status === 'IN_PROGRESS' && linkedTask ? (
                      <Link
                        to={`/kaushal/tasks/${encodeURIComponent(linkedTask.id)}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-xs font-semibold shrink-0 transition-colors"
                      >
                        <span>Continue</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setExpandedAttemptId((p) => (p === attempt.id ? null : attempt.id))}
                        aria-expanded={isExpanded}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#EFECE6] bg-[#FBFAF9] hover:bg-[#FAF5EF] text-xs font-medium text-[#352F2A] shrink-0 transition-colors"
                      >
                        <span>View</span>
                        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                      </button>
                    )}
                  </div>

                  {isExpanded && (
                    <div className="pt-3 border-t border-[#EFECE6] space-y-2.5 text-xs">
                      <div className="text-[#636160]">
                        Challenge code: <span className="font-mono text-[#352F2A]">{attempt.challengeCode}</span>
                      </div>

                      {attempt.assessorDecision && (
                        <div className="p-3 rounded-xl bg-[#FBFAF9] border border-[#EFECE6] space-y-1">
                          <div className="font-semibold text-[#352F2A]">
                            Assessor decision: {attempt.assessorDecision.outcome.replace(/_/g, ' ')}
                          </div>
                          <p className="text-[#636160]">{attempt.assessorDecision.rationale}</p>
                          {attempt.assessorDecision.improvementGuidance && (
                            <p className="text-[#D47220] font-medium">
                              Guidance: {attempt.assessorDecision.improvementGuidance}
                            </p>
                          )}
                        </div>
                      )}

                      {(attempt.aiObservations ?? []).map((obs) => (
                        <div key={obs.id} className="p-3 rounded-xl bg-[#FBFAF9] border border-[#EFECE6] space-y-1">
                          <div className="font-semibold text-[#352F2A]">AI pre-screen note (advisory)</div>
                          <p className="text-[#636160]">{obs.summary}</p>
                        </div>
                      ))}

                      {attempt.assessorDecision && attempt.assessorDecision.outcome !== 'PASS' && linkedTask && (
                        <Link
                          to={`/kaushal/tasks/${encodeURIComponent(linkedTask.id)}`}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FA9C4D] hover:underline"
                        >
                          <span>Continue and resubmit task</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-[#FFFFFF] border border-[#EFECE6] rounded-2xl p-6 text-xs text-[#636160]">
            No task attempts yet. Select a task card above to begin.
          </div>
        )}
      </section>
    </div>
  );
};
