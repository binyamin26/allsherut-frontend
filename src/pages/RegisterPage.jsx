import { useNavigate } from 'react-router-dom';
import HomePage from './HomePage';
import AuthModal from '../components/auth/AuthModal';

// Lien direct d'inscription (/register) : affiche l'accueil avec la fenêtre d'inscription déjà ouverte.
// Fermer la fenêtre renvoie vers l'accueil.
const RegisterPage = () => {
  const navigate = useNavigate();
  return (
    <>
      <HomePage />
      <AuthModal isOpen onClose={() => navigate('/')} initialMode="register" />
    </>
  );
};

export default RegisterPage;
