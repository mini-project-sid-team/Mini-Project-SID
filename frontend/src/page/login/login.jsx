import keycloak from '../../auth/keycloak'
import './login.css'

function Login() {
  const handleLogin = () => {
    keycloak.login()
  }

  return (
    <div className="login-layout">
      <aside className="login-brand-panel">
        <div className="login-brand-content">
          <div className="brand-badge">U</div>
          <h1>UniRooms AI</h1>
          <p>
            One live view of every classroom, timetable and booking in the
            faculty.
          </p>
        </div>
      </aside>

      <main className="login-form-panel">
        <div className="login-card">
          <h2>Administrator sign in</h2>

          <p className="login-subtitle">
            Sign in with your university account to manage classrooms,
            timetables, and booking requests.
          </p>

          <button className="btn-primary" onClick={handleLogin}>
            Sign in
          </button>

          <p className="login-footnote">
            Access is limited to authorized administrators.
          </p>
        </div>
      </main>
    </div>
  )
}

export default Login
