import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  BookMarked,
  Cpu,
  FileText,
  FlaskConical,
  GraduationCap,
} from 'lucide-react';
import { EngineeringLayout } from '../components/EngineeringLayout';
import { AvailabilityBadge, ProgressBadge } from '../components/ProgressBadge';
import { ENGINEERING_BRANCHES, getBranchById } from '../data/engineeringBranches';
import { getCoursesForBranch } from '../data/courseMaterialsRegistry';
import {
  CSE_SEMESTER_1_SUBJECTS,
  getAllCseSem1InteractiveLabs,
} from '../data/cseSem1Registry';
import {
  deriveSubjectSummary,
  loadEngineeringProgress,
} from '../services/engineeringStorage';
import { getDemoSession } from '../../../services/demoAuth';

export const EngineeringHomePage: React.FC = () => {
  const profile = getDemoSession();
  const studentId = profile?.email || 'student@gaonlabs.demo';
  const [progress, setProgress] = useState(() => loadEngineeringProgress(studentId));

  useEffect(() => {
    const sync = () => setProgress(loadEngineeringProgress(studentId));
    window.addEventListener('gaonlabs:engineering-progress-updated', sync);
    return () => window.removeEventListener('gaonlabs:engineering-progress-updated', sync);
  }, [studentId]);

  const studentBranchId = profile?.engineeringBranchId || 'cse';
  const studentBranch = getBranchById(studentBranchId);
  const currentSemester = profile?.currentSemester || 1;
  const isCseSem1 = studentBranchId === 'cse' && currentSemester === 1;

  const totalLessonsCompleted = CSE_SEMESTER_1_SUBJECTS.reduce(
    (sum, s) => sum + deriveSubjectSummary(s, progress).completedLessons,
    0
  );
  const totalLessonsAvailable = CSE_SEMESTER_1_SUBJECTS.reduce(
    (sum, s) => sum + deriveSubjectSummary(s, progress).totalLessons,
    0
  );
  const interactiveLabsCount = getAllCseSem1InteractiveLabs().length;
  const totalAssignmentsCount = CSE_SEMESTER_1_SUBJECTS.reduce(
    (sum, s) => sum + s.modules.reduce((mSum, m) => mSum + m.assignments.length, 0),
    0
  );
  const totalResourcesCount = CSE_SEMESTER_1_SUBJECTS.reduce(
    (sum, s) => sum + s.references.length,
    0
  );

  const continueLearningPath =
    progress.lastVisitedPath ||
    (isCseSem1 ? '/engineering/cse/semester-1' : `/engineering/branches/${studentBranchId}`);

  return (
    <EngineeringLayout
      breadcrumbs={[{ label: 'Overview' }]}
      title={`Welcome, ${profile?.name || 'Engineering Student'}`}
      subtitle={`${profile?.universityName || 'Undergraduate Academic Program'} • ${
        studentBranch?.name || profile?.engineeringBranchName || 'Engineering'
      } • Semester ${currentSemester}`}
      headerRight={
        <Link
          to={continueLearningPath}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#FA9C4D] hover:bg-[#e5893c] text-white text-xs font-extrabold shadow-soft-sm"
        >
          <span>{progress.lastVisitedPath ? 'Continue Learning' : 'Explore My Semester'}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      }
    >
      {/* Academic Profile Summary + Continue Learning */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-5 space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#9E9B97]">
            University &amp; Academic Track
          </div>
          <div className="text-sm font-extrabold text-[#352F2A]">
            {profile?.universityName || 'University Not Selected'}
          </div>
          <p className="text-xs text-[#636160]">
            {studentBranch?.name || 'Engineering'} • Semester {currentSemester}
            {profile?.academicFramework ? ` • ${profile.academicFramework}` : ''}
          </p>
        </div>

        <div className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-5 space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#9E9B97]">
            Continue Learning
          </div>
          <div className="text-sm font-extrabold text-[#352F2A]">
            {progress.lastVisitedPath
              ? 'Resume Last Active Lesson'
              : isCseSem1
                ? 'CSE Semester 1 Ready'
                : `${studentBranch?.code || 'Branch'} Semester ${currentSemester}`}
          </div>
          <p className="text-xs text-[#636160]">
            <Link to={continueLearningPath} className="font-bold text-[#FA9C4D] hover:underline">
              Open workspace →
            </Link>
          </p>
        </div>

        <div className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-5 space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#9E9B97]">
            My Progress (Recorded)
          </div>
          <div className="text-sm font-extrabold text-[#352F2A]">
            {isCseSem1
              ? `${totalLessonsCompleted} / ${totalLessonsAvailable} Lessons Completed`
              : 'Not Started'}
          </div>
          <p className="text-xs text-[#636160]">
            <Link to="/engineering/progress" className="font-bold text-[#FA9C4D] hover:underline">
              View detailed progress →
            </Link>
          </p>
        </div>
      </section>

      {/* My Subjects */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-[#352F2A]">My Subjects</h2>
            <p className="text-xs text-[#636160]">
              {isCseSem1
                ? 'Active Semester 1 Computer Science Engineering core subjects.'
                : `Curriculum subjects for ${studentBranch?.shortName || studentBranchId.toUpperCase()} Semester ${currentSemester} are planned.`}
            </p>
          </div>
          <Link
            to="/engineering/subjects"
            className="text-xs font-extrabold text-[#FA9C4D] hover:text-[#D47220]"
          >
            All Subjects →
          </Link>
        </div>

        {isCseSem1 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {CSE_SEMESTER_1_SUBJECTS.map((subj) => {
              const summary = deriveSubjectSummary(subj, progress);
              return (
                <Link
                  key={subj.id}
                  to={`/engineering/cse/semester-1/${subj.id}`}
                  className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] hover:border-[#FFD9B8] hover:shadow-soft-md p-4 flex flex-col justify-between transition-all group"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-extrabold px-2 py-0.5 rounded bg-[#FAF5EF] text-[#D47220]">
                        {subj.code}
                      </span>
                      <ProgressBadge status={summary.status} />
                    </div>
                    <h3 className="text-sm font-extrabold text-[#352F2A] group-hover:text-[#FA9C4D] transition-colors">
                      {subj.title}
                    </h3>
                    <p className="text-[11px] text-[#636160] line-clamp-2">{subj.tagline}</p>
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-[#EFECE6] flex items-center justify-between text-[11px] font-bold text-[#636160]">
                    <span>{subj.modules.length} Modules</span>
                    <span className="text-[#FA9C4D]">Open →</span>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-sm font-extrabold text-[#352F2A]">
                {studentBranch?.name || 'Engineering'} — Semester {currentSemester} Subjects Planned
              </div>
              <p className="text-xs text-[#636160]">
                CSE Semester 1 is currently active with full modules, interactive labs, and references while remaining tracks expand.
              </p>
            </div>
            <Link
              to="/engineering/cse/semester-1"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FA9C4D] text-white text-xs font-bold shrink-0"
            >
              <span>Browse CSE Sem 1</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}
      </section>

      {/* Quick Sections: Study Resources, Practical Labs, Assignments, My Progress */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          to="/engineering/resources"
          className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] hover:border-[#FFD9B8] p-4 space-y-1.5 transition-all"
        >
          <BookMarked className="w-4 h-4 text-[#FA9C4D]" />
          <div className="text-sm font-extrabold text-[#352F2A]">Study Resources</div>
          <p className="text-xs text-[#636160]">
            {getCoursesForBranch(studentBranchId).length} base coursebooks • {totalResourcesCount}{' '}
            academic references
          </p>
        </Link>

        <Link
          to="/engineering/labs"
          className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] hover:border-[#FFD9B8] p-4 space-y-1.5 transition-all"
        >
          <FlaskConical className="w-4 h-4 text-[#48AF76]" />
          <div className="text-sm font-extrabold text-[#352F2A]">Practical Labs</div>
          <p className="text-xs text-[#636160]">
            {interactiveLabsCount} interactive client-side engineering simulations
          </p>
        </Link>

        <Link
          to="/engineering/assignments"
          className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] hover:border-[#FFD9B8] p-4 space-y-1.5 transition-all"
        >
          <FileText className="w-4 h-4 text-[#3D8BFF]" />
          <div className="text-sm font-extrabold text-[#352F2A]">Assignments</div>
          <p className="text-xs text-[#636160]">
            {totalAssignmentsCount} practical design &amp; problem-solving briefs
          </p>
        </Link>

        <Link
          to="/engineering/assessments"
          className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] hover:border-[#FFD9B8] p-4 space-y-1.5 transition-all"
        >
          <BookOpen className="w-4 h-4 text-[#9C6ADE]" />
          <div className="text-sm font-extrabold text-[#352F2A]">Assessments</div>
          <p className="text-xs text-[#636160]">
            Module concept quizzes with recorded evaluations
          </p>
        </Link>
      </section>

      {/* Reusable Engineering Branch Catalogue (6 Branches) */}
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-extrabold text-[#352F2A]">Engineering Branch Catalogue</h2>
          <p className="text-xs text-[#636160]">
            Select any engineering branch to inspect its 8-semester structure.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {ENGINEERING_BRANCHES.map((branch) => {
            const isStudentBranch = branch.id === studentBranchId;
            return (
              <Link
                key={branch.id}
                to={`/engineering/branches/${branch.id}`}
                className={`rounded-2xl border p-5 flex flex-col justify-between transition-all hover:shadow-soft-md ${
                  isStudentBranch
                    ? 'bg-[#FFFFFF] border-[#FA9C4D]'
                    : 'bg-[#FFFFFF] border-[#EFECE6] hover:border-[#FFD9B8]'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-2.5 py-0.5 rounded-lg bg-[#FAF5EF] text-[#D47220]">
                      {branch.availability === 'active' ? (
                        <Cpu className="w-3.5 h-3.5" />
                      ) : (
                        <GraduationCap className="w-3.5 h-3.5" />
                      )}
                      {branch.code}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {isStudentBranch && (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#FFEEDD] text-[#D47220]">
                          Your Branch
                        </span>
                      )}
                      <AvailabilityBadge availability={branch.availability} />
                    </div>
                  </div>
                  <h3 className="text-sm font-extrabold text-[#352F2A]">{branch.name}</h3>
                  <p className="text-xs text-[#636160] line-clamp-2">{branch.description}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#EFECE6] flex items-center justify-between text-xs font-bold">
                  <span className="text-[#9E9B97]">{branch.semesterCount} Semesters</span>
                  <span className="text-[#FA9C4D] inline-flex items-center gap-1">
                    Open <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </EngineeringLayout>
  );
};
