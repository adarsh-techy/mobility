import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import axios from 'axios'
import Layout from './components/layout/Layout'
import DriverLayout from './components/layout/DriverLayout'
import Dashboard from './pages/dashboard/Dashboard'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import Orders from './pages/orders/Orders'
import OrderDetail from './pages/orders/OrderDetail'
import Inventory from './pages/inventory/Inventory'
import PDI from './pages/pdi/PDI'
import TestDrives from './pages/test-drives/TestDrives'
import TestDriveDetail from './pages/test-drives/TestDriveDetail'
import Yard from './pages/yard/Yard'
import Users from './pages/users/Users'
import Reports from './pages/reports/Reports'
import Settings from './pages/settings/Settings'
import SLA from './pages/sla/SLA'
import Maintenance from './pages/maintenance/Maintenance'
import AuditLogs from './pages/audit/AuditLogs'
import DriverPortal from './pages/driver/DriverPortal'
import DriverTasks from './pages/driver/DriverTasks'
import ManagerView from './pages/showroom/ManagerView'
import RoleManagement from './pages/users/RoleManagement'
import Showroom from './pages/showroom/Showroom'
import Accounts from './pages/accounts/Accounts'
import BookNow from './pages/orders/BookNow'
import ScheduleDrive from './pages/test-drives/ScheduleDrive'

axios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
  },
  (error) => Promise.reject(error)
)

axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

function roleHome(role) {
  if (role === 'Driver') return '/driver'
  if (role === 'Customer' || role === 'user') return '/showroom'
  return '/'
}

function ProtectedRoute({ children, allowedRoles }) {
  const token = localStorage.getItem('token')
  const userStr = localStorage.getItem('user')

  if (!token || !userStr) return <Navigate to="/login" replace />

  try {
    const user = JSON.parse(userStr)
    if (allowedRoles && !allowedRoles.includes(user.role)) {
      return <Navigate to={roleHome(user.role)} replace />
    }
  } catch {
    localStorage.clear()
    return <Navigate to="/login" replace />
  }

  return children
}

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/login"    element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* ── Driver — completely separate layout, no sidebar ── */}
        <Route
          path="/driver"
          element={
            <ProtectedRoute allowedRoles={['Driver']}>
              <DriverLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<DriverPortal />} />
        </Route>

        {/* ── Main app layout (sidebar + header) ── */}
        <Route
          path="/"
          element={
            <ProtectedRoute allowedRoles={['Super Admin', 'Admin', 'Manager', 'Staff', 'Customer', 'user']}>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="orders"      element={<Orders />} />
          <Route path="orders/:id"  element={<OrderDetail />} />
          <Route path="inventory"   element={<Inventory />} />
          <Route path="pdi"         element={<PDI />} />
          <Route path="accounts"     element={<Accounts />} />
          <Route path="test-drives"     element={<TestDrives />} />
          <Route path="test-drives/:id" element={<TestDriveDetail />} />
          <Route path="yard"        element={<Yard />} />
          <Route path="driver-tasks" element={<DriverTasks />} />
          <Route path="showroom"    element={<Showroom />} />
          <Route path="book"        element={<BookNow />} />
          <Route path="schedule-drive" element={<ScheduleDrive />} />
          <Route path="settings"    element={<Settings />} />
          <Route path="sla"         element={<SLA />} />
          <Route path="maintenance" element={<Maintenance />} />
          <Route
            path="users"
            element={
              <ProtectedRoute allowedRoles={['Super Admin']}>
                <Users />
              </ProtectedRoute>
            }
          />
          <Route
            path="reports"
            element={
              <ProtectedRoute allowedRoles={['Super Admin', 'Admin']}>
                <Reports />
              </ProtectedRoute>
            }
          />
          <Route
            path="audit-logs"
            element={
              <ProtectedRoute allowedRoles={['Super Admin', 'Admin']}>
                <AuditLogs />
              </ProtectedRoute>
            }
          />
          <Route
            path="manager"
            element={
              <ProtectedRoute allowedRoles={['Super Admin', 'Admin', 'Manager']}>
                <ManagerView />
              </ProtectedRoute>
            }
          />
          <Route
            path="role-management"
            element={
              <ProtectedRoute allowedRoles={['Super Admin']}>
                <RoleManagement />
              </ProtectedRoute>
            }
          />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
