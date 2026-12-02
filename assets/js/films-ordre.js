/* ============================================================
   Zinéma — page Films : dans quel ordre se lit une rubrique.

   « À l'affiche » : les derniers arrivés en haut (demande du
   cinéma, 2 décembre 2026 : « ça serait mieux que les derniers
   ajoutés apparaissent en haut »). Avant, la page rangeait tout par
   ordre alphabétique.

   Arrivé quand ? Le jour où le film est entré dans la rubrique :
     - un film annoncé à l'avance (« Prochainement ») y entre le
       jour de sa sortie, même s'il a été créé dans le Studio des
       semaines plus tôt ;
     - un film ajouté directement à l'affiche y entre le jour où sa
       fiche a été créée.
   C'est donc la plus tardive des deux dates. À égalité, l'ordre
   alphabétique, pour que la page soit la même d'un affichage à
   l'autre.

   Les autres rubriques gardent l'ordre alphabétique.
   ============================================================ */
(function (global) {
  "use strict";

  /** Le moment où le film est arrivé à l'affiche, comparable comme
      du texte : « 2026-11-30T13:12:16Z ». Vide si l'on n'en sait
      rien : le film se range alors en bas. */
  function arriveeALAffiche(film) {
    var creation = typeof film._createdAt === "string" ? film._createdAt : "";
    var sortie = /^\d{4}-\d{2}-\d{2}$/.test(String(film.releaseDate || ""))
      ? film.releaseDate + "T00:00:00Z"
      : "";
    return sortie > creation ? sortie : creation;
  }

  function parTitre(a, b) {
    return String(a.title || "").localeCompare(String(b.title || ""), "fr");
  }

  /** Les films d'une rubrique, dans l'ordre où la page les montre.
      La liste reçue n'est jamais modifiée. */
  function ranger(films, statut) {
    var copie = films.slice();
    if (statut !== "a-laffiche") return copie.sort(parTitre);
    return copie.sort(function (a, b) {
      var arriveeA = arriveeALAffiche(a);
      var arriveeB = arriveeALAffiche(b);
      if (arriveeA !== arriveeB) return arriveeA < arriveeB ? 1 : -1;
      return parTitre(a, b);
    });
  }

  global.ZinemaFilmsOrdre = { ranger: ranger };
})(window);
