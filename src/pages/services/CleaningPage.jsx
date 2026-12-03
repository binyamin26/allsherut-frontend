import { useNavigate, Link } from 'react-router-dom';
import SEO from '../../components/common/SEO';
import { useLocationFilter } from '../../hooks/useLocationFilter';
import { Home, CheckCircle, Star, Phone, Sparkles, Clock, Shield, MessageCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import FilterBar from '../../components/filters/FilterBar';
import ReviewModal from '../../components/modals/ReviewModal';
import apiService from '../../services/api';
import React, { useState, useEffect, useMemo } from 'react';
import ProviderCard from '../../components/cards/ProviderCard';
import { useSpecialtyFilter } from '../../hooks/useSpecialtyFilter';
import { useLanguage } from '../../context/LanguageContext';
import ServiceBreadcrumb from '../../components/services/ServiceBreadcrumb';
import ServiceIntro from '../../components/services/ServiceIntro';
import ServiceHeaderSubtitle from '../../components/services/ServiceHeaderSubtitle';
import ServiceFaq from '../../components/services/ServiceFaq';
import { buildServicePageJsonLd } from '../../utils/seoJsonLd';
import { SERVICE_PAGE_META } from '../../data/servicePageMeta';
import { buildServicePath, serviceTypeToKey } from '../../utils/langUtils';
import { getCleaningSubcategory, CLEANING_ALL_SLUG } from '../../data/cleaningSubcategories';
import { getCleaningPrimary } from '../../utils/cleaningPrimary';
import './CleaningHubPage.css';

// subcategory : slug d'une sous-catégorie (/services/cleaning/<slug>) ou 'all' ; absent = aucun préselection.
const CleaningPageClean = ({ subcategory = null }) => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { t, currentLanguage } = useLanguage();
  const sub = getCleaningSubcategory(subcategory);
  const hubPath = buildServicePath('cleaning', currentLanguage);
  
  const [locationFilter, setLocationFilter] = useLocationFilter('cleaning');
  const [activeFilters, setActiveFilters] = useState(sub ? { cleaningTypes: sub.types } : {});
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [resultsCount, setResultsCount] = useState(0);
  const [error, setError] = useState(null);
  const { filteredProviders, specialty } = useSpecialtyFilter(providers);

  // Classement : quand le client cherche une prestation (sous-page ou filtre), les prestataires qui en ont fait
  // leur spécialité principale passent d'abord. Tri stable : l'ordre d'origine (abonnement…) est conservé ensuite.
  const wantedTypes = useMemo(() => {
    const v = activeFilters.cleaningTypes;
    return new Set((Array.isArray(v) ? v : String(v || '').split(',')).map(x => String(x).trim()).filter(Boolean));
  }, [activeFilters.cleaningTypes]);
  const rankedProviders = useMemo(() => {
    if (wantedTypes.size === 0) return filteredProviders;
    const isSpecialist = (p) => getCleaningPrimary(p.service_details).some(v => wantedTypes.has(v));
    return filteredProviders
      .map((p, i) => ({ p, i, s: isSpecialist(p) ? 0 : 1 }))
      .sort((a, b) => a.s - b.s || a.i - b.i)
      .map(x => x.p);
  }, [filteredProviders, wantedTypes]);
  
  // ֳ‰tat pour modal d'avis
  const [reviewModal, setReviewModal] = useState({
    isOpen: false,
    providerId: null,
    providerName: ''
  });

  // Fonction pour charger les prestataires depuis l'API
  const loadProviders = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const searchParams = {
        service: 'cleaning',
        ...locationFilter,
        ...activeFilters,
        page: 1,
        limit: 100
      };

      // Nettoyer les paramֳ¨tres vides
      const cleanParams = Object.fromEntries(
        Object.entries(searchParams).filter(([key, value]) => 
          value !== '' && value !== null && value !== undefined
        )
      );
const response = await apiService.searchProviders(cleanParams);
      
      if (response.success) {
        setProviders(response.data.providers || []);
        setResultsCount(response.data.pagination?.totalResults || response.data.providers?.length || 0);
      } else {
     setError(t('services.cleaning.loadError'));
        setProviders([]);
        setResultsCount(0);
      }
    } catch (error) {
      console.error('Erreur chargement providers:', error);
   setError(t('common.connectionError'));
      setProviders([]);
      setResultsCount(0);
    } finally {
      setLoading(false);
    }
  };

  // Charger les prestataires au montage et quand les filtres changent
// Ajouter en haut avec les autres useState 

useEffect(() => {
  const timer = setTimeout(() => {
    loadProviders();
  }, 300);
  return () => clearTimeout(timer);
}, [activeFilters, locationFilter]);

  const handleFiltersChange = (newFilters) => {
    setActiveFilters(newFilters);
  };

  const handleLocationChange = (newLocation) => {
    setLocationFilter(newLocation);
  };

  const handleViewProfile = (providerId) => {
    navigate(`/provider/${providerId}`);
  };

  // Gestion modal d'avis
  const handleOpenReviewModal = (providerId, providerName) => {
    setReviewModal({
      isOpen: true,
      providerId,
      providerName
    });
  };

  const handleCloseReviewModal = () => {
    setReviewModal({
      isOpen: false,
      providerId: null,
      providerName: ''
    });
  };

  // Fonction pour rafraֳ®chir aprֳ¨s crֳ©ation d'avis
  const handleReviewCreated = () => {
    loadProviders();
  };

  return (
    <div className="service-page cleaning-page">
      <SEO
  title={sub ? `${t(`cleaningHub.${sub.slug}.name`)} – ${t('services.cleaning.pageTitle', SERVICE_PAGE_META.cleaning.title)}` : t('services.cleaning.pageTitle', SERVICE_PAGE_META.cleaning.title)}
  description={sub ? t(`cleaningHub.${sub.slug}.desc`) : t('services.cleaning.desc', SERVICE_PAGE_META.cleaning.description)}
  canonicalPath={`${buildServicePath(serviceTypeToKey('cleaning'), 'he')}${subcategory ? `/${subcategory}` : ''}`}
  jsonLd={sub ? undefined : buildServicePageJsonLd({ serviceId: 'cleaning', name: t('services.cleaning.pageTitle', SERVICE_PAGE_META.cleaning.title), description: t('services.cleaning.desc', SERVICE_PAGE_META.cleaning.description), t })}
      />
      <ServiceBreadcrumb serviceId="cleaning" />
      <section className="service-header">
        <div className="container">
          <div className="service-title-section">
            <div className="service-hero-icon">
              <img
                src={SERVICE_PAGE_META.cleaning.heroImage}
                alt={SERVICE_PAGE_META.cleaning.heroAlt}
              />
            </div>
            <h1 className="service-title">{sub ? t(`cleaningHub.${sub.slug}.name`) : t('services.cleaning.pageTitle')}</h1>
          </div>
          {sub ? <p className="text-sub-desc">{t(`cleaningHub.${sub.slug}.desc`)}</p> : <ServiceHeaderSubtitle serviceId="cleaning" />}
          {subcategory && (
            <div className="text-sub-nav">
              <Link to={hubPath} className="text-sub-link">{t('cleaningHub.backToAll')}</Link>
              {sub && <Link to={`${hubPath}/${CLEANING_ALL_SLUG}`} className="text-sub-link">{t('cleaningHub.seeAll')}</Link>}
            </div>
          )}
        </div>
      </section>

      <FilterBar 
        serviceType="cleaning"
        onFiltersChange={handleFiltersChange}
        activeFilters={activeFilters}
        onLocationChange={handleLocationChange}
        selectedLocation={locationFilter}
      />

      <div className="results-section">
        <div className="results-container">
          <div className="results-summary">
            <div className="results-info">
              {loading ? (
           <div className="loading-text">{t('services.cleaning.searching')}</div>
              ) : error ? (
                <div className="error-text">{error}</div>
              ) : (
                <div className="results-count">
                  <strong>{specialty ? filteredProviders.length : resultsCount}</strong> {t('services.cleaning.found')}
                  {locationFilter.neighborhood && <span> {t('common.in')} <strong style={{color:'#dc2626',fontSize:'1.15em'}}>{locationFilter.neighborhood}</strong></span>}
  {!locationFilter.neighborhood && locationFilter.city && <span> {t('common.in')} <strong style={{color:'#dc2626',fontSize:'1.15em'}}>{locationFilter.city}</strong></span>}
</div>
              )}
            </div>
          </div>

          {sub && !loading && !error && rankedProviders.length > 0 && (
            <p className="text-sub-rank">{t('cleaningHub.rankNote')}</p>
          )}

          {loading ? (
            <div className="providers-loading">
              <div className="loading-spinner"></div>
            <p>{t('services.cleaning.loading')}</p>
            </div>
          ) : error ? (
            <div className="error-state">
                <h3>{t('common.dataLoadError')}</h3>
              <p>{error}</p>
             <button onClick={loadProviders} className="retry-btn">
  {t('common.tryAgain')}
</button>
            </div>
          ) : rankedProviders.length > 0 ? (
            <div className="providers-grid">
             {rankedProviders.map(provider => (
  <ProviderCard 
    key={provider.id}
    provider={provider}
    onOpenReviewModal={handleOpenReviewModal}
    highlightValues={activeFilters.cleaningTypes}
  />
))}
            </div>
          ) : (
            <div className="no-results">
             <h3>{t('services.cleaning.noResults')}</h3>
              {(locationFilter.city || locationFilter.neighborhood) && (
                <button 
                  onClick={() => setLocationFilter({ city: '', neighborhood: '', fullLocation: '' })}
                  className="expand-search-btn"
                >
 {t('common.searchAllCountry')}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {!sub && <ServiceIntro serviceId="cleaning" />}

      {!sub && <ServiceFaq serviceId="cleaning" />}

      <ReviewModal 
        isOpen={reviewModal.isOpen}
        onClose={handleCloseReviewModal}
        providerId={reviewModal.providerId}
        providerName={reviewModal.providerName}
        serviceType="cleaning"
        onReviewCreated={handleReviewCreated}
      />
    </div>
  );
};

export default CleaningPageClean;
