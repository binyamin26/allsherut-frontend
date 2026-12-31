import { useRef, useState } from 'react';
import { Play, Clock } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import SEO from '../components/common/SEO';
import Reveal from '../components/common/Reveal';
import '../styles/pages/guide-shared.css';
import '../styles/pages/help.css';

// Vidéos d'aide pour les prestataires, dans l'ordre du parcours.
const VIDEOS = ['tabs', 'profile', 'photos', 'pricing', 'references', 'leads', 'add-service'];

// Langues tournées (sous-titres + voix) et durée de chaque vidéo. Une nouvelle langue = un dossier + une ligne ici.
const LANGUAGES = {
  he: { label: 'עברית', folder: '', durations: ['0:52', '0:39', '0:43', '0:57', '0:47', '1:22', '0:51'] },
  fr: { label: 'Français', folder: 'fr/', durations: ['0:51', '0:41', '0:46', '1:01', '0:48', '1:23', '0:50'] },
};
const STORAGE_KEY = 'help_video_language';

const VideoCard = ({ id, folder, duration, index, title }) => {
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
          poster={`/videos/help/${folder}${id}.jpg`}
          src={`/videos/help/${folder}${id}.mp4`}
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
  const [chosen, setChosen] = useState(() => localStorage.getItem(STORAGE_KEY));
  // Choix du visiteur, sinon la langue du site, sinon l'hébreu.
  const videoLanguage = [chosen, currentLanguage, 'he'].find((code) => LANGUAGES[code]);
  const { folder, durations } = LANGUAGES[videoLanguage];

  const choose = (code) => {
    localStorage.setItem(STORAGE_KEY, code);
    setChosen(code);
  };

  return (
    <div className="guide-page help-page" dir={direction}>
      <SEO title={t('help.title')} description={t('help.subtitle')} canonicalPath="/help" sameUrlForAllLangs />

      <section className="guide-hero">
        <div className="guide-wrap">
          <Reveal as="div" onLoad className="guide-badge">{t('footer.groups.professionals')}</Reveal>
          <Reveal as="h1" onLoad delay={80} className="guide-title">{t('help.title')}</Reveal>
          <Reveal as="p" onLoad delay={160} className="guide-sub">{t('help.subtitle')}</Reveal>
          <div className="help-languages" role="group" aria-label={t('help.videoLanguage')}>
            <span>{t('help.videoLanguage')}</span>
            {Object.entries(LANGUAGES).map(([code, { label }]) => (
              <button key={code} type="button" lang={code} className={code === videoLanguage ? 'active' : ''}
                aria-pressed={code === videoLanguage} onClick={() => choose(code)}>
                {label}
              </button>
            ))}
          </div>
          {videoLanguage === 'he' && currentLanguage !== 'he' && <p className="help-note">{t('help.note')}</p>}
        </div>
      </section>

      <div className="guide-wrap">
        <ol className="help-grid">
          {VIDEOS.map((id, index) => (
            <VideoCard key={`${videoLanguage}-${id}`} id={id} folder={folder} duration={durations[index]} index={index} title={t(`help.video.${id}`)} />
          ))}
        </ol>
      </div>
    </div>
  );
};

export default HelpPage;
