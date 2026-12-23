// Comparaison pour la barre de recherche : sans accents ni ponctuation, à partir du début d'un mot.
export const normalizeSearch = (text) =>
  (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f\u0591-\u05c7]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

export const matchesSearch = (label, query) => {
  const q = normalizeSearch(query);
  return q !== '' && ` ${normalizeSearch(label)}`.includes(` ${q}`);
};
