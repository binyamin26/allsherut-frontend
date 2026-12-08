import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import HomePage from './HomePage';
import AuthModal from '../components/auth/AuthModal';
import NotFoundPage from './NotFoundPage';
import { useLanguage } from '../context/LanguageContext';
import { SUPPORTED_LANGS } from '../utils/langUtils';

// Lien direct d'inscription : /register (hébreu), /en/register, /fr/register, /ru/register.
// Affiche l'accueil avec la fenêtre d'inscription déjà ouverte. Fermer la fenêtre renvoie vers l'accueil de la même langue.
const RegisterPage = () => {
  const navigate = useNavigate();
  const { lang } = useParams();
  const { changeLanguage, currentLanguage } = useLanguage();
  const validLang = !lang || (SUPPORTED_LANGS.includes(lang) && lang !== 'he');

  useEffect(() => {
    if (lang && validLang && lang !== currentLanguage) changeLanguage(lang);
  }, [lang]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!validLang) return <NotFoundPage />;
  return (
    <>
      <HomePage />
      <AuthModal isOpen onClose={() => navigate(lang ? `/${lang}` : '/')} initialMode="register" />
    </>
  );
};

export default RegisterPage;
