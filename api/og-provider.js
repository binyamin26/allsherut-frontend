// Image de partage (WhatsApp, Facebook) d'une fiche prestataire : /api/og-provider?id=123
// Fond fixe (api/_assets/og-provider-bg.png) + photo ronde, nom, métier et ville du prestataire.
// Sans photo ou en cas d'erreur : redirection vers la bannière du site.
import { join } from 'path';
import { readFileSync } from 'fs';

const ASSETS = join(process.cwd(), 'api/_assets');
// À définir AVANT le chargement de sharp : sans configuration, l'hébergeur n'a aucune police.
process.env.FONTCONFIG_PATH = ASSETS;

const BACKEND = 'https://homesherut-backend.fly.dev/api';
const FALLBACK = '/images/og-image.jpg';
const PHOTO = { left: 716, top: 190, size: 366 };
const TEXT_RIGHT = 640;
const TEXT_WIDTH = 580;

let heTranslations = null;
const serviceNameHe = (type) => {
  try {
    heTranslations ||= JSON.parse(readFileSync(join(process.cwd(), 'src/locales/he/translation.json'), 'utf-8'));
    return heTranslations[`services.${type}`] || '';
  } catch {
    return '';
  }
};

const escMarkup = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function get(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r;
}

async function renderText(sharp, text, { size, color, bold, maxWidth = TEXT_WIDTH }) {
  const image = sharp({
    text: {
      text: `<span foreground="${color}">${escMarkup(text)}</span>`,
      font: `Heebo ${bold ? 'Bold ' : ''}${size}`,
      fontfile: join(ASSETS, bold ? 'Heebo-Bold.ttf' : 'Heebo-Regular.ttf'),
      dpi: 72,
      rgba: true,
    },
  });
  let { data, info } = await image.png().toBuffer({ resolveWithObject: true });
  if (info.width > maxWidth) {
    ({ data, info } = await sharp(data).resize({ width: maxWidth }).png().toBuffer({ resolveWithObject: true }));
  }
  return { data, width: info.width, height: info.height };
}

export async function buildCard({ name, service, city, photo }) {
  const { default: sharp } = await import('sharp');
  const { size } = PHOTO;
  const circle = Buffer.from(`<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}"/></svg>`);
  const round = await sharp(photo).rotate()
    .resize(size, size, { fit: 'cover', position: sharp.strategy.attention })
    .composite([{ input: circle, blend: 'dest-in' }])
    .png().toBuffer();

  const layers = [{ input: round, left: PHOTO.left, top: PHOTO.top }];
  const place = (t, right, centerY) => layers.push({ input: t.data, left: Math.round(right - t.width), top: Math.round(centerY - t.height / 2) });

  place(await renderText(sharp, name, { size: 66, color: '#0a1f5c', bold: true }), TEXT_RIGHT, 250);

  if (service) {
    const job = await renderText(sharp, service, { size: 38, color: '#ffffff', bold: true, maxWidth: TEXT_WIDTH - 76 });
    const w = job.width + 76;
    layers.push({
      input: Buffer.from(`<svg width="${w}" height="66"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0a2a78"/><stop offset="1" stop-color="#1a6cf0"/></linearGradient></defs><rect width="${w}" height="66" rx="33" fill="url(#g)"/></svg>`),
      left: TEXT_RIGHT - w,
      top: 306,
    });
    place(job, TEXT_RIGHT - 38, 339);
  }

  if (city) {
    const label = await renderText(sharp, city, { size: 30, color: '#3c5590', bold: true, maxWidth: TEXT_WIDTH - 40 });
    layers.push({
      input: Buffer.from('<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#1a6cf0" stroke-width="2.2"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>'),
      left: TEXT_RIGHT - 28,
      top: 396,
    });
    place(label, TEXT_RIGHT - 38, 411);
  }

  return sharp(join(ASSETS, 'og-provider-bg.png')).composite(layers).jpeg({ quality: 86 }).toBuffer();
}

export default async function handler(req, res) {
  try {
    const id = String(req.query.id || '').replace(/[^0-9]/g, '');
    const { data: provider } = await (await get(`${BACKEND}/providers/${id}`)).json();
    const photoUrl = provider.media?.profileImage || provider.profile_image;
    if (!/^https:\/\//.test(photoUrl || '')) throw new Error('pas de photo');
    const photo = Buffer.from(await (await get(photoUrl)).arrayBuffer());
    const image = await buildCard({
      name: provider.name,
      service: serviceNameHe(provider.serviceType),
      city: provider.location?.city || provider.location_city || '',
      photo,
    });
    res.statusCode = 200;
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
    res.end(image);
  } catch (e) {
    console.error('og-provider:', e.message);
    res.statusCode = 302;
    res.setHeader('Location', FALLBACK);
    res.setHeader('Cache-Control', 'public, s-maxage=60');
    res.end();
  }
}
