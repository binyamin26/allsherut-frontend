import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Send, 
  CheckCircle, 
  AlertCircle,
  MessageCircle,
  User,
  Smartphone,
  X,
  Mail,
  ChevronDown,
  Loader2
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import SEO from '../components/common/SEO';
import CustomDropdown from '../components/common/CustomDropdown';
import Reveal from '../components/common/Reveal';
import '../styles/pages/guide-shared.css';
import '../styles/pages/contact-page.css';

const FAQ = ['provider', 'advantages', 'howItWorks', 'security'];

const ContactPage = () => {
  const navigate = useNavigate();
  const { t, direction } = useLanguage();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: ''
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [errors, setErrors] = useState({});
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  // Raisons de contact avec traductions
  const contactReasons = [
    t('contact.reasons.general'),
    t('contact.reasons.technical'),
    t('contact.reasons.provider'),
    t('contact.reasons.payment'),
    t('contact.reasons.report'),
    t('contact.reasons.suggestion'),
    t('contact.reasons.other')
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors({
        ...errors,
        [name]: ''
      });
    }
    
    // Clear global message
    if (message.text) {
      setMessage({ type: '', text: '' });
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.name.trim()) {
      newErrors.name = t('contact.errors.nameRequired');
    }
    
    if (!formData.email.trim()) {
      newErrors.email = t('contact.errors.emailRequired');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = t('contact.errors.emailInvalid');
    }
    
    if (!formData.subject.trim()) {
      newErrors.subject = t('contact.errors.subjectRequired');
    }
    
    if (!formData.message.trim()) {
      newErrors.message = t('contact.errors.messageRequired');
    }
    
    if (formData.phone && !/^05\d{8}$/.test(formData.phone.replace(/[\s-]/g, ''))) {
      newErrors.phone = t('contact.errors.phoneInvalid');
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const showSuccessAndRedirect = () => {
    setShowSuccessModal(true);
    setTimeout(() => {
      navigate('/');
    }, 8000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
     const response = await fetch(`${import.meta.env.VITE_API_URL}/contact`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
      });


      if (response.ok) {
        setFormData({ name: '', email: '', phone: '', subject: '', message: '' });
        showSuccessAndRedirect();
      } else {
        setMessage({
          type: 'error',
          text: response.status >= 500
            ? t('contact.errors.sendError')
            : t('contact.errors.sendError')
        });
      }
    } catch {
      setMessage({
        type: 'error',
        text: t('contact.errors.connectionError')
      });
    } finally {
      setLoading(false);
    }
  };

  const field = (name, label, Icon, type = 'text') => (
    <div className="ct-field">
      <label htmlFor={`ct-${name}`}>{label}</label>
      <div className="ct-input-wrap">
        <Icon size={18} />
        <input
          id={`ct-${name}`}
          type={type}
          name={name}
          value={formData[name]}
          onChange={handleChange}
          placeholder={t(`contact.form.${name}Placeholder`)}
          className={errors[name] ? 'invalid' : ''}
          style={{ direction }}
          disabled={loading}
        />
      </div>
      {errors[name] && <span className="ct-error">{errors[name]}</span>}
    </div>
  );

  return (
    <div className="guide-page ct-page" dir={direction}>
      <SEO title={`${t('contact.hero.title')} ${t('contact.hero.titleAccent')}`} description={t('contact.hero.description')} canonicalPath="/contact" sameUrlForAllLangs />

      <section className="guide-hero">
        <div className="guide-wrap">
          <Reveal as="h1" onLoad delay={0} className="guide-title">{t('contact.hero.title')} {t('contact.hero.titleAccent')}</Reveal>
          <Reveal as="p" onLoad delay={100} className="guide-sub">{t('contact.hero.description')}<br />{t('contact.hero.availability')}</Reveal>
        </div>
      </section>

      <div className="guide-wrap">
        <Reveal as="div" onLoad delay={180} className="ct-card">
          <div className="ct-head">
            <div className="ct-head-icon"><MessageCircle size={28} /></div>
            <h2>{t('contact.form.title')}</h2>
            <p>{t('contact.form.subtitle')}</p>
          </div>

          {message.text && (
            <div className={`ct-alert ${message.type}`} role="alert">
              <AlertCircle size={20} />
              <span>{message.text}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="ct-row">
              {field('name', `${t('contact.form.name')} *`, User)}
              {field('email', `${t('contact.form.email')} *`, Mail, 'email')}
            </div>
            <div className="ct-row">
              {field('phone', t('contact.form.phone'), Smartphone, 'tel')}
              <div className="ct-field">
                <label>{t('contact.form.subject')} *</label>
                <CustomDropdown
                  name="subject"
                  options={contactReasons}
                  value={formData.subject}
                  onChange={handleChange}
                  placeholder={t('contact.form.subjectPlaceholder')}
                  disabled={loading}
                  error={errors.subject}
                  searchable={false}
                />
                {errors.subject && <span className="ct-error">{errors.subject}</span>}
              </div>
            </div>
            <div className="ct-field">
              <label htmlFor="ct-message">{t('contact.form.message')} *</label>
              <textarea
                id="ct-message"
                name="message"
                value={formData.message}
                onChange={handleChange}
                placeholder={t('contact.form.messagePlaceholder')}
                rows={6}
                className={errors.message ? 'invalid' : ''}
                style={{ direction }}
                disabled={loading}
              />
              {errors.message && <span className="ct-error">{errors.message}</span>}
            </div>
            <button type="submit" className="guide-btn primary ct-submit" disabled={loading}>
              {loading ? <Loader2 size={20} className="ct-spin" /> : <Send size={20} />}
              {loading ? t('contact.form.sending') : t('contact.form.send')}
            </button>
          </form>
        </Reveal>

        <section className="ct-faq">
          <Reveal as="div" className="ct-head">
            <h2>{t('contact.faq.title')} {t('contact.faq.titleAccent')}</h2>
            <p>{t('contact.faq.subtitle')}</p>
          </Reveal>
          {FAQ.map((key) => (
            <details key={key} className="ct-faq-item">
              <summary>{t(`contact.faq.${key}.question`)}<ChevronDown size={20} /></summary>
              <p>{t(`contact.faq.${key}.answer`)}</p>
            </details>
          ))}
        </section>
      </div>

      {showSuccessModal && (
        <div className="ct-overlay">
          <div className="ct-modal" role="dialog" aria-modal="true">
            <button type="button" className="ct-close" onClick={() => navigate('/')} aria-label="close"><X size={20} /></button>
            <div className="ct-head-icon"><CheckCircle size={32} /></div>
            <h3>{t('contact.success.title')}</h3>
            <p>{t('contact.success.message')}</p>
            <p className="ct-muted">{t('contact.success.redirect')}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default ContactPage;
