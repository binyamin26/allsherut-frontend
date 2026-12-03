import { useEffect } from 'react';
import { useLanguage } from '../../../context/LanguageContext';
import { translateFromMultipleCategories } from '../../../utils/translationMapper';
import { MAX_CLEANING_PRIMARY, getCleaningPrimary } from '../../../utils/cleaningPrimary';
import './CleaningPrimarySelector.css';

const CATEGORIES = ['cleaningHome', 'cleaningOffice', 'cleaningSpecial', 'cleaningAdditional'];

// Choix des spécialités principales (3 max) parmi les prestations déjà cochées.
// serviceDetails : { cleaningTypes, cleaningPrimary } ; onChange(nouvelleListe).
const CleaningPrimarySelector = ({ serviceDetails, onChange }) => {
  const { t } = useLanguage();
  const types = Array.isArray(serviceDetails?.cleaningTypes) ? serviceDetails.cleaningTypes : [];
  const primary = getCleaningPrimary(serviceDetails);
  const stored = serviceDetails?.cleaningPrimary;
  const isStale = Array.isArray(stored) ? JSON.stringify(stored) !== JSON.stringify(primary) : (stored !== undefined && primary.length > 0);

  // Une prestation décochée ci-dessus ne peut plus être une spécialité : on nettoie la liste.
  useEffect(() => {
    if (isStale) onChange(primary);
  }, [isStale]); // eslint-disable-line react-hooks/exhaustive-deps

  if (types.length === 0) return null;

  const toggle = (value, checked) => {
    onChange(checked ? [...primary, value].slice(0, MAX_CLEANING_PRIMARY) : primary.filter(v => v !== value));
  };

  return (
    <div className="category-group text-cleaning-primary">
      <h5 className="category-title">{t('serviceForm.cleaning.primaryTitle')}</h5>
      <p className="text-cleaning-primary-hint">{t('serviceForm.cleaning.primaryHint')}</p>
      <div className="checkbox-group">
        {types.map(value => {
          const checked = primary.includes(value);
          const disabled = !checked && primary.length >= MAX_CLEANING_PRIMARY;
          return (
            <label key={value} className={`checkbox-item ${disabled ? 'is-disabled' : ''}`}>
              <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => toggle(value, e.target.checked)} />
              {translateFromMultipleCategories(value, CATEGORIES, t)}
            </label>
          );
        })}
      </div>
    </div>
  );
};

export default CleaningPrimarySelector;
