import { useState, useEffect, useMemo } from 'react';
import { Copy, Check, ExternalLink, Loader2, ChevronDown, ChevronUp } from 'lucide-react';
import AdminProviderLeads from './AdminProviderLeads';
import { useLanguage } from '../../context/LanguageContext';

// Vue admin : lien « laisser un avis » de chaque prestataire.
// L'admin appelle le client et saisit l'avis lui-même via ce lien.
// NB : classes ad-text-* réutilisées (« text- » évite la règle font-size du widget d'accessibilité).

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
              {openId === p.id && <AdminProviderLeads providerId={p.id} apiCall={apiCall} />}
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminReviewLinks;
