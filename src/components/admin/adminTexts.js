import { useLanguage } from '../../context/LanguageContext';

// Textes des pages admin "Trafic" et "Facebook & Instagram" : français et hébreu.
// (en/ru retombent sur l'hébreu, comme le reste du CRM.) Chaque donnée a une explication ("tip") affichée au survol.
const TEXTS = {
  // ---------- commun ----------
  'tabs.leads': { fr: 'Leads & inscriptions', he: 'לידים והרשמות' },
  'tabs.traffic': { fr: 'Trafic du site', he: 'תנועה באתר' },
  'tabs.social': { fr: 'Facebook & Instagram', he: 'פייסבוק ואינסטגרם' },
  'tabs.aria': { fr: 'Navigation admin', he: 'ניווט מנהל' },
  'common.refresh': { fr: 'Actualiser', he: 'רענון' },
  'common.updated': { fr: 'mis à jour à {time}', he: 'עודכן ב-{time}' },
  'common.period': { fr: 'Période', he: 'תקופה' },
  'common.daysShort': { fr: '{n} j', he: '{n} ימים' },
  'common.vsPrev': { fr: 'vs {n} jours avant', he: 'לעומת {n} הימים הקודמים' },
  'common.loadError': { fr: 'Erreur de chargement.', he: 'שגיאה בטעינה.' },
  'common.unavailable': { fr: '{what} : indisponible ({why})', he: '{what}: לא זמין ({why})' },
  'common.open': { fr: 'Ouvrir', he: 'פתיחה' },
  'common.empty': { fr: 'Aucune donnée.', he: 'אין נתונים.' },
  'common.chartAria': { fr: 'Évolution par jour', he: 'התפתחות לפי יום' },

  // ---------- trafic ----------
  'traffic.title': { fr: 'Trafic du site', he: 'תנועה באתר' },
  'traffic.subtitle': { fr: 'Google Analytics et Google Search Console', he: 'Google Analytics ו-Google Search Console' },
  'traffic.users': { fr: 'Visiteurs', he: 'מבקרים' },
  'traffic.users.tip': { fr: 'Nombre de personnes différentes venues sur le site pendant la période. Une personne qui revient 5 fois compte pour 1.', he: 'מספר האנשים השונים שנכנסו לאתר בתקופה. אדם שחוזר 5 פעמים נספר פעם אחת.' },
  'traffic.sessions': { fr: 'Visites', he: 'ביקורים' },
  'traffic.sessions.tip': { fr: 'Nombre total de visites. Chaque fois que quelqu’un arrive sur le site, c’est une visite, même si c’est la même personne.', he: 'מספר הביקורים הכולל. כל כניסה לאתר נספרת כביקור, גם אם זה אותו אדם.' },
  'traffic.views': { fr: 'Pages vues', he: 'צפיות בדפים' },
  'traffic.views.tip': { fr: 'Nombre de pages affichées au total. Un visiteur qui regarde 4 pages = 4 pages vues.', he: 'מספר הדפים שהוצגו בסך הכול. מבקר שצופה ב-4 דפים = 4 צפיות.' },
  'traffic.avgSession': { fr: 'Durée moyenne', he: 'משך ביקור ממוצע' },
  'traffic.avgSession.tip': { fr: 'Temps moyen passé sur le site à chaque visite. Plus c’est long, plus le contenu intéresse.', he: 'הזמן הממוצע שמבקר מבלה באתר בכל ביקור. ככל שזה ארוך יותר, התוכן מעניין יותר.' },
  'traffic.newUsers': { fr: 'Nouveaux visiteurs', he: 'מבקרים חדשים' },
  'traffic.newUsers.tip': { fr: 'Personnes qui viennent pour la première fois sur le site. C’est le signe que ton site se fait connaître.', he: 'אנשים שמגיעים לאתר לראשונה. סימן לכך שהאתר נעשה מוכר.' },
  'traffic.engagement': { fr: 'Visites engagées', he: 'ביקורים מעורבים' },
  'traffic.engagement.tip': { fr: 'Part des visites où la personne est restée plus de 10 secondes, a vu 2 pages ou plus, ou a fait une action. Plus c’est haut, mieux c’est.', he: 'שיעור הביקורים שבהם האדם נשאר יותר מ-10 שניות, צפה ב-2 דפים או יותר, או ביצע פעולה. ככל שגבוה יותר, כך טוב יותר.' },
  'traffic.daily': { fr: 'Visiteurs par jour', he: 'מבקרים לפי יום' },
  'traffic.daily.tip': { fr: 'Nombre de visiteurs jour après jour. Passe le doigt ou la souris sur la courbe pour voir un jour précis.', he: 'מספר המבקרים יום אחר יום. עברו עם העכבר על הגרף כדי לראות יום מסוים.' },
  'traffic.pages': { fr: 'Pages les plus visitées', he: 'הדפים הנצפים ביותר' },
  'traffic.pages.tip': { fr: 'Les pages du site les plus regardées, avec le temps que les visiteurs y passent. Utile pour savoir quelles catégories intéressent le plus.', he: 'הדפים הנצפים ביותר באתר, יחד עם הזמן שמבקרים מבלים בהם. עוזר לדעת אילו קטגוריות מעניינות ביותר.' },
  'traffic.col.page': { fr: 'Page', he: 'דף' },
  'traffic.col.page.tip': { fr: 'L’adresse de la page, sans le nom du site. « / » est la page d’accueil.', he: 'כתובת הדף ללא שם האתר. "/" הוא דף הבית.' },
  'traffic.col.views': { fr: 'Vues', he: 'צפיות' },
  'traffic.col.views.tip': { fr: 'Nombre de fois où la page a été affichée.', he: 'מספר הפעמים שהדף הוצג.' },
  'traffic.col.visitors': { fr: 'Visiteurs', he: 'מבקרים' },
  'traffic.col.visitors.tip': { fr: 'Nombre de personnes différentes qui ont vu la page.', he: 'מספר האנשים השונים שצפו בדף.' },
  'traffic.col.time': { fr: 'Temps passé', he: 'זמן שהייה' },
  'traffic.col.time.tip': { fr: 'Temps moyen pendant lequel un visiteur reste réellement actif sur cette page.', he: 'הזמן הממוצע שבו מבקר פעיל בפועל בדף הזה.' },
  'traffic.channels': { fr: 'D’où viennent les visiteurs', he: 'מאין מגיעים המבקרים' },
  'traffic.channels.tip': { fr: 'Les grandes familles de sources : Google, accès direct, réseaux sociaux, liens d’autres sites…', he: 'משפחות המקורות הגדולות: גוגל, כניסה ישירה, רשתות חברתיות, קישורים מאתרים אחרים...' },
  'traffic.sources': { fr: 'Sources détaillées', he: 'מקורות מפורטים' },
  'traffic.sources.tip': { fr: 'Le site précis d’où viennent les visites (google, facebook, instagram, whatsapp…).', he: 'האתר המדויק שממנו מגיעים הביקורים (google, facebook, instagram, whatsapp...).' },
  'traffic.devices': { fr: 'Appareils', he: 'מכשירים' },
  'traffic.devices.tip': { fr: 'Sur quel appareil les gens regardent ton site. Si le mobile domine, ton site doit surtout être parfait sur téléphone.', he: 'באיזה מכשיר אנשים צופים באתר. אם הנייד מוביל, האתר חייב להיות מושלם בעיקר בטלפון.' },
  'traffic.cities': { fr: 'Villes', he: 'ערים' },
  'traffic.cities.tip': { fr: 'Les villes d’où viennent tes visiteurs. Utile pour cibler une publicité par ville.', he: 'הערים שמהן מגיעים המבקרים. שימושי לטירגוט פרסום לפי עיר.' },
  'traffic.visits': { fr: 'Visites', he: 'ביקורים' },
  'traffic.channel': { fr: 'Canal', he: 'ערוץ' },
  'traffic.source': { fr: 'Source', he: 'מקור' },
  'traffic.google': { fr: 'Présence sur Google', he: 'הנוכחות בגוגל' },
  'traffic.google.tip': { fr: 'Ce que Google montre de ton site dans ses résultats de recherche. Les données de Google ont environ 3 jours de retard.', he: 'מה שגוגל מציג מהאתר שלך בתוצאות החיפוש. הנתונים של גוגל מתעכבים בכ-3 ימים.' },
  'traffic.gClicks': { fr: 'Clics depuis Google', he: 'קליקים מגוגל' },
  'traffic.gClicks.tip': { fr: 'Nombre de fois où quelqu’un a cliqué sur ton site dans les résultats Google.', he: 'מספר הפעמים שמישהו לחץ על האתר שלך בתוצאות גוגל.' },
  'traffic.gImpr': { fr: 'Impressions', he: 'חשיפות' },
  'traffic.gImpr.tip': { fr: 'Nombre de fois où ton site est apparu dans les résultats Google, qu’on ait cliqué ou non.', he: 'מספר הפעמים שהאתר הופיע בתוצאות גוגל, בין אם לחצו ובין אם לא.' },
  'traffic.gCtr': { fr: 'Taux de clic', he: 'שיעור הקלקה' },
  'traffic.gCtr.tip': { fr: 'Sur 100 apparitions dans Google, combien de personnes cliquent. Un titre attirant fait monter ce chiffre.', he: 'מתוך 100 הופעות בגוגל, כמה אנשים לוחצים. כותרת מושכת מעלה את המספר.' },
  'traffic.gDaily': { fr: 'Clics Google par jour', he: 'קליקים מגוגל לפי יום' },
  'traffic.gQueries': { fr: 'Recherches qui amènent des visiteurs', he: 'חיפושים שמביאים מבקרים' },
  'traffic.gQueries.tip': { fr: 'Ce que les gens tapent dans Google avant d’arriver chez toi. Idéal pour savoir quels mots viser.', he: 'מה שאנשים מקלידים בגוגל לפני שהם מגיעים אליך. מצוין כדי לדעת על אילו מילים להתמקד.' },
  'traffic.gPages': { fr: 'Pages qui ressortent sur Google', he: 'דפים שבולטים בגוגל' },
  'traffic.gPages.tip': { fr: 'Les pages de ton site que Google montre le plus.', he: 'הדפים באתר שגוגל מציג הכי הרבה.' },
  'traffic.col.search': { fr: 'Recherche', he: 'חיפוש' },
  'traffic.col.clicks': { fr: 'Clics', he: 'קליקים' },
  'traffic.col.clicks.tip': { fr: 'Nombre de clics vers ton site.', he: 'מספר הקליקים אל האתר שלך.' },
  'traffic.col.impr': { fr: 'Impressions', he: 'חשיפות' },
  'traffic.col.impr.tip': { fr: 'Nombre d’apparitions dans les résultats Google.', he: 'מספר ההופעות בתוצאות גוגל.' },
  'traffic.col.pos': { fr: 'Position', he: 'מיקום' },
  'traffic.col.pos.tip': { fr: 'Place moyenne dans les résultats Google. 1 = tout en haut. Plus le chiffre est petit, mieux c’est.', he: 'המיקום הממוצע בתוצאות גוגל. 1 = הכי למעלה. ככל שהמספר קטן יותר, כך טוב יותר.' },
  'traffic.range': { fr: 'du {a} au {b}', he: 'מ-{a} עד {b}' },

  // ---------- réseaux ----------
  'social.title': { fr: 'Facebook & Instagram', he: 'פייסבוק ואינסטגרם' },
  'social.subtitle': { fr: 'Les chiffres de tes pages, en lecture seule', he: 'נתוני הדפים שלך, לקריאה בלבד' },
  'social.followers': { fr: 'Abonnés', he: 'עוקבים' },
  'social.followers.tip': { fr: 'Nombre de personnes qui suivent ta page. Ce sont elles qui voient tes publications en premier.', he: 'מספר האנשים שעוקבים אחרי הדף שלך. הם הראשונים שרואים את הפרסומים שלך.' },
  'social.pageName': { fr: 'Page', he: 'דף' },
  'social.pageName.tip': { fr: 'Le nom de ta page Facebook connectée.', he: 'שם דף הפייסבוק המחובר.' },
  'social.following': { fr: 'Abonnements', he: 'עוקב אחרי' },
  'social.following.tip': { fr: 'Nombre de comptes que tu suis toi-même.', he: 'מספר החשבונות שאתה עוקב אחריהם.' },
  'social.mediaCount': { fr: 'Publications', he: 'פרסומים' },
  'social.mediaCount.tip': { fr: 'Nombre total de posts, reels et stories gardés sur ton compte.', he: 'מספר הפוסטים, הרילס והסטוריז הכולל בחשבון שלך.' },
  'social.fbViews': { fr: 'Vues de la page par jour', he: 'צפיות בדף לפי יום' },
  'social.fbViews.tip': { fr: 'Combien de fois ton contenu Facebook a été affiché chaque jour (posts, vidéos, stories).', he: 'כמה פעמים התוכן שלך בפייסבוק הוצג בכל יום (פוסטים, סרטונים, סטוריז).' },
  'social.fbFollows': { fr: 'Nouveaux abonnés par jour', he: 'עוקבים חדשים לפי יום' },
  'social.fbFollows.tip': { fr: 'Nombre de personnes qui se sont abonnées à ta page chaque jour.', he: 'מספר האנשים שהתחילו לעקוב אחרי הדף בכל יום.' },
  'social.igReach': { fr: 'Portée par jour', he: 'טווח הגעה לפי יום' },
  'social.igReach.tip': { fr: 'Nombre de personnes différentes qui ont vu ton contenu Instagram chaque jour. Si ce chiffre monte, ton compte se fait connaître.', he: 'מספר האנשים השונים שראו את התוכן שלך באינסטגרם בכל יום. אם המספר עולה, החשבון נעשה מוכר.' },
  'social.igFollows': { fr: 'Nouveaux abonnés par jour', he: 'עוקבים חדשים לפי יום' },
  'social.igFollows.tip': { fr: 'Nombre de nouveaux abonnés Instagram chaque jour.', he: 'מספר העוקבים החדשים באינסטגרם בכל יום.' },
  'social.last28': { fr: '28 derniers jours · total {n}', he: '28 הימים האחרונים · סה״כ {n}' },
  'social.fbPosts': { fr: 'Tes dernières publications', he: 'הפרסומים האחרונים שלך' },
  'social.fbPosts.tip': { fr: 'Tes 20 derniers posts Facebook avec leurs réactions et partages. Les partages sont le meilleur signe qu’un contenu plaît.', he: '20 הפוסטים האחרונים שלך בפייסבוק עם התגובות והשיתופים. שיתופים הם הסימן הטוב ביותר שתוכן מוצא חן.' },
  'social.igPosts': { fr: 'Classement de tes publications par vues', he: 'דירוג הפרסומים שלך לפי צפיות' },
  'social.igPosts.tip': { fr: 'Tes 20 derniers posts Instagram, les plus vus en premier. Regarde ce que les meilleurs ont en commun et refais-le.', he: '20 הפוסטים האחרונים שלך באינסטגרם, הנצפים ביותר קודם. בדקו מה משותף לטובים ביותר ועשו שוב.' },
  'social.col.date': { fr: 'Date', he: 'תאריך' },
  'social.col.post': { fr: 'Publication', he: 'פרסום' },
  'social.col.reactions': { fr: 'Réactions', he: 'תגובות (ריאקציות)' },
  'social.col.reactions.tip': { fr: 'J’aime, cœurs et autres réactions reçus.', he: 'לייקים, לבבות ותגובות אחרות שהתקבלו.' },
  'social.col.shares': { fr: 'Partages', he: 'שיתופים' },
  'social.col.shares.tip': { fr: 'Nombre de fois où des gens ont partagé la publication. C’est ce qui la fait voir à de nouvelles personnes.', he: 'מספר הפעמים שאנשים שיתפו את הפרסום. כך הוא מגיע לאנשים חדשים.' },
  'social.col.views': { fr: 'Vues', he: 'צפיות' },
  'social.col.views.tip': { fr: 'Nombre de fois où la vidéo ou l’image a été affichée (une même personne peut compter plusieurs fois).', he: 'מספר הפעמים שהסרטון או התמונה הוצגו (אותו אדם יכול להיספר כמה פעמים).' },
  'social.col.reach': { fr: 'Portée', he: 'טווח הגעה' },
  'social.col.reach.tip': { fr: 'Nombre de personnes différentes qui ont vu la publication.', he: 'מספר האנשים השונים שראו את הפרסום.' },
  'social.col.likes': { fr: 'J’aime', he: 'לייקים' },
  'social.col.likes.tip': { fr: 'Nombre de « J’aime » reçus.', he: 'מספר הלייקים שהתקבלו.' },
  'social.col.comments': { fr: 'Commentaires', he: 'תגובות' },
  'social.col.comments.tip': { fr: 'Nombre de commentaires laissés sous la publication.', he: 'מספר התגובות שהושארו מתחת לפרסום.' },
  'social.noPosts': { fr: 'Aucune publication.', he: 'אין פרסומים.' },
  'social.forbidden': { fr: 'Accès réservé à l’admin.', he: 'גישה למנהל בלבד.' },
};

// Noms des canaux Google Analytics, traduits
const CHANNELS = {
  'Organic Search': { fr: 'Recherche Google (gratuit)', he: 'חיפוש בגוגל (אורגני)' },
  Direct: { fr: 'Accès direct', he: 'כניסה ישירה' },
  Referral: { fr: 'Liens d’autres sites', he: 'קישורים מאתרים אחרים' },
  'Organic Social': { fr: 'Réseaux sociaux (gratuit)', he: 'רשתות חברתיות (אורגני)' },
  'Paid Social': { fr: 'Pub réseaux sociaux', he: 'פרסום ברשתות חברתיות' },
  'Paid Search': { fr: 'Pub Google', he: 'פרסום בגוגל' },
  Email: { fr: 'E-mail', he: 'אימייל' },
  Unassigned: { fr: 'Non défini', he: 'לא מוגדר' },
  'Cross-network': { fr: 'Multi-réseaux', he: 'רב-רשתות' },
  'Organic Video': { fr: 'Vidéo (gratuit)', he: 'וידאו (אורגני)' },
  'Organic Shopping': { fr: 'Shopping (gratuit)', he: 'קניות (אורגני)' },
  Display: { fr: 'Bannières', he: 'באנרים' },
  Affiliates: { fr: 'Affiliation', he: 'שותפים' },
  SMS: { fr: 'SMS', he: 'SMS' },
};
const DEVICES = {
  mobile: { fr: 'Mobile', he: 'נייד' },
  desktop: { fr: 'Ordinateur', he: 'מחשב' },
  tablet: { fr: 'Tablette', he: 'טאבלט' },
};

export function useAdminT() {
  const { currentLanguage } = useLanguage();
  const lang = currentLanguage === 'fr' ? 'fr' : 'he';
  const locale = lang === 'fr' ? 'fr-FR' : 'he-IL';
  const t = (key, vars) => {
    const entry = TEXTS[key];
    let s = entry ? entry[lang] : key;
    if (vars) Object.keys(vars).forEach((k) => { s = s.replace(`{${k}}`, vars[k]); });
    return s;
  };
  return {
    t,
    lang,
    dir: lang === 'fr' ? 'ltr' : 'rtl',
    locale,
    has: (key) => Boolean(TEXTS[key]),
    nf: (n) => (n == null ? '—' : Number(n).toLocaleString(locale)),
    fmtDay: (d) => new Date(`${d}T12:00:00`).toLocaleDateString(locale, { day: 'numeric', month: 'short' }),
    fmtDate: (d) => new Date(d).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' }),
    fmtTime: (d) => new Date(d).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }),
    dur: (s) => {
      const m = Math.floor(s / 60);
      const sec = Math.round(s % 60);
      if (lang === 'fr') return m ? `${m} min ${sec} s` : `${sec} s`;
      return m ? `${m} ד׳ ${sec} ש׳` : `${sec} ש׳`;
    },
    channel: (n) => (CHANNELS[n] ? CHANNELS[n][lang] : n),
    device: (n) => (DEVICES[n] ? DEVICES[n][lang] : n),
  };
}
