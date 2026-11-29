import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Phone, MessageCircle, CheckCircle2, ThumbsDown, PhoneOff, ClipboardCheck,
  AlertTriangle, Pencil, StickyNote, Loader2, Check, ChevronLeft, ChevronRight, PartyPopper
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import '../../styles/pages/lead-report.css';

// Compte rendu par lead : le prestataire indique ce qui s'est passé avec chaque demande.
// NB : toutes les classes de texte contiennent « text- » pour échapper à la règle
// font-size !important du widget d'accessibilité (voir AccessibilityWidget.jsx).

const OUTCOMES = ['closed', 'not_closed', 'no_contact'];

const OUTCOME_META = {
  closed:     { Icon: CheckCircle2, tone: 'closed',     label: 'optClosed',    hint: 'optClosedHint',    status: 'statusClosed' },
  not_closed: { Icon: ThumbsDown,   tone: 'not-closed', label: 'optNotClosed', hint: 'optNotClosedHint', status: 'statusNotClosed' },
  no_contact: { Icon: PhoneOff,     tone: 'no-contact', label: 'optNoContact', hint: 'optNoContactHint', status: 'statusNoContact' }
};

const LOCALES = { he: 'he-IL', en: 'en-GB', fr: 'fr-FR', ru: 'ru-RU' };
const EMPTY_REPORT = { total: 0, reported: 0, pending: 0, overdue: 0, closed: 0, notClosed: 0, noContact: 0, reportRate: 100, overdueHours: 48 };

const LeadReportTab = ({ apiCall, onReportChange }) => {
  const { t, currentLanguage, isRTL } = useLanguage();
  const locale = LOCALES[currentLanguage] || 'he-IL';

  const [filter, setFilter] = useState('pending'); // pending | closed | not_closed | no_contact | all
  const [period, setPeriod] = useState('all');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [clicks, setClicks] = useState([]);
  const [monthly, setMonthly] = useState({ call: 0, whatsapp: 0, total: 0 });
  const [report, setReport] = useState(EMPTY_REPORT);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });

  const [savingId, setSavingId] = useState(null);
  const [savedId, setSavedId] = useState(null);
  const [errorId, setErrorId] = useState(null);
  const [editing, setEditing] = useState(null); // { id, outcome, note }
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const updateReport = useCallback((r) => {
    setReport(r);
    if (onReportChange) onReportChange(r);
  }, [onReportChange]);

  const load = useCallback(async (f, p, pg) => {
    setLoading(true);
    try {
      const outcomeQs = f === 'all' ? '' : `&outcome=${f}`;
      const res = await apiCall(`/contact-clicks/my-clicks?period=${p}&page=${pg}${outcomeQs}`, 'GET');
      if (res?.success) {
        setClicks(res.clicks || []);
        setMonthly(res.monthly || { call: 0, whatsapp: 0, total: 0 });
        setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
        if (res.report) updateReport(res.report);
      }
    } catch (e) {
      // échec réseau : la liste reste vide, l'utilisateur peut réessayer en changeant de filtre
    } finally {
      setLoading(false);
    }
  }, [apiCall, updateReport]);

  useEffect(() => { load(filter, period, page); }, [filter, period, page, load]);

  const changeFilter = (f) => { setFilter(f); setPage(1); setEditing(null); };
  const changePeriod = (p) => { setPeriod(p); setPage(1); setEditing(null); };

  const saveOutcome = async (click, outcome, note = '') => {
    setSavingId(click.id);
    setErrorId(null);
    try {
      const res = await apiCall(`/contact-clicks/${click.id}/outcome`, 'PATCH', { outcome, note });
      if (!res?.success) throw new Error('save failed');
      updateReport(res.report);
      setEditing(null);
      setSavedId(click.id);
      setClicks(prev => prev.map(c => c.id === click.id
        ? { ...c, outcome, outcome_note: res.note, outcome_at: new Date().toISOString() }
        : c));
      // Dans la vue « À renseigner », la carte disparaît après un court instant de confirmation
      const timer = setTimeout(() => {
        setSavedId(null);
        if (filter === 'pending' || (filter !== 'all' && filter !== outcome)) {
          setClicks(prev => prev.filter(c => c.id !== click.id));
        }
      }, 1100);
      timers.current.push(timer);
    } catch (e) {
      setErrorId(click.id);
    } finally {
      setSavingId(null);
    }
  };

  const fmtDate = (iso) => new Date(iso).toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Jerusalem' });
  const fmtTime = (iso) => new Date(iso).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jerusalem' });
  const isOverdue = (c) => !c.outcome && (Date.now() - new Date(c.clicked_at).getTime()) > report.overdueHours * 3600 * 1000;

  const allDone = report.pending === 0;
  const Chevron = isRTL ? ChevronRight : ChevronLeft;
  const ChevronNext = isRTL ? ChevronLeft : ChevronRight;

  const filters = [
    { key: 'pending', label: t('leadReport.filterPending'), count: report.pending, alert: report.pending > 0 },
    { key: 'closed', label: t('leadReport.filterClosed'), count: report.closed },
    { key: 'not_closed', label: t('leadReport.filterNotClosed'), count: report.notClosed },
    { key: 'no_contact', label: t('leadReport.filterNoContact'), count: report.noContact },
    { key: 'all', label: t('leadReport.filterAll'), count: report.total }
  ];

  const renderOptions = (click, selected, onPick, disabled) => (
    <div className="lr-options" role="group" aria-label={t('leadReport.question')}>
      {OUTCOMES.map((o) => {
        const m = OUTCOME_META[o];
        const active = selected === o;
        return (
          <button
            key={o}
            type="button"
            className={`lr-option lr-option-${m.tone} ${active ? 'is-active' : ''}`}
            disabled={disabled}
            aria-pressed={active}
            onClick={() => onPick(o)}
          >
            <span className="lr-option-icon"><m.Icon size={22} /></span>
            <span className="lr-option-body">
              <span className="lr-text-option-label">{t(`leadReport.${m.label}`)}</span>
              <span className="lr-text-option-hint">{t(`leadReport.${m.hint}`)}</span>
            </span>
          </button>
        );
      })}
    </div>
  );

  const renderCard = (click) => {
    const isCall = click.click_type === 'call';
    const legacy = Boolean(Number(click.legacy)) && !click.outcome; // ancien lead (avant la remise à zéro)
    const overdue = !legacy && isOverdue(click);
    const meta = click.outcome ? OUTCOME_META[click.outcome] : null;
    const isEditing = editing?.id === click.id;
    const saving = savingId === click.id;
    const justSaved = savedId === click.id;
    const tone = meta ? meta.tone : (legacy ? 'no-contact' : (overdue ? 'overdue' : 'pending'));

    return (
      <article key={click.id} className={`lr-card lr-card-${tone} ${justSaved ? 'is-saved' : ''}`}>
        <div className="lr-card-head">
          <span className={`lr-channel ${isCall ? 'lr-channel-call' : 'lr-channel-wa'}`}>
            {isCall ? <Phone size={18} /> : <MessageCircle size={18} />}
          </span>
          <div className="lr-card-title">
            <span className="lr-text-card-title">{isCall ? t('dashboard.contacts.clickCall') : t('dashboard.contacts.clickWhatsapp')}</span>
            <span className="lr-text-card-date">{fmtDate(click.clicked_at)} • {fmtTime(click.clicked_at)}</span>
          </div>
          <div className="lr-card-badges">
            {overdue && (
              <span className="lr-text-badge lr-badge-overdue"><AlertTriangle size={13} /> {t('leadReport.overdueBadge')}</span>
            )}
            {legacy && (
              <span className="lr-text-badge lr-badge-no-contact">{t('leadReport.legacyBadge')}</span>
            )}
            {meta && !isEditing && (
              <span className={`lr-text-badge lr-badge-${meta.tone}`}><meta.Icon size={13} /> {t(`leadReport.${meta.status}`)}</span>
            )}
          </div>
        </div>

        {click.client_phone && (
          <a href={`tel:${click.client_phone}`} className="lr-text-client-phone" dir="ltr">
            <Phone size={15} />
            <span>{click.client_phone}</span>
          </a>
        )}

        {/* Lead sans compte rendu : la question + 3 gros boutons (un clic = enregistré) */}
        {!click.outcome && !legacy && !isEditing && (
          <div className="lr-ask">
            <p className="lr-text-question">{t('leadReport.question')}</p>
            {renderOptions(click, null, (o) => saveOutcome(click, o), saving)}
            {saving && <p className="lr-text-saving"><Loader2 size={14} className="lr-spin" /></p>}
            {errorId === click.id && <p className="lr-text-error">{t('leadReport.saveError')}</p>}
          </div>
        )}

        {/* Compte rendu déjà fait : note + bouton modifier */}
        {click.outcome && !isEditing && (
          <div className="lr-done">
            {justSaved && <p className="lr-text-saved"><Check size={15} /> {t('leadReport.saved')}</p>}
            {click.outcome_note && (
              <p className="lr-text-note"><StickyNote size={14} /> <span>{click.outcome_note}</span></p>
            )}
            <button
              type="button"
              className="lr-text-link-btn"
              onClick={() => setEditing({ id: click.id, outcome: click.outcome, note: click.outcome_note || '' })}
            >
              <Pencil size={13} /> {click.outcome_note ? t('leadReport.edit') : t('leadReport.addNote')}
            </button>
          </div>
        )}

        {/* Édition : changer le résultat + note */}
        {isEditing && (
          <div className="lr-edit">
            {renderOptions(click, editing.outcome, (o) => setEditing({ ...editing, outcome: o }), saving)}
            <textarea
              className="lr-text-textarea"
              rows={2}
              maxLength={500}
              value={editing.note}
              placeholder={t('leadReport.notePlaceholder')}
              onChange={(e) => setEditing({ ...editing, note: e.target.value })}
            />
            <div className="lr-edit-actions">
              <button type="button" className="lr-text-btn-ghost" onClick={() => setEditing(null)} disabled={saving}>
                {t('leadReport.cancel')}
              </button>
              <button
                type="button"
                className="lr-text-btn-primary"
                disabled={saving}
                onClick={() => saveOutcome(click, editing.outcome, editing.note)}
              >
                {saving ? <Loader2 size={15} className="lr-spin" /> : <Check size={15} />} {t('leadReport.save')}
              </button>
            </div>
            {errorId === click.id && <p className="lr-text-error">{t('leadReport.saveError')}</p>}
          </div>
        )}
      </article>
    );
  };

  return (
    <div className="lr-wrap">
      {/* ── Bandeau principal : la règle + progression ── */}
      <section className={`lr-hero ${allDone ? 'lr-hero-done' : (report.overdue > 0 ? 'lr-hero-alert' : '')}`}>
        <div className="lr-hero-icon">{allDone ? <PartyPopper size={28} /> : <ClipboardCheck size={28} />}</div>
        <div className="lr-hero-body">
          <h3 className="lr-text-hero-title">
            {allDone
              ? t('leadReport.doneTitle')
              : (report.pending === 1 ? t('leadReport.pendingOne') : t('leadReport.pendingTitle', { count: report.pending }))}
          </h3>
          <p className="lr-text-hero-desc">{allDone ? t('leadReport.doneDesc') : t('leadReport.rule')}</p>
          {report.overdue > 0 && (
            <p className="lr-text-hero-overdue">
              <AlertTriangle size={15} /> {t('leadReport.overdueWarn', { count: report.overdue, hours: report.overdueHours })}
            </p>
          )}
          <div className="lr-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={report.reportRate}>
            <span className="lr-progress-fill" style={{ width: `${report.reportRate}%` }} />
          </div>
          <p className="lr-text-hero-progress">{t('leadReport.progress', { done: report.reported, total: report.total })}</p>
        </div>
      </section>

      {/* ── Compteurs (cliquables = filtre) ── */}
      <section className="lr-stats">
        <button type="button" className={`lr-stat lr-stat-pending ${filter === 'pending' ? 'is-active' : ''}`} onClick={() => changeFilter('pending')}>
          <span className="lr-text-stat-num">{report.pending}</span>
          <span className="lr-text-stat-label">{t('leadReport.statPending')}</span>
        </button>
        <button type="button" className={`lr-stat lr-stat-closed ${filter === 'closed' ? 'is-active' : ''}`} onClick={() => changeFilter('closed')}>
          <span className="lr-text-stat-num">{report.closed}</span>
          <span className="lr-text-stat-label">{t('leadReport.statClosed')}</span>
        </button>
        <button type="button" className={`lr-stat lr-stat-not-closed ${filter === 'not_closed' ? 'is-active' : ''}`} onClick={() => changeFilter('not_closed')}>
          <span className="lr-text-stat-num">{report.notClosed}</span>
          <span className="lr-text-stat-label">{t('leadReport.statNotClosed')}</span>
        </button>
        <button type="button" className={`lr-stat lr-stat-no-contact ${filter === 'no_contact' ? 'is-active' : ''}`} onClick={() => changeFilter('no_contact')}>
          <span className="lr-text-stat-num">{report.noContact}</span>
          <span className="lr-text-stat-label">{t('leadReport.statNoContact')}</span>
        </button>
      </section>

      {/* ── Ce mois-ci (appels / WhatsApp) ── */}
      <section className="lr-month">
        <span className="lr-text-month-title">{t('dashboard.contacts.monthTitle')}</span>
        <span className="lr-text-month-item lr-month-call"><Phone size={14} /> {monthly.call}</span>
        <span className="lr-text-month-item lr-month-wa"><MessageCircle size={14} /> {monthly.whatsapp}</span>
        <span className="lr-text-month-item lr-month-total">{t('dashboard.contacts.total')} : {monthly.total}</span>
      </section>

      {/* ── Filtres ── */}
      <div className="lr-filters" role="tablist">
        {filters.map(f => (
          <button
            key={f.key}
            type="button"
            role="tab"
            aria-selected={filter === f.key}
            className={`lr-text-chip ${filter === f.key ? 'is-active' : ''} ${f.alert ? 'is-alert' : ''}`}
            onClick={() => changeFilter(f.key)}
          >
            {f.label} <span className="lr-text-chip-count">{f.count}</span>
          </button>
        ))}
      </div>
      <div className="lr-periods">
        {['today', 'week', 'month', 'year', 'all'].map(p => (
          <button
            key={p}
            type="button"
            className={`lr-text-period ${period === p ? 'is-active' : ''}`}
            onClick={() => changePeriod(p)}
          >
            {t(`dashboard.contacts.period.${p}`)}
          </button>
        ))}
      </div>

      {/* ── Liste des leads ── */}
      {loading ? (
        <div className="lr-loading"><Loader2 size={28} className="lr-spin" /></div>
      ) : clicks.length === 0 ? (
        <div className="lr-empty">
          <div className="lr-empty-icon">{filter === 'pending' ? <CheckCircle2 size={34} /> : <Phone size={34} />}</div>
          <h4 className="lr-text-empty-title">
            {filter === 'pending' ? t('leadReport.emptyPendingTitle') : (report.total === 0 ? t('dashboard.contacts.noContacts') : t('leadReport.emptyFilterTitle'))}
          </h4>
          <p className="lr-text-empty-desc">
            {filter === 'pending' ? t('leadReport.emptyPendingDesc') : (report.total === 0 ? t('dashboard.contacts.noContactsDesc') : t('leadReport.emptyFilterDesc'))}
          </p>
        </div>
      ) : (
        <>
          <div className="lr-list">{clicks.map(renderCard)}</div>
          {pagination.totalPages > 1 && (
            <div className="lr-pagination">
              <button type="button" className="lr-page-btn" disabled={page <= 1} onClick={() => setPage(page - 1)}><Chevron size={18} /></button>
              <span className="lr-text-page-info">{page} / {pagination.totalPages}</span>
              <button type="button" className="lr-page-btn" disabled={page >= pagination.totalPages} onClick={() => setPage(page + 1)}><ChevronNext size={18} /></button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default LeadReportTab;
