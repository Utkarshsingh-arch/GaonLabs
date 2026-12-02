import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  Download,
  FileText,
  FlaskConical,
  UserCheck,
  LogOut,
} from 'lucide-react';
import { EngineeringLayout } from '../components/EngineeringLayout';
import { AcademicReferencesPanel } from '../components/AcademicReferencesPanel';
import { PracticeCompilerPanel } from '../components/PracticeCompilerPanel';
import { ProgressBadge } from '../components/ProgressBadge';
import {
  BUNDLED_COURSES,
  buildCourseViewerUrl,
  getCoursesForBranch,
} from '../data/courseMaterialsRegistry';
import { getBranchById } from '../data/engineeringBranches';
import {
  CSE_SEMESTER_1_SUBJECTS,
  getAllCseSem1InteractiveLabs,
} from '../data/cseSem1Registry';
import {
  deriveSubjectSummary,
  loadEngineeringProgress,
} from '../services/engineeringStorage';
import { getDemoSession } from '../../../services/demoAuth';
import { signOutStudent } from '../../../services/supabase';

export const EngineeringSemestersPage: React.FC = () => {
  const profile = getDemoSession();
  const branchId = profile?.engineeringBranchId || 'cse';
  const branch = getBranchById(branchId);

  return (
    <EngineeringLayout
      breadcrumbs={[{ label: 'Semesters' }]}
      title="Semesters (1 – 8)"
      subtitle={`${branch?.name || 'Engineering'} • Current Registered Semester: Semester ${
        profile?.currentSemester || 1
      }`}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => {
          const isCurrent = (profile?.currentSemester || 1) === num;
          const isActiveCatalogue = branchId === 'cse' && num === 1;
          const targetPath =
            branchId === 'cse'
              ? `/engineering/cse/semester-${num}`
              : `/engineering/branches/${branchId}/semester-${num}`;
          return (
            <Link
              key={num}
              to={targetPath}
              className={`rounded-2xl border p-5 flex flex-col justify-between transition-all ${
                isCurrent
                  ? 'bg-[#FFFFFF] border-[#FA9C4D] shadow-soft-md'
                  : 'bg-[#FFFFFF] border-[#EFECE6] hover:border-[#FFD9B8]'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold text-[#352F2A]">Semester {num}</span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      isActiveCatalogue
                        ? 'bg-[#CEECDA] text-[#246A42]'
                        : 'bg-[#F8F4EE] text-[#636160]'
                    }`}
                  >
                    {isActiveCatalogue ? 'Active' : 'Planned'}
                  </span>
                </div>
                {isCurrent && (
                  <div className="inline-block text-[10px] font-extrabold px-2 py-0.5 rounded bg-[#FFEEDD] text-[#D47220]">
                    Your Current Semester
                  </div>
                )}
              </div>
              <div className="mt-4 pt-3 border-t border-[#EFECE6] text-xs font-bold text-[#FA9C4D] flex items-center justify-between">
                <span>Open Semester</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </Link>
          );
        })}
      </div>
    </EngineeringLayout>
  );
};

export const EngineeringSubjectsPage: React.FC = () => {
  const profile = getDemoSession();
  const branchId = profile?.engineeringBranchId || 'cse';
  const semester = profile?.currentSemester || 1;
  const studentId = profile?.email || 'student@gaonlabs.demo';
  const progress = loadEngineeringProgress(studentId);
  const isCseSem1 = branchId === 'cse' && semester === 1;

  return (
    <EngineeringLayout
      breadcrumbs={[{ label: 'Subjects' }]}
      title="My Subjects"
      subtitle={`${profile?.engineeringBranchName || branchId.toUpperCase()} • Semester ${semester}`}
    >
      {!isCseSem1 && (
        <div className="bg-[#FAF5EF] rounded-2xl border border-[#FFD9B8] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <span className="text-[#352F2A] font-semibold">
            Subject content for {profile?.engineeringBranchName || branchId.toUpperCase()} Semester{' '}
            {semester} is structured for upcoming expansion. CSE Semester 1 core foundation subjects are open below for reference.
          </span>
          <Link
            to="/engineering/cse/semester-1"
            className="font-extrabold text-[#D47220] shrink-0"
          >
            View Sem 1 Roadmap →
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {CSE_SEMESTER_1_SUBJECTS.map((subj) => {
          const summary = deriveSubjectSummary(subj, progress);
          return (
            <Link
              key={subj.id}
              to={`/engineering/cse/semester-1/${subj.id}`}
              className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] hover:border-[#FFD9B8] hover:shadow-soft-md p-5 flex flex-col justify-between transition-all group"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded bg-[#FAF5EF] text-[#D47220]">
                    {subj.code}
                  </span>
                  <ProgressBadge status={summary.status} />
                </div>
                <h2 className="text-base font-extrabold text-[#352F2A] group-hover:text-[#FA9C4D]">
                  {subj.title}
                </h2>
                <p className="text-xs text-[#636160] leading-relaxed">{subj.description}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-[#EFECE6] flex items-center justify-between text-xs font-bold">
                <span className="text-[#636160] inline-flex items-center gap-1">
                  <BookOpen className="w-3.5 h-3.5 text-[#FA9C4D]" />
                  {subj.modules.length} Modules • {subj.references.length} References
                </span>
                <span className="text-[#FA9C4D] inline-flex items-center gap-1">
                  Open <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </EngineeringLayout>
  );
};

export const EngineeringResourcesPage: React.FC = () => {
  const allRefs = CSE_SEMESTER_1_SUBJECTS.flatMap((s) => s.references);
  const profile = getDemoSession();
  const branchId = profile?.engineeringBranchId || 'cse';
  const branchCourses = getCoursesForBranch(branchId);
  const displayCourses = branchCourses.length > 0 ? branchCourses : BUNDLED_COURSES;

  return (
    <EngineeringLayout
      breadcrumbs={[{ label: 'Study Resources' }]}
      title="Study Resources"
      subtitle="Integrated course textbooks, C lab programs, interactive Python/Embedded modules, and verified public references."
    >
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-extrabold text-[#352F2A]">
            Base Course Textbooks &amp; Lab Archives ({displayCourses.length})
          </h2>
          <p className="text-xs text-[#636160]">
            Complete interactive coursebooks bundled locally inside GaonLabs for offline-first study.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {displayCourses.map((course) => {
            const dlHref = `${course.basePath}/${course.entryFile}`;
            const dlName = `${course.id}-${course.entryFile.split('/').pop() || 'index.html'}`;
            return (
              <div
                key={course.id}
                className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] hover:border-[#FFD9B8] p-5 flex flex-col justify-between gap-3 transition-all"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#FFEEDD] text-[#D47220]">
                      {course.shortTitle}
                    </span>
                    <span className="text-[11px] font-semibold text-[#9E9B97]">
                      {course.chapterCountLabel}
                    </span>
                  </div>
                  <h3 className="text-sm font-extrabold text-[#352F2A]">{course.title}</h3>
                  <p className="text-xs text-[#636160] leading-relaxed">{course.description}</p>
                </div>

                <div className="pt-2.5 border-t border-[#EFECE6] flex items-center justify-between gap-2 flex-wrap">
                  <Link
                    to={buildCourseViewerUrl(course.id, course.entryFile)}
                    className="inline-flex items-center gap-1 text-xs font-extrabold text-[#FA9C4D] hover:text-[#D47220]"
                  >
                    <span>Open Reader</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>

                  <a
                    href={dlHref}
                    download={dlName}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#EFECE6] bg-[#FBFAF9] hover:bg-[#FAF5EF] text-[11px] font-bold text-[#352F2A]"
                  >
                    <Download className="w-3.5 h-3.5 text-[#FA9C4D]" />
                    <span>Download Resource</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <AcademicReferencesPanel
        references={allRefs}
        title="Public Syllabus & Reference Links (AICTE / NPTEL / SWAYAM)"
      />
    </EngineeringLayout>
  );
};

export const EngineeringLabsPage: React.FC = () => {
  const profile = getDemoSession();
  const studentId = profile?.email || 'student@gaonlabs.demo';
  const labs = getAllCseSem1InteractiveLabs();
  const bundledInteractiveLabs = [
    {
      title: 'Visualize Execution: Complete STM32 C & Silicon Journey',
      subject: 'Embedded C & Computer Fundamentals',
      summary:
        'Step-by-step interactive lab tracing C compilation, memory sections (.data/.bss/stack), reset vector table, and GPIO peripherals.',
      to: buildCourseViewerUrl('embedded-c', 'stm32-firmware-journey.html'),
    },
    {
      title: 'C Systems & Memory Lab Programs (Pointers, Bitwise, Stack vs Heap)',
      subject: 'C Programming Basics (CS101)',
      summary:
        'Browse, inspect, copy, or download runnable C programs on stack vs heap, buffer safety, bitwise masks, pointers, and state machines.',
      to: buildCourseViewerUrl('c-programs', '05_pointers/01_pointer_basics_and_structs.c'),
    },
    {
      title: 'Interactive Python & NumPy Browser Lab Chapters',
      subject: 'Engineering Math & Programming',
      summary:
        'Run interactive Python modules covering numerical math, Matplotlib curve visualization, lists/DSA, and NumPy linear algebra.',
      to: buildCourseViewerUrl('learn-python', 'chapter17.html'),
    },
    {
      title: 'Embedded Systems Bare-Metal Memory & Bit Manipulation Lab',
      subject: 'Digital Logic & Computer Organisation',
      summary:
        'Explore Harvard vs Von Neumann architecture, call stacks, and register bit masks interactively.',
      to: buildCourseViewerUrl('embedded-systems', 'day_02.html'),
    },
  ];

  return (
    <EngineeringLayout
      breadcrumbs={[{ label: 'Practical Labs' }]}
      title="Practical Engineering Labs"
      subtitle="Interactive client-side computational simulations alongside bundled interactive hardware, C, and Python labs."
    >
      <section className="space-y-3">
        <PracticeCompilerPanel
          studentId={studentId}
          practiceKey="labs:playground"
          title="Interactive C Practice Compiler & Grader"
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-extrabold text-[#352F2A]">
          Integrated Courseware Visualizers &amp; C/Python Labs
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {bundledInteractiveLabs.map((item) => (
            <Link
              key={item.title}
              to={item.to}
              className="bg-[#FFFFFF] rounded-2xl border border-[#FFD9B8] hover:shadow-soft-md p-5 flex flex-col justify-between gap-3 transition-all"
            >
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#D47220] bg-[#FFEEDD] px-2.5 py-0.5 rounded-full">
                  Bundled Interactive Lab
                </span>
                <h3 className="text-sm font-extrabold text-[#352F2A]">{item.title}</h3>
                <p className="text-xs text-[#636160]">{item.summary}</p>
              </div>
              <div className="pt-2 border-t border-[#EFECE6] flex items-center justify-between text-xs font-bold text-[#FA9C4D]">
                <span className="text-[#636160]">{item.subject}</span>
                <span>Open Lab →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-extrabold text-[#352F2A]">
          Built-In Subject Concept Simulators ({labs.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {labs.map((lab) => (
            <Link
              key={lab.id}
              to={`/engineering/cse/semester-1/${lab.subjectId}/${lab.moduleId}`}
              className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] hover:border-[#FFD9B8] p-5 flex flex-col justify-between gap-3 transition-all"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#246A42] bg-[#CEECDA] px-2.5 py-0.5 rounded-full">
                    <FlaskConical className="w-3.5 h-3.5" />
                    Interactive Ready
                  </span>
                  <span className="text-[11px] font-semibold text-[#9E9B97]">
                    {lab.subjectTitle}
                  </span>
                </div>
                <h3 className="text-sm font-extrabold text-[#352F2A]">{lab.title}</h3>
                <p className="text-xs text-[#636160]">{lab.summary}</p>
              </div>
              <div className="pt-2 border-t border-[#EFECE6] flex items-center justify-between text-xs font-bold text-[#FA9C4D]">
                <span className="text-[#636160]">{lab.moduleTitle}</span>
                <span>Launch Lab →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </EngineeringLayout>
  );
};

export const EngineeringAssignmentsPage: React.FC = () => {
  const profile = getDemoSession();
  const progress = loadEngineeringProgress(profile?.email || 'student@gaonlabs.demo');
  const assignments = CSE_SEMESTER_1_SUBJECTS.flatMap((s) =>
    s.modules.flatMap((m) =>
      m.assignments.map((a) => ({ ...a, subjectId: s.id, subjectTitle: s.title, moduleId: m.id }))
    )
  );

  return (
    <EngineeringLayout
      breadcrumbs={[{ label: 'Assignments' }]}
      title="Practical Assignments"
      subtitle="Engineering design problems and C implementation tasks linked to Semester 1 modules."
    >
      <div className="space-y-3">
        {assignments.map((a) => {
          const saved = progress.assignmentSubmissions[a.id];
          return (
            <Link
              key={a.id}
              to={`/engineering/cse/semester-1/${a.subjectId}/${a.moduleId}`}
              className="block bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] hover:border-[#FFD9B8] p-5 space-y-2 transition-all"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#D47220]">
                  <FileText className="w-4 h-4" />
                  {a.subjectTitle}
                </span>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#F8F4EE] text-[#636160]">
                  {saved?.status === 'marked_complete'
                    ? 'Marked Complete'
                    : saved
                      ? 'Draft Saved'
                      : 'Not Submitted'}
                </span>
              </div>
              <h2 className="text-sm font-extrabold text-[#352F2A]">{a.title}</h2>
              <p className="text-xs text-[#636160]">{a.brief}</p>
            </Link>
          );
        })}
      </div>
    </EngineeringLayout>
  );
};

export const EngineeringAssessmentsPage: React.FC = () => {
  const profile = getDemoSession();
  const progress = loadEngineeringProgress(profile?.email || 'student@gaonlabs.demo');
  const assessments = CSE_SEMESTER_1_SUBJECTS.flatMap((s) =>
    s.modules
      .filter((m) => Boolean(m.assessment))
      .map((m) => ({
        assessment: m.assessment!,
        subjectId: s.id,
        subjectTitle: s.title,
        moduleId: m.id,
        moduleTitle: m.title,
      }))
  );

  return (
    <EngineeringLayout
      breadcrumbs={[{ label: 'Assessments' }]}
      title="Module Assessments"
      subtitle="Concept evaluations graded against student responses with diagnostic explanations."
    >
      <div className="space-y-3">
        {assessments.map(({ assessment, subjectId, subjectTitle, moduleId, moduleTitle }) => {
          const attempt = progress.assessmentAttempts[assessment.id];
          return (
            <Link
              key={assessment.id}
              to={`/engineering/cse/semester-1/${subjectId}/${moduleId}`}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] hover:border-[#FFD9B8] p-5 transition-all"
            >
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2463EB]">
                  <ClipboardCheck className="w-4 h-4" />
                  <span>
                    {subjectTitle} • {moduleTitle}
                  </span>
                </div>
                <h2 className="text-sm font-extrabold text-[#352F2A]">{assessment.title}</h2>
              </div>
              <div className="text-xs font-extrabold shrink-0">
                {attempt ? (
                  <span className="px-3 py-1 rounded-full bg-[#CEECDA] text-[#246A42]">
                    Recorded: {attempt.correctCount}/{attempt.totalQuestions} ({attempt.percentage}%)
                  </span>
                ) : (
                  <span className="text-[#FA9C4D]">Take Assessment →</span>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </EngineeringLayout>
  );
};

export const EngineeringProgressPage: React.FC = () => {
  const profile = getDemoSession();
  const progress = loadEngineeringProgress(profile?.email || 'student@gaonlabs.demo');

  return (
    <EngineeringLayout
      breadcrumbs={[{ label: 'My Progress' }]}
      title="My Learning Progress"
      subtitle="Actual recorded completion across lessons and module assessments (no fabricated statistics)."
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {CSE_SEMESTER_1_SUBJECTS.map((subj) => {
          const summary = deriveSubjectSummary(subj, progress);
          return (
            <div
              key={subj.id}
              className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-extrabold text-[#352F2A]">{subj.title}</div>
                <ProgressBadge status={summary.status} />
              </div>
              <div className="text-xs text-[#636160]">
                Modules Completed: <span className="font-bold">{summary.completedModules}</span> /{' '}
                {summary.totalModules}
              </div>
              <div className="text-xs text-[#636160]">
                Lessons Completed: <span className="font-bold">{summary.completedLessons}</span> /{' '}
                {summary.totalLessons}
              </div>
              <Link
                to={`/engineering/cse/semester-1/${subj.id}`}
                className="inline-block text-xs font-extrabold text-[#FA9C4D] hover:underline pt-1"
              >
                Continue {subj.shortTitle} →
              </Link>
            </div>
          );
        })}
      </div>
    </EngineeringLayout>
  );
};

export const EngineeringProfilePage: React.FC = () => {
  const profile = getDemoSession();

  const handleSignOut = async () => {
    await signOutStudent();
    window.location.href = '/';
  };

  return (
    <EngineeringLayout
      breadcrumbs={[{ label: 'Profile and Settings' }]}
      title="Profile & Academic Settings"
      subtitle="Your authenticated undergraduate engineering registration details."
    >
      <div className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-6 space-y-4">
        <div className="flex items-center gap-3 pb-4 border-b border-[#EFECE6]">
          <div className="w-11 h-11 rounded-2xl bg-[#FFEEDD] text-[#D47220] flex items-center justify-center">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-base font-extrabold text-[#352F2A]">{profile?.name}</div>
            <div className="text-xs font-mono text-[#636160]">{profile?.email}</div>
          </div>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-[#FBFAF9] border border-[#EFECE6]">
            <dt className="text-[10px] font-bold uppercase text-[#9E9B97]">Education Level</dt>
            <dd className="font-extrabold text-[#352F2A] mt-0.5 capitalize">
              {profile?.educationLevel || 'undergraduate'}
            </dd>
          </div>
          <div className="p-3.5 rounded-xl bg-[#FBFAF9] border border-[#EFECE6]">
            <dt className="text-[10px] font-bold uppercase text-[#9E9B97]">Academic Stream</dt>
            <dd className="font-extrabold text-[#352F2A] mt-0.5 capitalize">
              {profile?.academicStream || 'engineering'}
            </dd>
          </div>
          <div className="p-3.5 rounded-xl bg-[#FBFAF9] border border-[#EFECE6]">
            <dt className="text-[10px] font-bold uppercase text-[#9E9B97]">
              University / Academic Authority
            </dt>
            <dd className="font-extrabold text-[#352F2A] mt-0.5">
              {profile?.universityName || 'Not Specified'}
              {profile?.universityState ? ` (${profile.universityState})` : ''}
            </dd>
          </div>
          <div className="p-3.5 rounded-xl bg-[#FBFAF9] border border-[#EFECE6]">
            <dt className="text-[10px] font-bold uppercase text-[#9E9B97]">
              Engineering Branch &amp; Semester
            </dt>
            <dd className="font-extrabold text-[#352F2A] mt-0.5">
              {profile?.engineeringBranchName || profile?.engineeringBranchId || 'CSE'} • Semester{' '}
              {profile?.currentSemester || 1}
            </dd>
          </div>
          {profile?.academicFramework && (
            <div className="p-3.5 rounded-xl bg-[#FBFAF9] border border-[#EFECE6] sm:col-span-2">
              <dt className="text-[10px] font-bold uppercase text-[#9E9B97]">
                Curriculum Framework (Separate from University)
              </dt>
              <dd className="font-extrabold text-[#352F2A] mt-0.5">{profile.academicFramework}</dd>
            </div>
          )}
        </dl>

        <div className="pt-2">
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#EFECE6] bg-[#FBFAF9] hover:bg-[#FAF5EF] text-xs font-bold text-[#352F2A]"
          >
            <LogOut className="w-4 h-4 text-[#9E9B97]" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </EngineeringLayout>
  );
};
