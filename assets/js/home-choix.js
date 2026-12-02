/* ============================================================
   Zinéma — accueil : ce qui monte sur le mur.

   Rien à cocher dans le Studio : publier un film ou un événement
   suffit à le voir apparaître. Ce fichier ne fait que trier et
   mettre en forme ; la géométrie du mur vit dans home-grille.js,
   la répartition dans home-mur.js et le défilement dans home.js.
   ============================================================ */
(function (global) {
  "use strict";

  /* Une affiche réellement déposée dans Sanity, par opposition à
     l'affiche typographique que le site dessine à partir du titre
     quand il n'y en a pas encore. */
  function isRealImage(image) {
    return window.ZinemaRender.hasRealImage(image);
  }

  /* Ce qui remonte sur l'accueil se décide tout seul, sans case à
     cocher dans le Studio :
       - les films à l'affiche d'abord, avant-premières et premières
         ensuite, puis cycles et films annoncés ;
       - à statut égal, celui dont la prochaine séance est la plus
         proche passe devant ;
       - les événements en cours ou à venir qui ont un visuel.
     Publier un film ou un événement suffit donc à le voir apparaître.

     Et l'inverse : un film qui n'a plus aucune séance à venir (les
     séances annulées ne comptent pas) quitte le mur tout seul, sans
     qu'on ait à le passer sur « Terminé » dans le Studio. Seuls les
     films annoncés — « Prochainement », pas encore sortis — restent
     sans séance : on les annonce justement avant leur programmation. */
  var RANG_STATUT = { "a-laffiche": 0, "avant-premiere": 1, premiere: 1, "projection-extraordinaire": 1, cycle: 2, prochainement: 3 };

  /* Les rubriques du jour d'un film : plusieurs cases peuvent être
     cochées dans le Studio (voir etatDuJour dans assets/js/data.js). */
  function rubriques(film) {
    return Array.isArray(film.statuts) && film.statuts.length ? film.statuts : [film.status];
  }

  /* Le meilleur rang parmi ses rubriques : un film en avant-première
     ET à l'affiche se range avec les films à l'affiche. */
  function rangDuFilm(film) {
    return rubriques(film).reduce(function (meilleur, statut) {
      var rang = RANG_STATUT[statut];
      return rang === undefined ? meilleur : Math.min(meilleur, rang);
    }, 9);
  }

  /* La prochaine séance non annulée de chaque film, « AAAA-MM-JJ HH:MM ».
     Un film absent de la liste n'a plus rien de programmé. */
  function prochaineSeanceParFilm(seances) {
    var parFilm = {};
    (seances || []).forEach(function (s) {
      if (!s.film || !s.film._id || s.status === "annule") return;
      var cle = s.film._id;
      var quand = s.date + " " + (s.time || "");
      if (!parFilm[cle] || quand < parFilm[cle]) parFilm[cle] = quand;
    });
    return parFilm;
  }

  /* Le film a-t-il encore sa place sur le mur ? « seancesConnues »
     est faux quand l'agenda n'a pas pu être chargé : on ne retire
     alors aucun film, plutôt que de vider le mur sur une panne. */
  function estEncoreProgramme(film, prochaine, seancesConnues) {
    if (film.status === "passe") return false;
    if (!seancesConnues || rubriques(film).indexOf("prochainement") !== -1) return true;
    return Boolean(prochaine[film._id]);
  }

  /* « seances » vaut null si l'agenda est indisponible. */
  function selection(films, evenements, seances) {
    var seancesConnues = Array.isArray(seances);
    var prochaine = prochaineSeanceParFilm(seances);

    var filmItems = (films || [])
      .filter(function (f) {
        return estEncoreProgramme(f, prochaine, seancesConnues);
      })
      .sort(function (a, b) {
        /* Les films dont l'affiche est déposée passent devant : le
           mur montre d'abord de vraies affiches, et complète avec
           les affiches typographiques du site pour les films dont
           l'affiche n'est pas encore arrivée. */
        var ia = isRealImage(a.poster) ? 0 : 1;
        var ib = isRealImage(b.poster) ? 0 : 1;
        if (ia !== ib) return ia - ib;
        var ra = rangDuFilm(a);
        var rb = rangDuFilm(b);
        if (ra !== rb) return ra - rb;
        var pa = prochaine[a._id] || "9999";
        var pb = prochaine[b._id] || "9999";
        if (pa !== pb) return pa < pb ? -1 : 1;
        return String(a.title).localeCompare(String(b.title), "fr");
      })
      .slice(0, 10)
      .map(function (f) {
        return {
          title: f.title,
          poster: f.poster,
          /* Repris pour l'affiche typographique, qui écrit le titre,
             la réalisation et l'année. */
          director: f.director,
          year: f.year,
          slug: f.slug,
          href: "film/?s=" + encodeURIComponent(f.slug),
        };
      });

    /* Le visuel vertical de l'événement s'il en a un — c'est le
       format du mur —, sinon son visuel principal. Tous les
       événements en cours ou à venir montent sur le mur : il n'en
       gardait que trois, et le cinéma ne comprenait pas pourquoi le
       flyer du Marché de Noël, le quatrième, n'y était pas
       (2 décembre 2026). */
    var eventItems = (evenements || [])
      .map(function (e) {
        var visuel = isRealImage(e.imageAccueil) ? e.imageAccueil : e.image;
        return { title: e.title, poster: visuel, href: "evenements/" };
      })
      .filter(function (item) {
        return isRealImage(item.poster);
      });

    return filmItems.concat(eventItems);
  }

  global.ZinemaHomeChoix = { selection: selection };
})(window);
