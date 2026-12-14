import { useEffect, useRef } from 'react';
import { useLanguage } from '../context/LanguageContext';

// Quand la fenêtre d'inscription s'ouvre par-dessus une page, l'URL devient
// /register, /fr/register, /en/register ou /ru/register (lien partageable, mesurable).
// Fermer la fenêtre ou "retour" restaure l'URL de la page d'origine, sans la quitter.
// Si on est déjà sur une URL /register (RegisterPage), on ne touche à rien.
const MARKER = 'registerModal';

export default function useRegisterModalUrl(isOpen, mode, onClose) {
  const { currentLanguage } = useLanguage();
  const pushed = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const wantsRegisterUrl = isOpen && mode === 'register';

  useEffect(() => {
    if (wantsRegisterUrl) {
      if (/\/register\/?$/.test(window.location.pathname)) return undefined;
      const lang = currentLanguage && currentLanguage !== 'he' ? `/${currentLanguage}` : '';
      window.history.pushState({ [MARKER]: true }, '', `${lang}/register`);
      pushed.current = true;

      const onPop = () => {
        if (!pushed.current) return;
        pushed.current = false;
        onCloseRef.current?.();
      };
      window.addEventListener('popstate', onPop);
      return () => window.removeEventListener('popstate', onPop);
    }

    // Fenêtre fermée (croix, clic extérieur…) : on retire l'entrée d'historique ajoutée.
    if (pushed.current) {
      pushed.current = false;
      if (window.history.state?.[MARKER]) window.history.back();
    }
    return undefined;
  }, [wantsRegisterUrl]); // eslint-disable-line react-hooks/exhaustive-deps
}
