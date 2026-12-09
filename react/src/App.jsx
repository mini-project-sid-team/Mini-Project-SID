import { useEffect, useState } from 'react'
import Aside from './components/Aside'
import AIAssistantPage from './pages/AIAssistantPage'
import RoomsPage from './pages/RoomsPage'
import BookingPage from './pages/BookingPage'
import TimetablePage from './pages/TimetablePage'
import MaintenancePage from './pages/MaintenancePage'
import UsersRolesPage from './pages/UsersRolesPage'
import AuditLogPage from './pages/AuditLogPage'
import ReportsPage from './pages/ReportsPage'
import NotFound from './pages/NotFound'
import './App.css'

const routes = [
  { path: '/ai-assistant', label: 'AI Assistant', Component: AIAssistantPage },
  { path: '/rooms', label: 'Rooms', Component: RoomsPage },
  { path: '/timetable', label: 'Timetable', Component: TimetablePage },
  { path: '/booking', label: 'Bookings', Component: BookingPage },
  { path: '/maintenance', label: 'Maintenance', Component: MaintenancePage },
  { path: '/users-roles', label: 'Users and roles', Component: UsersRolesPage },
  { path: '/reports', label: 'Reports', Component: ReportsPage },
  { path: '/audit-log', label: 'Audit log', Component: AuditLogPage },
]

export default function App() {
  const [currentPath, setCurrentPath] = useState(() =>
    window.location.pathname === '/' ? '/ai-assistant' : window.location.pathname
  )

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(
        window.location.pathname === '/' ? '/ai-assistant' : window.location.pathname
      )
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const navigate = (path) => {
    if (path !== currentPath) {
      window.history.pushState({}, '', path)
      setCurrentPath(path)
    }
  }

  const matchedRoute = routes.find((route) => route.path === currentPath)
  const ActivePage = matchedRoute ? matchedRoute.Component : NotFound

  return (
    <div className="app-layout">
      <Aside routes={routes} currentPath={currentPath} onNavigate={navigate} />
      <div className="app-content">
        <ActivePage />
      </div>
    </div>
  )
}
