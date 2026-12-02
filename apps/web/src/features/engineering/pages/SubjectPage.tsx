import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, Download, FlaskConical } from 'lucide-react';
import { EngineeringLayout } from '../components/EngineeringLayout';
import { AcademicReferencesPanel } from '../components/AcademicReferencesPanel';
import { PracticeCompilerPanel } from '../components/PracticeCompilerPanel';
import { ContentStatusBadge, ProgressBadge } from '../components/ProgressBadge';
import {
  buildCourseViewerUrl,
  getBundledCourseById,
  getMappingsForSubject,
} from '../data/courseMaterialsRegistry';
import { getCseSem1SubjectById } from '../data/cseSem1Registry';
import {
  deriveModuleProgressStatus,
  deriveSubjectSummary,
  loadEngineeringProgress,
} from '../services/engineeringStorage';
import { getDemoSession } from '../../../services/demoAuth';

export const SubjectPage: React.FC = () => {
  const { semesterId = 'semester-1', subjectId = '' } = useParams<{
    semesterId: string;
    subjectId: string;
  }>();
  const subject = semesterId === 'semester-1' ? getCseSem1SubjectById(subjectId) : undefined;
  const studentId = getDemoSession()?.email || 'student@gaonlabs.demo';
  const [progress, setProgress] = useState(() => loadEngineeringProgress(studentId));

  useEffect(() => {
    const sync = () => setProgress(loadEngineeringProgress(studentId));
    window.addEventListener('gaonlabs:engineering-progress-updated', sync);
    return () => window.removeEventListener('gaonlabs:engineering-progress-updated', sync);
  }, [studentId]);

  if (!subject) {
    return (
      <EngineeringLayout
        breadcrumbs={[
          { label: 'Engineering', to: '/engineering' },
          { label: 'CSE', to: '/engineering/cse' },
          { label: 'Subject Not Found' },
        ]}
        backTo={{ label: 'Back to Semester 1', path: '/engineering/cse/semester-1' }}
        title="Subject Not Available"
      >
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-6 text-sm text-[#636160]">
          This subject is not currently active in this semester.
        </div>
      </EngineeringLayout>
    );
  }

  const summary = deriveSubjectSummary(subject, progress);
  const baseCourseMappings = getMappingsForSubject(subject.id);

  return (
    <EngineeringLayout
      breadcrumbs={[
        { label: 'Engineering', to: '/engineering' },
        { label: 'CSE', to: '/engineering/cse' },
        { label: 'Semester 1', to: '/engineering/cse/semester-1' },
        { label: subject.shortTitle },
      ]}
      backTo={{ label: 'Back to Semester 1', path: '/engineering/cse/semester-1' }}
      title={`${subject.code}: ${subject.title}`}
      subtitle={subject.description}
      headerRight={<ProgressBadge status={summary.status} />}
    >
      {/* Subject Outcomes & Prerequisites */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-5 space-y-2.5">
          <h2 className="text-sm font-extrabold text-[#352F2A]">Subject Learning Outcomes</h2>
          <ul className="space-y-1.5 text-xs text-[#636160]">
            {subject.learningOutcomes.map((lo) => (
              <li key={lo} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#48AF76] shrink-0 mt-0.5" />
                <span>{lo}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-[#FAF5EF] rounded-2xl border border-[#FFD9B8] p-5 space-y-2">
          <h2 className="text-sm font-extrabold text-[#D47220]">Real Progress Snapshot</h2>
          <div className="text-lg font-extrabold text-[#352F2A]">
            {summary.completedModules} / {summary.totalModules} Modules Completed
          </div>
          <p className="text-xs text-[#636160]">
            {summary.completedLessons} of {summary.totalLessons} lessons marked complete
          </p>
          <div className="pt-2 border-t border-[#FFD9B8] text-[11px] text-[#636160]">
            Prerequisites: {subject.prerequisites.join(', ')}
          </div>
        </div>
      </section>

      {/* Bundled Base Course Materials for This Subject */}
      {baseCourseMappings.length > 0 && (
        <section className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#FA9C4D]" />
              <h2 className="text-sm font-extrabold text-[#352F2A]">
                Base Course Materials &amp; Interactive Chapters ({baseCourseMappings.length})
              </h2>
            </div>
            <span className="text-[11px] font-semibold text-[#636160]">
              Interactive Coursebooks &amp; Lab Sources Mapped to {subject.shortTitle}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {baseCourseMappings.map((item) => {
              const basePath = getBundledCourseById(item.courseId)?.basePath || `/courses/${item.courseId}`;
              const fileHref = `${basePath}/${item.file}`;
              const dlName = item.file.split('/').pop() || `${item.courseId}.html`;
              return (
                <div
                  key={`${item.courseId}-${item.file}`}
                  className="rounded-xl border border-[#EFECE6] bg-[#FBFAF9] hover:border-[#FFD9B8] p-3.5 flex flex-col justify-between gap-2 transition-all"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#FFEEDD] text-[#D47220]">
                        {item.badge}
                      </span>
                      <span className="text-[10px] font-mono text-[#9E9B97] truncate max-w-[140px]">
                        {dlName}
                      </span>
                    </div>
                    <div className="text-xs font-extrabold text-[#352F2A]">{item.title}</div>
                    <p className="text-[11px] text-[#636160] leading-relaxed">{item.summary}</p>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#EFECE6]">
                    <Link
                      to={buildCourseViewerUrl(item.courseId, item.file)}
                      className="text-[11px] font-extrabold text-[#FA9C4D] hover:text-[#D47220] inline-flex items-center gap-1"
                    >
                      <span>Open in Reader</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                    <a
                      href={fileHref}
                      download={dlName}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFFFFF] border border-[#EFECE6] hover:bg-[#FAF5EF] text-[11px] font-bold text-[#352F2A]"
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

      {/* Interactive Practice & Compiler Workbench (for programming/systems subjects) */}
      {(subject.id === 'c-programming' ||
        subject.id === 'digital-logic' ||
        subject.id === 'computer-fundamentals') && (
        <section className="space-y-2">
          <PracticeCompilerPanel
            studentId={studentId}
            practiceKey={`subject:${subject.id}`}
            title={`${subject.shortTitle} — Practice & Compiler Column`}
          />
        </section>
      )}

      {/* Modules Curriculum Sequence */}
      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-[#352F2A]">
          Structured Modules ({subject.modules.length})
        </h2>

        <div className="space-y-3">
          {subject.modules.map((mod) => {
            const modStatus = deriveModuleProgressStatus(mod, progress);
            return (
              <Link
                key={mod.id}
                to={`/engineering/cse/${semesterId}/${subject.id}/${mod.id}`}
                className="block bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] hover:border-[#FFD9B8] hover:shadow-soft-md p-5 transition-all group"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-extrabold px-2 py-0.5 rounded-lg bg-[#FAF5EF] text-[#D47220]">
                        Module {mod.order}
                      </span>
                      <ContentStatusBadge status={mod.contentStatus} />
                      {mod.interactiveLabs.length > 0 && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#CEECDA] text-[#246A42]">
                          <FlaskConical className="w-3 h-3" />
                          {mod.interactiveLabs.length} Interactive Lab
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-extrabold text-[#352F2A] group-hover:text-[#FA9C4D] transition-colors">
                      {mod.title}
                    </h3>
                    <p className="text-xs text-[#636160] leading-relaxed">{mod.overview}</p>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                    <ProgressBadge status={modStatus} />
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#FA9C4D]">
                      <span>{mod.lessons.length} Lesson(s)</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <AcademicReferencesPanel references={subject.references} />
    </EngineeringLayout>
  );
};
