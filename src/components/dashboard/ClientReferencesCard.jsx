import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import ClientReferencesEditor, { emptyReferences, validReferences, MAX_CLIENT_REFERENCES } from '../common/ClientReferencesEditor';

const API_BASE = import.meta.env.VITE_API_URL || '/api';
const authHeaders = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('homesherut_token')}` });

// Formulaire des clients de référence, intégré à l'étape 2 du suivi. Visible seulement par le prestataire.
const ClientReferencesCard = ({ onCount }) => {
  const { t } = useLanguage();
  const [rows, setRows] = useState(emptyReferences());
  const [saved, setSaved] = useState(0);
  const [status, setStatus] = useState('idle'); // idle | saving | done | error

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE}/provider-references`, { headers: authHeaders() })
      .then(r => r.json())
      .then(d => {
        if (cancelled || !d?.success) return;
        const list = d.data.references || [];
        setSaved(list.length);
        setRows([...list, ...emptyReferences()].slice(0, MAX_CLIENT_REFERENCES));
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  useEffect(() => { onCount?.(saved); }, [saved, onCount]);

  const save = async () => {
    setStatus('saving');
    try {
      const res = await fetch(`${API_BASE}/provider-references`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ references: validReferences(rows) }),
      });
      const d = await res.json();
      if (!res.ok || !d.success) throw new Error('save failed');
      setSaved(d.data.references.length);
      setStatus('done');
    } catch {
      setStatus('error');
    }
  };

  return (
    <div className="cref-embed">
      <p className="pp-hint">{t('onboarding.refs.text')}</p>
      <ClientReferencesEditor value={rows} onChange={(v) => { setRows(v); setStatus('idle'); }} />
      <div className="cref-actions">
        <button type="button" className="cref-save" onClick={save} disabled={status === 'saving'}>
          {status === 'saving' ? t('dashboard.refs.saving') : t('dashboard.refs.save')}
        </button>
        {status === 'done' && <span className="cref-ok"><Check size={16} /> {t('dashboard.refs.saved')}</span>}
        {status === 'error' && <span className="cref-err">{t('dashboard.refs.error')}</span>}
      </div>
    </div>
  );
};

export default ClientReferencesCard;
