/* Infinity Planner — boot Productivité (root scopé).
 * Source : mireillembonda-coder/infinity-planner (lecture seule).
 * Persistance : localStorage `infinity-planner-v1`, IndexedDB `infinity-images`.
 */
export function startPlanner(root) {
  if (!root) throw new Error('startPlanner: root requis');
  const IP = (window.IP = window.IP || {});
  IP.root = root;
  IP.$ = function (id) {
    return id ? root.querySelector('#' + CSS.escape(id)) : null;
  };

  root.innerHTML = `<div class="planner-shell">
  <header class="top">
    <div class="toprow">
      <h1 class="logo"><svg viewBox="0 0 52 28" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" aria-hidden="true"><path d="M26 14c-5-7-10-10-15-10a10 10 0 0 0 0 20c5 0 10-3 15-10s10-10 15-10a10 10 0 0 1 0 20c-5 0-10-3-15-10z"/></svg>Infinity Planner</h1>
      <div class="actions">
        <button class="pill" id="today">Aujourd'hui</button>
        <button class="iconbtn" id="openSettings" aria-label="Réglages"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg></button>
      </div>
    </div>
    <div class="nav">
      <button class="iconbtn" id="back" aria-label="Retour à la boucle" hidden><svg viewBox="0 0 52 28" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" style="width:24px"><path d="M26 14c-5-7-10-10-15-10a10 10 0 0 0 0 20c5 0 10-3 15-10s10-10 15-10a10 10 0 0 1 0 20c-5 0-10-3-15-10z"/></svg></button>
      <button class="iconbtn" id="prev" aria-label="Précédent"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M15 6l-6 6 6 6"/></svg></button>
      <h2 id="navtitle"></h2>
      <button class="iconbtn" id="next" aria-label="Suivant"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M9 6l6 6-6 6"/></svg></button>
    </div>
  </header>

  <main class="body" id="view"></main>

  <nav class="tabs" role="tablist" aria-label="Sections">
    <button class="tab" role="tab" data-view="parcours"><svg viewBox="0 0 52 28" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M26 14c-5-7-10-10-15-10a10 10 0 0 0 0 20c5 0 10-3 15-10s10-10 15-10a10 10 0 0 1 0 20c-5 0-10-3-15-10z"/></svg>Parcours</button>
    <button class="tab" role="tab" data-view="mois"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>Mois</button>
    <button class="tab" role="tab" data-view="semaine"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/></svg>Semaine</button>
    <button class="tab" role="tab" data-view="jour"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>Jour</button>
  </nav>
</div>

<!-- Bienvenue -->
<div class="sheet" id="welcome" hidden>
  <form class="panel" id="welcomeForm">
    <p class="script big">Bienvenue</p>
    <h2>dans votre Infinity Planner</h2>
    <p>Planifiez avec intention : faites le bilan, trouvez votre vision, fixez vos grands objectifs, puis avancez mois après mois, semaine après semaine, jour après jour.</p>
    <label class="opt"><span>Votre prénom</span><span class="box"><input type="text" id="wName" placeholder="Prénom" autocomplete="given-name"></span></label>
    <div class="opt"><span>Votre version</span>
      <div class="skins">
        <button type="button" class="skinbtn" data-v="rose" aria-pressed="true"><i></i>Rose</button>
        <button type="button" class="skinbtn" data-v="bleu" aria-pressed="false"><i></i>Bleue</button>
      </div>
    </div>
    <button class="btn" type="submit">Commencer mon parcours</button>
  </form>
</div>

<!-- Réglages -->
<div class="sheet" id="settings" hidden>
  <div class="panel" role="dialog" aria-modal="true" aria-labelledby="setTitle">
    <div class="toprow"><h2 id="setTitle">Réglages</h2><button class="iconbtn" id="closeSettings" aria-label="Fermer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <label class="opt"><span>Prénom</span><span class="box"><input type="text" id="sName" placeholder="Prénom"></span></label>
    <div class="opt"><span>Version</span>
      <div class="skins">
        <button type="button" class="skinbtn" data-v="rose" aria-pressed="true"><i></i>Rose</button>
        <button type="button" class="skinbtn" data-v="bleu" aria-pressed="false"><i></i>Bleue</button>
      </div>
    </div>
    <label class="switch box"><span>Afficher le verset du jour</span><input type="checkbox" id="sVerse"></label>
    <label class="opt"><span>Colonnes de la semaine</span><span class="box"><select id="sLayout"><option value="vertical">Verticales (les jours côte à côte)</option><option value="horizontal">Horizontales (les jours l'un sous l'autre)</option></select></span></label>
    <label class="opt"><span>Monnaie (finances)</span><span class="box"><input type="text" id="sDevise" placeholder="FCFA, €, $…"></span></label>
    <div class="opt"><span>Cet agenda appartient à</span>
      <div class="box owner">
        <label>Nom<input type="text" id="o-nom" autocomplete="name"></label>
        <label>Téléphone<input type="text" id="o-tel" inputmode="tel" autocomplete="tel"></label>
        <label>Adresse mail<input type="text" id="o-mail" inputmode="email" autocomplete="email"></label>
        <label>Contacts<input type="text" id="o-contacts"></label>
      </div>
    </div>
    <div class="opt"><span>Sauvegarde</span>
      <p>Votre agenda est gardé sur ce téléphone. Faites une sauvegarde de temps en temps, surtout avant de changer de téléphone. Les photos du vision board sont incluses.</p>
      <div class="btns">
        <button class="btn ghost" id="exportBtn">Enregistrer une sauvegarde</button>
        <button class="btn ghost" id="importBtn">Restaurer une sauvegarde</button>
        <input type="file" id="importFile" accept="application/json,.json" hidden>
      </div>
    </div>
    <button class="btn" id="installBtn" hidden>Installer l'application sur ce téléphone</button>
    <div class="btns">
      <button class="btn danger" id="wipeBtn">Effacer tout l'agenda</button>
      <div class="confirm" id="wipeConfirm" hidden>
        <p>Tout ce que vous avez écrit, et les photos du vision board, seront effacés de ce téléphone. Cette action est définitive.</p>
        <button class="btn danger" id="wipeYes" style="border-color:var(--danger)">Oui, tout effacer</button>
        <button class="btn ghost" id="wipeNo">Annuler</button>
      </div>
    </div>
    <p class="fine">Infinity Planner · version 0.5<br>Versets : Bible Louis Segond 1910</p>
  </div>
</div>

<button class="mic" id="mic" type="button" aria-pressed="false" aria-label="Commande vocale : parler pour écrire ou ajouter un rendez-vous"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/></svg></button>
<div class="micbubble" id="micBubble" role="status" aria-live="polite" hidden></div>
<div class="toast" id="toast" hidden></div>`;

// ---- versets.js ----
// Versets du jour — Bible Louis Segond 1910 (domaine public).
// Un verset différent chaque jour, dans l'ordre de la liste.
window.VERSETS = [
  ["Recommande à l'Éternel tes œuvres, et tes projets réussiront.", "Proverbes 16:3"],
  ["Je puis tout par celui qui me fortifie.", "Philippiens 4:13"],
  ["Car je connais les projets que j'ai formés sur vous, dit l'Éternel, projets de paix et non de malheur, afin de vous donner un avenir et de l'espérance.", "Jérémie 29:11"],
  ["L'Éternel est mon berger : je ne manquerai de rien.", "Psaume 23:1"],
  ["Fortifie-toi et prends courage ! Ne t'effraie point et ne t'épouvante point, car l'Éternel, ton Dieu, est avec toi dans tout ce que tu entreprendras.", "Josué 1:9"],
  ["Confie-toi en l'Éternel de tout ton cœur, et ne t'appuie pas sur ta sagesse ; reconnais-le dans toutes tes voies, et il aplanira tes sentiers.", "Proverbes 3:5-6"],
  ["Mais ceux qui se confient en l'Éternel renouvellent leur force. Ils prennent le vol comme les aigles ; ils courent, et ne se lassent point.", "Ésaïe 40:31"],
  ["Cherchez premièrement le royaume et la justice de Dieu ; et toutes ces choses vous seront données par-dessus.", "Matthieu 6:33"],
  ["C'est ici la journée que l'Éternel a faite : qu'elle soit pour nous un sujet d'allégresse et de joie !", "Psaume 118:24"],
  ["Les bontés de l'Éternel ne sont pas épuisées, ses compassions ne sont pas à leur terme ; elles se renouvellent chaque matin.", "Lamentations 3:22-23"],
  ["Nous savons, du reste, que toutes choses concourent au bien de ceux qui aiment Dieu.", "Romains 8:28"],
  ["Enseigne-nous à bien compter nos jours, afin que nous appliquions notre cœur à la sagesse.", "Psaume 90:12"],
  ["Tout ce que vous faites, faites-le de bon cœur, comme pour le Seigneur et non pour des hommes.", "Colossiens 3:23"],
  ["Ne vous inquiétez de rien ; mais en toute chose faites connaître vos besoins à Dieu par des prières et des supplications, avec des actions de grâces.", "Philippiens 4:6"],
  ["Rendez grâces en toutes choses, car c'est à votre égard la volonté de Dieu en Jésus-Christ.", "1 Thessaloniciens 5:18"],
  ["Il y a un temps pour tout, un temps pour toute chose sous les cieux.", "Ecclésiaste 3:1"],
  ["Le cœur de l'homme médite sa voie, mais c'est l'Éternel qui dirige ses pas.", "Proverbes 16:9"],
  ["Écris la prophétie : grave-la sur des tables, afin qu'on la lise couramment.", "Habacuc 2:2"],
  ["Recommande ton sort à l'Éternel, mets en lui ta confiance, et il agira.", "Psaume 37:5"],
  ["Ne crains rien, car je suis avec toi ; ne promène pas des regards inquiets, car je suis ton Dieu ; je te fortifie, je viens à ton secours.", "Ésaïe 41:10"],
  ["Les projets de l'homme diligent ne mènent qu'à l'abondance.", "Proverbes 21:5"],
  ["Ne nous lassons pas de faire le bien ; car nous moissonnerons au temps convenable, si nous ne nous relâchons pas.", "Galates 6:9"],
  ["Ta parole est une lampe à mes pieds, et une lumière sur mon sentier.", "Psaume 119:105"],
  ["Venez à moi, vous tous qui êtes fatigués et chargés, et je vous donnerai du repos.", "Matthieu 11:28"],
  ["Car ce n'est pas un esprit de timidité que Dieu nous a donné, mais un esprit de force, d'amour et de sagesse.", "2 Timothée 1:7"],
  ["La joie de l'Éternel sera votre force.", "Néhémie 8:10"],
  ["Si l'Éternel ne bâtit la maison, ceux qui la bâtissent travaillent en vain.", "Psaume 127:1"],
  ["Si quelqu'un d'entre vous manque de sagesse, qu'il la demande à Dieu, qui donne à tous simplement et sans reproche, et elle lui sera donnée.", "Jacques 1:5"],
  ["Or la foi est une ferme assurance des choses qu'on espère, une démonstration de celles qu'on ne voit pas.", "Hébreux 11:1"],
  ["Fais de l'Éternel tes délices, et il te donnera ce que ton cœur désire.", "Psaume 37:4"],
  ["Dieu est pour nous un refuge et un appui, un secours qui ne manque jamais dans la détresse.", "Psaume 46:2"]
];

// ---- data.js ----
// Contenu fixe de l'Infinity Planner (textes repris du planner papier).
window.IP = window.IP || {};

IP.DOMAINES = [
  { k: 'spi', t: 'Ma Vie Spirituelle', d: 'Ma relation avec Dieu, mon engagement au sein de la communauté religieuse' },
  { k: 'qdv', t: 'Ma Qualité de Vie', d: 'Mon bien-être et état physique, moral, émotionnel et mon intégration sociale' },
  { k: 'fam', t: 'Mes Relations Familiales', d: 'Mes interactions avec ma famille proche et élargie' },
  { k: 'amo', t: 'Ma Vie Amoureuse', d: 'Mon équilibre émotionnel et mes interactions avec mon partenaire' },
  { k: 'pro', t: 'Mon Épanouissement Professionnel', d: 'Mon développement de carrière et ma satisfaction au travail' },
  { k: 'dev', t: 'Mon Développement Personnel', d: "L'acquisition de nouvelles connaissances, le développement de compétences et l'expression de mes talents" },
  { k: 'fin', t: 'Mes Finances', d: "Ma gestion financière et mes relations avec l'argent" },
  { k: 'prj', t: 'Mes Projets Personnels', d: "Mes initiatives d'entrepreneuriat, mes voyages, mes acquisitions et mes événements spéciaux" }
];

IP.PARCOURS = [
  { k: 'spi', t: 'Spirituel' }, { k: 'dev', t: 'Développement personnel' }, { k: 'rel', t: 'Relations' },
  { k: 'car', t: 'Carrière / Entreprise' }, { k: 'fin', t: 'Finances' }, { k: 'san', t: 'Santé' }
];

// Les questions les plus importantes de la vie (étape 2).
// ⚠️ Le texte de la question 7 n'a pas encore été recopié depuis le planner.
IP.QUESTIONS = [
  "Que voudrais-je vivre dans la vie si le temps et l'argent n'étaient pas un problème ?",
  "Qu'est-ce que je veux apporter à ce monde ?",
  "Qui suis-je ? Pourquoi suis-je ici ?",
  "Où vais-je ? Comment veux-je qu'on se souvienne de moi quand je ne serai plus là ?",
  "Si j'atteignais tous les objectifs de ma vie, que ressentirais-je ? Comment puis-je ressentir cela en cours de route ?",
  "Qu'est-ce qui est le plus important dans ma vie ? Qu'est-ce qui me valorise le plus ? Qu'est-ce qui me passionne le plus ?",
  "Question 7 (texte à recopier depuis le planner)",
  "À quoi ressemble une vie réussie pour moi ?",
  "Qu'est-ce que les autres admirent le plus chez moi ? Quel cadeau unique je veux partager avec le monde ? Quelles sont mes 5 valeurs principales ? Si ce n'est pas le cas, demandez maintenant à cinq personnes qui vous connaissent bien.",
  "Quelles sont mes 10 plus grandes réalisations dans la vie ?"
];

// L'itinéraire d'utilisation : les 8 étapes de la boucle.
IP.ETAPES = [
  { n: 1, t: 'Mon bilan de l\'année', s: 'Reconnaître ses succès et erreurs' },
  { n: 2, t: 'Conscience et découverte de soi', s: 'Comprendre ses valeurs et se redéfinir' },
  { n: 3, t: 'Énoncez votre mission et votre vision', s: 'Reprendre le contrôle de ses aspirations' },
  { n: 4, t: 'Fixez-vous de grands objectifs', s: 'Programmez votre esprit pour réussir' },
  { n: 5, t: 'Tableau de vision et déclaration de vie', s: "Fixez des priorités, créez l'harmonie à tous les niveaux" },
  { n: 6, t: 'Élaborez une stratégie claire', s: 'Laissez tomber votre ancienne histoire et créez-en une nouvelle' },
  { n: 7, t: "Passer à l'action", s: 'Visualisation quotidienne, bonnes habitudes, plan hebdomadaire' },
  { n: 8, t: 'Récompensez et célébrez-vous', s: 'Sentez-vous bien et manifestez rapidement' }
];

IP.POURQUOI = [
  ['Libération du passé', "L'Infinity Planner vous permet de vous détacher des limitations passées. En vous concentrant sur vos objectifs pour cette année, vous ouvrez la voie à de nouvelles opportunités."],
  ['Vision à long terme', 'Avec des sections dédiées aux objectifs, cet agenda vous aide à définir une vision claire pour l\'année. Engagez-vous dans des efforts significatifs qui résonnent avec vos aspirations personnelles.'],
  ['Flexibilité et tactique', "L'Infinity Planner offre un cadre flexible pour la gestion de vos tâches. Adaptez votre planification mensuelle et hebdomadaire selon vos priorités, tout en gardant une vue d'ensemble sur vos objectifs à long terme."],
  ['Gestion du temps efficace', 'En évaluant le temps dont vous disposez chaque jour et chaque semaine, vous pouvez planifier des événements et des activités qui vous rapprochent de vos objectifs.'],
  ['Visualisation du succès', 'Cet agenda vous encourage à visualiser vos principaux objectifs. En mémorisant vos aspirations, vous renforcez votre motivation et augmentez vos chances de réussite tout au long de l\'année.']
];

IP.HABITUDES = [['priere', 'Prière'], ['meditation', 'Méditation'], ['exercice', 'Exercice'], ['gratitude', 'Gratitude']];
IP.CARNET = [['idees', 'Idées'], ['gratitude', 'Gratitude'], ['victoires', 'Victoires'], ['notes', 'Notes'], ['organigramme', 'Organigramme du projet'], ['rappels', 'Rappels']];
IP.TRACKER = [['fin', 'Finances'], ['sante', 'Santé'], ['social', 'Social'], ['dev', 'Dev perso']];

IP.QUESTIONS_MOIS = [
  "Quelles sont les plus grandes perspectives que j'ai acquises au cours du mois dernier ?",
  "Comment me sens-je par rapport à mes progrès ce mois-ci ? Comment suis-je resté(e) dans le flux, en appréciant le voyage, quel qu'en soit le résultat ?",
  'Quels obstacles ou peurs ai-je rencontrés en moi-même ?',
  "Qu'ai-je appris en observant ma vibration émotionnelle au quotidien ? Quelle était l'émotion négative la plus courante ? Comment ai-je accepté, lâché prise et monté sur l'échelle émotionnelle ?",
  "Ai-je pleinement apprécié ce que je faisais ce mois-ci ? Étais-je vraiment « ici » ou simplement présent(e) ? Comment puis-je être plus présent(e) ?"
];

// Citations du planner (une par semaine, une par mois).
IP.CITATIONS = [
  ['La discipline est le pont entre les objectifs et les résultats.', 'Jim Rohn'],
  ["Grandir, c'est accepter une responsabilité plus grande que celle d'hier.", 'Paul Mbonda'],
  ["J'attire à moi ce à quoi je porte mon attention, mon énergie et ma concentration, que ce soit positif ou négatif.", 'Michael Losier'],
  ['Si quelque chose est suffisamment important, vous devez le faire même si les chances ne sont pas en votre faveur.', 'Elon Musk'],
  ["On ne mesure pas la réussite à ce qu'on a accompli, mais aux obstacles qu'on a surmontés.", 'Booker T. Washington'],
  ['Nous sommes tous responsables de toutes nos expériences.', 'Louise Hay'],
  ["Le bonheur n'est pas une destination. C'est un mode de vie.", 'Burton Hills'],
  ["Tout ce que vous créez dans votre vie, vous devez d'abord le créer dans votre imagination.", 'Tycho Photiou'],
  ["Ce n'est pas parce que les choses sont difficiles que nous n'osons pas, c'est parce que nous n'osons pas qu'elles sont difficiles.", 'Sénèque'],
  ["Nos plus grandes faiblesses résident dans l'abandon. La façon la plus sûre de réussir est toujours d'essayer une fois de plus.", 'Thomas Edison'],
  ["Soyez reconnaissant pour ce que vous avez, vous finirez par en avoir plus. Si vous vous concentrez sur ce que vous n'avez pas, vous n'en aurez jamais assez.", 'Oprah Winfrey'],
  ["Les personnes qui ont des objectifs clairs et écrits accomplissent bien plus en moins de temps que celles qui n'en ont pas ne pourraient jamais l'imaginer.", 'Brian Tracy'],
  ["On ne peut pas revenir en arrière et changer le début, mais on peut commencer là où on est et changer la fin.", 'C.S. Lewis'],
  ['Vous êtes la seule personne qui crée votre réalité.', 'Rhonda Byrne'],
  ["Faire de son mieux n'est pas suffisant. Il faut savoir quoi faire, puis faire de son mieux.", 'W. Edwards Deming'],
  ["L'homme, seul, a le pouvoir de transformer ses pensées en réalité physique ; l'homme, seul, peut rêver et réaliser ses rêves.", 'Napoleon Hill'],
  ['Des questions de qualité créent une vie de qualité. Les personnes qui réussissent posent de meilleures questions et, par conséquent, obtiennent de meilleures réponses.', 'Tony Robbins'],
  ["Tout le monde visualise, qu'il le sache ou non. La visualisation est le grand secret de la réussite.", 'Geneviève Behrend'],
  ['La volonté de gagner ne signifie rien sans la volonté de se préparer.', 'Juma Ikangaa'],
  ["Je peux accepter l'échec, tout le monde échoue à quelque chose. Mais je ne peux pas accepter de ne pas essayer.", 'Michael Jordan'],
  ["J'ai décidé d'être heureux, car c'est bon pour ma santé.", 'Voltaire'],
  ["Une pensée positive est 100 fois plus puissante qu'une pensée négative.", 'Rhonda Byrne']
];
IP.CITATIONS_MOIS = [
  ["Une vie productive commence par des priorités clairement posées, avant que la journée ne s'impose à vous.", 'Juliana Ondo'],
  ["L'efficacité, c'est faire les choses correctement ; l'efficience, c'est faire les bonnes choses.", 'Peter Drucker'],
  ['La chose la plus importante est de garder la chose la plus importante comme la chose la plus importante.', 'Stephen R. Covey'],
  ["Le succès n'est pas final, l'échec n'est pas fatal : c'est le courage de continuer qui compte.", 'Winston Churchill'],
  ["Vous n'avez pas besoin de voir tout l'escalier, commencez juste par la première marche.", 'Martin Luther King Jr.'],
  ['Chérissez vos visions et vos rêves, car ils sont les enfants de votre âme, les plans de vos plus grandes réussites.', 'Napoleon Hill']
];
IP.CITATION_BILAN = ['Plus vous louez et célébrez votre vie, plus il y a de choses à célébrer dans la vie.', 'Oprah Winfrey'];

// ---- store.js ----
// Données de l'agenda : gardées sur le téléphone (localStorage pour le texte,
// IndexedDB pour les images du vision board).
(function () {
  'use strict';
  var KEY = 'infinity-planner-v1';

  function blank() {
    return {
      v: 2,
      profile: { name: '', skin: 'rose', verse: true, started: false, weekLayout: 'vertical', devise: 'FCFA', owner: {} },
      view: 'parcours', step: 0, moisTab: 'objectifs',
      years: {}, months: {}, weeks: {}, days: {}
    };
  }

  // Ancienne version 0.1 -> 0.2
  function migrate(s) {
    if (!s || !s.profile) return blank();
    if (s.v === 2) return s;
    var n = blank();
    n.profile = Object.assign(n.profile, s.profile);
    Object.keys(s.days || {}).forEach(function (k) {
      var d = s.days[k], nd = { h: {}, d: {}, verse: d.verse || '', merci: d.merci || ['', '', ''], note: d.note || '' };
      (d.slots || []).forEach(function (sl) {
        if (!sl.t) return;
        var hr = parseInt((sl.h || '').slice(0, 2), 10);
        if (hr >= 6 && hr <= 22 && !nd.h[hr]) { nd.h[hr] = sl.t; nd.d[hr] = !!sl.d; }
        else nd.note = (nd.note ? nd.note + '\n' : '') + (sl.h ? sl.h + ' ' : '') + sl.t;
      });
      n.days[k] = nd;
    });
    Object.keys(s.week || {}).forEach(function (k) {
      var w = s.week[k], d = n.days[k] || (n.days[k] = { h: {}, d: {}, verse: '', merci: ['', '', ''], note: '' });
      var extra = [w.p && 'Priorité : ' + w.p, w.r && 'Rendez-vous : ' + w.r, w.n].filter(Boolean).join('\n');
      if (extra) d.note = (d.note ? d.note + '\n' : '') + extra;
    });
    Object.keys(s.months || {}).forEach(function (k) {
      var m = s.months[k];
      n.months[k] = { goals: (m.goals || []).filter(function (g) { return g.o; }).slice(0, 3).map(function (g) {
        return { t: g.o, why: '', reward: '', tasks: [g.a || '', '', '', ''], td: [false, false, false, false], ok: !!g.d };
      }) };
    });
    return n;
  }

  var S;
  try { S = migrate(JSON.parse(localStorage.getItem(KEY))); } catch (e) { S = blank(); }

  var timer = null;
  function saveNow() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); }
    catch (e) { IP.toast && IP.toast("Enregistrement impossible : la mémoire du téléphone est peut-être pleine."); }
  }
  function save() { clearTimeout(timer); timer = setTimeout(saveNow, 250); }
  window.addEventListener('pagehide', saveNow);
  document.addEventListener('visibilitychange', function () { if (document.hidden) saveNow(); });
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}

  // Lire / écrire par chemin : "years.2027.bilan.real"
  function get(path) {
    var o = S, p = path.split('.');
    for (var i = 0; i < p.length; i++) { if (o == null) return undefined; o = o[p[i]]; }
    return o;
  }
  function set(path, val) {
    var o = S, p = path.split('.');
    for (var i = 0; i < p.length - 1; i++) {
      if (o[p[i]] == null || typeof o[p[i]] !== 'object') o[p[i]] = /^\d+$/.test(p[i + 1]) ? [] : {};
      o = o[p[i]];
    }
    o[p[p.length - 1]] = val;
    save();
  }

  // ---------- Images (vision board) ----------
  var dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise(function (ok, ko) {
      var r = indexedDB.open('infinity-images', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('img'); };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { ko(r.error); };
    });
    return dbp;
  }
  function tx(mode, fn) {
    return db().then(function (d) {
      return new Promise(function (ok, ko) {
        var t = d.transaction('img', mode), st = t.objectStore('img'), res = fn(st);
        t.oncomplete = function () { ok(res && res.result); };
        t.onerror = function () { ko(t.error); };
      });
    });
  }
  var images = {
    put: function (id, dataUrl) { return tx('readwrite', function (st) { st.put(dataUrl, id); }); },
    get: function (id) { return tx('readonly', function (st) { return st.get(id); }); },
    del: function (id) { return tx('readwrite', function (st) { st.delete(id); }); },
    all: function () {
      return db().then(function (d) {
        return new Promise(function (ok) {
          var out = {}, c = d.transaction('img').objectStore('img').openCursor();
          c.onsuccess = function () { var cur = c.result; if (cur) { out[cur.key] = cur.value; cur.continue(); } else ok(out); };
          c.onerror = function () { ok(out); };
        });
      }).catch(function () { return {}; });
    },
    clear: function () { return tx('readwrite', function (st) { st.clear(); }); }
  };

  IP.store = {
    get state() { return S; },
    replace: function (s) { S = migrate(s); saveNow(); },
    reset: function () { var p = S.profile; S = blank(); S.profile = p; saveNow(); },
    blank: blank, get: get, set: set, save: save, saveNow: saveNow, images: images
  };
})();

// ---- ui.js ----
// Petits outils d'affichage partagés par tous les écrans.
(function () {
  'use strict';
  var st = IP.store;

  var e = IP.e = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  };
  var uid = 0;
  function id(path) { return 'f' + (++uid) + '-' + path.replace(/[^a-z0-9]/gi, '-'); }
  function val(path) { var v = st.get(path); return v == null ? '' : v; }

  // ---------- Dates ----------
  IP.today = function () { var d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  IP.iso = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  IP.fromIso = function (s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +(p[2] || 1)); };
  IP.mkey = function (d) { return IP.iso(d).slice(0, 7); };
  IP.monday = function (d) { var x = new Date(d); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; };
  IP.addDays = function (d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; };
  IP.fmt = {
    month: new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }),
    monthOnly: new Intl.DateTimeFormat('fr-FR', { month: 'long' }),
    day: new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }),
    short: new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric' }),
    dm: new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' }),
    num: new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
  };
  IP.HOURS = []; for (var h = 6; h <= 22; h++) IP.HOURS.push(h);

  // ---------- Champs reliés aux données (data-bind) ----------
  IP.inp = function (path, ph, cls, type) {
    return '<input type="' + (type || 'text') + '" id="' + id(path) + '" class="' + (cls || '') + '" placeholder="' + e(ph || '') + '" value="' + e(val(path)) + '" data-bind="' + path + '" aria-label="' + e(ph || '') + '">';
  };
  IP.area = function (path, ph, rows) {
    return '<textarea id="' + id(path) + '" rows="' + (rows || 3) + '" placeholder="' + e(ph || '') + '" data-bind="' + path + '" aria-label="' + e(ph || '') + '">' + e(val(path)) + '</textarea>';
  };
  IP.chk = function (path, label) {
    return '<input type="checkbox" id="' + id(path) + '" data-bind="' + path + '" aria-label="' + e(label || 'Fait') + '"' + (st.get(path) ? ' checked' : '') + '>';
  };

  // Liste numérotée : 1 ____ 2 ____
  IP.numList = function (base, n, ph) {
    var out = '<div class="card list">';
    for (var i = 0; i < n; i++) out += '<div class="lrow"><span class="num">' + (i + 1) + '</span>' + IP.inp(base + '.' + i, ph || '') + '</div>';
    return out + '</div>';
  };
  // Deux colonnes du planner (ex. « Compétences » / « Comment et de qui ») : sur téléphone, l'une sous l'autre.
  // Deux colonnes du planner côte à côte (ex. « Compétences » | « Comment et de qui »), comme sur le papier.
  IP.twoCol = function (baseA, baseB, n, la, lb) {
    var out = '<div class="card two"><div class="twohead"><span>' + e(la) + '</span><span>' + e(lb) + '</span></div>';
    for (var i = 0; i < n; i++) {
      out += '<div class="tworow"><span class="num">' + (i + 1) + '</span>' + IP.inp(baseA + '.' + i, '') + '<span class="sq" aria-hidden="true"></span>' + IP.inp(baseB + '.' + i, '') + '</div>';
    }
    return out + '</div>';
  };
  IP.ribbon = function (t) { return '<h2 class="ribbon"><span>' + e(t) + '</span></h2>'; };
  IP.block = function (title, body, opts) {
    opts = opts || {};
    var head = '<h3 class="bhead">' + (opts.icon ? '<span class="bicon" aria-hidden="true">' + opts.icon + '</span>' : '') + '<span>' + e(title) + '</span></h3>';
    var sub = opts.sub ? '<p class="bsub">' + opts.sub + '</p>' : '';
    if (opts.fold) return '<details class="sec fold"' + (opts.open ? ' open' : '') + '><summary>' + head + '</summary>' + sub + body + '</details>';
    return '<section class="sec">' + head + sub + body + '</section>';
  };
  IP.quote = function (q) { return q ? '<figure class="quote"><blockquote>« ' + e(q[0]) + ' »</blockquote><figcaption>' + e(q[1]) + '</figcaption></figure>' : ''; };

  function grow(t) { t.style.height = 'auto'; t.style.height = (t.scrollHeight + 2) + 'px'; }
  IP.bind = function (root, onChange) {
    root.querySelectorAll('[data-bind]').forEach(function (inp) {
      var path = inp.getAttribute('data-bind');
      if (inp.tagName === 'TEXTAREA') grow(inp);
      var ev = (inp.type === 'checkbox' || inp.type === 'range' || inp.tagName === 'SELECT' || inp.type === 'date') ? 'change' : 'input';
      if (inp.type === 'range') inp.addEventListener('input', function () { var o = inp.parentNode.querySelector('output'); if (o) o.textContent = inp.value; });
      inp.addEventListener(ev, function () {
        var v = inp.type === 'checkbox' ? inp.checked : (inp.type === 'range' ? +inp.value : inp.value);
        st.set(path, v);
        if (inp.tagName === 'TEXTAREA') grow(inp);
        if (inp.type === 'checkbox') { var r = inp.closest('.done-able'); if (r) r.classList.toggle('done', inp.checked); }
        if (onChange) onChange(path, v, inp);
      });
    });
    root.querySelectorAll('textarea').forEach(function (t) { if (!t.dataset.bind) grow(t); });
  };

  // ---------- Messages ----------
  var tt;
  IP.toast = function (msg) {
    var t = IP.$('toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(tt); tt = setTimeout(function () { t.hidden = true; }, 2800);
  };

  // ---------- Minuteur 90 secondes (étape 2) ----------
  IP.timer = function (btn, secs) {
    if (btn._t) { clearInterval(btn._t); btn._t = null; btn.textContent = '⏱ ' + secs + ' s'; btn.classList.remove('on'); return; }
    var left = secs; btn.classList.add('on'); btn.textContent = '⏱ ' + left + ' s';
    btn._t = setInterval(function () {
      left--; btn.textContent = '⏱ ' + left + ' s';
      if (left <= 0) {
        clearInterval(btn._t); btn._t = null; btn.classList.remove('on'); btn.textContent = '✓ Temps écoulé';
        try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {}
      }
    }, 1000);
  };

  // Verset du jour (Louis Segond) et citation de la semaine
  IP.verseFor = function (d) {
    var V = window.VERSETS || []; if (!V.length) return ['', ''];
    var n = Math.floor((d - new Date(2025, 0, 1)) / 864e5);
    return V[((n % V.length) + V.length) % V.length];
  };
  IP.quoteForWeek = function (mon) {
    var n = Math.floor((mon - new Date(2025, 0, 6)) / (7 * 864e5)), Q = IP.CITATIONS;
    return Q[((n % Q.length) + Q.length) % Q.length];
  };
  IP.quoteForMonth = function (d) {
    var Q = IP.CITATIONS_MOIS, n = d.getFullYear() * 12 + d.getMonth();
    return Q[n % Q.length];
  };

  // Réduit une photo avant de la garder (pour ne pas remplir le téléphone)
  IP.shrinkImage = function (file, max) {
    return new Promise(function (ok, ko) {
      var r = new FileReader();
      r.onload = function () {
        var img = new Image();
        img.onload = function () {
          var s = Math.min(1, (max || 1200) / Math.max(img.width, img.height));
          var c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          ok(c.toDataURL('image/jpeg', 0.82));
        };
        img.onerror = ko; img.src = r.result;
      };
      r.onerror = ko; r.readAsDataURL(file);
    });
  };
})();

// ---- parcours.js ----
// Le parcours Infinity : la boucle et ses 8 étapes (début du planner).
(function () {
  'use strict';
  var st = IP.store, e = IP.e;

  function Y() { return IP.year(); }
  function base() { return 'years.' + Y(); }
  function yd() { var s = st.state; if (!s.years[Y()]) s.years[Y()] = {}; return s.years[Y()]; }
  function stepDone(n) { return !!(yd().steps || {})[n]; }

  // ---------- La boucle ----------
  function loopSvg() {
    var W = 340, H = 170, cx = W / 2, cy = H / 2, a = 150, pts = [];
    function P(t) { var d = 1 + Math.sin(t) * Math.sin(t); return [cx + a * Math.cos(t) / d, cy + 1.45 * a * Math.sin(t) * Math.cos(t) / d]; }
    for (var i = 0; i <= 200; i++) pts.push(P(i / 200 * 2 * Math.PI));
    var path = 'M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' L') + 'Z';
    var nodes = '';
    // 1 à 4 sur la boucle de gauche, 5 à 8 sur la boucle de droite
    var ts = [2.35, 2.95, 3.55, 4.1, 5.35, 5.95, 0.4, 0.95];
    ts.forEach(function (t, i) {
      var p = P(t), n = i + 1, done = stepDone(n);
      nodes += '<g class="node' + (done ? ' done' : '') + '" data-step="' + n + '" tabindex="0" role="button" aria-label="Étape ' + n + ' : ' + e(IP.ETAPES[i].t) + '">' +
        '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="15"/>' +
        '<text x="' + p[0].toFixed(1) + '" y="' + (p[1] + 5).toFixed(1) + '">' + (done ? '✓' : n) + '</text></g>';
    });
    return '<svg class="loop" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="La boucle Infinity et ses 8 étapes">' +
      '<path d="' + path + '" class="track"/>' + nodes + '</svg>';
  }

  function home(root) {
    var done = IP.ETAPES.filter(function (x) { return stepDone(x.n); }).length;
    var name = st.state.profile.name;
    var html = '<section class="hero">' +
      '<p class="script">' + (name ? 'Bienvenue, ' + e(name) : 'Planifier avec intention') + '</p>' +
      '<h2 class="herotitle">Mon parcours ' + Y() + '</h2>' + loopSvg() +
      '<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="8" aria-valuenow="' + done + '"><i style="width:' + (done / 8 * 100) + '%"></i></div>' +
      '<p class="muted center">Checklist de progression : ' + done + ' étape' + (done > 1 ? 's' : '') + ' sur 8</p>' +
      '<div class="mantras"><span>Se sentir bien, être dans un état positif</span><span>Laisser prise et lâcher prise</span><span>Profitez du voyage</span></div>' +
      '</section>';
    // « Inscrivez votre énoncé de vision au début de votre agenda » (page 4 du planner)
    var v = yd();
    if (v.vision || v.mission) {
      html += '<section class="card pad readback">' +
        (v.vision ? '<p class="script mid">Ma Déclaration de vie</p><p>' + e(v.vision) + '</p>' : '') +
        (v.mission ? '<p class="script mid">Ma déclaration de Mission</p><p>' + e(v.mission) + '</p>' : '') + '</section>';
    }
    html += '<section class="sec"><h3 class="bhead"><span>Itinéraire d\'utilisation</span></h3><ol class="steps">' +
      IP.ETAPES.map(function (x) {
        return '<li><button class="stepcard' + (stepDone(x.n) ? ' done' : '') + '" data-step="' + x.n + '"><span class="pin">' + (stepDone(x.n) ? '✓' : x.n) + '</span>' +
          '<span class="stxt"><b>' + e(x.t.replace("l'année", "l'année " + (Y() - 1))) + '</b><small>' + e(x.s) + '</small></span><span class="chev" aria-hidden="true">›</span></button></li>';
      }).join('') + '</ol></section>';
    html += IP.block('Pourquoi choisir l\'Infinity Planner ?', '<div class="why">' + IP.POURQUOI.map(function (p, i) {
      return '<div><span class="pin sm">' + (i + 1) + '</span><b>' + e(p[0]) + '</b><p>' + e(p[1]) + '</p></div>';
    }).join('') + '</div>', { fold: true });
    root.innerHTML = html;
    root.querySelectorAll('[data-step]').forEach(function (b) {
      function go() { IP.go('parcours', +b.dataset.step); }
      b.addEventListener('click', go);
      b.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } });
    });
  }

  // ---------- Étapes ----------
  var B; // chemin de l'année

  function s1() {
    var y0 = Y() - 1;
    var h = IP.ribbon('Bilan de ' + y0) +
      '<p class="lead">Une réflexion complète sur vos réussites et défis dans toutes les sphères de votre vie, pour évaluer vos progrès et préparer un avenir encore plus éclairé.</p>';
    h += '<h3 class="script big">Mon année ' + y0 + '</h3>';
    IP.DOMAINES.forEach(function (d) { h += IP.block(d.t, IP.area(B + '.bilan.dom.' + d.k, 'Comment s\'est passée mon année ?', 3), { sub: '(' + e(d.d) + ')' }); });
    [['real', 'Réalisations et moments inoubliables'], ['defis', 'Défis et épreuves rencontrés'], ['lecons', 'Leçons retenues de ' + y0],
     ['grace', 'Mes actions de grâce (Gratitude pour…)'], ['ameliorer', 'Aspects à améliorer'], ['aspire', 'Amélioration pour l\'année ' + Y()]]
      .forEach(function (x) { h += IP.block(x[1], IP.area(B + '.bilan.' + x[0], '', 4)); });
    return h;
  }

  function s2() {
    var h = IP.ribbon('Conscience et découverte de soi');
    h += '<p class="lead">Pour faire cet exercice, utilisez un minuteur et accordez-vous un maximum de 90 secondes pour réfléchir sur chaque question.</p>';
    h += '<h3 class="bhead"><span>Les questions les plus importantes de la vie</span></h3>';
    IP.QUESTIONS.forEach(function (q, i) {
      h += '<section class="sec qcard"><div class="qhead"><p class="q"><b>' + (i + 1) + '.</b> ' + e(q) + '</p><button class="timer" data-timer>⏱ 90 s</button></div>' +
        IP.area(B + '.conscience.' + i, 'Ma réponse…', 3) + '</section>';
    });
    return h;
  }

  function answers(list) {
    var c = yd().conscience || [];
    return '<details class="peek"><summary>Revoir mes réponses (questions ' + list.join(', ') + ')</summary>' + list.map(function (n) {
      return '<p><b>' + n + '.</b> ' + e(IP.QUESTIONS[n - 1]) + '<br><span class="ans">' + (c[n - 1] ? e(c[n - 1]) : '<i>Pas encore de réponse</i>') + '</span></p>';
    }).join('') + '</details>';
  }

  function s3() {
    var h = IP.ribbon('Déclaration de mission et de vision');
    h += IP.block('Définissez et élaborez votre déclaration de vision',
      '<ol class="howto"><li><b>Étape 1 :</b> Après avoir répondu aux questions 1, 2, 4, 6, 7 et 8, définissez et élaborez votre vision de vie en un ou deux paragraphes. Votre vision décrit ce que vous aimez faire, être, donner, créer, ressentir ou partager.</li>' +
      '<li><b>Étape 2 :</b> Ma vision est-elle chargée d\'émotion ? M\'incite-t-elle à agir ?</li><li><b>Étape 3 :</b> Ma vision est-elle spécifique ? Est-elle mesurable ?</li></ol>' +
      '<p class="muted">Créez quelque chose qui vous inspire et n\'essayez pas de le rendre parfait. Il n\'y a pas de bonne ou de mauvaise façon de décrire votre vision ultime.</p>' +
      answers([1, 2, 4, 6, 7, 8]) +
      '<p class="script mid">Ma Déclaration de vie</p><p class="muted">Comment j\'aimerais que ma vie soit</p>' + IP.area(B + '.vision', 'Ma vision…', 5), { icon: '👁' });
    h += IP.block('Définissez et réduisez votre énoncé de mission',
      '<p>Un énoncé de mission définit votre essence et l\'empreinte que vous souhaitez laisser sur le monde. L\'énoncé de mission qui vous convient vous inspirera à sortir du lit avec passion pour vivre votre objectif.</p>' +
      '<ol class="howto"><li><b>Étape 1 :</b> Identifiez vos réussites passées (vérifiez la question 10).</li><li><b>Étape 2 :</b> Identifiez vos valeurs fondamentales (questions 6, 7 et 9).</li></ol>' +
      answers([6, 7, 9, 10]) +
      '<p class="script mid">Ma déclaration de Mission</p><p class="muted">Comment je veux contribuer à ce monde</p>' + IP.area(B + '.mission', 'Ma mission…', 4), { icon: '🎯' });
    h += IP.ribbon('Créez votre déclaration de vie');
    h += '<p class="lead">Utilisez vos cinq sens pour décrire votre environnement. Précisez vos revenus et la valeur que vous offrez. Élaborez sur la santé, les finances, les loisirs, les affaires, la famille et la vie spirituelle. Exprimez votre amour pour la vie, votre confiance et votre état d\'esprit. Imaginez-le comme un film captivant que vous souhaitez relire et visualiser chaque jour.</p><p class="muted">N\'oubliez pas d\'utiliser les verbes au présent.</p>';
    h += '<section class="sec"><div class="card pad lined"><p class="script mid">Je suis si reconnaissant(e) que…</p>' + IP.area(B + '.declaration', '…', 10) + '</div></section>';
    return h;
  }

  function goals() { var g = yd().goals || {}; var out = []; IP.DOMAINES.forEach(function (d) { (g[d.k] || []).forEach(function (x, i) { if (x && x.t) out.push({ k: d.k, i: i, g: x, dom: d.t }); }); }); return out; }
  function score(g) { return (+g.c || 0) + (+g.l || 0) + (+g.e || 0); }
  function top5() { return goals().filter(function (x) { return score(x.g) > 0; }).sort(function (a, b) { return score(b.g) - score(a.g); }).slice(0, 5); }

  function s4() {
    var h = IP.ribbon('Mon parcours');
    IP.PARCOURS.forEach(function (p) {
      h += IP.block(p.t, '<div class="card pad stack3">' +
        '<label>Mon état actuel ?' + IP.area(B + '.parcours.' + p.k + '.a', '', 2) + '</label>' +
        '<label>Ma destination ?' + IP.area(B + '.parcours.' + p.k + '.d', '', 2) + '</label>' +
        '<label>Comment réussir cela ?' + IP.area(B + '.parcours.' + p.k + '.c', '', 2) + '</label></div>', { fold: true });
    });
    h += IP.ribbon('Fixation d\'objectifs');
    h += '<p class="lead">Si rien ne vous limitait et que l\'échec n\'était pas une option, que voudriez-vous accomplir dans les 20 à 50 prochaines années ? Imaginez grand et listez vos objectifs majeurs dans tous les domaines de votre vie : spiritualité, santé, relations, travail & affaires, finances, développement personnel et même loisirs.</p>';
    var g = yd().goals || {};
    IP.DOMAINES.forEach(function (d) {
      var list = g[d.k] || [], n = Math.max(4, list.length), rows = '';
      for (var i = 0; i < n; i++) rows += '<div class="lrow"><span class="num">' + (i + 1) + '</span>' + IP.inp(B + '.goals.' + d.k + '.' + i + '.t', 'Objectif') + '</div>';
      h += IP.block(d.t, '<div class="card list">' + rows + '</div><button class="add" data-addgoal="' + d.k + '" data-n="' + n + '">+ Ajouter un objectif</button>', { fold: true, open: d.k === 'spi' });
    });
    h += '<div id="cle"></div>';
    h += IP.ribbon('Éliminez les blocages et les distractions');
    h += IP.block('Libérez votre vrai potentiel', '<p class="muted">Affirmations positives à répéter quotidiennement :</p>' + IP.numList(B + '.affirm', 10, 'Je suis…') +
      '<p class="muted">Mes actions à entreprendre pour éliminer les distractions :</p>' + IP.numList(B + '.distract', 8, ''), { icon: '🌳' });
    return h;
  }

  // Évaluation Cœur · Levier · Échéance, top 5, à éviter, récompenses
  function renderCle(root) {
    var box = root.querySelector('#cle'); if (!box) return;
    var all = goals(), t5 = top5(), inTop = {};
    t5.forEach(function (x) { inTop[x.k + x.i] = true; });
    var opts = function (v) { var o = '<option value="">–</option>'; for (var i = 0; i <= 10; i++) o += '<option' + (String(v) === String(i) ? ' selected' : '') + '>' + i + '</option>'; return o; };
    var h = IP.ribbon('Les 5 qui comptent vraiment');
    h += '<p class="lead">Parmi tous les objectifs que tu souhaites atteindre, quels sont les 5 qui comptent vraiment pour toi cette année ? Évalue chaque objectif selon 3 critères :</p>' +
      '<ul class="cle"><li><b>C — Cœur :</b> Est-ce que cet objectif me tient profondément à cœur ?</li><li><b>L — Levier :</b> Va-t-il avoir un impact positif sur plusieurs domaines de ma vie ?</li><li><b>É — Échéance :</b> Puis-je réellement l\'atteindre en ' + Y() + ' ?</li></ul>' +
      '<p class="muted">Additionne tes scores sur 30 : les 5 objectifs ayant les scores les plus élevés sont retenus automatiquement.</p>';
    if (!all.length) h += '<p class="empty">Écrivez d\'abord vos objectifs dans « Fixation d\'objectifs » ci-dessus : ils apparaîtront ici pour être notés.</p>';
    else {
      h += '<div class="scroll-x"><table class="cletab"><thead><tr><th>Objectif</th><th>Cœur<br>/10</th><th>Levier<br>/10</th><th>Échéance<br>/10</th><th>Score<br>/30</th></tr></thead><tbody>' +
        all.map(function (x) {
          var p = B + '.goals.' + x.k + '.' + x.i;
          return '<tr class="' + (inTop[x.k + x.i] ? 'istop' : '') + '"><td>' + e(x.g.t) + '<small>' + e(x.dom) + '</small></td>' +
            ['c', 'l', 'e'].map(function (c) { return '<td><select data-bind="' + p + '.' + c + '" aria-label="' + c + '">' + opts(x.g[c]) + '</select></td>'; }).join('') +
            '<td class="score">' + (score(x.g) || '–') + (inTop[x.k + x.i] ? ' ★' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }
    h += IP.block('Mes 5 objectifs principaux pour ' + Y(), t5.length ? '<div class="card list">' + t5.map(function (x, n) {
      var p = B + '.goals.' + x.k + '.' + x.i;
      return '<div class="lrow"><span class="num">' + (n + 1) + '</span><div class="pair"><b class="gt">' + e(x.g.t) + '</b>' + IP.inp(p + '.why', 'Pourquoi ? Est-ce que mon cœur le désire vraiment ?', 'sub') + '</div></div>';
    }).join('') + '</div>' : '<p class="empty">Notez vos objectifs ci-dessus pour voir apparaître vos 5 priorités.</p>', { icon: '🏆' });
    var rest = all.filter(function (x) { return !inTop[x.k + x.i]; });
    if (t5.length && rest.length) h += IP.block('À éviter à tout prix', '<p class="muted">Tout ce qui n\'est pas dans vos 5 objectifs principaux devient votre liste « À éviter à tout prix ». Ces choses ne retiennent pas votre attention tant que vos 5 objectifs principaux ne sont pas atteints. Êtes-vous déterminé(e) à ne rien faire de tout cela d\'ici là ? Si non, revoyez vos notes ci-dessus.</p><ul class="avoid">' +
      rest.map(function (x) { return '<li>' + e(x.g.t) + '</li>'; }).join('') + '</ul>', { fold: true });
    if (t5.length) h += IP.block('Fixez des récompenses si vous atteignez vos objectifs', '<p class="muted">Célébrez le succès et récompensez-vous pour vos progrès.</p><div class="card list">' + t5.map(function (x, n) {
      var p = B + '.goals.' + x.k + '.' + x.i;
      return '<div class="lrow done-able' + (x.g.ok ? ' done' : '') + '"><span class="num">' + (n + 1) + '</span><div class="pair"><b class="gt">' + e(x.g.t) + '</b>' + IP.inp(p + '.reward', 'Récompense après l\'atteinte', 'sub') + '</div>' + IP.chk(p + '.ok', 'Objectif atteint') + '</div>';
    }).join('') + '</div>', { icon: '🎁' });
    box.innerHTML = h;
    IP.bind(box, function (path) { if (/\.(c|l|e)$/.test(path)) renderCle(root); });
  }

  function s5() {
    var h = IP.ribbon('Vision board');
    h += '<p class="lead">Profitez de cet espace pour réunir des images, des citations et des symboles qui vous motivent et vous orientent vers vos rêves, avec l\'objectif de rendre vos désirs visibles à court, moyen ou long terme, afin de vous aider à rester motivé(e) et à passer à l\'action.</p>';
    var items = yd().board || [];
    h += '<div class="board" id="board">' + items.map(function (it, i) {
      return '<figure class="tile' + (it.img ? '' : ' txt') + '" data-i="' + i + '">' + (it.img ? '<img alt="" data-img="' + it.id + '">' : '') +
        '<figcaption>' + (it.img ? IP.inp(B + '.board.' + i + '.text', 'Légende') : IP.area(B + '.board.' + i + '.text', 'Une citation, un mot, un rêve…', 3)) + '</figcaption>' +
        '<button class="del" data-del="' + i + '" aria-label="Retirer">×</button></figure>';
    }).join('') + '</div>' + (items.length ? '' : '<p class="empty">Votre tableau est vide. Ajoutez une photo de votre galerie ou une phrase qui vous inspire.</p>');
    h += '<div class="btnrow"><button class="btn" id="addPhoto">+ Ajouter des photos</button><button class="btn ghost" id="addText">+ Ajouter une citation</button><input type="file" id="photoIn" accept="image/*" multiple hidden></div>';
    var v = yd();
    h += IP.ribbon('Ma déclaration de vie');
    h += '<p class="muted center">À relire et visualiser chaque jour.</p>';
    h += '<div class="card pad readback">' +
      (v.vision ? '<p class="script mid">Ma vision</p><p>' + e(v.vision) + '</p>' : '') +
      (v.mission ? '<p class="script mid">Ma mission</p><p>' + e(v.mission) + '</p>' : '') +
      (v.declaration ? '<p class="script mid">Je suis si reconnaissant(e) que…</p><p>' + e(v.declaration) + '</p>' : '') +
      (!v.vision && !v.mission && !v.declaration ? '<p class="empty">Écrivez votre déclaration à l\'étape 3 : elle s\'affichera ici.</p><button class="btn ghost" data-goto="3">Aller à l\'étape 3</button>' : '') + '</div>';
    return h;
  }
  function boardAfter(root) {
    root.querySelectorAll('img[data-img]').forEach(function (img) {
      st.images.get(img.dataset.img).then(function (src) { if (src) img.src = src; });
    });
    var fileIn = root.querySelector('#photoIn');
    root.querySelector('#addPhoto').addEventListener('click', function () { fileIn.click(); });
    fileIn.addEventListener('change', function () {
      var files = Array.prototype.slice.call(fileIn.files || []); if (!files.length) return;
      var v = yd(); v.board = v.board || [];
      Promise.all(files.map(function (f) {
        return IP.shrinkImage(f, 1200).then(function (data) {
          var id = 'img' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
          return st.images.put(id, data).then(function () { v.board.push({ id: id, img: true, text: '' }); });
        });
      })).then(function () { st.save(); IP.render(); IP.toast('Photo ajoutée au vision board.'); })
        .catch(function () { IP.toast("Cette image n'a pas pu être ajoutée."); });
    });
    root.querySelector('#addText').addEventListener('click', function () {
      var v = yd(); v.board = v.board || []; v.board.push({ id: '', img: false, text: '' }); st.save(); IP.render();
      var t = root.querySelector('.tile:last-child textarea'); if (t) t.focus();
    });
    root.querySelectorAll('[data-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = 'Retirer ?'; setTimeout(function () { b.classList.remove('sure'); b.textContent = '×'; }, 3000); return; }
        var v = yd(), it = v.board.splice(+b.dataset.del, 1)[0];
        if (it && it.img) st.images.del(it.id);
        st.save(); IP.render();
      });
    });
  }

  function s6() {
    var h = IP.ribbon('Stratégie : compétences | habitudes | personnes');
    h += IP.block('Compétences à maîtriser pour atteindre mes objectifs', IP.twoCol(B + '.strat.comp', B + '.strat.compHow', 5, 'Compétences que je veux maîtriser', 'Comment et de qui puis-je les apprendre'), { icon: '💡' });
    h += IP.block('Habitudes à changer ou apprendre pour atteindre mes objectifs', IP.twoCol(B + '.strat.old', B + '.strat.neu', 5, 'Vieilles mauvaises habitudes à arrêter', 'Nouvelles habitudes à maîtriser'), { icon: '💪' });
    h += IP.block('De qui suis-je entouré(e) ?', IP.twoCol(B + '.strat.neg', B + '.strat.pos', 5, 'Personnes qui m\'influencent négativement', 'Personnes positives avec qui je passerai plus de temps'), { icon: '👥' });
    h += IP.block('Qui m\'aidera à me tenir responsable ?', IP.twoCol(B + '.strat.partners', B + '.strat.rewards', 3, 'Partenaires de responsabilité', 'Récompense après l\'atteinte'), { icon: '🤝' });
    return h;
  }

  function s7() {
    var h = IP.ribbon('Passer à l\'action');
    h += '<p class="lead">Visualisation quotidienne : chaque mois, chaque semaine et chaque jour, transformez votre vision en actions concrètes.</p>';
    h += '<div class="actions3">' +
      '<button class="bigbtn" data-view="mois"><b>Le mois</b><small>Objectifs, calendrier, évaluation, finances</small></button>' +
      '<button class="bigbtn" data-view="semaine"><b>La semaine</b><small>Plan d\'action hebdomadaire et habitudes</small></button>' +
      '<button class="bigbtn" data-view="jour"><b>Le jour</b><small>Objectif quotidien, heure par heure</small></button></div>';
    h += '<ul class="ticks"><li>Bonnes habitudes quotidiennes</li><li>Objectif quotidien</li><li>Plan d\'action hebdomadaire</li><li>Réfléchissez sur papier</li></ul>';
    var t5 = top5();
    if (t5.length) h += IP.block('Mes 5 objectifs principaux', '<ol class="plain">' + t5.map(function (x) { return '<li>' + e(x.g.t) + '</li>'; }).join('') + '</ol>');
    return h;
  }

  function s8() {
    var h = IP.ribbon('Récompensez et célébrez-vous');
    h += IP.quote(IP.CITATION_BILAN);
    var t5 = top5();
    h += IP.block('Mes objectifs et mes récompenses', t5.length ? '<div class="card list">' + t5.map(function (x) {
      return '<div class="lrow"><span class="num">' + (x.g.ok ? '✓' : '·') + '</span><div class="pair"><b class="gt">' + e(x.g.t) + '</b><span class="muted">' + (x.g.reward ? 'Récompense : ' + e(x.g.reward) : 'Pas encore de récompense choisie') + '</span></div></div>';
    }).join('') + '</div>' : '<p class="empty">Vos 5 objectifs principaux apparaîtront ici (étape 4).</p>', { icon: '🎁' });
    var wins = [];
    Object.keys(st.state.months).sort().forEach(function (k) {
      if (k.slice(0, 4) !== String(Y())) return;
      var r = ((st.state.months[k].eval || {}).real || []).filter(Boolean);
      if (r.length) wins.push('<p><b>' + e(IP.fmt.monthOnly.format(IP.fromIso(k + '-01'))) + '</b></p><ul>' + r.map(function (x) { return '<li>' + e(x) + '</li>'; }).join('') + '</ul>');
    });
    h += IP.block('Mes plus grandes réalisations de ' + Y(), wins.length ? '<div class="card pad">' + wins.join('') + '</div>' : '<p class="empty">Chaque mois, dans « Évaluez votre mois », notez vos 10 plus grandes réalisations : elles se rassemblent ici.</p>', { icon: '⭐' });
    h += IP.block('Ma célébration', IP.area(B + '.celebration', 'Comment je me célèbre…', 4));
    return h;
  }

  var STEPS = [null, s1, s2, s3, s4, s5, s6, s7, s8];

  function step(root, n) {
    B = base();
    var h = STEPS[n]();
    h += '<div class="stepfoot"><label class="donebox">' + IP.chk(B + '.steps.' + n, 'Étape terminée') + '<span>J\'ai terminé cette étape</span></label>' +
      (n < 8 ? '<button class="btn" data-next="' + (n + 1) + '">Étape ' + (n + 1) + ' ›</button>' : '<button class="btn" data-next="0">Retour à la boucle</button>') + '</div>';
    root.innerHTML = h;
    if (n === 4) renderCle(root);
    IP.bind(root, function (path) { if (n === 4 && /\.goals\.[a-z]+\.\d+\.t$/.test(path)) { clearTimeout(root._cle); root._cle = setTimeout(function () { renderCle(root); }, 600); } });
    root.querySelectorAll('[data-timer]').forEach(function (b) { b.addEventListener('click', function () { IP.timer(b, 90); }); });
    root.querySelectorAll('[data-addgoal]').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.dataset.addgoal, n2 = +b.dataset.n; st.set(B + '.goals.' + k + '.' + n2 + '.t', ''); IP.render();
      });
    });
    root.querySelectorAll('[data-next]').forEach(function (b) { b.addEventListener('click', function () { IP.go('parcours', +b.dataset.next); }); });
    root.querySelectorAll('[data-goto]').forEach(function (b) { b.addEventListener('click', function () { IP.go('parcours', +b.dataset.goto); }); });
    root.querySelectorAll('[data-view]').forEach(function (b) { b.addEventListener('click', function () { IP.go(b.dataset.view); }); });
    if (n === 5) boardAfter(root);
  }

  IP.parcours = {
    render: function (root) { var n = st.state.step || 0; if (n) step(root, n); else home(root); },
    title: function () { var n = st.state.step || 0; return n ? 'Étape ' + n : 'Mon parcours ' + Y(); }
  };
})();

// ---- gcal.js ----
// Envoyer ses rendez-vous vers Google Agenda (sens unique, sans compte) :
// - un rendez-vous : lien « Ajouter à Google Agenda » pré-rempli ;
// - une semaine : fichier .ics (partagé vers l'application d'agenda, ou téléchargé).
(function () {
  'use strict';
  var st = IP.store;
  var TZ = (function () { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } })();

  function pad(n) { return String(n).padStart(2, '0'); }
  function stamp(d) { return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + 'T' + pad(d.getHours()) + pad(d.getMinutes()) + '00'; }

  // Un rendez-vous à partir d'une case d'heure : « 15h30 Dentiste » commence à 15 h 30.
  IP.eventFromCell = function (dateIso, hour, text) {
    var t = String(text || '').trim(); if (!t) return null;
    var min = 0, m = t.match(/^(\d{1,2})h(\d{2})\s+(.*)$/);
    if (m && +m[1] === +hour) { min = +m[2]; t = m[3]; }
    var start = IP.fromIso(dateIso); start.setHours(+hour, min, 0, 0);
    var end = new Date(start.getTime() + 60 * 60000);
    return { title: t, start: start, end: end };
  };

  IP.gcalLink = function (ev) {
    var q = 'action=TEMPLATE&text=' + encodeURIComponent(ev.title) +
      '&dates=' + stamp(ev.start) + '/' + stamp(ev.end) +
      (TZ ? '&ctz=' + encodeURIComponent(TZ) : '') +
      '&details=' + encodeURIComponent('Ajouté depuis Infinity Planner');
    return 'https://calendar.google.com/calendar/render?' + q;
  };

  function icsText(s) { return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); }

  IP.weekEvents = function (monday) {
    var out = [];
    for (var i = 0; i < 7; i++) {
      var k = IP.iso(IP.addDays(monday, i)), d = st.state.days[k];
      if (!d || !d.h) continue;
      IP.HOURS.forEach(function (h) { var ev = IP.eventFromCell(k, h, d.h[h]); if (ev) out.push(ev); });
    }
    return out;
  };

  IP.ics = function (events) {
    var now = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z', lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Infinity Planner//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
    events.forEach(function (ev, i) {
      lines.push('BEGIN:VEVENT', 'UID:' + stamp(ev.start) + '-' + i + '@infinity-planner', 'DTSTAMP:' + now,
        'DTSTART' + (TZ ? ';TZID=' + TZ : '') + ':' + stamp(ev.start), 'DTEND' + (TZ ? ';TZID=' + TZ : '') + ':' + stamp(ev.end),
        'SUMMARY:' + icsText(ev.title), 'DESCRIPTION:' + icsText('Ajouté depuis Infinity Planner'), 'END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    return lines.join('\r\n');
  };

  // Partage vers l'application d'agenda du téléphone si possible, sinon téléchargement.
  IP.sendIcs = function (events, name) {
    if (!events.length) { IP.toast('Aucun rendez-vous avec une heure cette semaine.'); return; }
    var blob = new Blob([IP.ics(events)], { type: 'text/calendar' });
    var file = null; try { file = new File([blob], name, { type: 'text/calendar' }); } catch (e) {}
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: 'Mes rendez-vous Infinity' }).catch(function () {});
      return;
    }
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    IP.toast(events.length + ' rendez-vous enregistrés dans un fichier : ouvrez-le avec votre agenda.');
  };
})();

// ---- agenda.js ----
// L'agenda : le mois, la semaine (colonnes verticales ou horizontales) et le jour.
(function () {
  'use strict';
  var st = IP.store, e = IP.e;

  // ================= MOIS =================
  var TABS = [['objectifs', 'Objectifs'], ['calendrier', 'Calendrier'], ['bilan', 'Évaluer'], ['finances', 'Finances']];

  function hasContent(k) {
    var d = st.state.days[k];
    return !!(d && ((d.h && Object.keys(d.h).some(function (h) { return d.h[h]; })) || d.note));
  }

  function moisObjectifs(M) {
    var c = IP.cursor, h = '<p class="script big center">' + e(IP.fmt.monthOnly.format(c)) + '</p>' + IP.quote(IP.quoteForMonth(c));
    h += IP.block('Intention de bien-être', IP.area(M + '.intention', 'Mon intention pour ce mois…', 2));
    h += IP.block('Compétences / habitudes à acquérir', IP.area(M + '.habits', '', 2));
    h += '<h3 class="bhead"><span>Objectifs souhaités ce mois-ci</span></h3>';
    for (var i = 0; i < 3; i++) {
      var g = M + '.goals.' + i, ok = st.get(g + '.ok');
      var tasks = '';
      for (var j = 0; j < 4; j++) tasks += '<div class="lrow done-able' + (st.get(g + '.td.' + j) ? ' done' : '') + '"><span class="num">' + (j + 1) + '</span>' + IP.inp(g + '.tasks.' + j, 'Tâche prioritaire') + IP.chk(g + '.td.' + j, 'Fait') + '</div>';
      h += '<section class="sec goalcard' + (ok ? ' achieved' : '') + '"><div class="ghead"><span class="pin">' + (i + 1) + '</span>' + IP.inp(g + '.t', 'Objectif ' + (i + 1), 'gtitle') + '</div>' +
        '<div class="card pad stack3"><label>Pourquoi ?' + IP.inp(g + '.why', '') + '</label><label>Récompense si atteint' + IP.inp(g + '.reward', '') + '</label></div>' +
        '<p class="minihead">Tâches prioritaires pour atteindre ces résultats</p><div class="card list">' + tasks + '</div>' +
        '<label class="donebox small">' + IP.chk(g + '.ok', 'Objectif atteint') + '<span>Objectif atteint</span></label></section>';
    }
    h += IP.block('Actions à entreprendre', IP.numList(M + '.actions', 5, ''));
    return h;
  }

  function moisCalendrier(M) {
    var c = IP.cursor, first = new Date(c.getFullYear(), c.getMonth(), 1), lead = (first.getDay() + 6) % 7,
      n = new Date(c.getFullYear(), c.getMonth() + 1, 0).getDate(), t = IP.iso(IP.today());
    var cal = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map(function (x) { return '<span class="dow">' + x + '</span>'; }).join('');
    for (var i = 0; i < lead; i++) cal += '<span></span>';
    for (var d = 1; d <= n; d++) {
      var dd = new Date(c.getFullYear(), c.getMonth(), d), k = IP.iso(dd);
      cal += '<button data-go="' + k + '" class="' + (k === t ? 'today ' : '') + (hasContent(k) ? 'has' : '') + '" aria-label="' + e(IP.fmt.day.format(dd)) + '">' + d + '</button>';
    }
    var h = IP.block('Calendrier du mois', '<div class="cal">' + cal + '</div><p class="muted center">Touchez un jour pour l\'ouvrir.</p>');
    IP.CARNET.forEach(function (x) { h += IP.block(x[1], IP.area(M + '.carnet.' + x[0], '', 3), { fold: true }); });
    h += IP.block('Notes', IP.area(M + '.note', '', 5), { fold: true });
    return h;
  }

  function moisBilan(M) {
    var h = IP.ribbon('Évaluez votre mois') + IP.quote(IP.CITATION_BILAN);
    h += IP.block('Célébrez mes 10 plus grandes réalisations', IP.numList(M + '.eval.real', 10, ''), { icon: '⭐' });
    h += IP.block('Qu\'ai-je appris ce mois-ci ?', IP.numList(M + '.eval.appris', 5, ''));
    h += IP.block('Distractions / blocages mentaux / peurs', IP.numList(M + '.eval.blocages', 5, ''));
    h += IP.block('Comment me suis-je senti(e) bien ?', IP.numList(M + '.eval.bien', 3, ''));
    h += IP.block('Tracker d\'habitudes', '<div class="card pad tracker">' + IP.TRACKER.map(function (x) {
      var p = M + '.eval.tracker.' + x[0], v = st.get(p) || 0;
      return '<label><span>' + x[1] + '</span><input type="range" min="0" max="10" step="1" value="' + v + '" data-bind="' + p + '" aria-label="' + x[1] + ' sur 10"><output>' + v + '</output></label>';
    }).join('') + '<p class="muted">De 0 à 10 : où en suis-je ce mois-ci ?</p></div>');
    h += IP.block('Personnes dont j\'ai appris et qui m\'ont inspiré(e)', IP.numList(M + '.eval.inspire', 5, ''));
    h += IP.block('Qu\'est-ce qui ne s\'est pas produit ? Pourquoi ?', IP.area(M + '.eval.pasProduit', '', 3));
    h += IP.block('Quelles actions puis-je entreprendre pour m\'améliorer ?', IP.area(M + '.eval.ameliorer', '', 3));
    IP.QUESTIONS_MOIS.forEach(function (q, i) { h += IP.block(q, IP.area(M + '.eval.q.' + i, '', 3), { fold: true }); });
    return h;
  }

  function moisFinances(M) {
    var dev = st.state.profile.devise || '';
    function table(kind, label) {
      var rows = st.get(M + '.fin.' + kind) || [], dep = 0, rec = 0;
      var body = rows.map(function (r, i) {
        var p = M + '.fin.' + kind + '.' + i, amt = parseFloat(String(r.m || '').replace(',', '.')) || 0;
        if (r.type === 'rec') rec += amt; else dep += amt;
        return '<div class="finrow">' +
          '<input type="date" data-bind="' + p + '.d" value="' + e(r.d || '') + '" aria-label="Date">' +
          IP.inp(p + '.desc', 'Description') +
          '<input type="text" inputmode="decimal" data-bind="' + p + '.m" value="' + e(r.m || '') + '" placeholder="Montant" aria-label="Montant" class="amt">' +
          '<select data-bind="' + p + '.type" aria-label="Dépense ou recette"><option value="dep"' + (r.type !== 'rec' ? ' selected' : '') + '>Dépense</option><option value="rec"' + (r.type === 'rec' ? ' selected' : '') + '>Recette</option></select>' +
          '<select data-bind="' + p + '.mode" aria-label="Moyen de paiement"><option value="">Mode</option>' + [['esp', 'Espèces'], ['vir', 'Virement'], ['mob', 'Mobile']].map(function (o) { return '<option value="' + o[0] + '"' + (r.mode === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' +
          '</div>';
      }).join('');
      var f = IP.fmt.num;
      return IP.block(label, '<div class="card fin">' + (body || '<p class="empty">Aucune opération ce mois-ci.</p>') + '</div>' +
        '<button class="add" data-addfin="' + kind + '">+ Ajouter une opération</button>' +
        '<div class="totals"><span>Dépenses <b>' + f.format(dep) + '</b></span><span>Recettes <b>' + f.format(rec) + '</b></span><span class="solde ' + (rec - dep < 0 ? 'neg' : '') + '">Solde <b>' + f.format(rec - dep) + ' ' + e(dev) + '</b></span></div>');
    }
    return IP.ribbon('Évaluez votre mois : finances') + table('perso', 'Finances personnelles') + table('pro', 'Finances professionnelles');
  }

  function renderMois(root) {
    var M = 'months.' + IP.mkey(IP.cursor), tab = st.state.moisTab || 'objectifs';
    var h = '<div class="seg" role="tablist">' + TABS.map(function (t) { return '<button role="tab" data-tab="' + t[0] + '" aria-selected="' + (t[0] === tab) + '">' + t[1] + '</button>'; }).join('') + '</div>';
    h += ({ objectifs: moisObjectifs, calendrier: moisCalendrier, bilan: moisBilan, finances: moisFinances })[tab](M);
    root.innerHTML = h;
    IP.bind(root, function (path) {
      if (/\.ok$/.test(path)) { var c = root.querySelector('[data-bind="' + path + '"]').closest('.goalcard'); if (c) c.classList.toggle('achieved', st.get(path)); }
      if (/\.fin\./.test(path) && /\.(m|type)$/.test(path)) { clearTimeout(root._f); root._f = setTimeout(function () { var y = root.scrollTop; IP.render(); root.scrollTop = y; }, 700); }
    });
    root.querySelectorAll('[data-tab]').forEach(function (b) { b.addEventListener('click', function () { st.state.moisTab = b.dataset.tab; st.save(); IP.render(); }); });
    root.querySelectorAll('[data-go]').forEach(function (b) { b.addEventListener('click', function () { IP.cursor = IP.fromIso(b.dataset.go); IP.go('jour'); }); });
    root.querySelectorAll('[data-addfin]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = M + '.fin.' + b.dataset.addfin, rows = st.get(p) || [];
        st.set(p + '.' + rows.length, { d: IP.iso(IP.today()), desc: '', m: '', type: 'dep', mode: '' });
        var y = root.scrollTop; IP.render(); root.scrollTop = y;
      });
    });
  }

  // ================= SEMAINE =================
  function weekGrid(mon, vertical) {
    var days = [], t = IP.iso(IP.today());
    for (var i = 0; i < 7; i++) days.push(IP.addDays(mon, i));
    function cell(d, h) { var k = IP.iso(d); return '<td>' + IP.inp('days.' + k + '.h.' + h, '', 'cell') + '</td>'; }
    var head = function (d, cls) { var k = IP.iso(d); return '<th class="' + (cls || '') + (k === t ? ' today' : '') + '"><button data-go="' + k + '">' + e(IP.fmt.short.format(d)) + '</button></th>'; };
    var h = '<div class="scroll-x grid-wrap"><table class="week ' + (vertical ? 'vert' : 'horiz') + '">';
    if (vertical) {
      h += '<thead><tr><th class="hcol"></th>' + days.map(function (d) { return head(d); }).join('') + '</tr></thead><tbody>';
      IP.HOURS.forEach(function (hr) { h += '<tr><th class="hcol">' + hr + 'h</th>' + days.map(function (d) { return cell(d, hr); }).join('') + '</tr>'; });
    } else {
      h += '<thead><tr><th class="hcol"></th>' + IP.HOURS.map(function (hr) { return '<th>' + hr + 'h</th>'; }).join('') + '</tr></thead><tbody>';
      days.forEach(function (d) { h += '<tr>' + head(d, 'hcol') + IP.HOURS.map(function (hr) { return cell(d, hr); }).join('') + '</tr>'; });
    }
    return h + '</tbody></table></div>';
  }

  function renderSemaine(root) {
    var mon = IP.monday(IP.cursor), W = 'weeks.' + IP.iso(mon), vertical = st.state.profile.weekLayout !== 'horizontal';
    var h = IP.quote(IP.quoteForWeek(mon));
    h += '<div class="card pad stack3"><label>Top priorité' + IP.inp(W + '.top', 'La chose la plus importante cette semaine') + '</label>' +
      '<label>Objectifs de la semaine' + IP.area(W + '.objectifs', '', 2) + '</label></div>';
    h += '<div class="layout"><span class="muted">Colonnes :</span><div class="seg small"><button data-layout="vertical" aria-selected="' + vertical + '">Verticales</button><button data-layout="horizontal" aria-selected="' + !vertical + '">Horizontales</button></div></div>';
    h += weekGrid(mon, vertical);
    h += '<button class="btn ghost gsend" id="sendWeek"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5"/></svg>Envoyer la semaine vers mon agenda</button>';
    h += IP.block('Les tâches principales de la semaine', IP.area(W + '.taches', '', 3));
    var hab = '<div class="scroll-x"><table class="habits"><thead><tr><th></th>' + ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>' +
      IP.HABITUDES.map(function (x) { return '<tr><th>' + x[1] + '</th>' + [0, 1, 2, 3, 4, 5, 6].map(function (i) { return '<td>' + IP.chk(W + '.hab.' + x[0] + '.' + i, x[1]) + '</td>'; }).join('') + '</tr>'; }).join('') +
      '</tbody></table></div>';
    h += IP.block('Créateur d\'habitudes positives', hab);
    IP.CARNET.forEach(function (x) { h += IP.block(x[1], IP.area(W + '.carnet.' + x[0], '', 3), { fold: true }); });
    root.innerHTML = h;
    IP.bind(root);
    root.querySelector('#sendWeek').addEventListener('click', function () { IP.sendIcs(IP.weekEvents(mon), 'infinity-semaine-' + IP.iso(mon) + '.ics'); });
    root.querySelectorAll('[data-layout]').forEach(function (b) { b.addEventListener('click', function () { st.state.profile.weekLayout = b.dataset.layout; st.save(); IP.render(); }); });
    root.querySelectorAll('[data-go]').forEach(function (b) { b.addEventListener('click', function () { IP.cursor = IP.fromIso(b.dataset.go); IP.go('jour'); }); });
  }

  // ================= JOUR =================
  function renderJour(root) {
    var c = IP.cursor, k = IP.iso(c), D = 'days.' + k, isToday = k === IP.iso(IP.today()), h = '';
    if (isToday) {
      var hr = new Date().getHours(), name = st.state.profile.name;
      h += '<p class="hello">' + (hr < 12 ? 'Bonjour' : hr < 18 ? 'Bon après-midi' : 'Bonsoir') + (name ? ', <span>' + e(name) + '</span>' : '') + '</p>';
    }
    if (st.state.profile.verse) {
      var v = IP.verseFor(c), custom = st.get(D + '.verse'), editing = custom || IP._editVerse === k;
      h += '<section class="sec"><div class="verse"><div class="ref"><span>' + (editing ? 'Ma pensée du jour' : e(v[1])) + '</span>' +
        (editing ? '<button data-act="verse-reset">Revenir au verset</button>' : '<button data-act="verse-edit">Écrire ma pensée</button>') + '</div>' +
        (editing ? IP.area(D + '.verse', 'Un verset, une pensée, une parole reçue…', 2) : '<p class="vtext">« ' + e(v[0]) + ' »</p>') + '</div></section>';
    }
    var top = st.get('weeks.' + IP.iso(IP.monday(c)) + '.top');
    if (top) h += '<p class="topprio"><span>Top priorité de la semaine</span>' + e(top) + '</p>';
    var rows = IP.HOURS.map(function (hr) {
      var p = D + '.h.' + hr;
      return '<div class="lrow hour done-able' + (st.get(D + '.d.' + hr) ? ' done' : '') + '"><span class="hh">' + hr + 'h</span>' + IP.inp(p, '') + '<a class="gbtn" href="#" target="_blank" rel="noopener" data-gcal="' + hr + '" aria-label="Ajouter le rendez-vous de ' + hr + 'h à Google Agenda" title="Ajouter à Google Agenda"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5"/></svg></a>' + IP.chk(D + '.d.' + hr, 'Fait') + '</div>';
    }).join('');
    h += IP.block('Agenda du jour', '<div class="card list hours">' + rows + '</div>');
    h += IP.block('Merci pour…', IP.numList(D + '.merci', 3, 'Une chose pour laquelle je dis merci'));
    h += IP.block('Notes', '<div class="card pad">' + IP.area(D + '.note', 'Idées, choses à retenir…', 3) + '</div>');
    root.innerHTML = h;
    IP.bind(root);
    root.querySelectorAll('[data-gcal]').forEach(function (a) {
      a.addEventListener('click', function (ev) {
        var hr = a.dataset.gcal, txt = root.querySelector('[data-bind="' + D + '.h.' + hr + '"]').value;
        var e2 = IP.eventFromCell(k, hr, txt);
        if (!e2) { ev.preventDefault(); IP.toast('Écrivez d\'abord le rendez-vous de ' + hr + 'h.'); return; }
        a.href = IP.gcalLink(e2);
      });
    });
    root.querySelectorAll('[data-act]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.dataset.act === 'verse-edit') { IP._editVerse = k; IP.render(); var t = root.querySelector('textarea'); if (t) t.focus(); }
        else { IP._editVerse = null; st.set(D + '.verse', ''); IP.render(); }
      });
    });
    // Aller à l'heure actuelle
    if (isToday) { var now = new Date().getHours(), row = root.querySelectorAll('.hour')[Math.max(0, Math.min(16, now - 7))]; if (row && now > 9) setTimeout(function () { row.scrollIntoView({ block: 'center' }); }, 30); }
  }

  IP.agenda = { mois: renderMois, semaine: renderSemaine, jour: renderJour };
})();

// ---- app.js ----
// Démarrage, navigation, réglages, sauvegarde.
(function () {
  'use strict';
  var st = IP.store, e = IP.e, root = IP.root;
  var view = IP.$('view'), title = IP.$('navtitle');

  IP.cursor = IP.today();

  // Année du parcours : à partir de novembre, on prépare l'année suivante.
  IP.year = function () {
    var s = st.state; if (s.year) return s.year;
    var t = IP.today(); return t.getMonth() >= 10 ? t.getFullYear() + 1 : t.getFullYear();
  };

  IP.go = function (v, step) {
    var s = st.state; s.view = v; if (v === 'parcours') s.step = step || 0; st.save(); IP.render(); view.scrollTop = 0;
  };

  IP.render = function () {
    var s = st.state, v = s.view || 'parcours';
    IP.root.querySelectorAll('.tab').forEach(function (t) { t.setAttribute('aria-selected', t.dataset.view === v ? 'true' : 'false'); });
    var back = IP.$('back');
    back.hidden = !(v === 'parcours' && s.step);
    if (v === 'parcours') { title.textContent = IP.parcours.title(); IP.parcours.render(view); }
    else {
      var c = IP.cursor;
      title.textContent = v === 'mois' ? IP.fmt.month.format(c) : v === 'semaine' ? 'Semaine du ' + IP.fmt.dm.format(IP.monday(c)) : IP.fmt.day.format(c);
      IP.agenda[v](view);
    }
    IP.$('today').hidden = v === 'parcours';
  };

  function step(n) {
    var s = st.state, v = s.view;
    if (v === 'parcours') {
      if (s.step) { s.step = Math.min(8, Math.max(1, s.step + n)); }
      else { s.year = IP.year() + n; }
      st.save();
    }
    else if (v === 'mois') IP.cursor = new Date(IP.cursor.getFullYear(), IP.cursor.getMonth() + n, 1);
    else if (v === 'semaine') IP.cursor = IP.addDays(IP.cursor, 7 * n);
    else IP.cursor = IP.addDays(IP.cursor, n);
    IP.render(); view.scrollTop = 0;
  }
  IP.$('prev').addEventListener('click', function () { step(-1); });
  IP.$('next').addEventListener('click', function () { step(1); });
  IP.$('back').addEventListener('click', function () { IP.go('parcours', 0); });
  IP.$('today').addEventListener('click', function () { IP.cursor = IP.today(); IP.render(); view.scrollTop = 0; });
  IP.root.querySelectorAll('.tab').forEach(function (t) {
    t.addEventListener('click', function () { IP.go(t.dataset.view, t.dataset.view === 'parcours' ? 0 : undefined); });
  });

  // Glisser pour changer de jour / semaine / mois (pas dans le tableau de la semaine, qui défile sur le côté)
  var sx = null, sy = null;
  view.addEventListener('touchstart', function (ev) {
    if (ev.touches.length !== 1 || ev.target.closest('.scroll-x')) { sx = null; return; }
    sx = ev.touches[0].clientX; sy = ev.touches[0].clientY;
  }, { passive: true });
  view.addEventListener('touchend', function (ev) {
    if (sx === null) return;
    var dx = ev.changedTouches[0].clientX - sx, dy = ev.changedTouches[0].clientY - sy; sx = null;
    if (st.state.view === 'parcours' && !st.state.step) return;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8 && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) step(dx < 0 ? 1 : -1);
  }, { passive: true });

  // ---------- Version rose / bleue ----------
  function setSkin(v) {
    st.state.profile.skin = v; root.setAttribute('data-skin', v); st.save();
    IP.root.querySelectorAll('.skinbtn').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === v ? 'true' : 'false'); });
    var m = IP.root.querySelector('meta[name=theme-color]'); if (m) m.content = v === 'bleu' ? '#1F5FA8' : '#B76E5F';
  }
  IP.root.querySelectorAll('.skinbtn').forEach(function (b) { b.addEventListener('click', function () { setSkin(b.dataset.v); }); });

  // ---------- Bienvenue ----------
  var welcome = IP.$('welcome');
  IP.$('welcomeForm').addEventListener('submit', function (ev) {
    ev.preventDefault(); var p = st.state.profile;
    p.name = IP.$('wName').value.trim(); p.started = true; st.saveNow(); welcome.hidden = true; IP.render();
  });

  // ---------- Réglages ----------
  var settings = IP.$('settings');
  function openSettings() {
    var p = st.state.profile;
    IP.$('sName').value = p.name || '';
    IP.$('sVerse').checked = !!p.verse;
    IP.$('sDevise').value = p.devise || '';
    IP.$('sLayout').value = p.weekLayout || 'vertical';
    ['nom', 'tel', 'mail', 'contacts'].forEach(function (k) { IP.$('o-' + k).value = (p.owner || {})[k] || ''; });
    IP.$('wipeConfirm').hidden = true;
    settings.hidden = false;
  }
  function closeSettings() { settings.hidden = true; IP.render(); }
  IP.$('openSettings').addEventListener('click', openSettings);
  IP.$('closeSettings').addEventListener('click', closeSettings);
  settings.addEventListener('click', function (ev) { if (ev.target === settings) closeSettings(); });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !settings.hidden) closeSettings(); });
  function onSet(id, fn) { IP.$(id).addEventListener('input', function (ev) { fn(ev.target); st.save(); }); }
  onSet('sName', function (t) { st.state.profile.name = t.value.trim(); });
  onSet('sDevise', function (t) { st.state.profile.devise = t.value.trim(); });
  IP.$('sVerse').addEventListener('change', function (ev) { st.state.profile.verse = ev.target.checked; st.save(); });
  IP.$('sLayout').addEventListener('change', function (ev) { st.state.profile.weekLayout = ev.target.value; st.save(); });
  ['nom', 'tel', 'mail', 'contacts'].forEach(function (k) {
    onSet('o-' + k, function (t) { var p = st.state.profile; p.owner = p.owner || {}; p.owner[k] = t.value; });
  });

  // Sauvegarde dans un fichier (texte + photos du vision board)
  IP.$('exportBtn').addEventListener('click', function () {
    st.saveNow();
    st.images.all().then(function (imgs) {
      var blob = new Blob([JSON.stringify({ infinity: 2, state: st.state, images: imgs })], { type: 'application/json' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'infinity-sauvegarde-' + IP.iso(IP.today()) + '.json';
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      IP.toast('Sauvegarde enregistrée dans vos téléchargements.');
    });
  });
  var fileIn = IP.$('importFile');
  IP.$('importBtn').addEventListener('click', function () { fileIn.click(); });
  fileIn.addEventListener('change', function () {
    var f = fileIn.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      try {
        var data = JSON.parse(r.result), state = data.infinity ? data.state : data;
        if (!state || !state.profile) throw 0;
        st.replace(state); st.state.profile.started = true; st.saveNow();
        var imgs = data.images || {};
        Promise.all(Object.keys(imgs).map(function (k) { return st.images.put(k, imgs[k]); })).then(function () {
          setSkin(st.state.profile.skin || 'rose'); openSettings(); IP.toast('Sauvegarde restaurée.');
        });
      } catch (err) { IP.toast("Ce fichier n'est pas une sauvegarde Infinity."); }
      fileIn.value = '';
    };
    r.readAsText(f);
  });
  IP.$('wipeBtn').addEventListener('click', function () { IP.$('wipeConfirm').hidden = false; });
  IP.$('wipeNo').addEventListener('click', function () { IP.$('wipeConfirm').hidden = true; });
  IP.$('wipeYes').addEventListener('click', function () {
    st.reset(); st.images.clear().catch(function () {}); IP.cursor = IP.today(); closeSettings(); IP.toast("L'agenda a été effacé.");
  });

  // ---------- Installation ----------
  // Le shell capture beforeinstallprompt au boot (hub) ; ici on se branche sur
  // window.__pwaInstall pour ne pas manquer l’événement déjà consommé.
  var installPrompt = null, installBtn = IP.$('installBtn');
  function syncInstallBtn() {
    var api = window.__pwaInstall;
    if (api && typeof api.getDeferred === 'function') {
      installPrompt = api.getDeferred() || installPrompt;
    }
    installBtn.hidden = !installPrompt;
  }
  syncInstallBtn();
  if (window.__pwaInstall && typeof window.__pwaInstall.subscribe === 'function') {
    window.__pwaInstall.subscribe(syncInstallBtn);
  }
  window.addEventListener('beforeinstallprompt', function (ev) {
    ev.preventDefault();
    installPrompt = ev;
    installBtn.hidden = false;
  });
  installBtn.addEventListener('click', function () {
    var api = window.__pwaInstall;
    if (api && typeof api.prompt === 'function') {
      api.prompt().then(function (outcome) {
        if (outcome !== 'unavailable') {
          installPrompt = null;
          installBtn.hidden = true;
        }
      });
      return;
    }
    if (!installPrompt) return;
    installPrompt.prompt();
    installPrompt.userChoice.then(function () {
      installPrompt = null;
      installBtn.hidden = true;
    });
  });
  /* SW géré par vite-plugin-pwa du monorepo */

  var lastDay = IP.iso(IP.today());
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && IP.iso(IP.today()) !== lastDay) { lastDay = IP.iso(IP.today()); IP.cursor = IP.today(); IP.render(); }
  });

  // ---------- Démarrage ----------
  setSkin(st.state.profile.skin || 'rose');
  IP.render();
  if (!st.state.profile.started) welcome.hidden = false;
})();

// ---- voice.js ----
// Commande vocale : dicter dans une case, ou ajouter un rendez-vous à la voix
// (« demain à 15 h dentiste »). Utilise la reconnaissance vocale du téléphone
// (Chrome / Android) ; elle a besoin d'internet.
(function () {
  'use strict';
  var st = IP.store;

  // ---------- Comprendre une phrase ----------
  var JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  var NOMBRES = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16, 'dix-sept': 17, 'dix-huit': 18, 'dix-neuf': 19, vingt: 20, 'vingt et une': 21, 'vingt-deux': 22 };

  // Renvoie { date, hour, min, text } ; hour = null si aucune heure n'est dite.
  IP.parseVoice = function (phrase, base) {
    var s = ' ' + phrase.replace(/[’']/g, "'").replace(/\s+/g, ' ').trim() + ' ';
    var date = new Date(base || IP.today()); date.setHours(0, 0, 0, 0);
    var m;
    function cut(re) { s = s.replace(re, ' '); }

    if (/ apr[eè]s[- ]demain /i.test(s)) { date = IP.addDays(date, 2); cut(/ apr[eè]s[- ]demain /i); }
    else if (/ demain /i.test(s)) { date = IP.addDays(IP.today(), 1); cut(/ demain /i); }
    else if (/ aujourd'hui /i.test(s)) { date = IP.today(); cut(/ aujourd'hui /i); }
    else if ((m = s.match(/ (?:le )?(\d{1,2}|1er|premier) (janvier|f[ée]vrier|mars|avril|mai|juin|juillet|ao[uû]t|septembre|octobre|novembre|d[ée]cembre)(?: (\d{4}))? /i))) {
      var jour = /^\d+$/.test(m[1]) ? +m[1] : 1, mo = MOIS.indexOf(m[2].toLowerCase().replace('fevrier', 'février').replace('aout', 'août').replace('decembre', 'décembre'));
      var t = IP.today(), y = m[3] ? +m[3] : t.getFullYear();
      date = new Date(y, mo, jour); if (!m[3] && date < t) date = new Date(y + 1, mo, jour);
      cut(m[0]);
    }
    else if ((m = s.match(/ (?:ce |le )?(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)(?: prochain)? /i))) {
      var t2 = IP.today(), d = JOURS.indexOf(m[1].toLowerCase()), diff = (d - t2.getDay() + 7) % 7;
      if (/prochain/.test(m[0]) && diff === 0) diff = 7;
      date = IP.addDays(t2, diff); cut(m[0]);
    }

    // Heure : « 15h », « 15 h 30 », « à 15 heures », « 3 heures de l'après-midi », « midi »
    var hour = null, min = 0;
    var mots = Object.keys(NOMBRES).sort(function (a, b) { return b.length - a.length; }).join('|');
    var reH = new RegExp(" (?:à |a |vers |pour )?(\\d{1,2}|" + mots + ") ?(?:h|heures?)(?: ?(\\d{1,2}))?(?: (du matin|de l'apr[eè]s-midi|du soir))? ", 'i');
    if ((m = s.match(reH))) {
      hour = /^\d+$/.test(m[1]) ? +m[1] : NOMBRES[m[1].toLowerCase()];
      min = m[2] ? +m[2] : 0;
      if (m[3] && /apr|soir/.test(m[3]) && hour < 12) hour += 12;
      cut(m[0]);
    } else if ((m = s.match(/ (?:à |a |vers )?midi /i))) { hour = 12; cut(m[0]); }
    if (hour !== null && (hour > 23 || min > 59)) { hour = null; min = 0; }

    // Mots d'ordre à enlever au début : « ajoute », « note », « rappelle-moi »…
    var text = s.replace(/^ (?:ajoute[rz]?|note[rz]?|mets|mettre|programme[rz]?|planifie[rz]?|inscri[st]|rappelle[- ]moi(?: de| d')?|j'ai)\b ?/i, ' ')
      .replace(/ (?:à|a|le|pour|de)\s*$/i, ' ').replace(/\s+/g, ' ').trim();
    text = text.charAt(0).toUpperCase() + text.slice(1);
    return { date: date, hour: hour, min: min, text: text };
  };

  // Range la phrase dans l'agenda ; renvoie un message à afficher (et de quoi annuler)
  function addToAgenda(r) {
    var k = IP.iso(r.date), D = 'days.' + k;
    if (!r.text) return null;
    if (r.hour !== null && r.hour >= 6 && r.hour <= 22) {
      var p = D + '.h.' + r.hour, before = st.get(p) || '';
      var txt = (r.min ? r.hour + 'h' + String(r.min).padStart(2, '0') + ' ' : '') + r.text;
      st.set(p, before ? before + ' · ' + txt : txt);
      return { msg: IP.fmt.day.format(r.date) + ' à ' + r.hour + 'h' + (r.min ? String(r.min).padStart(2, '0') : '') + ' : ' + txt, path: p, before: before, date: r.date };
    }
    var n = D + '.note', old = st.get(n) || '';
    var line = (r.hour !== null ? r.hour + 'h' + (r.min ? String(r.min).padStart(2, '0') : '') + ' ' : '') + r.text;
    st.set(n, old ? old + '\n' + line : line);
    return { msg: IP.fmt.day.format(r.date) + ', dans les notes : ' + line, path: n, before: old, date: r.date };
  }

  // ---------- Micro ----------
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var btn = IP.$('mic'), bubble = IP.$('micBubble');
  var rec = null, listening = false, target = null, finalText = '', lastAdd = null;

  function isField(el) { return el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && el.type === 'text')); }
  function show(html, actions) {
    bubble.innerHTML = '<p>' + html + '</p>' + (actions || '');
    bubble.hidden = false;
  }
  function hideSoon(ms) { clearTimeout(bubble._t); bubble._t = setTimeout(function () { bubble.hidden = true; }, ms || 4000); }

  function stop() { listening = false; btn.classList.remove('on'); btn.setAttribute('aria-pressed', 'false'); }

  function start() {
    if (!SR) {
      show("La dictée n'est pas disponible dans ce navigateur. Astuce : utilisez le micro 🎤 de votre clavier, il marche dans toutes les cases.");
      hideSoon(6000); return;
    }
    var a = document.activeElement;
    target = isField(a) ? a : null;
    finalText = '';
    rec = new SR(); rec.lang = 'fr-FR'; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
    rec.onresult = function (ev) {
      var interim = '';
      for (var i = ev.resultIndex; i < ev.results.length; i++) {
        if (ev.results[i].isFinal) finalText += ev.results[i][0].transcript; else interim += ev.results[i][0].transcript;
      }
      show('<b>' + IP.e(finalText) + '</b>' + IP.e(interim) + '…');
    };
    rec.onerror = function (ev) {
      stop();
      var m = ev.error === 'not-allowed' || ev.error === 'service-not-allowed' ? "Le micro est bloqué. Autorisez le micro pour cette application dans les réglages du téléphone, puis réessayez."
        : ev.error === 'network' ? "La dictée a besoin d'internet. Vérifiez votre connexion."
        : ev.error === 'no-speech' ? "Je n'ai rien entendu. Touchez le micro et parlez juste après."
        : "La dictée s'est arrêtée. Réessayez.";
      show(m); hideSoon(5000);
    };
    rec.onend = function () {
      var wasListening = listening; stop();
      if (!wasListening) return;
      var t = finalText.trim();
      if (!t) { if (!bubble.hidden && /…<\/p>$/.test(bubble.innerHTML)) bubble.hidden = true; return; }
      if (target && document.body.contains(target)) {
        // Dictée dans la case choisie
        var v = target.value, sep = v && !/\s$/.test(v) ? ' ' : '';
        target.value = v + sep + (v ? t : t.charAt(0).toUpperCase() + t.slice(1));
        target.dispatchEvent(new Event('input', { bubbles: true }));
        show('Écrit : « ' + IP.e(t) + ' »'); hideSoon(2500);
      } else {
        // Ajout rapide dans l'agenda
        var base = st.state.view === 'jour' ? IP.cursor : IP.today();
        lastAdd = addToAgenda(IP.parseVoice(t, base));
        if (!lastAdd) { show("Je n'ai pas compris. Exemple : « demain à 15 h dentiste »."); hideSoon(5000); return; }
        show('✓ Ajouté ' + IP.e(lastAdd.msg),
          '<div class="micact"><button type="button" data-mic="see">Voir le jour</button><button type="button" data-mic="undo">Annuler</button></div>');
        hideSoon(8000);
        IP.render();
      }
    };
    try { rec.start(); listening = true; btn.classList.add('on'); btn.setAttribute('aria-pressed', 'true'); }
    catch (err) { stop(); return; }
    show(target ? 'Je vous écoute… je l\'écris dans la case.' : 'Je vous écoute… Dites par exemple « demain à 15 h dentiste ».');
  }

  // Garder le clavier et la case active quand on touche le micro
  btn.addEventListener('pointerdown', function (ev) { ev.preventDefault(); });
  btn.addEventListener('mousedown', function (ev) { ev.preventDefault(); });
  btn.addEventListener('click', function () { if (listening && rec) { rec.stop(); } else start(); });
  bubble.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-mic]'); if (!b || !lastAdd) return;
    if (b.dataset.mic === 'undo') { st.set(lastAdd.path, lastAdd.before); lastAdd = null; IP.render(); show('Annulé.'); hideSoon(1500); }
    else { IP.cursor = new Date(lastAdd.date); IP.go('jour'); bubble.hidden = true; }
  });
})();


  return function destroyPlanner() {
    try { IP.store && IP.store.saveNow && IP.store.saveNow(); } catch (e) {}
    root.innerHTML = '';
    if (window.IP && window.IP.root === root) {
      delete window.IP;
      delete window.VERSETS;
    }
  };
}
