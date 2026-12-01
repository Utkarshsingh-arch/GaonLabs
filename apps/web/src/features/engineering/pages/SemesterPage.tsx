import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, BookOpen, Clock, Layers } from 'lucide-react';
import { EngineeringLayout } from '../components/EngineeringLayout';
import { AvailabilityBadge, ContentStatusBadge, ProgressBadge } from '../components/ProgressBadge';
import { getCseSemesterById } from '../data/cseSemesters';
import { CSE_SEMESTER_1_SUBJECTS } from '../data/cseSem1Registry';
import {
  deriveSubjectSummary,
  loadEngineeringProgress,
} from '../services/engineeringStorage';
import { getDemoSession } from '../../../services/demoAuth';

export const SemesterPage: React.FC = () => {
  const { semesterId = 'semester-1' } = useParams<{ semesterId: string }>();
  const semester = getCseSemesterById(semesterId);
  const studentId = getDemoSession()?.email || 'student@gaonlabs.demo';
  const [progress, setProgress] = useState(() => loadEngineeringProgress(studentId));

  useEffect(() => {
    const sync = () => setProgress(loadEngineeringProgress(studentId));
    window.addEventListener('gaonlabs:engineering-progress-updated', sync);
    return () => window.removeEventListener('gaonlabs:engineering-progress-updated', sync);
  }, [studentId]);

  if (!semester) {
    return (
      <EngineeringLayout
        breadcrumbs={[
          { label: 'Engineering', to: '/engineering' },
          { label: 'CSE', to: '/engineering/cse' },
          { label: 'Unknown Semester' },
        ]}
        backTo={{ label: 'Back to CSE Dashboard', path: '/engineering/cse' }}
        title="Semester Not Found"
      >
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-6 text-sm text-[#636160]">
          The requested semester identifier does not exist in the CSE 8-semester structure.
        </div>
      </EngineeringLayout>
    );
  }

  const isSem1 = semester.id === 'semester-1';

  return (
    <EngineeringLayout
      breadcrumbs={[
        { label: 'Engineering', to: '/engineering' },
        { label: 'CSE', to: '/engineering/cse' },
        { label: semester.title },
      ]}
      backTo={{ label: 'Back to CSE Dashboard', path: '/engineering/cse' }}
      title={`CSE ${semester.title}: ${semester.subtitle}`}
      subtitle={
        isSem1
          ? 'Four foundational subjects introducing C programming, engineering mathematics, digital hardware logic, and core computer systems.'
          : 'Structural placeholder ready for future curriculum development. No lessons or assessments have been fabricated for this planned semester.'
      }
      headerRight={<AvailabilityBadge availability={semester.availability} />}
    >
      {!isSem1 ? (
        <section className="bg-[#FFFFFF] rounded-3xl border border-[#EFECE6] p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-extrabold text-[#352F2A]">
            <Layers className="w-4 h-4 text-[#FA9C4D]" />
            <span>Planned Subject Structure for {semester.title}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {semester.plannedTopicPreview.map((subj) => (
              <div
                key={subj}
                className="rounded-2xl border border-dashed border-[#EFECE6] bg-[#FBFAF9] p-4 flex items-center justify-between"
              >
                <span className="text-xs font-bold text-[#352F2A]">{subj}</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#F8F4EE] text-[#9E9B97]">
                  Planned
                </span>
              </div>
            ))}
          </div>
          <div className="pt-2">
            <Link
              to="/engineering/cse/semester-1"
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#FA9C4D] hover:text-[#D47220]"
            >
              <span>Study Active CSE Semester 1 →</span>
            </Link>
          </div>
        </section>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {CSE_SEMESTER_1_SUBJECTS.map((subject) => {
            const summary = deriveSubjectSummary(subject, progress);
            return (
              <div
                key={subject.id}
                className="bg-[#FFFFFF] rounded-3xl border border-[#EFECE6] hover:border-[#FFD9B8] hover:shadow-soft-md p-6 flex flex-col justify-between transition-all"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-extrabold px-2.5 py-1 rounded-xl bg-[#FAF5EF] text-[#D47220] border border-[#FFD9B8]">
                      {subject.code}
                    </span>
                    <div className="flex items-center gap-2">
                      <ContentStatusBadge status={subject.contentStatus} />
                      <ProgressBadge status={summary.status} />
                    </div>
                  </div>

                  <div>
                    <h2 className="text-lg font-extrabold text-[#352F2A]">{subject.title}</h2>
                    <p className="text-xs text-[#636160] mt-1 leading-relaxed">
                      {subject.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold text-[#636160]">
                    <span className="inline-flex items-center gap-1">
                      <BookOpen className="w-3.5 h-3.5 text-[#FA9C4D]" />
                      {subject.modules.length} Modules
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#FA9C4D]" />
                      ~{subject.estimatedHours} Hours Study
                    </span>
                  </div>

                  <div className="bg-[#FBFAF9] rounded-xl border border-[#EFECE6] p-3 space-y-1">
                    <div className="text-[10px] font-bold uppercase text-[#9E9B97]">
                      Included Modules Preview
                    </div>
                    <div className="text-xs text-[#352F2A] space-y-0.5">
                      {subject.modules.slice(0, 3).map((m) => (
                        <div key={m.id} className="truncate">
                          {m.order}. {m.title}
                        </div>
                      ))}
                      <div className="text-[11px] font-bold text-[#9E9B97]">
                        + {subject.modules.length - 3} more structured modules
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-3.5 border-t border-[#EFECE6] flex items-center justify-between">
                  <span className="text-xs font-bold text-[#636160]">
                    Completed {summary.completedModules}/{summary.totalModules} Modules
                  </span>
                  <Link
                    to={`/engineering/cse/semester-1/${subject.id}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FA9C4D] hover:bg-[#e5893c] text-white text-xs font-extrabold"
                  >
                    <span>Open Subject</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </section>
      )}
    </EngineeringLayout>
  );
};
