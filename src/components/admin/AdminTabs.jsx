import { NavLink } from 'react-router-dom';

// Barre d'onglets commune aux pages admin (visible en haut de chaque page)
const TABS = [
  { to: '/admin/stats', label: 'Leads & inscriptions' },
  { to: '/admin/traffic', label: 'Trafic du site' },
  { to: '/admin/social', label: 'Facebook & Instagram' },
];

const AdminTabs = () => (
  <nav
    aria-label="Navigation admin"
    style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '0 0 20px', padding: 6, background: '#ebebe6', borderRadius: 12 }}
  >
    {TABS.map((tab) => (
      <NavLink
        key={tab.to}
        to={tab.to}
        className="text-ui-btn"
        style={({ isActive }) => ({
          flex: '1 1 160px',
          textAlign: 'center',
          padding: '10px 14px',
          borderRadius: 9,
          textDecoration: 'none',
          fontWeight: 600,
          color: isActive ? '#fff' : '#333',
          background: isActive ? '#1a56db' : 'transparent',
        })}
      >
        {tab.label}
      </NavLink>
    ))}
  </nav>
);

export default AdminTabs;
