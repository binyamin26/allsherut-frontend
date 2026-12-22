import { useState, useEffect } from 'react';
import { Check, Loader2, Phone, MessageCircle, PhoneCall, PhoneOff, CheckCircle, AlertCircle } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

// Leads d'un prestataire : l'admin indique ce qui s'est passé pour chaque lead
// (conclu / pas appelé / appelé mais pas conclu) et, si ce n'est pas conclu, la raison.
// NB : classes ad-text-* (« text- » évite la règle font-size du widget d'accessibilité).

const STATUSES = [
  { key: 'closed', label: 'statusClosed', Icon: CheckCircle },
  { key: 'no_contact', label: 'statusNoContact', Icon: PhoneOff },
  { key: 'not_closed', label: 'statusNotClosed', Icon: AlertCircle },
];

const AdminProviderLeads = ({ providerId, apiCall, onSaved }) => {
  const { t, currentLanguage } = useLanguage();
  const locale = currentLanguage === 'he' ? 'he-IL' : 'fr-FR';
  const [leads, setLeads] = useState(null);
  const [error, setError] = useState(false);
  const [drafts, setDrafts] = useState({}); // { [leadId]: { outcome, reason, amount } }
  const [savingId, setSavingId] = useState(null);
  const [errorId, setErrorId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    apiCall(`/admin-stats/provider-leads/${providerId}`, 'GET')
      .then((res) => {
        if (cancelled) return;
        if (res?.success) setLeads(res.leads || []);
        else setError(true);
      })
      .catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; };
  }, [apiCall, providerId]);

  const setDraft = (l, patch) => setDrafts((prev) => ({
    ...prev,
    [l.id]: { outcome: l.outcome, reason: l.adminReason || '', amount: l.amount ? String(Number(l.amount)) : '', ...prev[l.id], ...patch },
  }));

  const save = async (l) => {
    const d = drafts[l.id];
    if (!d?.outcome) return;
    setSavingId(l.id);
    setErrorId(null);
    try {
      // La raison n'a de sens que si le lead n'est pas conclu
      const reason = d.outcome === 'closed' ? '' : (d.reason || '');
      const res = await apiCall(`/admin-stats/leads/${l.id}/report`, 'PATCH', { outcome: d.outcome, reason, amount: d.outcome === 'closed' ? d.amount : '' });
      if (!res?.success) throw new Error('save failed');
      setLeads((prev) => prev.map((x) => (x.id === l.id
        ? { ...x, outcome: res.outcome, outcomeAt: res.outcomeAt, adminReason: res.adminReason, adminReasonAt: res.adminReasonAt, amount: res.amount }
        : x)));
      setDrafts((prev) => { const n = { ...prev }; delete n[l.id]; return n; });
      if (onSaved) onSaved();
    } catch (e) {
      setErrorId(l.id);
    } finally {
      setSavingId(null);
    }
  };

  const fmt = (iso) => new Date(iso).toLocaleString(locale, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  if (error) return <p className="ad-text-error">{t('adminLeads.loadError')}</p>;
  if (!leads) return <div className="ad-loading"><Loader2 size={22} className="ad-spin" /></div>;
  if (!leads.length) return <p className="ad-text-since">{t('adminLeads.leadsEmpty')}</p>;

  return (
    <div className="ad-leads">
      {leads.map((l) => {
        const d = drafts[l.id];
        const outcome = d?.outcome ?? l.outcome;
        const reason = d?.reason ?? l.adminReason ?? '';
        const saved = l.amount ? String(Number(l.amount)) : '';
        const amount = d?.amount ?? saved;
        const dirty = !!d && !!d.outcome && (
          d.outcome !== l.outcome
          || (d.outcome === 'closed' ? (d.amount || '') !== saved : (d.reason || '').trim() !== (l.adminReason || '')));
        const TypeIcon = l.type === 'whatsapp' ? MessageCircle : PhoneCall;
        return (
          <article key={l.id} className={`ad-lead ad-lead-${outcome || 'none'}`}>
            <div className="ad-lead-head">
              <span className="ad-text-lead-date">
                <TypeIcon size={15} /> {fmt(l.clickedAt)} · {l.type === 'whatsapp' ? t('adminLeads.leadTypeWhatsapp') : t('adminLeads.leadTypeCall')}
              </span>
              {l.clientPhone ? (
                <a className="ad-text-lead-phone" href={`tel:${l.clientPhone}`} dir="ltr">
                  <Phone size={14} /> {l.clientPhone}
                </a>
              ) : (
                <span className="ad-text-last">{t('adminLeads.noClientPhone')}</span>
              )}
            </div>

            {l.providerNote && (
              <p className="ad-text-note"><b>{t('adminLeads.providerNote')} :</b> {l.providerNote}</p>
            )}

            <div className="ad-text-lead-q">{t('adminLeads.statusLabel')}</div>
            <div className="ad-status-row" role="radiogroup" aria-label={t('adminLeads.statusLabel')}>
              {STATUSES.map(({ key, label, Icon }) => (
                <button key={key} type="button" role="radio" aria-checked={outcome === key}
                  className={`ad-text-status ad-status-${key} ${outcome === key ? 'is-on' : ''}`}
                  onClick={() => setDraft(l, { outcome: key })}>
                  <Icon size={16} /> {t(`adminLeads.${label}`)}
                </button>
              ))}
            </div>
            {!outcome && <p className="ad-text-last ad-lead-pending">{t('adminLeads.statusPending')}</p>}

            {outcome === 'closed' && (
              <label className="ad-amount-field">
                <span className="ad-text-lead-q">{t('adminLeads.amount')}</span>
                <span className="ad-amount-input" dir="ltr">
                  <span className="ad-text-currency">₪</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={amount}
                    placeholder="0"
                    onChange={(e) => setDraft(l, { amount: e.target.value.replace(/[^\d.]/g, '').slice(0, 9) })}
                  />
                </span>
              </label>
            )}

            {outcome && outcome !== 'closed' && (
              <>
                <label className="ad-text-lead-q" htmlFor={`ad-lead-reason-${l.id}`}>
                  {outcome === 'no_contact' ? t('adminLeads.reasonNoCall') : t('adminLeads.reasonNotClosed')}
                </label>
                <textarea
                  id={`ad-lead-reason-${l.id}`}
                  className="ad-text-textarea"
                  rows={2}
                  maxLength={500}
                  value={reason}
                  placeholder={t('adminLeads.reasonPlaceholder')}
                  onChange={(e) => setDraft(l, { reason: e.target.value })}
                />
              </>
            )}

            <div className="ad-lead-foot">
              {errorId === l.id && <span className="ad-text-error">{t('adminLeads.saveError')}</span>}
              {!dirty && l.outcome && l.outcomeAt && errorId !== l.id && (
                <span className="ad-text-saved"><Check size={15} /> {t('adminLeads.reportSaved')} · {fmt(l.outcomeAt)}</span>
              )}
              {dirty && (
                <button type="button" className="ad-text-btn ad-btn-save" onClick={() => save(l)} disabled={savingId === l.id}>
                  {savingId === l.id ? <Loader2 size={15} className="ad-spin" /> : <Check size={15} />} {t('adminLeads.save')}
                </button>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
};

export default AdminProviderLeads;
