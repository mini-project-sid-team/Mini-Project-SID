import keycloak from './auth/keycloak'
import Login from './page/login/login'
import './App.css'
import './page/Dashboard/Dashboard.css'

function App() {
  if (!keycloak.authenticated) {
    return <Login />
  }

  const handleLogout = () => {
    keycloak.logout({
      redirectUri: window.location.origin,
    })
  }

  const username =
    keycloak.tokenParsed?.preferred_username ?? 'Administrator'

  const email = keycloak.tokenParsed?.email ?? 'No email'

  const initials = username.slice(0, 2).toUpperCase()

  return (
    <div className="dashboard-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="sidebar-logo">U</span>
          <span className="sidebar-title">UniRooms AI</span>
        </div>

        <nav className="sidebar-nav">
          <button className="nav-item active" type="button">
            Dashboard
          </button>
          <button className="nav-item" type="button">
            AI Assistant
          </button>
          <button className="nav-item" type="button">
            Rooms
          </button>
          <button className="nav-item" type="button">
            Timetable
          </button>
          <button className="nav-item" type="button">
            Bookings
          </button>
          <button className="nav-item" type="button">
            Maintenance
          </button>
          <button className="nav-item" type="button">
            Users and roles
          </button>
        </nav>

        <div className="sidebar-footer">
          <button
            className="btn-outline full-width"
            onClick={handleLogout}
          >
            Sign out
          </button>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="topbar">
          <div>
            <h1>Dashboard</h1>
            <p className="topbar-sub">Signed in via SSO</p>
          </div>

          <div className="user-pill">
            <div className="avatar">{initials}</div>

            <div className="user-meta">
              <span className="user-name">{username}</span>
              <span className="user-email">{email}</span>
            </div>
          </div>
        </header>

        <section className="welcome-card">
          <div className="status-badge">Authenticated</div>

          <h2>Welcome {username}</h2>

          <p>
            Your university session is active with <strong>{email}</strong>.
          </p>

          <div className="card-actions">
            <button className="btn-outline" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </section>
      </main>
    </div>
  )
}

export default App
