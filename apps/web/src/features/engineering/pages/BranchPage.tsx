import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { Layers, Lock, ArrowRight, BookOpen } from 'lucide-react';
import { EngineeringLayout } from '../components/EngineeringLayout';
import { AvailabilityBadge } from '../components/ProgressBadge';
import { getBranchById, ENGINEERING_BRANCHES } from '../data/engineeringBranches';
import {
  buildCourseViewerUrl,
  getCoursesForBranch,
} from '../data/courseMaterialsRegistry';
import { CSE_SEMESTERS } from '../data/cseSemesters';
import { getDemoSession } from '../../../services/demoAuth';

export const BranchPage: React.FC = () => {
  const { branchId = 'cse' } = useParams<{ branchId: string }>();
  const profile = getDemoSession();
  const branch = getBranchById(branchId);

  if (!branch) {
    return (
      <EngineeringLayout
        breadcrumbs={[{ label: 'Unknown Branch' }]}
        backTo={{ label: 'Back to Engineering Overview', path: '/engineering' }}
        title="Branch Not Found"
      >
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-6 text-sm text-[#636160]">
          The requested engineering branch does not exist in the GaonLabs catalogue.
        </div>
      </EngineeringLayout>
    );
  }

  const isCse = branch.id === 'cse';
  const semesters = isCse
    ? CSE_SEMESTERS
    : Array.from({ length: 8 }, (_, idx) => ({
        id: `semester-${idx + 1}`,
        number: idx + 1,
        title: `Semester ${idx + 1}`,
        subtitle: `${branch.shortName} Curriculum Structure (Planned)`,
        availability: 'planned' as const,
        subjectCountPlanned: 4,
        plannedTopicPreview: [`Core ${branch.code} Foundations`],
      }));

  const isStudentsOwnBranch = profile?.engineeringBranchId === branch.id;

  return (
    <EngineeringLayout
      breadcrumbs={[
        { label: 'Branches', to: '/engineering' },
        { label: branch.code },
      ]}
      backTo={{ label: 'Back to Engineering Overview', path: '/engineering' }}
      title={`${branch.name} (${branch.code})`}
      subtitle={branch.curriculumNote}
      headerRight={<AvailabilityBadge availability={branch.availability} />}
    >
      {/* Branch Overview & Focus Areas */}
      <section className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-[#352F2A]">Core Academic Focus</h2>
          {isStudentsOwnBranch && profile?.currentSemester && (
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#FFEEDD] text-[#D47220]">
              Your Registered Branch • Current Semester: Semester {profile.currentSemester}
            </span>
          )}
        </div>
        <p className="text-xs text-[#636160] leading-relaxed">{branch.description}</p>
        <div className="flex flex-wrap gap-2">
          {branch.coreFocusAreas.map((area) => (
            <span
              key={area}
              className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#FBFAF9] border border-[#EFECE6] text-[#352F2A]"
            >
              {area}
            </span>
          ))}
        </div>
      </section>

      {/* 8-Semester Grid */}
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-extrabold text-[#352F2A]">
            Semester 1–8 Curriculum Structure
          </h2>
          <p className="text-xs text-[#636160]">
            {isCse
              ? 'CSE Semester 1 is active now. Semesters 2–8 show structural course outlines ready for upcoming expansion.'
              : `${branch.name} subjects and labs are structured for future curriculum rollout.`}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {semesters.map((sem) => {
            const active = sem.availability === 'active';
            const isCurrentSem =
              isStudentsOwnBranch && profile?.currentSemester === sem.number;
            const targetPath = isCse
              ? `/engineering/cse/${sem.id}`
              : `/engineering/branches/${branch.id}/${sem.id}`;

            return (
              <Link
                key={sem.id}
                to={targetPath}
                className={`rounded-2xl border p-4 flex flex-col justify-between transition-all ${
                  isCurrentSem
                    ? 'bg-[#FFFFFF] border-[#FA9C4D] ring-1 ring-[#FA9C4D]/30 shadow-soft-md'
                    : active
                      ? 'bg-[#FFFFFF] border-[#FFD9B8] shadow-soft-sm hover:shadow-soft-md'
                      : 'bg-[#FFFFFF]/80 border-[#EFECE6] hover:border-[#D9D5CE]'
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

                  {isCurrentSem && (
                    <div className="inline-block text-[10px] font-extrabold px-2 py-0.5 rounded bg-[#FFEEDD] text-[#D47220]">
                      Your Current Semester
                    </div>
                  )}

                  <div className="text-xs font-bold text-[#352F2A]">{sem.subtitle}</div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-[#EFECE6] text-[11px] font-bold text-[#FA9C4D] flex items-center justify-between">
                  <span className="text-[#9E9B97]">{sem.subjectCountPlanned} Subjects</span>
                  <span className="inline-flex items-center gap-1">
                    {active ? 'Open' : 'View Plan'} <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Mapped Bundled Base Coursebooks for This Branch */}
      {(() => {
        const branchCourses = getCoursesForBranch(branch.id);
        if (branchCourses.length === 0) return null;
        return (
          <section className="space-y-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#352F2A]">
                Integrated Base Courseware for {branch.code} ({branchCourses.length})
              </h2>
              <p className="text-xs text-[#636160]">
                Interactive HTML textbooks and C/Python lab sources aligned to {branch.shortName}.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {branchCourses.map((course) => (
                <Link
                  key={course.id}
                  to={buildCourseViewerUrl(course.id, course.entryFile)}
                  className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] hover:border-[#FFD9B8] hover:shadow-soft-md p-5 flex flex-col justify-between gap-3 transition-all group"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#CEECDA] text-[#246A42]">
                        <BookOpen className="w-3 h-3" />
                        Base Course Ready
                      </span>
                      <span className="text-[11px] font-semibold text-[#9E9B97]">
                        {course.chapterCountLabel}
                      </span>
                    </div>
                    <h3 className="text-sm font-extrabold text-[#352F2A] group-hover:text-[#FA9C4D]">
                      {course.title}
                    </h3>
                    <p className="text-xs text-[#636160] leading-relaxed">{course.description}</p>
                  </div>
                  <div className="text-xs font-extrabold text-[#FA9C4D] inline-flex items-center gap-1">
                    <span>Open Course Materials</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        );
      })()}

      {/* Switch Branch Strip */}
      <section className="bg-[#FBFAF9] rounded-2xl border border-[#EFECE6] p-4 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-[#636160]">Browse all engineering branches:</span>
        <div className="flex flex-wrap gap-1.5">
          {ENGINEERING_BRANCHES.map((b) => (
            <Link
              key={b.id}
              to={`/engineering/branches/${b.id}`}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                b.id === branch.id
                  ? 'bg-[#FA9C4D] text-white border-[#FA9C4D]'
                  : 'bg-[#FFFFFF] text-[#636160] border-[#EFECE6] hover:border-[#FFD9B8]'
              }`}
            >
              {b.code}
            </Link>
          ))}
        </div>
      </section>
    </EngineeringLayout>
  );
};
