import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { WelcomePage } from './pages/WelcomePage';
import { SignupPage } from './pages/SignupPage';
import { SigninPage } from './pages/SigninPage';
import { DashboardPage } from './pages/DashboardPage';
import { StemLensPage } from './pages/StemLensPage';
import { VillageBuilderPage } from './pages/VillageBuilderPage';
import { LibraryPage } from './pages/LibraryPage';
import { BookDetailsPage } from './pages/BookDetailsPage';
import { ReaderPage } from './pages/ReaderPage';
import { ExplorePage } from './pages/ExplorePage';
import { TopicDetailPage } from './pages/TopicDetailPage';
import {
  ExperimentCataloguePage,
  ExperimentDetailsPage,
  ExperimentLabPage,
} from './features/experiment-studio';
import {
  AssessorQueuePage,
  CredentialVerifyPage,
  EmployerPortalPage,
  KaushalPassportPage,
  TaskCardWorkLensPage,
} from './features/kaushal';
import {
  EngineeringHomePage,
  BranchPage,
  CourseMaterialViewerPage,
  SemesterPage,
  SubjectPage,
  ModulePage,
  LessonPage,
  EngineeringSemestersPage,
  EngineeringSubjectsPage,
  EngineeringResourcesPage,
  EngineeringLabsPage,
  EngineeringAssignmentsPage,
  EngineeringAssessmentsPage,
  EngineeringProgressPage,
  EngineeringProfilePage,
} from './features/engineering';

const AppContent: React.FC = () => {
  const location = useLocation();
  const isFullViewportRoute =
    location.pathname.startsWith('/app/reader') ||
    location.pathname.startsWith('/app/village-builder') ||
    location.pathname.startsWith('/kaushal/passport') ||
    location.pathname.startsWith('/kaushal/employer');

  return (
    <div className="min-h-screen flex flex-col bg-[#FBFAF9] text-[#352F2A]">
      {!isFullViewportRoute && <Navbar />}
      <div className="flex-1 flex flex-col">
        <Routes>
          <Route path="/" element={<WelcomePage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/signin" element={<SigninPage />} />
          <Route path="/app/dashboard" element={<DashboardPage />} />
          <Route path="/app/schedule" element={<DashboardPage />} />
          <Route path="/dashboard" element={<Navigate to="/app/dashboard" replace />} />
          <Route path="/app/explore" element={<ExplorePage />} />
          <Route path="/app/explore/topics/:topicId" element={<TopicDetailPage />} />
          <Route path="/app/library" element={<LibraryPage />} />
          <Route path="/app/books/:editionId" element={<BookDetailsPage />} />
          <Route path="/app/reader/:documentId" element={<ReaderPage />} />
          <Route path="/app/stem-lens" element={<StemLensPage />} />
          <Route path="/app/village-builder" element={<VillageBuilderPage />} />
          <Route path="/app/experiments" element={<ExperimentCataloguePage />} />
          <Route path="/app/experiments/:id" element={<ExperimentDetailsPage />} />
          <Route path="/app/experiments/:id/lab" element={<ExperimentLabPage />} />
          <Route path="/kaushal/passport" element={<KaushalPassportPage />} />
          <Route path="/kaushal/tasks/:taskId" element={<TaskCardWorkLensPage />} />
          <Route path="/kaushal/assessor" element={<AssessorQueuePage />} />
          <Route path="/kaushal/employer" element={<EmployerPortalPage />} />
          <Route path="/verify/:credentialId" element={<CredentialVerifyPage />} />
          <Route path="/engineering" element={<EngineeringHomePage />} />
          <Route path="/engineering/course-viewer" element={<CourseMaterialViewerPage />} />
          <Route path="/engineering/cse" element={<BranchPage />} />
          <Route path="/engineering/branches/:branchId" element={<BranchPage />} />
          <Route path="/engineering/branches/:branchId/:semesterId" element={<SemesterPage />} />
          <Route path="/engineering/semesters" element={<EngineeringSemestersPage />} />
          <Route path="/engineering/subjects" element={<EngineeringSubjectsPage />} />
          <Route path="/engineering/resources" element={<EngineeringResourcesPage />} />
          <Route path="/engineering/labs" element={<EngineeringLabsPage />} />
          <Route path="/engineering/assignments" element={<EngineeringAssignmentsPage />} />
          <Route path="/engineering/assessments" element={<EngineeringAssessmentsPage />} />
          <Route path="/engineering/progress" element={<EngineeringProgressPage />} />
          <Route path="/engineering/profile" element={<EngineeringProfilePage />} />
          <Route path="/engineering/cse/:semesterId" element={<SemesterPage />} />
          <Route path="/engineering/cse/:semesterId/:subjectId" element={<SubjectPage />} />
          <Route path="/engineering/cse/:semesterId/:subjectId/:moduleId" element={<ModulePage />} />
          <Route
            path="/engineering/cse/:semesterId/:subjectId/:moduleId/:lessonId"
            element={<LessonPage />}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
      {!isFullViewportRoute && <Footer />}
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
};

export default App;
