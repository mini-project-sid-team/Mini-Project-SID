export default function Aside({ routes, currentPath, onNavigate }) {
  return (
    <aside className="app-aside">
      <div className="aside-brand">UniRooms AI</div>
      <nav>
        <ul>
          {routes.map((route) => (
            <li key={route.path}>
              <a
                href={route.path}
                className={currentPath === route.path ? 'active' : ''}
                onClick={(e) => {
                  e.preventDefault()
                  onNavigate(route.path)
                }}
              >
                {route.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  )
}
