// Rendu SEO des fiches prestataires : /provider/:id -> cette fonction (voir vercel.json).
// Récupère la fiche (API Fly) + le index.html du build, y injecte title / description /
// canonical / Open Graph / JSON-LD et un contenu texte (h1, service, ville, description,
// note) dans <div id="root">. React remplace ensuite ce contenu au montage (createRoot),
// comme pour les pages service prérendues : aucun risque d'hydratation, pas de cloaking
// (mêmes données que celles affichées). Toute erreur => index.html tel quel (SPA normale).
import { createHash } from 'crypto';
import { readFileSync } from 'fs';
import { join } from 'path';

const BACKEND = 'https://homesherut-backend.fly.dev/api';
const BASE_URL = 'https://allsherut.com';

const esc = (s = '') => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

let heTranslations = null;
function serviceNameHe(serviceType) {
  try {
    if (!heTranslations) {
      heTranslations = JSON.parse(readFileSync(join(process.cwd(), 'src/locales/he/translation.json'), 'utf-8'));
    }
    return heTranslations[`services.${serviceType}`] || serviceType || '';
  } catch {
    return serviceType || '';
  }
}

async function fetchJson(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    return { status: r.status, body: r.ok ? await r.json() : null };
  } finally {
    clearTimeout(timer);
  }
}

// Description auto-générée à l'inscription ("ספק <clé> מקצועי") : à ignorer (cf. src/utils/autoDescription.js).
const AUTO_DESCRIPTION_RE = /^ספק\s+\S+\s+מקצועי$/;
const realDescription = (t) => { const v = String(t || '').trim(); return v && !AUTO_DESCRIPTION_RE.test(v) ? v : ''; };

function buildSeo(provider) {
  const city = provider.location?.city || provider.location_city || '';
  const service = serviceNameHe(provider.serviceType);
  const title = `${provider.name} - ${service}${city ? ` ב${city}` : ''} | AllSherut`;
  const description = (realDescription(provider.description) || `${provider.name} - ${service} מקצועי${city ? ` ב${city}` : ''} | AllSherut`)
    .replace(/\s+/g, ' ').trim().slice(0, 300);
  const image = provider.media?.profileImage || provider.profile_image || provider.media?.gallery?.[0] || '';
  const rating = provider.stats?.rating || provider.rating || {};
  const avg = rating.average, count = rating.count || 0;
  const url = `${BASE_URL}/provider/${provider.id}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'LocalBusiness',
        name: provider.name,
        description,
        url,
        ...(image && { image }),
        address: { '@type': 'PostalAddress', ...(city && { addressLocality: city }), addressCountry: 'IL' },
        ...(provider.workingAreas?.length > 0 && {
          areaServed: [...new Set(provider.workingAreas.map(a => a.city).filter(Boolean))].map(c => ({ '@type': 'City', name: c })),
        }),
        ...(avg && count >= 2 && {
          aggregateRating: { '@type': 'AggregateRating', ratingValue: String(avg), reviewCount: String(count), bestRating: '5', worstRating: '1' },
        }),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'AllSherut', item: `${BASE_URL}/` },
          { '@type': 'ListItem', position: 2, name: service, item: `${BASE_URL}/services/${String(provider.serviceType || '').replace(/_/g, '-')}` },
          { '@type': 'ListItem', position: 3, name: provider.name },
        ],
      },
    ],
  };

  const body = `<main class="provider-detail-page" style="max-width:720px;margin:0 auto;padding:24px">
    <h1>${esc(provider.name)}</h1>
    <p>${esc(service)}${city ? ` · ${esc(city)}` : ''}</p>
    ${avg && count >= 1 ? `<p>★ ${esc(avg)} (${count})</p>` : ''}
    ${realDescription(provider.description) ? `<p>${esc(realDescription(provider.description))}</p>` : ''}
  </main>`;

  // Aperçu WhatsApp / Facebook : image composée (api/og-provider.js). « v » change avec la photo, le nom ou la ville.
  const photo = provider.media?.profileImage || provider.profile_image || '';
  const version = createHash('md5').update(`${photo}|${provider.name}|${service}|${city}`).digest('hex').slice(0, 10);
  const shareImage = photo ? `${BASE_URL}/api/og-provider?id=${provider.id}&v=${version}` : '';

  return { title, description, shareImage, url, jsonLd, body };
}

function injectHead(html, seo) {
  let out = html;
  out = out.replace(/<title>[^<]*<\/title>/, `<title>${esc(seo.title)}</title>`);
  out = out.replace(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${esc(seo.description)}" />`);
  out = out.replace(/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${esc(seo.title)}" />`);
  out = out.replace(/<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${esc(seo.description)}" />`);
  out = out.replace(/<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${seo.url}" />`);
  out = out.replace(/<meta name="twitter:title" content="[^"]*" \/>/, `<meta name="twitter:title" content="${esc(seo.title)}" />`);
  out = out.replace(/<meta name="twitter:description" content="[^"]*" \/>/, `<meta name="twitter:description" content="${esc(seo.description)}" />`);
  if (seo.shareImage) {
    out = out.replace(/<meta property="og:image" content="[^"]*" \/>/, `<meta property="og:image" content="${esc(seo.shareImage)}" />`);
    out = out.replace(/<meta name="twitter:image" content="[^"]*" \/>/, `<meta name="twitter:image" content="${esc(seo.shareImage)}" />`);
  }
  const canonical = `<link rel="canonical" href="${seo.url}" />`;
  out = out.replace(/(<meta name="robots" content="index, follow" \/>)/, `$1\n    ${canonical}`);
  const ld = `<script type="application/ld+json">${JSON.stringify(seo.jsonLd).replace(/</g, '\\u003c')}</script>`;
  out = out.replace('</head>', `    ${ld}\n  </head>`);
  out = out.replace('<div id="root"></div>', `<div id="root">${seo.body}</div>`);
  return out;
}

export default async function handler(req, res) {
  const id = String(req.query.id || '').replace(/[^0-9]/g, '');
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'allsherut.com';
  let shell = '';
  try {
    const r = await fetch(`https://${host}/index.html`);
    shell = await r.text();
  } catch { /* géré plus bas */ }
  if (!shell.includes('<div id="root">')) {
    res.statusCode = 302;
    res.setHeader('Location', '/');
    return res.end();
  }

  let html = shell, status = 200;
  try {
    if (id) {
      const { status: s, body } = await fetchJson(`${BACKEND}/providers/${id}`);
      if (s === 404) {
        status = 404; // fiche inexistante / inactive : vrai 404 pour Google
        html = shell.replace(/<meta name="robots" content="index, follow" \/>/, '<meta name="robots" content="noindex, follow" />');
      } else if (body?.success && body.data) {
        html = injectHead(shell, buildSeo(body.data));
      }
    }
  } catch (e) {
    console.error('seo-provider:', e.message); // API KO : on sert la coquille SPA, sans casser la page
  }

  res.statusCode = status;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', status === 200 && html !== shell
    ? 'public, s-maxage=1800, stale-while-revalidate=86400'
    : 'public, s-maxage=60');
  res.end(html);
}
