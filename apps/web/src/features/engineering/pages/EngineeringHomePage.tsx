import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Cpu, GraduationCap, ShieldCheck } from 'lucide-react';
import { EngineeringLayout } from '../components/EngineeringLayout';
import { AvailabilityBadge } from '../components/ProgressBadge';
import { ENGINEERING_BRANCHES } from '../data/engineeringBranches';
import { CSE_SEMESTER_1_SUBJECTS } from '../data/cseSem1Registry';
import {
  deriveSubjectSummary,
  loadEngineeringProgress,
} from '../services/engineeringStorage';
import { getDemoSession } from '../../../services/demoAuth';

export const EngineeringHomePage: React.FC = () => {
  const studentId = getDemoSession()?.email || 'student@gaonlabs.demo';
  const [progress, setProgress] = useState(() => loadEngineeringProgress(studentId));

  useEffect(() => {
    const sync = () => setProgress(loadEngineeringProgress(studentId));
    window.addEventListener('gaonlabs:engineering-progress-updated', sync);
    return () => window.removeEventListener('gaonlabs:engineering-progress-updated', sync);
  }, [studentId]);

  const totalLessonsCompleted = CSE_SEMESTER_1_SUBJECTS.reduce(
    (sum, s) => sum + deriveSubjectSummary(s, progress).completedLessons,
    0
  );
  const totalLessonsAvailable = CSE_SEMESTER_1_SUBJECTS.reduce(
    (sum, s) => sum + deriveSubjectSummary(s, progress).totalLessons,
    0
  );

  return (
    <EngineeringLayout
      breadcrumbs={[{ label: 'Engineering' }]}
      title="Engineering Learning"
      subtitle="Structured B.E. / B.Tech engineering curriculum inside GaonLabs: multi-branch, eight-semester foundation starting with Computer Science & Engineering Semester 1."
      headerRight={
        <Link
          to="/engineering/cse/semester-1"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#FA9C4D] hover:bg-[#e5893c] text-white text-xs font-extrabold shadow-soft-sm"
        >
          <span>Open CSE Semester 1</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      }
    >
      {/* Overview Metrics Strip (Real Local Progress Only — Zero Gamification) */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-5 space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#9E9B97]">
            Active Program
          </div>
          <div className="text-lg font-extrabold text-[#352F2A]">
            CSE — Semester 1
          </div>
          <p className="text-xs text-[#636160]">
            4 active subjects • 34 structured modules • Client-side labs & C workspace
          </p>
        </div>

        <div className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-5 space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#9E9B97]">
            Your Recorded Study Progress
          </div>
          <div className="text-lg font-extrabold text-[#352F2A]">
            {totalLessonsCompleted} / {totalLessonsAvailable} Lessons Completed
          </div>
          <p className="text-xs text-[#636160]">
            {progress.lastVisitedPath ? (
              <Link to={progress.lastVisitedPath} className="font-bold text-[#FA9C4D] hover:underline">
                Resume last opened lesson →
              </Link>
            ) : (
              'Select Computer Science & Engineering below to begin Lesson 1.'
            )}
          </p>
        </div>

        <div className="bg-[#FAF5EF] rounded-2xl border border-[#FFD9B8] p-5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#D47220]">
            <ShieldCheck className="w-4 h-4" />
            <span>Academic Reference Policy</span>
          </div>
          <div className="text-sm font-extrabold text-[#352F2A]">
            Original GaonLabs Content
          </div>
          <p className="text-xs text-[#636160]">
            Built from original explanations, aligned cleanly with public AICTE / NPTEL / SWAYAM learning outcomes.
          </p>
        </div>
      </section>

      {/* Branches Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-[#352F2A]">Engineering Branches</h2>
            <p className="text-xs text-[#636160]">
              CSE Semester 1 is active now. Five additional branches have their 8-semester structural foundations ready for future curriculum rollout.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {ENGINEERING_BRANCHES.map((branch) => {
            const isActive = branch.availability === 'active';
            return (
              <div
                key={branch.id}
                className={`rounded-3xl border p-5 flex flex-col justify-between transition-all ${
                  isActive
                    ? 'bg-[#FFFFFF] border-[#FFD9B8] shadow-soft-sm hover:shadow-soft-md'
                    : 'bg-[#FFFFFF]/80 border-[#EFECE6]'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-2.5 py-1 rounded-xl bg-[#FAF5EF] text-[#D47220] border border-[#FFD9B8]">
                      {isActive ? <Cpu className="w-3.5 h-3.5" /> : <GraduationCap className="w-3.5 h-3.5" />}
                      {branch.code}
                    </span>
                    <AvailabilityBadge availability={branch.availability} />
                  </div>

                  <div>
                    <h3 className="text-base font-extrabold text-[#352F2A]">{branch.name}</h3>
                    <p className="text-xs text-[#636160] mt-1 leading-relaxed">
                      {branch.description}
                    </p>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#9E9B97]">
                      Core Focus Areas
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {branch.coreFocusAreas.slice(0, 3).map((area) => (
                        <span
                          key={area}
                          className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#FBFAF9] border border-[#EFECE6] text-[#636160]"
                        >
                          {area}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-[#EFECE6] flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#9E9B97]">
                    {branch.semesterCount} Semesters
                  </span>

                  {isActive ? (
                    <Link
                      to={`/engineering/${branch.id}`}
                      className="inline-flex items-center gap-1 text-xs font-extrabold text-[#FA9C4D] hover:text-[#D47220]"
                    >
                      <span>Open CSE Dashboard</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#9E9B97]">
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Structure Ready</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </EngineeringLayout>
  );
};
