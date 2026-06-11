import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const navStyle = ({ isActive }) => ({
  color: isActive ? '#e2e8f0' : '#94a3b8',
  fontWeight: isActive ? 600 : 400,
  fontSize: 14,
  padding: '6px 12px',
  borderRadius: 6,
  background: isActive ? 'rgba(99,102,241,0.15)' : 'transparent',
  transition: 'all 0.15s',
  textDecoration: 'none',
});

export default function Navbar() {
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  return (
    <nav style={{
      background: '#13151f',
      borderBottom: '1px solid #2e3148',
      padding: '0 24px',
      height: 58,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      position: 'sticky',
      top: 0,
      zIndex: 100,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
        <span style={{ fontWeight: 700, fontSize: 18, color: '#e2e8f0', letterSpacing: '-0.3px' }}>
          <span style={{ color: '#6366f1' }}>Job</span>Tracker
        </span>
        <div style={{ display: 'flex', gap: 4 }}>
          <NavLink to="/" end style={navStyle}>Dashboard</NavLink>
          <NavLink to="/kanban" style={navStyle}>Kanban</NavLink>
          <NavLink to="/ai-tools" style={navStyle}>AI Tools</NavLink>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {user && (
          <span style={{ fontSize: 13, color: '#64748b' }}>{user.email}</span>
        )}
        <button
          onClick={() => { logout(); navigate('/login'); }}
          className="btn btn-ghost"
          style={{ padding: '6px 14px', fontSize: 13 }}
        >
          Logout
        </button>
      </div>
    </nav>
  );
}
