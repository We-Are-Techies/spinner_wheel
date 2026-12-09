import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { Register } from './components/Register'
import { ForgotPassword } from './components/ForgotPassword'
import { ResetPassword } from './components/ResetPassword'
import { Profile } from './components/Profile'
import { ProtectedRoute as AuthProtectedRoute } from './components/ProtectedRoute'
import { LoginForm } from './components/auth/LoginForm'
import SpinPage from './pages/SpinPage'
import AdminDashboard from './pages/admin/AdminDashboard'
import { SpinnerManagement } from './pages/admin/SpinnerManagement'
import UserManagement from './pages/admin/UserManagement'
import { SpinnerProvider } from './context/SpinnerContext'
import { AuthProvider } from './context/AuthContext'
import { ProtectedRoute as DevProtectedRoute } from './components/auth/ProtectedRoute'

function App() {
  return (
    <AuthProvider>
      <SpinnerProvider>
        <Router>
          <div className="min-h-screen bg-white dark:bg-[#0b0c10]">
            <Routes>
              <Route path="/" element={<LoginForm />} />
              <Route path="/login" element={<Navigate to="/" replace />} />
              <Route path="/register" element={<Register />} />
              <Route path="/auth/register" element={<Navigate to="/register" replace />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route
                path="/profile"
                element={
                  <AuthProtectedRoute>
                    <Profile />
                  </AuthProtectedRoute>
                }
              />
              <Route path="/spin-page" element={
                <DevProtectedRoute allowedRoles={['user']}>
                  <SpinPage />
                </DevProtectedRoute>
              } />
              <Route path="/admin-dashboard" element={
                <DevProtectedRoute allowedRoles={['admin', 'super_admin']}>
                  <AdminDashboard />
                </DevProtectedRoute>
              } />
              <Route path="/admin/spinners" element={
                <DevProtectedRoute allowedRoles={['admin', 'super_admin']}>
                  <SpinnerManagement />
                </DevProtectedRoute>
              } />
              <Route path="/admin/users" element={
                <DevProtectedRoute allowedRoles={['admin', 'super_admin']}>
                  <UserManagement />
                </DevProtectedRoute>
              } />
            </Routes>
          </div>
        </Router>
      </SpinnerProvider>
    </AuthProvider>
  )
}

export default App
