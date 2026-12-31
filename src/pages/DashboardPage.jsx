import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { 
  User, 
  Star, 
  Clock, 
  Heart,
  Settings,
  MessageCircle,
  Calendar,
  TrendingUp,
  Award,
  Phone,
  Eye,
  Baby,
  Home,
  Scissors,
  PawPrint,
  BookOpen,
  Plus,
  Edit,
  BarChart3,
  ClipboardCheck,
  ArrowLeftRight,
  ChevronDown,
  ChevronUp,
  Shield,
  Check,
  EyeOff,
  Lock,
  CheckCircle,
  AlertCircle,
  AlertTriangle,
  ThumbsUp,
  Mail,
  MapPin,
  X,
  Save,
  XCircle,
  Camera,
   LayoutGrid,
   Briefcase,
   Loader,
   Search,
   ChevronRight,
   DollarSign,
  Calculator,
  Bone,
  Pin,
  Hand,
  Droplet,
  Undo2,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getGalleryLimit } from '../data/galleryLimits';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ResponseModal from '../components/modals/ResponseModal';
import { getAllCities, getNeighborhoodsByCity } from '../data/israelLocations.js';
import DeleteAccountModal from '../components/modals/DeleteAccountModal';
// PAIEMENT DÉSACTIVÉ - RÉACTIVER QUAND SITE PAYANT
// import CancelSubscriptionModal from '../components/modals/CancelSubscriptionModal';
import ServiceDetailsEditor from '../components/dashboard/ServiceDetailsEditor';
import ProfileCompletionCard, { GALLERY_OPTIONAL_SERVICES } from '../components/dashboard/ProfileCompletionCard';
import ClientReferencesCard from '../components/dashboard/ClientReferencesCard';
import { isPricingRequired } from '../utils/pricingRequirement';
import { realDescription as toRealDescription } from '../utils/autoDescription';
import LeadReportTab from '../components/dashboard/LeadReportTab';
import AdminLeadReportsTab from '../components/dashboard/AdminLeadReportsTab';
import serviceFieldsConfig from '../components/config/serviceFieldsConfig';
import ServiceDetailsForm from '../components/services/ServiceDetailsForm';
import DeleteServiceModal from '../components/modals/DeleteServiceModal';
import DeleteListingModal from '../components/modals/DeleteListingModal';
import { useLanguage } from '../context/LanguageContext';
import RecruitmentForm from '../components/recruitment/RecruitmentForm';
import CustomDropdown from '../components/common/CustomDropdown';
import { getServiceDetailsErrors } from '../utils/serviceDetailsValidation';

const ALL_SERVICE_KEYS = [
  'plumbing','electrician','locksmith','painting','air_conditioning','drywall',
  'aluminum','metalwork','glass_works','gas_technician','waterproofing','carpentry','handyman','mechanic','contractor',
  'moving','gardening','pest_control','cleaning','laundry','property_management',
  'home_organization','event_decoration','event_entertainment','event_equipment_rental','event_food_stands','dj','private_chef','catering','pastry',
  'photographer','tutoring','sports_activities','babysitting','petcare','eldercare','driver','doula','art_therapy','kinesiology','accountant','osteopath','acupuncture','massage','water_systems',
  'security_cameras','security_alarms','intercom_access','networking','audio_systems','smart_home'
];

// Définition des icônes de services
const serviceIcons = {
  accountant: Calculator,
  osteopath: Bone,
  acupuncture: Pin,
  massage: Hand,
  water_systems: Droplet,
  babysitting: Baby,
  cleaning: Home,
  gardening: Scissors,
  petcare: PawPrint,
  tutoring: BookOpen,
  sports_activities: Heart,
  eldercare: User
};

// Définition des logos de services
const serviceImages = {
  babysitting: '/images/logo bbsit.jpg',
  cleaning: '/images/logo nikayon.jpg',
  gardening: '/images/logo jardinage.jpg',
  petcare: '/images/logo chien.jpg',
  tutoring: '/images/tutoring-emblem-gold-v4.jpg',
  sports_activities: '/images/logo sport.jpg',
  eldercare: '/images/logo kashishims.jpg',
  laundry: '/images/logo kvissa.png',
  property_management: '/images/logo nihoul dirot.jpg',
  electrician: '/images/logo electricien.jpg',
  plumbing: '/images/logo plomberie.jpg',
  air_conditioning: '/images/logo clim.jpg',
  gas_technician: '/images/logo gaz.jpg',
  drywall: '/images/logo placo.jpg',
  carpentry: '/images/logo menuisier.jpg',
  home_organization: '/images/logo rangement.jpg',
  event_entertainment: '/images/logo magicien.jpg',
  event_equipment_rental: '/images/logo loc.jpg',
  event_food_stands: '/images/logo stands.jpg',
  dj: '/images/logo DJ.jpg',
  private_chef: '/images/logo chef prati.jpg',
  catering: '/images/logo chef.jpg',
  pastry: '/images/logo p et f.jpg',
  painting: '/images/logo peinture.jpg',
  waterproofing: '/images/logo itoum.jpg',
  contractor: '/images/logo kablan.jpg',
  aluminum: '/images/logo aluminium.jpg',
  glass_works: '/images/logo verre.jpg',
  locksmith: '/images/logo serrure.jpg',
  moving: '/images/logo ovala.jpg',
  photographer: '/images/logo photographe.jpg',
  event_decoration: '/images/logo deco.jpg',
  pest_control: '/images/logo desinctisation.jpg',
  handyman: '/images/logo indimane.jpg',
  mechanic: '/images/logo garagiste.jpg',
  metalwork: '/images/logo fer.jpg',
  driver: '/images/logo driver.jpg',
  doula: '/images/WhatsApp Image 2026-10-25 at 16.49.48.jpeg',
  art_therapy: '/images/art-therapy-logo.jpg',
  kinesiology: '/images/kinesiology-logo.jpg',
  accountant: '/images/accountant-logo.jpg',
  osteopath: '/images/osteopath-logo.jpg',
  acupuncture: '/images/acupuncture-logo-gold.jpg',
  massage: '/images/massage-logo.jpg',
  water_systems: '/images/water-systems-kitchen.jpg',
  smart_home: '/images/Gemini_Generated_Image_fd1bjpfd1bjpfd1b (1).jpg',
  security_cameras: '/images/Gemini_Generated_Image_aecn7caecn7caecn (1).jpg',
  security_alarms: '/images/Gemini_Generated_Image_2mk58u2mk58u2mk5 (1).jpg',
  intercom_access: '/images/Gemini_Generated_Image_s1atfas1atfas1at (1).jpg',
  audio_systems: '/images/Gemini_Generated_Image_wyik01wyik01wyik (1).jpg',
  networking: '/images/Gemini_Generated_Image_uexbs0uexbs0uexb (1).jpg'
};

const ServiceIconDisplay = ({ svcType }) => {
  const [imgError, setImgError] = useState(false);
  const imgSrc = serviceImages[svcType];
  const FallbackIcon = serviceIcons[svcType] || User;
  if (imgSrc && !imgError) {
    return <img src={imgSrc} alt="" onError={() => setImgError(true)} />;
  }
  return <FallbackIcon size={60} color="#9ca3af" />;
};

// Empreinte d'une liste de tarifs (ordre, type, nom, prix) pour détecter les modifications non enregistrées
const serializePricing = (items) => JSON.stringify(
  items.map(i => [i.is_title ? 1 : 0, (i.service_name || '').trim(), i.is_title ? '' : (i.price || '').trim()])
);

const DashboardPage = () => {
const {user, isAuthenticated, isSubscriptionExpired, getMyReviews, apiCall, updateProfile, uploadProfileImage, deleteProfileImage, switchService, deleteService, changePassword, uploadGalleryImage, deleteGalleryImage, refreshUser} = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  
const userData = useMemo(() => {
  if (!user) return null;

  const serviceDetails = user.providerProfile?.serviceDetails || {};
  const displayFirstName = serviceDetails.service_first_name || user.first_name || user.firstName || '';
  const displayLastName = serviceDetails.service_last_name !== undefined
    ? serviceDetails.service_last_name
    : (user.last_name || user.lastName || '');

  return {
    ...user,
    firstName: displayFirstName,
    lastName: displayLastName,
    first_name: displayFirstName,
    last_name: displayLastName,
    serviceType: user.service_type || user.providerProfile?.service_type,
    serviceDetails: serviceDetails,
    workingAreas: user.providerProfile?.workingAreas || []
  };
}, [user]);

  
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState(() => searchParams.get('tab') || 'overview');
  const [activeService, setActiveService] = useState(null);
  const galleryLimit = getGalleryLimit(activeService || userData?.serviceType);
  const [stats, setStats] = useState({});
  const [recentActivity, setRecentActivity] = useState([]);

  const [myReviews, setMyReviews] = useState([]);
  const [refsCount, setRefsCount] = useState(0);
  const [reviewsLoading, setReviewsLoading] = useState(false);

  const [leadReport, setLeadReport] = useState(null); // compteurs du compte rendu par lead (pastille de l'onglet)

  const [isMobile, setIsMobile] = useState(window.innerWidth < 640);

  // Recrutement
  const [myListings, setMyListings] = useState([]);
  const [recruitmentLoading, setRecruitmentLoading] = useState(false);
  const [recruitmentSaving, setRecruitmentSaving] = useState(false);
  const [recruitmentDeleting, setRecruitmentDeleting] = useState(false);
  const [editingListing, setEditingListing] = useState(null); // null = no edit, {} = create new, {...} = edit existing
  const [listingServiceType, setListingServiceType] = useState('');
  const [recruitmentDetails, setRecruitmentDetails] = useState({});
  const [recruitmentErrors, setRecruitmentErrors] = useState({});
  const [recruitmentMsg, setRecruitmentMsg] = useState({ type: '', text: '' });
  const [responseModal, setResponseModal] = useState({
    isOpen: false,
    reviewData: null
  });

  const [deleteServiceModal, setDeleteServiceModal] = useState({
    isOpen: false,
    serviceType: null
  });

  // Suppression d'une offre de recrutement
  const [deleteListingModal, setDeleteListingModal] = useState({ isOpen: false, id: null });

  // Ajout d'un nouveau service
  const [addServiceModal, setAddServiceModal] = useState(false);
  const [addServiceStep, setAddServiceStep] = useState(1);
  const [addServiceType, setAddServiceType] = useState('');
  const [addServiceSeeking, setAddServiceSeeking] = useState('clients');
  const [addServiceDetails, setAddServiceDetails] = useState({});
  const [addServiceLoading, setAddServiceLoading] = useState(false);
  const [addServiceMsg, setAddServiceMsg] = useState({ type: '', text: '' });
  const [addServiceErrors, setAddServiceErrors] = useState({});

  // Tarifs
  const [pricingItems, setPricingItems] = useState([]);
  const [pricingLoading, setPricingLoading] = useState(false);
  const [pricingLoaded, setPricingLoaded] = useState(false);
  const [pricingPopupDismissed, setPricingPopupDismissed] = useState(false);
  const [pricingSaving, setPricingSaving] = useState(false);
  const [pricingMsg, setPricingMsg] = useState({ type: '', text: '' });
  const [pricingErrors, setPricingErrors] = useState({});
  const [pricingInsertAt, setPricingInsertAt] = useState(null); // index du "+" ouvert entre deux lignes
  const [pricingBaseline, setPricingBaseline] = useState('[]'); // snapshot sérialisé de la dernière version enregistrée
  const [pricingSaved, setPricingSaved] = useState(false); // "Enregistré" affiché brièvement
  const [pricingSaveError, setPricingSaveError] = useState('');
  const [pricingUndo, setPricingUndo] = useState([]); // pile de suppressions annulables [{ item, index }]
  const [pricingFocusKey, setPricingFocusKey] = useState(null); // ligne à focus/scroller après ajout
  const [leavePrompt, setLeavePrompt] = useState(null); // { action } : confirmation avant de quitter avec des modifs non enregistrées
  const pricingBaselineItemsRef = useRef([]);
  const pricingDirtyRef = useRef(false);
  const pricingUndoTimer = useRef(null);
  const pricingSavedTimer = useRef(null);
  const leavingRef = useRef(false); // true quand on quitte volontairement via le bouton Retour

  // Modifications non enregistrées ? (uniquement sur l'onglet tarifs, une fois les données chargées)
  const pricingDirty = activeTab === 'pricing' && pricingLoaded && !pricingLoading
    && serializePricing(pricingItems) !== pricingBaseline;
  pricingDirtyRef.current = pricingDirty;

  // L'admin n'a pas de profil personnel (onglet vide) : on l'ouvre directement sur son suivi
  useEffect(() => {
    if (userData?.role === 'admin' && activeTab === 'overview') setActiveTab('admin-leads');
  }, [userData?.role, activeTab]);
  const pricingBarVisible = pricingDirty || pricingSaving || pricingSaved || !!pricingSaveError || pricingUndo.length > 0;

  // Fermeture / rechargement de la page avec des modifications en cours
  useEffect(() => {
    if (!pricingDirty) return undefined;
    const onBeforeUnload = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [pricingDirty]);

  // Bouton Retour du navigateur : une entrée d'historique "sentinelle" absorbe le retour,
  // on la remet aussitôt (on reste sur la page) puis on demande confirmation.
  useEffect(() => {
    if (!pricingDirty) return undefined;
    window.history.pushState({ pricingGuard: true }, '', window.location.href);
    const onPopState = () => {
      window.history.pushState({ pricingGuard: true }, '', window.location.href);
      setLeavePrompt({
        action: () => {
          leavingRef.current = true;
          window.history.go(-2); // sentinelle + page tarifs
        },
      });
    };
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      // Plus de modifications en cours : retirer la sentinelle pour ne pas ajouter un "Retour" inutile
      if (!leavingRef.current && window.history.state?.pricingGuard) window.history.back();
    };
  }, [pricingDirty]);

  // Clic sur un lien interne (menu, logo...) avec des modifications en cours : demander confirmation
  useEffect(() => {
    if (!pricingDirty) return undefined;
    const onClickCapture = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target?.closest?.('a[href]');
      if (!a || (a.target && a.target !== '_self')) return;
      const href = a.getAttribute('href');
      if (!href || !href.startsWith('/') || href.startsWith('//')) return;
      e.preventDefault();
      e.stopPropagation();
      setLeavePrompt({ action: () => navigate(href) });
    };
    document.addEventListener('click', onClickCapture, true);
    return () => document.removeEventListener('click', onClickCapture, true);
  }, [pricingDirty, navigate]);

  // Après l'ajout d'une ligne : scroller jusqu'à elle et placer le curseur dans son champ
  useEffect(() => {
    if (pricingFocusKey === null) return undefined;
    const raf = requestAnimationFrame(() => {
      const row = document.querySelector(`[data-pricing-key="${pricingFocusKey}"]`);
      if (row) {
        row.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const input = row.querySelector('input');
        if (input) input.focus({ preventScroll: true });
      }
      setPricingFocusKey(null);
    });
    return () => cancelAnimationFrame(raf);
  }, [pricingFocusKey]);

  useEffect(() => () => {
    clearTimeout(pricingUndoTimer.current);
    clearTimeout(pricingSavedTimer.current);
  }, []);

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  });
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [errors, setErrors] = useState({});

  const [deleteAccountModal, setDeleteAccountModal] = useState(false);
// PAIEMENT DÉSACTIVÉ - RÉACTIVER QUAND SITE PAYANT
// const [cancelSubscriptionModal, setCancelSubscriptionModal] = useState({ isOpen: false, serviceType: null });

  const [hasDeletionScheduled, setHasDeletionScheduled] = useState(false);
  const [deletionDate, setDeletionDate] = useState(null);

  const [isEditingName, setIsEditingName] = useState(false);
  const [nameFormData, setNameFormData] = useState({ firstName: '', lastName: '' });
  const [nameEditLoading, setNameEditLoading] = useState(false);

  const [isEditMode, setIsEditMode] = useState(false);
  const [editFormData, setEditFormData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    whatsappDifferent: false,
    noWhatsapp: false,
    whatsappPhone: '',
    email: '',
    description: '',
    experienceYears: '',
    availability: [],
    languages: [],
    workingAreas: [],
    serviceDetails: {}
  });
  const [editLoading, setEditLoading] = useState(false);

  const [cities, setCities] = useState([]);
  const [selectedCity, setSelectedCity] = useState('');
  const [availableNeighborhoods, setAvailableNeighborhoods] = useState([]);
  const [locationMode, setLocationMode] = useState('');

  const ezorim = ['מרכז', 'שרון', 'שפלה', 'ירושלים', 'צפון', 'חיפה', 'דרום', 'יהודה ושומרון'];
  const ezorLabel = (ezor) => (ezorim.includes(ezor) ? t(`dashboard.areas.ezor.${ezorim.indexOf(ezor)}`) : ezor);
  const locationModes = [
    { value: 'israel',       label: t('dashboard.areas.mode.israel') },
    { value: 'ezor',         label: t('dashboard.areas.mode.ezor') },
    { value: 'city',         label: t('dashboard.areas.mode.city') },
    { value: 'neighborhood', label: t('dashboard.areas.mode.neighborhood') },
  ];

  const handleLocationModeChange = (newMode) => {
    setLocationMode(newMode);
    setSelectedCity('');
    setAvailableNeighborhoods([]);
    if (newMode === 'israel') {
      handleEditInputChange('workingAreas', [{ city: 'ישראל', neighborhood: 'כל ישראל' }]);
    } else {
      handleEditInputChange('workingAreas', []);
    }
  };

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [showAvatarActions, setShowAvatarActions] = useState(false);
  const [hasSeenServiceTabs, setHasSeenServiceTabs] = useState(() =>
    localStorage.getItem('seenServiceTabs') === 'true'
  );
  const [showServiceDropdown, setShowServiceDropdown] = useState(false);
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0, width: 0 });
  const [hasSeenServiceCard, setHasSeenServiceCard] = useState(() =>
    localStorage.getItem('seenServiceCard') === 'true'
  );
  const serviceCardRef = React.useRef(null);
  const [galleryUploading, setGalleryUploading] = useState(false);
const [galleryError, setGalleryError] = useState('');
// Sections de galerie : titres créés mais pas encore de photo (persistés au 1er upload), nouveau titre saisi, renommage en cours
const [pendingSectionTitles, setPendingSectionTitles] = useState([]);
const [newSectionTitle, setNewSectionTitle] = useState('');
const [editingSection, setEditingSection] = useState(null);
const [addingSection, setAddingSection] = useState(false);

  const avatarRef = React.useRef(null);

useEffect(() => {
  const handleClickOutside = (e) => {
    if (avatarRef.current && !avatarRef.current.contains(e.target)) {
      setShowAvatarActions(false);
    }
    if (serviceCardRef.current && !serviceCardRef.current.contains(e.target)) {
      setShowServiceDropdown(false);
    }
  };
  document.addEventListener('click', handleClickOutside);
  return () => document.removeEventListener('click', handleClickOutside);
}, []);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/');
    }
    console.log('🔍 user.providerProfile:', user?.providerProfile);
  console.log('🔍 profile_image:', user?.providerProfile?.profile_image);
  console.log('🔍 userData:', userData);
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    const israeliCities = getAllCities();
    setCities(israeliCities);
  }, []);

  useEffect(() => {
    if (selectedCity) {
      const neighborhoods = getNeighborhoodsByCity(selectedCity);
      setAvailableNeighborhoods(neighborhoods);
    } else {
      setAvailableNeighborhoods([]);
    }
  }, [selectedCity]);

  const mockStats = {
    client: {
      totalContacts: 12,
      favoriteProviders: 5,
      reviewsGiven: 3
    },
    provider: {
      totalViews: 156,
      contactsReceived: 23,
      averageRating: 4.8,
      totalEarnings: 2340,
      completedJobs: 45,
      responseRate: 98
    }
  };

  const mockRecentActivity = {
    client: [
      { type: 'contact', provider: 'שרה כהן', service: 'בייביסיטר', date: '2025-08-22', status: 'completed' },
      { type: 'review', provider: 'מירי אבן', service: 'ניקיון', rating: 5, date: '2025-08-20' },
      { type: 'favorite', provider: 'אחמד מחמוד', service: 'גינון', date: '2025-08-18' }
    ],
    provider: [
      { type: 'contact_received', client: 'רות לוי', service: userData?.serviceType, date: '2025-08-23', status: 'responded' },
      { type: 'review_received', client: 'דוד כהן', rating: 5, date: '2025-08-21' },
      { type: 'profile_view', count: 12, date: '2025-08-20' }
    ]
  };

  useEffect(() => {
    setStats(userData?.role === 'provider' ? mockStats.provider : mockStats.client);
    setRecentActivity(userData?.role === 'provider' ? mockRecentActivity.provider : mockRecentActivity.client);
  }, [user]);

  useEffect(() => {
    if (userData?.scheduled_deletion_date) {
      setHasDeletionScheduled(true);
      setDeletionDate(new Date(userData.scheduled_deletion_date));
    } else {
      setHasDeletionScheduled(false);
      setDeletionDate(null);
    }
  }, [userData]);

const loadMyReviews = async () => {
    if (user?.role !== 'provider') return;
    
    setReviewsLoading(true);
    try {
      const serviceToLoad = activeService || user.service_type;
      console.log('📥 Chargement avis pour service:', serviceToLoad); // ← AJOUTER
      
      const result = await getMyReviews({
        page: 1,
        limit: 20,
        sort: 'createdAt',
        order: 'desc',
        service_type: serviceToLoad
      });
      
      console.log('📥 Résultat avis:', result); // ← AJOUTER
      
      if (result.success && result.data && result.data.reviews) {
        setMyReviews(result.data.reviews);
      } else if (result.success) {
        setMyReviews([]);
      } else {
        console.error('Erreur chargement avis:', result.message);
        setMyReviews([]);
      }
    } catch (error) {
      console.error('Erreur chargement avis:', error);
      setMyReviews([]);
    } finally {
      setReviewsLoading(false);
    }
  };

  const loadLeadReportSummary = async () => {
    if (user?.role !== 'provider') return;
    try {
      const result = await apiCall('/contact-clicks/report-summary', 'GET');
      if (result?.success) setLeadReport(result.report);
    } catch (e) {
      console.error('Erreur résumé compte rendu:', e);
    }
  };

  const loadMyListings = async () => {
    if (user?.role !== 'provider') return;
    setRecruitmentLoading(true);
    try {
      const token = localStorage.getItem('homesherut_token');
      const res = await fetch('/api/recruitment/my/listings', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) setMyListings(data.data?.listings || []);
    } catch (err) {
      console.error('loadMyListings error:', err);
    } finally {
      setRecruitmentLoading(false);
    }
  };

  const loadMyPricing = async () => {
    if (user?.role !== 'provider') return;
    // Ne jamais écraser des modifications non enregistrées par un rechargement en arrière-plan
    if (pricingDirtyRef.current) return;
    setPricingLoading(true);
    setPricingLoaded(false);
    try {
      const token = localStorage.getItem('homesherut_token');
      const activeProviderId = userData?.providerProfile?.id;
      const url = activeProviderId ? `/api/pricing/my?providerId=${activeProviderId}` : '/api/pricing/my';
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        applyServerPricing(data.data);
        setPricingLoaded(true);
      }
    } catch (err) {
      console.error('loadMyPricing error:', err);
      setPricingMsg({ type: 'error', text: t('pricing.loadError') });
    } finally {
      setPricingLoading(false);
    }
  };

  // Applique la liste renvoyée par le serveur : c'est aussi la nouvelle référence "enregistré"
  const applyServerPricing = (rows) => {
    const mapped = rows.map(item => ({ ...item, _key: item.id }));
    pricingBaselineItemsRef.current = mapped;
    setPricingBaseline(serializePricing(mapped));
    setPricingItems(mapped);
    setPricingUndo([]);
  };

  const clearPricingUndo = () => {
    clearTimeout(pricingUndoTimer.current);
    setPricingUndo([]);
  };

  // index === null -> ajoute à la fin
  const handleInsertPricingItem = (index, isTitle) => {
    const newItem = { _key: Date.now(), service_name: '', price: '', is_title: isTitle, _isNew: true };
    setPricingItems(prev => {
      const at = index === null || index > prev.length ? prev.length : Math.max(0, index);
      return [...prev.slice(0, at), newItem, ...prev.slice(at)];
    });
    setPricingInsertAt(null);
    setPricingFocusKey(newItem._key);
    setPricingSaveError('');
    clearPricingUndo(); // les positions mémorisées ne seraient plus exactes
  };

  const handleAddPricingRow = () => handleInsertPricingItem(null, false);
  const handleAddPricingTitle = () => handleInsertPricingItem(null, true);

  const handleMovePricingRow = (key, direction) => {
    clearPricingUndo(); // les positions mémorisées ne seraient plus exactes
    setPricingSaveError('');
    setPricingItems(prev => {
      const i = prev.findIndex(item => item._key === key);
      const j = i + direction;
      if (i === -1 || j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  };

  // "+" entre deux lignes → insère un service ou un titre à cette position exacte
  const renderPricingInsert = (index) => {
    const open = pricingInsertAt === index;
    return (
      <div key={`ins-${index}`} className={`pricing-insert-gap${open ? ' is-open' : ''}`}>
        {open ? (
          <div className="pricing-insert-menu">
            <button type="button" onClick={() => handleInsertPricingItem(index, false)}>
              <Plus size={13} /> {t('pricing.serviceNameLabel')}
            </button>
            <button type="button" onClick={() => handleInsertPricingItem(index, true)}>
              <Plus size={13} /> {t('pricing.sectionLabel')}
            </button>
            <button
              type="button"
              className="pricing-insert-close"
              onClick={() => setPricingInsertAt(null)}
              aria-label="X"
            >
              <X size={13} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="pricing-insert-btn"
            onClick={() => setPricingInsertAt(index)}
            title={t('pricing.insertHere')}
            aria-label={t('pricing.insertHere')}
          >
            <Plus size={14} />
          </button>
        )}
      </div>
    );
  };

  // Groupe monter / descendre / supprimer d'une ligne de tarif
  const renderPricingRowControls = (item, idx) => (
    <div className="pricing-row-controls">
      <div className="pricing-move-group">
        <button
          type="button"
          className="pricing-move-btn"
          disabled={idx === 0}
          onClick={() => handleMovePricingRow(item._key, -1)}
          title={t('pricing.moveUp')}
          aria-label={t('pricing.moveUp')}
        >
          <ChevronUp size={14} />
        </button>
        <button
          type="button"
          className="pricing-move-btn"
          disabled={idx === pricingItems.length - 1}
          onClick={() => handleMovePricingRow(item._key, 1)}
          title={t('pricing.moveDown')}
          aria-label={t('pricing.moveDown')}
        >
          <ChevronDown size={14} />
        </button>
      </div>
      <button
        type="button"
        onClick={() => handleDeletePricingRow(item._key)}
        title={t('pricing.delete')}
        aria-label={t('pricing.delete')}
        className="pricing-delete-btn"
      >
        <XCircle size={15} />
      </button>
    </div>
  );

  const handlePricingRowChange = (key, field, value) => {
    setPricingItems(prev => prev.map(item => item._key === key ? { ...item, [field]: value } : item));
    if (pricingErrors[`${key}_${field}`]) {
      setPricingErrors(prev => { const next = { ...prev }; delete next[`${key}_${field}`]; return next; });
    }
  };

  // Suppression locale uniquement (rien n'est enregistré avant "Enregistrer") + annulation possible
  const handleDeletePricingRow = (key) => {
    const index = pricingItems.findIndex(item => item._key === key);
    if (index === -1) return;
    const item = pricingItems[index];
    setPricingItems(prev => prev.filter(i => i._key !== key));
    setPricingUndo(prev => [...prev, { item, index }]);
    setPricingSaveError('');
    clearTimeout(pricingUndoTimer.current);
    pricingUndoTimer.current = setTimeout(() => setPricingUndo([]), 7000);
  };

  // Restaure la dernière ligne supprimée exactement à son ancienne position
  const handleUndoPricingDelete = () => {
    const last = pricingUndo[pricingUndo.length - 1];
    if (!last) return;
    setPricingItems(prev => {
      const at = Math.min(last.index, prev.length);
      return [...prev.slice(0, at), last.item, ...prev.slice(at)];
    });
    const rest = pricingUndo.slice(0, -1);
    setPricingUndo(rest);
    clearTimeout(pricingUndoTimer.current);
    if (rest.length) pricingUndoTimer.current = setTimeout(() => setPricingUndo([]), 7000);
  };

  // Abandonne les modifications : retour à la dernière version enregistrée
  const discardPricingChanges = () => {
    setPricingItems(pricingBaselineItemsRef.current.map(i => ({ ...i })));
    setPricingErrors({});
    setPricingSaveError('');
    clearPricingUndo();
  };

  // Exécute action tout de suite, ou après confirmation s'il reste des tarifs non enregistrés
  const requestLeavePricing = (action) => {
    if (pricingDirtyRef.current) {
      setLeavePrompt({ action });
      return;
    }
    action();
  };
  const requestTab = (tab) => requestLeavePricing(() => setActiveTab(tab));

  const confirmLeavePricing = () => {
    const action = leavePrompt?.action;
    setLeavePrompt(null);
    discardPricingChanges();
    if (action) action();
  };

  const handleSavePricing = async () => {
    const errs = {};
    pricingItems.forEach(item => {
      if (item.is_title) {
        if (!item.service_name?.trim()) errs[`${item._key}_service_name`] = t('pricing.validation.titleRequired');
      } else {
        if (!item.service_name?.trim()) errs[`${item._key}_service_name`] = t('pricing.validation.nameRequired');
        if (!item.price?.trim()) errs[`${item._key}_price`] = t('pricing.validation.priceRequired');
      }
    });
    if (Object.keys(errs).length > 0) {
      setPricingErrors(errs);
      // Amène la première ligne en erreur à l'écran
      const firstBad = pricingItems.find(item => errs[`${item._key}_service_name`] || errs[`${item._key}_price`]);
      if (firstBad) {
        setTimeout(() => {
          document.querySelector(`[data-pricing-key="${firstBad._key}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 50);
      }
      return;
    }
    setPricingErrors({});
    setPricingSaveError('');
    setPricingSaving(true);
    try {
      const token = localStorage.getItem('homesherut_token');
      const res = await fetch('/api/pricing/my', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          providerId: userData?.providerProfile?.id,
          items: pricingItems.map(({ service_name, price, is_title }) => ({ service_name, price, is_title: !!is_title })),
        })
      });
      const data = await res.json();
      if (data.success) {
        applyServerPricing(data.data);
        setPricingSaved(true);
        clearTimeout(pricingSavedTimer.current);
        pricingSavedTimer.current = setTimeout(() => setPricingSaved(false), 3000);
        // Les tarifs sont un critère du profil : la fiche a pu passer en "verified"
        if (data.verificationStatus === 'verified' && userData?.providerProfile?.verification_status === 'pending') {
          refreshUser?.();
        }
      } else {
        setPricingSaveError(data.message || t('pricing.saveError'));
      }
    } catch (err) {
      setPricingSaveError(t('pricing.saveError'));
    } finally {
      setPricingSaving(false);
    }
  };

  const handleSaveListing = async () => {
    const rd = recruitmentDetails;
    const errs = {};
    if (!rd.contract_type) errs['recruitment.contract_type'] = t('recruitment.error.contract_type');
    if (!rd.salary?.trim()) errs['recruitment.salary'] = t('recruitment.error.salary');
    if (!rd.payment_type) errs['recruitment.payment_type'] = t('recruitment.error.payment_type');
    if (!rd.availability_days?.length) errs['recruitment.availability_days'] = t('recruitment.error.availability_days');
    if (!rd.availability_hours?.length) errs['recruitment.availability_hours'] = t('recruitment.error.availability_hours');
    if (!rd.experience_required) errs['recruitment.experience_required'] = t('recruitment.error.experience_required');
    if (!rd.description?.trim()) errs['recruitment.description'] = t('recruitment.error.description');
    if (Object.keys(errs).length > 0) {
      setRecruitmentErrors(errs);
      setTimeout(() => {
        const firstError = document.querySelector('.error-text');
        if (firstError) firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 80);
      return;
    }
    setRecruitmentErrors({});
    setRecruitmentSaving(true);
    try {
      const token = localStorage.getItem('homesherut_token');
      const isEdit = editingListing?.id;
      const url = isEdit ? `/api/recruitment/${editingListing.id}` : '/api/recruitment';
      const method = isEdit ? 'PUT' : 'POST';
      const serviceType = listingServiceType || activeService || userData?.serviceType || user?.service_type;
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...rd, service_type: serviceType }),
      });
      const data = await res.json();
      if (data.success) {
        setRecruitmentMsg({ type: 'success', text: t('recruitment.dashboard.saveSuccess') });
        setEditingListing(null);
        setRecruitmentDetails({});
        loadMyListings();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        setRecruitmentMsg({ type: 'error', text: data.message || 'שגיאה' });
      }
    } catch (err) {
      setRecruitmentMsg({ type: 'error', text: 'שגיאה בשמירה' });
    } finally {
      setRecruitmentSaving(false);
    }
  };

  const handleDeleteListing = async (id) => {
    setRecruitmentDeleting(true);
    try {
      const token = localStorage.getItem('homesherut_token');
      const res = await fetch(`/api/recruitment/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setRecruitmentMsg({ type: 'success', text: t('recruitment.dashboard.deleteSuccess') });
        loadMyListings();
      }
    } catch (err) {
      setRecruitmentMsg({ type: 'error', text: 'שגיאה במחיקה' });
    } finally {
      setRecruitmentDeleting(false);
    }
  };

  const handleOpenResponseModal = (reviewData) => {
  setResponseModal({
    isOpen: true,
    reviewData: {
      id: reviewData.id,
      reviewerName: reviewData.client_name,
      rating: reviewData.rating,
      createdAt: reviewData.created_at,
      title: reviewData.title,
      comment: reviewData.comment,
      onResponseSuccess: () => {
        loadMyReviews();
        setResponseModal({ isOpen: false, reviewData: null });
      }
    }
  });
};

  const handleCloseResponseModal = () => {
    setResponseModal({
      isOpen: false,
      reviewData: null
    });
  };

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if ((activeTab === 'my-reviews' || activeTab === 'overview') && user?.role === 'provider') {
      loadMyReviews();
    }
    if (activeTab === 'recruitment' && user?.role === 'provider') {
      loadMyListings();
    }
    if ((activeTab === 'pricing' || activeTab === 'overview') && user?.role === 'provider') {
      loadMyPricing();
    }
    if (user?.role === 'provider') {
      loadLeadReportSummary();
    }
 }, [activeTab, user, activeService]);

useEffect(() => {
  // ✅ Restaurer le service actif depuis localStorage
  const savedService = localStorage.getItem('activeService');
  
  if (savedService && user?.services?.includes(savedService)) {
    setActiveService(savedService);
  } else if (user?.services && user.services.length > 0 && !activeService) {
    const firstService = user.services[0];
    setActiveService(firstService);
    localStorage.setItem('activeService', firstService);
  }
}, [user]);

useEffect(() => {
  const loadServiceData = async () => {
    if (activeService && user?.role === 'provider') {
      const currentServiceType = user.providerProfile?.service_type;
      
      // ✅ FIX : Ne recharger QUE si le service a vraiment changé
      if (currentServiceType !== activeService) {
        console.log('🔄 Rechargement données pour:', activeService);
        await switchService(activeService);
      }
    }
  };
  
  loadServiceData();
}, [activeService]); // ✅ Enlever user et switchService des dépendances

  const togglePasswordVisibility = (field) => {
    setShowPasswords(prev => ({
      ...prev,
      [field]: !prev[field]
    }));
  };

  const validatePassword = () => {
    const newErrors = {};
    
    if (!passwordData.currentPassword) {
     newErrors.currentPassword = t('dashboard.errors.currentPasswordRequired');
    }
    
    if (!passwordData.newPassword) {
      newErrors.newPassword = t('dashboard.errors.newPasswordRequired');
   } else {
  if (passwordData.newPassword.length < 6) {
    newErrors.newPassword = t('auth.validation.passwordWeak');
  }
}
    
    if (!passwordData.confirmPassword) {
      newErrors.confirmPassword = t('dashboard.errors.confirmPasswordRequired');
    } else if (passwordData.newPassword !== passwordData.confirmPassword) {
     newErrors.confirmPassword = t('dashboard.errors.passwordsNotMatch');
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    
    if (!validatePassword()) return;
    
    setPasswordLoading(true);
    setMessage(null);
    
    try {
const response = await changePassword(
        passwordData.currentPassword,
        passwordData.newPassword
      );
      
      if (response.success) {
      setMessage({
          type: 'success',
          text: t('dashboard.messages.passwordChanged')
        });
        setPasswordData({
          currentPassword: '',
          newPassword: '',
          confirmPassword: ''
        });
        setErrors({});
      } else {
     setMessage({
          type: 'error',
          text: response.message || t('dashboard.messages.passwordChangeError')
        });
      }
    } catch (err) {
      console.error('שגיאה בשינוי סיסמה:', err);
      setMessage({
        type: 'error',
        text: t('dashboard.messages.passwordChangeError')
      });
    } finally {
      setPasswordLoading(false);
    }
  };

  // ✅ NOUVELLE FONCTION - Gérer les changements dans serviceDetails
  const handleServiceDetailChange = (field, value) => {
    setEditFormData(prev => ({
      ...prev,
      serviceDetails: {
        ...prev.serviceDetails,
        [field]: value
      }
    }));
  };

  // ✅ Gérer les tableaux (checkboxes multiples)
  const handleServiceDetailArrayChange = (field, value, checked) => {
    // boolean-group (ex: moving_flags) : chaque option est un champ individuel booléen
    if (field === 'moving_flags') {
      setEditFormData(prev => ({
        ...prev,
        serviceDetails: {
          ...prev.serviceDetails,
          [value]: checked
        }
      }));
      return;
    }

    setEditFormData(prev => {
      const currentArray = toArray(prev.serviceDetails?.[field]);
      let newArray;

      if (checked) {
        newArray = [...currentArray, value];
      } else {
        newArray = currentArray.filter(item => item !== value);
      }

      return {
        ...prev,
        serviceDetails: {
          ...prev.serviceDetails,
          [field]: newArray
        }
      };
    });
  };

  const handleEditToggle = () => {
    if (!isEditMode) {
      const areas = userData?.workingAreas || [];
      setEditFormData({
        firstName: user?.providerProfile?.serviceDetails?.service_first_name || userData?.firstName || '',
        lastName: user?.providerProfile?.serviceDetails?.service_last_name ?? userData?.lastName ?? '',
        phone: userData?.phone || '',
        whatsappDifferent: !!userData?.whatsappPhone && !userData?.noWhatsapp,
        noWhatsapp: !!userData?.noWhatsapp,
        whatsappPhone: userData?.whatsappPhone || '',
        email: userData?.email || '',
        description: userData?.serviceDetails?.description || '',
        experienceYears: userData?.serviceDetails?.experience_years || '',
        availability: userData?.serviceDetails?.availability || [],
        languages: userData?.serviceDetails?.languages || [],
        workingAreas: areas,
        serviceDetails: userData?.serviceDetails || {}
      });
      // Détecte le mode actuel
      if (areas.some(a => a.neighborhood === 'כל ישראל')) setLocationMode('israel');
      else if (areas.some(a => a.neighborhood === 'כל האזור')) setLocationMode('ezor');
      else if (areas.some(a => a.neighborhood === 'כל העיר')) setLocationMode('city');
      else if (areas.length > 0) setLocationMode('neighborhood');
      else setLocationMode('');
    }
    setIsEditMode(!isEditMode);
    setMessage(null);
  };

  const handleEditInputChange = (field, value) => {
    setEditFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSaveNameOnly = async () => {
    if (!nameFormData.firstName.trim()) return;
    setNameEditLoading(true);
    setMessage(null);
    try {
      const result = await updateProfile({
        firstName: nameFormData.firstName.trim(),
        lastName: nameFormData.lastName.trim(),
        activeServiceType: activeService || userData?.serviceType
      });
      if (result.success) {
        setMessage({ type: 'success', text: t('dashboard.messages.profileUpdated') });
        setIsEditingName(false);
      } else {
        setMessage({ type: 'error', text: result.message || t('dashboard.messages.profileUpdateError') });
      }
    } catch {
      setMessage({ type: 'error', text: t('dashboard.messages.profileUpdateError') });
    } finally {
      setNameEditLoading(false);
    }
  };

  const handleWorkingAreasChange = (neighborhood) => {
    setEditFormData(prev => {
      const currentAreas = prev.workingAreas || [];
      const isSelected = currentAreas.some(area => area.neighborhood === neighborhood && area.city === selectedCity);
      
      let newAreas;
      if (isSelected) {
        newAreas = currentAreas.filter(area => !(area.neighborhood === neighborhood && area.city === selectedCity));
      } else {
        newAreas = [...currentAreas, { city: selectedCity, neighborhood }];
      }
      
      return {
        ...prev,
        workingAreas: newAreas
      };
    });
  };

const cleanProfileData = (data) => {
  const cleaned = { ...data };
  
  if (cleaned.experienceYears === '' || cleaned.experienceYears === undefined) {
    cleaned.experienceYears = null;
  } else if (cleaned.experienceYears !== null) {
    cleaned.experienceYears = parseInt(cleaned.experienceYears) || 0;
  }
  
  if (!Array.isArray(cleaned.availability)) {
    cleaned.availability = [];
  }
  
  if (!Array.isArray(cleaned.languages)) {
    if (typeof cleaned.languages === 'string') {
      cleaned.languages = cleaned.languages.split(',').map(l => l.trim()).filter(l => l);
    } else {
      cleaned.languages = [];
    }
  }
  
  if (!Array.isArray(cleaned.workingAreas)) {
    cleaned.workingAreas = [];
  }
  
  // ✅ Nettoyer les champs numériques dans serviceDetails
  if (cleaned.serviceDetails) {
    const numericKeys = ['experience', 'experience_years', 'experienceYears', 'age'];
    Object.keys(cleaned.serviceDetails).forEach(key => {
      const isNumeric = numericKeys.includes(key) || key.includes('Years');
      if (isNumeric) {
        if (cleaned.serviceDetails[key] === '' || cleaned.serviceDetails[key] === undefined) {
          cleaned.serviceDetails[key] = null;
        } else if (cleaned.serviceDetails[key] !== null) {
          cleaned.serviceDetails[key] = parseFloat(cleaned.serviceDetails[key]) || 0;
        }
      }
    });
    // Champ de tarif horaire retiré : ne plus jamais l'envoyer au backend
    delete cleaned.serviceDetails.hourlyRate;
    delete cleaned.serviceDetails.hourly_rate;
    delete cleaned.serviceDetails.rate;
  }

  return cleaned;
};

const handleSaveProfile = async () => {
  setEditLoading(true);
  setMessage(null);
  
  try {  
    const cleanedData = cleanProfileData(editFormData);
    
    cleanedData.activeServiceType = activeService || userData?.serviceType;

    if (editFormData.whatsappDifferent && !editFormData.noWhatsapp && !(editFormData.whatsappPhone || '').trim()) {
      setMessage({ type: 'error', text: t('auth.validation.whatsappRequired') });
      setEditLoading(false);
      return;
    }

    // WhatsApp : vide = même numéro que le téléphone
    cleanedData.whatsappPhone = (editFormData.whatsappDifferent && !editFormData.noWhatsapp) ? (editFormData.whatsappPhone || '').trim() : '';
    cleanedData.noWhatsapp = !!editFormData.noWhatsapp;
    delete cleanedData.whatsappDifferent;

    // ✅ Synchroniser les valeurs de serviceDetails vers le niveau root
    if (cleanedData.serviceDetails) {
      // Années d'expérience
      if (cleanedData.serviceDetails.experience !== undefined) {
        cleanedData.experienceYears = cleanedData.serviceDetails.experience !== null
          ? parseInt(cleanedData.serviceDetails.experience) || 0
          : null;
      } else if (cleanedData.serviceDetails.experience_years !== undefined) {
        cleanedData.experienceYears = cleanedData.serviceDetails.experience_years !== null
          ? parseInt(cleanedData.serviceDetails.experience_years) || 0
          : null;
      }

      // Description — always take directly from the form textarea
      const typedDescription = editFormData.description ?? null;
      cleanedData.description = typedDescription;
      cleanedData.serviceDetails.description = typedDescription;

      // Supprimer les alias stales (déjà fait dans cleanProfileData, double sécurité)
      delete cleanedData.serviceDetails.hourly_rate;
      delete cleanedData.serviceDetails.rate;
      delete cleanedData.serviceDetails.experience_years;
      delete cleanedData.serviceDetails.experienceYears;
    }
    
    console.log('📤 Données envoyées:', cleanedData);
    
    const result = await updateProfile(cleanedData);
   
    
    if (result.success) {
    setMessage({
          type: 'success',
          text: t('dashboard.messages.profileUpdated')
        });
      setIsEditMode(false);
    } else {
     setMessage({
          type: 'error',
          text: result.message || t('dashboard.messages.profileUpdateError')
        });
    }
  } catch (err) {
    console.error('שגיאה בעדכון פרופיל:', err);
    setMessage({
      type: 'error',
      text: 'שגיאה בעדכון הפרופיל'
    });
  } finally {
    setEditLoading(false);
  }
};

const handleImageSelect = (e) => {
  const file = e.target.files[0];
  if (file) {
    if (file.size > 5 * 1024 * 1024) {
      setMessage({ type: 'error', text: 'הקובץ גדול מדי (מקסימום 5MB)' });
      return;
    }
    if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type)) {
      setMessage({ type: 'error', text: 'פורמט קובץ לא נתמך (רק JPG, PNG, WebP)' });
      return;
    }
    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result);
    reader.readAsDataURL(file);
    handleUploadImage(file);
  }
};

const handleUploadImage = async (fileOverride) => {
  const file = fileOverride || imageFile;
  if (!file) return;

  setUploadingImage(true);
  setMessage(null);
  
  try {
    const result = await uploadProfileImage(file, activeService || userData?.serviceType);
    
    if (result.success) {
      setMessage({
        type: 'success',
        text: 'התמונה הועלתה בהצלחה'
      });
      setImageFile(null);
      setImagePreview(null);
      setShowAvatarActions(false);

      // Attendre que Cloudinary propage l'image sur son CDN avant de recharger
      await new Promise(resolve => setTimeout(resolve, 800));
      await switchService(activeService || userData?.serviceType);
    } else {
      setMessage({
        type: 'error',
        text: result.message || 'שגיאה בהעלאת התמונה'
      });
    }
  } catch (error) {
    console.error('שגיאה בהעלאת תמונה:', error);
    setMessage({
      type: 'error',
      text: 'שגיאה בהעלאת התמונה'
    });
  } finally {
    setUploadingImage(false);
  }
};

const handleCancelImageSelection = () => {
  setImageFile(null);
  setImagePreview(null);
};

const handleDeleteImage = async () => {
  console.log('🔴 activeService:', activeService);
  console.log('🔴 userData?.serviceType:', userData?.serviceType);
  
  setUploadingImage(true);
  
  try {
    console.log('🔴 6. Appel deleteProfileImage...');
    const result = await deleteProfileImage(activeService || userData?.serviceType);
    
    console.log('🔴 7. Résultat deleteProfileImage:', result);
    
    if (result.success) {
      console.log('🔴 8. Succès, mise à jour message');
      setMessage({
        type: 'success',
        text: 'התמונה נמחקה בהצלחה'
      });
      setShowAvatarActions(false);

      console.log('🔴 9. Appel switchService...');
      await switchService(activeService || userData?.serviceType);
      console.log('🔴 10. switchService terminé');
    } else {
      console.log('🔴 11. Échec:', result.message);
      setMessage({
        type: 'error',
        text: result.message || 'שגיאה במחיקת התמונה'
      });
    }
  } catch (error) {
    console.error('🔴 12. ERREUR CATCHÉE:', error);
    setMessage({
      type: 'error',
      text: 'שגיאה במחיקת התמונה'
    });
  } finally {
    console.log('🔴 13. Finally - fin de la fonction');
    setUploadingImage(false);
  }
};

const handleGalleryImageUpload = async (e, sectionTitle = '') => {
  const file = e.target.files[0];
  if (!file) return;

  const gallery = galleryImages || [];
  if (gallery.length >= galleryLimit) {
    setMessage({ type: 'error', text: `מקסימום ${galleryLimit} תמונות בגלריה` });
    return;
  }

  setGalleryError('');
  setGalleryUploading(true);
  try {
    const imageCompression = (await import('browser-image-compression')).default;
    const compressed = await imageCompression(file, { maxSizeMB: 1, maxWidthOrHeight: 1200, useWebWorker: true });
    const result = await uploadGalleryImage(compressed, activeService || userData?.serviceType, sectionTitle);
    if (result.success) {
      setMessage({ type: 'success', text: 'התמונה הועלתה לגלריה' });
      setPendingSectionTitles(prev => prev.filter(tt => tt !== sectionTitle));
      await switchService(activeService || userData?.serviceType);
    } else {
      setMessage({ type: 'error', text: result.message || 'שגיאה בהעלאת התמונה' });
    }
  } catch (err) {
    setMessage({ type: 'error', text: 'שגיאה בהעלאת התמונה' });
  } finally {
    setGalleryUploading(false);
    e.target.value = '';
  }
};

const handleAddGallerySection = () => {
  const title = newSectionTitle.replace(/\s+/g, ' ').trim().slice(0, 60);
  if (!title) return;
  const exists = gallerySectionsView.some(sec => sec.title === title);
  if (!exists) setPendingSectionTitles(prev => [...prev, title]);
  setNewSectionTitle('');
  setAddingSection(false);
};

// Styles des boutons de titres de galerie (cohérents entre eux)
const galBtnBase = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px', borderRadius: '999px', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer', width: 'auto', flex: '0 0 auto', minHeight: 0, lineHeight: 1.2, whiteSpace: 'nowrap' };
const galBtnPrimary = { ...galBtnBase, padding: '8px 16px', border: 'none', color: '#fff', background: 'linear-gradient(135deg, #1A5490 0%, #2F80ED 100%)', boxShadow: '0 2px 6px rgba(47,128,237,0.3)' };
const galBtnGhost = { ...galBtnBase, padding: '8px 16px', border: '1px solid #d1d5db', color: '#475569', background: '#fff' };
const galBtnSoft = { ...galBtnBase, padding: '5px 12px', border: 'none', color: '#2F80ED', background: '#EEF4FF', fontSize: '0.8rem' };
const galBtnDanger = { ...galBtnBase, padding: '5px 10px', border: 'none', color: '#dc2626', background: 'transparent', fontSize: '0.8rem', fontWeight: 600 };

// removeTitle = true, ou champ vidé : on retire le titre (les photos passent dans « Sans titre »)
const handleRenameGallerySection = async (removeTitle = false) => {
  if (!editingSection) return;
  const newTitle = removeTitle === true ? '' : editingSection.value.replace(/\s+/g, ' ').trim().slice(0, 60);
  const oldTitle = editingSection.old;
  setEditingSection(null);
  if (newTitle === oldTitle) return;
  // Titre pas encore enregistré (aucune photo) : modification purement locale
  if (pendingSectionTitles.includes(oldTitle)) {
    setPendingSectionTitles(prev => (newTitle ? prev.map(tt => (tt === oldTitle ? newTitle : tt)) : prev.filter(tt => tt !== oldTitle)));
    return;
  }
  setGalleryUploading(true);
  try {
    const response = await apiCall('/upload/gallery-section', 'PUT', {
      serviceType: activeService || userData?.serviceType, oldTitle, newTitle
    });
    if (response.success) await switchService(activeService || userData?.serviceType);
    else setMessage({ type: 'error', text: response.message || 'שגיאה בעדכון הכותרת' });
  } catch (err) {
    setMessage({ type: 'error', text: 'שגיאה בעדכון הכותרת' });
  } finally {
    setGalleryUploading(false);
  }
};

const handleGalleryImageDelete = async (imageUrl) => {
  setGalleryUploading(true);
  try {
    const result = await deleteGalleryImage(imageUrl, activeService || userData?.serviceType);
    if (result.success) {
      setMessage({ type: 'success', text: 'התמונה נמחקה' });
      await switchService(activeService || userData?.serviceType);
    } else {
      setMessage({ type: 'error', text: result.message });
    }
  } catch (err) {
    setMessage({ type: 'error', text: 'שגיאה במחיקת התמונה' });
  } finally {
    setGalleryUploading(false);
  }
};

const handleDeleteAccount = async () => {
  try {
    const response = await apiCall('/auth/delete-account', 'DELETE');

    if (response.success) {
      // ✅ Nettoyer le localStorage IMMÉDIATEMENT
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('activeService');
      
      setMessage({
        type: 'success',
        text: 'החשבון נמחק בהצלחה. מעביר אותך לדף הבית...'
      });

      setTimeout(() => {
        window.location.href = '/'; // ✅ Utiliser href au lieu de navigate + reload
      }, 2000);
    } else {
      throw new Error(response.message || 'שגיאה במחיקת החשבון');
    }
  } catch (error) {
    console.error('שגיאה במחיקת חשבון:', error);
    setMessage({
      type: 'error',
      text: 'שגיאה במחיקת החשבון'
    });
  }
};

const handleDeleteService = async (serviceType) => {
  try {
    const result = await deleteService(serviceType);
    
    // Fermer le modal immédiatement
    setDeleteServiceModal({ isOpen: false, serviceType: null });
    
    if (result.accountDeleted) {
      setMessage({
        type: 'success',
        text: 'החשבון נמחק לצמיתות. מעביר לדף הבית...'
      });
      
      setTimeout(() => {
        window.location.href = '/';
      }, 2000);
} else {
  // Mettre à jour l'état local
  setActiveService(result.newActiveService);
  localStorage.setItem('activeService', result.newActiveService);
  
  // ✅ Forcer le refresh des données utilisateur
  await switchService(result.newActiveService);
  
  setMessage({
    type: 'success',
    text: `השירות נמחק בהצלחה`
  });
}
  } catch (error) {
    console.error('שגיאה במחיקת שירות:', error);
    setMessage({
      type: 'error',
      text: error.message || 'שגיאה במחיקת השירות'
    });
    setDeleteServiceModal({ isOpen: false, serviceType: null });
  }
};

const handleAddServiceFieldChange = (field, value) => {
  setAddServiceDetails(prev => ({ ...prev, [field]: value }));
};

const toArray = (v) => (Array.isArray(v) ? v : (typeof v === 'string' && v.trim() ? v.split(',').map(x => x.trim()).filter(Boolean) : []));

const handleAddServiceArrayChange = (field, value, checked) => {
  setAddServiceDetails(prev => {
    const current = toArray(prev[field]);
    if (checked) {
      return { ...prev, [field]: current.includes(value) ? current : [...current, value] };
    } else {
      return { ...prev, [field]: current.filter(v => v !== value) };
    }
  });
};

const handleAddServiceExclusiveCheckbox = (field, value, allValue, allOptions) => {
  setAddServiceDetails(prev => {
    const current = toArray(prev[field]);
    if (value === allValue) {
      return { ...prev, [field]: current.includes(allValue) ? [] : [allValue] };
    }
    const newValues = current.includes(value)
      ? current.filter(v => v !== value)
      : [...current.filter(v => v !== allValue), value];
    return { ...prev, [field]: newValues };
  });
};

const resetAddServiceModal = () => {
  setAddServiceModal(false);
  setAddServiceStep(1);
  setAddServiceType('');
  setAddServiceSeeking('clients');
  setAddServiceDetails({});
  setAddServiceMsg({ type: '', text: '' });
  setAddServiceErrors({});
};

const handleAddService = async () => {
  if (!addServiceType) {
    setAddServiceMsg({ type: 'error', text: t('dashboard.addService.selectService') });
    return;
  }

  // Mêmes champs obligatoires qu'à l'inscription initiale (AuthModal)
  if (addServiceSeeking !== 'recruitment') {
    const serviceDetailsErrors = getServiceDetailsErrors(addServiceType, addServiceDetails, t);
    if (Object.keys(serviceDetailsErrors).length > 0) {
      const prefixedErrors = Object.fromEntries(
        Object.entries(serviceDetailsErrors).map(([field, message]) => [`serviceDetails.${field}`, message])
      );
      setAddServiceErrors(prefixedErrors);
      setAddServiceMsg({ type: 'error', text: t('dashboard.addService.missingRequiredFields') });
      return;
    }
    setAddServiceErrors({});
  }

  setAddServiceLoading(true);
  setAddServiceMsg({ type: '', text: '' });
  try {
    if (addServiceSeeking === 'recruitment') {
      // Soumettre l'offre de recrutement
      const data = await apiCall('/recruitment', 'POST', { ...addServiceDetails, service_type: addServiceType });
      if (data.success) {
        setAddServiceMsg({ type: 'success', text: t('dashboard.addService.success') });
        loadMyListings();
        setTimeout(() => {
          resetAddServiceModal();
          setActiveTab('recruitment');
        }, 1200);
      } else {
        setAddServiceMsg({ type: 'error', text: data.message || 'שגיאה' });
      }
    } else {
      // Soumettre le service (chercher des clients)
      // Nom affiché facultatif : sans prénom, on n'envoie aucun nom (repli sur le nom du compte)
      const cleanedDetails = { ...addServiceDetails };
      const svcFirst = (cleanedDetails.service_first_name || '').trim();
      const svcLast = (cleanedDetails.service_last_name || '').trim();
      delete cleanedDetails.service_first_name;
      delete cleanedDetails.service_last_name;
      if (svcFirst) {
        cleanedDetails.service_first_name = svcFirst;
        cleanedDetails.service_last_name = svcLast;
      }
      const data = await apiCall('/services/add', 'POST', {
        serviceType: addServiceType,
        seekingType: addServiceSeeking,
        serviceDetails: cleanedDetails,
      });
      if (data.success) {
        setAddServiceMsg({ type: 'success', text: t('dashboard.addService.success') });
        await switchService(addServiceType);
        setActiveService(addServiceType);
        localStorage.setItem('activeService', addServiceType);
        setTimeout(() => resetAddServiceModal(), 3000);
      } else {
        setAddServiceMsg({ type: 'error', text: data.message || 'שגיאה' });
      }
    }
  } catch {
    setAddServiceMsg({ type: 'error', text: 'שגיאה בהוספת השירות' });
  } finally {
    setAddServiceLoading(false);
  }
};

/* PAIEMENT DÉSACTIVÉ - RÉACTIVER QUAND SITE PAYANT
const handleCancelSubscription = async (serviceType) => {
  try {
    const response = await apiCall('/subscriptions/cancel', 'POST', {
      serviceType: serviceType
    });
    
    if (response.success) {
      setMessage({
        type: 'success',
        text: `המנוי עבור ${getServiceName(serviceType)} בוטל בהצלחה.`
      });
      
      setCancelSubscriptionModal({ isOpen: false, serviceType: null });
      
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    } else {
      throw new Error(response.message || 'שגיאה בביטול המנוי');
    }
  } catch (error) {
    console.error('שגיאה בביטול מנוי:', error);
    setMessage({
      type: 'error',
      text: error.message || 'שגיאה בביטול המנוי'
    });
    setCancelSubscriptionModal({ isOpen: false, serviceType: null });
  }
};
*/

const handleCancelDeletion = async () => {
  try {
    const response = await apiCall('/users/cancel-deletion', 'POST');
    
    if (response.success) {
      setMessage({
        type: 'success',
        text: 'בקשת המחיקה בוטלה בהצלחה. המנוי שלך ממשיך!'
      });
      setTimeout(() => window.location.reload(), 2000);
    } else {
      throw new Error(response.message || 'שגיאה בביטול בקשת המחיקה');
    }
  } catch (error) {
    console.error('שגיאה בביטול מחיקה:', error);
    setMessage({
      type: 'error',
      text: error.message || 'שגיאה בביטול בקשת המחיקה'
    });
  }
};

  const ServiceIcon = serviceIcons[userData?.serviceType] || User;
const getServiceName = (serviceType) => {
    const serviceKeys = {
      babysitting: 'services.babysitting',
      cleaning: 'services.cleaning',
      gardening: 'services.gardening',
      petcare: 'services.petcare',
      tutoring: 'services.tutoring',
      sports_activities: 'services.sports_activities',
      eldercare: 'services.eldercare',
      laundry: 'services.laundry',
      property_management: 'services.property_management',
      electrician: 'services.electrician',
      plumbing: 'services.plumbing',
      air_conditioning: 'services.air_conditioning',
      gas_technician: 'services.gas_technician',
      drywall: 'services.drywall',
      carpentry: 'services.carpentry',
      home_organization: 'services.home_organization',
      event_entertainment: 'services.event_entertainment',
      event_equipment_rental: 'services.event_equipment_rental',
      event_food_stands: 'services.event_food_stands',
      dj: 'services.dj',
      private_chef: 'services.private_chef',
      catering: 'services.catering',
      pastry: 'services.pastry',
      painting: 'services.painting',
      waterproofing: 'services.waterproofing',
      handyman: 'services.handyman',
      mechanic: 'services.mechanic',
      contractor: 'services.contractor',
      aluminum: 'services.aluminum',
      glass_works: 'services.glass_works',
      locksmith: 'services.locksmith',
      moving: 'services.moving',
      photographer: 'services.photographer',
      event_decoration: 'services.event_decoration',
      pest_control: 'services.pest_control',
      driver: 'services.driver',
      doula: 'services.doula',
      art_therapy: 'services.art_therapy',
      kinesiology: 'services.kinesiology',
      accountant: 'services.accountant',
      osteopath: 'services.osteopath',
      acupuncture: 'services.acupuncture',
      massage: 'services.massage',
      water_systems: 'services.water_systems',
      security_cameras: 'services.security_cameras',
      security_alarms: 'services.security_alarms',
      intercom_access: 'services.intercom_access',
      networking: 'services.networking',
      audio_systems: 'services.audio_systems',
      smart_home: 'services.smart_home'
    };
    return t(serviceKeys[serviceType], serviceType);
  };

  if (loading) {
return <LoadingSpinner size="large" overlay text={t('dashboard.loading')} />;
  }
console.log('🔍 Dashboard userData:', {
  profileImage: userData?.providerProfile?.profile_image,
  fullProviderProfile: userData?.providerProfile
});
console.log('🔍 DEBUG serviceDetails COMPLET:', JSON.stringify(userData?.serviceDetails, null, 2));

const galleryImages = (() => {
  const raw = user?.providerProfile?.profile_images;
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try { return JSON.parse(raw); } catch { return []; }
})();

// Sections affichées : sections enregistrées (normalisées avec la liste plate) + titres en attente de 1ère photo
const gallerySectionsView = (() => {
  let raw = user?.providerProfile?.gallery_sections;
  if (typeof raw === 'string') { try { raw = JSON.parse(raw); } catch { raw = []; } }
  const inGallery = new Set(galleryImages);
  const seen = new Set();
  const out = [];
  (Array.isArray(raw) ? raw : []).forEach(sec => {
    if (!sec || !Array.isArray(sec.images)) return;
    const images = sec.images.filter(u => inGallery.has(u) && !seen.has(u));
    images.forEach(u => seen.add(u));
    out.push({ title: String(sec.title || '').trim(), images });
  });
  const orphans = galleryImages.filter(u => !seen.has(u));
  if (orphans.length) {
    let untitled = out.find(sec => !sec.title);
    if (!untitled) { untitled = { title: '', images: [] }; out.unshift(untitled); }
    untitled.images.push(...orphans);
  }
  const result = out.filter(sec => sec.images.length > 0);
  pendingSectionTitles.forEach(tt => { if (!result.some(sec => sec.title === tt)) result.push({ title: tt, images: [], pending: true }); });
  // Galerie vide : une section sans titre pour garder le bouton d'ajout habituel
  if (!result.length) result.push({ title: '', images: [] });
  return result;
})();

// Réutilise le libellé exact du champ "expérience" du métier actif (il varie selon le
// service — ex: "שנות ניסיון בהוראה" pour tutoring — pour rester identique à la page de profil).
const activeServiceType = activeService || userData?.serviceType;
const experienceFieldConfig = serviceFieldsConfig[activeServiceType]?.fields?.find(f => f.name === 'experience');
const profileCompletionExperienceLabel = experienceFieldConfig ? t(experienceFieldConfig.label) : undefined;

const profileCompletionStatus = (() => {
  const sd = userData?.serviceDetails || {};
  return {
    photo: !!userData?.providerProfile?.profile_image,
    gallery: galleryImages.length > 0,
    experience: Number(sd.experience_years) > 0,
    description: !!toRealDescription(sd.description),
    languages: Array.isArray(sd.languages) && sd.languages.length > 0,
    pricing: pricingItems.some(item => !item.is_title)
  };
})();
const pricingRequired = isPricingRequired(activeServiceType);
const othersComplete = ['photo', 'gallery', 'experience', 'description', 'languages']
  .filter(k => k !== 'gallery' || !GALLERY_OPTIONAL_SERVICES.includes(activeServiceType))
  .every(k => profileCompletionStatus[k]);
const showPricingPopup = userData?.role === 'provider'
  && userData?.providerProfile?.verification_status === 'pending'
  && pricingRequired && pricingLoaded && !profileCompletionStatus.pricing
  && othersComplete && !pricingPopupDismissed;

  return (
    <div className="dashboard-page">
      <div className="container">
        <div className="dashboard-header">
          <div className="dashboard-header-content">
            <div className="user-welcome">
              <h1 className="dashboard-title">
                {t('common.hello')} {userData?.firstName}!
              </h1>
              <p className="dashboard-subtitle">
                {userData?.role === 'provider' 
                 ? `${t('dashboard.providerDashboard')} ${getServiceName(activeService || userData?.service_type)}`
                  : t('dashboard.clientDashboard')
                }
              </p>
            </div>
            
            <div className="quick-actions">
              {userData?.role === 'provider' && (
                <Link to="/help" className="btn btn-secondary">
                  {t('help.link')}
                </Link>
              )}
              {userData?.role === 'admin' && (
                <Link to="/admin/stats" className="btn btn-primary">
                  <BarChart3 size={18} />
                  Stats
                </Link>
              )}
              {userData?.role !== 'provider' && userData?.role !== 'admin' && (
                <>
              <Link to="/" className="btn btn-secondary">
                    <Plus size={18} />
                    {t('dashboard.searchServices')}
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>

    {/* PAIEMENT DÉSACTIVÉ - RÉACTIVER QUAND SITE PAYANT
        {isSubscriptionExpired && userData?.role === 'provider' && (
       <div className="expired-banner">
            <div className="expired-banner-content">
              <AlertTriangle size={24} />
              <div>
                <h3>{t('dashboard.subscriptionExpired')}</h3>
                <p>{t('dashboard.subscriptionExpiredDesc')}</p>
              </div>
              <Link to="/billing" className="btn btn-primary">
                {t('dashboard.renewNow')}
              </Link>
            </div>
          </div>
        )}
        */}

        <div className="dashboard-tabs">
  {/* Mobile uniquement : barre de services séparée */}
  {userData?.role === 'provider' && userData?.services?.length > 1 && (
    <div className="service-switcher-card" ref={serviceCardRef}>
      <div className="ssc-header" onClick={() => {
        if (!showServiceDropdown && serviceCardRef.current) {
          const rect = serviceCardRef.current.getBoundingClientRect();
          setDropdownPos({ top: rect.bottom + 6, left: rect.left, width: rect.width });
        }
        setShowServiceDropdown(v => !v);
        if (!hasSeenServiceCard) {
          setHasSeenServiceCard(true);
          localStorage.setItem('seenServiceCard', 'true');
        }
      }}>
        <div className="ssc-icon-wrap">
          <ServiceIconDisplay svcType={activeService || userData?.serviceType} />
        </div>
        <div className="ssc-info">
          <span className="ssc-label">{t('dashboard.areas.activeProfile')}</span>
          <span className="ssc-name">{getServiceName(activeService || userData?.serviceType)}</span>
          <span className="ssc-count">{t('dashboard.areas.serviceCount').replace('{count}', userData.services.length)}</span>
        </div>
        <div className={`ssc-chevron ${showServiceDropdown ? 'open' : ''}`}>
          <ChevronDown size={20} />
        </div>
      </div>

      {!hasSeenServiceCard && (
        <div className="ssc-tooltip">
          <span>💡 לחץ כאן כדי לעבור בין השירותים שלך</span>
          <button onClick={(e) => {
            e.stopPropagation();
            setHasSeenServiceCard(true);
            localStorage.setItem('seenServiceCard', 'true');
          }}>✕</button>
        </div>
      )}

      {showServiceDropdown && (
        <div className="ssc-dropdown" style={{ top: dropdownPos.top, left: dropdownPos.left, width: dropdownPos.width }}>
          {userData.services.map(service => {
            const isActive = (activeService || userData?.serviceType) === service;
            return (
              <button
                key={service}
                className={`ssc-option ${isActive ? 'active' : ''}`}
                onClick={() => requestLeavePricing(() => {
                  localStorage.setItem('activeService', service);
                  setActiveService(service);
                  setShowServiceDropdown(false);
                  if (!hasSeenServiceTabs) {
                    setHasSeenServiceTabs(true);
                    localStorage.setItem('seenServiceTabs', 'true');
                  }
                })}
              >
                <div className="ssc-option-icon">
                  <ServiceIconDisplay svcType={service} />
                </div>
                <span className="ssc-option-name">{getServiceName(service)}</span>
                {isActive && <Check size={16} className="ssc-check" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  )}
          <div className="tabs-nav-row">
            {/* Desktop uniquement : services intégrés dans la rangée des onglets */}
            {userData?.role === 'provider' && userData?.services?.length > 1 && (
              <div className="service-tabs-desktop">
                <span className="service-tabs-desktop-label">
                  <ArrowLeftRight size={12} />
                  שירותיך
                </span>
                {userData.services.map(service => (
                  <button
                    key={service}
                    className={`tab-btn service-tab-btn ${activeService === service ? 'active' : ''} ${!hasSeenServiceTabs && activeService !== service ? 'pulse-hint' : ''}`}
                    onClick={() => requestLeavePricing(() => {
                      localStorage.setItem('activeService', service);
                      setActiveService(service);
                      if (!hasSeenServiceTabs) {
                        setHasSeenServiceTabs(true);
                        localStorage.setItem('seenServiceTabs', 'true');
                      }
                    })}
                  >
                    {getServiceName(service)}
                  </button>
                ))}
                <div className="tabs-separator" />
              </div>
            )}
            {userData?.role !== 'admin' && (
              <button
                className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
                onClick={() => requestTab('overview')}
              >
                <BarChart3 size={18} />
                {t('dashboard.tabs.profile')}
              </button>
            )}

            {userData?.role === 'admin' && (
              <button
                className={`tab-btn ${activeTab === 'admin-leads' ? 'active' : ''}`}
                onClick={() => requestTab('admin-leads')}
              >
                <ClipboardCheck size={18} />
                {t('adminLeads.tab')}
              </button>
            )}

            {userData?.role === 'provider' && (
              <button
                className={`tab-btn ${activeTab === 'my-reviews' ? 'active' : ''}`}
                onClick={() => requestTab('my-reviews')}
              >
                <Star size={18} />
                {t('dashboard.tabs.reviews')}
              </button>
            )}

            {userData?.role === 'provider' && (
              <button
                className={`tab-btn ${activeTab === 'contacts' ? 'active' : ''}`}
                onClick={() => requestTab('contacts')}
              >
                <Phone size={18} />
                {t('dashboard.tabs.contacts')}
                {leadReport?.pending > 0 && (
                  <span className={`tab-text-badge ${leadReport.overdue > 0 ? 'is-overdue' : ''}`} aria-label={t('leadReport.pendingTitle', { count: leadReport.pending })}>
                    {leadReport.pending}
                  </span>
                )}
              </button>
            )}

            {userData?.role === 'provider' && (
              <button
                className={`tab-btn ${activeTab === 'recruitment' ? 'active' : ''}`}
                onClick={() => requestTab('recruitment')}
              >
                <Briefcase size={18} />
                {t('dashboard.tabs.recruitment')}
              </button>
            )}

            {userData?.role === 'provider' && (
              <button
                className={`tab-btn ${activeTab === 'pricing' ? 'active' : ''}`}
                onClick={() => requestTab('pricing')}
              >
                <DollarSign size={18} />
                {t('dashboard.tabs.pricing')}
              </button>
            )}

            <button
              className={`tab-btn ${activeTab === 'settings' ? 'active' : ''}`}
              onClick={() => requestTab('settings')}
            >
              <Settings size={18} />
              {t('dashboard.tabs.security')}
            </button>

            <button
              className={`tab-btn ${activeTab === 'account-management' ? 'active' : ''}`}
              onClick={() => requestTab('account-management')}
            >
              <XCircle size={18} />
              {t('dashboard.tabs.accountManagement')}
            </button>
          </div>
        </div>

        <div className="dashboard-content">
          {activeTab === 'overview' && (
            <div className="overview-section">

              {userData?.role === 'provider' && userData?.services?.length > 1 && !hasSeenServiceTabs && (
                <div className="multi-service-banner">
                  <span>{t('dashboard.multiServiceBanner', { count: userData.services.length })}</span>
                  <button
                    className="multi-service-banner-close"
                    onClick={() => {
                      setHasSeenServiceTabs(true);
                      localStorage.setItem('seenServiceTabs', 'true');
                    }}
                    aria-label="סגור"
                  >
                    ✕
                  </button>
                </div>
              )}

              {showPricingPopup && (
                <div
                  role="dialog"
                  aria-modal="true"
                  style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
                >
                  <div style={{ background: '#fff', borderRadius: '16px', padding: '1.75rem', maxWidth: '440px', width: '100%', textAlign: 'center', boxShadow: '0 20px 50px rgba(0,0,0,0.25)' }}>
                    <Clock size={34} strokeWidth={1.6} style={{ color: '#2563eb', marginBottom: '0.6rem' }} />
                    <h3 style={{ margin: '0 0 0.75rem', fontSize: '1.2rem', color: '#0f172a' }}>{t('dashboard.pricingPopup.title')}</h3>
                    <p style={{ margin: '0 0 1.25rem', color: '#475569', lineHeight: 1.6 }}>{t('dashboard.pricingPopup.message')}</p>
                    <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => { setPricingPopupDismissed(true); setActiveTab('pricing'); }}
                        style={{ background: '#2563eb', color: '#fff', border: 'none', borderRadius: '10px', padding: '0.7rem 1.2rem', fontWeight: 600, cursor: 'pointer' }}
                      >
                        {t('dashboard.pricingPopup.cta')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPricingPopupDismissed(true)}
                        style={{ background: '#f1f5f9', color: '#334155', border: 'none', borderRadius: '10px', padding: '0.7rem 1.2rem', fontWeight: 600, cursor: 'pointer' }}
                      >
                        {t('dashboard.pricingPopup.later')}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {userData?.role === 'provider' && userData?.providerProfile?.verification_status === 'rejected' && (
                <div className="rejected-approval-banner">
                  <span>{t('dashboard.rejectedApproval')}</span>
                </div>
              )}

              {userData?.role === 'provider' && userData?.providerProfile?.verification_status !== 'rejected' && (
                <ProfileCompletionCard
                  refsCount={refsCount}
                  isPublished={userData?.providerProfile?.verification_status === 'verified'}
                  onAddPricing={() => setActiveTab('pricing')}
                  refsForm={<ClientReferencesCard onCount={setRefsCount} />}
                  completed={profileCompletionStatus}
                  reviewsCount={myReviews.length}
                  galleryLabel={t('dashboard.gallery.title')}
                  experienceLabel={profileCompletionExperienceLabel}
                  galleryRequired={!GALLERY_OPTIONAL_SERVICES.includes(activeService || userData?.serviceType)}
                  pricingRequired={pricingRequired}
                />
              )}

{userData?.role === 'provider' && (
  <div className="provider-info-card">
    
   <div className="provider-header-new">
      {/* DROITE - Avatar profil */}
    <div 
     ref={avatarRef}
        className={`provider-avatar ${showAvatarActions ? 'actions-visible' : ''}`}
        onClick={() => setShowAvatarActions(!showAvatarActions)}
      >
        {imagePreview ? (
          <img src={imagePreview} alt="Preview" />
        ) : userData?.providerProfile?.profile_image ? (
          <img 
            src={
              userData.providerProfile.profile_image.startsWith('http') 
                ? userData.providerProfile.profile_image 
                : `https://homesherut-backend.fly.dev/${userData.providerProfile.profile_image.replace(/^\/+/, '')}`
            }
            alt={userData.firstName}
          />
        ) : (
          <>
            <div className="avatar-empty-state">
              <svg className="avatar-silhouette-svg" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="dashAvatarGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#a0aec0"/>
                    <stop offset="100%" stopColor="#718096"/>
                  </linearGradient>
                  <clipPath id="dashAvatarClip">
                    <circle cx="50" cy="50" r="50"/>
                  </clipPath>
                </defs>
                <g clipPath="url(#dashAvatarClip)">
                  <circle cx="50" cy="37" r="19" fill="url(#dashAvatarGrad)"/>
                  <ellipse cx="50" cy="88" rx="34" ry="28" fill="url(#dashAvatarGrad)"/>
                </g>
              </svg>
              <div className="avatar-upload-hint">
                <Camera size={22} />
                <span>{t('dashboard.areas.addPhoto')}</span>
              </div>
            </div>
            <div className="avatar-camera-badge">
              <Camera size={14} />
            </div>
          </>
        )}

        <div className="avatar-actions">
          {!imagePreview ? (
            <>
              <input
                type="file"
                id="profileImageInput"
                accept="image/jpeg,image/jpg,image/png,image/webp"
                onChange={handleImageSelect}
                style={{ display: 'none' }}
                disabled={uploadingImage}
              />
              <label
                htmlFor="profileImageInput"
                className="btn btn-secondary btn-sm"
                style={{ cursor: uploadingImage ? 'not-allowed' : 'pointer' }}
              >
                <Edit size={14} />
                {userData?.providerProfile?.profile_image ? t('dashboard.gallery.changePhoto') : t('dashboard.gallery.addPhoto')}
              </label>

              {userData?.providerProfile?.profile_image && (
                <button
                  onClick={handleDeleteImage}
                  className="btn btn-danger btn-sm"
                  disabled={uploadingImage}
                >
                  <XCircle size={14} />
                  {t('dashboard.gallery.removePhoto')}
                </button>
              )}
            </>
          ) : (
            <>
              <button
                onClick={handleUploadImage}
                className="btn btn-primary btn-sm"
                disabled={uploadingImage}
              >
                {uploadingImage ? (
                  <>
                    <LoadingSpinner size="small" />
                    {t('dashboard.uploading')}
                  </>
                ) : (
                  <>
                    <Save size={14} />
                    {t('dashboard.savePhoto')}
                  </>
                )}
              </button>
              <button
                onClick={handleCancelImageSelection}
                className="btn btn-secondary btn-sm"
                disabled={uploadingImage}
              >
                <X size={14} />
                {t('common.cancel')}
              </button>
            </>
          )}
        </div>
      </div>

      {/* CENTRE - Nom + bouton éditer */}
      <div className="provider-center-info">
        {isEditMode ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginBottom: '0.25rem' }}>
            <input
              type="text"
              value={editFormData.firstName}
              onChange={(e) => handleEditInputChange('firstName', e.target.value)}
              className="form-input inline-edit"
              placeholder="שם פרטי"
            />
            <input
              type="text"
              value={editFormData.lastName}
              onChange={(e) => handleEditInputChange('lastName', e.target.value)}
              className="form-input inline-edit"
              placeholder="שם משפחה"
            />
          </div>
        ) : (
          <h2 className="provider-name">{userData?.firstName} {userData?.lastName}</h2>
        )}
        <span className="service-name-label">{getServiceName(activeService || userData?.serviceType)}</span>
        {userData?.verified && (
          <div className="verified-badge">
            <Shield size={14} />
            <span>{t('dashboard.verified')}</span>
          </div>
        )}
        <div className="provider-header-actions">
          {isEditMode ? (
            <>
              <button onClick={handleSaveProfile} className="btn btn-primary" disabled={editLoading}>
                {editLoading ? (
                  <><LoadingSpinner size="small" />{t('dashboard.saving')}</>
                ) : (
                  <><Save size={18} />{t('dashboard.saveChanges')}</>
                )}
              </button>
              <button onClick={handleEditToggle} className="btn btn-secondary" disabled={editLoading}>
                <X size={18} />{t('common.cancel')}
              </button>
            </>
          ) : (
            !isSubscriptionExpired && (
              <>
                <button onClick={handleEditToggle} className="btn btn-primary">
                  <Edit size={18} />{t('dashboard.editProfile')}
                </button>
                <button
                  onClick={() => { setAddServiceModal(true); setAddServiceStep(1); setAddServiceMsg({ type: '', text: '' }); setAddServiceType(''); setAddServiceSeeking('clients'); setAddServiceDetails({}); }}
                  className="btn btn-secondary"
                  style={{ borderColor: '#2F80ED', color: '#2F80ED' }}
                >
                  {t('dashboard.addService.btn')}
                </button>
              </>
            )
          )}
        </div>
      </div>

      {/* GAUCHE - Icône service */}
      <div className="provider-service-icon">
        {(() => {
          const svcType = activeService || userData?.serviceType || user?.service_type || user?.serviceType || user?.services?.[0];
          return <ServiceIconDisplay key={svcType} svcType={svcType} />;
        })()}
      </div>
    </div>

    {/* Section Description */}
<div className="info-section">
  <h3 className="section-title">{t('dashboard.personalDescription')}</h3>
  {isEditMode ? (
    <div className="form-group">
      <textarea
        value={editFormData.description || ''}
        onChange={(e) => {
          if (e.target.value.length <= 300) {
            handleEditInputChange('description', e.target.value);
          }
        }}
        className="form-input"
        placeholder={t('dashboard.descriptionPlaceholder')}
        rows={4}
        maxLength={300}
        style={{ resize: 'vertical', minHeight: '100px', width: '100%' }}
      />
      <div style={{ textAlign: 'left', fontSize: '0.8rem', color: '#6b7280', marginTop: '4px' }}>
        {(editFormData.description || '').length}/300
      </div>
    </div>
  ) : (() => {
    const rawDescription = userData?.serviceDetails?.description;
    const realDescription = toRealDescription(rawDescription);
    return (
      <p style={{ color: realDescription ? '#374151' : '#9ca3af', lineHeight: '1.6', margin: 0, whiteSpace: 'pre-line' }}>
        {realDescription || t('dashboard.noDescriptionYet')}
      </p>
    );
  })()}
</div>

    {/* Section contact */}
<div className="info-section">
      <h3 className="section-title">{t('dashboard.contactDetails')}</h3>
      <div className="contact-grid">
        
        <div className="provider-contact-item">
          <div className="provider-contact-icon">
            <Mail size={18} />
          </div>
          <div className="contact-details">
            <label>{t('dashboard.email')}:</label>
            {isEditMode ? (
              <input
                type="email"
                value={editFormData.email}
                onChange={(e) => handleEditInputChange('email', e.target.value)}
                className="form-input inline-edit"
                placeholder="exemple@email.com"
                autoComplete="off"
              />
            ) : (
              <span>{userData?.email}</span>
            )}
          </div>
        </div>
        
        <div
          className="provider-contact-item"
          style={isEditMode ? { flexDirection: 'column', alignItems: 'stretch' } : undefined}
        >
          <div style={isEditMode ? { display: 'flex', alignItems: 'center', gap: 'var(--space-3)' } : { display: 'contents' }}>
            <div className="provider-contact-icon">
              <Phone size={18} />
            </div>
            <div className="contact-details">
              <label>{(isEditMode ? (editFormData.whatsappDifferent || editFormData.noWhatsapp) : userData?.noWhatsapp) ? t('dashboard.phone') : t('dashboard.phoneWhatsapp')}:</label>
              {isEditMode ? (
                <input
                  type="tel"
                  value={editFormData.phone}
                  onChange={(e) => handleEditInputChange('phone', e.target.value)}
                  className="form-input inline-edit"
                  placeholder="050-1234567"
                />
              ) : (
                <span>{userData?.phone || t('dashboard.notSpecified')}</span>
              )}
            </div>
          </div>

          {isEditMode && (
            <>
              <label className="whatsapp-different-check">
                <input
                  type="checkbox"
                  checked={!editFormData.whatsappDifferent}
                  disabled={editFormData.noWhatsapp}
                  onChange={(e) => {
                    const same = e.target.checked;
                    setEditFormData(prev => ({ ...prev, whatsappDifferent: !same, whatsappPhone: same ? '' : prev.whatsappPhone }));
                  }}
                />
                <span className="text-whatsapp-different">{t('dashboard.whatsappSameNumber')}</span>
              </label>
              <label className="whatsapp-different-check">
                <input
                  type="checkbox"
                  checked={!!editFormData.noWhatsapp}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setEditFormData(prev => ({ ...prev, noWhatsapp: checked, whatsappDifferent: checked ? false : prev.whatsappDifferent, whatsappPhone: checked ? '' : prev.whatsappPhone }));
                  }}
                />
                <span className="text-whatsapp-different">{t('auth.noWhatsapp')}</span>
              </label>
              {editFormData.whatsappDifferent && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                  <div className="provider-contact-icon">
                    <MessageCircle size={18} />
                  </div>
                  <div className="contact-details">
                    <label>{t('auth.whatsappNumber')}:</label>
                    <input
                      type="tel"
                      value={editFormData.whatsappPhone}
                      onChange={(e) => handleEditInputChange('whatsappPhone', e.target.value)}
                      className="form-input inline-edit"
                      placeholder="050-9876543"
                    />
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {!isEditMode && userData?.whatsappPhone && (
          <div className="provider-contact-item">
            <div className="provider-contact-icon">
              <MessageCircle size={18} />
            </div>
            <div className="contact-details">
              <label>{t('auth.whatsappNumber')}:</label>
              <span>{userData.whatsappPhone}</span>
            </div>
          </div>
        )}
        
        <div className="provider-contact-item">
          <div className="provider-contact-icon">
            <Clock size={18} />
          </div>
        <div className="contact-details">
            <label>{t('dashboard.joined')}:</label>
<span>{userData?.serviceCreatedAt ? new Date(userData.serviceCreatedAt).toLocaleDateString('he-IL') : userData?.createdAt ? new Date(userData.createdAt).toLocaleDateString('he-IL') : 'לא זמין'}</span>
          </div>
        </div>
      </div>
    </div>

    
{/* ✅ SERVICE DETAILS - COMPOSANT RÉUTILISABLE */}
<ServiceDetailsEditor 
  serviceType={activeService || userData?.serviceType}
  serviceDetails={isEditMode ? editFormData.serviceDetails : userData?.serviceDetails}
  isEditMode={isEditMode}
  onFieldChange={handleServiceDetailChange}
  onArrayChange={handleServiceDetailArrayChange}
/>

   {/* Section Zones de travail */}
 <div className="info-section">
      <h3 className="section-title">{t('dashboard.workingAreas')}</h3>
      
      {isEditMode ? (
        <>
          {/* Sélecteur de mode */}
          <div className="location-mode-selector" style={{ marginBottom: '1rem' }}>
            {locationModes.map(({ value, label }) => (
              <label key={value} className={`location-mode-option${locationMode === value ? ' selected' : ''}`}>
                <input
                  type="radio"
                  name="dashboardLocationMode"
                  value={value}
                  checked={locationMode === value}
                  onChange={() => handleLocationModeChange(value)}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>

          {/* Mode: לפי אזור */}
          {locationMode === 'ezor' && (
            <div className="ezor-grid" style={{ marginBottom: '1rem' }}>
              {ezorim.map(ezor => {
                const isChecked = editFormData.workingAreas?.some(a => a.city === ezor && a.neighborhood === 'כל האזור');
                return (
                  <label key={ezor} className={`ezor-option${isChecked ? ' selected' : ''}`}>
                    <input
                      type="checkbox"
                      value={ezor}
                      checked={isChecked}
                      onChange={() => {
                        const alreadySelected = editFormData.workingAreas?.some(a => a.city === ezor && a.neighborhood === 'כל האזור');
                        const newAreas = alreadySelected
                          ? editFormData.workingAreas.filter(a => !(a.city === ezor && a.neighborhood === 'כל האזור'))
                          : [...(editFormData.workingAreas || []), { city: ezor, neighborhood: 'כל האזור' }];
                        handleEditInputChange('workingAreas', newAreas);
                      }}
                    />
                    {ezorLabel(ezor)}
                  </label>
                );
              })}
            </div>
          )}

          {/* Mode: לפי עיר */}
          {locationMode === 'city' && (
            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <CustomDropdown
                name="city"
                options={cities}
                value={selectedCity}
                onChange={(e) => {
                  const city = e.target.value;
                  setSelectedCity(city);
                  if (city) {
                    const other = (editFormData.workingAreas || []).filter(a => a.city !== city);
                    handleEditInputChange('workingAreas', [...other, { city, neighborhood: 'כל העיר' }]);
                  } else {
                    handleEditInputChange('workingAreas', []);
                  }
                }}
                placeholder={t('dashboard.areas.chooseCity')}
              />
            </div>
          )}

          {/* Mode: לפי שכונה */}
          {locationMode === 'neighborhood' && (
            <div style={{ marginBottom: '1rem' }}>
              <div className="form-group" style={{ marginBottom: '0.75rem' }}>
                <CustomDropdown
                  name="city"
                  options={cities}
                  value={selectedCity}
                  onChange={(e) => {
                    setSelectedCity(e.target.value);
                    handleEditInputChange('workingAreas', (editFormData.workingAreas || []).filter(a => a.city !== e.target.value));
                  }}
                  placeholder={t('dashboard.areas.chooseCity')}
                />
              </div>
              {selectedCity && (
                <>
                  <div style={{ marginBottom: '0.5rem', padding: '0.75rem', backgroundColor: '#f0fdf4', borderRadius: '8px', border: '1px solid #22c55e' }}>
                    <label className="checkbox-item" style={{ fontWeight: '600' }}>
                      <input
                        type="checkbox"
                        checked={editFormData.workingAreas?.some(a => a.city === selectedCity && a.neighborhood === 'כל השכונות')}
                        onChange={(e) => {
                          if (e.target.checked) {
                            const other = (editFormData.workingAreas || []).filter(a => a.city !== selectedCity);
                            handleEditInputChange('workingAreas', [...other, { city: selectedCity, neighborhood: 'כל השכונות' }]);
                          } else {
                            handleEditInputChange('workingAreas', (editFormData.workingAreas || []).filter(a => !(a.city === selectedCity && a.neighborhood === 'כל השכונות')));
                          }
                        }}
                      />
                      {t('dashboard.areas.allHoodsIn').replace('{city}', selectedCity)}
                    </label>
                  </div>
                  {!editFormData.workingAreas?.some(a => a.city === selectedCity && a.neighborhood === 'כל השכונות') && availableNeighborhoods.length > 0 && (
                    <div className="checkbox-grid">
                      {availableNeighborhoods.map(neighborhood => (
                        <label key={neighborhood} className="checkbox-item">
                          <input
                            type="checkbox"
                            checked={editFormData.workingAreas?.some(a => a.neighborhood === neighborhood && a.city === selectedCity) || false}
                            onChange={() => handleWorkingAreasChange(neighborhood)}
                          />
                          {neighborhood}
                        </label>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* Tags des zones sélectionnées */}
          {editFormData.workingAreas && editFormData.workingAreas.length > 0 && (
            <div className="selected-areas">
              <h5>{t('dashboard.selectedAreas')}:</h5>
              <div className="working-areas-grid">
                {editFormData.workingAreas.map((area, index) => (
                  <div key={index} className="area-tag">
                    <MapPin size={14} />
                    <span>
                      {area.neighborhood === 'כל ישראל' ? t('dashboard.areas.mode.israel') :
                       area.neighborhood === 'כל האזור' ? `${t('dashboard.areas.region')} ${ezorLabel(area.city)}` :
                       area.neighborhood === 'כל העיר' ? `${area.city} - ${t('dashboard.areas.wholeCity')}` :
                       area.neighborhood === 'כל השכונות' ? `${area.city} - ${t('dashboard.areas.allHoods')}` :
                       `${area.city} - ${area.neighborhood}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const newAreas = editFormData.workingAreas.filter((_, i) => i !== index);
                        handleEditInputChange('workingAreas', newAreas);
                        if (newAreas.length === 0) setLocationMode('');
                      }}
                      className="remove-area-btn"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <>
          {userData?.workingAreas && userData.workingAreas.length > 0 ? (
            <div className="working-areas-grid">
              {userData.workingAreas.map((area, index) => (
                <div key={index} className="area-tag">
                  <MapPin size={14} />
                  <span>{area.neighborhood}, {area.city}</span>
                </div>
              ))}
            </div>
          ) : (
          <p style={{ color: '#6b7280' }}>{t('dashboard.noWorkingAreas')}</p>
          )}
        </>
      )}
    </div>

    {/* ===== GALERIE DE SERVICES ===== */}
<div className="info-section">
  <h3 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
  <LayoutGrid size={20} />
  {t('dashboard.gallery.title')}
  <span style={{ fontSize: '0.8rem', fontWeight: '400', color: '#6b7280' }}>
    ({galleryImages.length}/{galleryLimit} {t('dashboard.gallery.count')})
  </span>
</h3>
  <p style={{ color: '#6b7280', fontSize: '0.9rem', marginBottom: '1rem' }}>
   {t('dashboard.gallery.description', { count: galleryLimit })}
  </p>

  <p style={{ color: '#6b7280', fontSize: '0.85rem', marginBottom: '1rem' }}>{t('dashboard.gallery.sectionHint')}</p>

  {gallerySectionsView.map((section) => (
    <div key={section.title || '__untitled'} style={{ marginBottom: '1.5rem' }}>
      {(section.title || gallerySectionsView.length > 1 || section.images.length > 0) && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
          {editingSection && editingSection.old === section.title ? (
            <>
              <input
                type="text"
                value={editingSection.value}
                maxLength={60}
                autoFocus
                placeholder={t('dashboard.gallery.sectionPlaceholder')}
                onChange={(e) => setEditingSection({ ...editingSection, value: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') { e.preventDefault(); handleRenameGallerySection(); }
                  if (e.key === 'Escape') setEditingSection(null);
                }}
                style={{ padding: '7px 14px', border: '1px solid #d1d5db', borderRadius: '999px', fontSize: '0.95rem', flex: '1 1 160px', minWidth: 0 }}
              />
              <button type="button" style={galBtnPrimary} onClick={() => handleRenameGallerySection()}><Check size={14} />{t('dashboard.gallery.saveTitle')}</button>
              <button type="button" style={galBtnGhost} onClick={() => setEditingSection(null)}>{t('dashboard.gallery.cancelTitle')}</button>
              {section.title && (
                <button type="button" style={galBtnDanger} onClick={() => handleRenameGallerySection(true)}>{t('dashboard.gallery.removeTitle')}</button>
              )}
            </>
          ) : (
            <>
              <h4 style={{ margin: 0, fontSize: '1rem', color: section.title ? '#1A5490' : '#6b7280', fontWeight: section.title ? 800 : 600 }}>{section.title || t('dashboard.gallery.untitled')}</h4>
              {/* Groupe sans titre : on peut lui en donner un sans supprimer ses photos */}
              <button
                type="button"
                disabled={galleryUploading}
                onClick={() => setEditingSection({ old: section.title, value: section.title })}
                style={galBtnSoft}
              >{section.title ? <Edit size={13} /> : <Plus size={13} />}{section.title ? t('dashboard.gallery.renameTitle') : t('dashboard.gallery.addTitleToGroup')}</button>
            </>
          )}
        </div>
      )}

      <div className="dashboard-gallery-grid">
        {section.images.map((url, index) => (
          <div key={url} style={{ position: 'relative', aspectRatio: '1/1', borderRadius: '8px', overflow: 'hidden', background: 'var(--neutral-100)' }}>
            <img
              src={url}
              alt={`גלריה ${index + 1}`}
              style={{ width: '100%', height: '100%', objectFit: 'contain', objectPosition: 'center' }}
            />
            <button
              onClick={() => handleGalleryImageDelete(url)}
              disabled={galleryUploading}
              style={{
                position: 'absolute', top: '6px', left: '6px',
                background: 'rgba(220,38,38,0.85)', border: 'none',
                borderRadius: '50%', width: '28px', height: '28px',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', color: 'white'
              }}
            >
              <X size={14} />
            </button>
          </div>
        ))}

        {galleryImages.length < galleryLimit && (
          <label style={{
            aspectRatio: '1/1', border: '2px dashed #d1d5db', borderRadius: '8px',
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            justifyContent: 'center', cursor: galleryUploading ? 'not-allowed' : 'pointer',
            background: '#f9fafb', gap: '6px', color: '#9ca3af'
          }}>
            <input
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              onChange={(e) => handleGalleryImageUpload(e, section.title)}
              style={{ display: 'none' }}
              disabled={galleryUploading}
            />
            {galleryUploading ? (
              <LoadingSpinner size="small" />
            ) : (
              <>
                <Camera size={24} />
                <span style={{ fontSize: '0.75rem', textAlign: 'center' }}>{t('dashboard.gallery.addPhoto')}<br/>{t('dashboard.gallery.maxSize')}</span>
              </>
            )}
          </label>
        )}
      </div>
    </div>
  ))}

  <div style={{ marginTop: '0.75rem' }}>
    {addingSection ? (
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', padding: '12px', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '14px' }}>
        <input
          type="text"
          autoFocus
          value={newSectionTitle}
          maxLength={60}
          placeholder={t('dashboard.gallery.sectionPlaceholder')}
          onChange={(e) => setNewSectionTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); handleAddGallerySection(); }
            if (e.key === 'Escape') { setNewSectionTitle(''); setAddingSection(false); }
          }}
          style={{ flex: '1 1 220px', padding: '9px 14px', border: '1px solid #d1d5db', borderRadius: '999px', fontSize: '0.95rem', background: '#fff' }}
        />
        <button type="button" style={{ ...galBtnPrimary, opacity: newSectionTitle.trim() ? 1 : 0.5, cursor: newSectionTitle.trim() ? 'pointer' : 'not-allowed' }} onClick={handleAddGallerySection} disabled={!newSectionTitle.trim()}>
          <Check size={14} />{t('dashboard.gallery.confirmAdd')}
        </button>
        <button type="button" style={galBtnGhost} onClick={() => { setNewSectionTitle(''); setAddingSection(false); }}>
          {t('dashboard.gallery.cancelTitle')}
        </button>
      </div>
    ) : (
      <button
        type="button"
        onClick={() => setAddingSection(true)}
        style={{ ...galBtnBase, padding: '10px 20px', fontSize: '0.95rem', border: '1.5px dashed #2F80ED', color: '#1A5490', background: '#F0F6FF' }}
      >
        <Plus size={18} />{t('dashboard.gallery.addSection')}
      </button>
    )}
  </div>
</div>

{galleryError && (
  <p style={{ color: '#dc2626', fontSize: '0.85rem', marginTop: '0.5rem' }}>
    {galleryError}
  </p>
)}

    {isEditMode && (
      <div className="form-actions-bottom">
        <button 
          onClick={handleSaveProfile}
          className="btn btn-primary"
          disabled={editLoading}
        >
        {editLoading ? (
                <>
                  <LoadingSpinner size="small" />
                  {t('dashboard.savingChanges')}
                </>
              ) : (
                <>
                  <Check size={18} />
                  {t('dashboard.saveChanges')}
                </>
              )}
        </button>
        
        <button 
          onClick={handleEditToggle}
          className="btn btn-secondary"
          disabled={editLoading}
        >
          <X size={18} />
          ביטול
        </button>
      </div>
    )}
  </div>
)}

              {userData?.role === 'client' && (
                <div className="dashboard-grid">
                  <div className="dashboard-card stats-card">
                   <div className="dashboard-card-header">
                      <div className="dashboard-card-icon">
                        <Phone size={24} />
                      </div>
                      <h3>{t('dashboard.stats.weeklyContacts')}</h3>
                    </div>
                    <div className="stat-display">
                      <div className="stat-number">{stats.totalContacts}</div>
                    <div className="stat-trend positive">+3 {t('dashboard.stats.thisWeek')}</div>
                    </div>
                  </div>

                  <div className="dashboard-card stats-card">
                   <div className="dashboard-card-header">
                      <div className="dashboard-card-icon">
                        <Heart size={24} />
                      </div>
                      <h3>{t('dashboard.stats.favoriteProviders')}</h3>
                    </div>
                    <div className="stat-display">
                      <div className="stat-number">{stats.favoriteProviders}</div>
                    <div className="stat-trend neutral">{t('dashboard.stats.noChange')}</div>
                    </div>
                  </div>

                  <div className="dashboard-card stats-card">
                  <div className="dashboard-card-header">
                      <div className="dashboard-card-icon">
                        <Star size={24} />
                      </div>
                      <h3>{t('dashboard.stats.reviewsWritten')}</h3>
                    </div>
                    <div className="stat-display">
                      <div className="stat-number">{stats.reviewsGiven}</div>
                      <div className="stat-trend">{t('dashboard.stats.thisMonth')}</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'my-reviews' && user?.role === 'provider' && (
          <div className="my-reviews-section">
              <h3 className="section-subtitle">{t('dashboard.reviews.title')}</h3>
              <p className="section-description">
                {t('dashboard.reviews.description')}
              </p>
              
             {reviewsLoading ? (
                <div className="reviews-loading">
                  <div className="loading-spinner"></div>
                  <p>{t('dashboard.reviews.loading')}</p>
                </div>
              ) : myReviews.length > 0 ? (
                <div className="reviews-list">
                {myReviews.map((review) => (
  <div key={review.id} className="review-card">
    <div className="review-header">
      <div className="review-author">
        <div className="author-info">
          <h4>{review.reviewerName || review.reviewer_name || 'לקוח'}</h4>
          <div className="review-date">
            <Clock size={14} />
            {new Date(review.createdAt || review.created_at).toLocaleDateString('he-IL')}
          </div>
        </div>
      </div>
                        <div className="review-rating">
                          {[...Array(5)].map((_, i) => (
                            <Star 
                              key={i} 
                              size={18} 
                              fill={i < review.rating ? '#fbbf24' : 'none'}
                              stroke={i < review.rating ? '#fbbf24' : '#cbd5e1'}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="review-content">
                        <p>{review.comment}</p>
                      </div>
{(review.providerResponse || review.provider_response) ? (
  <div className="provider-response" style={{ direction: 'rtl', textAlign: 'right' }}>
  <div className="response-header" style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '8px',
                      justifyContent: 'flex-start'
                    }}>
                      <MessageCircle size={16} />
                      <span>{t('dashboard.reviews.yourResponse')}:</span>
                    </div>
    <p style={{ textAlign: 'right', marginTop: '8px' }}>
      {review.providerResponse || review.provider_response}
    </p>
    <div className="response-date" style={{ textAlign: 'right', color: '#6b7280', fontSize: '12px' }}>
      {(review.responseCreatedAt || review.response_created_at) 
        ? new Date(review.responseCreatedAt || review.response_created_at).toLocaleDateString('he-IL')
        : ''}
    </div>
  </div>
) : (
     <button 
  onClick={() => handleOpenResponseModal(review)}
  className="btn btn-primary btn-sm"
  disabled={isSubscriptionExpired}
  style={{ 
    background: 'linear-gradient(135deg, #1A5490, #2F80ED)',
    border: 'none'
  }}
>
  <MessageCircle size={16} />
  {t('dashboard.reviews.respond')}
</button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
               <div className="empty-state">
                  <Star size={48} />
                  <h4>{t('dashboard.reviews.noReviews')}</h4>
                  <p>{t('dashboard.reviews.noReviewsDesc')}</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'admin-leads' && userData?.role === 'admin' && (
            <AdminLeadReportsTab apiCall={apiCall} />
          )}

          {activeTab === 'contacts' && user?.role === 'provider' && (
            <LeadReportTab apiCall={apiCall} onReportChange={setLeadReport} />
          )}

          {activeTab === 'recruitment' && userData?.role === 'provider' && (
            <div className="overview-section">
              {/* En-tête avec bouton Créer */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                <h3 className="section-subtitle" style={{ margin: 0 }}>{t('recruitment.dashboard.title')}</h3>
                {!editingListing && (
                  <button
                    onClick={() => { setEditingListing({}); setRecruitmentDetails({}); setRecruitmentErrors({}); setListingServiceType(activeService || user?.services?.[0] || ''); }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '6px',
                      padding: '0.55rem 1.2rem', borderRadius: '8px',
                      background: 'linear-gradient(135deg, #0F2A44, #2F80ED)',
                      color: '#fff', border: 'none', cursor: 'pointer',
                      fontWeight: 600, fontSize: '0.9rem',
                    }}
                  >
                    <Plus size={15} />
                    {t('recruitment.dashboard.createNew')}
                  </button>
                )}
              </div>

              {/* Message succès/erreur */}
              {recruitmentMsg.text && (
                <div style={{
                  padding: '0.75rem 1rem', marginBottom: '1rem', borderRadius: '8px',
                  background: recruitmentMsg.type === 'success' ? '#f0fdf4' : '#fef2f2',
                  color: recruitmentMsg.type === 'success' ? '#166534' : '#991b1b',
                  border: `1px solid ${recruitmentMsg.type === 'success' ? '#86efac' : '#fca5a5'}`,
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                }}>
                  <span>{recruitmentMsg.text}</span>
                  <button onClick={() => setRecruitmentMsg({ type: '', text: '' })}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.1rem', lineHeight: 1 }}>×</button>
                </div>
              )}

              {recruitmentLoading ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>{t('recruitment.loading')}</div>
              ) : (
                <>
                  {/* État vide */}
                  {myListings.length === 0 && !editingListing && (
                    <div style={{
                      textAlign: 'center', padding: '3rem 2rem',
                      background: '#f9fafb', borderRadius: '14px',
                      border: '2px dashed #e5e7eb', marginBottom: '1.5rem',
                    }}>
                      <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>💼</div>
                      <p style={{ color: '#6b7280', marginBottom: '1.25rem', fontSize: '0.95rem' }}>
                        {t('recruitment.dashboard.activateDesc')}
                      </p>
                    </div>
                  )}

                  {/* Liste des offres */}
                  {myListings.length > 0 && !editingListing && (() => {
                    const PAYMENT_MAP = { hourly: 'recruitment.card.hourly', daily: 'recruitment.card.daily', monthly: 'recruitment.card.monthly' };
                    const EXP_MAP = { beginner: 'recruitment.card.expBeginner', '1_year': 'recruitment.card.exp1year', '2_years': 'recruitment.card.exp2years', '3_plus_years': 'recruitment.card.exp3plus' };
                    const dayOrder = ['sunday','monday','tuesday','wednesday','thursday','friday'];

                    const handleEditClick = (listing) => {
                      setEditingListing(listing);
                      setListingServiceType(listing.service_type);
                      setRecruitmentDetails({
                        contract_type: listing.contract_type,
                        salary: listing.salary,
                        payment_type: listing.payment_type,
                        availability_days: listing.availability_days || [],
                        availability_hours: listing.availability_hours || [],
                        experience_required: listing.experience_required,
                        languages_required: listing.languages_required || [],
                        driving_license: listing.driving_license,
                        description: listing.description,
                        location_city: listing.location_city || '',
                        location_area: listing.location_area || '',
                      });
                      setRecruitmentErrors({});
                    };

                    if (isMobile) {
                      // ── MOBILE : cartes séparées ──
                      return (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem' }}>
                          {myListings.map(listing => {
                            const rawDaysM = listing.availability_days || [];
                            const daysDisplay = rawDaysM.includes('all_week')
                              ? t('days.allWeek')
                              : (() => {
                                  const s = [...rawDaysM].sort((a, b) => dayOrder.indexOf(a) - dayOrder.indexOf(b));
                                  return s.length === 0 ? '' : s.length === 1
                                    ? t(`recruitment.day.short.${s[0]}`, s[0])
                                    : `${t(`recruitment.day.short.${s[0]}`, s[0])} — ${t(`recruitment.day.short.${s[s.length - 1]}`, s[s.length - 1])}`;
                                })();
                            const hoursDisplay = (listing.availability_hours || []).includes('all')
                              ? t('recruitment.hour.all')
                              : (listing.availability_hours || []).map(h => t(`recruitment.hour.${h}`, h)).join(' / ');

                            return (
                              <div key={listing.id} style={{
                                background: 'white', border: '1px solid #e5e7eb',
                                borderRadius: '12px', padding: '1rem',
                              }}>
                                <div style={{ fontWeight: 700, fontSize: '1.05rem', color: '#0F2A44', marginBottom: '0.35rem' }}>
                                  {t(`services.${listing.service_type}`, listing.service_type)}
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.95rem', marginBottom: '0.2rem' }}>
                                  <span style={{ fontWeight: 700, color: '#0F2A44' }}>{listing.salary} {t(PAYMENT_MAP[listing.payment_type] || '')}</span>
                                  <span style={{ color: '#9ca3af' }}>:</span>
                                  <span style={{ color: '#374151' }}>{t(EXP_MAP[listing.experience_required] || '')}</span>
                                </div>
                                {(daysDisplay || hoursDisplay) && (
                                  <div style={{ fontSize: '0.82rem', color: '#6b7280', marginBottom: '0.85rem' }}>
                                    {t('recruitment.daysTitle')} : {daysDisplay}{daysDisplay && hoursDisplay ? ' / ' : ''}{hoursDisplay}
                                  </div>
                                )}
                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                  <button
                                    onClick={() => handleEditClick(listing)}
                                    style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', padding: '0.5rem 0.4rem', borderRadius: '8px', background: 'transparent', color: '#1A5490', border: '1.5px solid #1A5490', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 600 }}
                                  >
                                    <Edit size={13} />{t('recruitment.dashboard.edit')}
                                  </button>
                                  <button
                                    onClick={() => setDeleteListingModal({ isOpen: true, id: listing.id })}
                                    disabled={recruitmentDeleting}
                                    style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', padding: '0.5rem 0.4rem', borderRadius: '8px', background: 'transparent', color: '#ef4444', border: '1.5px solid #ef4444', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 600 }}
                                  >
                                    <XCircle size={13} />{recruitmentDeleting ? '...' : t('recruitment.dashboard.delete')}
                                  </button>
                                  <button
                                    onClick={() => navigate(`/recruitment/${listing.service_type}`)}
                                    style={{ flex: 1.4, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', padding: '0.5rem 0.4rem', borderRadius: '8px', background: '#0F2A44', color: 'white', border: 'none', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 600 }}
                                  >
                                    <Search size={13} />{t('recruitment.dashboard.view')}<ChevronRight size={13} />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    }

                    // ── DESKTOP : lignes plates ──
                    return (
                      <div style={{ border: '1px solid #e5e7eb', borderRadius: '12px', overflow: 'hidden', marginBottom: '1.5rem', background: 'white' }}>
                        {myListings.map((listing, index) => {
                          const rawDaysD = listing.availability_days || [];
                          const daysDisplay = rawDaysD.includes('all_week')
                            ? t('days.allWeek')
                            : (() => {
                                const s = [...rawDaysD].sort((a, b) => dayOrder.indexOf(a) - dayOrder.indexOf(b));
                                return s.length === 0 ? '' : s.length === 1
                                  ? t(`recruitment.day.short.${s[0]}`, s[0])
                                  : `${t(`recruitment.day.short.${s[0]}`, s[0])} — ${t(`recruitment.day.short.${s[s.length - 1]}`, s[s.length - 1])}`;
                              })();
                          const hoursDisplay = (listing.availability_hours || []).includes('all')
                            ? t('recruitment.hour.all')
                            : (listing.availability_hours || []).map(h => t(`recruitment.hour.${h}`, h)).join(' / ');

                          return (
                            <div key={listing.id} style={{
                              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                              padding: '1rem 1.25rem',
                              borderBottom: index < myListings.length - 1 ? '1px solid #f0f0f0' : 'none',
                              borderLeft: '4px solid #1A5490',
                              gap: '1rem',
                            }}>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontWeight: 700, fontSize: '1rem', color: '#111827', marginBottom: '0.25rem' }}>
                                  {t(`services.${listing.service_type}`, listing.service_type)}
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', color: '#374151', flexWrap: 'wrap' }}>
                                  <span style={{ fontWeight: 600 }}>{listing.salary} {t(PAYMENT_MAP[listing.payment_type] || '')}</span>
                                  <span style={{ color: '#d1d5db' }}>·</span>
                                  <span>{t(EXP_MAP[listing.experience_required] || '')}</span>
                                </div>
                                {(daysDisplay || hoursDisplay) && (
                                  <div style={{ fontSize: '0.82rem', color: '#6b7280', marginTop: '0.2rem' }}>
                                    {t('recruitment.daysTitle')} : {daysDisplay}{daysDisplay && hoursDisplay ? ' / ' : ''}{hoursDisplay}
                                  </div>
                                )}
                              </div>
                              <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
                                <button
                                  onClick={() => handleEditClick(listing)}
                                  style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '0.45rem 0.9rem', borderRadius: '8px', background: 'transparent', color: '#1A5490', border: '1.5px solid #1A5490', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 }}
                                >
                                  <Edit size={14} />{t('recruitment.dashboard.edit')}
                                </button>
                                <button
                                  onClick={() => setDeleteListingModal({ isOpen: true, id: listing.id })}
                                  disabled={recruitmentDeleting}
                                  style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '0.45rem 0.9rem', borderRadius: '8px', background: '#0F2A44', color: 'white', border: 'none', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 }}
                                >
                                  <XCircle size={14} />
                                  {recruitmentDeleting ? t('recruitment.dashboard.deleting') : t('recruitment.dashboard.delete')}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}

                  {/* Formulaire création/édition */}
                  {editingListing !== null && (
                    <div style={{ border: '1px solid #e5e7eb', borderRadius: '12px', padding: '1rem' }}>

                      {/* Sélecteur de service — affiché en mode création */}
                      {!editingListing?.id && (
                        <div style={{ marginBottom: '1.25rem', padding: '0.75rem 1rem', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                          <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: '0.4rem' }}>
                            {t('recruitment.forService')} *
                          </label>
                          <CustomDropdown
                            name="listingServiceType"
                            options={ALL_SERVICE_KEYS.map(k => ({ value: k, label: t(`services.${k}`, k) }))}
                            value={listingServiceType}
                            onChange={e => setListingServiceType(e.target.value)}
                            placeholder={t('recruitment.selectService')}
                          />
                        </div>
                      )}

                      <RecruitmentForm
                        details={recruitmentDetails}
                        errors={recruitmentErrors}
                        onChange={(field, value) => {
                          setRecruitmentDetails(prev => ({ ...prev, [field]: value }));
                          const key = `recruitment.${field}`;
                          if (recruitmentErrors[key]) setRecruitmentErrors(prev => ({ ...prev, [key]: '' }));
                        }}
                      />
                      {recruitmentMsg.text && !recruitmentSaving && (
                        <div style={{
                          marginTop: '0.75rem', padding: '0.6rem 0.9rem',
                          borderRadius: '8px', fontSize: '0.88rem',
                          background: recruitmentMsg.type === 'success' ? '#f0fdf4' : '#fef2f2',
                          color: recruitmentMsg.type === 'success' ? '#166534' : '#991b1b',
                          border: `1px solid ${recruitmentMsg.type === 'success' ? '#86efac' : '#fca5a5'}`,
                        }}>
                          {recruitmentMsg.text}
                        </div>
                      )}
                      <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.75rem', justifyContent: 'flex-end' }}>
                        <button
                          onClick={() => { setEditingListing(null); setRecruitmentDetails({}); setRecruitmentErrors({}); setRecruitmentMsg({ type: '', text: '' }); }}
                          style={{
                            padding: '0.6rem 1.2rem', borderRadius: '8px',
                            background: '#f3f4f6', color: '#374151',
                            border: 'none', cursor: 'pointer',
                          }}
                        >
                          {t('auth.back')}
                        </button>
                        <button
                          onClick={handleSaveListing}
                          disabled={recruitmentSaving}
                          style={{
                            display: 'flex', alignItems: 'center', gap: '6px',
                            padding: '0.6rem 1.5rem', borderRadius: '8px',
                            background: 'linear-gradient(135deg, #0F2A44, #2F80ED)',
                            color: '#fff', border: 'none', cursor: 'pointer',
                          }}
                        >
                          {recruitmentSaving
                            ? <><Loader size={14} className="animate-spin" />{t('recruitment.dashboard.saving')}</>
                            : <><Save size={14} />{t('recruitment.dashboard.save')}</>
                          }
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {activeTab === 'pricing' && userData?.role === 'provider' && (
            <div className="overview-section">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div>
                  <h3 className="section-subtitle pricing-section-title" style={{ margin: 0 }}>{t('pricing.title')}</h3>
                  <p style={{ color: '#94a3b8', fontSize: '0.82rem', marginTop: '0.5rem' }}>{t('pricing.description')}</p>
                </div>
              </div>

              {pricingMsg.text && (
                <div style={{
                  padding: '0.75rem 1rem', marginBottom: '1rem', borderRadius: '8px',
                  background: pricingMsg.type === 'success' ? '#f0fdf4' : '#fef2f2',
                  color: pricingMsg.type === 'success' ? '#166534' : '#991b1b',
                  border: `1px solid ${pricingMsg.type === 'success' ? '#86efac' : '#fca5a5'}`,
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                }}>
                  <span>{pricingMsg.text}</span>
                  <button onClick={() => setPricingMsg({ type: '', text: '' })} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.1rem', lineHeight: 1 }}>×</button>
                </div>
              )}

              {pricingLoading ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>
                  <Loader size={20} className="animate-spin" style={{ margin: '0 auto 0.5rem' }} />
                </div>
              ) : (
                <div className="pricing-table-container" style={{ background: '#fff', borderRadius: '16px', border: '1px solid #EEF2F6', boxShadow: '0 1px 2px rgba(15, 42, 68, 0.03)', overflow: 'hidden' }}>
                  {/* En-tête du tableau */}
                  {pricingItems.length > 0 && (
                  <div className="pricing-table-header" style={{
                    display: 'grid', gridTemplateColumns: '1fr 180px 80px',
                    color: '#0F2A44', padding: '0.85rem 1.25rem', fontWeight: 600, fontSize: '0.8rem',
                    gap: '0.5rem'
                  }}>
                    <span>{t('pricing.serviceNameLabel')}</span>
                    <span>{t('pricing.priceLabel')}</span>
                    <span style={{ textAlign: 'center' }}>{t('pricing.actionsLabel')}</span>
                  </div>
                  )}

                  {/* Lignes de tarif */}
                  {pricingItems.length === 0 && (
                    <div className="pricing-empty">
                      <div className="pricing-empty-icon"><DollarSign size={26} /></div>
                      <h4 className="pricing-empty-title">{t('pricing.emptyTitle')}</h4>
                      <p className="pricing-empty-hint">{t('pricing.emptyHint')}</p>
                      <button type="button" className="pricing-add-btn pricing-add-service pricing-empty-cta" onClick={handleAddPricingRow}>
                        <Plus size={18} /> {t('pricing.addFirst')}
                      </button>
                    </div>
                  )}
                  {pricingItems.map((item, idx) => (
                    <React.Fragment key={item._key}>
                    {renderPricingInsert(idx)}
                    {item.is_title ? (
                    <div className={`pricing-title-row${item._isNew ? ' pricing-title-row-new' : ''}`} data-pricing-key={item._key} style={{
                      margin: idx === 0 ? '1.5rem 1.25rem 1.5rem' : '3rem 1.25rem 1.75rem',
                    }}>
                      <div className="pricing-title-row-content">
                        <div className="pricing-title-line" />
                        <div style={{ flexShrink: 0 }}>
                          <input
                            type="text"
                            className="pricing-title-input"
                            value={item.service_name}
                            onChange={e => handlePricingRowChange(item._key, 'service_name', e.target.value)}
                            placeholder={t('pricing.sectionPlaceholder')}
                            style={{
                              padding: '0.2rem 0.1rem', textAlign: 'center',
                              border: 'none',
                              borderBottom: `2px solid ${pricingErrors[`${item._key}_service_name`] ? '#f87171' : 'transparent'}`,
                              borderRadius: 0, fontSize: '1.1rem', fontWeight: 800, color: '#0F2A44',
                              letterSpacing: '0.2px', outline: 'none', background: 'transparent',
                              width: `${Math.max((item.service_name || '').length + 2, 22)}ch`,
                              minWidth: '150px', maxWidth: '100%', boxSizing: 'border-box',
                            }}
                          />
                          {pricingErrors[`${item._key}_service_name`] && (
                            <div style={{ color: '#dc2626', fontSize: '0.75rem', textAlign: 'center' }}>{pricingErrors[`${item._key}_service_name`]}</div>
                          )}
                        </div>
                        <div className="pricing-title-line" />
                      </div>
                      {renderPricingRowControls(item, idx)}
                    </div>
                  ) : (
                    <div className={`pricing-row${item._isNew ? ' pricing-row-new' : ''}`} data-pricing-key={item._key} style={{
                      display: 'grid', gridTemplateColumns: '1fr 180px 80px',
                      padding: '1rem 1.1rem', gap: '0.5rem', alignItems: 'center',
                      borderBottom: (idx < pricingItems.length - 1 && !pricingItems[idx + 1]?.is_title) ? '1px solid #F1F5F9' : 'none',
                      background: item._isNew ? undefined : '#fff',
                    }}>
                      {/* En-tête carte mobile (numéro + monter/descendre + supprimer) */}
                      <div className="pricing-row-mobile-header">
                        <span className="pricing-row-badge">
                          {pricingItems.slice(0, idx + 1).filter(i => !i.is_title).length}
                        </span>
                        <div className="pricing-row-controls">
                          <div className="pricing-move-group">
                            <button
                              type="button"
                              className="pricing-move-btn"
                              disabled={idx === 0}
                              onClick={() => handleMovePricingRow(item._key, -1)}
                              aria-label={t('pricing.moveUp')}
                            >
                              <ChevronUp size={16} />
                            </button>
                            <button
                              type="button"
                              className="pricing-move-btn"
                              disabled={idx === pricingItems.length - 1}
                              onClick={() => handleMovePricingRow(item._key, 1)}
                              aria-label={t('pricing.moveDown')}
                            >
                              <ChevronDown size={16} />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeletePricingRow(item._key)}
                            className="pricing-delete-mobile"
                            aria-label={t('pricing.delete')}
                          >
                            <XCircle size={16} />
                          </button>
                        </div>
                      </div>

                      <div className="pricing-name-cell">
                        <span className="pricing-field-label">{t('pricing.serviceNameLabel')}</span>
                        <input
                          type="text"
                          value={item.service_name}
                          onChange={e => handlePricingRowChange(item._key, 'service_name', e.target.value)}
                          placeholder={t('pricing.serviceNamePlaceholder')}
                          style={{
                            width: '100%', padding: '0.45rem 0.7rem',
                            border: `1px solid ${pricingErrors[`${item._key}_service_name`] ? '#f87171' : '#EEF2F6'}`,
                            borderRadius: '6px', fontSize: '0.95rem', color: '#334155', fontWeight: 500, outline: 'none',
                            background: 'transparent',
                          }}
                        />
                        {pricingErrors[`${item._key}_service_name`] && (
                          <span style={{ color: '#dc2626', fontSize: '0.75rem' }}>{pricingErrors[`${item._key}_service_name`]}</span>
                        )}
                      </div>
                      <div className="pricing-price-cell">
                        <span className="pricing-field-label">{t('pricing.priceLabel')}</span>
                        <div style={{ position: 'relative' }}>
                          <span style={{
                            position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)',
                            color: '#64748b', fontSize: '0.9rem', fontWeight: 700, pointerEvents: 'none', userSelect: 'none',
                          }}>₪</span>
                          <input
                            type="text"
                            value={item.price}
                            onChange={e => handlePricingRowChange(item._key, 'price', e.target.value)}
                            placeholder={t('pricing.pricePlaceholder')}
                            style={{
                              width: '100%', padding: '0.45rem 0.7rem 0.45rem 1.9rem',
                              border: `1px solid ${pricingErrors[`${item._key}_price`] ? '#f87171' : '#EEF2F6'}`,
                              borderRadius: '6px', fontSize: '0.95rem', color: '#0F2A44', fontWeight: 700, outline: 'none',
                              background: '#F8FAFC', direction: 'ltr', textAlign: 'left',
                            }}
                          />
                        </div>
                        {pricingErrors[`${item._key}_price`] && (
                          <span style={{ color: '#dc2626', fontSize: '0.75rem' }}>{pricingErrors[`${item._key}_price`]}</span>
                        )}
                      </div>
                      <div className="pricing-delete-cell" style={{ display: 'flex', justifyContent: 'center' }}>
                        {renderPricingRowControls(item, idx)}
                      </div>
                    </div>
                    )}
                    </React.Fragment>
                  ))}
                  {pricingItems.length > 0 && renderPricingInsert(pricingItems.length)}

                  {/* Pied du tableau — Ajouter un service / une section */}
                  {pricingItems.length > 0 && (
                    <div className="pricing-add-wrapper pricing-add-grid">
                      <div className="pricing-add-col">
                        <button type="button" className="pricing-add-btn pricing-add-service" onClick={handleAddPricingRow}>
                          <Plus size={16} /> {t('pricing.addService')}
                        </button>
                        <span className="pricing-add-hint">{t('pricing.addServiceHint')}</span>
                      </div>
                      <div className="pricing-add-col">
                        <button type="button" className="pricing-add-btn pricing-add-section" onClick={handleAddPricingTitle}>
                          {t('pricing.addSection')}
                        </button>
                        <span className="pricing-add-hint">{t('pricing.sectionHint')}</span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Espace réservé : la barre fixe ne masque jamais le bas de la liste */}
              {pricingBarVisible && <div className="pricing-bar-spacer" aria-hidden="true" />}

              {/* Barre fixe : annulation de suppression + état d'enregistrement */}
              {pricingBarVisible && (
                <div className="pricing-floating">
                  {pricingUndo.length > 0 && (
                    <div className="pricing-toast" role="status">
                      <span>{t('pricing.deleted')}{pricingUndo.length > 1 ? ` (${pricingUndo.length})` : ''}</span>
                      <button type="button" className="pricing-toast-undo" onClick={handleUndoPricingDelete}>
                        <Undo2 size={15} /> {t('pricing.undo')}
                      </button>
                    </div>
                  )}
                  {(pricingDirty || pricingSaving || pricingSaved || pricingSaveError) && (
                    <div
                      className={`pricing-savebar${pricingSaveError ? ' is-error' : pricingSaving ? ' is-saving' : pricingDirty ? ' is-dirty' : ' is-saved'}`}
                      role="status"
                      aria-live="polite"
                    >
                      <span className="pricing-savebar-msg">
                        {pricingSaving ? (
                          <><Loader size={16} className="animate-spin" /> {t('pricing.saving')}</>
                        ) : pricingSaveError ? (
                          <><AlertCircle size={16} /> {pricingSaveError}</>
                        ) : pricingDirty ? (
                          <><span className="pricing-savebar-dot" /> {t('pricing.unsaved')}</>
                        ) : (
                          <><CheckCircle2 size={16} /> {t('pricing.savedOk')}</>
                        )}
                      </span>
                      {(pricingDirty || pricingSaving) && (
                        <button type="button" className="pricing-savebar-btn" onClick={handleSavePricing} disabled={pricingSaving}>
                          <Save size={15} /> {t('pricing.saveShort')}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Confirmation avant de quitter avec des modifications non enregistrées */}
              {leavePrompt && (
                <div className="pricing-leave-backdrop" onClick={() => setLeavePrompt(null)}>
                  <div
                    className="pricing-leave-modal"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="pricing-leave-title"
                    onClick={e => e.stopPropagation()}
                    onKeyDown={e => { if (e.key === 'Escape') setLeavePrompt(null); }}
                  >
                    <h4 id="pricing-leave-title">{t('pricing.leaveTitle')}</h4>
                    <p>{t('pricing.leaveText')}</p>
                    <div className="pricing-leave-actions">
                      <button type="button" className="pricing-leave-stay" autoFocus onClick={() => setLeavePrompt(null)}>
                        {t('pricing.leaveStay')}
                      </button>
                      <button type="button" className="pricing-leave-discard" onClick={confirmLeavePricing}>
                        {t('pricing.leaveDiscard')}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'settings' && (
           <div className="settings-section">
              {/* Carte "Informations personnelles" - visible pour tous les rôles */}
              <div className="settings-card" style={{ marginBottom: '1.5rem' }}>
                <div className="settings-card-header">
                  <User size={24} />
                  <h4>{t('dashboard.nameCard.title')}</h4>
                </div>
                <div className="settings-content">
                  {isEditingName ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      <div className="form-group">
                        <label>{t('dashboard.nameCard.firstName')}</label>
                        <input
                          type="text"
                          value={nameFormData.firstName}
                          onChange={(e) => setNameFormData(prev => ({ ...prev, firstName: e.target.value }))}
                          className="form-input"
                          placeholder={t('dashboard.nameCard.firstName')}
                        />
                      </div>
                      <div className="form-group">
                        <label>{t('dashboard.nameCard.lastName')}</label>
                        <input
                          type="text"
                          value={nameFormData.lastName}
                          onChange={(e) => setNameFormData(prev => ({ ...prev, lastName: e.target.value }))}
                          className="form-input"
                          placeholder={t('dashboard.nameCard.lastName')}
                        />
                      </div>
                      <div style={{ display: 'flex', gap: '0.75rem' }}>
                        <button
                          type="button"
                          onClick={handleSaveNameOnly}
                          disabled={nameEditLoading || !nameFormData.firstName.trim()}
                          className="btn btn-primary"
                        >
                          {nameEditLoading ? <><LoadingSpinner size="small" />{t('dashboard.saving')}</> : <><Save size={16} />{t('dashboard.saveChanges')}</>}
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsEditingName(false)}
                          disabled={nameEditLoading}
                          className="btn btn-secondary"
                        >
                          <X size={16} />{t('common.cancel')}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
                      <div>
                        <p style={{ margin: 0, fontWeight: 600, fontSize: '1.05rem' }}>
                          {user?.providerProfile?.serviceDetails?.service_first_name || userData?.firstName}{' '}
                          {user?.providerProfile?.serviceDetails?.service_last_name ?? userData?.lastName}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setNameFormData({
                            firstName: user?.providerProfile?.serviceDetails?.service_first_name || userData?.firstName || '',
                            lastName: user?.providerProfile?.serviceDetails?.service_last_name ?? userData?.lastName ?? ''
                          });
                          setIsEditingName(true);
                          setMessage(null);
                        }}
                        className="btn btn-secondary"
                        style={{ flexShrink: 0 }}
                      >
                        <Edit size={16} />{t('dashboard.nameCard.change')}
                      </button>
                    </div>
                  )}
                  {message && isEditingName === false && (
                    <div className={`message ${message.type}`} style={{ marginTop: '0.75rem' }}>
                      <div className="message-content">
                        {message.type === 'success' ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
                        <span>{message.text}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <h3 className="section-subtitle">{t('dashboard.security.title')}</h3>
              <p className="section-description">
                {t('dashboard.security.description')}
              </p>

              <div className="settings-card">
               <div className="settings-card-header">
                  <Lock size={24} />
                  <h4>{t('dashboard.security.changePassword')}</h4>
                </div>
                <div className="settings-content">
                  <form onSubmit={handlePasswordChange} className="settings-form">
                    
                    <div className="form-group">
                     <label htmlFor="currentPassword">{t('dashboard.security.currentPassword')}</label>
                      <div className="password-input-wrapper">
                        <input
                          type={showPasswords.current ? 'text' : 'password'}
                          id="currentPassword"
                          value={passwordData.currentPassword}
                          onChange={(e) => setPasswordData(prev => ({...prev, currentPassword: e.target.value}))}
                          className={`form-input password-input ${errors.currentPassword ? 'error' : ''}`}
placeholder={t('dashboard.security.currentPasswordPlaceholder')}
                          required
                        />
                        <button
                          type="button"
                          className="password-toggle"
                          onClick={() => togglePasswordVisibility('current')}
                          tabIndex="-1"
                        >
                          {showPasswords.current ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                      {errors.currentPassword && (
                        <span className="error-text">{errors.currentPassword}</span>
                      )}
                    </div>

                    <div className="form-group">
<label htmlFor="newPassword">{t('dashboard.security.newPassword')}</label>
                      <div className="password-input-wrapper">
                        <input
                          type={showPasswords.new ? 'text' : 'password'}
                          id="newPassword"
                          value={passwordData.newPassword}
                          onChange={(e) => setPasswordData(prev => ({...prev, newPassword: e.target.value}))}
                          className={`form-input password-input ${errors.newPassword ? 'error' : ''}`}
placeholder={t('dashboard.security.newPasswordPlaceholder')}
                          required
                        />
                        <button
                          type="button"
                          className="password-toggle"
                          onClick={() => togglePasswordVisibility('new')}
                          tabIndex="-1"
                        >
                          {showPasswords.new ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                      {errors.newPassword && (
                        <span className="error-text">{errors.newPassword}</span>
                      )}
                    </div>

                    <div className="form-group">
<label htmlFor="confirmPassword">{t('dashboard.security.confirmPassword')}</label>
                      <div className="password-input-wrapper">
                        <input
                          type={showPasswords.confirm ? 'text' : 'password'}
                          id="confirmPassword"
                          value={passwordData.confirmPassword}
                          onChange={(e) => setPasswordData(prev => ({...prev, confirmPassword: e.target.value}))}
                          className={`form-input password-input ${errors.confirmPassword ? 'error' : ''}`}
                          placeholder={t('dashboard.security.confirmPasswordPlaceholder')}
                          required
                        />
                        <button
                          type="button"
                          className="password-toggle"
                          onClick={() => togglePasswordVisibility('confirm')}
                          tabIndex="-1"
                        >
                          {showPasswords.confirm ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                      {errors.confirmPassword && (
                        <span className="error-text">{errors.confirmPassword}</span>
                      )}
                    </div>

                      {message && (
                      <div className={`message ${message.type}`} style={{ marginTop: '1rem' }}>
                        <div className="message-content">
                          {message.type === 'success' ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
                          <span>{message.text}</span>
                        </div>
                      </div>
                    )}

                    <button 
                      type="submit" 
                      className="btn btn-primary"
                      disabled={passwordLoading}
                    >
                    {passwordLoading ? (
                        <>
                          <LoadingSpinner size="small" />
                          {t('dashboard.security.changingPassword')}
                        </>
                      ) : (
                        <>
                          <Lock size={16} />
                          {t('dashboard.security.changePasswordBtn')}
                        </>
                      )}
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}

{activeTab === 'account-management' && (
  <div className="account-management-section">

    {hasDeletionScheduled && (
      <>
       <h3 className="section-subtitle">{t('dashboard.account.cancelDeletionTitle')}</h3>
        <p className="section-description">
          {t('dashboard.account.scheduledDeletionDesc', { date: deletionDate?.toLocaleDateString('he-IL') })}
        </p>

        <div className="settings-card">
          <div className="settings-card-header" style={{backgroundColor: '#10b981', color: 'white'}}>
            <CheckCircle size={24} />
            <h4>{t('dashboard.account.continueSubscription')}</h4>
          </div>
          <div className="settings-content">
            <div className="account-action-content">
              <div className="account-action-info">
           <h5>🎉 {t('dashboard.account.wantToStay')}</h5>
                <p>
                  {t('dashboard.account.cancelledSubscriptionDesc')}
                  <strong> {deletionDate?.toLocaleDateString('he-IL')}</strong>.
                </p>
                <p>
                  {t('dashboard.account.canCancelDeletion')}
                </p>
               <ul className="warning-list" style={{color: '#059669'}}>
                  <li>{t('dashboard.account.benefitProfileVisible')}</li>
                  <li>{t('dashboard.account.benefitReceiveContacts')}</li>
                  <li>{t('dashboard.account.benefitAllFeatures')}</li>
                  <li>{t('dashboard.account.benefitNoCosts')}</li>
                </ul>
              </div>
            <button 
                onClick={handleCancelDeletion}
                className="btn btn-success"
                style={{fontSize: '18px', padding: '15px 30px'}}
              >
                <Check size={20} />
                {t('dashboard.account.cancelDeletionBtn')}
              </button>
            </div>
          </div>
        </div>

        <div className="settings-card" style={{marginTop: '20px', borderColor: '#f59e0b'}}>
         <div className="settings-card-header" style={{backgroundColor: '#f59e0b', color: 'white'}}>
            <AlertTriangle size={24} />
            <h4>{t('dashboard.account.whatIfNotCancel')}</h4>
          </div>
          <div className="settings-content">
            <p>
              {t('dashboard.account.willBeDeletedOn', { date: deletionDate?.toLocaleDateString('he-IL') })}
            </p>
          </div>
        </div>
      </>
    )}

   {/* PAIEMENT DÉSACTIVÉ - RÉACTIVER QUAND SITE PAYANT
    {!hasDeletionScheduled && (
      <>
     <h3 className="section-subtitle">{t('dashboard.account.cancelSubscriptionTitle')}</h3>
        <p className="section-description">
          {t('dashboard.account.manageSubscriptions')}
        </p>

        {userData?.role === 'provider' && (
          <div className="settings-card">
       <div className="settings-card-header">
              <AlertCircle size={24} />
              <h4>{t('dashboard.account.cancelSubscriptionScheduled')}</h4>
            </div>
            <div className="settings-content">
              <div className="account-action-content">
                <div className="account-action-info">
               <h5>{t('dashboard.account.cancelWithScheduledDeletion')}</h5>
                  <p>
                    {t('dashboard.account.serviceWillContinue')}
                  </p>
                  <ul className="warning-list">
                    <li>{t('dashboard.account.warningProfileVisible')}</li>
                    <li>{t('dashboard.account.warningReceiveContacts')}</li>
                    <li>{t('dashboard.account.warningDeletedAtEnd')}</li>
                    <li>{t('dashboard.account.warningCanCancel')}</li>
                  </ul>
                </div>
                <div className="service-deletion-grid" style={{marginTop: '1rem'}}>
                  {userData.services?.map(service => (
                    <div key={service} className="service-deletion-card">
                      <div className="service-deletion-info">
                        <h5>{getServiceName(service)}</h5>
                        {activeService === service && (
                          <span className="active-badge">{t('dashboard.account.activeNow')}</span>
                        )}
                      </div>
                    <button
                        onClick={() => setCancelSubscriptionModal({
                          isOpen: true,
                          serviceType: service
                        })}
                        className="btn btn-warning btn-sm"
                      >
                        <X size={16} />
                        {t('dashboard.account.cancelSubscriptionBtn')}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </>
    )}
    */}

    <div className="settings-card danger-zone" style={{marginTop: '20px'}}>
      <div className="settings-card-header">
        <h4>{t('dashboard.account.immediateDeleteTitle')}</h4>
      </div>
      <div className="settings-content">
        <div className="account-action-content">
          <div className="account-action-info">
         <h5>{t('dashboard.account.deleteNowTitle')}</h5>
            <p>
              {t('dashboard.account.deleteNowDesc')}
            </p>
       {hasDeletionScheduled && (
              <p style={{color: '#dc2626', fontWeight: 'bold'}}>
                ⚠️ {t('dashboard.account.deleteInsteadOfWait', { date: deletionDate?.toLocaleDateString('he-IL') })}
              </p>
            )}
          <ul className="warning-list">
              <li>{t('dashboard.account.warningDataDeleted')}</li>
              <li>{t('dashboard.account.warningHistoryDeleted')}</li>
              <li>{t('dashboard.account.warningCantLogin')}</li>
              <li>{t('dashboard.account.warningIrreversible')}</li>
            </ul>
          </div>
         <div className="service-deletion-grid" style={{marginTop: '1rem'}}>
  {userData.services?.map(service => (
    <div key={service} className="service-deletion-card">
      <div className="service-deletion-info">
        <h5>{getServiceName(service)}</h5>
        {activeService === service && (
          <span className="active-badge">{t('dashboard.account.activeNow')}</span>
        )}
      </div>
    <button
        onClick={() => setDeleteServiceModal({
          isOpen: true,
          serviceType: service
        })}
        className="btn btn-danger btn-sm"
      >
        <XCircle size={16} />
        {t('dashboard.account.deleteNowBtn')}
      </button>
    </div>
  ))}
</div>
        </div>
      </div>
    </div>
    
  </div>
)}
        </div>

        <ResponseModal 
          isOpen={responseModal.isOpen}
          onClose={handleCloseResponseModal}
          reviewData={responseModal.reviewData}
        />

        <DeleteAccountModal
          isOpen={deleteAccountModal}
          onClose={() => setDeleteAccountModal(false)}
          onConfirm={handleDeleteAccount}
        />
 
{/* PAIEMENT DÉSACTIVÉ - RÉACTIVER QUAND SITE PAYANT
 <CancelSubscriptionModal
  isOpen={cancelSubscriptionModal.isOpen}
  onClose={() => setCancelSubscriptionModal({ isOpen: false, serviceType: null })}
  onConfirm={() => handleCancelSubscription(cancelSubscriptionModal.serviceType)}
  serviceName={cancelSubscriptionModal.serviceType}
/>
*/}

 {/* Modal — Suppression offre recrutement */}
        <DeleteListingModal
          isOpen={deleteListingModal.isOpen}
          onClose={() => setDeleteListingModal({ isOpen: false, id: null })}
          onConfirm={() => handleDeleteListing(deleteListingModal.id)}
        />

 {/* Modal — Ajouter un nouveau service */}
        {addServiceModal && (
          <div style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
            zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
          }} onClick={resetAddServiceModal}>
            <div style={{
              background: 'white', borderRadius: '16px', padding: '2rem',
              width: '100%', maxWidth: addServiceStep === 2 ? '600px' : '440px',
              boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
              maxHeight: '90vh', overflowY: 'auto'
            }} onClick={e => e.stopPropagation()}>

              {/* Header avec indicateur d'étape */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
                <h3 style={{ margin: 0, color: '#0F2A44', fontSize: '1.15rem', fontWeight: 700 }}>
                  {t('dashboard.addService.title')}
                </h3>
                <span style={{ fontSize: '0.8rem', color: '#9ca3af', fontWeight: 500 }}>
                  {addServiceStep} / 2
                </span>
              </div>

              {/* ÉTAPE 1 — Sélection du service et du type */}
              {addServiceStep === 1 && (
                <>
                  {/* Sélecteur de service */}
                  <div style={{ marginBottom: '1.25rem' }}>
                    <label style={{ display: 'block', fontWeight: 600, marginBottom: '0.5rem', fontSize: '0.9rem', color: '#374151' }}>
                      {t('dashboard.addService.selectService')} *
                    </label>
                    <CustomDropdown
                      name="addServiceType"
                      options={ALL_SERVICE_KEYS.map(k => ({ value: k, label: t(`services.${k}`, k) }))}
                      value={addServiceType}
                      onChange={e => { setAddServiceType(e.target.value); setAddServiceDetails({}); }}
                      placeholder={t('dashboard.addService.selectService')}
                      searchable={true}
                    />
                  </div>

                  {/* Type de recherche */}
                  <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{ display: 'block', fontWeight: 600, marginBottom: '0.5rem', fontSize: '0.9rem', color: '#374151' }}>
                      {t('dashboard.addService.seekingType')}
                    </label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {[
                        { value: 'clients', label: t('dashboard.addService.seekingClients') },
                        { value: 'recruitment', label: t('dashboard.addService.seekingRecruitment') },
                      ].map(opt => (
                        <label key={opt.value} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.9rem' }}>
                          <input type="radio" name="addServiceSeeking"
                            checked={addServiceSeeking === opt.value}
                            onChange={() => setAddServiceSeeking(opt.value)} />
                          {opt.label}
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Actions étape 1 */}
                  <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                    <button
                      onClick={resetAddServiceModal}
                      style={{ padding: '0.6rem 1.2rem', borderRadius: '8px', background: '#f3f4f6', color: '#374151', border: 'none', cursor: 'pointer' }}
                    >
                      {t('auth.back')}
                    </button>
                    <button
                      onClick={() => {
                        if (!addServiceType) {
                          setAddServiceMsg({ type: 'error', text: t('dashboard.addService.selectService') });
                          return;
                        }
                        setAddServiceMsg({ type: '', text: '' });
                        // Pré-remplir l'âge depuis le profil existant du prestataire
                        const existingAge = userData?.serviceDetails?.age;
                        if (existingAge) {
                          setAddServiceDetails(prev => ({ ...prev, age: existingAge }));
                        }
                        setAddServiceStep(2);
                      }}
                      disabled={!addServiceType}
                      style={{
                        padding: '0.6rem 1.5rem', borderRadius: '8px',
                        background: !addServiceType ? '#9ca3af' : 'linear-gradient(135deg, #0F2A44, #2F80ED)',
                        color: '#fff', border: 'none', cursor: !addServiceType ? 'not-allowed' : 'pointer',
                        fontWeight: 600,
                      }}
                    >
                      {t('common.next') || 'הבא'}
                    </button>
                  </div>
                </>
              )}

              {/* ÉTAPE 2 — Détails du service (cases à cocher) */}
              {addServiceStep === 2 && (
                <>
                  <div style={{ marginBottom: '1rem', padding: '0.6rem 0.9rem', background: '#f0f9ff', borderRadius: '8px', border: '1px solid #bae6fd', fontSize: '0.88rem', color: '#0369a1' }}>
                    {t(`services.${addServiceType}`, addServiceType)}
                  </div>

                  {addServiceSeeking === 'recruitment' ? (
                    <RecruitmentForm
                      details={addServiceDetails}
                      errors={recruitmentErrors}
                      onChange={(field, val) => setAddServiceDetails(prev => ({ ...prev, [field]: val }))}
                    />
                  ) : (
                    <>
                      <div style={{ marginBottom: '1.25rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.9rem', fontWeight: 600, color: '#0F2A44' }}>
                          {t('dashboard.addService.nameTitle')}
                        </label>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <input
                            type="text"
                            maxLength={60}
                            value={addServiceDetails.service_first_name || ''}
                            onChange={e => handleAddServiceFieldChange('service_first_name', e.target.value)}
                            placeholder={t('dashboard.addService.firstNamePlaceholder')}
                            style={{ flex: 1, padding: '0.6rem 0.75rem', border: '1px solid #d1d5db', borderRadius: '8px', fontSize: '0.95rem' }}
                          />
                          <input
                            type="text"
                            maxLength={60}
                            value={addServiceDetails.service_last_name || ''}
                            onChange={e => handleAddServiceFieldChange('service_last_name', e.target.value)}
                            placeholder={t('dashboard.addService.lastNamePlaceholder')}
                            style={{ flex: 1, padding: '0.6rem 0.75rem', border: '1px solid #d1d5db', borderRadius: '8px', fontSize: '0.95rem' }}
                          />
                        </div>
                        <p style={{ margin: '0.35rem 0 0', fontSize: '0.8rem', color: '#6b7280' }}>
                          {t('dashboard.addService.nameHint')}
                        </p>
                      </div>
                      <ServiceDetailsForm
                        serviceType={addServiceType}
                        serviceDetails={addServiceDetails}
                        errors={addServiceErrors}
                        handleServiceDetailsChange={handleAddServiceFieldChange}
                        handleExclusiveCheckbox={handleAddServiceExclusiveCheckbox}
                        hideLanguages={true}
                      />
                    </>
                  )}

                  {/* Message */}
                  {addServiceMsg.text && (
                    <div style={{
                      padding: '0.6rem 0.9rem', borderRadius: '8px', margin: '1rem 0', fontSize: '0.88rem',
                      background: addServiceMsg.type === 'success' ? '#f0fdf4' : '#fef2f2',
                      color: addServiceMsg.type === 'success' ? '#166534' : '#991b1b',
                      border: `1px solid ${addServiceMsg.type === 'success' ? '#86efac' : '#fca5a5'}`,
                    }}>
                      {addServiceMsg.text}
                    </div>
                  )}

                  {/* Actions étape 2 */}
                  <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
                    <button
                      onClick={() => { setAddServiceStep(1); setAddServiceMsg({ type: '', text: '' }); }}
                      style={{ padding: '0.6rem 1.2rem', borderRadius: '8px', background: '#f3f4f6', color: '#374151', border: 'none', cursor: 'pointer' }}
                    >
                      {t('auth.back')}
                    </button>
                    <button
                      onClick={handleAddService}
                      disabled={addServiceLoading}
                      style={{
                        padding: '0.6rem 1.5rem', borderRadius: '8px',
                        background: addServiceLoading ? '#9ca3af' : 'linear-gradient(135deg, #0F2A44, #2F80ED)',
                        color: '#fff', border: 'none', cursor: addServiceLoading ? 'not-allowed' : 'pointer',
                        fontWeight: 600,
                      }}
                    >
                      {addServiceLoading ? '...' : t('dashboard.addService.confirm')}
                    </button>
                  </div>
                </>
              )}

              {/* Message étape 1 */}
              {addServiceStep === 1 && addServiceMsg.text && (
                <div style={{
                  padding: '0.6rem 0.9rem', borderRadius: '8px', marginTop: '0.75rem', fontSize: '0.88rem',
                  background: '#fef2f2', color: '#991b1b', border: '1px solid #fca5a5',
                }}>
                  {addServiceMsg.text}
                </div>
              )}
            </div>
          </div>
        )}

 {/* 🆕 NOUVEAU MODAL - Suppression service spécifique */}
        <DeleteServiceModal
          isOpen={deleteServiceModal.isOpen}
          onClose={() => setDeleteServiceModal({ isOpen: false, serviceType: null })}
          onConfirm={() => handleDeleteService(deleteServiceModal.serviceType)}
          serviceName={deleteServiceModal.serviceType}
          hasOtherServices={userData?.services?.length > 1}
        />
        
      </div>
    </div>
  );
};

export default DashboardPage;