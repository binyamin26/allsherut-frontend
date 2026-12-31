import { useRef, useState } from 'react';
import { Play, Clock } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import SEO from '../components/common/SEO';
import Reveal from '../components/common/Reveal';
import '../styles/pages/guide-shared.css';
import '../styles/pages/help.css';

// Vidéos d'aide pour les prestataires (voix en hébreu), dans l'ordre du parcours.
const VIDEOS = [
  ['tabs', '0:52'], ['profile', '0:39'], ['photos', '0:43'], ['pricing', '0:57'],
  ['references', '0:47'], ['leads', '1:22'], ['add-service', '0:51'],
];

const VideoCard = ({ id, duration, index, title }) => {
  const ref = useRef(null);
  const [started, setStarted] = useState(false);

  const start = () => {
    setStarted(true);
    ref.current.play();
  };
  const pauseOthers = () => document.querySelectorAll('.help-card video').forEach((v) => v !== ref.current && v.pause());

  return (
    <Reveal as="li" delay={(index % 4) * 80} className="help-card">
      <div className="help-screen">
        <video
          ref={ref}
          controls={started}
          playsInline
          preload="none"
          poster={`/videos/help/${id}.jpg`}
          src={`/videos/help/${id}.mp4`}
          aria-label={title}
          onPlay={pauseOthers}
        />
        {!started && (
          <button type="button" className="help-play" onClick={start} aria-label={title}>
            <span><Play size={28} fill="currentColor" /></span>
          </button>
        )}
      </div>
      <div className="help-info">
        <span className="help-number">{index + 1}</span>
        <div>
          <div className="help-card-title" role="heading" aria-level="2">{title}</div>
          <div className="help-duration"><Clock size={14} />{duration}</div>
        </div>
      </div>
    </Reveal>
  );
};

const HelpPage = () => {
  const { t, currentLanguage, direction } = useLanguage();

  return (
    <div className="guide-page help-page" dir={direction}>
      <SEO title={t('help.title')} description={t('help.subtitle')} canonicalPath="/help" sameUrlForAllLangs />

      <section className="guide-hero">
        <div className="guide-wrap">
          <Reveal as="div" onLoad className="guide-badge">{t('footer.groups.professionals')}</Reveal>
          <Reveal as="h1" onLoad delay={80} className="guide-title">{t('help.title')}</Reveal>
          <Reveal as="p" onLoad delay={160} className="guide-sub">{t('help.subtitle')}</Reveal>
          {currentLanguage !== 'he' && <p className="help-note">{t('help.note')}</p>}
        </div>
      </section>

      <div className="guide-wrap">
        <ol className="help-grid">
          {VIDEOS.map(([id, duration], index) => (
            <VideoCard key={id} id={id} duration={duration} index={index} title={t(`help.video.${id}`)} />
          ))}
        </ol>
      </div>
    </div>
  );
};

export default HelpPage;
