import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  CheckCircle2, ChevronDown, Send, MapPin, ShieldCheck, Star, BadgeCheck, MessageCircle, Languages, Loader2,
  Camera, Image as ImageIcon, FileText, Tag,
} from 'lucide-react';
import AuthModal from '../components/auth/AuthModal';
import NotFoundPage from './NotFoundPage';
import SEO from '../components/common/SEO';
import Reveal from '../components/common/Reveal';
import ServiceCombobox from '../components/common/ServiceCombobox';
import { useLanguage } from '../context/LanguageContext';
import { SUPPORTED_LANGS } from '../utils/langUtils';
import { CATEGORY_DEFINITIONS, HIDDEN_SERVICE_IDS } from '../data/categories';
import '../styles/pages/provider-join.css';

const API_BASE = import.meta.env.VITE_API_URL || '/api';
const WHY_ICONS = [MapPin, ShieldCheck, Star, BadgeCheck, MessageCircle, Languages];
const VIS_ICONS = [Camera, ImageIcon, FileText, Tag, BadgeCheck];
const STEPS = [1, 2, 3, 4];
const FAQ = [1, 2, 3];
const PHONE_RE = /^(\+972|0)5\d{8}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Page d'accueil prestataires : /join (hébreu), /en/join, /fr/join, /ru/join.
// Formulaire court dès le premier écran (nom, téléphone, email, domaine) : aucun compte n'est créé,
// le backend envoie seulement un email à l'admin (POST /api/provider-leads).
const ProviderJoinPage = () => {
  const { lang } = useParams();
  const { t, language, currentLanguage, changeLanguage } = useLanguage();
  const [form, setForm] = useState({ name: '', phone: '', email: '', serviceType: '', website: '' });
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [lead, setLead] = useState(null); // coordonnées envoyées (étape 1 faite)
  const [showRegister, setShowRegister] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);
  const [showLogin, setShowLogin] = useState(false);
  const validLang = !lang || (SUPPORTED_LANGS.includes(lang) && lang !== 'he');

  useEffect(() => {
    if (lang && validLang && lang !== currentLanguage) changeLanguage(lang);
  }, [lang]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!validLang) return <NotFoundPage />;

  const categories = CATEGORY_DEFINITIONS
    .filter(c => !c.hidden)
    .map(c => ({
      id: c.id,
      title: c.names[language] || c.names.he,
      image: c.image,
      items: c.serviceIds.filter(id => !HIDDEN_SERVICE_IDS.includes(id)),
    }))
    .filter(c => c.items.length > 0);

  // Titre en deux phrases : la dernière est mise en dégradé de marque, comme sur l'accueil
  const heroMatch = t('join.hero.title').match(/^(.*?[.!?])\s+(.*)$/);
  const heroTitle = heroMatch ? { main: heroMatch[1], accent: heroMatch[2] } : { main: t('join.hero.title'), accent: '' };

  const setField = (key) => (e) => {
    setForm(prev => ({ ...prev, [key]: e.target.value }));
    if (errors[key]) setErrors(prev => ({ ...prev, [key]: '' }));
  };

  const validate = () => {
    const next = {};
    if (form.name.trim().length < 2) next.name = t('join.form.err.name');
    if (!PHONE_RE.test(form.phone.replace(/[\s\-().]/g, ''))) next.phone = t('join.form.err.phone');
    if (!EMAIL_RE.test(form.email.trim())) next.email = t('join.form.err.email');
    if (!form.serviceType) next.serviceType = t('join.form.err.service');
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (sending || !validate()) return;
    setSending(true);
    const cleanPhone = form.phone.replace(/[\s\-().]/g, '');
    try {
      const res = await fetch(`${API_BASE}/provider-leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          phone: cleanPhone,
          email: form.email.trim(),
          serviceType: form.serviceType,
          serviceLabel: t(`services.${form.serviceType}`),
          language: currentLanguage,
          website: form.website,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error('lead failed');
    } catch {
      // L'envoi du mail à l'admin ne doit jamais bloquer le visiteur : on continue vers l'étape 2
      // (la création du compte déclenche de toute façon la notification habituelle).
    } finally {
      setSending(false);
    }
    setLead({ name: form.name.trim(), email: form.email.trim(), phone: cleanPhone, serviceType: form.serviceType });
    setShowRegister(true);
  };

  const goToForm = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => document.getElementById('pj-name')?.focus({ preventScroll: true }), 500);
  };

  const field = (id, key, type, autoComplete, extra = {}) => (
    <div className="pj-field">
      <label htmlFor={id}>{t(`join.form.${key === 'serviceType' ? 'service' : key}`)}</label>
      <input
        id={id}
        type={type}
        value={form[key]}
        onChange={setField(key)}
        autoComplete={autoComplete}
        className={errors[key] ? 'pj-invalid' : ''}
        {...extra}
      />
      {errors[key] && <span className="pj-error">{errors[key]}</span>}
    </div>
  );

  return (
    <div className="provider-join-page" dir={language === 'he' ? 'rtl' : 'ltr'}>
      <SEO title={t('join.seo.title')} description={t('join.seo.desc')} canonicalPath="/join" />

      {/* ===== HERO + FORMULAIRE ===== */}
      <section className="pj-hero">
        <div className="pj-container pj-hero-grid">
          <div className="pj-hero-text">
            <Reveal as="span" onLoad className="pj-badge">{t('join.badge')}</Reveal>
            <Reveal as="h1" onLoad delay={80}>
              {heroTitle.main}{heroTitle.accent && <> <span className="gradient-text">{heroTitle.accent}</span></>}
            </Reveal>
            <Reveal as="p" onLoad delay={160} className="pj-hero-sub">{t('join.hero.subtitle')}</Reveal>
            <Reveal as="ul" onLoad delay={240} className="pj-hero-list">
              {['b1', 'b2', 'b3'].map(k => (
                <li key={k}><CheckCircle2 size={22} />{t(`join.hero.${k}`)}</li>
              ))}
            </Reveal>
          </div>

          <Reveal onLoad delay={200} className="pj-card">
            {lead ? (
              <div className="pj-thanks">
                <span className="pj-thanks-icon"><CheckCircle2 size={40} /></span>
                <h2>{t('join.thanks.title')}</h2>
                <p>{t('join.thanks.text')}</p>
                <button type="button" className="pj-btn pj-thanks-btn" onClick={() => setShowRegister(true)}>
                  {t('join.thanks.cta')}
                </button>
              </div>
            ) : (
              <form onSubmit={submit} noValidate>
                <h2>{t('join.form.title')}</h2>
                <p className="pj-card-sub">{t('join.form.subtitle')}</p>

                {field('pj-name', 'name', 'text', 'name')}
                {field('pj-phone', 'phone', 'tel', 'tel', { dir: 'ltr', inputMode: 'tel', placeholder: '050-1234567' })}
                {field('pj-email', 'email', 'email', 'email', { dir: 'ltr', placeholder: 'name@email.com' })}

                <div className="pj-field">
                  <label htmlFor="pj-service">{t('join.form.service')}</label>
                  <ServiceCombobox
                    id="pj-service"
                    groups={categories}
                    value={form.serviceType}
                    onChange={setField('serviceType')}
                    getLabel={(key) => t(`services.${key}`)}
                    placeholder={t('auth.searchServicePlaceholder')}
                    error={!!errors.serviceType}
                  />
                  {errors.serviceType && <span className="pj-error">{errors.serviceType}</span>}
                </div>

                {/* Champ piège pour les robots (invisible pour les humains) */}
                <input
                  type="text"
                  name="website"
                  value={form.website}
                  onChange={setField('website')}
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  className="pj-hp"
                />


                <button type="submit" className="pj-btn" disabled={sending}>
                  {sending ? <Loader2 size={20} className="pj-spin" /> : <Send size={20} className="pj-btn-arrow" />}
                  {sending ? t('join.form.sending') : t('join.form.submit')}
                </button>
                <p className="pj-note">{t('join.form.note')}</p>
                <button type="button" className="pj-link" onClick={() => setShowLogin(true)}>
                  {t('join.form.haveAccount')} {t('auth.login')}
                </button>
              </form>
            )}
          </Reveal>
        </div>
      </section>

      {/* ===== POURQUOI ===== */}
      <section className="pj-section">
        <div className="pj-container">
          <Reveal as="h2" className="pj-title">{t('join.why.title')}</Reveal>
          <p className="pj-lead">{t('join.why.subtitle')}</p>
          <div className="pj-why">
            {WHY_ICONS.map((Icon, i) => (
              <Reveal key={i} as="article" delay={(i % 3) * 80} className="pj-why-card">
                <span className="pj-why-icon"><Icon size={26} /></span>
                <h3>{t(`join.why.${i + 1}.title`)}</h3>
                <p>{t(`join.why.${i + 1}.text`)}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ===== POUR ETRE VISIBLE ===== */}
      <section className="pj-section pj-section-alt">
        <div className="pj-container">
          <Reveal as="h2" className="pj-title">{t('join.vis.title')}</Reveal>
          <p className="pj-lead">{t('join.vis.subtitle')}</p>
          <div className="pj-vis">
            {VIS_ICONS.map((Icon, i) => (
              <Reveal key={i} as="div" delay={i * 60} className="pj-vis-item">
                <span className="pj-vis-icon"><Icon size={22} /></span>
                <div>
                  <h3>{t(`join.vis.${i + 1}.title`)}</h3>
                  <p>{t(`join.vis.${i + 1}.text`)}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <p className="pj-vis-note">{t('join.vis.note')}</p>
        </div>
      </section>

      {/* ===== CONFIANCE ===== */}
      <section className="pj-trust">
        <div className="pj-container pj-narrow">
          <Reveal as="h2">{t('join.trust.title')}</Reveal>
          <Reveal as="p" delay={100}>{t('join.trust.text')}</Reveal>
        </div>
      </section>

      {/* ===== ETAPES ===== */}
      <section className="pj-section">
        <div className="pj-container">
          <Reveal as="h2" className="pj-title">{t('join.how.title')}</Reveal>
          <div className="pj-steps">
            {STEPS.map(n => (
              <Reveal key={n} as="div" delay={n * 80} className="pj-step">
                <span className="pj-step-num">{n}</span>
                <h3>{t(`join.how.${n}.title`)}</h3>
                <p>{t(`join.how.${n}.text`)}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ===== METIERS ===== */}
      <section className="pj-section">
        <div className="pj-container">
          <Reveal as="h2" className="pj-title">{t('join.jobs.title')}</Reveal>
          <p className="pj-lead">{t('join.jobs.subtitle')}</p>
          <div className="pj-jobs">
            {categories.map(cat => (
              <div key={cat.id} className="pj-job">
                {cat.image && <div className="pj-job-img" style={{ backgroundImage: `url("${cat.image}")` }} role="img" aria-label={cat.title} />}
                <div className="pj-job-body">
                  <h3>{cat.title}</h3>
                  <p>{cat.items.slice(0, 4).map(id => t(`services.${id}`)).join(' · ')}{cat.items.length > 4 ? ' …' : ''}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== FAQ ===== */}
      <section className="pj-section">
        <div className="pj-container pj-narrow">
          <Reveal as="h2" className="pj-title">{t('join.faq.title')}</Reveal>
          {FAQ.map((n, i) => (
            <div key={n} className={`pj-faq${openFaq === i ? ' open' : ''}`}>
              <button type="button" className="pj-faq-q" aria-expanded={openFaq === i} onClick={() => setOpenFaq(openFaq === i ? -1 : i)}>
                <span>{t(`join.faq.q${n}`)}</span>
                <ChevronDown size={20} className="pj-faq-chevron" />
              </button>
              {openFaq === i && <p className="pj-faq-a">{t(`join.faq.a${n}`)}</p>}
            </div>
          ))}
        </div>
      </section>

      {/* ===== APPEL FINAL ===== */}
      <section className="pj-final">
        <div className="pj-container pj-center">
          <h2>{t('join.final.title')}</h2>
          <p>{t('join.final.text')}</p>
          <button type="button" className="pj-btn pj-btn-light" onClick={goToForm}>
            {t('join.final.cta')}
          </button>
        </div>
      </section>

      <AuthModal isOpen={showLogin} onClose={() => setShowLogin(false)} initialMode="login" />
      <AuthModal isOpen={showRegister} onClose={() => setShowRegister(false)} initialMode="register" initialLead={lead} />
    </div>
  );
};

export default ProviderJoinPage;
