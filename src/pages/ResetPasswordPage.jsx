import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Lock, Eye, EyeOff, CheckCircle, AlertCircle, Loader, Home } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import apiService from '../services/api';

const ResetPasswordPage = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const { login } = useAuth();
  const { t } = useTranslation();

  // États du composant
  const [step, setStep] = useState('verifying'); // 'verifying', 'form', 'success', 'error'
  const [loading, setLoading] = useState(false);
  const [tokenValid, setTokenValid] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // États du formulaire
  const [formData, setFormData] = useState({
    newPassword: '',
    confirmPassword: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});

  // Vérifier token au montage
  useEffect(() => {
    verifyResetToken();
  }, [token]);

  const verifyResetToken = async () => {
    try {
      setStep('verifying');
      
      if (!token || token.length !== 64) {
        setError(t('resetPassword.invalidToken'));
        setStep('error');
        return;
      }

      const response = await fetch(`/api/auth/verify-reset-token/${token}`);
      const data = await response.json();

      if (data.success) {
        setTokenValid(true);
        setStep('form');
      } else {
        setError(data.message || t('resetPassword.expiredToken'));
        setStep('error');
      }

    } catch (error) {
      console.error('Token verification error:', error);
      setError(t('resetPassword.tokenCheckError'));
      setStep('error');
    }
  };

  // Validation simplifiée
  const validatePassword = (password) => {
    const errors = {};
    
    if (!password) {
      errors.newPassword = t('resetPassword.pwRequired');
    } else if (password.length < 6) {
      errors.newPassword = t('resetPassword.pwShort');
    }

    if (!formData.confirmPassword) {
      errors.confirmPassword = t('resetPassword.confirmRequired');
    } else if (password !== formData.confirmPassword) {
      errors.confirmPassword = t('resetPassword.mismatch');
    }

    return errors;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // Clear validation errors
    if (validationErrors[name]) {
      setValidationErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }

    // Validation temps réel pour confirm password
    if (name === 'confirmPassword' && formData.newPassword) {
      if (value !== formData.newPassword) {
        setValidationErrors(prev => ({
          ...prev,
          confirmPassword: t('resetPassword.mismatch')
        }));
      } else {
        setValidationErrors(prev => ({
          ...prev,
          confirmPassword: ''
        }));
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    const errors = validatePassword(formData.newPassword);
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          token: token,
          newPassword: formData.newPassword
        })
      });

      const data = await response.json();


if (data.success) {
  setSuccess(t('resetPassword.successTitle'));
  setStep('success');
  
  // Redirection simple après 3 secondes
  setTimeout(() => {
    navigate('/');
  }, 3000);
  
} else {
  setError(data.message || t('resetPassword.changeError'));
}

    } catch (error) {
      console.error('Reset password error:', error);
      setError(t('resetPassword.changeErrorRetry'));
    } finally {
      setLoading(false);
    }
  };

  // Render loading state
  if (step === 'verifying') {
    return (
      <div className="reset-password-page">
        <div className="container">
          <div className="reset-card">
            <div className="text-center">
              <Loader className="animate-spin mx-auto mb-4" size={48} />
              <h2>{t('resetPassword.verifying')}</h2>
              <p className="text-neutral-600">{t('resetPassword.verifyingSub')}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Render error state
  if (step === 'error') {
    return (
      <div className="reset-password-page">
        <div className="container">
          <div className="reset-card">
            <div className="text-center">
              <div className="error-icon">
                <AlertCircle size={64} />
              </div>
              <h2>{t('resetPassword.errTitle')}</h2>
              <p className="error-message">{error}</p>
              
              <div className="error-actions">
                <Link to="/" className="btn btn-secondary">
                  <Home size={18} />
                  {t('resetPassword.home')}
                </Link>
                <button 
                  onClick={() => navigate('/', { state: { showAuthModal: true } })}
                  className="btn btn-primary"
                >
                  {t('resetPassword.requestNew')}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Render success state
if (step === 'success') {
  return (
    <div className="reset-password-page">
      <div className="container">
        <div className="reset-card success-card">
          <div className="text-center">
            <div className="success-icon">
              <CheckCircle size={64} />
            </div>
            <h2>{t('resetPassword.successTitle')}</h2>
            <p className="success-message">
              {t('resetPassword.successText')}

            </p>
            
            <div className="success-actions">
              <button 
                onClick={() => navigate('/')}
                className="btn btn-primary"
              >
                <Home size={18} />
                {t('resetPassword.home')}
              </button>
              
              <p className="text-sm text-neutral-600 mt-4">
                {t('resetPassword.redirecting')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

  // Render form state
  return (
    <div className="reset-password-page">
      <div className="container">
        <div className="reset-card">
          <div className="reset-header">
            <div className="reset-icon">
              <Lock size={48} />
            </div>
            <h1>{t('resetPassword.title')}</h1>
            <p>{t('resetPassword.subtitle')}</p>
          </div>

          <form onSubmit={handleSubmit} className="reset-form">
            {error && (
              <div className="error-message global-error">
                <AlertCircle size={18} />
                {error}
              </div>
            )}

            {/* New Password Field */}
            <div className="input-group">
              <label className="form-label">{t('resetPassword.newPassword')}</label>
              <div className="input-wrapper">
                <Lock className="input-icon" size={20} />
                <input
                  type={showPassword ? "text" : "password"}
                  name="newPassword"
                  placeholder={t('resetPassword.newPasswordPh')}
                  value={formData.newPassword}
                  onChange={handleInputChange}
                  className={validationErrors.newPassword ? 'error' : ''}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="password-toggle"
                  aria-label={showPassword ? t('resetPassword.hide') : t('resetPassword.show')}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {validationErrors.newPassword && (
                <span className="error-text">{validationErrors.newPassword}</span>
              )}
            </div>

            {/* Confirm Password Field */}
            <div className="input-group">
              <label className="form-label">{t('resetPassword.confirm')}</label>
              <div className="input-wrapper">
                <Lock className="input-icon" size={20} />
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  name="confirmPassword"
                  placeholder={t('resetPassword.confirmPh')}
                  value={formData.confirmPassword}
                  onChange={handleInputChange}
                  className={validationErrors.confirmPassword ? 'error' : ''}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="password-toggle"
                  aria-label={showConfirmPassword ? t('resetPassword.hide') : t('resetPassword.show')}
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {validationErrors.confirmPassword && (
                <span className="error-text">{validationErrors.confirmPassword}</span>
              )}
            </div>

            {/* Submit Button */}
            <button 
              type="submit" 
              className="btn btn-primary btn-full"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader className="animate-spin" size={18} />
                  {t('resetPassword.submitting')}
                </>
              ) : (
                <>
                  <Lock size={18} />
                  {t('resetPassword.submit')}
                </>
              )}
            </button>

            {/* Back to Login */}
            <div className="form-footer">
              <p>
                {t('resetPassword.remembered')}{' '}
                <button 
                  type="button"
                  onClick={() => navigate('/', { state: { showAuthModal: true } })}
                  className="link-btn"
                >
                  {t('resetPassword.loginHere')}
                </button>
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ResetPasswordPage;