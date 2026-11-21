import { Navigate, Route, Routes } from 'react-router-dom'
import { useApp } from './contexts/AppContext'
import PrivateLayout from './components/PrivateLayout'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Tasks from './pages/Tasks'
import BonusTasks from './pages/BonusTasks'
import Vip from './pages/Vip'
import Wallet from './pages/Wallet'
import Affiliation from './pages/Affiliation'
import Faq from './pages/Faq'
import Socials from './pages/Socials'
import Profile from './pages/Profile'
import NewTask from './pages/NewTask'
import Campaigns from './pages/Campaigns'

function Protected({ children }) {
  const { user } = useApp()
  if (!user) {
    return <Navigate to="/connexion" replace />
  }
  return children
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
        <Route path="/taches-bonus" element={<BonusTasks />} />
        <Route path="/vip" element={<Vip />} />
        <Route path="/portefeuille" element={<Wallet />} />
        <Route path="/affiliation" element={<Affiliation />} />
        <Route path="/faq" element={<Faq />} />
        <Route path="/comptes-sociaux" element={<Socials />} />
        <Route path="/profil" element={<Profile />} />
        <Route path="/annonceur/nouvelle-tache" element={<NewTask />} />
        <Route path="/annonceur/campagnes" element={<Campaigns />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
