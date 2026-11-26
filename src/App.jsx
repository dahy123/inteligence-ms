import { Navigate, Route, Routes } from 'react-router-dom'
import { useApp } from './contexts/AppContext'
import PrivateLayout from './components/PrivateLayout'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Tasks from './pages/Tasks'
import Vip from './pages/Vip'
import Wallet from './pages/Wallet'
import Profile from './pages/Profile'
import Affiliation from './pages/Affiliation'
import ChangePassword from './pages/ChangePassword'
import AdminLayout from './components/AdminLayout'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminRequests from './pages/admin/AdminRequests'
import AdminMerchants from './pages/admin/AdminMerchants'
import AdminUsers from './pages/admin/AdminUsers'
import AdminUserDetail from './pages/admin/AdminUserDetail'

function Protected({ children }) {
  const { user, authLoading } = useApp()
  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-400">
        Chargement…
      </div>
    )
  }
  if (!user) {
    return <Navigate to="/connexion" replace />
  }
  if (user.mustChangePassword) {
    return <ChangePassword forced />
  }
  return children
}

function AdminOnly({ children }) {
  const { user } = useApp()
  return user?.role === 'admin' ? children : <Navigate to="/tableau-de-bord" replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/connexion" element={<Login />} />
      <Route path="/inscription" element={<Register />} />
      <Route
        element={
          <Protected>
            <PrivateLayout />
          </Protected>
        }
      >
        <Route path="/" element={<Navigate to="/tableau-de-bord" replace />} />
        <Route path="/tableau-de-bord" element={<Dashboard />} />
        <Route path="/taches" element={<Tasks />} />
        <Route path="/vip" element={<Vip />} />
        <Route path="/portefeuille" element={<Wallet />} />
        <Route path="/profil" element={<Profile />} />
        <Route path="/affiliation" element={<Affiliation />} />
        <Route path="/profil/mot-de-passe" element={<ChangePassword />} />
      </Route>
      <Route
        path="/admin"
        element={
          <Protected>
            <AdminOnly>
              <AdminLayout />
            </AdminOnly>
          </Protected>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="recharges" element={<AdminRequests key="recharge" direction="recharge" />} />
        <Route path="retraits" element={<AdminRequests key="retrait" direction="retrait" />} />
        <Route path="utilisateurs" element={<AdminUsers />} />
        <Route path="utilisateurs/:id" element={<AdminUserDetail />} />
        <Route path="numeros-marchands" element={<AdminMerchants />} />
        <Route path="mot-de-passe" element={<ChangePassword />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
