import { imageZinema } from "./objects/imageZinema";

import { film } from "./film";
import { screening } from "./screening";
import { sansFilm } from "./sansFilm";
import { evenement } from "./evenement";
import { pub } from "./pub";
import { macarons } from "./macarons";
import { histoire } from "./histoire";
import { siteSettings } from "./siteSettings";
import { abonnements } from "./abonnements";
import { location } from "./location";
import { commande } from "./commande";

export const schemaTypes = [
  // Brique réutilisée par toutes les images du site
  imageZinema,

  // Contenu courant
  film,
  screening,
  // Vacances, projection privée : posées dans la grille à la place d'un film
  sansFilm,
  evenement,
  // Une annonce sans date, affichée avec les événements
  pub,
  // Les macarons collés sur le mur de l'accueil, une fiche par campagne
  macarons,

  // Documents uniques (une seule fiche pour tout le site)
  siteSettings,
  abonnements,
  location,
  histoire,

  // Billetterie : créé automatiquement par le serveur, jamais à la main
  commande,
];

/** Types dont il n'existe qu'une seule fiche : pas de bouton « créer ». */
export const typesUniques = ["siteSettings", "abonnements", "location", "histoire"];

/** Types que personne ne crée à la main depuis le Studio. */
export const typesNonCreables = [...typesUniques, "commande"];
