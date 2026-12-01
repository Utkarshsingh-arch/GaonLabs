import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { EngineeringLayout } from '../components/EngineeringLayout';
import { LessonRenderer } from '../components/LessonRenderer';
import { getCseSem1LessonById } from '../data/cseSem1Registry';
import {
  loadEngineeringProgress,
  recordLessonVisit,
} from '../services/engineeringStorage';
import { getDemoSession } from '../../../services/demoAuth';

export const LessonPage: React.FC = () => {
  const {
    semesterId = 'semester-1',
    subjectId = '',
    moduleId = '',
    lessonId = '',
  } = useParams<{
    semesterId: string;
    subjectId: string;
    moduleId: string;
    lessonId: string;
  }>();
  const location = useLocation();
  const studentId = getDemoSession()?.email || 'student@gaonlabs.demo';

  const found =
    semesterId === 'semester-1'
      ? getCseSem1LessonById(subjectId, moduleId, lessonId)
      : undefined;

  const [progress, setProgress] = useState(() => loadEngineeringProgress(studentId));

  useEffect(() => {
    if (found) {
      const updated = recordLessonVisit(
        studentId,
        found.subject.id,
        found.module.id,
        found.lesson.id,
        location.pathname
      );
      setProgress(updated);
    }
  }, [studentId, found?.subject.id, found?.module.id, found?.lesson.id, location.pathname]);

  if (!found) {
    return (
      <EngineeringLayout
        breadcrumbs={[
          { label: 'Engineering', to: '/engineering' },
          { label: 'CSE', to: '/engineering/cse' },
          { label: 'Lesson Not Found' },
        ]}
        backTo={{
          label: 'Back to Module',
          path: `/engineering/cse/${semesterId}/${subjectId}/${moduleId}`,
        }}
        title="Lesson Not Found"
      >
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-6 text-sm text-[#636160]">
          The requested engineering lesson was not found.
        </div>
      </EngineeringLayout>
    );
  }

  const { subject, module: mod, lesson } = found;
  const attachedLab = mod.interactiveLabs.find((lab) => lab.id === lesson.interactiveLabId);
  const currentStatus = progress.lessonProgress[lesson.id]?.status || 'in_progress';

  // Compute adjacent module link for smooth sequential progression
  const modIndex = subject.modules.findIndex((m) => m.id === mod.id);
  const prevMod = modIndex > 0 ? subject.modules[modIndex - 1] : undefined;
  const nextMod =
    modIndex >= 0 && modIndex + 1 < subject.modules.length
      ? subject.modules[modIndex + 1]
      : undefined;

  return (
    <EngineeringLayout
      breadcrumbs={[
        { label: 'Engineering', to: '/engineering' },
        { label: 'CSE', to: '/engineering/cse' },
        { label: 'Semester 1', to: '/engineering/cse/semester-1' },
        { label: subject.shortTitle, to: `/engineering/cse/semester-1/${subject.id}` },
        {
          label: `Module ${mod.order}`,
          to: `/engineering/cse/semester-1/${subject.id}/${mod.id}`,
        },
        { label: `Lesson ${lesson.order}` },
      ]}
      backTo={{
        label: `Back to Module ${mod.order}: ${mod.title}`,
        path: `/engineering/cse/semester-1/${subject.id}/${mod.id}`,
      }}
      title={lesson.title}
      subtitle={`${subject.code} • Module ${mod.order}: ${mod.title}`}
    >
      <LessonRenderer
        studentId={studentId}
        lesson={lesson}
        currentStatus={currentStatus}
        attachedLab={attachedLab}
        onProgressUpdated={() => setProgress(loadEngineeringProgress(studentId))}
      />

      {/* Sequential Module Footer Navigation */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
        {prevMod ? (
          <Link
            to={`/engineering/cse/${semesterId}/${subject.id}/${prevMod.id}`}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#FFFFFF] border border-[#EFECE6] hover:border-[#FFD9B8] text-xs font-extrabold text-[#352F2A]"
          >
            <ArrowLeft className="w-4 h-4 text-[#FA9C4D]" />
            <span>
              Previous: Module {prevMod.order} ({prevMod.title})
            </span>
          </Link>
        ) : (
          <div />
        )}

        {nextMod && (
          <Link
            to={`/engineering/cse/${semesterId}/${subject.id}/${nextMod.id}`}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#FA9C4D] hover:bg-[#e5893c] text-white text-xs font-extrabold"
          >
            <span>
              Next: Module {nextMod.order} ({nextMod.title})
            </span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        )}
      </div>
    </EngineeringLayout>
  );
};
