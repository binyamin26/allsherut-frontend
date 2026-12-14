// URLs "service + ville" (ex. /services/plumbing/jerusalem).
// Ce n'est PAS une page à part : c'est la page du service, avec le filtre ville présélectionné.
// Le filtre ville et l'URL sont synchronisés (voir useLocationFilter) ; le titre / canonical
// sont adaptés dans SEO.jsx.
//
// Règle d'éligibilité : au moins 3 prestataires vérifiés et actifs qui travaillent réellement
// dans la ville (comptage prod du 2026-12-14, hors prestataires "tout le pays").
// Pour ajouter une URL : ajouter l'id du service (avec underscores) dans la ville ci-dessous.
// Le ménage (cleaning) est exclu : il a déjà ses propres sous-pages /services/cleaning/<type>.

// slug d'URL (identique dans toutes les langues) -> noms par langue. `he` = valeur du filtre.
export const CITIES = {
  jerusalem: { he: 'ירושלים', fr: 'Jérusalem', en: 'Jerusalem', ru: 'Иерусалим' },
  netanya: { he: 'נתניה', fr: 'Netanya', en: 'Netanya', ru: 'Нетания' },
  'beit-shemesh': { he: 'בית שמש', fr: 'Beit Shemesh', en: 'Beit Shemesh', ru: 'Бейт-Шемеш' },
  ashdod: { he: 'אשדוד', fr: 'Ashdod', en: 'Ashdod', ru: 'Ашдод' },
};

export const CITY_SERVICE_PAGES = {
  jerusalem: [
    'plumbing', 'electrician', 'painting', 'drywall', 'contractor', 'catering', 'handyman',
    'sports_activities', 'locksmith', 'event_decoration', 'photographer', 'air_conditioning',
    'moving', 'carpentry', 'babysitting', 'waterproofing', 'property_management', 'aluminum',
    'pest_control', 'pastry', 'event_equipment_rental', 'glass_works',
  ],
  netanya: ['plumbing', 'electrician', 'locksmith', 'painting', 'aluminum', 'drywall', 'carpentry', 'event_decoration'],
  'beit-shemesh': ['plumbing', 'air_conditioning', 'catering', 'photographer', 'aluminum', 'event_decoration'],
  ashdod: ['plumbing'],
};

// slug de ville correspondant à une valeur de filtre (hébreu), si cette ville a au moins une URL
export function getCitySlugByName(cityHe) {
  return Object.keys(CITIES).find(slug => CITIES[slug].he === cityHe) || null;
}

// Renvoie { serviceType, citySlug, city } si l'URL service+ville est éligible, sinon null
export function getEligibleCityPage(serviceKey, citySlug) {
  if (!serviceKey || !citySlug) return null;
  const serviceType = serviceKey.replace(/-/g, '_');
  if (!CITY_SERVICE_PAGES[citySlug]?.includes(serviceType)) return null;
  return { serviceType, citySlug, city: CITIES[citySlug] };
}

// "<service> <préposition> <ville>" selon la langue
export function buildCityServiceTitle(serviceName, cityName, lang) {
  switch (lang) {
    case 'fr': return `${serviceName} à ${cityName}`;
    case 'en': return `${serviceName} in ${cityName}`;
    case 'ru': return `${serviceName} — ${cityName}`;
    default: return `${serviceName} ב${cityName}`;
  }
}
