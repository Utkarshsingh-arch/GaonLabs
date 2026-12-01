import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, FlaskConical, Layers, Lock } from 'lucide-react';
import { EngineeringLayout } from '../components/EngineeringLayout';
import { AcademicReferencesPanel } from '../components/AcademicReferencesPanel';
import { AvailabilityBadge, ProgressBadge } from '../components/ProgressBadge';
import { getBranchById } from '../data/engineeringBranches';
import { CSE_SEMESTERS } from '../data/cseSemesters';
import {
  CSE_SEMESTER_1_SUBJECTS,
  getAllCseSem1InteractiveLabs,
} from '../data/cseSem1Registry';
import {
  deriveSubjectSummary,
  loadEngineeringProgress,
} from '../services/engineeringStorage';
import { getDemoSession } from '../../../services/demoAuth';

export const CseDashboardPage: React.FC = () => {
  const branch = getBranchById('cse')!;
  const studentId = getDemoSession()?.email || 'student@gaonlabs.demo';
  const [progress, setProgress] = useState(() => loadEngineeringProgress(studentId));

  useEffect(() => {
    const sync = () => setProgress(loadEngineeringProgress(studentId));
    window.addEventListener('gaonlabs:engineering-progress-updated', sync);
    return () => window.removeEventListener('gaonlabs:engineering-progress-updated', sync);
  }, [studentId]);

  const interactiveLabs = getAllCseSem1InteractiveLabs();
  const combinedRefs = CSE_SEMESTER_1_SUBJECTS.flatMap((s) => s.references.slice(0, 1));

  return (
    <EngineeringLayout
      breadcrumbs={[
        { label: 'Engineering', to: '/engineering' },
        { label: 'CSE' },
      ]}
      backTo={{ label: 'Back to All Branches', path: '/engineering' }}
      title={branch.name}
      subtitle={branch.curriculumNote}
      headerRight={
        <Link
          to="/engineering/cse/semester-1"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#FA9C4D] hover:bg-[#e5893c] text-white text-xs font-extrabold shadow-soft-sm"
        >
          <span>Enter Semester 1</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      }
    >
      {/* Active Semester 1 Subjects Quick Progress */}
      <section className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-[#352F2A]">
              Semester 1 Core Subjects (Active)
            </h2>
            <p className="text-xs text-[#636160]">
              Status reflects your real lesson and assessment progress saved locally in GaonLabs.
            </p>
          </div>
          <Link
            to="/engineering/cse/semester-1"
            className="text-xs font-extrabold text-[#FA9C4D] hover:text-[#D47220]"
          >
            View Semester 1 Overview →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {CSE_SEMESTER_1_SUBJECTS.map((subject) => {
            const summary = deriveSubjectSummary(subject, progress);
            return (
              <Link
                key={subject.id}
                to={`/engineering/cse/semester-1/${subject.id}`}
                className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] hover:border-[#FFD9B8] hover:shadow-soft-md p-5 flex flex-col justify-between transition-all group"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded bg-[#FAF5EF] text-[#D47220]">
                      {subject.code}
                    </span>
                    <ProgressBadge status={summary.status} />
                  </div>
                  <h3 className="text-base font-extrabold text-[#352F2A] group-hover:text-[#FA9C4D] transition-colors">
                    {subject.title}
                  </h3>
                  <p className="text-xs text-[#636160] line-clamp-2">{subject.tagline}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#EFECE6] flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#636160]">
                    {subject.modules.length} Modules • {summary.completedLessons}/
                    {summary.totalLessons} Lessons Done
                  </span>
                  <span className="font-extrabold text-[#FA9C4D] inline-flex items-center gap-1">
                    Open <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 8-Semester Roadmap Grid */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-extrabold text-[#352F2A]">
            8-Semester B.E. / B.Tech CSE Roadmap
          </h2>
          <p className="text-xs text-[#636160]">
            Semester 1 is open for study. Semesters 2–8 hold structural subject plans for progressive curriculum rollout.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {CSE_SEMESTERS.map((sem) => {
            const active = sem.availability === 'active';
            return (
              <Link
                key={sem.id}
                to={`/engineering/cse/${sem.id}`}
                className={`rounded-2xl border p-4 flex flex-col justify-between transition-all ${
                  active
                    ? 'bg-[#FFFFFF] border-[#FFD9B8] shadow-soft-sm hover:shadow-soft-md'
                    : 'bg-[#FFFFFF]/75 border-[#EFECE6] hover:border-[#D9D5CE]'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#352F2A]">
                      {active ? (
                        <Layers className="w-3.5 h-3.5 text-[#FA9C4D]" />
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-[#9E9B97]" />
                      )}
                      {sem.title}
                    </span>
                    <AvailabilityBadge availability={sem.availability} />
                  </div>
                  <div className="text-xs font-bold text-[#352F2A]">{sem.subtitle}</div>
                  <ul className="space-y-1 text-[11px] text-[#636160]">
                    {sem.plannedTopicPreview.slice(0, 3).map((item) => (
                      <li key={item} className="truncate">
                        • {item}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-3 pt-2.5 border-t border-[#EFECE6] text-[11px] font-bold text-[#FA9C4D] flex items-center justify-between">
                  <span className="text-[#9E9B97]">{sem.subjectCountPlanned} Subjects</span>
                  <span>{active ? 'Open Semester →' : 'View Plan →'}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Interactive Labs Directory */}
      <section className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-5 space-y-3">
        <div className="flex items-center gap-2">
          <FlaskConical className="w-4 h-4 text-[#48AF76]" />
          <h2 className="text-sm font-extrabold text-[#352F2A]">
            Active Interactive Labs in CSE Semester 1 ({interactiveLabs.length})
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {interactiveLabs.map((lab) => (
            <Link
              key={lab.id}
              to={`/engineering/cse/semester-1/${lab.subjectId}/${lab.moduleId}`}
              className="rounded-xl border border-[#EFECE6] bg-[#FBFAF9] hover:bg-[#FAF5EF] p-3.5 flex items-center justify-between gap-3 transition-colors"
            >
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-[#352F2A] truncate">{lab.title}</div>
                <div className="text-[11px] text-[#636160] truncate">
                  {lab.subjectTitle} • {lab.moduleTitle}
                </div>
              </div>
              <span className="text-[11px] font-bold text-[#246A42] shrink-0">Launch →</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Academic References */}
      <AcademicReferencesPanel
        references={combinedRefs}
        title="Primary CSE Semester 1 Reference Sources"
      />
    </EngineeringLayout>
  );
};
