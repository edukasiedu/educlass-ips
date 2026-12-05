import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { HelpChatbot } from './components/common/HelpChatbot';
import { TeacherLayout } from './layouts/TeacherLayout';
import { StudentLayout } from './layouts/StudentLayout';

import { LandingPage } from './pages/public/LandingPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterStudentPage } from './pages/auth/RegisterStudentPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';

import { TeacherDashboard } from './pages/teacher/TeacherDashboard';
import { TeacherClassesPage } from './pages/teacher/TeacherClassesPage';
import { TeacherMaterialsPage } from './pages/teacher/TeacherMaterialsPage';
import { TeacherQuizzesPage } from './pages/teacher/TeacherQuizzesPage';
import { TeacherAnnouncementsPage } from './pages/teacher/TeacherAnnouncementsPage';
import { TeacherReportsPage } from './pages/teacher/TeacherReportsPage';

import { StudentDashboard } from './pages/student/StudentDashboard';
import { StudentMaterialsPage } from './pages/student/StudentMaterialsPage';
import { StudentMaterialDetailPage } from './pages/student/StudentMaterialDetailPage';
import { StudentQuizzesPage } from './pages/student/StudentQuizzesPage';
import { StudentQuizPlayPage } from './pages/student/StudentQuizPlayPage';
import { StudentAchievementsPage } from './pages/student/StudentAchievementsPage';
import { StudentProfilePage } from './pages/student/StudentProfilePage';

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <HashRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/daftar" element={<RegisterStudentPage />} />
            <Route path="/lupa-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            <Route
              path="/guru"
              element={
                <ProtectedRoute allowedRole="teacher">
                  <TeacherLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<TeacherDashboard />} />
              <Route path="kelas" element={<TeacherClassesPage />} />
              <Route path="materi" element={<TeacherMaterialsPage />} />
              <Route path="kuis" element={<TeacherQuizzesPage />} />
              <Route path="pengumuman" element={<TeacherAnnouncementsPage />} />
              <Route path="laporan" element={<TeacherReportsPage />} />
            </Route>

            <Route
              path="/siswa"
              element={
                <ProtectedRoute allowedRole="student">
                  <StudentLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<StudentDashboard />} />
              <Route path="materi" element={<StudentMaterialsPage />} />
              <Route path="materi/:id" element={<StudentMaterialDetailPage />} />
              <Route path="kuis" element={<StudentQuizzesPage />} />
              <Route path="pencapaian" element={<StudentAchievementsPage />} />
              <Route path="profil" element={<StudentProfilePage />} />
            </Route>

            <Route
              path="/siswa/kuis/:id"
              element={
                <ProtectedRoute allowedRole="student">
                  <StudentQuizPlayPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <HelpChatbot />
        </HashRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
