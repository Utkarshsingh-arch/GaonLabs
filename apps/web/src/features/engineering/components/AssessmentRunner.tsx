import React, { useState } from 'react';
import { ClipboardCheck, CheckCircle2, AlertCircle } from 'lucide-react';
import type { Assessment, StudentAssessmentAttempt } from '../types/engineering';
import {
  evaluateQuestionAnswer,
  loadEngineeringProgress,
  submitModuleAssessment,
} from '../services/engineeringStorage';

interface AssessmentRunnerProps {
  studentId: string;
  subjectId: string;
  moduleId: string;
  assessment: Assessment;
  onAttemptSaved?: (attempt: StudentAssessmentAttempt) => void;
}

export const AssessmentRunner: React.FC<AssessmentRunnerProps> = ({
  studentId,
  subjectId,
  moduleId,
  assessment,
  onAttemptSaved,
}) => {
  const existing = loadEngineeringProgress(studentId).assessmentAttempts[assessment.id];
  const [answers, setAnswers] = useState<Record<string, string | string[]>>(
    existing?.answersByQuestionId || {}
  );
  const [attempt, setAttempt] = useState<StudentAssessmentAttempt | undefined>(existing);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = submitModuleAssessment(studentId, subjectId, moduleId, assessment, answers);
    setAttempt(res.attempt);
    if (onAttemptSaved) onAttemptSaved(res.attempt);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-5 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#EFECE6] pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#EEF4FF] text-[#2463EB] flex items-center justify-center shrink-0">
            <ClipboardCheck className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-[#352F2A]">{assessment.title}</h3>
            <p className="text-[11px] text-[#636160]">
              Passing criterion: {assessment.passingThresholdPercent}% • Real answer evaluation
            </p>
          </div>
        </div>

        {attempt && (
          <span
            className={`px-3 py-1 rounded-full text-xs font-extrabold ${
              attempt.passed
                ? 'bg-[#CEECDA] text-[#246A42]'
                : 'bg-[#FFEEDD] text-[#D47220]'
            }`}
          >
            Recorded Score: {attempt.correctCount}/{attempt.totalQuestions} ({attempt.percentage}%)
          </span>
        )}
      </div>

      <div className="space-y-4">
        {assessment.questions.map((q, qIdx) => {
          const submittedVal = attempt?.answersByQuestionId[q.id];
          const isCorrect = attempt ? evaluateQuestionAnswer(q, submittedVal) : undefined;

          return (
            <div
              key={q.id}
              className="rounded-xl border border-[#EFECE6] bg-[#FBFAF9] p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="text-xs font-extrabold text-[#352F2A]">
                  Q{qIdx + 1}. {q.prompt}
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#FFFFFF] border border-[#EFECE6] text-[#9E9B97] shrink-0">
                  {q.topicTag}
                </span>
              </div>

              {q.options && (
                <div className="space-y-2">
                  {q.options.map((opt) => {
                    const checked = answers[q.id] === opt.id;
                    return (
                      <label
                        key={opt.id}
                        className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                          checked
                            ? 'bg-[#FFEEDD]/60 border-[#FA9C4D] font-bold text-[#352F2A]'
                            : 'bg-[#FFFFFF] border-[#EFECE6] text-[#636160]'
                        }`}
                      >
                        <input
                          type="radio"
                          name={q.id}
                          checked={checked}
                          onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))}
                        />
                        <span>{opt.text}</span>
                      </label>
                    );
                  })}
                </div>
              )}

              {(q.type === 'numeric' || q.type === 'fill_blank') && (
                <input
                  type="text"
                  value={String(answers[q.id] || '')}
                  onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                  placeholder={q.type === 'numeric' ? 'Enter exact number...' : 'Enter answer...'}
                  className="w-full sm:w-64 px-3 py-2 rounded-xl border border-[#EFECE6] bg-[#FFFFFF] font-mono text-xs"
                />
              )}

              {attempt && (
                <div
                  className={`flex items-start gap-2 rounded-lg p-2.5 text-xs ${
                    isCorrect
                      ? 'bg-[#CEECDA]/60 text-[#246A42]'
                      : 'bg-[#FFEEDD]/70 text-[#D47220]'
                  }`}
                >
                  {isCorrect ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <span className="font-extrabold">
                      {isCorrect ? 'Correct:' : 'Review Concept:'}
                    </span>{' '}
                    {q.explanation}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          className="px-4 py-2 rounded-xl bg-[#FA9C4D] hover:bg-[#e5893c] text-white text-xs font-extrabold"
        >
          Evaluate Answers
        </button>
      </div>
    </form>
  );
};
