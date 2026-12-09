import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Loader } from 'lucide-react';
import apiService from '../services/api';

// Lien personnel reçu par mail / WhatsApp : connecte le prestataire et l'envoie sur son dashboard.
// Messages volontairement en hébreu + français (public des prestataires).
const MagicLoginPage = () => {
  const { token } = useParams();
  const [state, setState] = useState('loading'); // loading | expired | invalid

  useEffect(() => {
    let cancelled = false;
    apiService.request('/auth/magic-login', { method: 'POST', body: JSON.stringify({ token }) }).then((res) => {
      if (cancelled) return;
      if (res.success && res.data?.token) {
        localStorage.setItem('homesherut_token', res.data.token);
        // rechargement complet : le token ne reste pas dans l'historique et AuthContext relit la session
        window.location.replace('/dashboard');
      } else {
        setState(res.code === 'expired' ? 'expired' : 'invalid');
      }
    });
    return () => { cancelled = true; };
  }, [token]);

  return (
    <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, textAlign: 'center' }}>
      <Helmet><meta name="robots" content="noindex,nofollow" /><meta name="referrer" content="no-referrer" /></Helmet>
      {state === 'loading' ? (
        <div className="text-magic-msg"><Loader className="spin" size={28} /><p>מתחבר לאזור האישי… / Connexion à votre espace…</p></div>
      ) : (
        <div className="text-magic-msg" style={{ maxWidth: 420 }}>
          <h2>{state === 'expired' ? 'הקישור פג תוקף' : 'הקישור אינו תקין'}</h2>
          <p>{state === 'expired' ? 'Ce lien a expiré (validité 7 jours).' : 'Ce lien n’est pas valide.'}</p>
          <p>התחברו עם האימייל והסיסמה שלכם / Connectez-vous avec votre e-mail et mot de passe.</p>
          <Link to="/">allsherut.com</Link>
        </div>
      )}
    </div>
  );
};

export default MagicLoginPage;
