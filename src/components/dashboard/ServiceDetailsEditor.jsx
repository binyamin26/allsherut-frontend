import React, { useState, useEffect, useMemo } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import serviceFieldsConfig from './../config/serviceFieldsConfig';
import { FILTER_CONFIG } from './../config/filterConfig';
import CustomDropdown from '../common/CustomDropdown';

// ✅ Mapping des champs vers leurs catégories de traduction
const fieldToCategoryMapping = {
  // COMMON
  availability_days: 'days',
  availableDays: 'days',
  availability_hours: 'hours',
  availableHours: 'hours',
  languages: 'languages',
  religiosity: 'religiousLevels',
  
  // BABYSITTING
  ageGroups: 'babysittingAgeGroups',
  babysitting_types: 'babysittingTypes',
  certifications: 'babysittingCertifications',
  
  // TUTORING
  levels: 'tutoringLevels',
  teachingMode: 'tutoringMode',
  specializations: 'tutoringSpecializations',
  
  // CLEANING
  legalStatus: 'cleaningLegalStatus',
  cleaningTypes: 'cleaningHome',
  specialCleaning: 'cleaningSpecial',
 // ELDERCARE
  careTypes: 'eldercareTypes',
  specificConditions: 'eldercareConditions',
  specialConditions: 'eldercareConditions',
  
  // PETCARE
  animalTypes: 'petcareAnimals',
  dogSizes: 'petcareDogSizes',
  location: 'petcareLocation',
  facilities: 'petcareFacilities',
  veterinaryServices: 'petcareVeterinary',
  
  // GARDENING
  services: 'gardeningServices',
  seasons: 'gardeningSeasons',
  equipment: 'gardeningEquipment',
  specializations: 'gardeningSpecializations',
  gardeningSpecializations: 'gardeningSpecializations',
  gardeningAdditional: 'gardeningAdditional',
  
  // LAUNDRY
  laundryTypes: 'laundryServices',
  
  // ELECTRICIAN
  work_types: 'electricianWorkTypes',
  repair_types: 'electricianRepairs',
  installation_types: 'electricianInstallations',
  large_work_types: 'electricianLargeWork',
  
// PLUMBING
  plumbing_work_types: 'plumbingWorkTypes',
  blockage_types: 'plumbingBlockages',
  pipe_repair_types: 'plumbingPipeRepair',
  plumbing_large_work_types: 'plumbingLargeWork',
  large_work_types: 'plumbingLargeWork',
  fixture_types: 'plumbingFixtures',
  
// AIR CONDITIONING
  ac_work_types: 'acWorkTypes',
  ac_installation_types: 'acInstallation',
  ac_repair_types: 'acRepair',
  disassembly_types: 'acDisassembly',
  installation_types: 'acInstallation',
  repair_types: 'acRepair',
  
// GAS TECHNICIAN
  gas_work_types: 'gasWorkTypes',
  gas_installation_types: 'gasInstallation',
  gas_repair_types: 'gasRepair',
  // Note: installation_types et repair_types déjà ajoutés pour AC, utilisés aussi par GAS
  
  // DRYWALL
  drywall_work_types: 'drywallWorkTypes',
  design_types: 'drywallDesign',
  construction_types: 'drywallConstruction',
  
  // CARPENTRY
  carpentry_work_types: 'carpentryWorkTypes',
  furniture_building_types: 'carpentryFurnitureBuilding',
  furniture_repair_types: 'carpentryFurnitureRepair',
  other_carpentry_types: 'carpentryOther',
  outdoor_carpentry_types: 'carpentryOutdoor',
  pergola_types: 'carpentryPergolas',
  deck_types: 'carpentryDecks',
  fence_types: 'carpentryFences',
  
  // ART-THÉRAPIE
  technique_types: 'artTherapyTechniques',
  audience_types: 'artTherapyAudience',
  goal_types: 'artTherapyGoals',
  session_types: 'artTherapySessions',
  location_types: 'artTherapyLocations',

  // KINÉSIOLOGIE (public / séances / lieu réutilisent les champs de l'art-thérapie)
  accountant_service_types: 'accountantServices',
  accountant_client_types: 'accountantClients',
  accountant_specialty_types: 'accountantSpecialties',
  accountant_meeting_types: 'accountantMeetings',
  ws_product_types: 'waterSystemsProducts',
  ws_service_types: 'waterSystemsServices',
  ws_customer_types: 'waterSystemsCustomers',
  ws_feature_types: 'waterSystemsFeatures',
  mas_massage_types: 'massageTypes',
  mas_condition_types: 'massageConditions',
  mas_audience_types: 'massageAudience',
  mas_location_types: 'massageLocations',
  acu_condition_types: 'acupunctureConditions',
  acu_technique_types: 'acupunctureTechniques',
  acu_audience_types: 'acupunctureAudience',
  acu_location_types: 'acupunctureLocations',
  osteo_condition_types: 'osteopathConditions',
  osteo_technique_types: 'osteopathTechniques',
  osteo_audience_types: 'osteopathAudience',
  osteo_location_types: 'osteopathLocations',
  kine_technique_types: 'kinesiologyTechniques',
  kine_goal_types: 'kinesiologyGoals',

  // HOME ORGANIZATION
  org_work_types: 'homeOrgWorkTypes',
  general_organization_types: 'homeOrgGeneral',
  sorting_types: 'homeOrgSorting',
  professional_organization_types: 'homeOrgProfessional',
  
  // PAINTING
  painting_work_types: 'paintingWorkTypes',
  
 // PRIVATE CHEF
  provider_type: 'chefProviderType',
  event_types: 'chefEventType',
  cuisineTypes: 'chefCuisine',
  cuisine_types: 'chefCuisine',
  kosherTypes: 'chefKosher',
  kosher_types: 'chefKosher',
  
// EVENT ENTERTAINMENT
  event_work_types: 'eventWorkTypes',
  equipment_rental_categories: 'eventEquipmentRentalCategories',
  equipment_rental_types: 'eventEquipmentRentalCategories',
  food_machine_types: 'eventFoodMachines',
  inflatable_game_types: 'eventInflatableGames',
  effect_machine_types: 'eventEffectMachines',
  entertainment_types: 'eventEntertainment',
  other_event_types: 'eventOther',
  other_types: 'eventOther',
  
  // WATERPROOFING
  waterproofing_work_types: 'waterproofingWorkTypes',
  roof_waterproofing_types: 'waterproofingRoof',
  wall_waterproofing_types: 'waterproofingWall',
  balcony_waterproofing_types: 'waterproofingBalcony',
  wet_room_waterproofing_types: 'waterproofingWetRoom',
  underground_waterproofing_types: 'waterproofingUnderground',
  inspection_equipment_types: 'waterproofingInspection',
  
  // CONTRACTOR
  contractor_work_types: 'contractorWorkTypes',
  structure_work_types: 'contractorStructure',
  general_renovation_types: 'contractorRenovation',
  electric_plumbing_types: 'contractorElectricPlumbing',
  exterior_work_types: 'contractorExterior',
  facade_repair_types: 'contractorFacade',
  
  // ALUMINUM
  aluminum_work_types: 'aluminumWorkTypes',
  windows_doors_types: 'aluminumWindowsDoors',
  pergolas_outdoor_types: 'aluminumPergolas',
  repairs_service_types: 'aluminumRepairs',
  cladding_types: 'aluminumCladding',
  
// GLASS WORKS
  glass_work_types: 'glassWorkTypes',
  shower_glass_types: 'glassShower',
  windows_door_glass_types: 'glassWindowsDoors',
  windows_doors_glass_types: 'glassWindowsDoors',
  kitchen_home_glass_types: 'glassKitchenHome',
  special_safety_glass_types: 'glassSpecialSafety',
  repair_custom_types: 'glassRepairCustom',
  
  // LOCKSMITH
  locksmith_work_types: 'locksmithWorkTypes',
  lock_replacement_types: 'locksmithLockReplacement',
  door_opening_types: 'locksmithDoorOpening',
  lock_system_installation_types: 'locksmithSystems',
  lock_door_repair_types: 'locksmithRepairs',
  security_services_types: 'locksmithSecurity',
  
  // PROPERTY MANAGEMENT
  management_type: 'propertyFullYear',  // Peut être full year ou short term

  // DRIVER
  vehicle_type: 'driverVehicleType',
};

// ✅ Catégories multiples pour certains champs (chercher dans plusieurs mappings)
const fieldToMultipleCategories = {
  management_type: ['propertyFullYear', 'propertyShortTerm'],
  cleaningTypes: ['cleaningHome', 'cleaningOffice', 'cleaningSpecial', 'cleaningAdditional'],
  additionalServices: ['petcareServices', 'gardeningAdditional'],
  work_types: ['electricianWorkTypes', 'acWorkTypes', 'gasWorkTypes', 'drywallWorkTypes',
               'carpentryWorkTypes', 'homeOrgWorkTypes', 'paintingWorkTypes', 'eventWorkTypes',
               'waterproofingWorkTypes', 'contractorWorkTypes', 'aluminumWorkTypes',
               'glassWorkTypes', 'locksmithWorkTypes', 'metalworkWorkTypes'],
};

import CleaningPrimarySelector from '../services/cleaning/CleaningPrimarySelector';
import { getCleaningPrimary } from '../../utils/cleaningPrimary';

const ServiceDetailsEditor = ({
  serviceType,
  serviceDetails,
  isEditMode,
  onFieldChange,
  onArrayChange,
  excludeFields = []
}) => {
  const { t, currentLanguage } = useLanguage();
  const { apiCall } = useAuth();
  const config = serviceFieldsConfig[serviceType];
  
  // État pour les matières tutoring/sports chargées dynamiquement
  const [tutoringSubcategories, setTutoringSubcategories] = useState([]);
  const [sportsSubcategories, setSportsSubcategories] = useState([]);
  const [loadingSubcategories, setLoadingSubcategories] = useState(false);

  // Charger les matières depuis la DB selon le service
  useEffect(() => {
    const loadSubcategories = async () => {
      try {
        setLoadingSubcategories(true);
        if (serviceType === 'tutoring') {
          const response = await apiCall('/services/5/subcategories', 'GET');
          if (response.success && response.data.subcategories) {
            setTutoringSubcategories(response.data.subcategories);
          }
        } else if (serviceType === 'sports_activities') {
          const response = await apiCall('/services/sports_activities/subcategories', 'GET');
          if (response.success && response.data.subcategories) {
            setSportsSubcategories(response.data.subcategories);
          }
        }
      } catch (err) {
        console.error('Erreur chargement sous-catégories:', err);
      } finally {
        setLoadingSubcategories(false);
      }
    };
    if (serviceType === 'tutoring' || serviceType === 'sports_activities') {
      loadSubcategories();
    }
  }, [serviceType, apiCall]);

  const inRange = (s, min, max) => s.display_order >= min && s.display_order <= max;

  // Groupement des matières tutoring (academic / languages / tech uniquement)
  const groupedTutoringSubjects = useMemo(() => {
    if (!tutoringSubcategories.length) return {};
    return {
      academic:  { title: t('filters.tutoring.academicSubjects'), items: tutoringSubcategories.filter(s => inRange(s, 200, 223)) },
      languages: { title: t('filters.tutoring.languages'),        items: tutoringSubcategories.filter(s => inRange(s, 40, 47)) },
      tech:      { title: t('filters.tutoring.tech'),             items: tutoringSubcategories.filter(s => inRange(s, 60, 64)) },
    };
  }, [tutoringSubcategories, t]);

  // Groupement des matières sports_activities
  const groupedSportsSubjects = useMemo(() => {
    if (!sportsSubcategories.length) return {};
    return {
      music:    { title: t('filters.tutoring.music'),    items: sportsSubcategories.filter(s => inRange(s, 1, 7)) },
      art:      { title: t('filters.tutoring.art'),      items: sportsSubcategories.filter(s => inRange(s, 10, 16)) },
      dance:    { title: t('filters.tutoring.dance'),    items: sportsSubcategories.filter(s => inRange(s, 20, 24)) },
      theater:  { title: t('filters.tutoring.theater'),  items: sportsSubcategories.filter(s => inRange(s, 30, 33)) },
      crafts:   { title: t('filters.tutoring.crafts'),   items: sportsSubcategories.filter(s => inRange(s, 50, 59)) },
      cooking:  { title: t('filters.tutoring.cooking'),  items: sportsSubcategories.filter(s => inRange(s, 70, 74)) },
      personal: { title: t('filters.tutoring.personal'), items: sportsSubcategories.filter(s => inRange(s, 80, 89)) },
      sports:   { title: t('filters.tutoring.sports'),   items: sportsSubcategories.filter(s => inRange(s, 90, 119)) },
    };
  }, [sportsSubcategories, t]);
  
  if (!config) {
    return <p>{t('dashboard.noServiceConfig')}</p>;
  }

  // ✅ NOUVELLE FONCTION : Traduire une valeur selon le champ
 // ✅ Normaliser les valeurs pour comparaison (enlever tirets, espaces multiples, etc.)
const normalizeValue = (val) => {
  if (!val || typeof val !== 'string') return '';
  return val
    .replace(/-/g, ' ')           // Remplacer tirets par espaces
    .replace(/\s+/g, ' ')         // Normaliser espaces multiples
    .trim()                       // Enlever espaces début/fin
    .toLowerCase();               // Tout en minuscules
};

const translateFieldValue = (fieldName, value) => {
  if (!value) return t('dashboard.notSpecified');

  // ✅ Vérifier si le champ a un keyPrefix (traduction directe par clé i18n)
  if (config) {
    const fieldConfig = config.fields.find(f => f.name === fieldName);
    if (fieldConfig?.keyPrefix) {
      return t(fieldConfig.keyPrefix + value);
    }
    // Vérifier si les options sont des objets avec labelKey
    if (fieldConfig?.options) {
      const optObj = fieldConfig.options.find(opt => typeof opt === 'object' && opt.value === value);
      if (optObj?.labelKey) return t(optObj.labelKey);
    }
  }

  const normalizedValue = normalizeValue(value);

  // ✅ FONCTION HELPER : Vérifier si une option match (exact OU partiel)
  const optionMatches = (optValue, searchValue) => {
    const normalizedOpt = normalizeValue(optValue);
    const normalizedSearch = normalizeValue(searchValue);

    // Match exact
    if (normalizedOpt === normalizedSearch) return true;

    // Match partiel uniquement quand séparateur "/" présent
    // Ex: "בינוני / 10-25 ק״ג" match "בינוני" — mais PAS "קוסם ילדים" match "קוסם"
    if (normalizedOpt.startsWith(normalizedSearch + ' /')) return true;
    if (normalizedOpt.startsWith(normalizedSearch + '/')) return true;

    return false;
  };
  
  // Chercher dans toutes les catégories de filterConfig
  for (const serviceKey in FILTER_CONFIG) {
    for (const categoryKey in FILTER_CONFIG[serviceKey]) {
      if (categoryKey === 'sectionTitles') continue;
      
      const options = FILTER_CONFIG[serviceKey][categoryKey];
      if (Array.isArray(options)) {
        const found = options.find(opt => optionMatches(opt.value, value));
        if (found) {
          return t(found.key);
        }
      }
    }
  }
  
  // Chercher aussi dans common
  if (FILTER_CONFIG.common) {
    for (const categoryKey in FILTER_CONFIG.common) {
      const options = FILTER_CONFIG.common[categoryKey];
      if (Array.isArray(options)) {
        const found = options.find(opt => optionMatches(opt.value, value));
        if (found) {
          return t(found.key);
        }
      }
    }
  }
  
  // Si rien trouvé, retourner la valeur originale
  return value;
};

const translateFieldArray = (fieldName, values) => {
  if (!Array.isArray(values) || values.length === 0) {
    return t('dashboard.notSpecified');
  }
  
  // Cas spécial : matières tutoring / sports_activities
  if ((serviceType === 'tutoring' || serviceType === 'sports_activities') && fieldName === 'subjects') {
    const subcats = serviceType === 'tutoring' ? tutoringSubcategories : sportsSubcategories;
    const translatedValues = values.map(v => {
      const found = subcats.find(s => s.name_he === v);
      return found ? (found[`name_${currentLanguage}`] || found.name_he) : v;
    });
    return translatedValues.join(', ');
  }
  
  // Autres champs
  const translatedValues = values.map(value => translateFieldValue(fieldName, value));
  return translatedValues.join(', ');
};

  // Rendu groupé des matières (tutoring ou sports_activities)
  const renderSubjectsField = (field) => {
    const value = serviceDetails?.[field.name] || [];
    const grouped = serviceType === 'tutoring' ? groupedTutoringSubjects : groupedSportsSubjects;

    if (!isEditMode) {
      return (
        <div className="tags-list">
          {Array.isArray(value) && value.length > 0
            ? value.map((s, i) => <span key={i}><span style={{ direction: 'rtl', unicodeBidi: 'isolate', display: 'inline-block' }}>{s}</span>{i < value.length - 1 ? ', ' : ''}</span>)
            : <span>{t('dashboard.notSpecified')}</span>
          }
        </div>
      );
    }

    if (loadingSubcategories) {
      return <div style={{ padding: '1rem', color: '#64748b' }}>{t('filters.tutoring.loading')}</div>;
    }

    return (
      <div className="subjects-container">
        {Object.entries(grouped).map(([key, group]) => (
          group.items.length > 0 && (
            <div key={key} className="subject-category" style={{ marginBottom: '1rem' }}>
              <h5 style={{ marginBottom: '0.5rem', color: '#374151', fontWeight: '600', fontSize: '0.9rem' }}>
                {group.title}
              </h5>
              <div className="checkbox-grid">
                {group.items.map(subcat => (
                  <label key={subcat.id} className="checkbox-item">
                    <input
                      type="checkbox"
                      checked={value.includes(subcat.name_he)}
                      onChange={(e) => onArrayChange(field.name, subcat.name_he, e.target.checked)}
                    />
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <span>{subcat.icon}</span>
                      <span style={{ direction: 'rtl', unicodeBidi: 'isolate', display: 'inline-block' }}>{(subcat[`name_${currentLanguage}`] || subcat.name_he).replace(/‏/g, '')}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )
        ))}
      </div>
    );
  };

  const renderField = (field) => {
    // Cas spécial : matières tutoring / sports_activities
    if ((serviceType === 'tutoring' || serviceType === 'sports_activities') && field.name === 'subjects') {
      return renderSubjectsField(field);
    }

    const value = serviceDetails?.[field.name];

    // MODE LECTURE
    if (!isEditMode) {
      if (field.type === 'json-array' || field.type === 'checkbox') {
        // Langues : afficher le texte libre à la place du marqueur "אחר"
        const displayArray = (field.name === 'languages' && Array.isArray(value))
          ? value.map(v => (v === 'אחר' && serviceDetails?.languages_other) ? serviceDetails.languages_other : v)
          : value;
        return (
          <div className="tags-list">
            {Array.isArray(displayArray) && displayArray.length > 0
              ? translateFieldArray(field.name, displayArray)  // ✅ TRADUIT
              : <span>{t('dashboard.notSpecified')}</span>
            }
          </div>
        );
      }
      
      if (field.type === 'number') {
        return <span>{value && value > 0 ? value : t('dashboard.notSpecified')}</span>;
      }

      if (field.type === 'boolean-select') {
        return <span>{value ? t('common.yes') : t('common.no')}</span>;
      }

      if (field.type === 'select') {
        // ✅ TRADUIT la valeur sélectionnée
        const translatedValue = translateFieldValue(field.name, value);
        return <span>{translatedValue || t('dashboard.notSpecified')}</span>;
      }

      if (field.type === 'text') {
        return <span>{value || t('dashboard.notSpecified')}</span>;
      }
      
      // ✅ Par défaut, essayer de traduire
      const translatedValue = translateFieldValue(field.name, value);
      return <span>{translatedValue || t('dashboard.notSpecified')}</span>;
    }

    // MODE ÉDITION
    if (field.type === 'number') {
      return (
        <input
          type="number"
          value={value !== null && value !== undefined && value !== false ? value : ''}
          onChange={(e) => onFieldChange(field.name, e.target.value === '' ? '' : Number(e.target.value))}
          className="form-input inline-edit"
          min="0"
        />
      );
    }

    if (field.type === 'text') {
      return (
        <input
          type="text"
          value={value || ''}
          onChange={(e) => onFieldChange(field.name, e.target.value)}
          className="form-input inline-edit"
        />
      );
    }

  if (field.type === 'boolean-select') {
      return (
        <CustomDropdown
          name={field.name}
          value={value === true ? 'yes' : value === false ? 'no' : ''}
          onChange={(e) => onFieldChange(field.name, e.target.value === 'yes')}
          placeholder={t('common.select')}
          options={[
            { value: 'yes', label: t('common.yes') },
            { value: 'no', label: t('common.no') }
          ]}
        />
      );
    }

if (field.type === 'select') {
      return (
        <CustomDropdown
          name={field.name}
          value={value || ''}
          onChange={(e) => onFieldChange(field.name, e.target.value)}
          placeholder={t('common.select')}
          options={field.options.map((opt) => {
            if (typeof opt === 'object' && opt.labelKey) {
              return { value: opt.value, label: t(opt.labelKey) };
            }
            const optValue = typeof opt === 'string' ? opt : opt.value;
            const optLabel = typeof opt === 'string' ? opt : opt.label;
            const translatedLabel = translateFieldValue(field.name, optLabel);
            return { value: optValue, label: translatedLabel };
          })}
        />
      );
    }

    // Choix unique affiché en pilules (comme les checkbox-group, mais exclusif)
    if (field.type === 'radio') {
      return (
        <div className="checkbox-grid">
          {field.options.map(option => {
            const optValue = typeof option === 'object' ? option.value : option;
            const optLabel = typeof option === 'object' && option.labelKey
              ? t(option.labelKey)
              : translateFieldValue(field.name, optValue);
            return (
              <label key={optValue} className="checkbox-item">
                <input
                  type="checkbox"
                  checked={value === optValue}
                  onChange={() => onFieldChange(field.name, value === optValue ? '' : optValue)}
                />
                {optLabel}
              </label>
            );
          })}
        </div>
      );
    }

    // Groupe de booléens (ex: moving_flags) — chaque option est un champ individuel
    if (field.type === 'boolean-group') {
      const checkedValues = field.options
        .filter(opt => serviceDetails?.[opt.value])
        .map(opt => opt.value);

      if (!isEditMode) {
        const labels = checkedValues.map(v => {
          const opt = field.options.find(o => o.value === v);
          return opt ? t(opt.labelKey) : v;
        });
        return (
          <div className="tags-list">
            {labels.length > 0 ? labels.join(', ') : <span>{t('dashboard.notSpecified')}</span>}
          </div>
        );
      }

      return (
        <div className="checkbox-grid">
          {field.options.map(opt => (
            <label key={opt.value} className="checkbox-item">
              <input
                type="checkbox"
                checked={checkedValues.includes(opt.value)}
                onChange={(e) => onArrayChange(field.name, opt.value, e.target.checked)}
              />
              {t(opt.labelKey)}
            </label>
          ))}
        </div>
      );
    }

    if (field.type === 'json-array' || field.type === 'checkbox') {
      // ✅ Définir les options "tout sélectionner" pour chaque champ
      const selectAllOptions = {
        'availability_days': 'כל השבוע',
        'availability_hours': 'הכל',
        'availableDays': 'כל השבוע',
        'availableHours': 'הכל'
      };
      
      const selectAllOption = selectAllOptions[field.name]
        || (field.options?.includes('24/7') ? '24/7' : null);
      const hasSelectAll = selectAllOption && field.options.includes(selectAllOption);
      
      const handleCheckboxChange = (option, checked) => {
        if (!hasSelectAll) {
          // Pas de logique spéciale
          onArrayChange(field.name, option, checked);
          // Décocher un type de travaux vide ses détails conditionnels (champs `visibleWhen`)
          if (!checked) {
            config.fields
              .filter(f => f.visibleWhen?.field === field.name && f.visibleWhen.value === option)
              .forEach(f => onFieldChange(f.name, []));
          }
          return;
        }
        
        const currentValues = value || [];
        
        if (option === selectAllOption) {
          // Si on coche "כל השבוע" ou "הכל" → décocher tous les autres
          if (checked) {
            // Décocher tous les autres d'abord
            currentValues.forEach(v => {
              if (v !== selectAllOption) {
                onArrayChange(field.name, v, false);
              }
            });
            // Puis cocher l'option "tout"
            setTimeout(() => onArrayChange(field.name, option, true), 0);
          } else {
            onArrayChange(field.name, option, false);
          }
        } else {
          // Si on coche un jour/heure spécifique → décocher "כל השבוע" ou "הכל"
          if (checked && currentValues.includes(selectAllOption)) {
            onArrayChange(field.name, selectAllOption, false);
            setTimeout(() => onArrayChange(field.name, option, true), 0);
          } else {
            onArrayChange(field.name, option, checked);
          }
        }
      };
      
  return (
        <div className="checkbox-grid">
          {field.options.map(option => {
            const optValue = typeof option === 'object' ? option.value : option;
            const optLabel = typeof option === 'object' && option.labelKey
              ? t(option.labelKey)
              : translateFieldValue(field.name, optValue);
            return (
              <label key={optValue} className="checkbox-item">
                <input
                  type="checkbox"
                  checked={(value || []).includes(optValue)}
                  onChange={(e) => handleCheckboxChange(optValue, e.target.checked)}
                />
                {optLabel}
              </label>
            );
          })}
          {field.name === 'languages' && (
            <>
              <label className="checkbox-item">
                <input
                  type="checkbox"
                  checked={(value || []).includes('אחר')}
                  onChange={(e) => {
                    handleCheckboxChange('אחר', e.target.checked);
                    if (!e.target.checked) onFieldChange('languages_other', '');
                  }}
                />
                {t('languages.other')}
              </label>
              {(value || []).includes('אחר') && (
                <input
                  type="text"
                  className="form-input inline-edit"
                  style={{ marginTop: '8px' }}
                  placeholder={t('languages.otherPlaceholder')}
                  value={serviceDetails?.languages_other || ''}
                  onChange={(e) => onFieldChange('languages_other', e.target.value)}
                />
              )}
            </>
          )}
        </div>
      );
    }

    return (
      <div style={{color: 'red', padding: '10px', background: '#fee'}}>
        <strong>⚠️ {t('dashboard.unsupportedFieldType')}:</strong> {field.type}
        <br />
        <small>{t('dashboard.field')}: {field.name}, {t('dashboard.value')}: {JSON.stringify(value)}</small>
      </div>
    );
  };

  return (
    <div className="info-section">
      <h3 className="section-title">{t('dashboard.serviceDetails')}</h3>
      <div className="service-specific-grid">
        {config.fields
          .filter(field => !excludeFields.includes(field.name))
          .filter(field => !field.visibleWhen || (serviceDetails?.[field.visibleWhen.field] || []).includes(field.visibleWhen.value))
          .map(field => (
          <React.Fragment key={field.name}>
          <div
            className={`professional-item ${field.type === 'json-array' || field.type === 'checkbox' || field.type === 'radio' || (serviceType === 'tutoring' && field.name === 'subjects') ? 'full-width' : ''}`}
          >
            <label>{t(field.label)}:</label>
            {renderField(field)}
          </div>
          {serviceType === 'cleaning' && field.name === 'cleaningTypes' && (isEditMode ? (
            <div className="professional-item full-width">
              <CleaningPrimarySelector
                serviceDetails={serviceDetails}
                onChange={(list) => onFieldChange('cleaningPrimary', list)}
              />
            </div>
          ) : getCleaningPrimary(serviceDetails).length > 0 && (
            <div className="professional-item full-width">
              <label>{t('serviceForm.cleaning.primaryTitle')}:</label>
              <div className="tags-list">
                {translateFieldArray('cleaningTypes', getCleaningPrimary(serviceDetails))}
              </div>
            </div>
          ))}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};

export default ServiceDetailsEditor;