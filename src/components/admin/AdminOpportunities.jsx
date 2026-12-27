import { useState } from 'react';
import { Copy, Check, UserPlus, Share2, PenLine, ThumbsUp } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { getServiceKeyFromSlug, getLangFromPath } from '../../utils/langUtils';
import { useAdminT } from './adminTexts';
import { Section, Label } from './AdminUi';
import '../../styles/pages/admin-opportunities.css';

// Bloc « Opportunités » de l'onglet trafic : pages de métiers proches du haut de Google
// et métiers vus sur Google sans aucun prestataire vérifié.
const MIN_IMPRESSIONS = 20;

// URL Google -> page de métier (les sous-pages sont rattachées à leur métier)
const parse = (row) => {
  const path = new URL(row.key).pathname;
  const lang = getLangFromPath(path);
  const slug = path.split('/services/')[1]?.split('/')[0];
  const key = getServiceKeyFromSlug(slug, lang);
  return key ? { ...row, path, lang, type: key.replace(/-/g, '_') } : null;
};

const AdminOpportunities = ({ pages, counts }) => {
  const { t, nf } = useAdminT();
  const { t: siteT } = useLanguage();
  const list = pages.map(parse).filter(Boolean);
  const [copied, setCopied] = useState('');
  const name = (type) => siteT(`services.${type}`, type.replace(/_/g, ' '));

  const near = list
    .filter((p) => p.impressions >= MIN_IMPRESSIONS && p.position >= 4 && p.position <= 20)
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, 10);

  const byType = {};
  list.filter((p) => !counts[p.type]).forEach((p) => {
    const s = (byType[p.type] ??= { type: p.type, impressions: 0, clicks: 0 });
    s.impressions += p.impressions;
    s.clicks += p.clicks;
  });
  const without = Object.values(byType)
    .filter((s) => s.impressions >= MIN_IMPRESSIONS)
    .sort((a, b) => b.impressions - a.impressions);

  const action = (p) => {
    if (!counts[p.type]) return { key: 'recruit', tone: 'red', Icon: UserPlus };
    if (p.position > 10) return { key: 'share', tone: 'blue', Icon: Share2 };
    return p.clicks / p.impressions < 0.03 ? { key: 'title', tone: 'orange', Icon: PenLine } : { key: 'keep', tone: 'green', Icon: ThumbsUp };
  };

  const copy = (p) => {
    navigator.clipboard?.writeText(p.key).then(() => setCopied(p.key)).catch(() => {});
  };

  const stat = (label, value) => (
    <div className="ao-stat">
      <span className="ao-stat-value text-ui-card-title">{value}</span>
      <span className="ao-stat-label text-ui-muted">{label}</span>
    </div>
  );

  return (
    <Section title={t('opp.title')} tip={t('opp.tip')}>
      {without.length > 0 && (
        <>
          <div className="ai-sub-title"><Label text={t('opp.none')} tip={t('opp.none.tip')} className="text-ui-small" /></div>
          <div className="ao-missing">
            {without.map((s) => (
              <div key={s.type} className="ao-tile">
                <span className="ao-tile-name text-ui-body">{name(s.type)}</span>
                <div className="ao-stats">
                  {stat(t('traffic.col.impr'), nf(s.impressions))}
                  {stat(t('traffic.col.clicks'), nf(s.clicks))}
                </div>
                <span className="ao-pill ao-red text-ui-btn"><UserPlus size={14} />{t('opp.todo.recruit')}</span>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="ai-sub-title"><Label text={t('opp.near')} tip={t('opp.near.tip')} className="text-ui-small" /></div>
      <div className="ao-help">
        <span className="text-ui-btn">{t('opp.help.title')}</span>
        <span className="text-ui-small">{t('opp.help.text')}</span>
      </div>

      {near.length ? (
        <div className="ao-list">
          {near.map((p) => {
            const { key, tone, Icon } = action(p);
            const first = p.position <= 10;
            return (
              <article key={p.key} className="ao-card">
                <div className={`ao-rank ${first ? 'ao-green' : 'ao-orange'}`} title={t('opp.position')}>
                  <span className="text-ui-card-title">{p.position}</span>
                  <span className="text-ui-muted">{t(first ? 'opp.page1' : 'opp.page2')}</span>
                </div>
                <div className="ao-main">
                  <div className="ao-title">
                    <span className="text-ui-card-title">{name(p.type)}</span>
                    <span className="ao-lang text-ui-muted">{t(`opp.lang.${p.lang}`)}</span>
                  </div>
                  <span className="ao-path text-ui-muted" dir="ltr" title={p.path}>{p.path}</span>
                </div>
                <div className="ao-stats">
                  {stat(t('traffic.col.impr'), nf(p.impressions))}
                  {stat(t('traffic.col.clicks'), nf(p.clicks))}
                  {stat(t('opp.col.providers'), nf(counts[p.type] || 0))}
                </div>
                <div className="ao-actions">
                  <span className={`ao-pill ao-${tone} text-ui-btn`}><Icon size={14} />{t(`opp.todo.${key}`)}</span>
                  <button type="button" className="as-btn text-ui-btn" onClick={() => copy(p)}>
                    {copied === p.key ? <Check size={14} /> : <Copy size={14} />}
                    {t(copied === p.key ? 'opp.copied' : 'opp.copy')}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : <p className="text-ui-small">{t('opp.empty')}</p>}
    </Section>
  );
};

export default AdminOpportunities;
