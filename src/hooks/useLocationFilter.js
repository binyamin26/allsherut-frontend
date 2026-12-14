import { useState, useCallback, useRef, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { buildServicePath, serviceTypeToKey } from '../utils/langUtils';
import { CITIES, CITY_SERVICE_PAGES, getCitySlugByName, getEligibleCityPage } from '../data/serviceCityPages';

const DEFAULT_CITY = 'ירושלים';

const defaultFilter = () => ({ city: DEFAULT_CITY, neighborhood: '', fullLocation: '' });

const cityFilter = (cityHe) => ({ city: cityHe, neighborhood: '', fullLocation: '' });

// Persists the location filter per service in sessionStorage so it survives
// navigating away (e.g. opening a provider profile) and coming back.
//
// URL <-> filtre ville : sur les pages service qui ont des URLs "service + ville"
// (/services/plumbing/jerusalem), ouvrir l'URL présélectionne la ville, et choisir une ville
// dans le filtre met l'URL à jour (remplacement, sans empiler l'historique).
// Une ville sans URL dédiée ramène sur l'URL du service seul.
export function useLocationFilter(serviceKey) {
  const storageKey = `locationFilter:${serviceKey}`;
  const { sub } = useParams();
  const navigate = useNavigate();
  const { currentLanguage } = useLanguage();

  const urlCityPage = getEligibleCityPage(serviceKey, sub);
  const hasCityPages = Object.values(CITY_SERVICE_PAGES).some(list => list.includes(serviceKey));

  const [locationFilter, setLocationFilterState] = useState(() => {
    if (urlCityPage) return cityFilter(urlCityPage.city.he);
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore malformed/unavailable storage
    }
    return defaultFilter();
  });

  const filterRef = useRef(locationFilter);
  filterRef.current = locationFilter;

  // URL changée de l'extérieur (lien, bouton retour, changement de langue) -> aligne le filtre
  useEffect(() => {
    if (urlCityPage && filterRef.current.city !== urlCityPage.city.he) {
      setLocationFilterState(cityFilter(urlCityPage.city.he));
    }
  }, [urlCityPage?.citySlug]); // eslint-disable-line react-hooks/exhaustive-deps

  const setLocationFilter = useCallback((value) => {
    const next = typeof value === 'function' ? value(filterRef.current) : value;
    filterRef.current = next;
    setLocationFilterState(next);
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // storage unavailable (e.g. private browsing) - ignore
    }

    if (hasCityPages) {
      const slug = getCitySlugByName(next?.city);
      const targetSlug = slug && getEligibleCityPage(serviceKey, slug) ? slug : undefined;
      const currentSlug = CITIES[sub] ? sub : undefined;
      if (targetSlug !== currentSlug) {
        const base = buildServicePath(serviceTypeToKey(serviceKey), currentLanguage);
        navigate(targetSlug ? `${base}/${targetSlug}` : base, { replace: true });
      }
    }
  }, [storageKey, hasCityPages, serviceKey, sub, currentLanguage, navigate]);

  return [locationFilter, setLocationFilter];
}
