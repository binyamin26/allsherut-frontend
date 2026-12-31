import { useEffect, useState } from 'react';

// Sommaire construit à partir des titres de la page, avec la section en cours mise en évidence.
const LegalToc = ({ label }) => {
  const [items, setItems] = useState([]);
  const [active, setActive] = useState('');
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const sections = [...document.querySelectorAll('.lg-section')];
    setItems(sections.map((section, i) => {
      section.id = `s${i + 1}`;
      return { id: section.id, title: section.querySelector('.lg-section-title')?.textContent.trim() };
    }));
    const onScroll = () => {
      const current = sections.filter((s) => s.getBoundingClientRect().top < 160).pop() || sections[0];
      setActive(current?.id || '');
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const go = (id) => {
    setOpen(false);
    // attendre que le sommaire se replie (mobile), sinon la cible se décale pendant le défilement
    setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 50);
  };

  return (
    <div role="navigation" className={`lg-toc${open ? ' open' : ''}`} aria-label={label}>
      <button type="button" className="lg-toc-toggle" onClick={() => setOpen(!open)} aria-expanded={open}>{label}</button>
      <ol>
        {items.map((item, i) => (
          <li key={item.id}>
            <button type="button" className={active === item.id ? 'active' : ''} onClick={() => go(item.id)}>
              <span>{i + 1}</span>{item.title}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
};

export default LegalToc;
