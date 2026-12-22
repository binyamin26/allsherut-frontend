import { User, Phone } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export const MAX_CLIENT_REFERENCES = 5;
export const emptyReferences = () => Array.from({ length: MAX_CLIENT_REFERENCES }, () => ({ name: '', phone: '' }));
const PHONE_RE = /^(\+972|0)5\d{8}$/;
export const cleanPhone = (v) => String(v || '').replace(/[\s\-().]/g, '');
// Une ligne compte quand le nom et un mobile israélien valide sont renseignés
export const isValidReference = (r) => String(r?.name || '').trim().length >= 2 && PHONE_RE.test(cleanPhone(r?.phone));
export const validReferences = (list) => (list || []).filter(isValidReference).map(r => ({ name: r.name.trim(), phone: cleanPhone(r.phone) }));

// 5 lignes « nom + téléphone » (clients de référence, utilisées seulement pour la vérification du profil).
const ClientReferencesEditor = ({ value, onChange, disabled = false }) => {
  const { t } = useLanguage();
  const rows = value && value.length ? value : emptyReferences();

  const update = (i, key, v) => onChange(rows.map((r, idx) => (idx === i ? { ...r, [key]: v } : r)));

  return (
    <div className="cref-rows">
      {rows.map((r, i) => (
        <div key={i} className="cref-row">
          <span className="cref-num">{i + 1}</span>
          <div className="cref-input">
            <User size={16} />
            <input
              type="text"
              value={r.name}
              disabled={disabled}
              placeholder={t('onboarding.refs.namePlaceholder')}
              maxLength={80}
              onChange={(e) => update(i, 'name', e.target.value)}
              autoComplete="off"
            />
          </div>
          <div className="cref-input">
            <Phone size={16} />
            <input
              type="tel"
              dir="ltr"
              value={r.phone}
              disabled={disabled}
              placeholder="050-1234567"
              inputMode="tel"
              onChange={(e) => update(i, 'phone', e.target.value)}
              autoComplete="off"
            />
          </div>
        </div>
      ))}
    </div>
  );
};

export default ClientReferencesEditor;
