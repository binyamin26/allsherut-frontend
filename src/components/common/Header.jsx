import React, { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Menu, X, Home, Users, BookOpen, UserCheck, Sparkles, Baby, LogOut, Shirt, Zap, Wrench, Wind, Flame, Package, Layers, Hammer, PartyPopper, ChefHat, Paintbrush, Droplets, HardHat, Frame, Square, Key, Leaf, PawPrint, ChevronDown, Phone, Truck, Camera, Wand2, Bug, Cog, Dumbbell, Music2, Car, Shield, Navigation, Soup, Croissant, Castle, Popcorn, HeartPulse, Palette, Brain, Video, Siren, BellRing, Network, Volume2, Cpu, Calculator, Bone, Pin, Hand, Droplet } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import AuthModal from '../auth/AuthModal'
import ServiceSearchBar from './ServiceSearchBar'
import { useLanguage } from '../../context/LanguageContext'
import useRegisterModalUrl from '../../hooks/useRegisterModalUrl'
import { SUPPORTED_LANGS, getLangFromPath, buildServicePath, buildPath, getServiceKeyFromSlug } from '../../utils/langUtils'
import { HIDDEN_SERVICE_IDS, RECRUITMENT_EXCLUDED_SERVICE_IDS, VISIBLE_CATEGORY_DEFINITIONS } from '../../data/categories'

const QUICK_SERVICE_KEYS = ['cleaning', 'babysitting', 'electrician', 'plumbing', 'moving', 'tutoring']

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [authModalMode, setAuthModalMode] = useState('login')
  useRegisterModalUrl(showAuthModal, authModalMode, () => setShowAuthModal(false))
  const [showMobileServices, setShowMobileServices] = useState(false)
  const [showMobileRecruitment, setShowMobileRecruitment] = useState(false)
  const { user, isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [showLangDropdown, setShowLangDropdown] = useState(false)

  // Menu ouvert : masque les boutons flottants qui recouvraient le bas du tiroir
  React.useEffect(() => {
    document.body.classList.toggle('mobile-drawer-open', isMenuOpen)
    return () => document.body.classList.remove('mobile-drawer-open')
  }, [isMenuOpen])

  // Fermer le dropdown au clic extérieur
  React.useEffect(() => {
    const handleClickOutside = (event) => {
      if (showLangDropdown && !event.target.closest('.header-language-dropdown')) {
        setShowLangDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showLangDropdown]);

  const { t, changeLanguage, currentLanguage } = useLanguage()

  // Switch de langue avec navigation intelligente vers l'URL localisée
  const handleLangSwitch = (newLang) => {
    const curLang = getLangFromPath(pathname);
    // Sur une page de service → naviguer vers la même page dans la nouvelle langue
    const serviceMatch = pathname.match(/(?:\/(?:fr|en|ru))?\/services\/([^/]+)$/);
    if (serviceMatch) {
      const key = getServiceKeyFromSlug(serviceMatch[1], curLang);
      if (key) {
        navigate(buildServicePath(key, newLang));
        changeLanguage(newLang);
        return;
      }
    }
    // Sur la home (/ ou /:lang) → naviguer vers la home de la nouvelle langue
    const parts = pathname.split('/').filter(Boolean);
    if (parts.length === 0 || (parts.length === 1 && SUPPORTED_LANGS.includes(parts[0]))) {
      navigate(newLang === 'he' ? '/' : `/${newLang}`);
      changeLanguage(newLang);
      return;
    }
    // Sinon → changer la langue sans changer l'URL
    changeLanguage(newLang);
  };

  const languages = [
    { code: 'he', flag: 'https://flagcdn.com/w40/il.png', alt: 'עברית' },
    { code: 'en', flag: 'https://flagcdn.com/w40/gb.png', alt: 'English' },
    { code: 'fr', flag: 'https://flagcdn.com/w40/fr.png', alt: 'Français' },
    { code: 'ru', flag: 'https://flagcdn.com/w40/ru.png', alt: 'Русский' }
  ];

  // Services avec clé interne pour construire les URLs localisées
  const services = [
    { icon: <Truck className="w-5 h-5" />, nameKey: 'services.moving', descKey: 'services.moving.desc', serviceKey: 'moving' },
    { icon: <Leaf className="w-5 h-5" />, nameKey: 'services.gardening', descKey: 'services.gardening.desc', serviceKey: 'gardening' },
    { icon: <Bug className="w-5 h-5" />, nameKey: 'services.pest_control', descKey: 'services.pest_control.desc', serviceKey: 'pest-control' },
    { icon: <Sparkles className="w-5 h-5" />, nameKey: 'services.cleaning', descKey: 'services.cleaning.desc', serviceKey: 'cleaning' },
    { icon: <Shirt className="w-5 h-5" />, nameKey: 'services.laundry', descKey: 'services.laundry.desc', serviceKey: 'laundry' },
    { icon: <Home className="w-5 h-5" />, nameKey: 'services.property_management', descKey: 'services.property_management.desc', serviceKey: 'property-management' },
    { icon: <Package className="w-5 h-5" />, nameKey: 'services.home_organization', descKey: 'services.home_organization.desc', serviceKey: 'home-organization' },
    { icon: <Wand2 className="w-5 h-5" />, nameKey: 'services.event_decoration', descKey: 'services.event_decoration.desc', serviceKey: 'event-decoration' },
    { icon: <PartyPopper className="w-5 h-5" />, nameKey: 'services.event_entertainment', descKey: 'services.event_entertainment.desc', serviceKey: 'event-entertainment' },
    { icon: <Castle className="w-5 h-5" />, nameKey: 'services.event_equipment_rental', descKey: 'services.event_equipment_rental.desc', serviceKey: 'event-equipment-rental' },
    { icon: <Popcorn className="w-5 h-5" />, nameKey: 'services.event_food_stands', descKey: 'services.event_food_stands.desc', serviceKey: 'event-food-stands' },
    { icon: <Music2 className="w-5 h-5" />, nameKey: 'services.dj', descKey: 'services.dj.desc', serviceKey: 'dj' },
    { icon: <ChefHat className="w-5 h-5" />, nameKey: 'services.private_chef', descKey: 'services.private_chef.desc', serviceKey: 'private-chef' },
    { icon: <Soup className="w-5 h-5" />, nameKey: 'services.catering', descKey: 'services.catering.desc', serviceKey: 'catering' },
    { icon: <Croissant className="w-5 h-5" />, nameKey: 'services.pastry', descKey: 'services.pastry.desc', serviceKey: 'pastry' },
    { icon: <Camera className="w-5 h-5" />, nameKey: 'services.photographer', descKey: 'services.photographer.desc', serviceKey: 'photographer' },
    { icon: <BookOpen className="w-5 h-5" />, nameKey: 'services.tutoring', descKey: 'services.tutoring.desc', serviceKey: 'tutoring' },
    { icon: <Dumbbell className="w-5 h-5" />, nameKey: 'services.sports_activities', descKey: 'services.sports_activities.desc', serviceKey: 'sports-activities' },
    { icon: <Baby className="w-5 h-5" />, nameKey: 'services.babysitting', descKey: 'services.babysitting.desc', serviceKey: 'babysitting' },
    { icon: <PawPrint className="w-5 h-5" />, nameKey: 'services.petcare', descKey: 'services.petcare.desc', serviceKey: 'petcare' },
    { icon: <UserCheck className="w-5 h-5" />, nameKey: 'services.eldercare', descKey: 'services.eldercare.desc', serviceKey: 'eldercare' },
    { icon: <Car className="w-5 h-5" />, nameKey: 'services.mechanic', descKey: 'services.mechanic.desc', serviceKey: 'mechanic' },
    { icon: <Navigation className="w-5 h-5" />, nameKey: 'services.driver', descKey: 'services.driver.desc', serviceKey: 'driver' },
    { icon: <HeartPulse className="w-5 h-5" />, nameKey: 'services.doula', descKey: 'services.doula.menuDesc', serviceKey: 'doula' },
    { icon: <Palette className="w-5 h-5" />, nameKey: 'services.art_therapy', descKey: 'services.art_therapy.desc', serviceKey: 'art-therapy' },
    { icon: <Brain className="w-5 h-5" />, nameKey: 'services.kinesiology', descKey: 'services.kinesiology.desc', serviceKey: 'kinesiology' },
    { icon: <Bone className="w-5 h-5" />, nameKey: 'services.osteopath', descKey: 'services.osteopath.desc', serviceKey: 'osteopath' },
    { icon: <Pin className="w-5 h-5" />, nameKey: 'services.acupuncture', descKey: 'services.acupuncture.desc', serviceKey: 'acupuncture' },
    { icon: <Hand className="w-5 h-5" />, nameKey: 'services.massage', descKey: 'services.massage.desc', serviceKey: 'massage' },
    { icon: <Calculator className="w-5 h-5" />, nameKey: 'services.accountant', descKey: 'services.accountant.desc', serviceKey: 'accountant' },
    { icon: <Video className="w-5 h-5" />, nameKey: 'services.security_cameras', descKey: 'services.security_cameras.desc', serviceKey: 'security-cameras' },
    { icon: <Siren className="w-5 h-5" />, nameKey: 'services.security_alarms', descKey: 'services.security_alarms.desc', serviceKey: 'security-alarms' },
    { icon: <BellRing className="w-5 h-5" />, nameKey: 'services.intercom_access', descKey: 'services.intercom_access.desc', serviceKey: 'intercom-access' },
    { icon: <Network className="w-5 h-5" />, nameKey: 'services.networking', descKey: 'services.networking.desc', serviceKey: 'networking' },
    { icon: <Volume2 className="w-5 h-5" />, nameKey: 'services.audio_systems', descKey: 'services.audio_systems.desc', serviceKey: 'audio-systems' },
    { icon: <Cpu className="w-5 h-5" />, nameKey: 'services.smart_home', descKey: 'services.smart_home.desc', serviceKey: 'smart-home' },
    // Bloc "Maison & Travaux" déplacé en dernier (de plombier à kablan/contractor)
    { icon: <Wrench className="w-5 h-5" />, nameKey: 'services.plumbing', descKey: 'services.plumbing.desc', serviceKey: 'plumbing' },
    { icon: <Droplet className="w-5 h-5" />, nameKey: 'services.water_systems', descKey: 'services.water_systems.desc', serviceKey: 'water-systems' },
    { icon: <Zap className="w-5 h-5" />, nameKey: 'services.electrician', descKey: 'services.electrician.desc', serviceKey: 'electrician' },
    { icon: <Key className="w-5 h-5" />, nameKey: 'services.locksmith', descKey: 'services.locksmith.desc', serviceKey: 'locksmith' },
    { icon: <Paintbrush className="w-5 h-5" />, nameKey: 'services.painting', descKey: 'services.painting.desc', serviceKey: 'painting' },
    { icon: <Wind className="w-5 h-5" />, nameKey: 'services.air_conditioning', descKey: 'services.air_conditioning.desc', serviceKey: 'air-conditioning' },
    { icon: <Layers className="w-5 h-5" />, nameKey: 'services.drywall', descKey: 'services.drywall.desc', serviceKey: 'drywall' },
    { icon: <Frame className="w-5 h-5" />, nameKey: 'services.aluminum', descKey: 'services.aluminum.desc', serviceKey: 'aluminum' },
    { icon: <Shield className="w-5 h-5" />, nameKey: 'services.metalwork', descKey: 'services.metalwork.desc', serviceKey: 'metalwork' },
    { icon: <Square className="w-5 h-5" />, nameKey: 'services.glass_works', descKey: 'services.glass_works.desc', serviceKey: 'glass-works' },
    { icon: <Flame className="w-5 h-5" />, nameKey: 'services.gas_technician', descKey: 'services.gas_technician.desc', serviceKey: 'gas-technician' },
    { icon: <Droplets className="w-5 h-5" />, nameKey: 'services.waterproofing', descKey: 'services.waterproofing.desc', serviceKey: 'waterproofing' },
    { icon: <Hammer className="w-5 h-5" />, nameKey: 'services.carpentry', descKey: 'services.carpentry.desc', serviceKey: 'carpentry' },
    { icon: <Cog className="w-5 h-5" />, nameKey: 'services.handyman', descKey: 'services.handyman.desc', serviceKey: 'handyman' },
    { icon: <HardHat className="w-5 h-5" />, nameKey: 'services.contractor', descKey: 'services.contractor.desc', serviceKey: 'contractor' }
  ].filter(s => !HIDDEN_SERVICE_IDS.includes(s.serviceKey.replace(/-/g, '_')))
  // Services regroupés par catégorie (menu mobile)
  // Palette sobre: une seule teinte de marque pour toutes les catégories
  const CATEGORY_COLOR = '#1A5490'
  const groupServices = (list) => VISIBLE_CATEGORY_DEFINITIONS
    .map(cat => ({
      id: cat.id,
      name: cat.names[currentLanguage] || cat.names.fr,
      color: CATEGORY_COLOR,
      items: cat.serviceIds
        .map(id => list.find(s => s.serviceKey.replace(/-/g, '_') === id))
        .filter(Boolean)
    }))
    .filter(g => g.items.length > 0)
  // Menu Prestataires : ces catégories s'affichent en premier (dans cet ordre), puis les autres dans leur ordre habituel,
  // et la catégorie Maison & Travaux tout à la fin
  const PROVIDER_MENU_FIRST = ['evenements-creation', 'apprentissage-sport', 'transport-services-mobiles', 'nettoyage-entretien']
  const PROVIDER_MENU_LAST = ['maison-travaux']
  const prioritizeCategories = (groups) => [
    ...PROVIDER_MENU_FIRST.map(id => groups.find(g => g.id === id)).filter(Boolean),
    ...groups.filter(g => !PROVIDER_MENU_FIRST.includes(g.id) && !PROVIDER_MENU_LAST.includes(g.id)),
    ...PROVIDER_MENU_LAST.map(id => groups.find(g => g.id === id)).filter(Boolean)
  ]
  const groupedServices = prioritizeCategories(groupServices(services))

  const recruitmentServices = services.filter(s => !RECRUITMENT_EXCLUDED_SERVICE_IDS.includes(s.serviceKey.replace(/-/g, '_')))
  const groupedRecruitment = groupServices(recruitmentServices)

  const renderMobileGroups = (groups, getHref) => (
    <div className="mobile-services-panel">
      {groups.map(group => (
        <section key={group.id} className="mobile-cat-section" style={{ '--cat-color': group.color }}>
          <div className="mobile-cat-header">
            <span className="text-mobile-cat-title">{group.name}</span>
            <span className="text-mobile-cat-count">{group.items.length}</span>
          </div>
          <div className="mobile-drawer-services-grid">
            {group.items.map(service => (
              <Link
                key={service.serviceKey}
                to={getHref(service)}
                className="mobile-drawer-service-item"
                onClick={() => setIsMenuOpen(false)}
              >
                <div className="mobile-service-icon">{service.icon}</div>
                <span className="text-mobile-service">{t(service.nameKey)}</span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  )

  const renderMegaMenu = (groups, getHref) => (
    <div className="services-mega-menu">
      <div className="services-mega-grid">
        {groups.map(group => (
          <div key={group.id} className="mega-cat" style={{ '--cat-color': group.color }}>
            <div className="mega-cat-header">
              <span className="text-mega-cat-title">{group.name}</span>
              <span className="text-mega-cat-count">{group.items.length}</span>
            </div>
            <ul className="mega-cat-list">
              {group.items.map(service => (
                <li key={service.serviceKey}>
                  <Link to={getHref(service)} className="mega-item" onClick={() => setIsMenuOpen(false)}>
                    <span className="mega-item-icon">{service.icon}</span>
                    <span className="text-mega-item">{t(service.nameKey)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )

  const handleLogout = async () => {
    await logout()
    setIsMenuOpen(false)
    navigate('/')
  }

  const handleAuthClick = () => {
    setAuthModalMode('login')
    setShowAuthModal(true)
    setIsMenuOpen(false)
  }

  // L'inscription prestataire passe par la page courte /join (nom, téléphone, email, domaine)
  const handleRegisterClick = () => {
    setIsMenuOpen(false)
    navigate(buildPath('/join', currentLanguage))
  }


  return (
    <>
      <header>
        <div className="container">
          {/* Logo */}
          <Link to="/" className="logo" onClick={() => setIsMenuOpen(false)}>
          <div className="logo-icon logo-icon-bare">
  <img 
    src="/images/logo-homesherut2.jpg"   
    alt="AllSherut" 
    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
  />
</div>
            <div className="logo-text">
              <div className="logo-main">AllSherut</div>
              <div className="logo-sub">{t('common.tagline')}</div>
            </div>
          </Link>
<nav>
  {/* Language dropdown - AVANT Accueil pour qu'il apparaisse entre Accueil et Services en RTL */}
  <div className="header-language-dropdown">
    <button 
      className="header-language-trigger"
      onClick={() => setShowLangDropdown(!showLangDropdown)}
    >
   <img 
  src={languages.find(l => l.code === currentLanguage)?.flag || 'https://flagcdn.com/w40/il.png'} 
  alt={currentLanguage || 'he'} 
/>
      <span className={`lang-arrow ${showLangDropdown ? 'open' : ''}`}>▼</span>
    </button>
    {showLangDropdown && (
      <div className="header-language-menu">
        {languages.filter(l => l.code !== currentLanguage).map((lang) => (
          <button
            key={lang.code}
            onClick={() => {
              handleLangSwitch(lang.code);
              setShowLangDropdown(false);
            }}
            className="header-language-option"
          >
            <img src={lang.flag} alt={lang.alt} />
          </button>
        ))}
      </div>
    )}
  </div>

  <Link to="/" className="nav-link">{t('nav.home')}</Link>
  
  <div className="services-dropdown is-mega">
    <div className="services-dropdown-trigger nav-link">
      {t('nav.services')}
      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
      </svg>
    </div>
    {renderMegaMenu(groupedServices, (svc) => buildServicePath(svc.serviceKey, currentLanguage))}
  </div>
  
  <div className="services-dropdown is-mega">
    <div className="services-dropdown-trigger nav-link">
      {t('nav.recruitment')}
      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
      </svg>
    </div>
    {renderMegaMenu(groupedRecruitment, (svc) => buildPath(`/recruitment/${svc.serviceKey}`, currentLanguage))}
  </div>

  <Link to="/contact" className="nav-link">{t('nav.contact')}</Link>
</nav>

          {/* Auth Buttons */}
          <div className="flex items-center space-x-4">
            {isAuthenticated ? (
              <div className="flex items-center space-x-4">
                <div className="user-menu">
                  <Link to="/dashboard" className="cta-button">
                    {t('nav.dashboard', 'דשבורד')}
                  </Link>
                </div>
                <button 
                  onClick={handleLogout}
                  className="cta-button"
                  title="התנתק"
                >
                  <LogOut className="w-4 h-4" />
                  {t('auth.logout')}
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-4">
                <button 
                  onClick={handleRegisterClick}
                  className="cta-button"
                >
                  {t('auth.register')}
                </button>
                <button 
                  onClick={handleAuthClick}
                  className="cta-button"
                >
                  {t('auth.login')}
                </button>
              </div>
            )}
{/* Language dropdown MOBILE */}
            <div className="header-language-dropdown mobile-only">
              <button 
                className="header-language-trigger"
                onClick={() => setShowLangDropdown(!showLangDropdown)}
              >
                <img 
                  src={languages.find(l => l.code === currentLanguage)?.flag} 
                  alt={currentLanguage} 
                />
                <span className={`lang-arrow ${showLangDropdown ? 'open' : ''}`}>▼</span>
              </button>
              {showLangDropdown && (
                <div className="header-language-menu">
                  {languages.filter(l => l.code !== currentLanguage).map((lang) => (
                    <button
                      key={lang.code}
                      onClick={() => {
                        changeLanguage(lang.code);
                        setShowLangDropdown(false);
                      }}
                      className="header-language-option"
                    >
                      <img src={lang.flag} alt={lang.alt} />
                    </button>
                  ))}
                </div>
              )}
            </div>
            
            {/* Mobile menu button */}
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="mobile-menu-button"
            >
              {isMenuOpen ? <X /> : <Menu />}
            </button>
          </div>
        </div>

      </header>

      {/* Mobile overlay */}
      <div
        className={`mobile-overlay ${isMenuOpen ? 'open' : ''}`}
        onClick={() => setIsMenuOpen(false)}
      />

      {/* Mobile drawer */}
      <div className={`mobile-menu ${isMenuOpen ? 'open' : ''}`}>

        {/* Drawer header */}
        <div className="mobile-drawer-header">
          <div className="mobile-drawer-logo">
            <div className="logo-icon">
              <img src="/images/logo-homesherut2.jpg" alt="AllSherut" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
            <div className="mobile-drawer-brand">
              <span className="logo-main">AllSherut</span>
              <span className="text-drawer-tagline">{t('common.tagline')}</span>
            </div>
          </div>
          <button className="mobile-drawer-close" onClick={() => setIsMenuOpen(false)}>
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable nav content */}
        <div className="mobile-drawer-content">
          <div className="mobile-drawer-nav">

            <div className="mobile-drawer-search">
              <ServiceSearchBar style={{ margin: 0, maxWidth: 'none' }} onNavigate={() => setIsMenuOpen(false)} />
            </div>

            <Link to="/" className="mobile-drawer-link" onClick={() => setIsMenuOpen(false)}>
              <Home className="w-5 h-5" />
              <span>{t('nav.home')}</span>
            </Link>

            {/* Services accordion */}
            <div>
              <button
                className="mobile-drawer-link mobile-drawer-services-toggle"
                onClick={() => setShowMobileServices(!showMobileServices)}
              >
                <div className="drawer-link-left">
                  <Sparkles className="w-5 h-5" />
                  <span>{t('nav.services')}</span>
                </div>
                <ChevronDown className={`mobile-drawer-chevron ${showMobileServices ? 'open' : ''}`} />
              </button>

              {showMobileServices && (
                renderMobileGroups(groupedServices, (svc) => buildServicePath(svc.serviceKey, currentLanguage))
              )}
            </div>

            {/* Recruitment accordion */}
            <div>
              <button
                className="mobile-drawer-link mobile-drawer-services-toggle"
                onClick={() => setShowMobileRecruitment(!showMobileRecruitment)}
              >
                <div className="drawer-link-left">
                  <Users className="w-5 h-5" />
                  <span>{t('nav.recruitment')}</span>
                </div>
                <ChevronDown className={`mobile-drawer-chevron ${showMobileRecruitment ? 'open' : ''}`} />
              </button>

              {showMobileRecruitment && (
                renderMobileGroups(groupedRecruitment, (svc) => buildPath(`/recruitment/${svc.serviceKey}`, currentLanguage))
              )}
            </div>

            <Link to="/contact" className="mobile-drawer-link" onClick={() => setIsMenuOpen(false)}>
              <Phone className="w-5 h-5" />
              <span>{t('nav.contact')}</span>
            </Link>

            {/* Raccourcis vers les services les plus courants */}
            <div className="mobile-drawer-quick">
              {QUICK_SERVICE_KEYS.map(key => services.find(s => s.serviceKey === key)).filter(Boolean).map(service => (
                <Link
                  key={service.serviceKey}
                  to={buildServicePath(service.serviceKey, currentLanguage)}
                  className="mobile-drawer-quick-item"
                  onClick={() => setIsMenuOpen(false)}
                >
                  <span className="text-drawer-quick-icon">{service.icon}</span>
                  <span className="text-drawer-quick-label">{t(service.nameKey)}</span>
                </Link>
              ))}
            </div>

          </div>
        </div>

        {/* Auth section */}
        <div className="mobile-drawer-auth">
          {isAuthenticated ? (
            <>
              <p className="text-drawer-greeting">{t('common.hello')} {user?.firstName} 👋</p>
              <Link
                to="/dashboard"
                className="cta-button mobile-drawer-cta"
                onClick={() => setIsMenuOpen(false)}
              >
                {t('nav.dashboard', 'דשבורד')}
              </Link>
              <button onClick={handleLogout} className="mobile-drawer-logout">
                <LogOut className="w-4 h-4" />
                {t('auth.logout')}
              </button>
            </>
          ) : (
            <>
              <button onClick={handleRegisterClick} className="cta-button mobile-drawer-cta">
                {t('auth.register')}
              </button>
              <button onClick={handleAuthClick} className="mobile-drawer-login">
                {t('auth.login')}
              </button>
            </>
          )}
        </div>

        {/* Language section */}
        <div className="mobile-drawer-langs">
          <div className="mobile-drawer-langs-row">
            {languages.map((lang) => (
              <button
                key={lang.code}
                onClick={() => changeLanguage(lang.code)}
                className={`mobile-drawer-lang-btn ${currentLanguage === lang.code ? 'active' : ''}`}
              >
                <img src={lang.flag} alt={lang.alt} />
                <span className="text-lang-label">{lang.alt}</span>
              </button>
            ))}
          </div>
        </div>

      </div>

      {/* AuthModal */}
      {showAuthModal && (
        <AuthModal 
          isOpen={showAuthModal}
          onClose={() => setShowAuthModal(false)}
          initialMode={authModalMode}
        />
      )}
    </>
  )
}

export default Header