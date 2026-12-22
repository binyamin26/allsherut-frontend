import { useState, useRef, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { SERVICE_SEARCH_TERMS } from '../../data/serviceSearchTerms';

// Liste déroulante de métiers avec saisie libre : dès la première lettre, on voit les métiers
// dont un mot commence par ce qui est tapé (dans n'importe quelle langue), comme la barre de
// recherche de l'accueil. Réutilise le design de CustomDropdown (classes custom-dropdown-*).
// groups : [{ id, title, items: [serviceKey] }]  —  getLabel(serviceKey) → nom affiché
const ServiceCombobox = ({ id, groups, value, onChange, getLabel, placeholder, error }) => {
  const { direction } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [text, setText] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const [pos, setPos] = useState({ top: 0, left: 0, width: 0 });
  const wrapperRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const listRef = useRef(null);

  // Quand la valeur est choisie (ou réinitialisée de l'extérieur), le champ affiche son nom.
  useEffect(() => {
    setText(value ? getLabel(value) : '');
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  const query = value && text === getLabel(value) ? '' : text.trim().toLowerCase();

  const visibleGroups = useMemo(() => {
    if (!query) return groups;
    const startsWord = (label) => String(label).toLowerCase().split(/[\s/&()·,\-–]+/).some(w => w.startsWith(query));
    return groups
      .map(g => ({
        ...g,
        items: g.items.filter(key => {
          const names = [getLabel(key), ...(SERVICE_SEARCH_TERMS[key] || [])];
          return names.some(startsWord);
        }),
      }))
      .filter(g => g.items.length > 0);
  }, [groups, query]); // eslint-disable-line react-hooks/exhaustive-deps

  const flatItems = useMemo(() => visibleGroups.flatMap(g => g.items), [visibleGroups]);

  const computePosition = () => {
    if (!triggerRef.current) return;
    const r = triggerRef.current.getBoundingClientRect();
    setPos({ top: r.bottom, left: r.left, width: r.width });
  };

  useEffect(() => {
    if (!isOpen) return undefined;
    computePosition();
    const onDown = (e) => {
      if (wrapperRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return;
      setIsOpen(false);
      setText(value ? getLabel(value) : '');
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('scroll', computePosition, true);
    window.addEventListener('resize', computePosition);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('scroll', computePosition, true);
      window.removeEventListener('resize', computePosition);
    };
  }, [isOpen, value]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (activeIndex < 0) return;
    listRef.current?.querySelector(`[data-idx="${activeIndex}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  const select = (key) => {
    onChange({ target: { name: 'serviceType', value: key } });
    setText(getLabel(key));
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const handleInput = (e) => {
    setText(e.target.value);
    setActiveIndex(-1);
    setIsOpen(true);
    if (value) onChange({ target: { name: 'serviceType', value: '' } });
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIsOpen(true);
      setActiveIndex(i => Math.min(i + 1, flatItems.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex(i => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      if (isOpen && flatItems.length > 0) {
        e.preventDefault();
        select(flatItems[activeIndex >= 0 ? activeIndex : 0]);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  let idx = -1;
  const menu = isOpen && createPortal(
    <ul
      ref={(el) => { menuRef.current = el; listRef.current = el; }}
      className="custom-dropdown-menu-portal"
      role="listbox"
      style={{ position: 'fixed', top: pos.top, left: pos.left, minWidth: pos.width, zIndex: 99999 }}
    >
      {flatItems.length === 0 ? (
        <li className="custom-dropdown-item no-results">—</li>
      ) : visibleGroups.map(g => (
        <li key={g.id} className="pj-combo-group" role="presentation">
          <div className="pj-combo-group-title">{g.title}</div>
          <ul className="pj-combo-group-list">
            {g.items.map(key => {
              idx += 1;
              const i = idx;
              return (
                <li
                  key={key}
                  data-idx={i}
                  role="option"
                  aria-selected={value === key}
                  className={`custom-dropdown-item${value === key ? ' selected' : ''}${activeIndex === i ? ' active' : ''}`}
                  style={{ textAlign: direction === 'ltr' ? 'left' : 'right', direction }}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => select(key)}
                >
                  {getLabel(key)}
                </li>
              );
            })}
          </ul>
        </li>
      ))}
    </ul>,
    document.body
  );

  return (
    <div className="custom-dropdown-wrapper" ref={wrapperRef}>
      <div
        ref={triggerRef}
        className={`custom-dropdown-trigger pj-combo-trigger${isOpen ? ' open' : ''}${error ? ' error' : ''}`}
        onClick={() => setIsOpen(true)}
        style={{ direction, textAlign: direction === 'ltr' ? 'left' : 'right' }}
      >
        <input
          id={id}
          type="text"
          className="pj-combo-input"
          value={text}
          placeholder={placeholder}
          onChange={handleInput}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          autoComplete="off"
          role="combobox"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          style={{ direction, textAlign: 'start' }}
        />
        <ChevronDown className={`dropdown-icon ${isOpen ? 'rotated' : ''}`} size={18} />
      </div>
      {menu}
    </div>
  );
};

export default ServiceCombobox;
