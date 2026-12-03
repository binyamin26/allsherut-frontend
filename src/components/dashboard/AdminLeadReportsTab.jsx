import { useState, useEffect, useCallback } from 'react';
import { ClipboardCheck, AlertTriangle, TrendingUp, Inbox, MessageCircle, Phone, RefreshCw, Loader2, Check } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import AdminReviewLinks from './AdminReviewLinks';
import AdminLeadsByProvider from './AdminLeadsByProvider';
import AdminCallbacks from './AdminCallbacks';
import '../../styles/pages/admin-leads.css';

// Vue admin : comptes rendus des leads, prestataire par prestataire.
// NB : toutes les classes de texte contiennent « text- » pour échapper à la règle
// font-size !important du widget d'accessibilité (voir AccessibilityWidget.jsx).

const LOCALES = { he: 'he-IL', en: 'en-GB', fr: 'fr-FR', ru: 'ru-RU' };

// 05x-xxxxxxx -> 9725xxxxxxxx (format wa.me)
const toWhatsappNumber = (phone) => {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('972')) return digits;
  if (digits.startsWith('0')) return `972${digits.slice(1)}`;
  return digits;
};

const AdminLeadReportsTab = ({ apiCall }) => {
  const { t, currentLanguage } = useLanguage();
  const locale = LOCALES[currentLanguage] || 'he-IL';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState('overdue'); // all | overdue | ok

  // Raisons des leads non aboutis (notées par l'admin après avoir rappelé le client)
  const [view, setView] = useState('providers'); // providers | reasons | links | leads | callbacks
  const [leads, setLeads] = useState(null);
  const [leadsError, setLeadsError] = useState(false);
  const [reasonFilter, setReasonFilter] = useState('todo'); // todo | done | all
  const [drafts, setDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [saveErrorId, setSaveErrorId] = useState(null);
  const [justSaved, setJustSaved] = useState({}); // reste affiché dans « À renseigner » jusqu'à l'actualisation

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const res = await apiCall('/admin-stats/lead-reports', 'GET');
      if (res?.success) setData(res);
      else setError(true);
    } catch (e) {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [apiCall]);

  const loadLeads = useCallback(async () => {
    setLeadsError(false);
    try {
      const res = await apiCall('/admin-stats/failed-leads', 'GET');
      if (res?.success) { setLeads(res.leads || []); setJustSaved({}); }
      else setLeadsError(true);
    } catch (e) {
      setLeadsError(true);
    }
  }, [apiCall]);

  useEffect(() => { load(); loadLeads(); }, [load, loadLeads]);

  const saveReason = async (lead) => {
    const text = (drafts[lead.id] ?? lead.adminReason ?? '').trim();
    setSavingId(lead.id);
    setSaveErrorId(null);
    try {
      const res = await apiCall(`/admin-stats/leads/${lead.id}/reason`, 'PATCH', { reason: text });
      if (!res?.success) throw new Error('save failed');
      setLeads(prev => prev.map(l => (l.id === lead.id ? { ...l, adminReason: res.adminReason, adminReasonAt: res.adminReasonAt } : l)));
      setDrafts(prev => { const n = { ...prev }; delete n[lead.id]; return n; });
      setJustSaved(prev => ({ ...prev, [lead.id]: true }));
    } catch (e) {
      setSaveErrorId(lead.id);
    } finally {
      setSavingId(null);
    }
  };

  const fmtDate = (iso, withTime = false) => new Date(iso).toLocaleString(locale, {
    day: '2-digit', month: '2-digit', year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
    timeZone: 'Asia/Jerusalem'
  });

  const providers = data?.providers || [];
  const summary = data?.summary;
  const counts = {
    all: providers.length,
    overdue: providers.filter(p => p.overdue > 0).length,
    ok: providers.filter(p => p.pending === 0).length
  };
  const visible = providers.filter(p => filter === 'all' ? true : filter === 'overdue' ? p.overdue > 0 : p.pending === 0);

  // Message de relance envoyé au prestataire (toujours en hébreu : ce sont des prestataires israéliens)
  const reminderLink = (p) => {
    const msg = `שלום ${p.name || ''}, יש לך ${p.pending} פניות מ-AllSherut שעדיין לא דיווחת עליהן. אנא היכנס/י לאזור האישי (לשונית "פניות מ-AllSherut") וסמן/י מה קרה עם כל פנייה. זה תנאי להמשך קבלת פניות. תודה!`;
    return `https://wa.me/${toWhatsappNumber(p.phone)}?text=${encodeURIComponent(msg)}`;
  };

  const allLeads = leads || [];
  const todoCount = allLeads.filter(l => !l.adminReason).length;
  const reasonCounts = { todo: todoCount, done: allLeads.length - todoCount, all: allLeads.length };
  const visibleLeads = allLeads.filter(l => (
    reasonFilter === 'all' ? true
      : reasonFilter === 'todo' ? (!l.adminReason || justSaved[l.id])
      : !!l.adminReason
  ));

  const rateTone = (rate) => (rate >= 80 ? 'good' : rate >= 50 ? 'mid' : 'low');

  return (
    <div className="ad-wrap">
      <div className="ad-head">
        <div>
          <h3 className="ad-text-title">{t('adminLeads.title')}</h3>
          {data?.since && (
            <p className="ad-text-since">{t('adminLeads.since', { date: fmtDate(data.since.replace(' ', 'T') + '+02:00') })}</p>
          )}
        </div>
        <button type="button" className="ad-text-refresh" onClick={() => { load(); loadLeads(); }} disabled={loading}>
          <RefreshCw size={15} className={loading ? 'ad-spin' : ''} /> {t('adminLeads.refresh')}
        </button>
      </div>

      {error && <p className="ad-text-error">{t('adminLeads.loadError')}</p>}

      <div className="ad-filters" role="tablist">
        <button type="button" role="tab" aria-selected={view === 'providers'}
          className={`ad-text-chip ${view === 'providers' ? 'is-active' : ''}`} onClick={() => setView('providers')}>
          {t('adminLeads.viewProviders')}
        </button>
        <button type="button" role="tab" aria-selected={view === 'reasons'}
          className={`ad-text-chip ${view === 'reasons' ? 'is-active' : ''} ${todoCount > 0 ? 'is-alert' : ''}`} onClick={() => setView('reasons')}>
          {t('adminLeads.viewReasons')} <span className="ad-text-chip-count">{todoCount}</span>
        </button>
        <button type="button" role="tab" aria-selected={view === 'links'}
          className={`ad-text-chip ${view === 'links' ? 'is-active' : ''}`} onClick={() => setView('links')}>
          {t('adminLeads.viewLinks')}
        </button>
        <button type="button" role="tab" aria-selected={view === 'leads'}
          className={`ad-text-chip ${view === 'leads' ? 'is-active' : ''}`} onClick={() => setView('leads')}>
          {t('adminLeads.viewLeads')}
        </button>
        <button type="button" role="tab" aria-selected={view === 'callbacks'}
          className={`ad-text-chip ${view === 'callbacks' ? 'is-active' : ''}`} onClick={() => setView('callbacks')}>
          {t('adminLeads.viewCallbacks')}
        </button>
      </div>

      {view === 'links' && <AdminReviewLinks apiCall={apiCall} />}
      {view === 'leads' && <AdminLeadsByProvider apiCall={apiCall} />}
      {view === 'callbacks' && <AdminCallbacks apiCall={apiCall} />}

      {view === 'reasons' && (
        <div className="ad-reasons">
          <p className="ad-text-since">{t('adminLeads.reasonsIntro')}</p>
          <div className="ad-filters" role="tablist">
            {[['todo', 'reasonTodo'], ['done', 'reasonDone'], ['all', 'filterAll']].map(([key, label]) => (
              <button key={key} type="button" role="tab" aria-selected={reasonFilter === key}
                className={`ad-text-chip ${reasonFilter === key ? 'is-active' : ''}`} onClick={() => setReasonFilter(key)}>
                {t(`adminLeads.${label}`)} <span className="ad-text-chip-count">{reasonCounts[key]}</span>
              </button>
            ))}
          </div>

          {leadsError && <p className="ad-text-error">{t('adminLeads.loadError')}</p>}
          {!leads && !leadsError ? (
            <div className="ad-loading"><Loader2 size={28} className="ad-spin" /></div>
          ) : visibleLeads.length === 0 && !leadsError ? (
            <div className="ad-empty">
              <p className="ad-text-empty-desc">{t('adminLeads.reasonsEmpty')}</p>
            </div>
          ) : (
            <div className="ad-list">
              {visibleLeads.map(l => {
                const draft = drafts[l.id];
                const value = draft ?? l.adminReason ?? '';
                const dirty = draft !== undefined && draft.trim() !== (l.adminReason || '');
                return (
                  <article key={l.id} className={`ad-card ${l.adminReason ? '' : 'is-overdue'}`}>
                    <div className="ad-card-top">
                      <div className="ad-card-who">
                        <span className="ad-text-name">{l.providerName || `#${l.providerId}`}</span>
                        <span className="ad-text-service">{t(`services.${l.service}`, l.service)} · #{l.providerId}</span>
                      </div>
                      <span className={`ad-text-rate ${l.outcome === 'not_closed' ? 'ad-rate-mid' : 'ad-rate-low'}`}>
                        {l.outcome === 'not_closed' ? t('adminLeads.notClosed') : t('adminLeads.noContact')}
                      </span>
                    </div>

                    <div className="ad-lead-meta">
                      <span className="ad-text-last">{fmtDate(l.outcomeAt || l.clickedAt, true)}</span>
                      {l.clientPhone ? (
                        <a className="ad-text-btn ad-btn-call" href={`tel:${l.clientPhone}`} dir="ltr">
                          <Phone size={14} /> {t('adminLeads.callClient')} · {l.clientPhone}
                        </a>
                      ) : (
                        <span className="ad-text-last">{t('adminLeads.noClientPhone')}</span>
                      )}
                    </div>

                    {l.providerNote && (
                      <p className="ad-text-note"><b>{t('adminLeads.providerNote')} :</b> {l.providerNote}</p>
                    )}

                    <label className="ad-text-label" htmlFor={`ad-reason-${l.id}`}>{t('adminLeads.reasonLabel')}</label>
                    <textarea
                      id={`ad-reason-${l.id}`}
                      className="ad-text-textarea"
                      rows={2}
                      maxLength={500}
                      value={value}
                      placeholder={t('adminLeads.reasonPlaceholder')}
                      onChange={(e) => setDrafts(prev => ({ ...prev, [l.id]: e.target.value }))}
                    />
                    <div className="ad-card-foot">
                      <span className="ad-text-last">
                        {saveErrorId === l.id
                          ? <span className="ad-text-error">{t('adminLeads.saveError')}</span>
                          : l.adminReason && !dirty
                            ? <span className="ad-text-saved"><Check size={14} /> {t('adminLeads.saved')}{l.adminReasonAt ? ` · ${fmtDate(l.adminReasonAt, true)}` : ''}</span>
                            : null}
                      </span>
                      <button
                        type="button"
                        className="ad-text-btn ad-btn-wa"
                        onClick={() => saveReason(l)}
                        disabled={savingId === l.id || !dirty}
                      >
                        {savingId === l.id ? <Loader2 size={14} className="ad-spin" /> : <Check size={14} />} {t('adminLeads.save')}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {view === 'providers' && summary && (
        <section className="ad-kpis">
          <div className="ad-kpi ad-kpi-blue">
            <span className="ad-kpi-icon"><Inbox size={20} /></span>
            <span className="ad-text-kpi-num">{summary.total}</span>
            <span className="ad-text-kpi-label">{t('adminLeads.kpiLeads')}</span>
          </div>
          <div className="ad-kpi ad-kpi-green">
            <span className="ad-kpi-icon"><ClipboardCheck size={20} /></span>
            <span className="ad-text-kpi-num">{summary.reportRate}%</span>
            <span className="ad-text-kpi-label">{t('adminLeads.kpiRate')}</span>
          </div>
          <div className={`ad-kpi ${summary.overdue > 0 ? 'ad-kpi-red' : 'ad-kpi-slate'}`}>
            <span className="ad-kpi-icon"><AlertTriangle size={20} /></span>
            <span className="ad-text-kpi-num">{summary.overdue}</span>
            <span className="ad-text-kpi-label">{t('adminLeads.kpiOverdue')}</span>
          </div>
          <div className="ad-kpi ad-kpi-violet">
            <span className="ad-kpi-icon"><TrendingUp size={20} /></span>
            <span className="ad-text-kpi-num">{summary.closeRate === null ? '—' : `${summary.closeRate}%`}</span>
            <span className="ad-text-kpi-label">{t('adminLeads.kpiClose')}</span>
          </div>
        </section>
      )}

      {view === 'providers' && (<>
      <div className="ad-filters" role="tablist">
        {[['overdue', 'filterOverdue'], ['ok', 'filterOk'], ['all', 'filterAll']].map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={filter === key}
            className={`ad-text-chip ${filter === key ? 'is-active' : ''} ${key === 'overdue' && counts.overdue > 0 ? 'is-alert' : ''}`}
            onClick={() => setFilter(key)}
          >
            {t(`adminLeads.${label}`)} <span className="ad-text-chip-count">{counts[key]}</span>
          </button>
        ))}
      </div>

      {loading && !data ? (
        <div className="ad-loading"><Loader2 size={28} className="ad-spin" /></div>
      ) : providers.length === 0 ? (
        <div className="ad-empty">
          <div className="ad-empty-icon"><Inbox size={32} /></div>
          <h4 className="ad-text-empty-title">{t('adminLeads.empty')}</h4>
          <p className="ad-text-empty-desc">{t('adminLeads.emptyDesc')}</p>
        </div>
      ) : visible.length === 0 ? (
        <div className="ad-empty">
          <p className="ad-text-empty-desc">{t('adminLeads.emptyFilter')}</p>
        </div>
      ) : (
        <div className="ad-list">
          {visible.map(p => (
            <article key={p.id} className={`ad-card ${p.overdue > 0 ? 'is-overdue' : ''}`}>
              <div className="ad-card-top">
                <div className="ad-card-who">
                  <span className="ad-text-name">{p.name || `#${p.id}`}</span>
                  <span className="ad-text-service">{t(`services.${p.service}`, p.service)} · #{p.id}</span>
                </div>
                <span className={`ad-text-rate ad-rate-${rateTone(p.reportRate)}`}>{t('adminLeads.reportRate', { rate: p.reportRate })}</span>
              </div>

              <div className="ad-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p.reportRate}>
                <span className={`ad-bar-fill ad-bar-${rateTone(p.reportRate)}`} style={{ width: `${p.reportRate}%` }} />
              </div>

              <div className="ad-nums">
                <div className="ad-num"><span className="ad-text-num">{p.total}</span><span className="ad-text-num-label">{t('adminLeads.total')}</span></div>
                <div className="ad-num ad-num-pending"><span className="ad-text-num">{p.pending}</span><span className="ad-text-num-label">{t('adminLeads.pending')}</span></div>
                <div className={`ad-num ${p.overdue > 0 ? 'ad-num-overdue' : ''}`}><span className="ad-text-num">{p.overdue}</span><span className="ad-text-num-label">{t('adminLeads.overdue')}</span></div>
                <div className="ad-num ad-num-closed"><span className="ad-text-num">{p.closed}</span><span className="ad-text-num-label">{t('adminLeads.closed')}</span></div>
                <div className="ad-num ad-num-notclosed"><span className="ad-text-num">{p.notClosed}</span><span className="ad-text-num-label">{t('adminLeads.notClosed')}</span></div>
                <div className="ad-num"><span className="ad-text-num">{p.noContact}</span><span className="ad-text-num-label">{t('adminLeads.noContact')}</span></div>
              </div>

              <div className="ad-card-foot">
                {p.lastLead && <span className="ad-text-last">{t('adminLeads.lastLead')} : {fmtDate(p.lastLead, true)}</span>}
                <div className="ad-actions">
                  {p.phone && (
                    <a className="ad-text-btn ad-btn-call" href={`tel:${p.phone}`} dir="ltr">
                      <Phone size={14} /> {t('adminLeads.call')}
                    </a>
                  )}
                  {p.pending > 0 && p.phone && (
                    <a className="ad-text-btn ad-btn-wa" href={reminderLink(p)} target="_blank" rel="noopener noreferrer">
                      <MessageCircle size={14} /> {t('adminLeads.remind')}
                    </a>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      </>)}
    </div>
  );
};

export default AdminLeadReportsTab;
