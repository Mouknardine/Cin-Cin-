import type { StructureResolver } from "sanity/structure";
import {
  ArchiveIcon,
  BellIcon,
  BookIcon,
  CalendarIcon,
  CogIcon,
  CreditCardIcon,
  HomeIcon,
  ImagesIcon,
  PlayIcon,
  RemoveCircleIcon,
  SparklesIcon,
  UsersIcon,
} from "@sanity/icons";

import { groqCoche } from "./plugins/planification/utils/etats-du-film";
import { FILTRE_PROJECTION_A_VENIR } from "./plugins/planification/utils/projection-de-la-fiche";

/* ============================================================
   L'organisation du Studio.

   Deux règles, et rien d'autre :

   1. Chaque entrée porte le nom de la page du site où son contenu
      apparaît — Accueil, Films, Agenda, Événements, Location,
      Histoire, Membership, Infos. Aucun mot inventé.

   2. Une chose, un seul endroit. Pas de liste qui répète une autre
      liste, pas de raccourci qui rouvre une fiche déjà accessible
      ailleurs : c'est ce qui rend un Studio illisible.

   Les horaires d'un film ne sont donc PAS une rubrique : ils se
   règlent dans la fiche du film, où ils appartiennent.
   ============================================================ */

const aujourdhui = () => new Date().toISOString().slice(0, 10);

/* Le jour à l'heure du cinéma, comme le site : à minuit passé, la
   date UTC aurait encore un jour de retard. */
const aujourdhuiLocal = (): string => {
  const maintenant = new Date();
  const mois = String(maintenant.getMonth() + 1).padStart(2, "0");
  const jour = String(maintenant.getDate()).padStart(2, "0");
  return `${maintenant.getFullYear()}-${mois}-${jour}`;
};

export const deskStructure: StructureResolver = (S) =>
  S.list()
    .title("Zinéma")
    .items([
      /* ---------------- Accueil ----------------
         Le mur d'affiches se remplit tout seul (films et événements).
         Seuls s'y ajoutent à la main les macarons collés par-dessus,
         une fiche par campagne : la plus récente en haut. */
      S.listItem()
        .id("accueil")
        .title("Accueil")
        .icon(ImagesIcon)
        .child(
          S.documentTypeList("macarons")
            .title("Macarons de l'accueil")
            .defaultOrdering([{ field: "premierJour", direction: "desc" }])
        ),

      /* ---------------- Films ----------------
         Une seule liste : chaque ligne affiche déjà l'affiche, le
         titre, l'état du film et sa réalisation. Quatre sous-listes
         filtrées n'apprenaient rien de plus. */
      S.listItem()
        .id("films")
        .title("Films")
        .icon(PlayIcon)
        .child(
          S.documentTypeList("film")
            .title("Films")
            .defaultOrdering([{ field: "title", direction: "asc" }])
        ),

      /* ---------------- Agenda ----------------
         Séparé en deux parce qu'il y en a beaucoup, et qu'on ne
         travaille jamais sur les séances passées. */
      S.listItem()
        .id("agenda")
        .title("Agenda")
        .icon(CalendarIcon)
        .child(
          S.list()
            .title("Agenda")
            .items([
              S.listItem()
                .id("agenda-a-venir")
                .title("Séances à venir")
                .icon(CalendarIcon)
                .child(
                  S.documentTypeList("screening")
                    .title("Séances à venir")
                    .filter('_type == "screening" && date >= $debut')
                    .params({ debut: aujourdhui() })
                    .defaultOrdering([
                      { field: "date", direction: "asc" },
                      { field: "time", direction: "asc" },
                    ])
                ),
              S.listItem()
                .id("agenda-passees")
                .title("Séances passées")
                .icon(ArchiveIcon)
                .child(
                  S.documentTypeList("screening")
                    .title("Séances passées")
                    .filter('_type == "screening" && date < $debut')
                    .params({ debut: aujourdhui() })
                    .defaultOrdering([
                      { field: "date", direction: "desc" },
                      { field: "time", direction: "desc" },
                    ])
                ),
              /* Les jours sans film, tels que l'agenda les annonce.
                 Ils se posent depuis la grille de la Planification ;
                 cette liste sert à les retrouver et à les corriger. */
              S.listItem()
                .id("agenda-sans-film")
                .title("Vacances et projections privées")
                .icon(RemoveCircleIcon)
                .child(
                  S.documentTypeList("sansFilm")
                    .title("Vacances et projections privées")
                    .filter('_type == "sansFilm" && date >= $debut')
                    .params({ debut: aujourdhui() })
                    .defaultOrdering([
                      { field: "date", direction: "asc" },
                      { field: "time", direction: "asc" },
                    ])
                ),
            ])
        ),

      /* ---------------- Événements ----------------
         La rubrique montre tout ce que la page Événements du site
         annonce, en trois listes :

           - les événements saisis ici (cycles, brunchs…), du plus
             récent au plus ancien ;
           - les pubs permanentes, sans date ;
           - les films qui s'y affichent d'eux-mêmes — ceux qui sortent
             prochainement, les avant-premières, premières et
             projections extraordinaires (dès que le statut est coché,
             même sans jour encore), et
             ceux qui passent en présence d'un invité —, par date de
             sortie. Un clic ouvre la fiche du film ; rien à ressaisir.

         Deux listes et non une seule : un événement et un film n'ont
         pas la même date (« Premier jour » d'un côté, « Date de
         sortie » de l'autre), et le Studio refuse de trier une liste
         mélangée sur un champ que l'un des deux n'a pas — il affichait
         une erreur et réessayait sans fin.

         Le filtre des films reprend exactement celui du site
         (getFilmsAnnonces dans assets/js/data.js) : le jour de sa
         sortie, un film quitte la liste tout seul. */
      S.listItem()
        .id("evenements")
        .title("Événements")
        .icon(SparklesIcon)
        .child(
          S.list()
            .id("evenements-rubrique")
            .title("Événements")
            .items([
              S.listItem()
                .id("evenements-saisis")
                .title("Événements")
                .icon(SparklesIcon)
                .child(
                  S.documentTypeList("evenement")
                    .title("Événements")
                    .defaultOrdering([{ field: "dateDebut", direction: "desc" }])
                ),
              /* Les annonces sans date (demande du cinéma, 11 décembre
                 2026) : sur la page Événements comme un événement,
                 sans jamais de date au-dessus du titre. */
              S.listItem()
                .id("evenements-pubs")
                .title("Pubs permanentes")
                .icon(BellIcon)
                .child(
                  S.documentTypeList("pub")
                    .title("Pubs permanentes")
                    .defaultOrdering([{ field: "_createdAt", direction: "desc" }])
                ),
              S.listItem()
                .id("evenements-films-annonces")
                .title("Films annoncés")
                .icon(PlayIcon)
                .child(
                  S.documentTypeList("film")
                    .id("films-annonces")
                    .title("Films annoncés")
                    .apiVersion("2024-06-01")
                    .filter(
                      '_type == "film" && status != "passe" && (' +
                        '(' + groqCoche("prochainement") + ' && !(defined(releaseDate) && releaseDate <= $today)) || ' +
                        FILTRE_PROJECTION_A_VENIR + ' || ' +
                        '(defined(presence) && presence != ""))'
                    )
                    .params({ today: aujourdhuiLocal() })
                    .defaultOrdering([{ field: "releaseDate", direction: "asc" }])
                ),
            ])
        ),

      /* ---------------- Location ----------------
         Les espaces qu'on peut louer, et l'adresse qui reçoit les
         demandes envoyées depuis le site. Une seule fiche. */
      S.listItem()
        .id("location")
        .title("Location")
        .icon(HomeIcon)
        .child(
          S.document()
            .schemaType("location")
            .documentId("location")
            .title("Location des espaces")
        ),

      /* ---------------- Histoire ----------------
         La frise n'est plus dans le menu du site : on y entre par
         une case de la page Infos. Elle se modifie ici, dans une
         seule fiche — la phrase d'accueil et les étapes, dans
         l'ordre où la page se lit. */
      S.listItem()
        .id("histoire")
        .title("Histoire")
        .icon(BookIcon)
        .child(
          S.document()
            .schemaType("histoire")
            .documentId("histoire")
            .title("Histoire")
        ),

      /* ---------------- Membership ---------------- */
      S.listItem()
        .id("membership")
        .title("Membership")
        .icon(UsersIcon)
        .child(
          S.document()
            .schemaType("abonnements")
            .documentId("abonnements")
            .title("Formules et paiement")
        ),

      S.divider(),

      /* ---------------- Réglages ----------------
         Adresse, horaires, téléphones, e-mails, tarifs, salles,
         réseaux sociaux. Un seul endroit, atteint d'un seul
         chemin. */
      S.listItem()
        .id("reglages")
        .title("Réglages du cinéma")
        .icon(CogIcon)
        .child(
          S.document()
            .schemaType("siteSettings")
            .documentId("siteSettings")
            .title("Réglages du cinéma")
        ),

      S.listItem()
        .id("billets")
        .title("Billets vendus")
        .icon(CreditCardIcon)
        .child(
          S.documentTypeList("commande")
            .title("Billets vendus")
            // Par date d'achat (creeLe), pas par _createdAt : le
            // 18.11.2026, les commandes ont été recopiées dans le
            // dossier privé, et leur _createdAt est devenu ce jour-là.
            .defaultOrdering([{ field: "creeLe", direction: "desc" }])
        ),
    ]);
