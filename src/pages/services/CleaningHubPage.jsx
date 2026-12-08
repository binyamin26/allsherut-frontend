import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, MousePointerClick, Star, PhoneCall } from 'lucide-react';
import SEO from '../../components/common/SEO';
import ServiceBreadcrumb from '../../components/services/ServiceBreadcrumb';
import { useLanguage } from '../../context/LanguageContext';
import { CLEANING_ALL_SLUG } from '../../data/cleaningSubcategories';
import { SERVICE_PAGE_META } from '../../data/servicePageMeta';
import { buildServicePath } from '../../utils/langUtils';
import './CleaningHubPage.css';

// Photo de fond des cartes (public/images/menage/<slug>.jpg). Une carte sans photo garde un fond couleur.
const PHOTOS = {
  home: '/images/menage/home.jpg',
  sofas: '/images/menage/sofas.jpg',
  carpets: '/images/menage/carpets.jpg',
  'post-renovation': '/images/menage/post-renovation.jpg',
  windows: '/images/menage/windows.jpg',
  buildings: '/images/menage/buildings.jpg',
  offices: '/images/menage/offices.jpg',
  other: '/images/menage/other.jpg',
};

// Sections : logement (mosaïque) et bureaux / immeubles / reste (cartes larges).
const GROUPS = [
  { key: 'home', slugs: ['home', 'sofas', 'carpets', 'post-renovation', 'windows'] },
  { key: 'pro', slugs: ['offices', 'buildings', 'other'] },
];

// Page d'accueil « Ménage » : le client choisit son besoin précis avant de voir les prestataires.
// NB : classes de texte en « text- » pour échapper à la règle font-size de l'AccessibilityWidget.
const CleaningHubPage = () => {
  const { t, currentLanguage, isRTL } = useLanguage();
  const Arrow = isRTL ? ArrowLeft : ArrowRight;
  const basePath = buildServicePath('cleaning', currentLanguage);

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
          <h1 className="text-hub-title">{t('cleaningHub.title')}</h1>
          <p className="text-hub-subtitle">{t('cleaningHub.subtitle')}</p>
          <ol className="text-hub-steps">
            {steps.map(({ Icon, label }, i) => (
              <li key={i} className="text-hub-step">
                <span className="text-hub-step-icon">
                  <Icon size={24} strokeWidth={1.8} />
                  <span className="text-hub-step-num">{i + 1}</span>
                </span>
                <span className="text-hub-step-label">{label}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="text-hub-main">
        {GROUPS.map((group) => (
          <section key={group.key} className="text-hub-section">
            <h2 className="text-hub-section-title">{t(`cleaningHub.group.${group.key}`)}</h2>
            <div className={`text-hub-grid is-${group.key}`}>
              {group.slugs.map((slug) => {
                return (
                  <Link
                    key={slug}
                    to={`${basePath}/${slug}`}
                    className={`text-hub-card is-${slug}${PHOTOS[slug] ? ' is-photo' : ''}`}
                   
                  >
                    {PHOTOS[slug] && <img className="text-hub-photo" src={PHOTOS[slug]} alt="" width="900" height="1200" loading="lazy" decoding="async" />}
                    <span className="text-hub-shade" />
                    <span className="text-hub-body">
                      <span className="text-hub-card-name">{t(`cleaningHub.${slug}.name`)}</span>
                      <span className="text-hub-card-desc">{t(`cleaningHub.${slug}.desc`)}</span>
                    </span>
                    <span className="text-hub-go"><Arrow size={18} /></span>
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
