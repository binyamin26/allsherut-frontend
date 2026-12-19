import { useState, useEffect } from 'react';
import { RefreshCw, ExternalLink, Users, UserCheck, Image as ImageIcon, Facebook, Instagram } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import apiService from '../services/api';
import AdminTabs from '../components/admin/AdminTabs';
import { useAdminT } from '../components/admin/adminTexts';
import { StatCard, Section, ErrorBox, AreaChart, DataTable, Label } from '../components/admin/AdminUi';
import '../styles/pages/admin-stats.css';

// Page admin : stats Facebook + Instagram via l'API Meta (lecture seule). Français / hébreu.
const AdminSocialPage = () => {
  const navigate = useNavigate();
  const { t, dir, nf, fmtDay, fmtDate, fmtTime } = useAdminT();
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
      else setError(res.message || t('common.loadError'));
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [reload]); // eslint-disable-line react-hooks/exhaustive-deps

  const fb = data?.facebook;
  const ig = data?.instagram;

  // Courbe quotidienne d'une métrique (28 jours) ; si Meta la refuse on l'indique sans casser la page
  const series = (res, titleKey, tipKey, color) => {
    if (!res) return null;
    const title = t(titleKey);
    if (!res.ok) return <div className="text-ui-small ai-sub-title">{t('common.unavailable', { what: title, why: res.error })}</div>;
    if (!res.series.length) return null;
    const total = res.series.reduce((s, d) => s + d.value, 0);
    return (
      <>
        <div className="ai-sub-title"><Label text={`${title} · ${t('social.last28', { n: nf(total) })}`} tip={t(tipKey)} className="text-ui-small" /></div>
        <AreaChart data={res.series} valueKey="value" color={color} fmtDay={fmtDay} nf={nf} ariaLabel={t('common.chartAria')} />
      </>
    );
  };

  const postCell = (p) => (
    <span key="p" className="ai-cell-text" title={p.text}>{p.text || '—'}</span>
  );
  const openCell = (p) => (
    <a key="o" className="ai-link" href={p.url} target="_blank" rel="noreferrer" aria-label={t('common.open')}><ExternalLink size={16} /></a>
  );
  const head = (cols) => [
    { label: t('social.col.date') },
    { label: t('social.col.post') },
    ...cols.map((c) => ({ label: t(`social.col.${c}`), tip: t(`social.col.${c}.tip`), num: true })),
    { label: '' },
  ];

  return (
    <div className="as-page" dir={dir}>
      <div className="as-wrap">
        <div className="as-head">
          <div>
            <div className="text-ui-title">{t('social.title')}</div>
            <div className="text-ui-sub">
              {t('social.subtitle')}
              {data?.cachedAt ? ` · ${t('common.updated', { time: fmtTime(data.cachedAt) })}` : ''}
            </div>
          </div>
          <div className="as-tools">
            <button className="as-btn text-ui-btn" onClick={() => setReload((r) => r + 1)}><RefreshCw size={14} />{t('common.refresh')}</button>
          </div>
        </div>

        <AdminTabs />

        {error && <ErrorBox>{error}</ErrorBox>}
        {loading && !data && !error && <div className="as-grid as-kpis">{[0, 1, 2].map((i) => <div key={i} className="as-skel" />)}</div>}

        {data && (
          <div style={{ opacity: loading ? 0.6 : 1, transition: 'opacity .15s' }}>
            <Section title="Facebook" aside={<Facebook size={22} color="#1877f2" aria-hidden="true" />}>
              {!fb?.ok ? <ErrorBox>{t('common.unavailable', { what: 'Facebook', why: fb?.error })}</ErrorBox> : (
                <>
                  <div className="ai-kpi-grid">
                    <StatCard hero icon={Users} tone="blue" label={t('social.followers')} tip={t('social.followers.tip')} value={nf(fb.followers)} />
                    <StatCard icon={Facebook} tone="violet" label={t('social.pageName')} tip={t('social.pageName.tip')} value={fb.name} />
                  </div>
                  {series(fb.views, 'social.fbViews', 'social.fbViews.tip', '#1877f2')}
                  {series(fb.follows, 'social.fbFollows', 'social.fbFollows.tip', '#12a150')}
                  <div className="ai-sub-title"><Label text={t('social.fbPosts')} tip={t('social.fbPosts.tip')} className="text-ui-small" /></div>
                  {fb.posts?.ok ? (
                    fb.posts.items.length ? (
                      <DataTable
                        head={head(['reactions', 'shares'])}
                        rows={fb.posts.items.map((p) => [fmtDate(p.at), postCell(p), p.reactions == null ? '—' : nf(p.reactions), nf(p.shares), openCell(p)])}
                      />
                    ) : <div className="text-ui-small">{t('social.noPosts')}</div>
                  ) : <ErrorBox>{t('common.unavailable', { what: t('social.col.post'), why: fb.posts?.error })}</ErrorBox>}
                </>
              )}
            </Section>

            <Section title="Instagram" aside={<Instagram size={22} color="#d6336c" aria-hidden="true" />}>
              {!ig?.ok ? <ErrorBox>{t('common.unavailable', { what: 'Instagram', why: ig?.error })}</ErrorBox> : (
                <>
                  <div className="ai-kpi-grid">
                    <StatCard hero icon={Users} tone="pink" label={t('social.followers')} tip={t('social.followers.tip')} value={nf(ig.followers)} />
                    <StatCard icon={UserCheck} tone="teal" label={t('social.following')} tip={t('social.following.tip')} value={nf(ig.following)} />
                    <StatCard icon={ImageIcon} tone="orange" label={t('social.mediaCount')} tip={t('social.mediaCount.tip')} value={nf(ig.mediaCount)} />
                  </div>
                  {series(ig.reach, 'social.igReach', 'social.igReach.tip', '#d6336c')}
                  {series(ig.followerGrowth, 'social.igFollows', 'social.igFollows.tip', '#12a150')}
                  <div className="ai-sub-title"><Label text={t('social.igPosts')} tip={t('social.igPosts.tip')} className="text-ui-small" /></div>
                  {ig.media?.ok ? (
                    ig.media.items.length ? (
                      <DataTable
                        head={head(['views', 'reach', 'likes', 'comments'])}
                        rows={[...ig.media.items].sort((x, y) => (y.views ?? -1) - (x.views ?? -1)).map((p) => [
                          fmtDate(p.at), postCell(p), nf(p.views), nf(p.reach), nf(p.likes), nf(p.comments), openCell(p),
                        ])}
                      />
                    ) : <div className="text-ui-small">{t('social.noPosts')}</div>
                  ) : <ErrorBox>{t('common.unavailable', { what: t('social.col.post'), why: ig.media?.error })}</ErrorBox>}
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
