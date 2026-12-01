import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AdminLayout } from './components/layout/AdminLayout'
import { DashboardLayout } from './components/layout/DashboardLayout'
import { PublicLayout } from './components/layout/PublicLayout'
import { AuthProvider } from './context/AuthContext'
import { AdminDashboard } from './pages/admin/AdminDashboard'
import { ManageClaims } from './pages/admin/ManageClaims'
import { ManageReports } from './pages/admin/ManageReports'
import { ManageUsers } from './pages/admin/ManageUsers'
import { ForgotPassword } from './pages/auth/ForgotPassword'
import { Login } from './pages/auth/Login'
import { ResetPassword } from './pages/auth/ResetPassword'
import { SignUp } from './pages/auth/SignUp'
import { NotFound } from './pages/NotFound'
import { BrowseItems } from './pages/public/BrowseItems'
import { FoundItems } from './pages/public/FoundItems'
import { Home } from './pages/public/Home'
import { ItemDetails } from './pages/public/ItemDetails'
import { LostItems } from './pages/public/LostItems'
import { Dashboard } from './pages/user/Dashboard'
import { MyClaims } from './pages/user/MyClaims'
import { MyReports } from './pages/user/MyReports'
import { Notifications } from './pages/user/Notifications'
import { ProfileSettings } from './pages/user/ProfileSettings'
import { ReportFound } from './pages/user/ReportFound'
import { ReportLost } from './pages/user/ReportLost'
import { AdminRoute } from './routes/AdminRoute'
import { ProtectedRoute } from './routes/ProtectedRoute'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public pages */}
          <Route element={<PublicLayout />}>
            <Route index element={<Home />} />
            <Route path="/browse" element={<BrowseItems />} />
            <Route path="/lost" element={<LostItems />} />
            <Route path="/found" element={<FoundItems />} />
            <Route path="/items/:id" element={<ItemDetails />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<SignUp />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          {/* Authenticated user pages */}
          <Route element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/report-lost" element={<ReportLost />} />
              <Route path="/report-found" element={<ReportFound />} />
              <Route path="/my-reports" element={<MyReports />} />
              <Route path="/my-claims" element={<MyClaims />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/profile" element={<ProfileSettings />} />
            </Route>
          </Route>

          {/* Admin pages */}
          <Route element={<AdminRoute />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/users" element={<ManageUsers />} />
              <Route path="/admin/reports" element={<ManageReports />} />
              <Route path="/admin/claims" element={<ManageClaims />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
