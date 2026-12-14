import { Helmet } from 'react-helmet-async';
import { useParams } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { SERVICE_SLUGS, buildServicePath } from '../../utils/langUtils';
import { getEligibleCityPage, buildCityServiceTitle } from '../../data/serviceCityPages';

const BASE_URL = 'https://allsherut.com';
const DEFAULT_IMAGE = `${BASE_URL}/images/og-image.jpg`;

// Derive service key from a Hebrew canonical path like /services/electrician,
// or /services/cleaning/sofas (sous-page : le suffixe "/sofas" est le même dans toutes les langues).
function parseServiceCanonical(canonicalPath) {
  if (!canonicalPath?.startsWith('/services/')) return null;
  const [slug, ...rest] = canonicalPath.replace('/services/', '').split('/');
  if (!Object.keys(SERVICE_SLUGS).includes(slug)) return null;
  return { key: slug, suffix: rest.length ? `/${rest.join('/')}` : '' };
}

// Google truncates titles/descriptions past these lengths in the SERP — keep our own
// tags under the limit rather than let Google rewrite them unpredictably.
const MAX_TITLE_LENGTH = 65;
const MAX_DESCRIPTION_LENGTH = 160;

function truncate(str, maxLength) {
  if (!str || str.length <= maxLength) return str;
  return `${str.slice(0, maxLength - 1).trimEnd()}…`;
}

export default function SEO({ title: baseTitle, description, canonicalPath: baseCanonicalPath, image, noindex = false, jsonLd = null, sameUrlForAllLangs = false }) {
  const { currentLanguage, t } = useLanguage();
  const { sub } = useParams();

  // URL "service + ville" (/services/plumbing/jerusalem) : titre et canonical propres à la ville,
  // hreflang inclus (le suffixe de ville est identique dans toutes les langues).
  let title = baseTitle;
  let canonicalPath = baseCanonicalPath;
  const baseParsed = parseServiceCanonical(baseCanonicalPath);
  const cityPage = baseParsed && !baseParsed.suffix ? getEligibleCityPage(baseParsed.key, sub) : null;
  if (cityPage) {
    const lang = currentLanguage || 'he';
    title = buildCityServiceTitle(t(`services.${cityPage.serviceType}`), cityPage.city[lang] || cityPage.city.he, lang);
    canonicalPath = `${baseCanonicalPath}/${cityPage.citySlug}`;
  }

  const rawTitle = title ? `${title} | AllSherut` : 'AllSherut - כל השירותים לבית בישראל';
  const fullTitle = truncate(rawTitle, MAX_TITLE_LENGTH);
  const fullDescription = truncate(
    description || 'חברו עם ספקי שירות מקצועיים בישראל - בייביסיטר, ניקיון, חשמלאי, אינסטלטור, גינון ועוד 23 קטגוריות שירות.',
    MAX_DESCRIPTION_LENGTH
  );
  const ogImage = image || DEFAULT_IMAGE;

  // Build hreflang URLs
  const parsed = parseServiceCanonical(canonicalPath);
  const serviceKey = parsed?.key || null;
  const suffix = parsed?.suffix || '';
  const sameUrl = `${BASE_URL}${canonicalPath || '/'}`;
  const hreflang = serviceKey
    ? {
        he: `${BASE_URL}${buildServicePath(serviceKey, 'he')}${suffix}`,
        fr: `${BASE_URL}${buildServicePath(serviceKey, 'fr')}${suffix}`,
        en: `${BASE_URL}${buildServicePath(serviceKey, 'en')}${suffix}`,
        ru: `${BASE_URL}${buildServicePath(serviceKey, 'ru')}${suffix}`,
      }
    : sameUrlForAllLangs
    ? { he: sameUrl, fr: sameUrl, en: sameUrl, ru: sameUrl }
    : {
        he: `${BASE_URL}${canonicalPath || '/'}`,
        fr: `${BASE_URL}/fr${canonicalPath || '/'}`,
        en: `${BASE_URL}/en${canonicalPath || '/'}`,
        ru: `${BASE_URL}/ru${canonicalPath || '/'}`,
      };

  // Canonical URL reflects the current language version
  let canonical;
  if (serviceKey) {
    canonical = `${BASE_URL}${buildServicePath(serviceKey, currentLanguage)}${suffix}`;
  } else if (sameUrlForAllLangs) {
    // One URL for every language (e.g. /provider/:id): canonical must match the hreflang set,
    // otherwise a non-Hebrew render points at /fr/... while hreflang says /...
    canonical = sameUrl;
  } else if (currentLanguage !== 'he' && canonicalPath) {
    canonical = `${BASE_URL}/${currentLanguage}${canonicalPath}`;
  } else {
    canonical = canonicalPath ? `${BASE_URL}${canonicalPath}` : BASE_URL;
  }

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={fullDescription} />
      <link rel="canonical" href={canonical} />

      <link rel="alternate" hrefLang="he-IL" href={hreflang.he} />
      <link rel="alternate" hrefLang="fr-IL" href={hreflang.fr} />
      <link rel="alternate" hrefLang="en-IL" href={hreflang.en} />
      <link rel="alternate" hrefLang="ru-IL" href={hreflang.ru} />
      <link rel="alternate" hrefLang="x-default" href={hreflang.he} />

      <meta name="robots" content={noindex ? 'noindex, follow' : 'index, follow'} />

      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={fullDescription} />
      <meta property="og:url" content={canonical} />
      <meta property="og:image" content={ogImage} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={fullDescription} />
      <meta name="twitter:image" content={ogImage} />
      {jsonLd && (
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      )}
    </Helmet>
  );
}
