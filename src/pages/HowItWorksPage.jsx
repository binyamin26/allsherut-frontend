import { Link, useNavigate } from 'react-router-dom';
import { buildPath } from '../utils/langUtils';
import { UserPlus, LayoutDashboard, Edit3, Eye, Star, Phone, Shield, CheckCircle, Users, Search, PlayCircle } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import Reveal from '../components/common/Reveal';
import SEO from '../components/common/SEO';
import '../styles/pages/guide-shared.css';
import '../styles/pages/how-it-works.css';

const ITEMS = [1, 2, 3, 4];
// Lignes retirées : essai gratuit et abonnement/facturation (paiement désactivé sur le site)
const REMOVED_ITEMS = ['provider.registration.4', 'provider.dashboard.3'];
const SECTIONS = [
  { id: 'providers', key: 'provider', cards: [['registration', UserPlus], ['dashboard', LayoutDashboard], ['profile', Edit3]] },
  { id: 'clients', key: 'client', cards: [['freeAccess', Eye], ['reviews', Star], ['emailVerification', Phone]] },
];

const HowItWorksPage = () => {
  const navigate = useNavigate();
  const { t, currentLanguage, direction } = useLanguage();
  const goTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

  return (
    <div className="guide-page how-it-works-page" dir={direction}>
      <SEO title={t('howItWorks.title')} description={t('howItWorks.subtitle')} canonicalPath="/how-it-works" sameUrlForAllLangs />

      <section className="guide-hero">
        <div className="guide-wrap">
          <Reveal as="h1" onLoad delay={0} className="guide-title">{t('howItWorks.title')}</Reveal>
          <Reveal as="p" onLoad delay={100} className="guide-sub">{t('howItWorks.subtitle')}</Reveal>
          <Reveal as="div" onLoad delay={200} className="guide-actions">
            <button type="button" className="guide-btn primary" onClick={() => goTo('providers')}>
              <Users size={20} />{t('howItWorks.provider.title')}
            </button>
            <button type="button" className="guide-btn" onClick={() => goTo('clients')}>
              <Search size={20} />{t('howItWorks.client.title')}
            </button>
            <Link to="/help" className="guide-btn">
              <PlayCircle size={20} />{t('help.link')}
            </Link>
          </Reveal>
        </div>
      </section>

      {SECTIONS.map((section, s) => (
        <section key={section.id} id={section.id} className={`hw-section${s === 0 ? ' alt' : ''}`}>
          <div className="guide-wrap">
            <Reveal as="div" className="hw-head">
              <h2 className="hw-h2">{t(`howItWorks.${section.key}.title`)}</h2>
              <p>{t(`howItWorks.${section.key}.description`)}</p>
            </Reveal>
            <div className="hw-grid">
              {section.cards.map(([card, Icon], i) => {
                const base = `howItWorks.${section.key}.${card}`;
                return (
                  <Reveal key={card} as="article" delay={i * 100} className="hw-card" data-step={i + 1}>
                    <span className="hw-icon"><Icon size={28} /></span>
                    <h3>{t(`${base}.title`)}</h3>
                    <p>{t(`${base}.text`)}</p>
                    <ul className="hw-list">
                      {ITEMS.filter((n) => !REMOVED_ITEMS.includes(`${section.key}.${card}.${n}`)).map((n) => (
                        <li key={n}><CheckCircle size={18} /><div>{t(`${base}.item${n}`)}</div></li>
                      ))}
                    </ul>
                  </Reveal>
                );
              })}
            </div>
            {section.key === 'client' && (
              <Reveal as="div" className="hw-quality">
                <span className="hw-icon"><Shield size={28} /></span>
                <div>
                  <h3>{t('howItWorks.qualityAssurance.title')}</h3>
                  <p>{t('howItWorks.qualityAssurance.text')}</p>
                </div>
              </Reveal>
            )}
          </div>
        </section>
      ))}

      <section className="guide-final">
        <div className="guide-wrap">
          <Reveal as="div" className="guide-final-box">
            <h2>{t('howItWorks.cta.title')}</h2>
            <p>{t('howItWorks.cta.subtitle')}</p>
            <div className="guide-actions">
              <button type="button" className="guide-btn primary" onClick={() => navigate(buildPath('/join', currentLanguage))}>
                {t('howItWorks.cta.providerButton')}
              </button>
              <Link to="/#services" className="guide-btn">{t('howItWorks.cta.clientButton')}</Link>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
};

export default HowItWorksPage;
