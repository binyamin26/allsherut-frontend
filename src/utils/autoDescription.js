// Description générée automatiquement à l'inscription ("ספק <clé du service> מקצועי").
// Ce n'est PAS une vraie description : à ignorer partout (affichage, % de complétion, CRM).
// Garder aligné avec backend/utils/profileCompleteness.js (isAutoDescription).
const AUTO_DESCRIPTION_RE = /^ספק\s+\S+\s+מקצועי$/;

export function isAutoDescription(text) {
  return AUTO_DESCRIPTION_RE.test(String(text || '').trim());
}

// Retourne la description réelle, ou '' si vide / placeholder automatique.
export function realDescription(text) {
  const t = String(text || '').trim();
  return t && !AUTO_DESCRIPTION_RE.test(t) ? t : '';
}
