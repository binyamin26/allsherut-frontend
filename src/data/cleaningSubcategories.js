// Sous-catégories de la catégorie Ménage (une seule catégorie technique « cleaning »).
// Chaque sous-catégorie = un groupe de prestations (valeurs de service_details.cleaningTypes, en hébreu).
// Le slug est le même dans toutes les langues : /services/cleaning/<slug>.
export const CLEANING_SUBCATEGORIES = [
  { slug: 'home',            icon: 'Home',      types: ['ניקיון שוטף', 'ניקיון פסח'] },
  { slug: 'sofas',           icon: 'Sofa',      types: ['ניקוי ספות'] },
  { slug: 'carpets',         icon: 'Layers',    types: ['ניקוי שטיחים', 'ניקוי וילונות'] },
  { slug: 'post-renovation', icon: 'Hammer',    types: ['ניקיון אחרי שיפוץ'] },
  { slug: 'offices',         icon: 'Briefcase', types: ['משרדים', 'חנויות', 'מוסדות חינוך', 'מפעלים'] },
  { slug: 'buildings',       icon: 'Building2', types: ['בניינים'] },
  { slug: 'windows',         icon: 'AppWindow', types: ['ניקוי חלונות'] },
  {
    slug: 'other', icon: 'Sparkles',
    types: [
      'ניקיון לדירות Airbnb', 'ניקוי בלחץ מים (טרסות, חזיתות)', 'ניקיון גגות רעפים', 'ניקוי פאנלים סולאריים',
      'חיטוי וניקיון אחרי נזק (שריפה / הצפה)', 'ניקוי מזגן', 'ניקוי ותחזוקת אקווריומים',
      'ניקוי רכב בבית הלקוח', 'גיהוץ בבית הלקוח', 'קיפול כביסה',
    ],
  },
];

// Slug réservé : tous les prestataires de ménage, sans filtre.
export const CLEANING_ALL_SLUG = 'all';

export const getCleaningSubcategory = (slug) => CLEANING_SUBCATEGORIES.find((s) => s.slug === slug) || null;
