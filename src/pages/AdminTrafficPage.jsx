import { useState, useEffect } from 'react';
import { RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import apiService from '../services/api';
import AdminTabs from '../components/admin/AdminTabs';
import '../styles/pages/admin-stats.css';

// Page admin (francais, usage interne) : trafic du site (Google Analytics 4) + Google (Search Console)
const PERIODS = [7, 30, 90];
const nf = (n) => Number(n || 0).toLocaleString('fr-FR');
const pctChange = (cur, prev) => (prev > 0 ? Math.round(((cur - prev) / prev) * 100) : null);
const dur = (s) => (s >= 60 ? `${Math.floor(s / 60)} min ${Math.round(s % 60)} s` : `${Math.round(s)} s`);
const fmtDay = (d) => new Date(`${d}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
const DEVICE = { mobile: 'Mobile', desktop: 'Ordinateur', tablet: 'Tablette' };

const Section = ({ title, children }) => (
  <div className="as-card" style={{ marginTop: 16 }}>
    <div className="text-ui-label" style={{ marginBottom: 12 }}>{title}</div>
    {children}
  </div>
);
const Err = ({ msg }) => <div className="as-error text-ui-body">{msg}</div>;

const Kpi = ({ label, value, cur, prev, days, invert }) => {
  const pct = pctChange(cur, prev);
  const good = pct == null ? null : (invert ? pct <= 0 : pct >= 0);
  return (
    <div className="as-card as-kpi">
      <div className="text-ui-label">{label}</div>
      <div className="text-ui-kpi">{value}</div>
      {pct != null && (
        <span className="text-ui-small" style={{ color: good ? '#0a7d0a' : '#c03030' }}>
          {pct > 0 ? '+' : ''}{pct}% vs {days} jours avant
        </span>
      )}
    </div>
  );
};

// Petit graphique en barres (une barre par jour)
const Bars = ({ data, k, color = '#1a56db' }) => {
  const max = Math.max(1, ...data.map((d) => d[k]));
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 110 }} role="img" aria-label="Évolution par jour">
      {data.map((d) => (
        <div key={d.date} title={`${fmtDay(d.date)} : ${nf(d[k])}`}
          style={{ flex: 1, minWidth: 2, height: `${Math.max(2, (d[k] / max) * 100)}%`, background: color, borderRadius: 2 }} />
      ))}
    </div>
  );
};

const Table = ({ head, rows }) => (
  <div className="as-table-wrap">
    <table className="as-table">
      <thead><tr>{head.map((h) => <th key={h} className="text-ui-label">{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className="text-ui-body">{c}</td>)}</tr>)}</tbody>
    </table>
  </div>
);

const AdminTrafficPage = () => {
  const navigate = useNavigate();
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiService.getAdminTraffic(days, reload > 0).then((res) => {
      if (cancelled) return;
      if (res.success) { setData(res); setError(''); }
      else if (['Forbidden', 'Unauthorized', 'Invalid token'].includes(res.message)) { navigate('/', { replace: true }); return; }
      else setError(res.message || 'Erreur de chargement.');
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [days, reload]); // eslint-disable-line react-hooks/exhaustive-deps

  const a = data?.analytics;
  const g = data?.search;

  return (
    <div className="as-page" dir="ltr">
      <div className="as-wrap">
        <div className="as-head">
          <div>
            <div className="text-ui-title">Trafic du site</div>
            <div className="text-ui-sub">
              Google Analytics et Google Search Console
              {data?.cachedAt ? ` · mis à jour ${new Date(data.cachedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : ''}
            </div>
          </div>
          <div className="as-tools">
            <div className="as-seg" role="group" aria-label="Période">
              {PERIODS.map((p) => (
                <button key={p} className="text-ui-btn" aria-pressed={days === p} onClick={() => setDays(p)}>{p} j</button>
              ))}
            </div>
            <button className="as-btn text-ui-btn" onClick={() => setReload((r) => r + 1)}><RefreshCw size={14} />Actualiser</button>
          </div>
        </div>

        <AdminTabs />

        {error && <Err msg={error} />}
        {loading && !data && !error && <div className="as-grid as-kpis">{[0, 1, 2, 3].map((i) => <div key={i} className="as-skel" />)}</div>}

        {data && (
          <div style={{ opacity: loading ? 0.6 : 1 }}>
            {!a?.ok ? <Err msg={`Google Analytics : ${a?.error}`} /> : (
              <>
                <div className="as-grid as-kpis">
                  <Kpi label="Visiteurs" value={nf(a.totals.users)} cur={a.totals.users} prev={a.previous.users} days={days} />
                  <Kpi label="Visites (sessions)" value={nf(a.totals.sessions)} cur={a.totals.sessions} prev={a.previous.sessions} days={days} />
                  <Kpi label="Pages vues" value={nf(a.totals.views)} cur={a.totals.views} prev={a.previous.views} days={days} />
                  <Kpi label="Durée moyenne d'une visite" value={dur(a.totals.avgSession)} cur={a.totals.avgSession} prev={a.previous.avgSession} days={days} />
                  <Kpi label="Nouveaux visiteurs" value={nf(a.totals.newUsers)} cur={a.totals.newUsers} prev={a.previous.newUsers} days={days} />
                  <Kpi label="Visites engagées" value={`${Math.round(a.totals.engagement * 100)} %`} cur={a.totals.engagement} prev={a.previous.engagement} days={days} />
                </div>

                <Section title="Visiteurs par jour">
                  <Bars data={a.daily} k="users" />
                </Section>

                <Section title="Pages les plus visitées">
                  <Table
                    head={['Page', 'Vues', 'Visiteurs', 'Temps passé (moy.)']}
                    rows={a.pages.map((p) => [p.path, nf(p.views), nf(p.users), dur(p.avgTime)])}
                  />
                </Section>

                <div className="as-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
                  <Section title="D'où viennent les visiteurs">
                    <Table head={['Canal', 'Visites']} rows={a.channels.map((c) => [c.name, nf(c.sessions)])} />
                  </Section>
                  <Section title="Sources détaillées">
                    <Table head={['Source', 'Visites']} rows={a.sources.map((c) => [c.name, nf(c.sessions)])} />
                  </Section>
                  <Section title="Appareils">
                    <Table head={['Appareil', 'Visites']} rows={a.devices.map((c) => [DEVICE[c.name] || c.name, nf(c.sessions)])} />
                  </Section>
                  <Section title="Villes">
                    <Table head={['Ville', 'Visiteurs']} rows={a.cities.map((c) => [c.name, nf(c.users)])} />
                  </Section>
                </div>
              </>
            )}

            <Section title={`Présence sur Google${g?.ok ? ` · du ${fmtDay(g.range.startDate)} au ${fmtDay(g.range.endDate)}` : ''}`}>
              {!g?.ok ? <Err msg={`Search Console : ${g?.error}`} /> : (
                <>
                  <div className="as-grid as-kpis">
                    <div className="as-card as-kpi"><div className="text-ui-label">Clics depuis Google</div><div className="text-ui-kpi">{nf(g.totals.clicks)}</div></div>
                    <div className="as-card as-kpi"><div className="text-ui-label">Impressions</div><div className="text-ui-kpi">{nf(g.totals.impressions)}</div></div>
                    <div className="as-card as-kpi"><div className="text-ui-label">Taux de clic</div><div className="text-ui-kpi">{(g.totals.ctr * 100).toFixed(1)} %</div></div>
                  </div>
                  <div style={{ marginTop: 16 }}>
                    <div className="text-ui-small" style={{ marginBottom: 6 }}>Clics par jour</div>
                    <Bars data={g.daily} k="clicks" color="#0ca30c" />
                  </div>
                  <div style={{ marginTop: 16 }}>
                    <div className="text-ui-small" style={{ marginBottom: 6 }}>Recherches qui amènent des visiteurs</div>
                    <Table head={['Recherche', 'Clics', 'Impressions', 'Position']} rows={g.queries.map((q) => [q.key, nf(q.clicks), nf(q.impressions), q.position])} />
                  </div>
                  <div style={{ marginTop: 16 }}>
                    <div className="text-ui-small" style={{ marginBottom: 6 }}>Pages qui ressortent sur Google</div>
                    <Table head={['Page', 'Clics', 'Impressions', 'Position']} rows={g.pages.map((q) => [q.key.replace('https://allsherut.com', '') || '/', nf(q.clicks), nf(q.impressions), q.position])} />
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

export default AdminTrafficPage;
