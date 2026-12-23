import React, { useState, useEffect, useRef } from 'react';
import { X, Mail, Lock, User, Phone, Eye, EyeOff, Loader, Upload, CheckCircle, AlertCircle, Zap,
  Wrench, Sparkles, Users, Briefcase, Layers, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { getAllCities, getNeighborhoodsByCity } from '../../data/israelLocations.js';
import SuccessModal from '../SuccessModal';
import ClientReferencesEditor, { emptyReferences, validReferences, MAX_CLIENT_REFERENCES } from '../common/ClientReferencesEditor';
import { isPricingRequired } from '../../utils/pricingRequirement';
import { Circle as TodoCircle, Check as TodoCheck } from 'lucide-react';
import imageCompression from 'browser-image-compression';
import ServiceDetailsForm from '../services/ServiceDetailsForm';
import RecruitmentForm from '../recruitment/RecruitmentForm';
import { useLanguage } from '../../context/LanguageContext';
import CustomDropdown from '../common/CustomDropdown';
import { SERVICES_META, CATEGORY_DEFINITIONS, RECRUITMENT_EXCLUDED_SERVICE_IDS } from '../../data/categories';
import { SERVICE_SEARCH_TERMS } from '../../data/serviceSearchTerms';
import { getServiceDetailsErrors } from '../../utils/serviceDetailsValidation';

// Fonction de scroll automatique vers le premier champ en erreur
// Description de soi demandée à l'inscription (même plafond que le dashboard : 300)
const SELF_DESCRIPTION_MIN = 30;
const SELF_DESCRIPTION_MAX = 300;
// Galerie photos à l'inscription : même règle que le calcul "profil 100%" (backend/utils/profileCompleteness.js)
const GALLERY_OPTIONAL_SERVICES = ['babysitting', 'property_management', 'doula', 'tutoring', 'art_therapy', 'eldercare', 'kinesiology', 'accountant', 'osteopath', 'acupuncture', 'massage'];
const GALLERY_MIN = 1;
const GALLERY_MAX = 10;

const scrollToFirstError = (errors, currentStep = 1) => {
  const errorFields = Object.keys(errors);
  if (errorFields.length === 0) return;

  const firstErrorField = errorFields[0];
  let targetElement = null;

  if (currentStep === 2) {
    switch (firstErrorField) {
      case 'name':
        targetElement = document.querySelector('input[name="name"]');
        break;
      case 'email':
        targetElement = document.querySelector('input[name="email"]');
        break;
      case 'phone':
        targetElement = document.querySelector('input[name="phone"]');
        break;
      case 'whatsappPhone':
        targetElement = document.querySelector('input[name="whatsappPhone"]');
        break;
      case 'password':
        targetElement = document.querySelector('input[name="password"]');
        break;
      case 'confirmPassword':
        targetElement = document.querySelector('input[name="confirmPassword"]');
        break;
      case 'workingAreas':
        targetElement = document.querySelector('.city-selector select');
        break;
      case 'profileImage':
        targetElement = document.querySelector('.image-upload-container');
        break;
      case 'galleryImages':
        targetElement = document.querySelector('.gallery-upload-container');
        break;
      case 'serviceDetails.description':
        targetElement = document.querySelector('textarea[name="selfDescription"]');
        break;
      default:
        if (firstErrorField.startsWith('serviceDetails.')) {
          const fieldName = firstErrorField.replace('serviceDetails.', '');
          targetElement = document.querySelector(`[data-field="${fieldName}"]`) ||
                         document.querySelector('.service-details-form');
        }
    }
  }

  if (targetElement) {
    targetElement.scrollIntoView({ 
      behavior: 'smooth', 
      block: 'center' 
    });
    
    setTimeout(() => {
      if (targetElement.tagName === 'INPUT' || targetElement.tagName === 'SELECT') {
        targetElement.focus();
      }
    }, 500);
  }
};

// Passer à true pour réafficher le choix « clients / recrutement » à l'inscription
const SHOW_RECRUITMENT_CHOICE = false;

// initialLead : coordonnées déjà saisies sur la page /join ({ name, email, phone, serviceType }).
// Dans ce cas on démarre directement à l'étape 2 (profil complet) ; le mot de passe se choisit en bas du profil.
const AuthModal = ({ isOpen, onClose, initialMode = 'login', initialLead = null }) => {
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const [mode, setMode] = useState(initialMode);
  // step : 1 = choix du service, 'lead' = coordonnées (le compte est créé ici),
  // 'explain' = écran qui explique les bénéfices, 2 = profil complet, 3 = recrutement
  const [step, setStep] = useState(1);
  const [accountCreated, setAccountCreated] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    whatsappDifferent: false,
    noWhatsapp: false,
    whatsappPhone: '',
    password: '',
    confirmPassword: '',
    role: 'provider',
    serviceType: '',
    seekingType: 'clients',
    profileImage: null,
    profileImagePreview: null,
    galleryImages: [],
    workingAreas: [],
    serviceDetails: {},
    recruitmentDetails: {},
    clientReferences: emptyReferences(),
    // tranziliaToken: null,
    // acceptAutoRenewal: false,
    // cardNumber: '',
    // cardExpiry: '',
    // cardCvv: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [galleryError, setGalleryError] = useState('');
  const [fieldValidation, setFieldValidation] = useState({
    email: { status: 'idle', message: '' },
    phone: { status: 'idle', message: '' },
    password: { status: 'idle', message: '' },
    confirmPassword: { status: 'idle', message: '' }
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successData, setSuccessData] = useState({});
  const [imageError, setImageError] = useState('');
  const [cities, setCities] = useState([]);
  const [selectedCity, setSelectedCity] = useState('');
  const [availableNeighborhoods, setAvailableNeighborhoods] = useState([]);
  const [locationMode, setLocationMode] = useState(''); // 'israel' | 'ezor' | 'city' | 'neighborhood'
  const [selectedEzor, setSelectedEzor] = useState('');
  
  const [neighborhoodInput, setNeighborhoodInput] = useState('');
  const [showNeighborhoodSuggestions, setShowNeighborhoodSuggestions] = useState(false);
  const modalRef = useRef(null);

  // Fonction pour gérer les checkboxes "Tout" vs options spécifiques
  const handleExclusiveCheckbox = (field, value, allValue, allOptions) => {
    const current = formData.serviceDetails[field] || [];
    
    if (value === allValue) {
      // Si on coche "Tout" → garder seulement "Tout"
      if (!current.includes(allValue)) {
        handleServiceDetailsChange(field, [allValue]);
      } else {
        // Si on décoche "Tout" → vider
        handleServiceDetailsChange(field, []);
      }
    } else {
      // Si on coche une option spécifique
      let newValues;
      if (current.includes(value)) {
        // Décocher cette option
        newValues = current.filter(v => v !== value);
      } else {
        // Cocher cette option et retirer "Tout" si présent
        newValues = [...current.filter(v => v !== allValue), value];
      }
      handleServiceDetailsChange(field, newValues);
    }
  };

  const [serviceSearch, setServiceSearch] = useState('');

  const emailCheckTimeout = useRef(null);
  const phoneCheckTimeout = useRef(null);
  const passwordCheckTimeout = useRef(null);

  const { login, register, loading, error, clearError, apiCall } = useAuth();


  const API_BASE = import.meta.env.VITE_API_URL || '/api';

const SERVICE_CARD_DEFS = [
  { key: 'plumbing', gradient: 'plumbing-gradient' },
  { key: 'electrician', gradient: 'electrician-gradient' },
  { key: 'locksmith', gradient: 'locksmith-gradient' },
  { key: 'painting', gradient: 'painting-gradient' },
  { key: 'air_conditioning', gradient: 'air_conditioning-gradient' },
  { key: 'drywall', gradient: 'drywall-gradient' },
  { key: 'aluminum', gradient: 'aluminum-gradient' },
  { key: 'metalwork', gradient: 'metalwork-gradient' },
  { key: 'glass_works', gradient: 'glass_works-gradient' },
  { key: 'gas_technician', gradient: 'gas_technician-gradient' },
  { key: 'waterproofing', gradient: 'waterproofing-gradient' },
  { key: 'carpentry', gradient: 'carpentry-gradient' },
  { key: 'handyman', gradient: 'handyman-gradient' },
  { key: 'contractor', gradient: 'contractor-gradient' },
  { key: 'moving', gradient: 'moving-gradient' },
  { key: 'gardening', gradient: 'gardening-gradient' },
  { key: 'pest_control', gradient: 'pest_control-gradient' },
  { key: 'cleaning', gradient: 'cleaning-gradient' },
  { key: 'laundry', gradient: 'laundry-gradient' },
  { key: 'property_management', gradient: 'property_management-gradient' },
  { key: 'home_organization', gradient: 'home_organization-gradient' },
  { key: 'event_decoration', gradient: 'event_decoration-gradient' },
  { key: 'event_entertainment', gradient: 'event_entertainment-gradient' },
  { key: 'event_equipment_rental', icon: '🎊', gradient: 'event_entertainment-gradient' },
  { key: 'event_food_stands', icon: '🍿', gradient: 'event_entertainment-gradient' },
  { key: 'dj', gradient: 'event_entertainment-gradient' },
  { key: 'private_chef', gradient: 'private_chef-gradient' },
  { key: 'catering', gradient: 'catering-gradient' },
  { key: 'pastry', gradient: 'pastry-gradient' },
  { key: 'photographer', gradient: 'photographer-gradient' },
  { key: 'tutoring', icon: '📚', gradient: 'tutoring-gradient' },
  { key: 'sports_activities', icon: '⚽', gradient: 'sports_activities-gradient' },
  { key: 'babysitting', icon: '👶', gradient: 'babysitting-gradient' },
  { key: 'petcare', gradient: 'petcare-gradient' },
  { key: 'eldercare', icon: '👵', gradient: 'eldercare-gradient' },
  { key: 'mechanic', gradient: 'mechanic-gradient' },
  { key: 'driver', gradient: 'driver-gradient' },
  { key: 'doula', icon: '🤰', gradient: 'eldercare-gradient' },
  { key: 'art_therapy', icon: '🎨', gradient: 'eldercare-gradient' },
  { key: 'kinesiology', icon: '🧠', gradient: 'eldercare-gradient' },
  { key: 'osteopath', icon: '🦴', gradient: 'eldercare-gradient' },
  { key: 'acupuncture', icon: '🪡', gradient: 'eldercare-gradient' },
  { key: 'massage', icon: '💆', gradient: 'eldercare-gradient' },
  { key: 'water_systems', icon: '💧', gradient: 'locksmith-gradient' },
  { key: 'accountant', icon: '🧾', gradient: 'locksmith-gradient' },
  { key: 'security_cameras', icon: '📹', gradient: 'locksmith-gradient' },
  { key: 'security_alarms', icon: '🚨', gradient: 'locksmith-gradient' },
  { key: 'intercom_access', icon: '🔔', gradient: 'locksmith-gradient' },
  { key: 'networking', icon: '🌐', gradient: 'locksmith-gradient' },
  { key: 'audio_systems', icon: '🔊', gradient: 'locksmith-gradient' },
  { key: 'smart_home', icon: '🏠', gradient: 'locksmith-gradient' }
];

// Réutilise les mêmes images que la page d'accueil / catégories (SERVICES_META)
// pour éviter que les deux listes divergent (photo différente pour un même service).
const services = SERVICE_CARD_DEFS.map(({ key, icon, gradient }) => ({
  key,
  name: t(`services.${key}`),
  icon,
  image: SERVICES_META[key]?.image,
  gradient
}));

// Regroupe les 35 services par catégorie (mêmes catégories que la page d'accueil)
// et filtre selon la recherche, pour éviter une longue grille non-structurée.
// La recherche matche sur le nom du service dans TOUTES les langues du site
// (pas seulement la langue active), pour que taper "chef" ou "טבח" marche pareil.
const normalizedServiceSearch = serviceSearch.trim().toLowerCase();
const matchesSearch = (key) => {
  if (!normalizedServiceSearch) return true;
  const terms = SERVICE_SEARCH_TERMS[key] || [];
  return terms.some(term => term.toLowerCase().includes(normalizedServiceSearch));
};
const groupedServices = CATEGORY_DEFINITIONS
  .filter(category => !category.hidden)
  .map(category => ({
    id: category.id,
    title: category.names[language] || category.names.he,
    items: services.filter(service =>
      category.serviceIds.includes(service.key) && matchesSearch(service.key) &&
      !(formData.seekingType === 'recruitment' && RECRUITMENT_EXCLUDED_SERVICE_IDS.includes(service.key))
    )
  }))
  .filter(category => category.items.length > 0);


  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setStep(initialMode === 'register' && initialLead ? 2 : 1);
      setAccountCreated(false);
      setFormData({
        name: initialMode === 'register' && initialLead ? initialLead.name : '',
        email: initialMode === 'register' && initialLead ? initialLead.email : '',
        phone: initialMode === 'register' && initialLead ? initialLead.phone : '',
        whatsappDifferent: false,
        noWhatsapp: false,
        whatsappPhone: '',
        password: '',
        confirmPassword: '',
        role: 'provider',
        serviceType: initialMode === 'register' && initialLead ? initialLead.serviceType : '',
        seekingType: 'clients',
        profileImage: null,
        profileImagePreview: null,
        galleryImages: [],
        workingAreas: [],
        serviceDetails: {},
        recruitmentDetails: {},
        clientReferences: emptyReferences(),
      });
      setErrors({});
      setSubmitError('');
      clearError();
      setFieldValidation({
        email: { status: 'idle', message: '' },
        phone: { status: 'idle', message: '' },
        password: { status: 'idle', message: '' },
        confirmPassword: { status: 'idle', message: '' }
      });
      setShowPassword(false);
      setShowConfirmPassword(false);
      setSelectedCity('');
      setAvailableNeighborhoods([]);
      setLocationMode('');
      setSelectedEzor('');
      setImageError('');
    }
  }, [isOpen, initialMode, initialLead, clearError]);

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

  useEffect(() => {
    const authForm = document.querySelector('.auth-modal .auth-form');
if (authForm) {
  authForm.scrollTop = 0;
}
  }, [step]);

  useEffect(() => {
    if (mode === 'register' && step === 1 && formData.serviceType) {
      setTimeout(() => {
       const authForm = document.querySelector('.auth-modal .auth-form');
if (authForm) {
  authForm.scrollTo({ 
    top: authForm.scrollHeight,
    behavior: 'smooth'
  });
}
      }, 300);
    }
  }, [mode, step, formData.serviceType]);

  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) return false;
    
    const domain = email.split('@')[1];
    const invalidDomains = ['example.com', 'test.com', 'fake.com'];
    return !invalidDomains.includes(domain);
  };

  const validatePhone = (phone) => {
    return true;
  };

  const validatePasswordStrength = (password) => {
    const requirements = [];
    if (password.length < 6) requirements.push(t('auth.validation.min6chars'));
    return requirements;
  };

  const checkEmailExists = async (email) => {
    setFieldValidation(prev => ({ 
      ...prev, 
      email: { status: 'checking', message: '' } 
    }));

    try {
      const response = await fetch(`${API_BASE}/auth/check-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          email,
          serviceType: formData.serviceType
        })
      });

      const data = await response.json();

  if (data.forThisService) {
  setFieldValidation(prev => ({ 
    ...prev, 
    email: { status: 'invalid', message: t('auth.validation.emailAlreadyRegistered') } 
  }));
} else if (data.available) {
  setFieldValidation(prev => ({ 
    ...prev, 
    email: { status: 'valid', message: '' } 
  }));
} else {
  setFieldValidation(prev => ({ 
    ...prev, 
    email: { status: 'invalid', message: data.message || t('auth.validation.emailExists') } 
  }));
}
    } catch (error) {
      console.error('Error checking email:', error);
      setFieldValidation(prev => ({ 
        ...prev, 
        email: { status: 'idle', message: '' } 
      }));
    }
  };

  const checkPhoneExists = async (phone, serviceType) => {
    if (!phone || !serviceType) return;
    
    setFieldValidation(prev => ({ 
      ...prev, 
      phone: { status: 'checking', message: '' } 
    }));

    try {
      const response = await fetch(`${API_BASE}/auth/check-phone`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          phone,
          serviceType
        })
      });

      const data = await response.json();

     if (data.phoneExists) {
  setFieldValidation(prev => ({ 
    ...prev, 
    phone: { status: 'invalid', message: t('auth.validation.phoneExists') } 
  }));
} else {
  setFieldValidation(prev => ({ 
    ...prev, 
    phone: { status: 'valid', message: '' } 
  }));
}
    } catch (error) {
      console.error('Error checking phone:', error);
      setFieldValidation(prev => ({ 
        ...prev, 
        phone: { status: 'idle', message: '' } 
      }));
    }
  };

 const checkPasswordForExistingAccount = async (email, password) => {
  console.log('🔍 checkPasswordForExistingAccount called');
  console.log('Email:', email, 'Password:', password, 'Length:', password?.length);
  console.log('Email validation status:', fieldValidation.email.status);
  
  if (!email || !password || password.length < 6) {
    console.log('❌ Condition non remplie - return early');
    return;
  }
  
  if (fieldValidation.email.status !== 'valid') {
    console.log('❌ Email status not valid:', fieldValidation.email.status);
    return;
  }
  
  try {
    console.log('📧 Checking if email exists for another service...');
    const response = await fetch(`${API_BASE}/auth/check-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, serviceType: formData.serviceType })
    });
    const emailData = await response.json();
    console.log('📧 Email check response:', emailData);
    
  if (!emailData.exists) {
  console.log('✅ Nouveau compte - pas besoin de vérifier le mot de passe');
  return;
}
    
    if (emailData.forThisService) {
      console.log('⚠️ Déjà inscrit pour ce service');
      return;
    }
    
    console.log('🔐 Compte existe pour autre service - vérification mot de passe...');
    setFieldValidation(prev => ({ 
  ...prev, 
  password: { status: 'checking', message: t('auth.validation.checkingPassword') } 
}));
    
    const passResponse = await fetch(`${API_BASE}/auth/verify-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const passData = await passResponse.json();
    console.log('🔐 Password check response:', passData);
    
if (passData.accountExists && !passData.valid) {
  console.log('❌ Mot de passe incorrect!');
  setFieldValidation(prev => ({ 
    ...prev, 
    password: { status: 'invalid', message: t('auth.validation.passwordNotMatch') } 
  }));
} else {
  console.log('✅ Mot de passe correct ou nouveau compte');
  setFieldValidation(prev => ({ 
    ...prev, 
    password: { status: 'valid', message: passData.accountExists ? t('auth.validation.passwordMatch') : t('auth.validation.strongPassword') } 
  }));
}
    
  } catch (error) {
    console.error('❌ Error checking password:', error);
  }
};

const checkIdentityConflict = async (phone, email, fullName) => {
  if (!fullName || fullName.trim().length < 2) return;
  
  try {
    const response = await fetch(`${API_BASE}/auth/check-identity`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        phone: phone?.replace(/[\s-]/g, ''), 
        email, 
        fullName 
      })
    });
    
    const data = await response.json();
    
    if (!data.valid) {
      if (data.field === 'phone') {
        setFieldValidation(prev => ({ 
          ...prev, 
          phone: { status: 'invalid', message: data.message } 
        }));
      } else if (data.field === 'email') {
        setFieldValidation(prev => ({ 
          ...prev, 
          email: { status: 'invalid', message: data.message } 
        }));
      }
      return false;
    }
    return true;
  } catch (error) {
    console.error('Error checking identity:', error);
    return true;
  }
};

  const validatePhoneField = (phone) => {
    if (!phone) {
      setFieldValidation(prev => ({ 
        ...prev, 
        phone: { status: 'idle', message: '' } 
      }));
      return;
    }

  if (validatePhone(phone)) {
  setFieldValidation(prev => ({ 
    ...prev, 
    phone: { status: 'valid', message: t('auth.validation.validPhone') } 
  }));
} else {
  setFieldValidation(prev => ({ 
    ...prev, 
    phone: { status: 'invalid', message: t('auth.validation.phoneInvalid') } 
  }));
}
  };

  const validatePasswordField = (password) => {
    const missingRequirements = validatePasswordStrength(password);
    
  if (missingRequirements.length === 0) {
  setFieldValidation(prev => ({ 
    ...prev, 
    password: { status: 'valid', message: t('auth.validation.strongPassword') } 
  }));
} else {
  setFieldValidation(prev => ({ 
    ...prev, 
    password: { status: 'invalid', message: `${t('auth.validation.missing')}: ${missingRequirements.join(', ')}` } 
  }));
}
  };

  const validateConfirmPassword = (confirmPassword) => {
    if (!confirmPassword) {
      setFieldValidation(prev => ({ 
        ...prev, 
        confirmPassword: { status: 'idle', message: '' } 
      }));
      return;
    }

   if (confirmPassword === formData.password) {
  setFieldValidation(prev => ({ 
    ...prev, 
    confirmPassword: { status: 'valid', message: t('auth.validation.passwordsMatch') } 
  }));
} else {
  setFieldValidation(prev => ({ 
    ...prev, 
    confirmPassword: { status: 'invalid', message: t('auth.validation.passwordMismatch') } 
  }));
}
  };

  const validateStep1 = () => {
    const newErrors = {};

    if (mode === 'register' && !formData.serviceType) {
  newErrors.serviceType = t('auth.validation.serviceRequired');
}

if (mode === 'login') {
  if (!formData.email.trim()) {
    newErrors.email = t('auth.validation.emailRequired');
  }

  if (!formData.password) {
    newErrors.password = t('auth.validation.passwordRequired');
  }
}

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Étape "coordonnées" : nom, e-mail, téléphone, mot de passe (ce qui crée le compte)
  const validateAccountStep = () => {
    const newErrors = {};

    if (fieldValidation.email.status === 'checking') {
  newErrors.email = t('auth.validation.waitingEmail');
  setErrors(newErrors);

  return false;
}

if (!formData.name.trim()) {
  newErrors.name = t('auth.validation.nameRequired');
}

if (!formData.email.trim()) {
  newErrors.email = t('auth.validation.emailRequired');
} else if (!validateEmail(formData.email)) {
  newErrors.email = t('auth.validation.emailInvalid');
} else if (fieldValidation.email.status === 'invalid') {
  newErrors.email = fieldValidation.email.message;
}

if (!formData.phone.trim()) {
  newErrors.phone = t('auth.validation.phoneRequired');
} else if (!validatePhone(formData.phone)) {
  newErrors.phone = t('auth.validation.phoneInvalid');
} else if (fieldValidation.phone.status === 'invalid') {
  newErrors.phone = fieldValidation.phone.message;
}

if (formData.whatsappDifferent && !formData.noWhatsapp && !formData.whatsappPhone.trim()) {
  newErrors.whatsappPhone = t('auth.validation.whatsappRequired');
}

if (!formData.password) {
  newErrors.password = t('auth.validation.passwordRequired');
} else if (validatePasswordStrength(formData.password).length > 0) {
  newErrors.password = t('auth.validation.passwordWeak');
}

if (!formData.confirmPassword) {
  newErrors.confirmPassword = t('auth.validation.confirmPasswordRequired');
} else if (formData.password !== formData.confirmPassword) {
  newErrors.confirmPassword = t('auth.validation.passwordMismatch');
}

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Étape "profil complet" : zones, photo, détails du service, description, galerie
  const validateStep2 = () => {
    const newErrors = {};
    const { serviceDetails } = formData;

    // Venu de /join : le compte n'existe pas encore, le mot de passe se choisit ici
    if (initialLead) {
      if (!formData.password) {
        newErrors.password = t('auth.validation.passwordRequired');
      } else if (validatePasswordStrength(formData.password).length > 0) {
        newErrors.password = t('auth.validation.passwordWeak');
      }
      if (!formData.confirmPassword) {
        newErrors.confirmPassword = t('auth.validation.confirmPasswordRequired');
      } else if (formData.password !== formData.confirmPassword) {
        newErrors.confirmPassword = t('auth.validation.passwordMismatch');
      }
    }

if (!formData.workingAreas || formData.workingAreas.length === 0) {
  newErrors.workingAreas = t('auth.validation.workingAreasRequired');
  console.log('⚠️ ERREUR workingAreas ajoutée:', newErrors.workingAreas); 
}
console.log('🔍 AVANT SWITCH - serviceType:', formData.serviceType);
console.log('🔍 serviceDetails object:', serviceDetails);

    // Si recrutement seul → pas besoin de valider les détails de service
    if (formData.seekingType === 'recruitment') {
      setErrors(newErrors);
      return Object.keys(newErrors).length === 0;
    }

    // Photo de profil obligatoire (nécessaire pour que le profil soit vérifié)
    if (!formData.profileImage) {
      newErrors.profileImage = t('auth.validation.profileImageRequired');
    }

    // Galerie photos obligatoire (sauf services où elle est optionnelle)
    if (!GALLERY_OPTIONAL_SERVICES.includes(formData.serviceType) && (formData.galleryImages || []).length < GALLERY_MIN) {
      newErrors.galleryImages = t('auth.validation.galleryRequired', { min: GALLERY_MIN });
    }

    const serviceDetailsErrors = getServiceDetailsErrors(formData.serviceType, serviceDetails, t);
    Object.entries(serviceDetailsErrors).forEach(([field, message]) => {
      newErrors[`serviceDetails.${field}`] = message;
    });

    // Description de soi : min/max de caractères
    if ((serviceDetails.description || '').trim().length < SELF_DESCRIPTION_MIN) {
      newErrors['serviceDetails.description'] = t('auth.validation.selfDescriptionMin', { min: SELF_DESCRIPTION_MIN });
    }

// Juste avant setErrors(newErrors);
console.log('📋 VRAIES ERREURS newErrors:', JSON.stringify(newErrors));
setErrors(newErrors);
    
    if (Object.keys(newErrors).length > 0) {
      setTimeout(() => {
        scrollToFirstError(newErrors, 2);
      }, 100);
      return false;  // ← AJOUTE CETTE LIGNE ICI
    }
    
    return true;  // ← CHANGE CETTE LIGNE (au lieu de Object.keys...)
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }

    if (name === 'email' && mode === 'register' && step === 'lead') {
      clearTimeout(emailCheckTimeout.current);
      
      if (fieldValidation.email.status !== 'invalid') {
        setFieldValidation(prev => ({ 
          ...prev, 
          email: { status: 'idle', message: '' } 
        }));
      }

      if (validateEmail(value)) {
        emailCheckTimeout.current = setTimeout(() => {
          checkEmailExists(value);
        }, 1000);
      } else if (value.trim()) {
  setFieldValidation(prev => ({ 
    ...prev, 
    email: { status: 'invalid', message: t('auth.validation.emailInvalid') } 
  }));
} else {
        setFieldValidation(prev => ({ 
          ...prev, 
          email: { status: 'idle', message: '' } 
        }));
      }
    }

 if (name === 'password' && mode === 'register' && (step === 'lead' || (step === 2 && initialLead))) {
  clearTimeout(passwordCheckTimeout.current);
  if (value.trim()) {
    const missingRequirements = validatePasswordStrength(value);
    
    if (missingRequirements.length > 0) {
  setFieldValidation(prev => ({ 
    ...prev, 
    password: { status: 'invalid', message: `${t('auth.validation.missing')}: ${missingRequirements.join(', ')}` } 
  }));
} else {
  setFieldValidation(prev => ({ 
    ...prev, 
    password: { status: 'valid', message: t('auth.validation.strongPassword') } 
  }));
      
      // Puis vérifier si le compte existe
      passwordCheckTimeout.current = setTimeout(() => {
        checkPasswordForExistingAccount(formData.email, value);
      }, 800);
    }
  } else {
    setFieldValidation(prev => ({ 
      ...prev, 
      password: { status: 'idle', message: '' } 
    }));
  }
}

    if (name === 'confirmPassword' && mode === 'register' && (step === 'lead' || (step === 2 && initialLead))) {
      validateConfirmPassword(value);
    }

    if (name === 'name' && mode === 'register' && step === 'lead') {
  clearTimeout(window.identityCheckTimeout);
  window.identityCheckTimeout = setTimeout(() => {
    if (formData.phone || formData.email) {
      checkIdentityConflict(formData.phone, formData.email, value);
    }
  }, 1000);
}

    if (name === 'phone' && mode === 'register' && step === 'lead') {
      clearTimeout(phoneCheckTimeout.current);
      
      if (!value.trim()) {
        setFieldValidation(prev => ({ 
          ...prev, 
          phone: { status: 'idle', message: '' } 
        }));
        return;
      }
      
      if (validatePhone(value)) {
        phoneCheckTimeout.current = setTimeout(() => {
          checkPhoneExists(value, formData.serviceType);
        }, 1000);
      } else {
  setFieldValidation(prev => ({ 
    ...prev, 
    phone: { status: 'invalid', message: t('auth.validation.phoneInvalid') } 
  }));
}
    }
  };

  const handlePhoneBlur = () => {
    if (mode === 'register' && step === 'lead') {
      validatePhoneField(formData.phone);
    }
  };

  const handleServiceDetailsChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      serviceDetails: {
        ...prev.serviceDetails,
        [field]: value
      }
    }));

    const errorKey = `serviceDetails.${field}`;
    if (errors[errorKey]) {
      setErrors(prev => ({
        ...prev,
        [errorKey]: ''
      }));
    }
  };

  const handleRecruitmentDetailsChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      recruitmentDetails: { ...prev.recruitmentDetails, [field]: value }
    }));
    const key = `recruitment.${field}`;
    if (errors[key]) setErrors(prev => ({ ...prev, [key]: '' }));
  };

  const handleServiceChange = (serviceType) => {
    setFormData(prev => ({
      ...prev,
      serviceType,
      serviceDetails: {}
    }));
    
    if (errors.serviceType) {
      setErrors(prev => ({ ...prev, serviceType: '' }));
    }
  };

  const handleWorkingAreasChange = (neighborhood) => {
    setFormData(prev => {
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

    if (errors.workingAreas) {
      setErrors(prev => ({ ...prev, workingAreas: '' }));
    }
  };

  const handleGalleryUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;

    const allowedFormats = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const MAX_SIZE = 5 * 1024 * 1024;
    const room = GALLERY_MAX - (formData.galleryImages || []).length;
    if (room <= 0) {
      setGalleryError(t('auth.validation.galleryMax', { max: GALLERY_MAX }));
      return;
    }

    setGalleryError('');
    const added = [];
    for (const file of files.slice(0, room)) {
      if (!allowedFormats.includes(file.type)) { setGalleryError(t('auth.validation.imageFormatError')); continue; }
      if (file.size > MAX_SIZE) { setGalleryError(t('auth.validation.imageSizeError')); continue; }
      try {
        const compressed = await imageCompression(file, { maxSizeMB: 1, maxWidthOrHeight: 1920, useWebWorker: true, fileType: file.type });
        added.push({ file: compressed, preview: URL.createObjectURL(compressed) });
      } catch (err) {
        console.error('Erreur compression galerie:', err);
        setGalleryError(t('auth.validation.imageCompressionError'));
      }
    }
    if (files.length > room) setGalleryError(t('auth.validation.galleryMax', { max: GALLERY_MAX }));
    if (added.length) {
      setFormData(prev => ({ ...prev, galleryImages: [...(prev.galleryImages || []), ...added] }));
      setErrors(prev => ({ ...prev, galleryImages: '' }));
    }
  };

  const handleGalleryRemove = (index) => {
    setFormData(prev => {
      const list = [...(prev.galleryImages || [])];
      const [removed] = list.splice(index, 1);
      if (removed && removed.preview) URL.revokeObjectURL(removed.preview);
      return { ...prev, galleryImages: list };
    });
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const allowedFormats = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    
   if (!allowedFormats.includes(file.type)) {
  setImageError(t('auth.validation.imageFormatError'));
  e.target.value = '';
  return;
}

const MAX_SIZE = 5 * 1024 * 1024;

if (file.size > MAX_SIZE) {
  setImageError(t('auth.validation.imageSizeError'));
  e.target.value = '';
  return;
}

    setImageError('');

    try {
      const options = {
        maxSizeMB: 1,
        maxWidthOrHeight: 1920,
        useWebWorker: true,
        fileType: file.type
      };

      const compressedFile = await imageCompression(file, options);
      const previewUrl = URL.createObjectURL(compressedFile);
      
      setFormData(prev => ({
        ...prev,
        profileImage: compressedFile,
        profileImagePreview: previewUrl
      }));

      console.log(`✅ Image compressée: ${(file.size / 1024 / 1024).toFixed(2)}MB → ${(compressedFile.size / 1024 / 1024).toFixed(2)}MB`);

    } catch (error) {
      console.error('Erreur compression:', error);
     setImageError(t('auth.validation.imageCompressionError'));
      e.target.value = '';
    }
  };

  useEffect(() => {
    return () => {
      if (formData.profileImagePreview) {
        URL.revokeObjectURL(formData.profileImagePreview);
      }
    };
  }, [formData.profileImagePreview]);

  const handleStep1Submit = (e) => {
    e.preventDefault();
    
    if (!validateStep1()) return;

    if (mode === 'login') {
      handleFinalSubmit();
    } else {
      setStep('lead');
    }
  };

  // Étape "coordonnées" : crée tout de suite le compte (sans détails de service).
  // Le profil complet est envoyé plus tard par handleFinalSubmit avec les mêmes identifiants :
  // le backend reconnaît le compte existant et complète la fiche.
  const handleLeadSubmit = async (e) => {
    e.preventDefault();
    if (!validateAccountStep()) {
      setTimeout(() => {
        const firstError = document.querySelector('.auth-form .error-text');
        if (firstError) firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 50);
      return;
    }

    setIsSubmitting(true);
    setSubmitError('');
    try {
      const leadFormData = new FormData();
      leadFormData.append('name', formData.name);
      leadFormData.append('email', formData.email);
      leadFormData.append('phone', formData.phone.replace(/[\s\-(). /]/g, ''));
      if (formData.noWhatsapp) {
        leadFormData.append('noWhatsapp', 'true');
      } else if (formData.whatsappDifferent && formData.whatsappPhone.trim()) {
        leadFormData.append('whatsappPhone', formData.whatsappPhone.replace(/[\s\-(). /]/g, ''));
      }
      leadFormData.append('password', formData.password);
      leadFormData.append('role', 'provider');
      leadFormData.append('serviceType', formData.serviceType);
      leadFormData.append('seekingType', formData.seekingType);

      const result = await register(leadFormData, true);
      if (!result?.success) {
        const firstFieldError = result?.errors?.[0]?.message;
        setSubmitError(firstFieldError || result?.message || t('auth.errors.serverError'));
        // Le message d'erreur est sous le mot de passe : on le ramène à l'écran pour qu'il ne passe pas inaperçu
        setTimeout(() => document.querySelector('.auth-modal .error-message')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
        return;
      }

      localStorage.setItem('activeService', formData.serviceType);
      setAccountCreated(true);
      // L'écran d'explication parle de clients ; pour un recrutement on passe directement au profil.
      setStep(formData.seekingType === 'clients' ? 'explain' : 2);
    } catch (err) {
      console.error('Lead registration error:', err);
      setSubmitError(err?.message || t('auth.errors.serverError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // "Je complète plus tard" : le compte existe déjà, on l'envoie vers son espace.
  const handleCompleteLater = () => {
    onClose();
    setTimeout(() => navigate('/dashboard'), 100);
  };

const handleStep2Submit = (e) => {
  e.preventDefault();
  
  console.log('🚀 handleStep2Submit appelé');
  
  // ✅ LIRE LES VALEURS DIRECTEMENT DU DOM AVANT VALIDATION
  if (formData.serviceType === 'babysitting') {
    const ageInput = document.querySelector('[data-field="age"]');
    const experienceInput = document.querySelector('[data-field="experience"]');
    const canTravelSelect = document.querySelector('[data-field="can_travel_alone"]');

    console.log('🎯 LECTURE DIRECTE DU DOM:', {
      age: ageInput?.value,
      experience: experienceInput?.value,
      can_travel_alone: canTravelSelect?.value,
      can_travel_alone_raw: canTravelSelect
    });

    // Mettre à jour formData.serviceDetails avec les VRAIES valeurs du DOM
    setFormData(prev => {
      const newServiceDetails = {
        ...prev.serviceDetails,
        age: ageInput?.value || prev.serviceDetails.age,
        experience: experienceInput?.value || prev.serviceDetails.experience,
      };
      
      // ✅ Gérer can_travel_alone séparément
      if (canTravelSelect && canTravelSelect.value !== '') {
        newServiceDetails.can_travel_alone = canTravelSelect.value === 'yes';
      } else if (prev.serviceDetails.can_travel_alone !== undefined) {
        // Garder la valeur existante si le select est vide mais qu'on a déjà une valeur
        newServiceDetails.can_travel_alone = prev.serviceDetails.can_travel_alone;
      }
      
      console.log('📝 NEW serviceDetails:', newServiceDetails);
      
      return {
        ...prev,
        serviceDetails: newServiceDetails
      };
    });
    
    // Attendre que l'état soit mis à jour avant de valider
    setTimeout(() => {
      const isValid = validateStep2();
      console.log('✅ Validation result:', isValid);
      console.log('❌ Errors après validation:', errors);
      console.log('❌ Errors après validation:', JSON.stringify(errors));
      
      if (!isValid) {
        console.log('❌ Validation échouée - arrêt');
        return;
      }

      if (formData.seekingType !== 'clients') {
        setStep(3);
        return;
      }
      handleFinalSubmit();
    }, 50);
    
    return;
  }
  
  // Pour les autres services, validation normale
  const isValid = validateStep2();
  console.log('✅ Validation result:', isValid);
  console.log('❌ Errors après validation:', errors);
  
if (!isValid) {
    console.log('❌ Validation échouée - arrêt');
    return;
  }
  
  // Si recrutement → step 3
  if (formData.seekingType !== 'clients') {
    setStep(3);
    return;
  }

  handleFinalSubmit();
};

  const validateStep3 = () => {
    const newErrors = {};
    const rd = formData.recruitmentDetails;
    if (!rd.contract_type) newErrors['recruitment.contract_type'] = t('recruitment.error.contract_type');
    if (!rd.salary?.trim()) newErrors['recruitment.salary'] = t('recruitment.error.salary');
    if (!rd.payment_type) newErrors['recruitment.payment_type'] = t('recruitment.error.payment_type');
    if (!rd.availability_days || rd.availability_days.length === 0) newErrors['recruitment.availability_days'] = t('recruitment.error.availability_days');
    if (!rd.availability_hours || rd.availability_hours.length === 0) newErrors['recruitment.availability_hours'] = t('recruitment.error.availability_hours');
    if (!rd.experience_required) newErrors['recruitment.experience_required'] = t('recruitment.error.experience_required');
    if (!rd.description?.trim()) newErrors['recruitment.description'] = t('recruitment.error.description');
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleStep3Submit = async (e) => {
    e.preventDefault();
    if (!validateStep3()) {
      setTimeout(() => {
        const firstError = document.querySelector('.auth-form .error-text');
        if (firstError) firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 50);
      return;
    }
    handleFinalSubmit();
  };

 // Upload direct navigateur → Cloudinary (contourne les filtres réseau/antivirus
 // qui bloquent parfois les requêtes multipart vers fly.dev — voir la photo de
 // profil qui empêchait l'inscription de driver). Retourne null si ça échoue,
 // auquel cas on retombe sur l'ancien upload via notre backend.
 const uploadImageDirectToCloudinary = async (file, folderKey = 'profile') => {
   try {
     const sigResponse = await fetch(`${API_BASE}/upload/cloudinary-signature`, {
       method: 'POST',
       headers: { 'Content-Type': 'application/json' },
       body: JSON.stringify({ folder: folderKey })
     });
     const sigData = await sigResponse.json();
     if (!sigData.success) return null;

     const { signature, timestamp, folder, apiKey, cloudName } = sigData.data;

     const cloudinaryFormData = new FormData();
     cloudinaryFormData.append('file', file);
     cloudinaryFormData.append('api_key', apiKey);
     cloudinaryFormData.append('timestamp', timestamp);
     cloudinaryFormData.append('signature', signature);
     cloudinaryFormData.append('folder', folder);

     const uploadResponse = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
       method: 'POST',
       body: cloudinaryFormData
     });
     const uploadData = await uploadResponse.json();
     return uploadData.secure_url || null;
   } catch (err) {
     console.warn('⚠️ Upload direct Cloudinary échoué, fallback backend:', err);
     return null;
   }
 };

 const handleFinalSubmit = async () => {
  setIsSubmitting(true);
  setSubmitError('');

  try {
    let result;

    if (mode === 'login') {
      result = await login(formData.email, formData.password);
    } else {
      const registrationFormData = new FormData();

      registrationFormData.append('name', formData.name);
      registrationFormData.append('email', formData.email);
      registrationFormData.append('phone', formData.phone.replace(/[\s\-(). /]/g, ''));
      if (formData.noWhatsapp) {
        registrationFormData.append('noWhatsapp', 'true');
      } else if (formData.whatsappDifferent && formData.whatsappPhone.trim()) {
        registrationFormData.append('whatsappPhone', formData.whatsappPhone.replace(/[\s\-(). /]/g, ''));
      }
      registrationFormData.append('password', formData.password);
      registrationFormData.append('role', 'provider');
      console.log('serviceType:', formData.serviceType);
      registrationFormData.append('serviceType', formData.serviceType);
      registrationFormData.append('seekingType', formData.seekingType);

      if (formData.profileImage) {
        const directUrl = await uploadImageDirectToCloudinary(formData.profileImage);
        if (directUrl) {
          registrationFormData.append('profileImageUrl', directUrl);
        } else {
          registrationFormData.append('profileImage', formData.profileImage);
        }
      }

      // Galerie : upload direct navigateur → Cloudinary (même principe que la photo de profil)
      if ((formData.galleryImages || []).length > 0 && formData.seekingType !== 'recruitment') {
        const urls = [];
        for (const item of formData.galleryImages) {
          const url = await uploadImageDirectToCloudinary(item.file, 'gallery');
          if (!url) {
            setSubmitError(t('auth.validation.galleryUploadFailed'));
            setIsSubmitting(false);
            return;
          }
          urls.push(url);
        }
        registrationFormData.append('galleryImageUrls', JSON.stringify(urls));
      }

      if (formData.serviceDetails && Object.keys(formData.serviceDetails).length > 0) {
        console.log('📤 ENVOI serviceDetails:', formData.serviceDetails);
        registrationFormData.append('serviceDetails', JSON.stringify(formData.serviceDetails));
      }
      
      if (formData.workingAreas && formData.workingAreas.length > 0) {
        registrationFormData.append('workingAreas', JSON.stringify(formData.workingAreas));
      }

      if (formData.tranziliaToken) {
        registrationFormData.append('tranziliaToken', formData.tranziliaToken);
      }

      result = await register(registrationFormData, true);
    }

    if (!result?.success) {
      console.error(`❌ ${mode === 'login' ? 'Login' : 'Registration'} error:`, result);
      const firstFieldError = result?.errors?.[0]?.message;
      setSubmitError(firstFieldError || result?.message || t('auth.errors.serverError'));
      setTimeout(() => document.querySelector('.auth-modal .error-message')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
      return;
    }

    if (result.success) {
      if (mode === 'register') {
        localStorage.setItem('activeService', formData.serviceType);

        // Clients de référence (facultatif) : enregistrés à part, jamais affichés sur le site
        const refsToSend = validReferences(formData.clientReferences);
        let refsReceived = false;
        if (refsToSend.length > 0) {
          try {
            const refsResponse = await fetch(`${API_BASE}/provider-references`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('homesherut_token')}` },
              body: JSON.stringify({ references: refsToSend }),
            });
            refsReceived = refsResponse.ok && refsToSend.length >= MAX_CLIENT_REFERENCES;
          } catch (err) {
            console.error('Erreur enregistrement clients de référence:', err);
          }
        }

        // Si recrutement → créer le job listing
        if (formData.seekingType !== 'clients' && Object.keys(formData.recruitmentDetails).length > 0) {
          try {
            const token = result.data?.token || localStorage.getItem('homesherut_token');
            await fetch('/api/recruitment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
              body: JSON.stringify({ ...formData.recruitmentDetails, service_type: formData.serviceType }),
            });
          } catch (err) {
            console.error('Erreur création job listing:', err);
          }
        }

        setSuccessData({
          userRole: 'provider',
          userName: formData.name,
          serviceType: formData.serviceType,
          seekingType: formData.seekingType,
          isPremium: result.data?.user?.isPremium || false,
          refsReceived
        });
        setShowSuccess(true);
      } else {
        onClose();
        
        setTimeout(() => {
          navigate('/dashboard');
        }, 100);
      }
    }

  } catch (error) {
    console.error('Auth error:', error);
    setSubmitError(error?.message || t('auth.errors.serverError'));
  } finally {
    setIsSubmitting(false);
  }
};

  const toggleMode = () => {
    setMode(mode === 'login' ? 'register' : 'login');
    setStep(1);
    setErrors({});
    setSubmitError('');
    setFieldValidation({
      email: { status: 'idle', message: '' },
      phone: { status: 'idle', message: '' },
      password: { status: 'idle', message: '' },
      confirmPassword: { status: 'idle', message: '' }
    });
    clearError();
  };

  const getValidationIcon = (field) => {
    const validation = fieldValidation[field];
    if (validation.status === 'checking') {
      return <Loader className="animate-spin text-blue-500" size={16} />;
    }
    if (validation.status === 'valid') {
      return <CheckCircle className="text-green-500" size={16} />;
    }
    if (validation.status === 'invalid') {
      return <AlertCircle className="text-red-500" size={16} />;
    }
    return null;
  };

const renderWorkingAreasSection = () => {
  if (mode !== 'register' || step !== 2) return null;

  const handleLocationModeChange = (newMode) => {
    setLocationMode(newMode);
    setSelectedEzor('');
    setSelectedCity('');
    setAvailableNeighborhoods([]);
    if (errors.workingAreas) setErrors(prev => ({ ...prev, workingAreas: '' }));

    if (newMode === 'israel') {
      setFormData(prev => ({ ...prev, workingAreas: [{ city: 'ישראל', neighborhood: 'כל ישראל' }] }));
    } else {
      setFormData(prev => ({ ...prev, workingAreas: [] }));
    }
  };

  const locationModes = [
    { value: 'israel',       label: 'כל ישראל' },
    { value: 'ezor',         label: 'לפי אזור' },
    { value: 'city',         label: 'לפי עיר' },
    { value: 'neighborhood', label: 'לפי שכונה' },
  ];

  const ezorim = ['מרכז', 'שרון', 'שפלה', 'ירושלים', 'צפון', 'חיפה', 'דרום', 'יהודה ושומרון'];

  return (
    <div className="input-group">
      <label className="auth-form-label required">{t('auth.workingAreas')}</label>

      {/* שלב 1: בחירת רמה */}
      <div className="location-mode-selector">
        {locationModes.map(({ value, label }) => (
          <label key={value} className={`location-mode-option${locationMode === value ? ' selected' : ''}`}>
            <input
              type="radio"
              name="locationMode"
              value={value}
              checked={locationMode === value}
              onChange={() => handleLocationModeChange(value)}
            />
            <span>{label}</span>
          </label>
        ))}
      </div>

      {/* Cas 1: לפי אזור */}
      {locationMode === 'ezor' && (
        <div className="ezor-grid">
          {ezorim.map(ezor => {
            const isChecked = formData.workingAreas.some(a => a.city === ezor && a.neighborhood === 'כל האזור');
            return (
              <label key={ezor} className={`ezor-option${isChecked ? ' selected' : ''}`}>
                <input
                  type="checkbox"
                  value={ezor}
                  checked={isChecked}
                  onChange={() => {
                    setFormData(prev => {
                      const alreadySelected = prev.workingAreas.some(a => a.city === ezor && a.neighborhood === 'כל האזור');
                      if (alreadySelected) {
                        return { ...prev, workingAreas: prev.workingAreas.filter(a => !(a.city === ezor && a.neighborhood === 'כל האזור')) };
                      }
                      return { ...prev, workingAreas: [...prev.workingAreas, { city: ezor, neighborhood: 'כל האזור' }] };
                    });
                    if (errors.workingAreas) setErrors(prev => ({ ...prev, workingAreas: '' }));
                  }}
                />
                {ezor}
              </label>
            );
          })}
        </div>
      )}

      {/* Cas 2: לפי עיר */}
      {locationMode === 'city' && (
        <div className="city-selector">
          <CustomDropdown
            name="city"
            options={cities}
            value=""
            onChange={(e) => {
              const city = e.target.value;
              setSelectedCity(city);
              if (city) {
                const other = formData.workingAreas.filter(a => a.city !== city);
                setFormData(prev => ({ ...prev, workingAreas: [...other, { city, neighborhood: 'כל העיר' }] }));
              } else {
                setFormData(prev => ({ ...prev, workingAreas: [] }));
              }
              if (errors.workingAreas) setErrors(prev => ({ ...prev, workingAreas: '' }));
            }}
            placeholder={formData.workingAreas.length > 0 ? t('auth.selectAnotherCity') : t('auth.selectCity')}
            error={errors.workingAreas}
          />
          {selectedCity && (
            <div style={{ marginTop: '0.75rem', padding: '0.75rem', backgroundColor: '#f0fdf4', borderRadius: '8px', border: '1px solid #22c55e' }}>
              <label className="checkbox-item" style={{ fontWeight: '600' }}>
                <input
                  type="checkbox"
                  checked={formData.workingAreas?.some(a => a.city === selectedCity && a.neighborhood === 'כל העיר')}
                  onChange={(e) => {
                    if (e.target.checked) {
                      const other = formData.workingAreas.filter(a => a.city !== selectedCity);
                      setFormData(prev => ({ ...prev, workingAreas: [...other, { city: selectedCity, neighborhood: 'כל העיר' }] }));
                    } else {
                      setFormData(prev => ({ ...prev, workingAreas: formData.workingAreas.filter(a => !(a.city === selectedCity && a.neighborhood === 'כל העיר')) }));
                    }
                    if (errors.workingAreas) setErrors(prev => ({ ...prev, workingAreas: '' }));
                  }}
                />
                {t('auth.allCity', { city: selectedCity })}
              </label>
            </div>
          )}
        </div>
      )}

      {/* Cas 3: לפי שכונה */}
      {locationMode === 'neighborhood' && (
        <div>
          <div className="city-selector">
            <CustomDropdown
              name="city"
              options={cities}
              value=""
              onChange={(e) => {
                setSelectedCity(e.target.value);
                setFormData(prev => ({ ...prev, workingAreas: prev.workingAreas.filter(a => a.city !== e.target.value) }));
                if (errors.workingAreas) setErrors(prev => ({ ...prev, workingAreas: '' }));
              }}
              placeholder={formData.workingAreas.length > 0 ? t('auth.selectAnotherCity') : t('auth.selectCity')}
              error={errors.workingAreas}
            />
          </div>

          {selectedCity && (
            <>
              <div style={{ marginTop: '0.5rem', marginBottom: '0.5rem', padding: '0.75rem', backgroundColor: '#f0fdf4', borderRadius: '8px', border: '1px solid #22c55e' }}>
                <label className="checkbox-item" style={{ fontWeight: '600' }}>
                  <input
                    type="checkbox"
                    checked={formData.workingAreas?.some(a => a.city === selectedCity && a.neighborhood === 'כל השכונות')}
                    onChange={(e) => {
                      if (e.target.checked) {
                        const other = formData.workingAreas.filter(a => a.city !== selectedCity);
                        setFormData(prev => ({ ...prev, workingAreas: [...other, { city: selectedCity, neighborhood: 'כל השכונות' }] }));
                      } else {
                        setFormData(prev => ({ ...prev, workingAreas: formData.workingAreas.filter(a => !(a.city === selectedCity && a.neighborhood === 'כל השכונות')) }));
                      }
                      if (errors.workingAreas) setErrors(prev => ({ ...prev, workingAreas: '' }));
                    }}
                  />
                  כל השכונות ב{selectedCity}
                </label>
              </div>

              {!formData.workingAreas?.some(a => a.city === selectedCity && a.neighborhood === 'כל השכונות') && (
                <div style={{ marginTop: '0.5rem' }}>
                  <CustomDropdown
                    name="neighborhood"
                    options={availableNeighborhoods.filter(n =>
                      !formData.workingAreas.some(a => a.city === selectedCity && a.neighborhood === n)
                    )}
                    value=""
                    onChange={(e) => {
                      const n = e.target.value;
                      if (n) {
                        setFormData(prev => ({ ...prev, workingAreas: [...prev.workingAreas, { city: selectedCity, neighborhood: n }] }));
                        if (errors.workingAreas) setErrors(prev => ({ ...prev, workingAreas: '' }));
                      }
                    }}
                    placeholder={t('auth.typeNeighborhood', 'בחר שכונה...')}
                  />
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* תגיות אזורים שנבחרו */}
      {formData.workingAreas.length > 0 && (
        <div className="selected-areas">
          <h5>{t('auth.selectedAreas')} ({formData.workingAreas.length})</h5>
          <div className="selected-areas-list">
            {formData.workingAreas.map((area, index) => (
              <span key={index} className="area-tag">
                <button
                  type="button"
                  onClick={() => {
                    if (area.neighborhood === 'כל ישראל') {
                      setFormData(prev => ({ ...prev, workingAreas: [] }));
                      setLocationMode('');
                    } else if (area.neighborhood === 'כל האזור') {
                      setFormData(prev => ({ ...prev, workingAreas: [] }));
                      setSelectedEzor('');
                    } else if (area.neighborhood === 'כל העיר' || area.neighborhood === 'כל השכונות') {
                      setFormData(prev => ({ ...prev, workingAreas: prev.workingAreas.filter((_, i) => i !== index) }));
                    } else {
                      handleWorkingAreasChange(area.neighborhood);
                    }
                  }}
                  aria-label="הסר אזור"
                >
                  ×
                </button>
                {area.neighborhood === 'כל ישראל'   ? t('auth.allIsrael') :
                 area.neighborhood === 'כל האזור'   ? `כל אזור ${area.city}` :
                 area.neighborhood === 'כל העיר'    ? t('auth.allCityShort', { city: area.city }) :
                 area.neighborhood === 'כל השכונות' ? `כל שכונות ${area.city}` :
                 `${area.city} - ${area.neighborhood}`}
              </span>
            ))}
          </div>
        </div>
      )}

      {errors.workingAreas && <span className="error-text">{errors.workingAreas}</span>}
    </div>
  );
};

  // Encadré « pour que votre fiche soit visible » en haut du profil : ce qu'il faut faire maintenant / ensuite
  const renderRequirementsBanner = () => {
    const galleryOptional = GALLERY_OPTIONAL_SERVICES.includes(formData.serviceType);
    const refsCount = validReferences(formData.clientReferences).length;
    const now = [
      { key: 'photo', label: t('onboarding.req.photo'), done: !!formData.profileImage },
      ...(galleryOptional ? [] : [{ key: 'gallery', label: t('onboarding.req.gallery'), done: (formData.galleryImages || []).length > 0 }]),
      { key: 'desc', label: t('onboarding.req.desc'), done: (formData.serviceDetails?.description || '').trim().length >= SELF_DESCRIPTION_MIN },
    ];
    const later = [
      ...(isPricingRequired(formData.serviceType) ? [{ key: 'pricing', label: t('onboarding.req.pricing'), done: false }] : []),
      { key: 'refs', label: t('onboarding.req.refs'), done: refsCount >= MAX_CLIENT_REFERENCES },
    ];
    const doneCount = now.filter(i => i.done).length;
    const percent = Math.round((doneCount / now.length) * 100);
    const row = (i) => (
      <li key={i.key} className={i.done ? 'done' : ''}>
        {i.done ? <TodoCheck size={16} /> : <TodoCircle size={14} />}
        <span>{i.label}</span>
      </li>
    );
    return (
      <div className="req-banner">
        <p className="req-intro">{t('onboarding.req.intro')}</p>
        <p className="req-intro">{t('onboarding.req.intro2')}</p>
        <ol className="req-steps">
          {[1, 2, 3, 4].map(n => (
            <li key={n} className={n === 1 ? 'done' : n === 2 ? 'current' : ''}>
              <span className="req-step-dot">{n === 1 ? '✓' : n}</span>
              <span className="req-step-label">{t(`onboarding.steps.${n}`)}</span>
            </li>
          ))}
        </ol>
        <div className="req-bar"><span style={{ width: `${percent}%` }} /></div>
        <div className="req-progress">{t('onboarding.req.progress', { done: doneCount, total: now.length })}</div>
        <div className="req-group">{t('onboarding.req.now')}</div>
        <ul className="req-list">{now.map(row)}</ul>
        <div className="req-group">{t('onboarding.req.later')}</div>
        <ul className="req-list">{later.map(row)}</ul>
      </div>
    );
  };

  // Mot de passe + confirmation (étape compte de l'ancien parcours, ou fin du profil quand on vient de /join)
  const renderPasswordFields = () => (
    <>
<div className="input-group">
<label className="auth-form-label required">{t('auth.password')}</label>
  <div className="input-wrapper">
    <Lock className="input-icon" size={20} />
    <input
      type={showPassword ? "text" : "password"}
      name="password"
      placeholder={t('auth.passwordPlaceholder')}
      value={formData.password}
      onChange={handleInputChange}
      className={`standard-input ${errors.password ? 'error' : ''}`}
    />
    <button
      type="button"
      className="password-toggle"
      onClick={() => setShowPassword(!showPassword)}
    >
      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
    </button>
    {getValidationIcon('password')}
  </div>
  {fieldValidation.password.message && (
    <span className={`validation-message ${fieldValidation.password.status}`}>
      {fieldValidation.password.message}
    </span>
  )}
  {errors.password && <span className="error-text">{errors.password}</span>}
</div>

<div className="input-group">
 <label className="auth-form-label required">{t('auth.confirmPassword')}</label>
  <div className="input-wrapper">
    <Lock className="input-icon" size={20} />
    <input
      type={showConfirmPassword ? "text" : "password"}
      name="confirmPassword"
    placeholder={t('auth.confirmPasswordPlaceholder')}
      value={formData.confirmPassword}
      onChange={handleInputChange}
      className={`standard-input ${errors.confirmPassword ? 'error' : ''}`}
    />
    <button
      type="button"
      className="password-toggle"
      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
    >
      {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
    </button>
    {getValidationIcon('confirmPassword')}
  </div>
  {fieldValidation.confirmPassword.message && (
    <span className={`validation-message ${fieldValidation.confirmPassword.status}`}>
      {fieldValidation.confirmPassword.message}
    </span>
  )}
  {errors.confirmPassword && <span className="error-text">{errors.confirmPassword}</span>}
</div>
    </>
  );

  const renderAccountFields = () => (
    <>
              <div className="input-group">
              <label className="auth-form-label required">{t('auth.fullName')}</label>
                <div className="input-wrapper">
                  <User className="input-icon" size={20} />
                  <input
                    type="text"
                    name="name"
                   placeholder={t('auth.fullNamePlaceholder')}
                    value={formData.name}
                    onChange={handleInputChange}
                    className={`standard-input ${errors.name ? 'error' : ''}`}
                  />
                </div>
                {errors.name && <span className="error-text">{errors.name}</span>}
              </div>

<div className="input-group">
<label className="auth-form-label required">{t('auth.email')}</label>
  <div className="input-wrapper">
    <Mail className="input-icon" size={20} />
    <input
      type="email"
      name="email"
   placeholder={t('auth.emailPlaceholder')}
      value={formData.email}
      onChange={handleInputChange}
      className={`standard-input ${errors.email ? 'error' : ''}`}
    />
    {getValidationIcon('email')}
  </div>
  {fieldValidation.email.message && (
    <span className={`validation-message ${fieldValidation.email.status}`}>
      {fieldValidation.email.message}
    </span>
  )}
  {errors.email && <span className="error-text">{errors.email}</span>}
</div>

<div className="input-group">
 <label className="auth-form-label required">{(formData.whatsappDifferent || formData.noWhatsapp) ? t('auth.phone') : t('auth.phoneWhatsapp')}</label>
  <div className="input-wrapper">
    <Phone className="input-icon" size={20} />
    <input
      type="tel"
      name="phone"
      placeholder="05X-XXXXXXX"
      value={formData.phone}
      onChange={handleInputChange}
      onBlur={handlePhoneBlur}
      className={`standard-input ${errors.phone ? 'error' : ''}`}
    />
    {getValidationIcon('phone')}
  </div>
  {fieldValidation.phone.message && (
    <span className={`validation-message ${fieldValidation.phone.status}`}>
      {fieldValidation.phone.message}
    </span>
  )}
  {errors.phone && <span className="error-text">{errors.phone}</span>}
  <label className="whatsapp-different-check">
    <input
      type="checkbox"
      checked={formData.whatsappDifferent}
      disabled={formData.noWhatsapp}
      onChange={(e) => {
        const checked = e.target.checked;
        setFormData(prev => ({ ...prev, whatsappDifferent: checked, whatsappPhone: checked ? prev.whatsappPhone : '' }));
        if (!checked) setErrors(prev => ({ ...prev, whatsappPhone: '' }));
      }}
    />
    <span className="text-whatsapp-different">{t('auth.whatsappDifferent')}</span>
  </label>
  <label className="whatsapp-different-check">
    <input
      type="checkbox"
      checked={formData.noWhatsapp}
      onChange={(e) => {
        const checked = e.target.checked;
        setFormData(prev => ({ ...prev, noWhatsapp: checked, whatsappDifferent: checked ? false : prev.whatsappDifferent, whatsappPhone: checked ? '' : prev.whatsappPhone }));
        if (checked) setErrors(prev => ({ ...prev, whatsappPhone: '' }));
      }}
    />
    <span className="text-whatsapp-different">{t('auth.noWhatsapp')}</span>
  </label>
</div>

{formData.whatsappDifferent && (
  <div className="input-group">
    <label className="auth-form-label required">{t('auth.whatsappNumber')}</label>
    <div className="input-wrapper">
      <Phone className="input-icon" size={20} />
      <input
        type="tel"
        name="whatsappPhone"
        placeholder="05X-XXXXXXX"
        value={formData.whatsappPhone}
        onChange={handleInputChange}
        className={`standard-input ${errors.whatsappPhone ? 'error' : ''}`}
      />
    </div>
    {errors.whatsappPhone && <span className="error-text">{errors.whatsappPhone}</span>}
  </div>
)}

{renderPasswordFields()}
    </>
  );

  if (!isOpen) return null;

  return (
    <>
      <div className="modal-overlay">
        <div
          ref={modalRef}
          className={`modal-content auth-modal${mode === 'register' && step === 1 ? ' auth-modal-service-picker' : ''}`}
          onClick={(e) => e.stopPropagation()}
        >
          <button className="modal-close" onClick={onClose}>
            <X size={24} />
          </button>

          <div className="modal-header">
            <h2>
              {mode === 'login'
                ? t('auth.modal.loginTitle')
                : step === 1
                  ? t('onboarding.headline')
                  : step === 'lead'
                    ? t('onboarding.lead.title')
                    : step === 'explain'
                      ? t('onboarding.explain.title')
                      : t('auth.modal.registerTitle')}
            </h2>
            <p className="modal-subtitle">
              {mode === 'login'
                ? t('auth.modal.loginSubtitle')
                : step === 1
                  ? t('onboarding.step1Subtitle')
                  : step === 'lead'
                    ? t('onboarding.lead.subtitle')
                    : step === 'explain'
                      ? t('onboarding.explain.subtitle')
                      : step === 2
                        ? t('auth.modal.step2Subtitle')
                        : ''}
            </p>
          </div>

          {mode === 'register' && step === 1 && (
            <form onSubmit={handleStep1Submit} className="auth-form" autoComplete="off">
              <div className="input-group">
               <label className="auth-form-label required">{t('auth.selectService')}</label>

                <div className="service-search-wrap">
                  <Search size={18} className="service-search-icon" />
                  <input
                    type="text"
                    className="service-search-input"
                    placeholder={t('auth.searchServicePlaceholder')}
                    value={serviceSearch}
                    onChange={(e) => setServiceSearch(e.target.value)}
                  />
                </div>

                {groupedServices.length === 0 ? (
                  <p className="service-search-empty">{t('auth.noServiceFound')}</p>
                ) : (
                  groupedServices.map(category => (
                    <div key={category.id} className="service-category-group">
                      <h4 className="service-category-title">{category.title}</h4>
                      <div className="service-selection">
                        {category.items.map(service => (
                          <button
                            key={service.key}
                            type="button"
                            className={`service-btn ${formData.serviceType === service.key ? 'active' : ''}`}
                            onClick={() => handleServiceChange(service.key)}
                          >
                            {service.image ? (
                              <div className="service-card-image-wrapper">
                                <img src={service.image} alt={service.name} className="service-image" loading="lazy" />
                              </div>
                            ) : (
                              <div className={`service-icon-fallback ${service.gradient}`}>
                                <span style={{ fontSize: '48px' }}>{service.icon}</span>
                              </div>
                            )}
                            <div className="service-card-label">
                              <h3>{service.name}</h3>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))
                )}
                {errors.serviceType && <span className="error-text">{errors.serviceType}</span>}
              </div>

              {/* Seeking type — masqué pour l'instant (recrutement = étape B, voir coach) ; seekingType reste 'clients' */}
              {SHOW_RECRUITMENT_CHOICE && formData.serviceType && (
                <div className="input-group">
                  <label className="auth-form-label required">{t('seekingType.title')}</label>
                  <div className="seeking-type-options">
                    {[
                      { value: 'clients',     label: t('seekingType.clients'),     desc: t('seekingType.clientsDesc'),     Icon: Users },
                      { value: 'recruitment', label: t('seekingType.recruitment'), desc: t('seekingType.recruitmentDesc'), Icon: Briefcase },
                    ].map(({ value, label, desc, Icon }) => (
                      <button
                        key={value}
                        type="button"
                        className={`seeking-type-btn ${formData.seekingType === value ? 'active' : ''}`}
                        onClick={() => setFormData(prev => ({ ...prev, seekingType: value }))}
                      >
                        <div className="seeking-type-icon-wrap">
                          <Icon size={20} className="seeking-type-icon" />
                        </div>
                        <div className="seeking-type-body">
                          <span className="seeking-type-label">{label}</span>
                          <span className="seeking-type-desc">{desc}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {(error || submitError) && (
                <div className="error-message">
                  <AlertCircle size={20} />
                  <span>{submitError || error}</span>
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary btn-block"
                disabled={loading}
              >
               {loading ? (
  <>
    <Loader className="animate-spin" size={18} />
    {t('auth.processing')}
  </>
) : (
  t('auth.continue')
)}
              </button>

              <div className="auth-switch">
                <p>
  {t('auth.alreadyHaveAccount')}{' '}
  <button type="button" onClick={toggleMode} className="link-btn">
    {t('auth.loginHere')}
  </button>
</p>
              </div>
            </form>
          )}

          {mode === 'login' && (
            <form onSubmit={handleStep1Submit} className="auth-form">
              <div className="input-group">
              <label className="auth-form-label required">{t('auth.email')}</label>
                <div className="input-wrapper">
                  <Mail className="input-icon" size={20} />
                  <input
                    type="text"
                    name="email"
                   placeholder={t('auth.emailPlaceholder')}
                    value={formData.email}
                    onChange={handleInputChange}
                    className={`standard-input ${errors.email ? 'error' : ''}`}
                  />
                </div>
                {errors.email && <span className="error-text">{errors.email}</span>}
              </div>

              <div className="input-group">
                <label className="auth-form-label required">{t('auth.password')}</label>
                <div className="input-wrapper">
                  <Lock className="input-icon" size={20} />
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                  placeholder={t('auth.passwordPlaceholder')}
                    value={formData.password}
                    onChange={handleInputChange}
                    className={`standard-input ${errors.password ? 'error' : ''}`}
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {errors.password && <span className="error-text">{errors.password}</span>}
              </div>

              <div className="forgot-password-section">
           <Link to="/forgot-password" className="forgot-password-link" onClick={onClose}>
               {t('auth.forgotPassword')}
                </Link>
              </div>

              {(error || submitError) && (
                <div className="error-message">
                  <AlertCircle size={20} />
                  <span>{submitError || error}</span>
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary btn-block"
                disabled={loading}
              >
             {loading ? (
  <>
    <Loader className="animate-spin" size={18} />
    {t('auth.loggingIn')}
  </>
) : (
  t('auth.login')
)}
              </button>

              <div className="auth-switch">
               <p>
  {t('auth.noAccount')}{' '}
  <button type="button" onClick={toggleMode} className="link-btn">
    {t('auth.registerHere')}
  </button>
</p>
              </div>
            </form>
          )}

          {mode === 'register' && step === 'lead' && (
            <form onSubmit={handleLeadSubmit} className="auth-form" autoComplete="off">
              {renderAccountFields()}

              {(error || submitError) && (
                <div className="error-message">
                  <AlertCircle size={20} />
                  <span>{submitError || error}</span>
                </div>
              )}

              <div className="step-navigation">
                <button type="button" className="btn btn-primary btn-secondary-style" onClick={() => setStep(1)}>
                  {t('auth.back')}
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={
                    loading ||
                    isSubmitting ||
                    fieldValidation.email.status === 'checking' ||
                    fieldValidation.email.status === 'invalid'
                  }
                >
                  {loading || isSubmitting ? (
                    <>
                      <Loader className="animate-spin" size={18} />
                      {t('auth.registering')}
                    </>
                  ) : fieldValidation.email.status === 'checking' ? (
                    <>
                      <Loader className="animate-spin" size={18} />
                      {t('auth.checkingEmail')}
                    </>
                  ) : (
                    t('onboarding.lead.submit')
                  )}
                </button>
              </div>
            </form>
          )}

          {mode === 'register' && step === 'explain' && (
            <div className="auth-form onboarding-explain">
              <h3 className="onboarding-section-title">{t('onboarding.explain.benefitsTitle')}</h3>
              <ul className="onboarding-benefits">
                {['b1', 'b2', 'b3', 'b4'].map((k) => (
                  <li key={k}>
                    <CheckCircle size={22} />
                    <div>
                      <strong>{t(`onboarding.explain.${k}Title`)}</strong>
                      <p className="onboarding-benefit-text">{t(`onboarding.explain.${k}Text`)}</p>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="onboarding-idea">
                <strong>{t('onboarding.explain.ideaTitle')}</strong>
                <p>{t('onboarding.explain.ideaText')}</p>
              </div>

              <h3 className="onboarding-section-title">{t('onboarding.explain.needsTitle')}</h3>
              <ul className="onboarding-needs">
                {['n1', 'n2', 'n3', 'n4'].map((k) => (
                  <li key={k}>{t(`onboarding.explain.${k}`)}</li>
                ))}
              </ul>
              <p className="onboarding-time">{t('onboarding.explain.time')}</p>

              <div className="onboarding-honest">
                <strong>{t('onboarding.explain.honestTitle')}</strong>
                <p>{t('onboarding.explain.honestText')}</p>
              </div>

              <div className="step-navigation onboarding-actions">
                <button type="button" className="btn btn-primary btn-secondary-style" onClick={handleCompleteLater}>
                  {t('onboarding.explain.later')}
                </button>
                <button type="button" className="btn btn-primary" onClick={() => setStep(2)}>
                  {t('onboarding.explain.continue')}
                </button>
              </div>
            </div>
          )}


{mode === 'register' && step === 2 && (
  <form onSubmit={handleStep2Submit} className="auth-form" autoComplete="off">
              {renderRequirementsBanner()}
              {renderWorkingAreasSection()}
<div className="input-group">
<label className="auth-form-label required">{t('auth.profileImage')}</label>
  <div className="image-upload-container">
    <input
      type="file"
      id="profileImageUpload"
      accept="image/jpeg,image/jpg,image/png,image/webp"
      onChange={handleImageUpload}
      style={{ display: 'none' }}
    />
    <label htmlFor="profileImageUpload" className="image-upload-label">
      {formData.profileImagePreview ? (
        <div className="image-preview">
          <img src={formData.profileImagePreview} alt="Profile preview" />
          <div className="image-overlay">
            <Upload size={24} />
          <span>{t('auth.changeImage')}</span>
          </div>
        </div>
      ) : (
        <div className="image-upload-placeholder">
          <Upload size={32} />
        <span>{t('auth.clickToUpload')}</span>
<small>{t('auth.imageFormats')}</small>
        </div>
      )}
    </label>
  </div>
  {imageError && <span className="error-text">{imageError}</span>}
  {!imageError && errors.profileImage && <span className="error-text">{errors.profileImage}</span>}
</div>

             {formData.seekingType !== 'recruitment' && (
               <ServiceDetailsForm
                 serviceType={formData.serviceType}
                 serviceDetails={formData.serviceDetails}
                 errors={errors}
                 handleServiceDetailsChange={handleServiceDetailsChange}
                 handleExclusiveCheckbox={handleExclusiveCheckbox}
               />
             )}

             {formData.seekingType !== 'recruitment' && (
               <div className="input-group">
                 <label className="auth-form-label required">{t('auth.selfDescription')}</label>
                 <textarea
                   name="selfDescription"
                   className="form-input"
                   rows={4}
                   maxLength={SELF_DESCRIPTION_MAX}
                   value={formData.serviceDetails.description || ''}
                   onChange={(e) => handleServiceDetailsChange('description', e.target.value.slice(0, SELF_DESCRIPTION_MAX))}
                   placeholder={t('auth.selfDescriptionPlaceholder', { min: SELF_DESCRIPTION_MIN })}
                   style={{ resize: 'vertical', minHeight: '100px', width: '100%' }}
                 />
                 <small style={{ display: 'block', textAlign: 'start', color: '#6b7280', marginTop: '4px' }}>
                   {t('auth.selfDescriptionCounter', {
                     current: (formData.serviceDetails.description || '').trim().length,
                     max: SELF_DESCRIPTION_MAX,
                     min: SELF_DESCRIPTION_MIN
                   })}
                 </small>
                 {errors['serviceDetails.description'] && (
                   <span className="error-text">{errors['serviceDetails.description']}</span>
                 )}
               </div>
             )}

             {formData.seekingType !== 'recruitment' && (
               <div className="input-group">
                 <label className={'auth-form-label' + (GALLERY_OPTIONAL_SERVICES.includes(formData.serviceType) ? '' : ' required')}>
                   {t('auth.gallery.title')}
                 </label>
                 <div className="gallery-upload-container">
                   <input
                     type="file"
                     id="galleryUpload"
                     multiple
                     accept="image/jpeg,image/jpg,image/png,image/webp"
                     onChange={handleGalleryUpload}
                     style={{ display: 'none' }}
                   />
                   <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(90px, 1fr))', gap: '10px' }}>
                     {(formData.galleryImages || []).map((item, index) => (
                       <div key={item.preview} style={{ position: 'relative', aspectRatio: '1 / 1', borderRadius: '10px', overflow: 'hidden', border: '1px solid #e5e7eb' }}>
                         <img src={item.preview} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                         <button
                           type="button"
                           onClick={() => handleGalleryRemove(index)}
                           aria-label={t('auth.gallery.remove')}
                           style={{ position: 'absolute', top: 4, insetInlineEnd: 4, width: 24, height: 24, borderRadius: '50%', border: 'none', background: 'rgba(0,0,0,0.65)', color: '#fff', cursor: 'pointer', lineHeight: '24px', padding: 0 }}
                         >×</button>
                       </div>
                     ))}
                     {(formData.galleryImages || []).length < GALLERY_MAX && (
                       <label htmlFor="galleryUpload" style={{ aspectRatio: '1 / 1', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, border: '2px dashed #9ca3af', borderRadius: '10px', cursor: 'pointer', color: '#4b5563' }}>
                         <Upload size={22} />
                         <span className="text-gallery-add" style={{ fontSize: '12px', textAlign: 'center' }}>{t('auth.gallery.add')}</span>
                       </label>
                     )}
                   </div>
                 </div>
                 <small style={{ display: 'block', textAlign: 'start', color: '#6b7280', marginTop: '6px' }}>
                   {GALLERY_OPTIONAL_SERVICES.includes(formData.serviceType)
                     ? t('auth.gallery.hintOptional', { max: GALLERY_MAX })
                     : t('auth.gallery.hint', { min: GALLERY_MIN, max: GALLERY_MAX })}
                 </small>
                 {galleryError && <span className="error-text">{galleryError}</span>}
                 {!galleryError && errors.galleryImages && <span className="error-text">{errors.galleryImages}</span>}
               </div>
             )}

              <div className="refs-block">
                <h4>{t('onboarding.refs.title')}</h4>
                <p className="refs-text">{t('onboarding.refs.text')}</p>
                <ClientReferencesEditor
                  value={formData.clientReferences}
                  onChange={(v) => setFormData(prev => ({ ...prev, clientReferences: v }))}
                />
                <p className="refs-optional">{t('onboarding.refs.optional')}</p>
              </div>

              {initialLead && renderPasswordFields()}

              {(error || submitError) && (
                <div className="error-message">
                  <AlertCircle size={20} />
                  <span>{submitError || error}</span>
                </div>
              )}

              <div className="step-navigation">
                <button
                  type="button"
                  className="btn btn-primary btn-secondary-style"
                  onClick={() => (initialLead ? onClose() : setStep(accountCreated && formData.seekingType === 'clients' ? 'explain' : 1))}
                >
                {t('auth.back')}
                </button>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={
                    loading ||
                    isSubmitting ||
                    fieldValidation.email.status === 'checking' ||
                    fieldValidation.email.status === 'invalid'
                  }
                >
                {loading || isSubmitting ? (
  <>
    <Loader className="animate-spin" size={18} />
    {t('auth.registering')}
  </>
) : fieldValidation.email.status === 'checking' ? (
  <>
    <Loader className="animate-spin" size={18} />
    {t('auth.checkingEmail')}
  </>
) : formData.seekingType !== 'clients' ? (
  t('auth.continue')
) : (
  t('auth.completeRegistration')
)}
                </button>
              </div>
            </form>
          )}

          {mode === 'register' && step === 3 && formData.seekingType !== 'clients' && (
            <form onSubmit={handleStep3Submit} className="auth-form" autoComplete="off">
              <RecruitmentForm
                details={formData.recruitmentDetails}
                errors={errors}
                onChange={handleRecruitmentDetailsChange}
              />
              <div className="step-navigation">
                <button type="button" onClick={() => setStep(2)} className="btn btn-primary btn-secondary-style">
                  {t('auth.back')}
                </button>
                <button type="submit" disabled={isSubmitting} className="btn btn-primary">
                  {isSubmitting ? (
                    <><Loader className="animate-spin" size={18} /> {t('auth.registering')}</>
                  ) : t('auth.completeRegistration')}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {showSuccess && (
        <SuccessModal 
          isOpen={showSuccess}
          onClose={() => {
            setShowSuccess(false);
            onClose();
            if (successData.seekingType === 'recruitment') {
              navigate('/dashboard?tab=recruitment');
            } else {
              navigate('/dashboard');
            }
          }}
          userRole={successData.userRole}
          userName={successData.userName}
          serviceType={successData.serviceType}
          seekingType={successData.seekingType}
          isPremium={successData.isPremium}
          refsReceived={successData.refsReceived}
        />
      )}
    </>
  );
};

export default AuthModal;