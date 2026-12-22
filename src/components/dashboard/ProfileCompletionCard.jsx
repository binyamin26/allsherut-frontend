import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronDown } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

// Services pour lesquels la galerie n'est pas requise (doit rester aligné avec
// GALLERY_OPTIONAL_SERVICES dans backend/utils/profileCompleteness.js).
export const GALLERY_OPTIONAL_SERVICES = ['babysitting', 'property_management', 'doula', 'tutoring', 'art_therapy', 'eldercare', 'kinesiology', 'accountant', 'osteopath', 'acupuncture', 'massage'];

const REQUIRED = 5; // clients de référence et avis vérifiés nécessaires
const RING = 2 * Math.PI * 34;

// Suivi vers la mise en ligne. Le mot « complet » n'apparaît jamais tant que la fiche n'est pas visible.
const ProfileCompletionCard = ({ completed, reviewsCount, refsCount, isPublished, galleryLabel, experienceLabel, galleryRequired = true, pricingRequired = false, onAddPricing, refsForm }) => {
  const { t, currentLanguage } = useLanguage();
  const Arrow = currentLanguage === 'he' ? ArrowLeft : ArrowRight;
  const [editRefs, setEditRefs] = useState(false);

  const items = [
    { key: 'photo', label: t('dashboard.profileCompletion.itemPhoto') },
    ...(galleryRequired ? [{ key: 'gallery', label: galleryLabel || t('dashboard.profileCompletion.itemGallery') }] : []),
    { key: 'experience', label: experienceLabel || t('dashboard.profileCompletion.itemExperience') },
    { key: 'description', label: t('dashboard.profileCompletion.itemDescription') },
    { key: 'languages', label: t('dashboard.profileCompletion.itemLanguages') },
    ...(pricingRequired ? [{ key: 'pricing', label: t('dashboard.profileCompletion.itemPricing') }] : [])
  ];

  const itemsDone = items.filter(i => completed[i.key]).length;
  const reviews = Math.min(reviewsCount, REQUIRED);
  const refs = reviews >= REQUIRED ? REQUIRED : Math.min(refsCount, REQUIRED);

  if (isPublished) {
    return (
      <section className="pp-card pp-live">
        <span className="pp-live-mark"><Check size={22} strokeWidth={2.4} /></span>
        <div>
          <h3 className="pp-title">{t('dashboard.progress.liveTitle')}</h3>
          <p className="pp-sub">{t('dashboard.progress.liveText')}</p>
        </div>
      </section>
    );
  }

  const steps = [
    { key: 'profile', done: itemsDone === items.length, count: itemsDone, total: items.length },
    { key: 'refs', done: refs === REQUIRED, count: refs, total: REQUIRED },
    { key: 'reviews', done: reviews === REQUIRED, count: reviews, total: REQUIRED }
  ];
  const current = steps.findIndex(s => !s.done);
  const waiting = steps[0].done && steps[1].done;
  // Chaque élément de la fiche vaut 1 ; les références et les avis comptent chacun au prorata.
  const percent = Math.floor(((itemsDone + refs / REQUIRED + reviews / REQUIRED) / (items.length + 2)) * 100);

  return (
    <section className="pp-card">
      <div className="pp-head">
        <div className="pp-ring" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
          <svg viewBox="0 0 80 80">
            <circle cx="40" cy="40" r="34" className="pp-ring-track" />
            <circle cx="40" cy="40" r="34" className="pp-ring-fill" strokeDasharray={RING} strokeDashoffset={RING * (1 - percent / 100)} />
          </svg>
          <span>{percent}%</span>
        </div>
        <div>
          <span className="pp-status"><i />{t('dashboard.progress.hidden')}</span>
          <h3 className="pp-title">{t(waiting ? 'dashboard.progress.waitingTitle' : 'dashboard.progress.todoTitle')}</h3>
          <p className="pp-sub">{t(waiting ? 'dashboard.progress.waitingText' : 'dashboard.progress.todoText')}</p>
        </div>
      </div>

      <ol className="pp-steps">
        {steps.map((step, index) => (
          <li key={step.key} className={`pp-step${step.done ? ' is-done' : ''}${index === current ? ' is-current' : ''}`}>
            <span className="pp-node">{step.done ? <Check size={15} strokeWidth={3} /> : index + 1}</span>
            <div className="pp-body">
              <div className="pp-row">
                <h4>{t(`dashboard.progress.${step.key}Title`)}</h4>
                <span className="pp-count" dir="ltr">{step.count} / {step.total}</span>
              </div>

              {step.key === 'profile' && !step.done && (
                <ul className="pp-chips">
                  {items.map(i => (
                    <li key={i.key} className={completed[i.key] ? 'ok' : ''}>
                      {completed[i.key] && <Check size={13} strokeWidth={3} />}{i.label}
                    </li>
                  ))}
                </ul>
              )}
              {step.key === 'profile' && pricingRequired && !completed.pricing && (
                <button type="button" className="pp-action" onClick={onAddPricing}>
                  {t('dashboard.pricingPopup.cta')}<Arrow size={15} />
                </button>
              )}
              {step.key === 'refs' && refsCount >= REQUIRED && <p className="pp-hint">{t('dashboard.refs.complete')}</p>}
              {step.key === 'refs' && step.done && (
                <button type="button" className={`pp-toggle${editRefs ? ' is-open' : ''}`} aria-expanded={editRefs} onClick={() => setEditRefs(v => !v)}>
                  {t('dashboard.progress.refsEdit')}<ChevronDown size={15} />
                </button>
              )}
              {/* Toujours monté : c'est ce formulaire qui charge le nombre de références */}
              {step.key === 'refs' && <div hidden={step.done && !editRefs}>{refsForm}</div>}
              {step.key === 'reviews' && !step.done && <p className="pp-hint">{t('dashboard.progress.reviewsHint')}</p>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
};

export default ProfileCompletionCard;
