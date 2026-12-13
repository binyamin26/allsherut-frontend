import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Phone, MapPin } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import CallLeadModal from '../modals/CallLeadModal';
import { normalizeSportsSubjects, localizedSportName } from '../../utils/sportsSubjects';
import { translateFromMultipleCategories } from '../../utils/translationMapper';
import { getCleaningPrimary } from '../../utils/cleaningPrimary';

const MAX_ACTIVITIES_ON_CARD = 3;
const MAX_CLEANING_ON_CARD = 3;
const CLEANING_CATEGORIES = ['cleaningHome', 'cleaningOffice', 'cleaningSpecial', 'cleaningAdditional'];

const AVATAR_GRADIENTS = [
  'linear-gradient(145deg, #2563EB 0%, #1E3A8A 100%)',
  'linear-gradient(145deg, #0D9488 0%, #0F766E 100%)',
  'linear-gradient(145deg, #EA580C 0%, #C2410C 100%)',
  'linear-gradient(145deg, #7C3AED 0%, #5B21B6 100%)',
  'linear-gradient(145deg, #BE185D 0%, #9D174D 100%)',
  'linear-gradient(145deg, #0369A1 0%, #075985 100%)',
];

const getAvatarGradient = (name) => {
  if (!name) return AVATAR_GRADIENTS[0];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_GRADIENTS[Math.abs(hash) % AVATAR_GRADIENTS.length];
};

const getInitial = (name) => {
  if (!name) return '?';
  return name.trim()[0] || '?';
};

const isCloudinaryUrl = (u) => typeof u === 'string' && u.includes('res.cloudinary.com') && u.includes('/image/upload/');

// Logo rond enregistre en JPEG : la transparence a ete remplie de noir -> 4 coins noirs autour d'un centre clair.
// Detection sur une miniature 20x20 (necessite le CORS, que Cloudinary autorise). En cas d'echec : false.
const hasBlackCornersLightCenter = (img) => {
  try {
    const c = document.createElement('canvas');
    c.width = 20;
    c.height = 20;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, 20, 20);
    const lum = (x, y) => {
      const [r, g, b, a] = ctx.getImageData(x, y, 1, 1).data;
      return a < 200 ? 255 : 0.299 * r + 0.587 * g + 0.114 * b;
    };
    const corners = [lum(0, 0), lum(19, 0), lum(0, 19), lum(19, 19)];
    return corners.every((v) => v < 40) && lum(10, 10) > 150;
  } catch {
    return false;
  }
};

const ProviderCard = ({ provider, onOpenReviewModal, highlightValues }) => {
  const navigate = useNavigate();
  const { t, isRTL, currentLanguage } = useLanguage();
  const [callModal, setCallModal] = useState({ open: false, action: 'call' });

  const handleViewProfile = () => {
    navigate(`/provider/${provider.provider_id || provider.providerId || provider.id}`);
  };

  const handleReviewClick = () => {
    console.log('🔍 Review click - providerId:', provider.providerId, 'provider_id:', provider.provider_id, 'id:', provider.id);
    onOpenReviewModal(provider.providerId || provider.provider_id || provider.id, provider.name || provider.full_name);
  };

// 1. Définition sécurisée de l'URL de base du serveur
const baseUrl = import.meta.env.VITE_API_URL 
  ? import.meta.env.VITE_API_URL.replace('/api', '')
  : 'https://homesherut-backend.fly.dev';

// 2. Création de la variable 'imageUrl' UNIQUE et SÉCURISÉE
// ✅ Ne rajouter baseUrl QUE si l'URL n'est pas déjà complète
const imageUrl = provider.profile_image 
  ? (provider.profile_image.startsWith('http') 
      ? provider.profile_image 
      : `https://homesherut-backend.fly.dev/${provider.profile_image.replace(/\\/g, '/').replace(/^\/+/, '')}`)
  : null;

// 🔍 Log de contrôle (Ligne 36 de votre console)
console.log("ID:", provider.id, "Image calculée:", imageUrl);

// SUPPRIMEZ la ligne 'const fullImageUrl = imagePath...' qui faisait planter le site

  // Expérience
  const experience = provider.experience_years || provider.experience || 0;

  const reviewsCount = provider.reviewsCount || provider.reviews_count || 0;

  const formatRating = (rating) => {
    const num = parseFloat(rating);
    if (!rating || isNaN(num) || num === 0) return null;
    const rounded = Math.round(num * 100) / 100;
    if (rounded % 1 === 0) return String(rounded);
    return rounded.toFixed(2).replace(/0+$/, '');
  };
  const formattedRating = formatRating(provider.average_rating);

  // Ville avec logique כל ישראל
  const getCity = () => {
    const city = provider.city || provider.location?.city || provider.location || '';
    if (city === 'כל ישראל' || city === 'ישראל') {
      return 'כל ישראל';
    }
    return city;
  };

  // Neighborhood (ne pas afficher si כל ישראל)
  const getNeighborhood = () => {
    const neighborhood = provider.neighborhood || provider.location?.area || '';
    if (neighborhood === 'כל ישראל' || neighborhood === 'כל העיר') {
      return null;
    }
    return neighborhood;
  };

  // Sports & activités uniquement : disciplines proposées (football, boxe...) affichées sur la carte
  const getSportsActivities = () => {
    if ((provider.serviceType || provider.service_type) !== 'sports_activities') return [];
    const details = provider.service_details;
    return normalizeSportsSubjects(details?.subjects, details?.languages)
      .map(item => localizedSportName(item, currentLanguage));
  };
  const sportsActivities = getSportsActivities();

  // Ménage : prestations proposées, affichées sur la carte pour que le client voie ce que fait le prestataire.
  // highlightValues = prestations recherchées par le client (filtre actif) : elles passent en premier et sont mises en avant.
  const getCleaningTypes = () => {
    if ((provider.serviceType || provider.service_type) !== 'cleaning') return [];
    let types = provider.service_details?.cleaningTypes;
    if (typeof types === 'string') { try { types = JSON.parse(types); } catch (e) { types = []; } }
    if (!Array.isArray(types)) return [];
    const wanted = new Set(
      (Array.isArray(highlightValues) ? highlightValues : String(highlightValues || '').split(',')).map(v => String(v).trim()).filter(Boolean)
    );
    const primary = getCleaningPrimary(provider.service_details);
    const items = [...new Set(types.map(v => String(v).trim()).filter(Boolean))]
      .map(value => ({ value, match: wanted.has(value), primary: primary.includes(value), label: translateFromMultipleCategories(value, CLEANING_CATEGORIES, t) }));
    // Ordre : recherchée + spécialité, recherchée, spécialité, le reste
    const rank = (c) => (c.match ? 0 : 2) + (c.primary ? 0 : 1);
    return items.sort((a, b) => rank(a) - rank(b));
  };
  const cleaningTypes = getCleaningTypes();

 return (
  <>
  <div
    className="provider-card enhanced-card"
    dir={isRTL ? 'rtl' : 'ltr'}
    role="link"
    tabIndex={0}
    onClick={handleViewProfile}
    onKeyDown={(e) => { if (e.key === 'Enter') handleViewProfile(); }}
  >
    {(provider.verificationStatus || provider.verification_status) === 'pending' && (
      <div
        className="text-admin-pending-badge"
        style={{ background: '#FEF3C7', color: '#92400E', borderBottom: '1px solid #F59E0B', padding: '6px 10px', fontSize: '13px', fontWeight: 600, textAlign: 'center' }}
      >
        ⏳ {t('adminPendingBadge')}
      </div>
    )}
    <div className="card-vertical-body">
      <div className="card-avatar">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={provider.name || provider.full_name}
            className="provider-avatar-img"
            loading="lazy"
            crossOrigin={isCloudinaryUrl(imageUrl) ? 'anonymous' : undefined}
            onLoad={(e) => {
              // Logo / image large : on l'affiche en entier (sinon les bords sont rognes)
              const { naturalWidth: w, naturalHeight: h } = e.target;
              // Logo rond aux coins noirs (JPEG) : on le decoupe en cercle via Cloudinary (PNG transparent)
              const cur = e.target.currentSrc || e.target.src;
              if (isCloudinaryUrl(cur) && !cur.includes('/r_max/') && hasBlackCornersLightCenter(e.target)) {
                e.target.src = cur.replace('/image/upload/', '/image/upload/c_crop,w_0.975,h_0.975,g_center/r_max/w_480/f_png/');
                return;
              }
              if (w && h && w / h > 1.3) {
                e.target.classList.add('is-wide');
                // Cloudinary : on complete l'image en carre avec sa couleur dominante (logo sur fond noir -> carre noir,
                // au lieu d'une bande noire + du blanc). L'image obtenue est carree, donc pas de boucle onLoad.
                const src = e.target.currentSrc || e.target.src;
                if (src.includes('res.cloudinary.com') && src.includes('/image/upload/') && !src.includes('/upload/c_pad')) {
                  e.target.src = src.replace('/image/upload/', '/image/upload/c_pad,ar_1:1,b_auto,w_480/');
                }
              }
              // Portrait tres haut (photo en pied) : le visage n'est pas tout en haut, on recadre plus bas
              if (w && h && w / h < 0.6) e.target.classList.add('is-tall');
            }}
            onError={(e) => {
              // Si le mode CORS echoue, on retente une fois l'image normalement avant d'afficher les initiales
              if (e.target.crossOrigin && !e.target.dataset.retried) {
                e.target.dataset.retried = '1';
                e.target.removeAttribute('crossorigin');
                const s = e.target.src;
                e.target.src = s;
                return;
              }
              e.target.style.display = 'none';
              e.target.nextSibling.style.display = 'flex';
            }}
          />
        ) : null}
        <div
          className="text-avatar-initials"
          style={{
            display: imageUrl ? 'none' : 'flex',
            background: getAvatarGradient(provider.name || provider.full_name),
          }}
        >
          {getInitial(provider.name || provider.full_name)}
        </div>
      </div>

      <div className="card-vertical-info">
        <h3 className="provider-name">{provider.name || provider.full_name}</h3>
        {sportsActivities.length > 0 && (
          <div className="text-card-activities" title={sportsActivities.join(', ')}>
            {sportsActivities.slice(0, MAX_ACTIVITIES_ON_CARD).join(' · ')}
            {sportsActivities.length > MAX_ACTIVITIES_ON_CARD && ` +${sportsActivities.length - MAX_ACTIVITIES_ON_CARD}`}
          </div>
        )}
        {cleaningTypes.length > 0 && (
          <div className="text-card-chips" title={cleaningTypes.map(c => c.label).join(', ')}>
            {cleaningTypes.slice(0, MAX_CLEANING_ON_CARD).map(c => (
              <span key={c.value} className={`text-card-chip ${c.match ? 'is-match' : ''} ${c.primary ? 'is-primary' : ''}`}>{c.label}</span>
            ))}
            {cleaningTypes.length > MAX_CLEANING_ON_CARD && (
              <span className="text-card-chip is-more">+{cleaningTypes.length - MAX_CLEANING_ON_CARD}</span>
            )}
          </div>
        )}
        <div className="rating-stars">
          {reviewsCount > 0 && formattedRating ? (
            <>
              <span className="rating-lbl">{t('card.ratingLabel')}</span>
              <span className="rating-num">{formattedRating}</span>
              <svg width="17" height="17" viewBox="0 0 13 13" fill="#f59e0b" xmlns="http://www.w3.org/2000/svg" style={{flexShrink:0, filter: 'drop-shadow(0 1px 2px rgba(245,158,11,0.4))'}}>
                <polygon points="6.5,0.5 7.558,5.044 12.207,4.646 8.212,7.056 10.027,11.354 6.5,8.3 2.973,11.354 4.788,7.056 0.793,4.646 5.442,5.044" />
              </svg>
              <span className="rating-dot">·</span>
              <span className="reviews-count">{reviewsCount} {t('card.reviews')}</span>
            </>
          ) : (
            <span className="reviews-count no-rating">—</span>
          )}
        </div>
        <div className="location-info">
          <MapPin size={12} strokeWidth={2} />
          <strong>{getCity()}</strong>
          {getNeighborhood() && <strong> · {getNeighborhood()}</strong>}
        </div>
      </div>
    </div>

    <div className="card-footer">
      <div className="action-buttons" dir={isRTL ? 'rtl' : 'ltr'}>
        <button className="call-provider-btn" onClick={(e) => {
          e.stopPropagation();
          if (provider.phone) {
            setCallModal({ open: true, action: 'call' });
          }
        }}>
          <Phone size={15} />
          <span>{t('card.contact')}</span>
        </button>
      </div>
    </div>
  </div>

    <CallLeadModal
      isOpen={callModal.open}
      onClose={() => setCallModal({ open: false, action: 'call' })}
      providerId={provider.provider_id || provider.providerId || provider.id}
      providerPhone={provider.phone}
      providerName={provider.name || provider.full_name}
      serviceName={provider.serviceLabel || provider.service_name || provider.serviceName || provider.service_type || provider.serviceType || ''}
      action={callModal.action}
    />
  </>
);
};

export default ProviderCard;