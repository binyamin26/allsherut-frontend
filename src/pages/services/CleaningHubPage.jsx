import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Home, Sofa, Layers, Hammer, Briefcase, Building2, AppWindow, Sparkles, ArrowLeft, ArrowRight, Star, MousePointerClick, PhoneCall } from 'lucide-react';
import SEO from '../../components/common/SEO';
import ServiceBreadcrumb from '../../components/services/ServiceBreadcrumb';
import { useLanguage } from '../../context/LanguageContext';
import apiService from '../../services/api';
import { CLEANING_SUBCATEGORIES, CLEANING_ALL_SLUG } from '../../data/cleaningSubcategories';
import { SERVICE_PAGE_META } from '../../data/servicePageMeta';
import { buildServicePath } from '../../utils/langUtils';
import './CleaningHubPage.css';

const ICONS = { Home, Sofa, Layers, Hammer, Briefcase, Building2, AppWindow, Sparkles };

// Couleur de chaque carte (dégradé de la pastille d'icône + halo au survol).
const TONES = {
  home: ['#2b7bbf', '#1a5490'],
  sofas: ['#8b5cf6', '#6d28d9'],
  carpets: ['#14b8a6', '#0f766e'],
  'post-renovation': ['#fb923c', '#ea580c'],
  windows: ['#38bdf8', '#0284c7'],
  offices: ['#6366f1', '#4338ca'],
  buildings: ['#64748b', '#334155'],
  other: ['#f472b6', '#db2777'],
};

// Photo de fond des cartes (public/images/menage/<slug>.jpg). Une carte sans photo garde l'affichage couleur.
const PHOTOS = {
  home: '/images/menage/home.jpg',
  sofas: '/images/menage/sofas.jpg',
  carpets: '/images/menage/carpets.jpg',
  'post-renovation': '/images/menage/post-renovation.jpg',
};

// Sections : pour le logement / bureaux, immeubles et le reste.
const GROUPS = [
  { key: 'home', slugs: ['home', 'sofas', 'carpets', 'post-renovation', 'windows'] },
  { key: 'pro', slugs: ['offices', 'buildings', 'other'] },
];

// Page d'accueil « Ménage » : le client choisit son besoin précis avant de voir les prestataires.
// NB : classes de texte en « text- » pour échapper à la règle font-size de l'AccessibilityWidget.
const CleaningHubPage = () => {
  const { t, currentLanguage, isRTL } = useLanguage();
  const [counts, setCounts] = useState({});
  const Arrow = isRTL ? ArrowLeft : ArrowRight;
  const basePath = buildServicePath('cleaning', currentLanguage);
  const bySlug = Object.fromEntries(CLEANING_SUBCATEGORIES.map((s) => [s.slug, s]));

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

  const steps = [
    { Icon: MousePointerClick, label: t('cleaningHub.step1') },
    { Icon: Star, label: t('cleaningHub.step2') },
    { Icon: PhoneCall, label: t('cleaningHub.step3') },
  ];

  return (
    <div className="service-page cleaning-hub">
      <SEO
        title={t('services.cleaning.pageTitle', SERVICE_PAGE_META.cleaning.title)}
        description={t('services.cleaning.desc', SERVICE_PAGE_META.cleaning.description)}
        canonicalPath={buildServicePath('cleaning', 'he')}
      />
      <ServiceBreadcrumb serviceId="cleaning" />

      <div className="text-hub-hero">
        <div className="text-hub-hero-inner">
          <div className="text-hub-hero-copy">
            <h1 className="text-hub-title">{t('cleaningHub.title')}</h1>
            <p className="text-hub-subtitle">{t('cleaningHub.subtitle')}</p>
          </div>
          <div className="text-hub-hero-media" aria-hidden="true">
            <img src="/images/kit-nettoyage-bleu-lumineux.png" alt="" width="360" height="360" />
          </div>
        </div>
      </div>

      <ol className="text-hub-steps">
        {steps.map(({ Icon, label }, i) => (
          <li key={i} className="text-hub-step">
            <span className="text-hub-step-icon"><Icon size={20} /></span>
            <span className="text-hub-step-label">{label}</span>
          </li>
        ))}
      </ol>

      <div className="text-hub-main">
        {GROUPS.map((group) => (
          <section key={group.key} className="text-hub-section">
            <h2 className="text-hub-section-title">{t(`cleaningHub.group.${group.key}`)}</h2>
            <div className={`text-hub-grid${group.slugs.some((s) => PHOTOS[s]) ? ' has-photos' : ''}`} style={{ '--hub-cols': group.slugs.length }}>
              {group.slugs.map((slug) => {
                const sub = bySlug[slug];
                const Icon = ICONS[sub.icon] || Sparkles;
                const [c1, c2] = TONES[slug] || TONES.home;
                const n = counts[slug];
                return (
                  <Link
                    key={slug}
                    to={`${basePath}/${slug}`}
                    className={`text-hub-card${PHOTOS[slug] ? ' is-photo' : ''}`}
                    style={{ '--hub-c1': c1, '--hub-c2': c2 }}
                  >
                    {PHOTOS[slug] ? (
                      <>
                        <span className="text-hub-photo-wrap">
                          <img className="text-hub-photo" src={PHOTOS[slug]} alt="" width="900" height="1200" loading="lazy" decoding="async" />
                        </span>
                        <span className="text-hub-photo-title">{t(`cleaningHub.${slug}.name`)}</span>
                      </>
                    ) : (
                      <>
                        <span className="text-hub-head">
                          <span className="text-hub-icon"><Icon size={28} strokeWidth={2} /></span>
                          <span className="text-hub-card-name">{t(`cleaningHub.${slug}.name`)}</span>
                          <span className="text-hub-card-desc">{t(`cleaningHub.${slug}.desc`)}</span>
                        </span>
                        <span className="text-hub-card-foot">
                          {n > 0
                            ? <span className="text-hub-count">{t('cleaningHub.count', { n })}</span>
                            : <span className={`text-hub-count ${n === undefined ? 'is-loading' : 'is-empty'}`}>&nbsp;</span>}
                          <span className="text-hub-go"><Arrow size={18} /></span>
                        </span>
                      </>
                    )}
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <section className="text-hub-cta">
        <div className="text-hub-cta-copy">
          <p className="text-hub-cta-title">{t('cleaningHub.notFound')}</p>
          <p className="text-hub-cta-desc">{t('cleaningHub.ctaDesc')}</p>
        </div>
        <Link to={`${basePath}/${CLEANING_ALL_SLUG}`} className="text-hub-cta-btn">
          {t('cleaningHub.seeAll')} <Arrow size={18} />
        </Link>
      </section>
    </div>
  );
};

export default CleaningHubPage;
