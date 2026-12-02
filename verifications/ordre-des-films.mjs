/* ============================================================
   L'ordre des films sur la page Films, vérifié.

   Le cinéma a demandé le 2 décembre 2026 que, dans « À l'affiche »,
   les derniers ajoutés apparaissent en haut : la page rangeait tout
   par ordre alphabétique. Un film annoncé à l'avance arrive à
   l'affiche le jour de sa sortie, pas le jour où sa fiche a été
   créée (voir assets/js/films-ordre.js).

   Le cas principal reprend les films à l'affiche ce jour-là, avec
   leurs vraies dates du Studio.

   Pour lancer :  npm test
   ============================================================ */
import { readFileSync } from "node:fs";
import vm from "node:vm";

function chargerLOrdreDuSite() {
  const fenetre = {};
  fenetre.window = fenetre;
  vm.createContext(fenetre);
  const code = readFileSync(new URL("../assets/js/films-ordre.js", import.meta.url), "utf8");
  vm.runInContext(code, fenetre, { filename: "films-ordre.js" });
  return fenetre.ZinemaFilmsOrdre.ranger;
}

const ranger = chargerLOrdreDuSite();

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

const titres = (films) => films.map((f) => f.title);

/* Les films à l'affiche le 2 décembre 2026, dates du Studio. */
const AFFICHE = [
  { title: "DENTRO", _createdAt: "2026-10-12T13:26:10Z", releaseDate: "2026-10-28" },
  { title: "ENJOY YOUR STAY", _createdAt: "2026-11-16T12:15:37Z", releaseDate: null },
  { title: "ISLANDE, UN JOUR SANS FEMMES", _createdAt: "2026-11-23T11:34:47Z", releaseDate: null },
  { title: "MR. NOBODY AGAINST PUTIN", _createdAt: "2026-10-05T14:05:00Z", releaseDate: "2026-11-11" },
  { title: "NICOLE NICOLE", _createdAt: "2026-11-30T13:12:16Z", releaseDate: null },
  { title: "ORWELL: 2+2 = 5", _createdAt: "2026-11-30T13:02:22Z", releaseDate: null },
  { title: "UN BON PETIT SOLDAT", _createdAt: "2026-11-23T11:19:15Z", releaseDate: null },
  { title: "WE ARE MAKING A FILM ABOUT MARK FISHER", _createdAt: "2026-10-26T16:19:36Z", releaseDate: "2026-11-17" },
];

console.log("\nÀ l'affiche : les derniers arrivés en haut");

verifier("les films du 2 décembre 2026, du dernier arrivé au premier", titres(ranger(AFFICHE, "a-laffiche")), [
  "NICOLE NICOLE",
  "ORWELL: 2+2 = 5",
  "ISLANDE, UN JOUR SANS FEMMES",
  "UN BON PETIT SOLDAT",
  "WE ARE MAKING A FILM ABOUT MARK FISHER",
  "ENJOY YOUR STAY",
  "MR. NOBODY AGAINST PUTIN",
  "DENTRO",
]);

verifier(
  "un film annoncé à l'avance arrive à l'affiche le jour de sa sortie, pas le jour de sa fiche",
  titres(
    ranger(
      [
        { title: "Ajouté le 16", _createdAt: "2026-11-16T12:00:00Z" },
        { title: "Créé en octobre, sorti le 17", _createdAt: "2026-10-26T16:00:00Z", releaseDate: "2026-11-17" },
      ],
      "a-laffiche",
    ),
  ),
  ["Créé en octobre, sorti le 17", "Ajouté le 16"],
);

verifier(
  "une reprise d'un vieux film se range au jour de sa fiche, pas à sa sortie d'origine",
  titres(
    ranger(
      [
        { title: "Reprise", _createdAt: "2026-11-25T09:00:00Z", releaseDate: "1995-03-01" },
        { title: "Nouveau", _createdAt: "2026-11-20T09:00:00Z" },
      ],
      "a-laffiche",
    ),
  ),
  ["Reprise", "Nouveau"],
);

verifier(
  "arrivés le même instant : l'ordre alphabétique ; sans date connue : en bas",
  titres(
    ranger(
      [
        { title: "Sans date" },
        { title: "Zèbre", releaseDate: "2026-11-20", _createdAt: "2026-11-01T00:00:00Z" },
        { title: "Abeille", releaseDate: "2026-11-20", _createdAt: "2026-11-02T00:00:00Z" },
        { title: "Date illisible", releaseDate: "bientôt", _createdAt: 42 },
      ],
      "a-laffiche",
    ),
  ),
  ["Abeille", "Zèbre", "Date illisible", "Sans date"],
);

console.log("\nLes autres rubriques");

verifier(
  "« Prochainement » et les autres rubriques gardent l'ordre alphabétique",
  titres(ranger(AFFICHE.slice(0, 3).reverse(), "prochainement")),
  ["DENTRO", "ENJOY YOUR STAY", "ISLANDE, UN JOUR SANS FEMMES"],
);

const avant = titres(AFFICHE);
ranger(AFFICHE, "a-laffiche");
verifier("la liste reçue n'est jamais modifiée", titres(AFFICHE), avant);

console.log(
  `\n${reussites} vérification${reussites > 1 ? "s" : ""} passée${reussites > 1 ? "s" : ""}` +
    (echecs ? `, ${echecs} en échec.\n` : ".\n"),
);

if (echecs > 0) {
  console.error("L'ordre des films de la page Films n'est plus celui demandé par le cinéma.\n");
  process.exit(1);
}
