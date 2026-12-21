/* ============================================================
   Zinéma — page Films : tableau « Mondrian » + filtres par statut.

   Pas de bandeau de titre : la page s'ouvre directement sur les
   filtres, dans l'ordre À l'affiche · Avant-première · Première ·
   Prochainement · Cycles. Elle s'ouvre sur « À l'affiche », ce que les visiteurs
   cherchent en premier. L'ordre des films dans chaque rubrique se
   décide dans films-ordre.js : à l'affiche, les derniers arrivés en
   haut.
   ============================================================ */
(function () {
  "use strict";

  var root = document.body.dataset.root || "";
  var app = document.getElementById("films-app");
  var R = window.ZinemaRender;
  var Reperes = window.ZinemaReperesFilm;
  var C = window.ZinemaCouleurs;

  var allFilms = [];
  var activeFilter = R.filtresFilms[0].statut;

  function filmHTML(film) {
    /* Vraie affiche = affiche déposée dans le Studio. Sinon, le site
       fabrique une affiche typographique à partir du titre. */
    var vraieAffiche = Boolean(R.afficheUrl(film.poster));
    var realisation = film.director
      ? '<p class="m-film__real">' + R.escapeHtml(film.director) + "</p>"
      : "";
    /* Une seule ligne de repères, dans sa propre case : les infos
       décisives pour choisir sa séance, d'un coup d'œil. */
    var infos = [
      film.year ? String(film.year) : null,
      film.country || null,
      Reperes.duree(film.duration) || null,
      Reperes.version(film.language, film.subtitles) || null,
      film.ageRating || null,
    ].filter(Boolean).join(" · ");
    /* Le statut n'est rappelé que s'il diffère du filtre actif :
       inutile d'écrire « À l'affiche » sur chaque film de la
       rubrique À l'affiche. Un film annoncé fait exception : sa date
       de sortie remplace le statut et se dit dans toutes les
       rubriques, parce qu'elle apprend quelque chose. De même pour
       une avant-première ou une première : son jour et son heure. */
    var sortie =
      estDans(film, "prochainement") ? R.formatDateSortieCourte(film.releaseDate) : "";
    var rendezVous = rubriques(film).some(R.estUneProjection)
      ? R.formatRendezVous(film.projectionDate, film.projectionHeure, true)
      : "";
    var statut;
    if (sortie) {
      statut = '<p class="m-film__statut">Sortie le ' + R.escapeHtml(sortie) + "</p>";
    } else if (rendezVous) {
      statut = '<p class="m-film__statut">' + R.escapeHtml(rendezVous) + "</p>";
    } else if (estDans(film, activeFilter)) {
      statut = "";
    } else {
      statut = '<p class="m-film__statut">' + R.statusLabel(film.status) + "</p>";
    }
    return (
      '<a href="' + root + "film/?s=" + encodeURIComponent(film.slug) + '" class="m-film">' +
      '<div class="m-affiche m-affiche--film' + (vraieAffiche ? "" : " m-affiche--generee") + '">' +
      R.posterHTML(film) + "</div>" +
      '<div class="m-cell m-film__entete ' + C.classe() + '">' +
      statut +
      '<p class="m-film__titre">' + R.escapeHtml(film.title) + "</p>" +
      realisation +
      "</div>" +
      (infos
        ? '<div class="m-cell m-film__infos ' + C.classe() + '">' + R.escapeHtml(infos) + "</div>"
        : "") +
      "</a>"
    );
  }

  /* Un film peut être dans plusieurs rubriques à la fois (cases cochées
     dans le Studio, rangées pour le jour par assets/js/data.js) : il
     apparaît dans chacune. */
  function rubriques(film) {
    return Array.isArray(film.statuts) && film.statuts.length ? film.statuts : [film.status];
  }
  function estDans(film, statut) {
    return rubriques(film).indexOf(statut) !== -1;
  }

  function filtreHTML(filtre) {
    return (
      '<button type="button" class="m-filtre ' + C.classeVive() +
      (activeFilter === filtre.statut ? " is-active" : "") +
      '" data-filter="' + filtre.statut + '">' + filtre.label + "</button>"
    );
  }

  function render() {
    var visible = window.ZinemaFilmsOrdre.ranger(
      allFilms.filter(function (f) { return estDans(f, activeFilter); }),
      activeFilter
    );

    /* Un filtre n'apparaît que s'il a des films : jamais de rubrique
       vide dans le tableau. */
    var filtres = R.filtresFilms.filter(function (f) {
      return allFilms.some(function (film) { return estDans(film, f.statut); });
    });
    var filtresHTML = '<nav class="m-filtres" aria-label="Filtrer les films">' +
      filtres.map(filtreHTML).join("") + "</nav>";

    var agendaHTML =
      '<a href="' + root + 'agenda/" class="m-cell m-action m-films-agenda ' + C.classe() + '"><span>Agenda complet</span></a>';

    /* Une rubrique sans film n'affiche rien : les filtres restent
       au-dessus, il suffit d'en choisir un autre. Une case pour dire
       « il n'y a rien » n'apprendrait rien de plus. */
    var filmsHTML = visible.length
      ? '<div class="m-films">' + visible.map(filmHTML).join("") + agendaHTML + "</div>"
      : "";

    app.innerHTML =
      '<article class="mondrian">' + filtresHTML + filmsHTML + "</article>";

    app.querySelectorAll(".m-filtre").forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeFilter = btn.dataset.filter;
        render();
      });
    });
  }

  var D = window.ZinemaData;
  app.innerHTML = R.etatChargement("des films");

  D.getFilms().then(function (films) {
    if (D.estUneErreur(films)) {
      app.innerHTML = R.etatErreur();
      return;
    }
    /* Aucun film publié : la page reste vide, sans phrase pour le
       dire. */
    if (!films.length) {
      app.innerHTML = "";
      return;
    }
    allFilms = films;
    /* Si aucun film n'est à l'affiche, on ouvre sur la première
       rubrique qui en contient — jamais de page vide à l'arrivée. */
    var premierNonVide = R.filtresFilms.filter(function (f) {
      return allFilms.some(function (film) { return estDans(film, f.statut); });
    })[0];
    if (premierNonVide) activeFilter = premierNonVide.statut;
    render();
  });
})();
