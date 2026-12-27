import { useState, useEffect } from 'react';
import { RefreshCw, Users, MousePointerClick, Eye, Clock, UserPlus, Activity, Search, Percent } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import apiService from '../services/api';
import AdminTabs from '../components/admin/AdminTabs';
import AdminOpportunities from '../components/admin/AdminOpportunities';
import { useAdminT } from '../components/admin/adminTexts';
import { StatCard, Section, ErrorBox, AreaChart, BarList, DataTable, Label } from '../components/admin/AdminUi';
import '../styles/pages/admin-stats.css';

// Page admin : trafic du site (Google Analytics 4) + présence Google (Search Console). Français / hébreu.
const PERIODS = [7, 30, 90];
const pctChange = (cur, prev) => (prev > 0 ? Math.round(((cur - prev) / prev) * 100) : null);

const AdminTrafficPage = () => {
  const navigate = useNavigate();
  const { t, dir, nf, fmtDay, fmtTime, dur, channel, device } = useAdminT();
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
      else setError(res.message || t('common.loadError'));
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [days, reload]); // eslint-disable-line react-hooks/exhaustive-deps

  const a = data?.analytics;
  const g = data?.search;
  const vs = t('common.vsPrev', { n: days });
  const card = (key, Icon, tone, cur, prev, fmt = nf, hero) => (
    <StatCard hero={hero} icon={Icon} tone={tone} label={t(`traffic.${key}`)} tip={t(`traffic.${key}.tip`)}
      value={fmt(cur)} delta={pctChange(cur, prev)} deltaLabel={vs} />
  );

  return (
    <div className="as-page" dir={dir}>
      <div className="as-wrap">
        <div className="as-head">
          <div>
            <div className="text-ui-title">{t('traffic.title')}</div>
            <div className="text-ui-sub">
              {t('traffic.subtitle')}
              {data?.cachedAt ? ` · ${t('common.updated', { time: fmtTime(data.cachedAt) })}` : ''}
            </div>
          </div>
          <div className="as-tools">
            <div className="as-seg" role="group" aria-label={t('common.period')}>
              {PERIODS.map((p) => (
                <button key={p} className="text-ui-btn" aria-pressed={days === p} onClick={() => setDays(p)}>{t('common.daysShort', { n: p })}</button>
              ))}
            </div>
            <button className="as-btn text-ui-btn" onClick={() => setReload((r) => r + 1)}><RefreshCw size={14} />{t('common.refresh')}</button>
          </div>
        </div>

        <AdminTabs />

        {error && <ErrorBox>{error}</ErrorBox>}
        {loading && !data && !error && <div className="as-grid as-kpis">{[0, 1, 2, 3].map((i) => <div key={i} className="as-skel" />)}</div>}

        {data && (
          <div style={{ opacity: loading ? 0.6 : 1, transition: 'opacity .15s' }}>
            {!a?.ok ? <ErrorBox>{t('common.unavailable', { what: 'Google Analytics', why: a?.error })}</ErrorBox> : (
              <>
                <div className="ai-kpi-grid">
                  {card('users', Users, 'blue', a.totals.users, a.previous.users, nf, true)}
                  {card('sessions', MousePointerClick, 'violet', a.totals.sessions, a.previous.sessions)}
                  {card('views', Eye, 'teal', a.totals.views, a.previous.views)}
                  {card('avgSession', Clock, 'orange', a.totals.avgSession, a.previous.avgSession, dur)}
                  {card('newUsers', UserPlus, 'green', a.totals.newUsers, a.previous.newUsers)}
                  {card('engagement', Activity, 'pink', a.totals.engagement, a.previous.engagement, (v) => `${Math.round(v * 100)} %`)}
                </div>

                <Section title={t('traffic.daily')} tip={t('traffic.daily.tip')}>
                  <AreaChart data={a.daily} valueKey="users" fmtDay={fmtDay} nf={nf} ariaLabel={t('common.chartAria')} />
                </Section>

                <Section title={t('traffic.pages')} tip={t('traffic.pages.tip')}>
                  <DataTable
                    head={[
                      { label: t('traffic.col.page'), tip: t('traffic.col.page.tip') },
                      { label: t('traffic.col.views'), tip: t('traffic.col.views.tip'), num: true },
                      { label: t('traffic.col.visitors'), tip: t('traffic.col.visitors.tip'), num: true },
                      { label: t('traffic.col.time'), tip: t('traffic.col.time.tip'), num: true },
                    ]}
                    rows={a.pages.map((p) => [<span key="p" className="ai-cell-text" dir="ltr" title={p.path}>{p.path}</span>, nf(p.views), nf(p.users), dur(p.avgTime)])}
                  />
                </Section>

                <div className="ai-two-col">
                  <Section title={t('traffic.channels')} tip={t('traffic.channels.tip')}>
                    <BarList nf={nf} rows={a.channels.map((c) => ({ name: channel(c.name), value: c.sessions }))} />
                  </Section>
                  <Section title={t('traffic.sources')} tip={t('traffic.sources.tip')}>
                    <BarList nf={nf} color="#7a4fd6" rows={a.sources.map((c) => ({ name: c.name, value: c.sessions }))} />
                  </Section>
                  <Section title={t('traffic.devices')} tip={t('traffic.devices.tip')}>
                    <BarList nf={nf} color="#eb6834" rows={a.devices.map((c) => ({ name: device(c.name), value: c.sessions }))} />
                  </Section>
                  <Section title={t('traffic.cities')} tip={t('traffic.cities.tip')}>
                    <BarList nf={nf} color="#12a150" rows={a.cities.map((c) => ({ name: c.name, value: c.users }))} />
                  </Section>
                </div>
              </>
            )}

            {g?.ok && data.providers?.ok && <AdminOpportunities pages={g.servicePages || []} counts={data.providers.counts} />}

            <Section
              title={`${t('traffic.google')}${g?.ok ? ` · ${t('traffic.range', { a: fmtDay(g.range.startDate), b: fmtDay(g.range.endDate) })}` : ''}`}
              tip={t('traffic.google.tip')}
            >
              {!g?.ok ? <ErrorBox>{t('common.unavailable', { what: 'Search Console', why: g?.error })}</ErrorBox> : (
                <>
                  <div className="ai-kpi-grid">
                    <StatCard icon={MousePointerClick} tone="green" label={t('traffic.gClicks')} tip={t('traffic.gClicks.tip')} value={nf(g.totals.clicks)} />
                    <StatCard icon={Search} tone="blue" label={t('traffic.gImpr')} tip={t('traffic.gImpr.tip')} value={nf(g.totals.impressions)} />
                    <StatCard icon={Percent} tone="orange" label={t('traffic.gCtr')} tip={t('traffic.gCtr.tip')} value={`${(g.totals.ctr * 100).toFixed(1)} %`} />
                  </div>
                  <div className="ai-sub-title"><Label text={t('traffic.gDaily')} tip={t('traffic.gClicks.tip')} className="text-ui-small" /></div>
                  <AreaChart data={g.daily} valueKey="clicks" color="#12a150" fmtDay={fmtDay} nf={nf} ariaLabel={t('common.chartAria')} />
                  <div className="ai-sub-title"><Label text={t('traffic.gQueries')} tip={t('traffic.gQueries.tip')} className="text-ui-small" /></div>
                  <DataTable
                    head={[
                      { label: t('traffic.col.search') },
                      { label: t('traffic.col.clicks'), tip: t('traffic.col.clicks.tip'), num: true },
                      { label: t('traffic.col.impr'), tip: t('traffic.col.impr.tip'), num: true },
                      { label: t('traffic.col.pos'), tip: t('traffic.col.pos.tip'), num: true },
                    ]}
                    rows={g.queries.map((q) => [<span key="q" className="ai-cell-text" title={q.key}>{q.key}</span>, nf(q.clicks), nf(q.impressions), q.position])}
                  />
                  <div className="ai-sub-title"><Label text={t('traffic.gPages')} tip={t('traffic.gPages.tip')} className="text-ui-small" /></div>
                  <DataTable
                    head={[
                      { label: t('traffic.col.page'), tip: t('traffic.col.page.tip') },
                      { label: t('traffic.col.clicks'), tip: t('traffic.col.clicks.tip'), num: true },
                      { label: t('traffic.col.impr'), tip: t('traffic.col.impr.tip'), num: true },
                      { label: t('traffic.col.pos'), tip: t('traffic.col.pos.tip'), num: true },
                    ]}
                    rows={g.pages.map((q) => [<span key="q" className="ai-cell-text" dir="ltr" title={q.key}>{q.key.replace('https://allsherut.com', '') || '/'}</span>, nf(q.clicks), nf(q.impressions), q.position])}
                  />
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
