import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, Download, FileText, FlaskConical } from 'lucide-react';
import { EngineeringLayout } from '../components/EngineeringLayout';
import { InteractiveLabHost } from '../components/InteractiveLabHost';
import { AssessmentRunner } from '../components/AssessmentRunner';
import { ContentStatusBadge, ProgressBadge } from '../components/ProgressBadge';
import {
  buildCourseViewerUrl,
  getBundledCourseById,
  getMappingsForModule,
} from '../data/courseMaterialsRegistry';
import { getCseSem1ModuleById } from '../data/cseSem1Registry';
import {
  deriveModuleProgressStatus,
  loadEngineeringProgress,
  saveAssignmentDraft,
} from '../services/engineeringStorage';
import { getDemoSession } from '../../../services/demoAuth';

export const ModulePage: React.FC = () => {
  const {
    semesterId = 'semester-1',
    subjectId = '',
    moduleId = '',
  } = useParams<{ semesterId: string; subjectId: string; moduleId: string }>();

  const found =
    semesterId === 'semester-1' ? getCseSem1ModuleById(subjectId, moduleId) : undefined;

  const studentId = getDemoSession()?.email || 'student@gaonlabs.demo';
  const [progress, setProgress] = useState(() => loadEngineeringProgress(studentId));
  const [assignmentNotes, setAssignmentNotes] = useState<Record<string, string>>({});

  useEffect(() => {
    const sync = () => setProgress(loadEngineeringProgress(studentId));
    window.addEventListener('gaonlabs:engineering-progress-updated', sync);
    return () => window.removeEventListener('gaonlabs:engineering-progress-updated', sync);
  }, [studentId]);

  if (!found) {
    return (
      <EngineeringLayout
        breadcrumbs={[
          { label: 'Engineering', to: '/engineering' },
          { label: 'CSE', to: '/engineering/cse' },
          { label: 'Module Not Found' },
        ]}
        backTo={{ label: 'Back to Subject', path: `/engineering/cse/${semesterId}/${subjectId}` }}
        title="Module Not Found"
      >
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-6 text-sm text-[#636160]">
          The requested module could not be located in this subject.
        </div>
      </EngineeringLayout>
    );
  }

  const { subject, module: mod } = found;
  const modStatus = deriveModuleProgressStatus(mod, progress);
  const alignedCourseMaterials = getMappingsForModule(subject.id, mod.id);

  return (
    <EngineeringLayout
      breadcrumbs={[
        { label: 'Engineering', to: '/engineering' },
        { label: 'CSE', to: '/engineering/cse' },
        { label: 'Semester 1', to: '/engineering/cse/semester-1' },
        { label: subject.shortTitle, to: `/engineering/cse/semester-1/${subject.id}` },
        { label: `Module ${mod.order}` },
      ]}
      backTo={{
        label: `Back to ${subject.title}`,
        path: `/engineering/cse/semester-1/${subject.id}`,
      }}
      title={`Module ${mod.order}: ${mod.title}`}
      subtitle={mod.overview}
      headerRight={
        <div className="flex items-center gap-2">
          <ContentStatusBadge status={mod.contentStatus} />
          <ProgressBadge status={modStatus} />
        </div>
      }
    >
      {/* Learning Objectives & Key Concepts */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-5 space-y-2.5">
          <h2 className="text-sm font-extrabold text-[#352F2A]">Learning Objectives</h2>
          <ul className="space-y-1.5 text-xs text-[#636160]">
            {mod.learningObjectives.map((obj) => (
              <li key={obj} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#48AF76] shrink-0 mt-0.5" />
                <span>{obj}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-5 space-y-2.5">
          <h2 className="text-sm font-extrabold text-[#352F2A]">Core Concepts</h2>
          <div className="flex flex-wrap gap-1.5">
            {mod.keyConcepts.map((kc) => (
              <span
                key={kc}
                className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-[#FAF5EF] text-[#D47220] border border-[#FFD9B8]"
              >
                {kc}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Lessons List */}
      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-[#352F2A]">
          Lessons in Module {mod.order} ({mod.lessons.length})
        </h2>
        <div className="space-y-3">
          {mod.lessons.map((lesson) => {
            const lessonStatus = progress.lessonProgress[lesson.id]?.status || 'not_started';
            return (
              <Link
                key={lesson.id}
                to={`/engineering/cse/${semesterId}/${subject.id}/${mod.id}/${lesson.id}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] hover:border-[#FFD9B8] hover:shadow-soft-md p-5 transition-all group"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#D47220]">
                      <BookOpen className="w-3.5 h-3.5" />
                      Lesson {lesson.order}
                    </span>
                    <ContentStatusBadge status={lesson.contentStatus} />
                    <span className="text-[11px] font-semibold text-[#9E9B97]">
                      ~{lesson.estimatedMinutes} min
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-[#352F2A] group-hover:text-[#FA9C4D] transition-colors">
                    {lesson.title}
                  </h3>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <ProgressBadge status={lessonStatus} />
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#FA9C4D]">
                    <span>Study Lesson</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Aligned Base Course Materials */}
      {alignedCourseMaterials.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-extrabold text-[#352F2A]">
            Base Course Chapters &amp; Code Examples
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {alignedCourseMaterials.map((item) => {
              const basePath = getBundledCourseById(item.courseId)?.basePath || `/courses/${item.courseId}`;
              const fileHref = `${basePath}/${item.file}`;
              const dlName = item.file.split('/').pop() || `${item.courseId}.html`;
              return (
                <div
                  key={`${item.courseId}-${item.file}`}
                  className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] hover:border-[#FFD9B8] p-4 flex flex-col justify-between gap-2 transition-all"
                >
                  <div className="space-y-1">
                    <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded bg-[#FFEEDD] text-[#D47220]">
                      {item.badge}
                    </span>
                    <h3 className="text-sm font-extrabold text-[#352F2A]">{item.title}</h3>
                    <p className="text-xs text-[#636160]">{item.summary}</p>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#EFECE6]">
                    <Link
                      to={buildCourseViewerUrl(item.courseId, item.file)}
                      className="text-xs font-extrabold text-[#FA9C4D] inline-flex items-center gap-1"
                    >
                      Open in Reader <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <a
                      href={fileHref}
                      download={dlName}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#EFECE6] bg-[#FBFAF9] hover:bg-[#FAF5EF] text-[11px] font-bold text-[#352F2A]"
                    >
                      <Download className="w-3 h-3 text-[#FA9C4D]" />
                      <span>Download</span>
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Module Interactive Labs */}
      {mod.interactiveLabs.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-[#48AF76]" />
            <h2 className="text-lg font-extrabold text-[#352F2A]">Interactive Module Labs</h2>
          </div>
          {mod.interactiveLabs.map((lab) => (
            <InteractiveLabHost key={lab.id} lab={lab} />
          ))}
        </section>
      )}

      {/* Module Assignments */}
      {mod.assignments.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#FA9C4D]" />
            <h2 className="text-lg font-extrabold text-[#352F2A]">Practical Assignments</h2>
          </div>
          {mod.assignments.map((assign) => {
            const saved = progress.assignmentSubmissions[assign.id];
            const draftVal = assignmentNotes[assign.id] ?? saved?.notes ?? '';
            return (
              <div
                key={assign.id}
                className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-5 space-y-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="text-sm font-extrabold text-[#352F2A]">{assign.title}</h3>
                  {saved && (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#CEECDA] text-[#246A42]">
                      {saved.status === 'marked_complete' ? 'Submitted / Marked Done' : 'Draft Saved'}
                    </span>
                  )}
                </div>
                <p className="text-[#636160]">{assign.brief}</p>
                <ul className="list-disc pl-5 space-y-1 text-[#636160]">
                  {assign.deliverables.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
                <textarea
                  rows={4}
                  value={draftVal}
                  onChange={(e) =>
                    setAssignmentNotes((prev) => ({ ...prev, [assign.id]: e.target.value }))
                  }
                  placeholder="Write your pseudocode, circuit notes, or derivation draft..."
                  className="w-full rounded-xl border border-[#EFECE6] bg-[#FBFAF9] p-3 font-mono text-xs"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      saveAssignmentDraft(
                        studentId,
                        subject.id,
                        mod.id,
                        assign.id,
                        draftVal,
                        'saved_draft'
                      );
                      setProgress(loadEngineeringProgress(studentId));
                    }}
                    className="px-3.5 py-1.5 rounded-xl border border-[#EFECE6] bg-[#FBFAF9] font-bold text-[#352F2A]"
                  >
                    Save Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      saveAssignmentDraft(
                        studentId,
                        subject.id,
                        mod.id,
                        assign.id,
                        draftVal,
                        'marked_complete'
                      );
                      setProgress(loadEngineeringProgress(studentId));
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-[#FA9C4D] hover:bg-[#e5893c] text-white font-bold"
                  >
                    Mark Assignment Complete
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Module Assessment */}
      {mod.assessment && (
        <section className="space-y-3">
          <h2 className="text-lg font-extrabold text-[#352F2A]">Module Assessment</h2>
          <AssessmentRunner
            studentId={studentId}
            subjectId={subject.id}
            moduleId={mod.id}
            assessment={mod.assessment}
            onAttemptSaved={() => setProgress(loadEngineeringProgress(studentId))}
          />
        </section>
      )}
    </EngineeringLayout>
  );
};
