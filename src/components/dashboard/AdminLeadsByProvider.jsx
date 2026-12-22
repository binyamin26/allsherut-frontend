import { useState, useEffect, useMemo, useCallback } from 'react';
import { Loader2, ChevronDown, ChevronUp, Search } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import AdminProviderLeads from './AdminProviderLeads';

// Vue admin : tous les prestataires qui ont déjà reçu au moins un lead depuis le début du site.
// Au clic, les leads du prestataire s'ouvrent : statut (conclu / pas appelé / appelé pas conclu) + raison.

const AdminLeadsByProvider = ({ apiCall }) => {
  const { t, currentLanguage } = useLanguage();
  const locale = currentLanguage === 'he' ? 'he-IL' : 'fr-FR';
  const [providers, setProviders] = useState(null);
  const [error, setError] = useState(false);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all'); // all | todo
  const [openId, setOpenId] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await apiCall('/admin-stats/providers-with-leads', 'GET');
      if (res?.success) { setProviders(res.providers || []); setError(false); }
      else setError(true);
    } catch (e) {
      setError(true);
    }
  }, [apiCall]);

  useEffect(() => { load(); }, [load]);

  const all = useMemo(() => providers || [], [providers]);
  const todoCount = all.filter((p) => p.pending > 0).length;
  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return all.filter((p) => (filter === 'todo' ? p.pending > 0 : true)
      && (!needle || `${p.name} ${p.id} ${p.service} ${p.phone || ''}`.toLowerCase().includes(needle)));
  }, [all, q, filter]);

  const totalAmount = visible.reduce((sum, p) => sum + (p.closedAmount || 0), 0);
  const fmtMoney = (n) => `${Number(n).toLocaleString(locale)} ₪`;

  const fmtDate = (iso) => new Date(iso).toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' });

  const stats = (p) => [
    ['total', p.total, 'statTotal'],
    ['closed', p.closed, 'statusClosed'],
    ['no_contact', p.noContact, 'statusNoContact'],
    ['not_closed', p.notClosed, 'statusNotClosed'],
    ['pending', p.pending, 'statusPending'],
  ];

  return (
    <div className="ad-reasons">
      <p className="ad-text-since">
        {t('adminLeads.byProviderIntro')}{providers ? ` (${visible.length}/${all.length})` : ''}
      </p>

      <div className="ad-search">
        <Search size={17} />
        <input
          type="search"
          className="ad-text-search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('adminLeads.linksSearch')}
          aria-label={t('adminLeads.linksSearch')}
        />
      </div>

      <div className="ad-filters" role="tablist">
        {[['all', 'filterAll', all.length], ['todo', 'byProviderTodo', todoCount]].map(([key, label, n]) => (
          <button key={key} type="button" role="tab" aria-selected={filter === key}
            className={`ad-text-chip ${filter === key ? 'is-active' : ''} ${key === 'todo' && todoCount > 0 ? 'is-alert' : ''}`}
            onClick={() => setFilter(key)}>
            {t(`adminLeads.${label}`)} <span className="ad-text-chip-count">{n}</span>
          </button>
        ))}
      </div>

      {totalAmount > 0 && (
        <p className="ad-text-total-amount">{t('adminLeads.totalAmount')} <b dir="ltr">{fmtMoney(totalAmount)}</b></p>
      )}

      {error && <p className="ad-text-error">{t('adminLeads.loadError')}</p>}
      {!providers && !error ? (
        <div className="ad-loading"><Loader2 size={28} className="ad-spin" /></div>
      ) : visible.length === 0 && !error ? (
        <div className="ad-empty"><p className="ad-text-empty-desc">{t('adminLeads.emptyFilter')}</p></div>
      ) : (
        <div className="ad-list">
          {visible.map((p) => {
            const open = openId === p.id;
            return (
              <article key={p.id} className={`ad-card ${p.pending > 0 ? 'is-overdue' : ''}`}>
                <button type="button" className="ad-prov-head" aria-expanded={open}
                  onClick={() => setOpenId(open ? null : p.id)}>
                  <span className="ad-card-who">
                    <span className="ad-text-name">{p.name || `#${p.id}`}</span>
                    <span className="ad-text-service">
                      {t(`services.${p.service}`, p.service)} · #{p.id} · {t('adminLeads.lastLead')} {fmtDate(p.lastAt)}
                    </span>
                  </span>
                  <span className="ad-prov-chev">{open ? <ChevronUp size={20} /> : <ChevronDown size={20} />}</span>
                </button>

                <div className="ad-pills">
                  {stats(p).map(([key, n, label]) => (
                    <span key={key} className={`ad-text-pill ad-pill-${key} ${n === 0 ? 'is-zero' : ''}`}>
                      <b>{n}</b> {t(`adminLeads.${label}`)}
                    </span>
                  ))}
                  {p.closedAmount > 0 && (
                    <span className="ad-text-pill ad-pill-amount"><b dir="ltr">{fmtMoney(p.closedAmount)}</b></span>
                  )}
                </div>

                {open && (
                  <div className="ad-prov-body">
                    <AdminProviderLeads providerId={p.id} apiCall={apiCall} onSaved={load} />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AdminLeadsByProvider;
