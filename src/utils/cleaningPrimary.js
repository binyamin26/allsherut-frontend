// Spécialités principales d'un prestataire de ménage (max 3), parmi les prestations qu'il propose (cleaningTypes).
// Les autres prestations cochées sont des « services complémentaires ».
export const MAX_CLEANING_PRIMARY = 3;

const toArray = (v) => {
  if (Array.isArray(v)) return v;
  if (typeof v === 'string') { try { const p = JSON.parse(v); return Array.isArray(p) ? p : []; } catch (e) { return []; } }
  return [];
};

// Garde uniquement les spécialités encore cochées dans cleaningTypes, sans doublon, 3 maximum.
export const getCleaningPrimary = (details) => {
  const types = new Set(toArray(details?.cleaningTypes).map(v => String(v).trim()));
  const out = [];
  toArray(details?.cleaningPrimary).forEach((v) => {
    const s = String(v).trim();
    if (types.has(s) && !out.includes(s)) out.push(s);
  });
  return out.slice(0, MAX_CLEANING_PRIMARY);
};
