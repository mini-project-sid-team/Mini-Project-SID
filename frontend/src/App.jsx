import keycloak from './keycloak'
import './App.css'

function App() {
  const handleLogin = () => {
    keycloak.login()
  }

  const handleLogout = () => {
    keycloak.logout({
      redirectUri: window.location.origin,
    })
  }

  return (
    <div style={{ padding: '40px', textAlign: 'center' }}>
      <h1>UniRooms AI</h1>

      {keycloak.authenticated ? (
        <>
          <h2>Welcome!</h2>
          <p>Username: {keycloak.tokenParsed?.preferred_username}</p>
          <p>Email: {keycloak.tokenParsed?.email || 'No email'}</p>

          <button onClick={handleLogout}>
            Logout
          </button>
        </>
      ) : (
        <>
          <p>Please login to access UniRooms.</p>

          <button onClick={handleLogin}>
            Login with Keycloak
          </button>
        </>
      )}
    </div>
  )
}

export default App
