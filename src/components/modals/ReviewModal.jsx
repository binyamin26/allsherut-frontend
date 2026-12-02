import React, { useState } from 'react';
import { X, User, EyeOff, MessageCircle, Check, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

const ReviewModal = ({ isOpen, onClose, providerId, providerName, serviceType }) => {
  const { apiCall } = useAuth();
  const { t, direction } = useLanguage();
  
 // Pas de vérification email ni d'étape « nom » : on arrive directement sur les notes.
  const [step, setStep] = useState('review-form'); // 'review-form' | 'success'
  const [formData, setFormData] = useState({
    name: '',
    qualityRating: 0,
    priceRating: 0,
    availabilityRating: 0,
    professionalismRating: 0,
    comment: '',
    anonymous: false
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleClose = () => {
  const wasSuccess = step === 'success';

  setStep('review-form');
  setFormData({
    name: '',
    qualityRating: 0,
    priceRating: 0,
    availabilityRating: 0,
    professionalismRating: 0,
    comment: '',
    anonymous: false
  });
  setError('');
  onClose();
  
  if (wasSuccess) {
    window.location.reload();
  }
};

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (error) setError('');
  };

  const computedGlobal = (() => {
    const scores = [
      formData.qualityRating,
      formData.priceRating,
      formData.availabilityRating,
      formData.professionalismRating
    ].filter(n => n > 0);
    if (scores.length === 0) return null;
    const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
    return Number.isInteger(avg) ? avg.toString() : avg.toFixed(1);
  })();

  const handleSubmitReview = async () => {
    const { qualityRating, priceRating, availabilityRating, professionalismRating } = formData;
    if (!qualityRating && !priceRating && !availabilityRating && !professionalismRating) {
      setError(t('review.errors.ratingRequired'));
      return;
    }
    if (!formData.comment.trim()) {
      setError(t('review.errors.commentRequired'));
      return;
    }
    if (!formData.anonymous && !formData.name.trim()) {
      setError(t('review.errors.displayNameRequired'));
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await apiCall('/reviews/create', 'POST', {
        name: formData.anonymous ? 'Anonyme' : formData.name.trim(),
        providerId,
        serviceType,
        qualityRating: qualityRating || null,
        priceRating: priceRating || null,
        availabilityRating: availabilityRating || null,
        professionalismRating: professionalismRating || null,
        comment: formData.comment,
        displayNameOption: formData.anonymous ? 'anonymous' : 'full'
      });

 if (response.success) {
  setStep('success');
        // Optionally show success message or refresh provider data
      } else {
     setError(response.message || t('review.errors.createError'));
      }
  } catch (error) {
  // Extraire le message d'erreur spécifique
  const errorMessage = error?.response?.data?.message || 
                      error?.message || 
                      'שגיאה בחיבור לשרת';
  setError(errorMessage);
} finally {
      setLoading(false);
    }
  };

  const renderCategoryRating = (field, labelKey) => {
    const value = formData[field];
    return (
      <div className={`rv-card${value > 0 ? ' is-set' : ''}`}>
        <div className="rv-card-head">
          <span className="rv-text-label">{t(labelKey)}</span>
          <span className="rv-text-score" aria-live="polite">
            {value > 0 ? value : '–'}<small>/10</small>
          </span>
        </div>
        <div className="rv-track" role="radiogroup" aria-label={t(labelKey)}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={value === n}
              disabled={loading}
              className={`rv-cell text-rv-num${n <= value ? ' is-on' : ''}${value === n ? ' is-picked' : ''}`}
              onClick={() => handleInputChange(field, n)}
            >
              {n}
            </button>
          ))}
        </div>
      </div>
    );
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="review-modal">
        <div className="modal-header">
   <h2 className="modal-title">
  {step === 'review-form' && `${t('review.modal.titleRating')} ${providerName}`}
  {step === 'success' && t('review.modal.titleSuccess')}
</h2>
          <button className="modal-close-btn" onClick={handleClose}>
            <X size={20} />
          </button>
        </div>

        <div className="modal-content">
          {/* Formulaire d'avis */}
          {step === 'review-form' && (
            <div className="rv-form" dir={direction}>
              <p className="rv-intro"><span className="rv-text-intro">{t('review.form.rateDescription')}</span></p>

              <div className="rv-criteria">
                {renderCategoryRating('qualityRating',        'review.form.qualityRating')}
                {renderCategoryRating('priceRating',          'review.form.priceRating')}
                {renderCategoryRating('availabilityRating',   'review.form.availabilityRating')}
                {renderCategoryRating('professionalismRating','review.form.professionalismRating')}
              </div>

              {computedGlobal && (
                <div className="rv-global">
                  <span className="rv-text-global-label">{t('review.form.globalScore')}</span>
                  <span className="rv-text-global-num">{computedGlobal}<small>/10</small></span>
                </div>
              )}

              <div className="rv-field">
                <span className="rv-text-field-label">{t('review.form.detailedReview')}</span>
                <textarea
                  value={formData.comment}
                  onChange={(e) => handleInputChange('comment', e.target.value)}
                  placeholder={t('review.form.reviewPlaceholder')}
                  className="rv-textarea"
                  rows={4}
                  disabled={loading}
                />
              </div>

              <div className="rv-field">
                <span className="rv-text-field-label">{t('review.form.displayNameLabel')}</span>
                <div className="rv-switch" role="group" aria-label={t('review.form.displayNameLabel')}>
                  <button
                    type="button"
                    disabled={loading}
                    aria-pressed={!formData.anonymous}
                    className={`rv-switch-btn text-rv-switch${!formData.anonymous ? ' is-active' : ''}`}
                    onClick={() => handleInputChange('anonymous', false)}
                  >
                    <User size={16} /> {t('review.form.nameModeNamed')}
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    aria-pressed={formData.anonymous}
                    className={`rv-switch-btn text-rv-switch${formData.anonymous ? ' is-active' : ''}`}
                    onClick={() => handleInputChange('anonymous', true)}
                  >
                    <EyeOff size={16} /> {t('review.form.nameModeAnonymous')}
                  </button>
                </div>

                {formData.anonymous ? (
                  <div className="rv-anon-hint">
                    <EyeOff size={18} />
                    <span className="rv-text-hint">{t('review.form.anonymousHint')}</span>
                  </div>
                ) : (
                  <div className="rv-name-panel">
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => handleInputChange('name', e.target.value)}
                      placeholder={t('review.form.displayNamePlaceholder')}
                      className="rv-input"
                      disabled={loading}
                      maxLength={60}
                      autoComplete="off"
                    />
                  </div>
                )}
              </div>

              {error && (
                <div className="error-message">
                  <AlertCircle size={16} />
                  {error}
                </div>
              )}

              <button
                type="button"
                className="rv-submit text-rv-submit"
                onClick={handleSubmitReview}
                disabled={loading}
              >
                {loading ? t('review.form.saving') : t('review.form.publishReview')}
                <MessageCircle size={20} />
              </button>
            </div>
          )}
      
      {/* Step 4: Success */}
{step === 'success' && (
  <div className="success-step">
    <div className="success-box" style={{ flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: 'var(--space-8)' }}>
      <div style={{ 
        width: '80px', 
        height: '80px', 
        borderRadius: '50%', 
        background: 'linear-gradient(135deg, var(--accent-500) 0%, var(--accent-600) 100%)', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        marginBottom: 'var(--space-4)'
      }}>
        <Check size={40} color="white" />
      </div>
      <h3 style={{ 
        fontSize: 'var(--text-xl)', 
        fontWeight: '700', 
        color: 'var(--accent-700)',
        marginBottom: 'var(--space-3)'
      }}>
      {t('review.success.title')}
      </h3>
      <p style={{ 
        fontSize: 'var(--text-base)', 
        color: 'var(--neutral-600)',
        lineHeight: '1.6'
      }}>
       {t('review.success.message1')}
  <br />
  {t('review.success.message2')}
</p>
    </div>
    
    <button
      className="btn-primary btn-full"
      onClick={handleClose}
      style={{ marginTop: 'var(--space-6)' }}
    >
      {t('common.close')}
    </button>
  </div>
)}  </div>
      </div>
    </div>
  );
};

export default ReviewModal;