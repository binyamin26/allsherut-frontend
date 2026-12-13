// Fontaines & filtres à eau / מערכות מים וסינון (service_type: water_systems) — options des cases à cocher,
// partagées entre le formulaire d'inscription, les filtres, la fiche prestataire et la validation.
// `value` = valeur hébraïque stockée en base (stable) ; `key` = clé de traduction.
// Les noms de champs finissent par "_types" : le filtre générique de backend/routes/search.js
// les gère sans cas particulier. Champs préfixés "ws_" pour éviter toute collision.
// Le prestataire peut vendre l'appareil, l'installer, ou les deux : c'est le groupe "ws_service_types".

export const WATER_SYSTEMS_GROUPS = [
  {
    field: 'ws_product_types',
    titleKey: 'serviceForm.waterSystems.productsTitle',
    required: true,
    options: [
      { value: 'בר מים', key: 'serviceForm.waterSystems.products.waterBar' },
      { value: 'ברז מים מסוננים', key: 'serviceForm.waterSystems.products.filteredTap' },
      { value: 'מערכת אוסמוזה הפוכה', key: 'serviceForm.waterSystems.products.reverseOsmosis' },
      { value: 'מסנני מים', key: 'serviceForm.waterSystems.products.waterFilters' },
      { value: 'מערכות מים תת כיוריות', key: 'serviceForm.waterSystems.products.underSink' },
      { value: 'מסנן מים מרכזי לבית', key: 'serviceForm.waterSystems.products.wholeHouse' },
      { value: 'מרכך מים', key: 'serviceForm.waterSystems.products.softener' },
    ],
  },
  {
    field: 'ws_service_types',
    titleKey: 'serviceForm.waterSystems.servicesTitle',
    required: true,
    options: [
      { value: 'מכירה והתקנה (כולל משלוח)', key: 'serviceForm.waterSystems.services.saleInstall' },
      { value: 'התקנה בלבד', key: 'serviceForm.waterSystems.services.installOnly' },
      { value: 'החלפת פילטרים וחלפים', key: 'serviceForm.waterSystems.services.filterReplacement' },
      { value: 'תיקון ותחזוקה', key: 'serviceForm.waterSystems.services.repair' },
      { value: 'חוזה שירות תקופתי', key: 'serviceForm.waterSystems.services.contract' },
    ],
  },
  {
    field: 'ws_customer_types',
    titleKey: 'serviceForm.waterSystems.customersTitle',
    required: true,
    options: [
      { value: 'בית פרטי', key: 'serviceForm.waterSystems.customers.home' },
      { value: 'משרדים ועסקים', key: 'serviceForm.waterSystems.customers.business' },
      { value: 'מוסדות (בית כנסת, בית ספר, גן ילדים)', key: 'serviceForm.waterSystems.customers.institutions' },
    ],
  },
  {
    field: 'ws_feature_types',
    titleKey: 'serviceForm.waterSystems.featuresTitle',
    required: false,
    options: [
      { value: 'מצב שבת', key: 'serviceForm.waterSystems.features.shabbat' },
      { value: 'מים חמים וקרים', key: 'serviceForm.waterSystems.features.hotCold' },
      { value: 'מים מוגזים', key: 'serviceForm.waterSystems.features.sparkling' },
    ],
  },
];

// Horaires
export { ART_THERAPY_HOURS as WATER_SYSTEMS_HOURS } from './artTherapy';
