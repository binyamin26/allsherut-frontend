import { useState, useEffect, useMemo, useCallback } from 'react';
import { Loader2, ChevronDown, ChevronUp, Search, Phone, Plus, Trash2, ExternalLink, PhoneCall, PhoneOff, Clock, XCircle, UserX } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

// Vue admin : tous les prestataires. Pour chacun, l'admin saisit les numéros d'anciens clients à appeler
// afin de recueillir un avis + une note (saisis ensuite via le lien d'avis du prestataire).
// « Appelé » = le contact est supprimé. Statuts : à appeler / pas de réponse / rappeler plus tard / faux numéro / refuse.
// NB : classes ad-text-* (« text- » évite la règle font-size du widget d'accessibilité).

const STATUSES = [
  { key: 'to_call', label: 'cbToCall', Icon: PhoneCall },
  { key: 'no_answer', label: 'cbNoAnswer', Icon: PhoneOff },
  { key: 'call_later', label: 'cbCallLater', Icon: Clock },
  { key: 'wrong_number', label: 'cbWrongNumber', Icon: UserX },
  { key: 'refused', label: 'cbRefused', Icon: XCircle },
];

const AdminCallbacks = ({ apiCall }) => {
  const { t } = useLanguage();
  const [providers, setProviders] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [error, setError] = useState(false);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all'); // all | withContacts
  const [openId, setOpenId] = useState(null);
  const [form, setForm] = useState({ phone: '', name: '' });
  const [busy, setBusy] = useState(null); // 'add' | contact id
  const [actionError, setActionError] = useState(false);
  const [noteDrafts, setNoteDrafts] = useState({});

  const load = useCallback(async () => {
    try {
      const res = await apiCall('/admin-stats/callbacks', 'GET');
      if (res?.success) { setProviders(res.providers || []); setContacts(res.contacts || []); setError(false); }
      else setError(true);
    } catch (e) {
      setError(true);
    }
  }, [apiCall]);

  useEffect(() => { load(); }, [load]);

  const byProvider = useMemo(() => {
    const m = new Map();
    contacts.forEach((c) => { if (!m.has(c.providerId)) m.set(c.providerId, []); m.get(c.providerId).push(c); });
    return m;
  }, [contacts]);

  const all = useMemo(() => providers || [], [providers]);
  const withCount = all.filter((p) => byProvider.has(p.id)).length;
  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return all.filter((p) => (filter === 'withContacts' ? byProvider.has(p.id) : true)
      && (!needle || `${p.name} ${p.id} ${p.service}`.toLowerCase().includes(needle)));
  }, [all, q, filter, byProvider]);

  const run = async (key, fn) => {
    setBusy(key);
    setActionError(false);
    try { await fn(); } catch (e) { setActionError(true); } finally { setBusy(null); }
  };

  const add = (p) => run('add', async () => {
    const res = await apiCall('/admin-stats/callbacks', 'POST', { providerId: p.id, phone: form.phone, name: form.name });
    if (!res?.success) throw new Error('add failed');
    setContacts((prev) => [...prev, res.contact]);
    setForm({ phone: '', name: '' });
  });

  const patch = (c, body) => run(c.id, async () => {
    const res = await apiCall(`/admin-stats/callbacks/${c.id}`, 'PATCH', body);
    if (!res?.success) throw new Error('save failed');
    setContacts((prev) => prev.map((x) => (x.id === c.id ? res.contact : x)));
    if (body.note !== undefined) setNoteDrafts((prev) => { const n = { ...prev }; delete n[c.id]; return n; });
  });

  const remove = (c) => run(c.id, async () => {
    const res = await apiCall(`/admin-stats/callbacks/${c.id}`, 'DELETE');
    if (!res?.success) throw new Error('delete failed');
    setContacts((prev) => prev.filter((x) => x.id !== c.id));
  });

  const countOf = (id) => (byProvider.get(id) || []).length;

  return (
    <div className="ad-reasons">
      <p className="ad-text-since">
        {t('adminLeads.cbIntro')}{providers ? ` (${visible.length}/${all.length})` : ''}
      </p>

      <div className="ad-search">
        <Search size={17} />
        <input type="search" className="ad-text-search" value={q} onChange={(e) => setQ(e.target.value)}
          placeholder={t('adminLeads.linksSearch')} aria-label={t('adminLeads.linksSearch')} />
      </div>

      <div className="ad-filters" role="tablist">
        {[['all', 'filterAll', all.length], ['withContacts', 'cbWithContacts', withCount]].map(([key, label, n]) => (
          <button key={key} type="button" role="tab" aria-selected={filter === key}
            className={`ad-text-chip ${filter === key ? 'is-active' : ''}`} onClick={() => setFilter(key)}>
            {t(`adminLeads.${label}`)} <span className="ad-text-chip-count">{n}</span>
          </button>
        ))}
      </div>

      {error && <p className="ad-text-error">{t('adminLeads.loadError')}</p>}
      {!providers && !error ? (
        <div className="ad-loading"><Loader2 size={28} className="ad-spin" /></div>
      ) : visible.length === 0 && !error ? (
        <div className="ad-empty"><p className="ad-text-empty-desc">{t('adminLeads.emptyFilter')}</p></div>
      ) : (
        <div className="ad-list">
          {visible.map((p) => {
            const open = openId === p.id;
            const list = byProvider.get(p.id) || [];
            return (
              <article key={p.id} className="ad-card">
                <button type="button" className="ad-prov-head" aria-expanded={open}
                  onClick={() => { setOpenId(open ? null : p.id); setActionError(false); setForm({ phone: '', name: '' }); }}>
                  <span className="ad-card-who">
                    <span className="ad-text-name">{p.name || `#${p.id}`}</span>
                    <span className="ad-text-service">
                      {t(`services.${p.service}`, p.service)} · #{p.id} · {t('adminLeads.linksReviews', { n: p.reviewsCount })}
                    </span>
                  </span>
                  {countOf(p.id) > 0 && <span className="ad-text-pill ad-pill-pending"><b>{countOf(p.id)}</b> {t('adminLeads.cbContacts')}</span>}
                  <span className="ad-prov-chev">{open ? <ChevronUp size={20} /> : <ChevronDown size={20} />}</span>
                </button>

                {open && (
                  <div className="ad-prov-body">
                    <form className="ad-cb-form" onSubmit={(e) => { e.preventDefault(); add(p); }}>
                      <input type="tel" dir="ltr" className="ad-text-textarea" value={form.phone} maxLength={30} required
                        onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                        placeholder={t('adminLeads.cbPhonePlaceholder')} aria-label={t('adminLeads.cbPhonePlaceholder')} />
                      <input type="text" className="ad-text-textarea" value={form.name} maxLength={100}
                        onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                        placeholder={t('adminLeads.cbNamePlaceholder')} aria-label={t('adminLeads.cbNamePlaceholder')} />
                      <button type="submit" className="ad-text-btn ad-btn-save" disabled={busy === 'add' || form.phone.replace(/\D/g, '').length < 7}>
                        {busy === 'add' ? <Loader2 size={15} className="ad-spin" /> : <Plus size={15} />} {t('adminLeads.cbAdd')}
                      </button>
                    </form>
                    {actionError && <p className="ad-text-error">{t('adminLeads.saveError')}</p>}

                    {list.length === 0 && <p className="ad-text-since">{t('adminLeads.cbEmpty')}</p>}
                    <div className="ad-leads">
                      {list.map((c) => {
                        const note = noteDrafts[c.id] ?? c.note ?? '';
                        const dirty = noteDrafts[c.id] !== undefined && noteDrafts[c.id].trim() !== (c.note || '');
                        return (
                          <article key={c.id} className={`ad-lead ad-cb-${c.status}`}>
                            <div className="ad-lead-head">
                              <a className="ad-text-lead-phone" href={`tel:${c.phone}`} dir="ltr"><Phone size={14} /> {c.phone}</a>
                              {c.name && <span className="ad-text-last">{c.name}</span>}
                            </div>
                            <div className="ad-status-row ad-cb-status-row" role="radiogroup" aria-label={t('adminLeads.statusLabel')}>
                              {STATUSES.map(({ key, label, Icon }) => (
                                <button key={key} type="button" role="radio" aria-checked={c.status === key} disabled={busy === c.id}
                                  className={`ad-text-status ad-cb-s-${key} ${c.status === key ? 'is-on' : ''}`}
                                  onClick={() => c.status !== key && patch(c, { status: key })}>
                                  <Icon size={15} /> {t(`adminLeads.${label}`)}
                                </button>
                              ))}
                            </div>
                            <textarea className="ad-text-textarea" rows={2} maxLength={500} value={note}
                              placeholder={t('adminLeads.cbNotePlaceholder')} aria-label={t('adminLeads.cbNotePlaceholder')}
                              onChange={(e) => setNoteDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))} />
                            <div className="ad-lead-foot ad-cb-foot">
                              {dirty && (
                                <button type="button" className="ad-text-btn ad-btn-save" disabled={busy === c.id}
                                  onClick={() => patch(c, { note })}>{t('adminLeads.save')}</button>
                              )}
                              <a className="ad-text-btn ad-btn-call" href={p.link} target="_blank" rel="noopener noreferrer">
                                <ExternalLink size={14} /> {t('adminLeads.linksOpen')}
                              </a>
                              <button type="button" className="ad-text-btn ad-cb-done" disabled={busy === c.id}
                                onClick={() => remove(c)}>
                                {busy === c.id ? <Loader2 size={14} className="ad-spin" /> : <Trash2 size={14} />} {t('adminLeads.cbDone')}
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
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

export default AdminCallbacks;
