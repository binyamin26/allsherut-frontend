import { NavLink } from 'react-router-dom';
import { Users, BarChart3, Share2 } from 'lucide-react';
import { useAdminT } from './adminTexts';
import '../../styles/pages/admin-insights.css';

// Barre d'onglets commune aux pages admin (fr / he)
const AdminTabs = () => {
  const { t } = useAdminT();
  const tabs = [
    { to: '/admin/stats', label: t('tabs.leads'), Icon: Users },
    { to: '/admin/traffic', label: t('tabs.traffic'), Icon: BarChart3 },
    { to: '/admin/social', label: t('tabs.social'), Icon: Share2 },
  ];
  return (
    <nav className="ai-tabs" aria-label={t('tabs.aria')}>
      {tabs.map(({ to, label, Icon }) => (
        <NavLink key={to} to={to} className={({ isActive }) => `ai-tab${isActive ? ' is-active' : ''}`}>
          <Icon size={18} aria-hidden="true" />
          <span className="text-ui-btn">{label}</span>
        </NavLink>
      ))}
    </nav>
  );
};

export default AdminTabs;
