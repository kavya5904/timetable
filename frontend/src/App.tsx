import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from '@/components/layout/Layout';
import { LoadingPage } from '@/components/ui';

const Login = lazy(() => import('@/pages/Login'));
const Dashboard = lazy(() => import('@/pages/Dashboard'));
const Departments = lazy(() => import('@/pages/Departments'));
const Programs = lazy(() => import('@/pages/Programs'));
const Semesters = lazy(() => import('@/pages/Semesters'));
const Subjects = lazy(() => import('@/pages/Subjects'));
const Batches = lazy(() => import('@/pages/Batches'));
const Faculty = lazy(() => import('@/pages/Faculty'));
const FacultyAvailability = lazy(() => import('@/pages/FacultyAvailability'));
const Rooms = lazy(() => import('@/pages/Rooms'));
const Labs = lazy(() => import('@/pages/Labs'));
const SubjectFacultyMapping = lazy(() => import('@/pages/SubjectFacultyMapping'));
const Constraints = lazy(() => import('@/pages/Constraints'));
const TimetableGenerationForm = lazy(() => import('@/pages/TimetableGenerationForm'));
const AlgorithmConfig = lazy(() => import('@/pages/AlgorithmConfig'));
const AIGenerationDashboard = lazy(() => import('@/pages/AIGenerationDashboard'));
const ConflictDetectionPanel = lazy(() => import('@/pages/ConflictDetectionPanel'));
const ManualAdjustment = lazy(() => import('@/pages/ManualAdjustment'));
const TimetableViewer = lazy(() => import('@/pages/TimetableViewer'));
const AnalyticsDashboard = lazy(() => import('@/pages/AnalyticsDashboard'));
const Notifications = lazy(() => import('@/pages/Notifications'));
const Export = lazy(() => import('@/pages/Export'));
const PublishSystem = lazy(() => import('@/pages/PublishSystem'));

export default function App() {
  return (
    <Suspense fallback={<LoadingPage />}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<Layout />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          {/* Phase 1 — Foundation & Academic Setup */}
          <Route path="/departments" element={<Departments />} />
          <Route path="/programs" element={<Programs />} />
          <Route path="/semesters" element={<Semesters />} />
          <Route path="/subjects" element={<Subjects />} />
          <Route path="/batches" element={<Batches />} />
          {/* Phase 2 — Resource & Constraint Management */}
          <Route path="/faculty" element={<Faculty />} />
          <Route path="/faculty-availability" element={<FacultyAvailability />} />
          <Route path="/rooms" element={<Rooms />} />
          <Route path="/labs" element={<Labs />} />
          <Route path="/subject-faculty-mapping" element={<SubjectFacultyMapping />} />
          <Route path="/constraints" element={<Constraints />} />
          {/* Phase 3 — AI Generation */}
          <Route path="/timetable-generation" element={<TimetableGenerationForm />} />
          <Route path="/algorithm-config" element={<AlgorithmConfig />} />
          <Route path="/ai-generation" element={<AIGenerationDashboard />} />
          <Route path="/conflict-detection" element={<ConflictDetectionPanel />} />
          <Route path="/manual-adjustment" element={<ManualAdjustment />} />
          {/* Phase 4 — Visualization & Publishing */}
          <Route path="/timetable-viewer" element={<TimetableViewer />} />
          <Route path="/analytics" element={<AnalyticsDashboard />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/export" element={<Export />} />
          <Route path="/publish" element={<PublishSystem />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Suspense>
  );
}
