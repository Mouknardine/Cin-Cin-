/* ============================================================
   Zinéma — page Événements : dans quel ordre se lisent les
   événements.

   Le dernier mis en ligne en haut (demande du cinéma, 2 décembre
   2026 : « il serait bien que le dernier évènement mis en ligne soit
   tout en haut de la page Events : pour le moment, il est tout en
   bas »). Avant, la page les rangeait par premier jour.

   « Mis en ligne » = le jour où la fiche a été créée dans le
   Studio. À égalité, le plus proche dans le temps d'abord, pour que
   la page soit la même d'un affichage à l'autre. Une fiche dont on
   ne connaît pas la date de création se range en bas.

   L'accueil et la page d'un événement seul ne dépendent pas de cet
   ordre.
   ============================================================ */
(function (global) {
  "use strict";

  function texte(valeur) {
    return typeof valeur === "string" ? valeur : "";
  }

  function parAjoutPuisDate(a, b) {
    var ajoutA = texte(a._createdAt);
    var ajoutB = texte(b._createdAt);
    if (ajoutA !== ajoutB) return ajoutA < ajoutB ? 1 : -1;
    return texte(a.dateDebut).localeCompare(texte(b.dateDebut));
  }

  /** Les événements dans l'ordre où la page les montre. La liste
      reçue n'est jamais modifiée. */
  function ranger(evenements) {
    if (!Array.isArray(evenements)) return [];
    return evenements.slice().sort(parAjoutPuisDate);
  }

  global.ZinemaEvenementsOrdre = { ranger: ranger };
})(window);
