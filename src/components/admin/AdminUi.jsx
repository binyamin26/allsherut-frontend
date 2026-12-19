import { useState, useRef, useId, useEffect } from 'react';
import { Info } from 'lucide-react';
import '../../styles/pages/admin-insights.css';

// NB : tout élément qui porte du texte a une classe contenant "text-" (le widget d'accessibilité
// force la taille de police sinon).

// ---------- Bulle explicative ----------
// Survol (souris), focus (clavier) ou toucher (mobile). Position "fixed" pour ne pas être coupée par les tableaux.
export const Tip = ({ text, children, block }) => {
  const [pos, setPos] = useState(null);
  const ref = useRef(null);
  const id = useId();

  const show = () => {
    if (!text || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const half = 150;
    const left = Math.min(Math.max(r.left + r.width / 2, half + 8), window.innerWidth - half - 8);
    setPos({ top: r.bottom + 10, left });
  };
  const hide = () => setPos(null);

  useEffect(() => {
    if (!pos) return undefined;
    const close = () => setPos(null);
    window.addEventListener('scroll', close, true);
    return () => window.removeEventListener('scroll', close, true);
  }, [pos]);

  if (!text) return children;
  return (
    <span
      ref={ref}
      className={`ai-tip-host${block ? ' is-block' : ''}`}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
      onClick={() => (pos ? hide() : show())}
      tabIndex={0}
      aria-describedby={pos ? id : undefined}
    >
      {children}
      {pos && (
        <span id={id} role="tooltip" className="text-ai-bubble" style={{ top: pos.top, left: pos.left }}>
          {text}
        </span>
      )}
    </span>
  );
};

// Libellé avec petit "i" et bulle explicative
export const Label = ({ text, tip, className = 'text-ui-label' }) => (
  <Tip text={tip}>
    <span className={`${className} ai-label`}>
      {text}
      {tip && <Info size={13} className="ai-info" aria-hidden="true" />}
    </span>
  </Tip>
);

// ---------- Carte de chiffre clé ----------
export const StatCard = ({ icon: Icon, tone = 'blue', label, tip, value, delta, deltaLabel, hero }) => (
  <Tip text={tip} block>
    <div className={`ai-card ai-stat tone-${tone}${hero ? ' is-hero' : ''}`}>
      <div className="ai-stat-top">
        <span className="ai-stat-icon">{Icon && <Icon size={20} aria-hidden="true" />}</span>
        <span className="text-ui-label ai-label">{label}{tip && <Info size={13} className="ai-info" aria-hidden="true" />}</span>
      </div>
      <div className="text-ai-stat-value">{value}</div>
      {delta != null && (
        <span className={`text-ai-delta ${delta > 0 ? 'is-up' : delta < 0 ? 'is-down' : 'is-flat'}`}>
          <bdi>{delta > 0 ? '▲ +' : delta < 0 ? '▼ ' : '– '}{delta}%</bdi>
          <span className="text-ui-muted">{deltaLabel}</span>
        </span>
      )}
    </div>
  </Tip>
);

// ---------- Section (carte avec titre + bulle) ----------
export const Section = ({ title, tip, children, aside }) => (
  <section className="ai-card ai-section">
    <div className="ai-section-head">
      <Label text={title} tip={tip} className="text-ai-section-title" />
      {aside}
    </div>
    {children}
  </section>
);

export const ErrorBox = ({ children }) => <div className="ai-error text-ui-body" role="alert">{children}</div>;

// ---------- Courbe (aire) avec survol ----------
export const AreaChart = ({ data, valueKey, color = '#2a78d6', fmtDay, nf, ariaLabel }) => {
  const [hover, setHover] = useState(null);
  const gid = useId().replace(/:/g, '');
  if (!data || !data.length) return null;
  const W = 600;
  const H = 150;
  const pad = 6;
  const max = Math.max(1, ...data.map((d) => d[valueKey]));
  const x = (i) => (data.length === 1 ? W / 2 : pad + (i * (W - pad * 2)) / (data.length - 1));
  const y = (v) => H - pad - (v / max) * (H - pad * 2);
  const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d[valueKey]).toFixed(1)}`).join(' ');
  const area = `${line} L${x(data.length - 1).toFixed(1)},${H} L${x(0).toFixed(1)},${H} Z`;
  const h = hover != null ? data[hover] : null;
  return (
    <div className="ai-chart" dir="ltr">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={ariaLabel}>
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((f) => <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} stroke="#e8e7e1" strokeWidth="1" vectorEffect="non-scaling-stroke" />)}
        <path d={area} fill={`url(#${gid})`} />
        <path d={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        {hover != null && <line x1={x(hover)} x2={x(hover)} y1="0" y2={H} stroke={color} strokeWidth="1" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />}
        {data.map((d, i) => (
          <rect key={d.date} x={x(i) - (W / data.length) / 2} y="0" width={W / data.length} height={H} fill="transparent"
            onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onTouchStart={() => setHover(i)} />
        ))}
      </svg>
      {h && (
        <div className="text-ai-chart-tip" style={{ left: `${(x(hover) / W) * 100}%` }}>
          <strong>{nf(h[valueKey])}</strong>
          <span>{fmtDay(h.date)}</span>
        </div>
      )}
      <div className="ai-chart-axis text-ui-muted">
        <span>{fmtDay(data[0].date)}</span>
        <span>{fmtDay(data[data.length - 1].date)}</span>
      </div>
    </div>
  );
};

// ---------- Liste à barres horizontales (canaux, appareils, villes) ----------
export const BarList = ({ rows, nf, color = '#2a78d6' }) => {
  const max = Math.max(1, ...rows.map((r) => r.value));
  const total = rows.reduce((a, r) => a + r.value, 0) || 1;
  return (
    <ul className="ai-barlist">
      {rows.map((r) => (
        <li key={r.name}>
          <div className="ai-bar-row">
            <span className="text-ui-body ai-bar-name">{r.name}</span>
            <span className="text-ui-body ai-bar-val"><bdi>{nf(r.value)}</bdi> <span className="text-ui-muted"><bdi>{Math.round((r.value / total) * 100)}%</bdi></span></span>
          </div>
          <div className="ai-bar-track"><div className="ai-bar-fill" style={{ width: `${(r.value / max) * 100}%`, background: color }} /></div>
        </li>
      ))}
    </ul>
  );
};

// ---------- Tableau avec en-têtes expliqués ----------
// head : [{ label, tip, num }] ; rows : tableaux de cellules
export const DataTable = ({ head, rows }) => (
  <div className="ai-table-wrap">
    <table className="ai-table">
      <thead>
        <tr>{head.map((h) => <th key={h.label} className={h.num ? 'is-num' : ''}><Label text={h.label} tip={h.tip} className="text-ui-head" /></th>)}</tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>{r.map((c, j) => <td key={j} className={`text-ui-cell${head[j]?.num ? ' is-num' : ''}`}>{c}</td>)}</tr>
        ))}
      </tbody>
    </table>
  </div>
);
