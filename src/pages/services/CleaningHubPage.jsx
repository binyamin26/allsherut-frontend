import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Home, Sofa, Layers, Hammer, Briefcase, Building2, AppWindow, Sparkles, ChevronLeft, ChevronRight } from 'lucide-react';
import SEO from '../../components/common/SEO';
import ServiceBreadcrumb from '../../components/services/ServiceBreadcrumb';
import { useLanguage } from '../../context/LanguageContext';
import apiService from '../../services/api';
import { CLEANING_SUBCATEGORIES, CLEANING_ALL_SLUG } from '../../data/cleaningSubcategories';
import { SERVICE_PAGE_META } from '../../data/servicePageMeta';
import { buildServicePath } from '../../utils/langUtils';
import './CleaningHubPage.css';

const ICONS = { Home, Sofa, Layers, Hammer, Briefcase, Building2, AppWindow, Sparkles };

// Page d'accueil « Ménage » : le client choisit son besoin précis avant de voir les prestataires.
// NB : classes de texte en « text- » pour échapper à la règle font-size de l'AccessibilityWidget.
const CleaningHubPage = () => {
  const { t, currentLanguage, isRTL } = useLanguage();
  const [counts, setCounts] = useState({});
  const Arrow = isRTL ? ChevronLeft : ChevronRight;
  const basePath = buildServicePath('cleaning', currentLanguage);

  // Nombre exact de prestataires par sous-catégorie (une requête légère chacune, limit=1).
  useEffect(() => {
    let cancelled = false;
    CLEANING_SUBCATEGORIES.forEach(async (sub) => {
      try {
        const res = await apiService.searchProviders({ service: 'cleaning', cleaningTypes: sub.types.join(','), page: 1, limit: 1 });
        const n = res?.data?.pagination?.totalResults;
        if (!cancelled && res?.success && Number.isFinite(n)) setCounts((c) => ({ ...c, [sub.slug]: n }));
      } catch (e) {
        // le compteur est facultatif
      }
    });
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="service-page cleaning-hub">
      <SEO
        title={t('services.cleaning.pageTitle', SERVICE_PAGE_META.cleaning.title)}
        description={t('services.cleaning.desc', SERVICE_PAGE_META.cleaning.description)}
        canonicalPath={buildServicePath('cleaning', 'he')}
      />
      <ServiceBreadcrumb serviceId="cleaning" />

      <section className="text-hub-head">
        <h1 className="text-hub-title">{t('cleaningHub.title')}</h1>
        <p className="text-hub-subtitle">{t('cleaningHub.subtitle')}</p>
      </section>

      <section className="text-hub-grid">
        {CLEANING_SUBCATEGORIES.map((sub) => {
          const Icon = ICONS[sub.icon] || Sparkles;
          const n = counts[sub.slug];
          return (
            <Link key={sub.slug} to={`${basePath}/${sub.slug}`} className="text-hub-card">
              <span className="text-hub-icon"><Icon size={26} /></span>
              <span className="text-hub-card-body">
                <span className="text-hub-card-name">{t(`cleaningHub.${sub.slug}.name`)}</span>
                <span className="text-hub-card-desc">{t(`cleaningHub.${sub.slug}.desc`)}</span>
                {n > 0 && <span className="text-hub-card-count">{t('cleaningHub.count', { n })}</span>}
              </span>
              <Arrow size={20} className="text-hub-arrow" />
            </Link>
          );
        })}
      </section>

      <section className="text-hub-all">
        <p className="text-hub-all-label">{t('cleaningHub.notFound')}</p>
        <Link to={`${basePath}/${CLEANING_ALL_SLUG}`} className="text-hub-all-link">{t('cleaningHub.seeAll')}</Link>
      </section>
    </div>
  );
};

export default CleaningHubPage;
