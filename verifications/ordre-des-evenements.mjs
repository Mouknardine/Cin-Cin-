/* ============================================================
   L'ordre des événements sur la page Événements, vérifié.

   Le cinéma a demandé le 2 décembre 2026 que le dernier événement
   mis en ligne soit tout en haut de la page : elle les rangeait par
   premier jour, et le Marché de Noël, ajouté le jour même, tombait
   tout en bas (voir assets/js/evenements-ordre.js).

   Le cas principal reprend les événements à venir ce jour-là, avec
   leurs vraies dates du Studio.

   Pour lancer :  npm test
   ============================================================ */
import { readFileSync } from "node:fs";
import vm from "node:vm";

function chargerLOrdreDuSite() {
  const fenetre = {};
  fenetre.window = fenetre;
  vm.createContext(fenetre);
  const code = readFileSync(new URL("../assets/js/evenements-ordre.js", import.meta.url), "utf8");
  vm.runInContext(code, fenetre, { filename: "evenements-ordre.js" });
  return fenetre.ZinemaEvenementsOrdre.ranger;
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

const titres = (evenements) => evenements.map((e) => e.title);

/* Les événements à venir le 2 décembre 2026, dans l'ordre où Sanity
   les envoie (par premier jour), avec leurs dates du Studio. */
const A_VENIR = [
  { title: "Le Cosmic Impro Club est au Zinéma", _createdAt: "2026-11-03T10:28:20Z", dateDebut: "2026-11-12" },
  { title: "CUMBIA DEL ZINEMA", _createdAt: "2026-11-16T14:47:18Z", dateDebut: "2026-12-04" },
  { title: "MILONGA DEL ZINEMA", _createdAt: "2026-10-26T15:22:05Z", dateDebut: "2026-12-12" },
  { title: 'MARCHE DE NOËL "FÊTE-LE-TOI-MÊME"', _createdAt: "2026-12-02T08:55:44Z", dateDebut: "2026-12-19" },
];

console.log("\nPage Événements : le dernier mis en ligne en haut");

verifier("les événements du 2 décembre 2026, du dernier ajouté au premier", titres(ranger(A_VENIR)), [
  'MARCHE DE NOËL "FÊTE-LE-TOI-MÊME"',
  "CUMBIA DEL ZINEMA",
  "Le Cosmic Impro Club est au Zinéma",
  "MILONGA DEL ZINEMA",
]);

verifier(
  "ajoutés au même instant : le plus proche dans le temps d'abord ; sans date d'ajout lisible : en bas, eux aussi par premier jour",
  titres(
    ranger([
      { title: "Sans date d'ajout", dateDebut: "2026-12-01" },
      { title: "Le 20", _createdAt: "2026-12-01T10:00:00Z", dateDebut: "2026-12-20" },
      { title: "Le 10", _createdAt: "2026-12-01T10:00:00Z", dateDebut: "2026-12-10" },
      { title: "Date illisible", _createdAt: 42, dateDebut: "2026-12-05" },
    ]),
  ),
  ["Le 10", "Le 20", "Sans date d'ajout", "Date illisible"],
);

const avant = titres(A_VENIR);
ranger(A_VENIR);
verifier("la liste reçue n'est jamais modifiée", titres(A_VENIR), avant);
verifier("une liste absente donne une liste vide", ranger(null), []);

console.log(
  `\n${reussites} vérification${reussites > 1 ? "s" : ""} passée${reussites > 1 ? "s" : ""}` +
    (echecs ? `, ${echecs} en échec.\n` : ".\n"),
);

if (echecs > 0) {
  console.error("L'ordre de la page Événements n'est plus celui demandé par le cinéma.\n");
  process.exit(1);
}
