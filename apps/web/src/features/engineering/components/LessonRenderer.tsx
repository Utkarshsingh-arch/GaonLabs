import React, { useState } from 'react';
import { CheckCircle2, Eye, Lightbulb } from 'lucide-react';
import type { InteractiveLabConfig, Lesson, ProgressStatus } from '../types/engineering';
import {
  evaluateQuestionAnswer,
  updateLessonStatus,
} from '../services/engineeringStorage';
import { DiagramRenderer } from './DiagramRenderer';
import { InteractiveLabHost } from './InteractiveLabHost';
import { CodeSandboxShell } from './CodeSandboxShell';
import { AcademicReferencesPanel } from './AcademicReferencesPanel';
import { ContentStatusBadge, ProgressBadge } from './ProgressBadge';

interface LessonRendererProps {
  studentId: string;
  lesson: Lesson;
  currentStatus: ProgressStatus;
  attachedLab?: InteractiveLabConfig;
  onProgressUpdated: () => void;
}

export const LessonRenderer: React.FC<LessonRendererProps> = ({
  studentId,
  lesson,
  currentStatus,
  attachedLab,
  onProgressUpdated,
}) => {
  const [showHint, setShowHint] = useState(false);
  const [showPracticeAnswer, setShowPracticeAnswer] = useState(false);
  const [kcInput, setKcInput] = useState<string>('');
  const [kcChecked, setKcChecked] = useState<{ submitted: boolean; correct: boolean }>({
    submitted: false,
    correct: false,
  });

  const handleMarkCompleted = () => {
    updateLessonStatus(studentId, lesson.subjectId, lesson.moduleId, lesson.id, 'completed');
    onProgressUpdated();
  };

  const handleCheckKnowledge = (e: React.FormEvent) => {
    e.preventDefault();
    const correct = evaluateQuestionAnswer(lesson.knowledgeCheck, kcInput);
    setKcChecked({ submitted: true, correct });
    if (correct) {
      updateLessonStatus(studentId, lesson.subjectId, lesson.moduleId, lesson.id, 'completed', {
        knowledgeCheckAnsweredCorrectly: true,
      });
      onProgressUpdated();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Metadata Bar */}
      <div className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <ContentStatusBadge status={lesson.contentStatus} />
          <span className="text-xs font-semibold text-[#636160]">
            Estimated study time: {lesson.estimatedMinutes} min
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <ProgressBadge status={currentStatus} />
          {currentStatus !== 'completed' && (
            <button
              type="button"
              onClick={handleMarkCompleted}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#48AF76] hover:bg-[#389461] text-white text-xs font-bold"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Mark Lesson Completed</span>
            </button>
          )}
        </div>
      </div>

      {/* 1. Core Concept Explanation */}
      <section className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-5 space-y-3">
        <h2 className="text-sm font-extrabold text-[#352F2A]">1. Core Concept Explanation</h2>
        <div className="space-y-2.5 text-sm text-[#352F2A] leading-relaxed">
          {lesson.conceptExplanation.map((para, idx) => (
            <p key={idx}>{para}</p>
          ))}
        </div>
      </section>

      {/* 2. Step-by-step Walkthrough */}
      <section className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-5 space-y-3">
        <h2 className="text-sm font-extrabold text-[#352F2A]">2. Step-by-Step Walkthrough</h2>
        <ol className="space-y-2 list-decimal pl-5 text-xs sm:text-sm text-[#636160]">
          {lesson.stepByStepWalkthrough.map((step, i) => (
            <li key={i} className="leading-relaxed">
              {step}
            </li>
          ))}
        </ol>
      </section>

      {/* 3. Concept Diagram / Visual Illustration */}
      {lesson.diagram && <DiagramRenderer diagram={lesson.diagram} />}

      {/* 4. Mathematical Notation */}
      {lesson.mathematicalNotation && lesson.mathematicalNotation.length > 0 && (
        <section className="bg-[#EEF4FF]/60 rounded-2xl border border-[#C9DDFF] p-5 space-y-2">
          <h2 className="text-sm font-extrabold text-[#2463EB]">Mathematical Identities & Rules</h2>
          <div className="space-y-1.5 font-mono text-xs sm:text-sm text-[#352F2A]">
            {lesson.mathematicalNotation.map((expr, idx) => (
              <div key={idx} className="bg-[#FFFFFF] rounded-lg px-3 py-2 border border-[#EFECE6]">
                {expr}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 5. Code Example */}
      {lesson.codeExample && (
        <section className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[#352F2A]">Reference Code Example</h2>
            <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-[#FAF5EF] text-[#D47220]">
              {lesson.codeExample.filename}
            </span>
          </div>
          <pre className="rounded-xl bg-[#24201D] text-[#FAF5EF] p-4 text-xs font-mono overflow-x-auto leading-relaxed">
            <code>{lesson.codeExample.code}</code>
          </pre>
          <p className="text-xs text-[#636160]">{lesson.codeExample.walkthrough}</p>
        </section>
      )}

      {/* 6. Worked Example */}
      {lesson.workedExample && (
        <section className="bg-[#FAF5EF] rounded-2xl border border-[#FFD9B8] p-5 space-y-2.5">
          <h2 className="text-sm font-extrabold text-[#D47220]">
            Worked Example: {lesson.workedExample.title}
          </h2>
          <p className="text-xs font-bold text-[#352F2A]">{lesson.workedExample.problem}</p>
          <ol className="list-decimal pl-5 space-y-1 text-xs text-[#636160]">
            {lesson.workedExample.steps.map((s, idx) => (
              <li key={idx}>{s}</li>
            ))}
          </ol>
          <div className="pt-1 text-xs font-extrabold text-[#246A42]">
            Result: {lesson.workedExample.result}
          </div>
        </section>
      )}

      {/* 7. Embedded Interactive Lab */}
      {attachedLab && <InteractiveLabHost lab={attachedLab} />}

      {/* 8. Coding Sandbox Workspace */}
      {lesson.codingExercise && (
        <CodeSandboxShell studentId={studentId} exercise={lesson.codingExercise} />
      )}

      {/* 9. Guided Practice Check */}
      <section className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Lightbulb className="w-4 h-4 text-[#FA9C4D]" />
          <h2 className="text-sm font-extrabold text-[#352F2A]">Quick Self-Practice Question</h2>
        </div>
        <p className="text-xs sm:text-sm text-[#352F2A] font-semibold">
          {lesson.practiceCheck.question}
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowHint((v) => !v)}
            className="px-3 py-1.5 rounded-xl border border-[#EFECE6] bg-[#FBFAF9] text-xs font-bold text-[#636160]"
          >
            {showHint ? 'Hide Hint' : 'Show Hint'}
          </button>
          <button
            type="button"
            onClick={() => {
              setShowPracticeAnswer((v) => !v);
              updateLessonStatus(
                studentId,
                lesson.subjectId,
                lesson.moduleId,
                lesson.id,
                currentStatus === 'completed' ? 'completed' : 'in_progress',
                { practiceCheckRevealed: true }
              );
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#FFD9B8] bg-[#FAF5EF] text-xs font-bold text-[#D47220]"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{showPracticeAnswer ? 'Hide Solution' : 'Reveal Solution'}</span>
          </button>
        </div>
        {showHint && (
          <div className="text-xs text-[#636160] bg-[#FBFAF9] rounded-xl p-3 border border-[#EFECE6]">
            Hint: {lesson.practiceCheck.hint}
          </div>
        )}
        {showPracticeAnswer && (
          <div className="text-xs font-semibold text-[#246A42] bg-[#CEECDA]/40 rounded-xl p-3 border border-[#A7DFC0]">
            Solution: {lesson.practiceCheck.answer}
          </div>
        )}
      </section>

      {/* 10. Lesson Knowledge Check */}
      <form
        onSubmit={handleCheckKnowledge}
        className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-5 space-y-3"
      >
        <h2 className="text-sm font-extrabold text-[#352F2A]">Lesson Knowledge Check</h2>
        <p className="text-xs sm:text-sm font-semibold text-[#352F2A]">
          {lesson.knowledgeCheck.prompt}
        </p>

        {lesson.knowledgeCheck.options ? (
          <div className="space-y-2">
            {lesson.knowledgeCheck.options.map((opt) => (
              <label
                key={opt.id}
                className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer ${
                  kcInput === opt.id
                    ? 'bg-[#FFEEDD]/60 border-[#FA9C4D] font-bold'
                    : 'bg-[#FBFAF9] border-[#EFECE6]'
                }`}
              >
                <input
                  type="radio"
                  name={lesson.knowledgeCheck.id}
                  checked={kcInput === opt.id}
                  onChange={() => setKcInput(opt.id)}
                />
                <span>{opt.text}</span>
              </label>
            ))}
          </div>
        ) : (
          <input
            type="text"
            value={kcInput}
            onChange={(e) => setKcInput(e.target.value)}
            placeholder="Enter exact answer..."
            className="w-full sm:w-72 px-3 py-2 rounded-xl border border-[#EFECE6] bg-[#FBFAF9] font-mono text-xs"
          />
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={!kcInput.trim()}
            className="px-4 py-2 rounded-xl bg-[#FA9C4D] hover:bg-[#e5893c] disabled:opacity-50 text-white text-xs font-bold"
          >
            Check Understanding
          </button>
          {kcChecked.submitted && (
            <span
              className={`text-xs font-bold ${
                kcChecked.correct ? 'text-[#246A42]' : 'text-[#D47220]'
              }`}
            >
              {kcChecked.correct
                ? `Verified! ${lesson.knowledgeCheck.explanation}`
                : `Not quite. Hint: ${lesson.knowledgeCheck.explanation}`}
            </span>
          )}
        </div>
      </form>

      {/* Academic References */}
      <AcademicReferencesPanel references={lesson.academicReferences} compact />
    </div>
  );
};
