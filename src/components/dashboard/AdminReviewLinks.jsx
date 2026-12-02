import { useState, useEffect, useMemo } from 'react';
import { Copy, Check, ExternalLink, Loader2, ChevronDown, ChevronUp, Phone } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

// Vue admin : lien « laisser un avis » de chaque prestataire.
// L'admin appelle le client et saisit l'avis lui-même via ce lien.
// NB : classes ad-text-* réutilisées (« text- » évite la règle font-size du widget d'accessibilité).

const STATUSES = [
  ['closed', 'statusClosed'],
  ['no_contact', 'statusNoContact'],
  ['not_closed', 'statusNotClosed'],
];

// Leads d'un prestataire : l'admin indique ce qui s'est passé (conclu / pas appelé / appelé mais pas conclu) + la raison.
const ProviderLeads = ({ providerId, apiCall }) => {
  const { t, currentLanguage } = useLanguage();
  const locale = currentLanguage === 'he' ? 'he-IL' : 'fr-FR';
  const [leads, setLeads] = useState(null);
  const [error, setError] = useState(false);
  const [drafts, setDrafts] = useState({}); // { [leadId]: { outcome, reason } }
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
    [l.id]: { outcome: l.outcome, reason: l.adminReason || '', ...prev[l.id], ...patch },
  }));

  const save = async (l) => {
    const d = drafts[l.id];
    if (!d?.outcome) return;
    setSavingId(l.id);
    setErrorId(null);
    try {
      const res = await apiCall(`/admin-stats/leads/${l.id}/report`, 'PATCH', { outcome: d.outcome, reason: d.reason || '' });
      if (!res?.success) throw new Error('save failed');
      setLeads((prev) => prev.map((x) => (x.id === l.id
        ? { ...x, outcome: res.outcome, outcomeAt: res.outcomeAt, adminReason: res.adminReason, adminReasonAt: res.adminReasonAt }
        : x)));
      setDrafts((prev) => { const n = { ...prev }; delete n[l.id]; return n; });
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
    <div className="ad-list">
      {leads.map((l) => {
        const d = drafts[l.id];
        const outcome = d?.outcome ?? l.outcome;
        const reason = d?.reason ?? l.adminReason ?? '';
        const dirty = !!d && !!d.outcome && (d.outcome !== l.outcome || (d.reason || '').trim() !== (l.adminReason || ''));
        return (
          <div key={l.id} className="ad-card">
            <div className="ad-lead-meta">
              <span className="ad-text-last">
                {fmt(l.clickedAt)} · {l.type === 'whatsapp' ? t('adminLeads.leadTypeWhatsapp') : t('adminLeads.leadTypeCall')}
              </span>
              {l.clientPhone ? (
                <a className="ad-text-btn ad-btn-call" href={`tel:${l.clientPhone}`} dir="ltr">
                  <Phone size={14} /> {l.clientPhone}
                </a>
              ) : (
                <span className="ad-text-last">{t('adminLeads.noClientPhone')}</span>
              )}
            </div>
            {l.providerNote && <p className="ad-text-note"><b>{t('adminLeads.providerNote')} :</b> {l.providerNote}</p>}

            <span className="ad-text-label">{t('adminLeads.statusLabel')}</span>
            <div className="ad-filters" role="radiogroup" aria-label={t('adminLeads.statusLabel')}>
              {STATUSES.map(([key, label]) => (
                <button key={key} type="button" role="radio" aria-checked={outcome === key}
                  className={`ad-text-chip ${outcome === key ? 'is-active' : ''}`}
                  onClick={() => setDraft(l, { outcome: key })}>
                  {t(`adminLeads.${label}`)}
                </button>
              ))}
              {!outcome && <span className="ad-text-last">{t('adminLeads.statusPending')}</span>}
            </div>

            <label className="ad-text-label" htmlFor={`ad-lead-reason-${l.id}`}>{t('adminLeads.leadReasonLabel')}</label>
            <textarea
              id={`ad-lead-reason-${l.id}`}
              className="ad-text-textarea"
              rows={2}
              maxLength={500}
              value={reason}
              placeholder={t('adminLeads.reasonPlaceholder')}
              onChange={(e) => setDraft(l, { reason: e.target.value })}
            />
            <div className="ad-card-foot">
              <span className="ad-text-last">
                {errorId === l.id
                  ? <span className="ad-text-error">{t('adminLeads.saveError')}</span>
                  : !dirty && l.outcome && l.outcomeAt
                    ? <span className="ad-text-saved"><Check size={14} /> {t('adminLeads.reportSaved')} · {fmt(l.outcomeAt)}</span>
                    : null}
              </span>
              <button type="button" className="ad-text-btn ad-btn-wa" onClick={() => save(l)} disabled={savingId === l.id || !dirty}>
                {savingId === l.id ? <Loader2 size={14} className="ad-spin" /> : <Check size={14} />} {t('adminLeads.save')}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};

const AdminReviewLinks = ({ apiCall }) => {
  const { t } = useLanguage();
  const [providers, setProviders] = useState(null);
  const [error, setError] = useState(false);
  const [q, setQ] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [openId, setOpenId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    apiCall('/admin-stats/review-links', 'GET')
      .then((res) => {
        if (cancelled) return;
        if (res?.success) setProviders(res.providers || []);
        else setError(true);
      })
      .catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; };
  }, [apiCall]);

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return providers || [];
    return (providers || []).filter((p) =>
      `${p.name} ${p.id} ${p.service} ${p.phone || ''}`.toLowerCase().includes(needle));
  }, [providers, q]);

  const badge = (p) => (p.status === 'rejected' ? t('adminLeads.linksRejected') : !p.active ? t('adminLeads.linksInactive') : p.status === 'pending' ? t('adminLeads.linksPending') : null);

  const copy = async (p) => {
    try {
      await navigator.clipboard.writeText(p.link);
    } catch (e) {
      const el = document.createElement('textarea');
      el.value = p.link;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopiedId(p.id);
    setTimeout(() => setCopiedId((c) => (c === p.id ? null : c)), 1800);
  };

  return (
    <div className="ad-reasons">
      <p className="ad-text-since">{t('adminLeads.linksIntro')}{providers ? ` (${visible.length}/${providers.length})` : ''}</p>
      <input
        type="search"
        className="ad-text-textarea"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t('adminLeads.linksSearch')}
        aria-label={t('adminLeads.linksSearch')}
      />

      {error && <p className="ad-text-error">{t('adminLeads.loadError')}</p>}
      {!providers && !error ? (
        <div className="ad-loading"><Loader2 size={28} className="ad-spin" /></div>
      ) : (
        <div className="ad-list">
          {visible.map((p) => (
            <article key={p.id} className="ad-card">
              <div className="ad-card-top">
                <div className="ad-card-who">
                  <span className="ad-text-name">{p.name || `#${p.id}`}</span>
                  <span className="ad-text-service">
                    {t(`services.${p.service}`, p.service)} · #{p.id} · {t('adminLeads.linksReviews', { n: p.reviewsCount })}
                  </span>
                </div>
                {badge(p) && <span className="ad-text-rate ad-rate-mid">{badge(p)}</span>}
              </div>
              <div className="ad-card-foot">
                <span className="ad-text-last" dir="ltr">{p.link}</span>
                <div className="ad-actions">
                  <button type="button" className="ad-text-btn ad-btn-wa" onClick={() => copy(p)}>
                    {copiedId === p.id ? <Check size={14} /> : <Copy size={14} />} {copiedId === p.id ? t('adminLeads.linksCopied') : t('adminLeads.linksCopy')}
                  </button>
                  <a className="ad-text-btn ad-btn-call" href={p.link} target="_blank" rel="noopener noreferrer">
                    <ExternalLink size={14} /> {t('adminLeads.linksOpen')}
                  </a>
                  <button type="button" className="ad-text-btn ad-btn-wa" aria-expanded={openId === p.id}
                    onClick={() => setOpenId((c) => (c === p.id ? null : p.id))}>
                    {openId === p.id ? <ChevronUp size={14} /> : <ChevronDown size={14} />} {openId === p.id ? t('adminLeads.linksLeadsHide') : t('adminLeads.linksLeads')}
                  </button>
                </div>
              </div>
              {openId === p.id && <ProviderLeads providerId={p.id} apiCall={apiCall} />}
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminReviewLinks;
