import { useState, useEffect } from 'react';
import { RefreshCw, ExternalLink } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import AdminTabs from '../components/admin/AdminTabs';
import apiService from '../services/api';
import '../styles/pages/admin-stats.css';

// Page admin (francais uniquement, usage interne) : stats Facebook + Instagram via l'API Meta
const nf = (n) => (n == null ? '—' : Number(n).toLocaleString('fr-FR'));
const fmtDate = (at) => new Date(at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

const fmtDay = (d) => new Date(`${d}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

const Series = ({ title, res, color = '#1a56db', sumLabel }) => {
  if (!res) return null;
  if (!res.ok) return <div className="text-ui-small" style={{ marginTop: 12 }}>{title} : indisponible ({res.error})</div>;
  const data = res.series;
  if (!data.length) return null;
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((a, d) => a + d.value, 0);
  return (
    <div style={{ marginTop: 16 }}>
      <div className="text-ui-small" style={{ marginBottom: 6 }}>{title} · 28 derniers jours · total {nf(total)}{sumLabel || ''}</div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 90 }}>
        {data.map((d) => (
          <div key={d.date} title={`${fmtDay(d.date)} : ${nf(d.value)}`}
            style={{ flex: 1, minWidth: 2, height: `${Math.max(2, (d.value / max) * 100)}%`, background: color, borderRadius: 2 }} />
        ))}
      </div>
    </div>
  );
};

const Section = ({ title, children }) => (
  <div className="as-card" style={{ marginTop: 16 }}>
    <div className="text-ui-label" style={{ marginBottom: 12 }}>{title}</div>
    {children}
  </div>
);

const Err = ({ msg }) => <div className="as-error text-ui-body">{msg}</div>;

const Post = ({ p, cols }) => (
  <tr>
    <td className="text-ui-small">{fmtDate(p.at)}</td>
    <td className="text-ui-body" style={{ maxWidth: 360 }}>{p.text || '—'}</td>
    {cols.map((c) => <td key={c.key} className="text-ui-body">{nf(p[c.key])}</td>)}
    <td><a href={p.url} target="_blank" rel="noreferrer" aria-label="Ouvrir"><ExternalLink size={14} /></a></td>
  </tr>
);

const Table = ({ items, cols }) => {
  if (!items?.length) return <div className="text-ui-small">Aucune publication.</div>;
  return (
    <div className="as-table-wrap">
      <table className="as-table">
        <thead>
          <tr>
            <th className="text-ui-label">Date</th>
            <th className="text-ui-label">Publication</th>
            {cols.map((c) => <th key={c.key} className="text-ui-label">{c.label}</th>)}
            <th />
          </tr>
        </thead>
        <tbody>{items.map((p) => <Post key={p.id} p={p} cols={cols} />)}</tbody>
      </table>
    </div>
  );
};

const FB_COLS = [
  { key: 'reactions', label: 'Réactions' },
  { key: 'shares', label: 'Partages' },
];
const IG_COLS = [
  { key: 'views', label: 'Vues' },
  { key: 'reach', label: 'Portée' },
  { key: 'likes', label: 'J’aime' },
  { key: 'comments', label: 'Commentaires' },
];

const AdminSocialPage = () => {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiService.getAdminSocial(reload > 0).then((res) => {
      if (cancelled) return;
      if (res.success) { setData(res); setError(''); }
      else if (['Forbidden', 'Unauthorized', 'Invalid token'].includes(res.message)) { navigate('/', { replace: true }); return; }
      else setError(res.message === 'Forbidden' ? 'Accès réservé à l’admin.' : (res.message || 'Erreur de chargement.'));
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [reload]); // eslint-disable-line react-hooks/exhaustive-deps

  const fb = data?.facebook;
  const ig = data?.instagram;

  return (
    <div className="as-page" dir="ltr">
      <div className="as-wrap">
        <div className="as-head">
          <div>
            <div className="text-ui-title">Réseaux sociaux</div>
            <div className="text-ui-sub">
              Facebook et Instagram
              {data?.cachedAt ? ` · mis à jour ${new Date(data.cachedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : ''}
            </div>
          </div>
          <div className="as-tools">
            <button className="as-btn text-ui-btn" onClick={() => setReload((r) => r + 1)}>
              <RefreshCw size={14} />Actualiser
            </button>
          </div>
        </div>

        <AdminTabs />

        {error && <Err msg={error} />}
        {loading && !data && !error && <div className="as-grid as-kpis">{[0, 1, 2].map((i) => <div key={i} className="as-skel" />)}</div>}

        {data && (
          <div style={{ opacity: loading ? 0.6 : 1 }}>
            <Section title="Facebook">
              {!fb?.ok ? <Err msg={`Facebook : ${fb?.error}`} /> : (
                <>
                  <div className="as-grid as-kpis">
                    <div className="as-card as-kpi"><div className="text-ui-label">Abonnés</div><div className="text-ui-kpi">{nf(fb.followers)}</div></div>
                    <div className="as-card as-kpi"><div className="text-ui-label">Page</div><div className="text-ui-kpi">{fb.name}</div></div>
                  </div>
                  <Series title="Vues de la page par jour" res={fb.views} />
                  <Series title="Nouveaux abonnés par jour" res={fb.follows} color="#0ca30c" />
                  <div style={{ marginTop: 16 }}>
                    {fb.posts?.ok ? <Table items={fb.posts.items} cols={FB_COLS} /> : <Err msg={`Publications : ${fb.posts?.error}`} />}
                  </div>
                </>
              )}
            </Section>

            <Section title="Instagram">
              {!ig?.ok ? <Err msg={`Instagram : ${ig?.error}`} /> : (
                <>
                  <div className="as-grid as-kpis">
                    <div className="as-card as-kpi"><div className="text-ui-label">Abonnés</div><div className="text-ui-kpi">{nf(ig.followers)}</div></div>
                    <div className="as-card as-kpi"><div className="text-ui-label">Abonnements</div><div className="text-ui-kpi">{nf(ig.following)}</div></div>
                    <div className="as-card as-kpi"><div className="text-ui-label">Publications</div><div className="text-ui-kpi">{nf(ig.mediaCount)}</div></div>
                  </div>
                  <Series title="Portée par jour" res={ig.reach} />
                  <Series title="Nouveaux abonnés par jour" res={ig.followerGrowth} color="#0ca30c" />
                  <div className="text-ui-small" style={{ marginTop: 16 }}>Classement de tes publications par vues (les meilleures d&apos;abord)</div>
                  <div style={{ marginTop: 8 }}>
                    {ig.media?.ok ? <Table items={[...ig.media.items].sort((x, y) => (y.views ?? -1) - (x.views ?? -1))} cols={IG_COLS} /> : <Err msg={`Publications : ${ig.media?.error}`} />}
                  </div>
                </>
              )}
            </Section>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminSocialPage;
