import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ROLE_LABELS = {
  ADMIN: 'System Admin',
  USER: 'Normal User',
  STORE_OWNER: 'Store Owner',
};

export function getHomeRouteForRole(role) {
  switch (role) {
    case 'ADMIN':
      return '/admin';
    case 'STORE_OWNER':
      return '/owner';
    case 'USER':
    default:
      return '/stores';
  }
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to={user ? getHomeRouteForRole(user.role) : '/login'} className="navbar-brand">
          Store Rating Platform
        </NavLink>

        {user ? (
          <>
            <nav className="navbar-links">
              {user.role === 'ADMIN' && (
                <>
                  <NavLink to="/admin" end className="nav-link">
                    Dashboard
                  </NavLink>
                  <NavLink to="/admin/stores" className="nav-link">
                    Stores
                  </NavLink>
                  <NavLink to="/admin/users" className="nav-link">
                    Users
                  </NavLink>
                </>
              )}

              {user.role === 'USER' && (
                <>
                  <NavLink to="/stores" className="nav-link">
                    Stores
                  </NavLink>
                  <NavLink to="/update-password" className="nav-link">
                    Update Password
                  </NavLink>
                </>
              )}

              {user.role === 'STORE_OWNER' && (
                <>
                  <NavLink to="/owner" className="nav-link">
                    Dashboard
                  </NavLink>
                  <NavLink to="/update-password" className="nav-link">
                    Update Password
                  </NavLink>
                </>
              )}
            </nav>

            <div className="navbar-user">
              <span className="user-meta">{user.name}</span>
              <span className={`role-badge role-${user.role.toLowerCase()}`}>
                {ROLE_LABELS[user.role] || user.role}
              </span>
              <button type="button" onClick={handleLogout} className="btn btn-secondary btn-sm">
                Logout
              </button>
            </div>
          </>
        ) : (
          <nav className="navbar-links">
            <NavLink to="/login" className="nav-link">
              Login
            </NavLink>
            <NavLink to="/register" className="nav-link">
              Register
            </NavLink>
          </nav>
        )}
      </div>
    </header>
  );
}
