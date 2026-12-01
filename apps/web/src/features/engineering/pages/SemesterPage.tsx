import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, BookMarked, BookOpen, Layers } from 'lucide-react';
import { EngineeringLayout } from '../components/EngineeringLayout';
import { AvailabilityBadge, ContentStatusBadge, ProgressBadge } from '../components/ProgressBadge';
import { getBranchById } from '../data/engineeringBranches';
import { getCseSemesterById } from '../data/cseSemesters';
import { CSE_SEMESTER_1_SUBJECTS } from '../data/cseSem1Registry';
import {
  deriveSubjectSummary,
  loadEngineeringProgress,
} from '../services/engineeringStorage';
import { getDemoSession } from '../../../services/demoAuth';

export const SemesterPage: React.FC = () => {
  const { branchId = 'cse', semesterId = 'semester-1' } = useParams<{
    branchId?: string;
    semesterId?: string;
  }>();
  const profile = getDemoSession();
  const branch = getBranchById(branchId) || getBranchById('cse')!;
  const isCse = branch.id === 'cse';
  const semester = isCse
    ? getCseSemesterById(semesterId)
    : {
        id: semesterId,
        number: Number(semesterId.replace('semester-', '')) || 1,
        title: `Semester ${semesterId.replace('semester-', '') || 1}`,
        subtitle: `${branch.shortName} Curriculum Structure (Planned)`,
        availability: 'planned' as const,
        plannedTopicPreview: [`Core ${branch.code} Foundations`],
      };

  const studentId = profile?.email || 'student@gaonlabs.demo';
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
          { label: branch.code, to: `/engineering/branches/${branch.id}` },
          { label: 'Unknown Semester' },
        ]}
        backTo={{ label: `Back to ${branch.code}`, path: `/engineering/branches/${branch.id}` }}
        title="Semester Not Found"
      >
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-6 text-sm text-[#636160]">
          The requested semester does not exist.
        </div>
      </EngineeringLayout>
    );
  }

  const isCseSem1 = isCse && semester.id === 'semester-1';

  return (
    <EngineeringLayout
      breadcrumbs={[
        { label: branch.code, to: `/engineering/branches/${branch.id}` },
        { label: semester.title },
      ]}
      backTo={{
        label: `Back to ${branch.shortName}`,
        path: `/engineering/branches/${branch.id}`,
      }}
      title={`${branch.code} ${semester.title}: ${semester.subtitle}`}
      subtitle={
        isCseSem1
          ? 'Four foundational Semester 1 subjects with structured modules, interactive labs, and verified public academic references.'
          : 'Curriculum structure ready for upcoming rollout. No placeholder lessons or scores are fabricated.'
      }
      headerRight={<AvailabilityBadge availability={semester.availability} />}
    >
      {!isCseSem1 ? (
        <section className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-extrabold text-[#352F2A]">
            <Layers className="w-4 h-4 text-[#FA9C4D]" />
            <span>Planned Subject Catalogue for {branch.code} {semester.title}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {semester.plannedTopicPreview.map((subj) => (
              <div
                key={subj}
                className="rounded-xl border border-dashed border-[#EFECE6] bg-[#FBFAF9] p-4 flex items-center justify-between"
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
              <span>Explore Active CSE Semester 1 Catalogue →</span>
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
                className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] hover:border-[#FFD9B8] hover:shadow-soft-md p-6 flex flex-col justify-between transition-all"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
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
                      <BookMarked className="w-3.5 h-3.5 text-[#48AF76]" />
                      {subject.references.length} Academic References Available
                    </span>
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
