import { useLanguage } from '../../context/LanguageContext';
import { getServiceKeyFromSlug, getLangFromPath } from '../../utils/langUtils';
import { useAdminT } from './adminTexts';
import { Section, DataTable, Label } from './AdminUi';

// Bloc « Opportunités » de l'onglet trafic : pages de métiers proches du haut de Google
// et métiers vus sur Google sans aucun prestataire vérifié.
const MIN_IMPRESSIONS = 20;

// URL Google -> page de métier (les sous-pages sont rattachées à leur métier)
const parse = (row) => {
  const path = new URL(row.key).pathname;
  const lang = getLangFromPath(path);
  const slug = path.split('/services/')[1]?.split('/')[0];
  const key = getServiceKeyFromSlug(slug, lang);
  return key ? { ...row, path, type: key.replace(/-/g, '_') } : null;
};

const AdminOpportunities = ({ pages, counts }) => {
  const { t, nf } = useAdminT();
  const { t: siteT } = useLanguage();
  const list = pages.map(parse).filter(Boolean);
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

  const todo = (p) => {
    if (!counts[p.type]) return t('opp.todo.recruit');
    if (p.position > 10) return t('opp.todo.share');
    return p.clicks / p.impressions < 0.03 ? t('opp.todo.title') : t('opp.todo.keep');
  };

  const num = (key) => ({ label: t(key), num: true });

  return (
    <Section title={t('opp.title')} tip={t('opp.tip')}>
      <div className="ai-sub-title"><Label text={t('opp.near')} tip={t('opp.near.tip')} className="text-ui-small" /></div>
      {near.length ? (
        <DataTable
          head={[{ label: t('traffic.col.page') }, num('traffic.col.impr'), num('traffic.col.clicks'), num('traffic.col.pos'), num('opp.col.providers'), { label: t('opp.col.todo') }]}
          rows={near.map((p) => [
            <span key="p" className="ai-cell-text" dir="ltr" title={p.path}>{p.path}</span>,
            nf(p.impressions), nf(p.clicks), p.position, nf(counts[p.type] || 0), todo(p),
          ])}
        />
      ) : <p className="text-ui-small">{t('opp.empty')}</p>}

      <div className="ai-sub-title"><Label text={t('opp.none')} tip={t('opp.none.tip')} className="text-ui-small" /></div>
      {without.length ? (
        <DataTable
          head={[{ label: t('opp.col.service') }, num('traffic.col.impr'), num('traffic.col.clicks'), { label: t('opp.col.todo') }]}
          rows={without.map((s) => [name(s.type), nf(s.impressions), nf(s.clicks), t('opp.todo.recruit')])}
        />
      ) : <p className="text-ui-small">{t('opp.empty')}</p>}
    </Section>
  );
};

export default AdminOpportunities;
