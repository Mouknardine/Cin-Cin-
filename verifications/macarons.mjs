/* ============================================================
   Les macarons de l'accueil, vérifiés.

   Le cinéma a demandé le 2 décembre 2026 d'annoncer ses invitations
   à offrir avec des macarons ronds. Ils se collent de travers sur le
   coin de quelques affiches du mur (assets/js/home-macarons-coins.js)
   et se gèrent dans le Studio, rubrique « Accueil ».

   Les scripts du site sont chargés tels quels, comme dans le
   navigateur, sur toutes les largeurs d'écran où le mur change de
   forme. On vérifie ce qui se verrait :
     - aucun macaron coupé par le bord de l'écran ;
     - jamais deux macarons l'un sur l'autre, d'un cycle à l'autre
       compris ;
     - un macaron visible dès l'arrivée sur le site ;
     - aucun macaron qui change, ni ne saute d'un cran dans sa
       rotation, quand le défilement infini se recale ;
     - une rotation au défilement ni trop lente ni trop rapide, et
       aucune pour qui a demandé moins d'animations ;
     - l'image découpée sur le recadrage choisi dans le Studio ;
     - aucun lien « javascript: », aucun texte non échappé.

   Pour lancer :  npm test
   ============================================================ */
import { readFileSync } from "node:fs";
import vm from "node:vm";

function chargerLeSite(mouvementReduit = false) {
  const fenetre = {
    addEventListener: () => {},
    matchMedia: (requete) => ({ matches: mouvementReduit && requete.includes("reduce") }),
    location: { href: "https://www.zinema.ch/" },
    ZinemaData: { projectId: "vle63mzm", dataset: "production" },
  };
  fenetre.window = fenetre;
  fenetre.URL = URL;
  vm.createContext(fenetre);
  for (const fichier of ["render.js", "home-grille.js", "home-macarons-coins.js", "home-macarons.js"]) {
    const code = readFileSync(new URL(`../assets/js/${fichier}`, import.meta.url), "utf8");
    vm.runInContext(code, fenetre, { filename: fichier });
  }
  return fenetre;
}

const site = chargerLeSite();
const Grille = site.ZinemaHomeGrille;
const Coins = site.ZinemaHomeMacaronsCoins;
const Macarons = site.ZinemaHomeMacarons;

let echecs = 0;
let reussites = 0;

function verifier(intitule, obtenu, attendu) {
  const memeChose = JSON.stringify(obtenu) === JSON.stringify(attendu);
  if (memeChose) {
    reussites += 1;
    console.log(`  ✓ ${intitule}`);
  } else {
    echecs += 1;
    console.log(`  ✗ ${intitule}`);
    console.log(`      attendu : ${JSON.stringify(attendu)}`);
    console.log(`      obtenu  : ${JSON.stringify(obtenu)}`);
  }
}

/* Les écrans essayés : la largeur, et la hauteur du mur sous la
   barre de navigation (3,5 rem sur téléphone, 4,5 rem au-delà de
   768 px, à 18 px le rem). Les hauteurs sont les plus basses
   courantes pour chaque largeur : un macaron vu là l'est partout. */
const ECRANS = [
  { largeur: 320, hauteur: 568 - 63 },
  { largeur: 375, hauteur: 667 - 63 },
  { largeur: 390, hauteur: 844 - 63 },
  { largeur: 430, hauteur: 932 - 63 },
  { largeur: 768, hauteur: 1024 - 81 },
  { largeur: 1024, hauteur: 768 - 81 },
  { largeur: 1280, hauteur: 720 - 81 },
  { largeur: 1440, hauteur: 900 - 81 },
  { largeur: 1920, hauteur: 1080 - 81 },
  { largeur: 2560, hauteur: 1440 - 81 },
];

/* Les affiches d'un cycle, avec celles des cycles voisins qui
   débordent dessus. */
function affichesAutour(g) {
  const liste = [];
  for (const decalage of [-g.cycle, 0, g.cycle]) {
    for (const c of Grille.casesDuCycle(g)) {
      liste.push({ gauche: c.left, droite: c.left + c.width, haut: c.top + decalage, bas: c.top + c.height + decalage });
    }
  }
  return liste;
}

function centre(pose) {
  return { x: pose.left + pose.taille / 2, y: pose.top + pose.taille / 2 };
}

console.log("\nOù se collent les macarons");

for (const ecran of ECRANS) {
  const g = Grille.grille(ecran.largeur);
  const poses = Coins.placements(g);
  const nom = `${ecran.largeur} px`;

  verifier(`${nom} : au moins un macaron par cycle`, poses.length >= 1, true);

  verifier(
    `${nom} : aucun macaron coupé par le bord de l'écran`,
    poses.every((p) => p.left >= 0 && p.left + p.taille <= ecran.largeur),
    true,
  );

  /* Le centre tombe dans une affiche : le macaron est collé sur une
     affiche, pas dans le vide entre deux. */
  const affiches = affichesAutour(g);
  verifier(
    `${nom} : chaque macaron est collé sur une affiche`,
    poses.every((p) => {
      const c = centre(p);
      return affiches.some((a) => c.x > a.gauche && c.x < a.droite && c.y > a.haut && c.y < a.bas);
    }),
    true,
  );

  /* Chaque macaron, et ceux du cycle suivant : aucun recouvrement. */
  const tous = poses.concat(poses.map((p) => ({ ...p, top: p.top + g.cycle })));
  let chevauchement = false;
  for (let i = 0; i < tous.length; i += 1) {
    for (let j = i + 1; j < tous.length; j += 1) {
      const a = centre(tous[i]);
      const b = centre(tous[j]);
      if (Math.hypot(a.x - b.x, a.y - b.y) < tous[i].taille) chevauchement = true;
    }
  }
  verifier(`${nom} : jamais deux macarons l'un sur l'autre`, chevauchement, false);

  /* À l'arrivée, le mur montre le haut d'un cycle, un trait plus
     haut (home.js, startTop). */
  const premier = poses[0];
  verifier(
    `${nom} : le premier macaron se voit en entier dès l'arrivée`,
    premier.top + g.ligne >= 0 && premier.top + premier.taille + g.ligne <= ecran.hauteur,
    true,
  );

  verifier(
    `${nom} : deux macarons qui se suivent ne sont pas penchés pareil`,
    poses.every((p, i) => i === 0 || p.angle !== poses[i - 1].angle),
    true,
  );

  verifier(`${nom} : le même mur d'un affichage à l'autre`, Coins.placements(Grille.grille(ecran.largeur)), poses);
}

console.log("\nQuel macaron sur quel coin");

const SAUT = 8;
let stableAuRecalage = true;
let tousMontres = true;
for (let nombre = 1; nombre <= 7; nombre += 1) {
  for (let parCycle = 1; parCycle <= 3; parCycle += 1) {
    const vus = new Set();
    for (let copie = 0; copie < 16; copie += 1) {
      for (let j = 0; j < parCycle; j += 1) {
        const rang = Coins.rangDuMacaron(j, copie, parCycle, nombre, SAUT);
        vus.add(rang);
        if (rang !== Coins.rangDuMacaron(j, copie + SAUT, parCycle, nombre, SAUT)) stableAuRecalage = false;
      }
    }
    if (vus.size !== nombre) tousMontres = false;
  }
}
verifier("aucun macaron ne change quand le défilement se recale de huit cycles", stableAuRecalage, true);
verifier("chaque macaron de la campagne finit par passer sur le mur", tousMontres, true);
verifier(
  "à l'arrivée, le premier coin porte le premier macaron du Studio",
  Coins.rangDuMacaron(0, SAUT, 2, 5, SAUT),
  0,
);

console.log("\nLa rotation au défilement");

let memeAngleAuRecalage = true;
let arriveeDroite = true;
let vitesseJuste = true;
for (const ecran of ECRANS) {
  const g = Grille.grille(ecran.largeur);
  for (let y = 0; y < g.cycle * 4; y += 37) {
    const ici = Coins.angleDuDefilement(SAUT * g.cycle + y, g.cycle, SAUT);
    const plusBas = Coins.angleDuDefilement(2 * SAUT * g.cycle + y, g.cycle, SAUT);
    const ecart = Math.abs(ici - plusBas) % 360;
    if (Math.min(ecart, 360 - ecart) > 0.2) memeAngleAuRecalage = false;
  }
  /* À l'arrivée (home.js, startTop), le macaron a sa pente de départ. */
  const arrivee = Coins.angleDuDefilement(SAUT * g.cycle - g.ligne, g.cycle, SAUT);
  if (Math.min(arrivee, 360 - arrivee) > 2) arriveeDroite = false;
  /* La vitesse se mesure au doigt, pas à l'écran : entre 1 500 et
     2 100 pixels défilés pour un tour, sur toutes les largeurs. Un
     écran de téléphone fait ainsi tourner d'un tiers à un demi-tour. */
  const depart = SAUT * g.cycle;
  let parcouru = 0;
  for (let y = depart; y < depart + 400; y += 1) {
    const pas = Coins.angleDuDefilement(y + 1, g.cycle, SAUT) - Coins.angleDuDefilement(y, g.cycle, SAUT);
    parcouru += pas < -180 ? pas + 360 : pas;
  }
  const pixelsParTour = (400 / parcouru) * 360;
  if (pixelsParTour < 1500 || pixelsParTour > 2100) vitesseJuste = false;
}
verifier("le recalage du défilement tombe sur le même angle : aucun macaron ne saute", memeAngleAuRecalage, true);
verifier("à l'arrivée, chaque macaron garde sa pente de départ", arriveeDroite, true);
verifier("un tour pour 1 500 à 2 100 pixels défilés, sur toutes les largeurs", vitesseJuste, true);

function sceneDeTest() {
  const ecrits = [];
  const macaron = () => ({ style: { setProperty: (nom, valeur) => ecrits.push([nom, valeur]) } });
  return { ecrits, querySelectorAll: () => [macaron(), macaron()] };
}
const scene = sceneDeTest();
Macarons.tourner(scene, 500, 1000, SAUT);
verifier(
  "en défilant, chaque macaron reçoit le même angle",
  scene.ecrits.map(([nom]) => nom).concat(scene.ecrits[0][1] === scene.ecrits[1][1]),
  ["--macaron-tour", "--macaron-tour", true],
);
const sceneCalme = sceneDeTest();
chargerLeSite(true).ZinemaHomeMacarons.tourner(sceneCalme, 500, 1000, SAUT);
verifier("moins d'animations demandé : les macarons ne tournent pas", sceneCalme.ecrits.length, 0);

console.log("\nL'image du macaron");

const image = (ref, reglages = {}) => ({ asset: { _ref: ref }, ...reglages });
const rect = (url) => (url ? new URL(url).searchParams.get("rect") : null);

verifier(
  "sans recadrage, un carré au milieu de l'image",
  rect(Macarons.urlDuMacaron(image("image-abc-1000x800-png"), 400, "p", "d")),
  "100,0,800,800",
);
verifier(
  "le recadrage du Studio est respecté",
  rect(
    Macarons.urlDuMacaron(
      image("image-abc-1000x1000-png", { crop: { left: 0.1, right: 0.1, top: 0, bottom: 0 } }),
      400,
      "p",
      "d",
    ),
  ),
  "100,100,800,800",
);
verifier(
  "centré sur le point important, sans sortir du recadrage",
  rect(Macarons.urlDuMacaron(image("image-abc-1200x800-png", { hotspot: { x: 0.95, y: 0.5 } }), 400, "p", "d")),
  "400,0,800,800",
);
verifier(
  "une image carrée, à la taille demandée, au format le plus léger",
  (() => {
    const p = new URL(Macarons.urlDuMacaron(image("image-abc-800x800-png"), 400, "p", "d")).searchParams;
    return [p.get("w"), p.get("h"), p.get("fit"), p.get("auto")];
  })(),
  ["400", "400", "crop", "format"],
);
verifier(
  "une image illisible ne donne aucune adresse",
  [
    Macarons.urlDuMacaron(image("pas-une-image"), 400, "p", "d"),
    Macarons.urlDuMacaron({}, 400, "p", "d"),
    Macarons.urlDuMacaron(null, 400, "p", "d"),
  ],
  [null, null, null],
);

console.log("\nLe lien du macaron");

const base = "https://www.zinema.ch/";
verifier(
  "une page web devient un lien",
  Macarons.lienSur("https://www.zinema.ch/contact/", base),
  "https://www.zinema.ch/contact/",
);
verifier("une adresse relative mène à la page du site", Macarons.lienSur("contact/", base), "https://www.zinema.ch/contact/");
verifier(
  "jamais de lien « javascript: », « data: » ou vide",
  [
    Macarons.lienSur("javascript:alert(1)", base),
    Macarons.lienSur(" JavaScript:alert(1)", base),
    Macarons.lienSur("data:text/html,<b>", base),
    Macarons.lienSur("   ", base),
    Macarons.lienSur(null, base),
  ],
  [null, null, null, null, null],
);

console.log("\nLes campagnes du Studio");

/* Les vraies images Sanity ont un nom en chiffres et lettres de a à f. */
const vert = image("image-ae1-800x800-png", { alt: "Offrez des places de cinéma" });
const jaune = image("image-bb2-800x800-png", { alt: "Offrez des places de cinéma" });
verifier(
  "un macaron par image, chacun avec le lien de sa campagne, dans l'ordre",
  Macarons.aplatir([
    { lien: "https://www.zinema.ch/contact/", images: [vert, { alt: "sans fichier" }] },
    { images: [jaune] },
    null,
  ]).map((m) => [m.image.asset._ref, m.lien]),
  [
    ["image-ae1-800x800-png", "https://www.zinema.ch/contact/"],
    ["image-bb2-800x800-png", null],
  ],
);
verifier("rien publié, rien collé", [Macarons.aplatir([]).length, Macarons.aplatir(null).length], [0, 0]);

console.log("\nLe macaron dessiné");

const g = Grille.grille(390);
const poses = Coins.placements(g);
const piege = image("image-ae1-800x800-png", { alt: 'Offrez "des places" <b>de cinéma</b>' });
const sansLien = Macarons.coucheHTML([{ image: piege, lien: null }], poses, SAUT, SAUT, 781);
const avecLien = Macarons.coucheHTML(
  [{ image: vert, lien: 'https://www.zinema.ch/contact/?a="b"' }],
  poses,
  SAUT,
  SAUT,
  781,
);
const lienPiege = Macarons.coucheHTML([{ image: vert, lien: "javascript:alert(1)" }], poses, SAUT, SAUT, 781);

verifier(
  "le texte du macaron est échappé, et le macaron sans lien n'est pas un lien",
  [sansLien.includes("<b>"), sansLien.includes('alt="Offrez &quot;des places&quot; &lt;b&gt;'), sansLien.includes("<a ")],
  [false, true, false],
);
verifier(
  "le macaron avec lien est un lien, adresse échappée",
  [avecLien.startsWith('<a class="macaron macaron--lien" href="https://www.zinema.ch/contact/?a=%22b%22"')],
  [true],
);
verifier("un lien « javascript: » donne un macaron qui ne mène nulle part", lienPiege.includes("javascript"), false);
verifier(
  "visible à l'arrivée : chargé tout de suite ; plus bas, seulement à l'approche",
  [
    sansLien.includes('loading="eager"'),
    Macarons.coucheHTML([{ image: vert, lien: null }], poses, SAUT + 1, SAUT, 781).includes('loading="lazy"'),
  ],
  [true, true],
);
verifier("sans macaron, rien n'est ajouté au mur", Macarons.coucheHTML([], poses, SAUT, SAUT, 781), "");

console.log(
  `\n${reussites} vérification${reussites > 1 ? "s" : ""} passée${reussites > 1 ? "s" : ""}` +
    (echecs ? `, ${echecs} en échec.\n` : ".\n"),
);

if (echecs > 0) {
  console.error("Les macarons de l'accueil ne se posent plus comme prévu.\n");
  process.exit(1);
}
