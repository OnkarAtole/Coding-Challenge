import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Navbar, { getHomeRouteForRole } from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider, useAuth } from './context/AuthContext';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AdminStoresPage from './pages/AdminStoresPage';
import AdminUsersPage from './pages/AdminUsersPage';
import LoginPage from './pages/LoginPage';
import OwnerDashboardPage from './pages/OwnerDashboardPage';
import RegisterPage from './pages/RegisterPage';
import UpdatePasswordPage from './pages/UpdatePasswordPage';
import UserStoresPage from './pages/UserStoresPage';

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="container">
        <div className="loading-state">Loading...</div>
      </div>
    );
  }
  return <Navigate to={user ? getHomeRouteForRole(user.role) : '/login'} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Navbar />
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Administrator Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/stores"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminStoresPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminUsersPage />
              </ProtectedRoute>
            }
          />

          {/* Normal User Routes */}
          <Route
            path="/stores"
            element={
              <ProtectedRoute allowedRoles={['USER']}>
                <UserStoresPage />
              </ProtectedRoute>
            }
          />

          {/* Store Owner Routes */}
          <Route
            path="/owner"
            element={
              <ProtectedRoute allowedRoles={['STORE_OWNER']}>
                <OwnerDashboardPage />
              </ProtectedRoute>
            }
          />

          {/* Shared Authenticated Route */}
          <Route
            path="/update-password"
            element={
              <ProtectedRoute allowedRoles={['USER', 'STORE_OWNER', 'ADMIN']}>
                <UpdatePasswordPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<RootRedirect />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
