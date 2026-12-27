import { useState, useEffect, useMemo } from 'react';
import { ArrowUpRight, ArrowDownRight, Minus, Download, RefreshCw, Phone, MessageCircle } from 'lucide-react';
import AdminTabs from '../components/admin/AdminTabs';
import { Label } from '../components/admin/AdminUi';
import apiService from '../services/api';
import { formatWhatsAppNumber } from '../utils/phoneUtils';
import { useLanguage } from '../context/LanguageContext';
import '../styles/pages/admin-stats.css';

const PERIODS = [7, 30, 90];
const SERIES_CALLS = { key: 'calls', label: 'series.calls', color: 'var(--s1)' };
const SERIES_WA = { key: 'whatsapp', label: 'series.whatsapp', color: 'var(--s2)' };
const SERIES_PROV = { key: 'providers', label: 'series.providers', color: 'var(--s1)' };
const SERIES_CLI = { key: 'clients', label: 'series.clients', color: 'var(--s2)' };
const STATUS = {
  verified: { label: 'status.verified', color: '#0ca30c' },
  pending: { label: 'status.pending', color: '#fab219' },
  rejected: { label: 'status.rejected', color: '#d03b3b' }
};

// Le CRM existe en hébreu et en français : formats de nombres/dates selon la langue du site
// (en/ru : les textes retombent sur l'hébreu, langue de repli du site)
const loc = (lang) => (lang === 'fr' ? 'fr-FR' : 'he-IL');
const nf = (n, lang) => Number(n || 0).toLocaleString(loc(lang));
const sum = (arr, k) => arr.reduce((a, s) => a + s[k], 0);
const fmtDay = (d, lang) => new Date(`${d}T12:00:00`).toLocaleDateString(loc(lang), { day: 'numeric', month: 'short' });
const serviceLabel = (slug, t) =>
  t(`services.${slug}`, String(slug || '—').replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()));

function relTime(at, t, lang) {
  const diff = (Date.now() - new Date(at).getTime()) / 1000;
  if (diff < 60) return t('adminStats.rel.now');
  if (diff < 3600) return t('adminStats.rel.min', { n: Math.floor(diff / 60) });
  if (diff < 86400) return t('adminStats.rel.hour', { n: Math.floor(diff / 3600) });
  if (diff < 86400 * 7) return t('adminStats.rel.day', { n: Math.floor(diff / 86400) });
  return new Date(at).toLocaleDateString(loc(lang), { day: 'numeric', month: 'short', year: 'numeric' });
}

// Graduations "propres" : 0..top en 4 intervalles (ou 2 si très petit)
function niceScale(max) {
  if (max <= 2) return { top: 2, ticks: [0, 1, 2] };
  const raw = max / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * pow).find((s) => s >= raw);
  return { top: step * 4, ticks: [0, 1, 2, 3, 4].map((i) => i * step) };
}

const Delta = ({ cur, prev, days }) => {
  const { t } = useLanguage();
  let dir = 'flat';
  let text = '—';
  if (prev > 0) {
    const pct = Math.round(((cur - prev) / prev) * 100);
    dir = pct > 0 ? 'up' : pct < 0 ? 'down' : 'flat';
    text = `${pct > 0 ? '+' : ''}${pct}%`;
  } else if (cur > 0) {
    dir = 'up';
    text = t('adminStats.delta.new');
  }
  const Icon = dir === 'up' ? ArrowUpRight : dir === 'down' ? ArrowDownRight : Minus;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
      <span className={`text-ui-delta is-${dir}`}><Icon size={14} /><bdi>{text}</bdi></span>
      <span className="text-ui-small">{t('adminStats.delta.vs', { days })}</span>
    </div>
  );
};

const Kpi = ({ label, tip, value, children, hero, onClick }) => (
  <div className={`as-card as-kpi${hero ? ' as-kpi-hero' : ''}${onClick ? ' as-kpi-click' : ''}`}
    {...(onClick ? { role: 'button', tabIndex: 0, onClick, onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } } } : {})}>
    {/* La bulle ne doit pas ouvrir la fenêtre de détail de la carte */}
    <div onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} style={{ alignSelf: 'flex-start' }}>
      <Label text={label} tip={tip} />
    </div>
    <div className={hero ? 'text-ui-hero' : 'text-ui-kpi'}>{value}</div>
    {children}
  </div>
);

const OUTCOME_KEY = { closed: 'closed', not_closed: 'notClosed', no_contact: 'noContact' };
const fmtDateTime = (at, lang) => new Date(at).toLocaleString(loc(lang), { timeZone: 'Asia/Jerusalem', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

// Fenêtre de détail d'une carte : leads, clients uniques, conclusions ou nouveaux prestataires
const KpiDetailModal = ({ kind, days, onClose }) => {
  const { t, currentLanguage: lang } = useLanguage();
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    let cancelled = false;
    apiService.getAdminKpiDetails(kind, days).then((res) => {
      if (cancelled) return;
      if (res.success) setRows(res.rows); else setErr(res.message || t('adminStats.loadError'));
    });
    return () => { cancelled = true; };
  }, [kind, days]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const phone = (p) => (p
    ? <a className="as-link text-ui-cell" dir="ltr" href={phoneHref(p)}>{p}</a>
    : <span className="text-ui-muted">{t('adminStats.leads.notProvided')}</span>);
  const outcome = (o) => (o ? t(`adminStats.detail.outcome.${OUTCOME_KEY[o] || o}`) : <span className="text-ui-muted">{t('adminStats.detail.outcome.pending')}</span>);
  const typeBadge = (r) => (
    <span className="as-badge text-ui-small">
      {r.type === 'call' ? <Phone size={12} /> : <MessageCircle size={12} />}
      {r.type === 'call' ? t('adminStats.leads.typeCall') : t('adminStats.leads.typeWa')}
    </span>
  );

  const H = ({ k }) => <th className="text-ui-head">{t(`adminStats.detail.col.${k}`)}</th>;
  let table = null;
  if (rows && kind === 'unique') {
    table = (
      <table className="as-table"><thead><tr><H k="client" /><H k="leadsCount" /><H k="providers" /><H k="closed" /><H k="last" /></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.phone}>
            <td className="text-ui-cell">{phone(r.phone)}</td>
            <td className="text-ui-cell">{r.leads}</td>
            <td className="text-ui-cell">{r.providers.map((p) => `${p.name || '—'} (${serviceLabel(p.service, t)})`).join(' · ') || '—'}</td>
            <td className="text-ui-cell">{r.closed || '—'}</td>
            <td className="text-ui-cell">{fmtDateTime(r.lastAt, lang)}</td>
          </tr>))}</tbody></table>
    );
  } else if (rows && kind === 'providers') {
    table = (
      <table className="as-table"><thead><tr><H k="provider" /><H k="category" /><H k="phone" /><H k="status" /><H k="signup" /></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.userId}>
            <td className="text-ui-cell">{r.name || '—'}</td>
            <td className="text-ui-cell">{r.service ? serviceLabel(r.service, t) : '—'}</td>
            <td className="text-ui-cell">{phone(r.phone)}</td>
            <td className="text-ui-cell">{STATUS[r.status] ? t(`adminStats.${STATUS[r.status].label}`) : (r.status || '—')}</td>
            <td className="text-ui-cell">{fmtDateTime(r.at, lang)}</td>
          </tr>))}</tbody></table>
    );
  } else if (rows) {
    const closings = kind === 'closings';
    table = (
      <table className="as-table"><thead><tr><H k="date" /><H k="type" /><H k="provider" /><H k="category" /><H k="client" />{closings ? <H k="closedAt" /> : <H k="status" />}</tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.id}>
            <td className="text-ui-cell">{fmtDateTime(r.at, lang)}</td>
            <td className="text-ui-cell">{typeBadge(r)}</td>
            <td className="text-ui-cell">{r.provider || '—'}</td>
            <td className="text-ui-cell">{serviceLabel(r.service, t)}</td>
            <td className="text-ui-cell">{phone(r.clientPhone)}</td>
            <td className="text-ui-cell">{closings ? (r.outcomeAt ? fmtDateTime(r.outcomeAt, lang) : '—') : outcome(r.outcome)}</td>
          </tr>))}</tbody></table>
    );
  }

  return (
    <div className="as-modal-back" onClick={onClose}>
      <div className="as-card as-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="as-card-head">
          <div>
            <div className="text-ui-card-title">{t(`adminStats.detail.title.${kind}`, { days })}</div>
            {rows && <div className="text-ui-small">{t('adminStats.detail.count', { n: nf(rows.length, lang) })}</div>}
          </div>
          <button className="as-btn text-ui-btn" onClick={onClose}>{t('adminStats.detail.close')}</button>
        </div>
        {err && <div className="as-error text-ui-body">{err}</div>}
        {!rows && !err && <div className="text-ui-muted" style={{ padding: 24 }}>{t('adminStats.detail.loading')}</div>}
        {rows && !rows.length && <div className="text-ui-muted" style={{ padding: 24, textAlign: 'center' }}>{t('adminStats.detail.empty')}</div>}
        {rows && rows.length > 0 && <div className="as-table-wrap as-modal-body">{table}</div>}
      </div>
    </div>
  );
};

const Legend = ({ items }) => {
  const { t } = useLanguage();
  return (
  <div className="as-legend">
    {items.map((s) => (
      <span key={s.key} className="as-legend-item text-ui-small">
        <i className="as-dot" style={{ background: s.color }} />{t(`adminStats.${s.label}`)}
      </span>
    ))}
  </div>
  );
};

// Colonnes empilées (SVG-free) avec infobulle au survol
const StackedColumns = ({ data, series, label }) => {
  const { t, currentLanguage: lang } = useLanguage();
  const [hover, setHover] = useState(null);
  const totals = data.map((d) => series.reduce((a, s) => a + d[s.key], 0));
  const { top, ticks } = niceScale(Math.max(0, ...totals));
  const n = data.length;
  const allZero = totals.every((t) => t === 0);
  const tipLeft = hover === null ? 0 : Math.min(Math.max(((hover + 0.5) / n) * 100, 14), 86);

  return (
    <div className="as-chart" dir="ltr" role="img" aria-label={label}>
      <div className="as-yaxis">
        {ticks.map((v) => (
          <span key={v} className="as-ytick text-ui-muted" style={{ bottom: `${(v / top) * 100}%` }}>{nf(v, lang)}</span>
        ))}
      </div>
      <div className="as-plot" onMouseLeave={() => setHover(null)}>
        {ticks.slice(1).map((v) => (
          <div key={v} className="as-gridline" style={{ bottom: `${(v / top) * 100}%` }} />
        ))}
        <div className="as-cols">
          {data.map((d, i) => {
            const active = series.filter((s) => d[s.key] > 0);
            const topKey = active.length ? active[active.length - 1].key : null;
            return (
              <div key={d.date} className={`as-col${hover === i ? ' is-hover' : ''}`}
                onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0}
                aria-label={`${fmtDay(d.date, lang)} : ${series.map((s) => `${d[s.key]} ${t(`adminStats.${s.label}`)}`).join(', ')}`}>
                <div className="as-stack" style={{ height: `${(totals[i] / top) * 100}%` }}>
                  {series.map((s) => d[s.key] > 0 && (
                    <div key={s.key} className={`as-seg-bar${s.key === topKey ? ' top' : ''}`}
                      style={{ background: s.color, height: `${(d[s.key] / totals[i]) * 100}%` }} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        {allZero && <div className="as-empty text-ui-muted">{t('adminStats.chart.empty')}</div>}
        {hover !== null && !allZero && (
          <div className="as-tip" style={{ left: `${tipLeft}%`, top: `calc(${(1 - totals[hover] / top) * 100}% - 8px)` }}>
            <div className="text-ui-tip as-tip-date"><span className="text-ui-tip">{fmtDay(data[hover].date, lang)}</span></div>
            {series.map((s) => (
              <div key={s.key} className="text-ui-tip">
                <span className="text-ui-tip"><i className="as-dot" style={{ background: s.color, marginInlineEnd: 6 }} />{t(`adminStats.${s.label}`)}</span>
                <b className="text-ui-tip">{data[hover][s.key]}</b>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="as-xaxis">
        <span className="text-ui-muted">{fmtDay(data[0].date, lang)}</span>
        <span className="text-ui-muted">{fmtDay(data[Math.floor((n - 1) / 2)].date, lang)}</span>
        <span className="text-ui-muted">{fmtDay(data[n - 1].date, lang)}</span>
      </div>
    </div>
  );
};

const DailyTable = ({ data, series }) => {
  const { t, currentLanguage: lang } = useLanguage();
  return (
  <div className="as-table-wrap" style={{ maxHeight: 220, overflowY: 'auto' }}>
    <table className="as-table" style={{ minWidth: 0 }}>
      <thead><tr><th className="text-ui-head">{t('adminStats.chart.day')}</th>{series.map((s) => <th key={s.key} className="text-ui-head">{t(`adminStats.${s.label}`)}</th>)}</tr></thead>
      <tbody>
        {[...data].reverse().map((d) => (
          <tr key={d.date}>
            <td className="text-ui-cell">{fmtDay(d.date, lang)}</td>
            {series.map((s) => <td key={s.key} className="text-ui-cell">{d[s.key]}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
  );
};

const HBars = ({ rows, empty }) => {
  const { currentLanguage: lang } = useLanguage();
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <div className="text-ui-muted">{empty}</div>;
  return (
    <div className="as-rows">
      {rows.map((r) => (
        <div key={r.key} className="as-row">
          <span className="as-row-name text-ui-body" title={r.name}>{r.name}</span>
          <div className="as-track"><div className="as-fill" style={{ width: `${(r.value / max) * 100}%` }} /></div>
          <span className="as-row-val text-ui-body">{nf(r.value, lang)}</span>
        </div>
      ))}
    </div>
  );
};

const phoneHref = (p) => `tel:${String(p).replace(/[^\d+]/g, '')}`;

function exportCsv(rows, t, lang) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const head = [t('adminStats.csv.date'), t('adminStats.csv.type'), t('adminStats.csv.source'), t('adminStats.csv.provider'), t('adminStats.csv.category'), t('adminStats.csv.clientPhone')];
  const lines = rows.map((r) => [
    new Date(r.at).toLocaleString(loc(lang), { timeZone: 'Asia/Jerusalem' }),
    r.type === 'call' ? t('adminStats.leads.typeCall') : t('adminStats.leads.typeWa'),
    r.source === 'recruitment' ? t('adminStats.csv.recruitment') : t('adminStats.csv.service'),
    r.provider || '', serviceLabel(r.service, t), r.clientPhone || ''
  ].map(esc).join(';'));
  const blob = new Blob(['﻿' + [head.map(esc).join(';'), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `leads-allsherut-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

const LeadsTable = ({ recent }) => {
  const { t, currentLanguage: lang } = useLanguage();
  const [type, setType] = useState('all');
  const [q, setQ] = useState('');
  const [shown, setShown] = useState(15);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return recent.filter((r) =>
      (type === 'all' || r.type === type) &&
      (!needle || [r.provider, r.clientPhone, serviceLabel(r.service, t)].some((v) => String(v || '').toLowerCase().includes(needle)))
    );
  }, [recent, type, q, t]);

  const chips = [['all', t('adminStats.leads.all')], ['call', t('adminStats.series.calls')], ['whatsapp', t('adminStats.series.whatsapp')]];
  return (
    <div className="as-card" style={{ marginTop: 14 }}>
      <div className="as-card-head">
        <div>
          <div><Label text={t('adminStats.leads.title')} tip={t('adminStats.tip.recent')} className="text-ui-card-title" /></div>
          <div className="text-ui-small">{t(rows.length > 1 ? 'adminStats.leads.countMany' : 'adminStats.leads.countOne', { n: nf(rows.length, lang) })}</div>
        </div>
        <div className="as-filters">
          {chips.map(([k, l]) => (
            <button key={k} className="as-chip text-ui-btn" aria-pressed={type === k} onClick={() => { setType(k); setShown(15); }}>{l}</button>
          ))}
          <input className="as-search text-ui-body" placeholder={t('adminStats.leads.search')} value={q}
            onChange={(e) => { setQ(e.target.value); setShown(15); }} aria-label={t('adminStats.leads.searchAria')} />
          <button className="as-btn text-ui-btn" onClick={() => exportCsv(rows, t, lang)} disabled={!rows.length}>
            <Download size={14} />{t('adminStats.leads.export')}
          </button>
        </div>
      </div>
      <div className="as-table-wrap">
        <table className="as-table">
          <thead>
            <tr>
              <th className="text-ui-head">{t('adminStats.leads.colDate')}</th><th className="text-ui-head">{t('adminStats.leads.colType')}</th><th className="text-ui-head">{t('adminStats.leads.colProvider')}</th>
              <th className="text-ui-head">{t('adminStats.leads.colCategory')}</th><th className="text-ui-head">{t('adminStats.leads.colClient')}</th><th className="text-ui-head" />
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, shown).map((r) => (
              <tr key={r.id}>
                <td className="text-ui-cell" title={new Date(r.at).toLocaleString(loc(lang), { timeZone: 'Asia/Jerusalem' })}>{relTime(r.at, t, lang)}</td>
                <td className="text-ui-cell">
                  <span className="as-badge text-ui-small">
                    {r.type === 'call' ? <Phone size={12} /> : <MessageCircle size={12} />}
                    {r.type === 'call' ? t('adminStats.leads.typeCall') : t('adminStats.leads.typeWa')}{r.source === 'recruitment' ? t('adminStats.leads.recruitmentSuffix') : ''}
                  </span>
                </td>
                <td className="text-ui-cell">{r.provider || '—'}</td>
                <td className="text-ui-cell">{serviceLabel(r.service, t)}</td>
                <td className="text-ui-cell">
                  {r.clientPhone ? <a className="as-link text-ui-cell" dir="ltr" href={phoneHref(r.clientPhone)}>{r.clientPhone}</a> : <span className="text-ui-muted">{t('adminStats.leads.notProvided')}</span>}
                </td>
                <td className="text-ui-cell">
                  {r.clientPhone && (
                    <a className="as-link text-ui-small" target="_blank" rel="noopener noreferrer"
                      href={`https://wa.me/${formatWhatsAppNumber(r.clientPhone)}`}>{t('adminStats.leads.remind')}</a>
                  )}
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={6} className="text-ui-muted" style={{ padding: 24, textAlign: 'center' }}>{t('adminStats.leads.noMatch')}</td></tr>}
          </tbody>
        </table>
      </div>
      {rows.length > shown && (
        <div className="as-more"><button className="as-btn text-ui-btn" onClick={() => setShown((s) => s + 25)}>{t('adminStats.leads.more')}</button></div>
      )}
    </div>
  );
};

const AdminStatsPage = () => {
  const { t, currentLanguage: lang } = useLanguage();
  const direction = lang === 'fr' ? 'ltr' : 'rtl';
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [tableView, setTableView] = useState(false);
  const [detail, setDetail] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiService.getAdminStats(days).then((res) => {
      if (cancelled) return;
      if (res.success) { setData(res); setError(''); }
      else setError(res.message === 'Forbidden' ? t('adminStats.forbidden') : (res.message || t('adminStats.loadError')));
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [days, reload]); // eslint-disable-line react-hooks/exhaustive-deps

  const periodLeads = data ? sum(data.daily, 'total') : 0;
  const periodCalls = data ? sum(data.daily, 'calls') : 0;
  const periodWa = data ? sum(data.daily, 'whatsapp') : 0;
  const newProv = data ? sum(data.signups, 'providers') : 0;
  const pct = (v, t) => (t ? Math.round((v / t) * 100) : 0);

  return (
    <div className="as-page" dir={direction}>
      <div className="as-wrap">
        <div className="as-head">
          <div>
            <div className="text-ui-title">{t('adminStats.title')}</div>
            <div className="text-ui-sub">{t('adminStats.subtitle')}</div>
          </div>
          <div className="as-tools">
            <div className="as-seg" role="group" aria-label={t('adminStats.period')}>
              {PERIODS.map((p) => (
                <button key={p} className="text-ui-btn" aria-pressed={days === p} onClick={() => setDays(p)}>{t('adminStats.daysN', { n: p })}</button>
              ))}
            </div>
            <button className="as-btn text-ui-btn" onClick={() => setReload((r) => r + 1)} aria-label={t('adminStats.refresh')}>
              <RefreshCw size={14} />{t('adminStats.refresh')}
            </button>
          </div>
        </div>

        <AdminTabs />

        {error && <div className="as-error text-ui-body">{error}</div>}

        {loading && !data && !error && (
          <div className="as-grid as-kpis">{[0, 1, 2, 3].map((i) => <div key={i} className="as-skel" />)}</div>
        )}

        {data && !error && (
          <div style={{ opacity: loading ? 0.6 : 1, transition: 'opacity .15s' }}>
            <div className="as-grid as-kpis">
              <Kpi hero onClick={() => setDetail('leads')} tip={t('adminStats.tip.leads')} label={t('adminStats.kpi.leads', { days })} value={nf(periodLeads, lang)}>
                <Delta cur={periodLeads} prev={data.previous.leads} days={days} />
              </Kpi>
              <Kpi onClick={() => setDetail('unique')} tip={t('adminStats.tip.unique')} label={t('adminStats.kpi.unique')} value={nf(data.uniqueClients, lang)}>
                <span className="text-ui-small">{t('adminStats.kpi.uniqueSub')}</span>
              </Kpi>
              {data.closings && (
                <Kpi onClick={() => setDetail('closings')} tip={t('adminStats.tip.closings')} label={t('adminStats.kpi.closings')} value={nf(data.closings.closed, lang)}>
                  <Delta cur={data.closings.closed} prev={data.previous.closed || 0} days={days} />
                  <span className="text-ui-small">
                    {data.closings.reported > 0
                      ? t('adminStats.kpi.closingsSub', { n: nf(data.closings.reported, lang) })
                      : t('adminStats.kpi.closingsNone')}
                  </span>
                </Kpi>
              )}
              <Kpi onClick={() => setDetail('providers')} tip={t('adminStats.tip.newProviders')} label={t('adminStats.kpi.newProviders')} value={nf(newProv, lang)}>
                <Delta cur={newProv} prev={data.previous.providers} days={days} />
              </Kpi>
            </div>

            <div className="as-grid as-two">
              <div className="as-card">
                <div className="as-card-head">
                  <div>
                    <div><Label text={t('adminStats.daily.title')} tip={t('adminStats.tip.daily')} className="text-ui-card-title" /></div>
                    <div className="text-ui-small">{t('adminStats.daily.sub')}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
                    <Legend items={[SERIES_CALLS, SERIES_WA]} />
                    <button className="as-btn text-ui-btn" onClick={() => setTableView((v) => !v)}>
                      {tableView ? t('adminStats.daily.viewChart') : t('adminStats.daily.viewTable')}
                    </button>
                  </div>
                </div>
                {tableView
                  ? <DailyTable data={data.daily} series={[SERIES_CALLS, SERIES_WA]} />
                  : <StackedColumns data={data.daily} series={[SERIES_CALLS, SERIES_WA]} label={t('adminStats.daily.aria', { days })} />}
              </div>

              <div className="as-card">
                <div><Label text={t('adminStats.split.title')} tip={t('adminStats.tip.split')} className="text-ui-card-title" /></div>
                <div className="text-ui-small" style={{ marginBottom: 14 }}>{t('adminStats.split.over', { days })}</div>
                <div className="as-segbar" aria-hidden="true">
                  <span style={{ width: `${pct(periodCalls, periodLeads)}%`, background: 'var(--s1)' }} />
                  <span style={{ width: `${pct(periodWa, periodLeads)}%`, background: 'var(--s2)' }} />
                </div>
                <div className="as-stat-list">
                  <div className="as-stat-line"><span className="text-ui-body"><i className="as-dot" style={{ background: 'var(--s1)', marginInlineEnd: 8 }} />{t('adminStats.series.calls')}</span><b className="text-ui-body">{nf(periodCalls, lang)} · {pct(periodCalls, periodLeads)}%</b></div>
                  <div className="as-stat-line"><span className="text-ui-body"><i className="as-dot" style={{ background: 'var(--s2)', marginInlineEnd: 8 }} />{t('adminStats.series.whatsapp')}</span><b className="text-ui-body">{nf(periodWa, lang)} · {pct(periodWa, periodLeads)}%</b></div>
                  <div className="as-stat-line"><span className="text-ui-small">{t('adminStats.split.today')}</span><b className="text-ui-body">{nf(data.totals.today, lang)}</b></div>
                  <div className="as-stat-line"><span className="text-ui-small">{t('adminStats.split.last7')}</span><b className="text-ui-body">{nf(data.totals.last7, lang)}</b></div>
                  <div className="as-stat-line"><span className="text-ui-small">{t('adminStats.split.last30')}</span><b className="text-ui-body">{nf(data.totals.last30, lang)}</b></div>
                  <div className="as-stat-line"><span className="text-ui-small">{t('adminStats.split.allTime')}</span><b className="text-ui-body">{nf(data.totals.allTime, lang)}</b></div>
                  <div className="as-stat-line"><span className="text-ui-small">{t('adminStats.split.withPhone')}</span><b className="text-ui-body">{nf(data.totals.withPhone, lang)} · {pct(data.totals.withPhone, data.totals.allTime)}%</b></div>
                </div>
              </div>
            </div>

            <div className="as-grid as-two-eq">
              <div className="as-card">
                <div><Label text={t('adminStats.cat.title')} tip={t('adminStats.tip.cat')} className="text-ui-card-title" /></div>
                <div className="text-ui-small" style={{ marginBottom: 14 }}>{t('adminStats.cat.sub', { days })}</div>
                <HBars empty={t('adminStats.noLeads')}
                  rows={data.byService.map((r) => ({ key: r.service, name: serviceLabel(r.service, t), value: r.clicks }))} />
              </div>
              <div className="as-card">
                <div><Label text={t('adminStats.top.title')} tip={t('adminStats.tip.top')} className="text-ui-card-title" /></div>
                <div className="text-ui-small" style={{ marginBottom: 6 }}>{t('adminStats.cat.sub', { days })}</div>
                {data.topProviders.length === 0 && <div className="text-ui-muted">{t('adminStats.noLeads')}</div>}
                {data.topProviders.map((r, i) => (
                  <div key={r.id} className="as-rank">
                    <span className="as-rank-n text-ui-small">{i + 1}</span>
                    <div>
                      <div className="text-ui-body">{r.name}</div>
                      <div className="text-ui-muted">{serviceLabel(r.service, t)}</div>
                    </div>
                    <b className="text-ui-body">{nf(r.clicks, lang)}</b>
                  </div>
                ))}
              </div>
            </div>

            <div className="as-grid as-two">
              <div className="as-card">
                <div className="as-card-head">
                  <div>
                    <div><Label text={t('adminStats.signups.title')} tip={t('adminStats.tip.signups')} className="text-ui-card-title" /></div>
                    <div className="text-ui-small">{t('adminStats.signups.sub', { days })}</div>
                  </div>
                  <Legend items={[SERIES_PROV, SERIES_CLI]} />
                </div>
                <StackedColumns data={data.signups} series={[SERIES_PROV, SERIES_CLI]} label={t('adminStats.signups.aria', { days })} />
              </div>
              <div className="as-card">
                <div><Label text={t('adminStats.providers.title')} tip={t('adminStats.tip.providers')} className="text-ui-card-title" /></div>
                <div className="text-ui-small">{t('adminStats.providers.sub', { providers: nf(data.users.providers, lang), users: nf(data.users.total, lang) })}</div>
                <div className="as-stat-list">
                  {data.providerStatus.map((s) => (
                    <div key={s.status} className="as-stat-line">
                      <span className="text-ui-body"><i className="as-dot" style={{ background: (STATUS[s.status] || {}).color || 'var(--ink-3)', marginInlineEnd: 8 }} />{STATUS[s.status] ? t(`adminStats.${STATUS[s.status].label}`) : s.status}</span>
                      <b className="text-ui-body">{nf(s.n, lang)}</b>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <LeadsTable recent={data.recent} />
          </div>
        )}
        {detail && <KpiDetailModal kind={detail} days={days} onClose={() => setDetail(null)} />}
      </div>
    </div>
  );
};

export default AdminStatsPage;
