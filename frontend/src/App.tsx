
import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { ROUTES } from './constants';
import { LandingPage } from './pages/LandingPage'; // Changed to named import
import AuthPage from './pages/AuthPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import MemberDashboardPage from './pages/MemberDashboardPage';
import TrainingSessionPage from './pages/TrainingSessionPage';
import Navbar from './components/layout/Navbar';
import { UserRole } from './types';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles: UserRole[];
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { currentUser, isLoading } = useAuth();

  if (isLoading) {
    return <div className="flex justify-center items-center h-screen"><p>Loading...</p></div>;
  }

  if (!currentUser) {
    return <Navigate to={ROUTES.AUTH} replace />;
  }

  if (!allowedRoles.includes(currentUser.role)) {
    // Redirect to a relevant page or show an unauthorized message
    // For simplicity, redirecting to landing.
    alert("You do not have permission to access this page.");
    return <Navigate to={ROUTES.LANDING} replace />;
  }

  return <>{children}</>;
};


const AppContent: React.FC = () => {
  const { currentUser } = useAuth();
  return (
    <HashRouter>
      <Navbar />
      <main className="pt-16"> {/* Adjust pt if navbar height changes */}
        <Routes>
          <Route path={ROUTES.LANDING} element={<LandingPage />} />
          <Route path={ROUTES.AUTH} element={currentUser ? <Navigate to={currentUser.role === UserRole.ADMIN ? ROUTES.ADMIN_DASHBOARD : ROUTES.MEMBER_DASHBOARD} /> : <AuthPage />} />
          
          <Route 
            path={ROUTES.ADMIN_DASHBOARD} 
            element={
              <ProtectedRoute allowedRoles={[UserRole.ADMIN]}>
                <AdminDashboardPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path={ROUTES.MEMBER_DASHBOARD} 
            element={
              <ProtectedRoute allowedRoles={[UserRole.MEMBER]}>
                <MemberDashboardPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path={ROUTES.TRAINING_SESSION} // Corrected: Use the path directly as it contains :moduleId
            element={
              <ProtectedRoute allowedRoles={[UserRole.MEMBER, UserRole.ADMIN]}> {/* Admin might preview */}
                <TrainingSessionPage />
              </ProtectedRoute>
            }
          />
           <Route path="*" element={<Navigate to={ROUTES.LANDING} />} />
        </Routes>
      </main>
    </HashRouter>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};

export default App;