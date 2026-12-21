/* ============================================================
   Zinéma — fiche film « Mondrian ». Une seule page réelle
   (film/index.html) qui lit le film demandé dans l'URL (?s=le-slug)
   et pose une case par information.

   Les cases sont écrites À PLAT, dans l'ordre de lecture du
   mobile : titre, acheter, affiche, informations, bande-annonce,
   séances, agenda, puis la rangée du bas (synopsis, presse, retour
   aux films). Aucune case n'est imbriquée dans une autre — c'est ce
   qui permet à la grille ordinateur de les replacer librement
   (voir .mondrian--film dans film-mondrian.css) :

     ┌──────────────────────────────────┬───────────┐
     │ TITRE                            │  ACHETER  │
     ├──────────┬───────────────────────┴───────────┤
     │ année · pays · durée · genre · version · âge │
     ├──────────┼───────────────────────┬───────────┤
     │ AFFICHE  │ BANDE-ANNONCE         │ SÉANCES   │
     │          │                       ├───────────┤
     │          │                       │ L'AGENDA  │
     ├────────────┬────────────────────┬───────────┤
     │ LES FILMS  │ SYNOPSIS           │ PRESSE    │
     └────────────┴────────────────────┴───────────┘

   L'affiche tient le tiers gauche, sur la seule rangée de la
   bande-annonce : elle est grande sans faire descendre le reste
   de la page. On voit ainsi le titre, les informations, la
   bande-annonce, les séances et le bouton d'achat sans défiler.

   Sur mobile, l'ordre change sur un point : le synopsis remonte
   entre les informations et la bande-annonce (voir la règle
   display: contents dans film-mondrian.css).
   ============================================================ */
(function () {
  "use strict";

  var root = document.body.dataset.root || "";
  var app = document.getElementById("film-app");
  var reglages = null;
  var R = window.ZinemaRender;
  var Reperes = window.ZinemaReperesFilm;
  var C = window.ZinemaCouleurs;

  var statusSeance = { disponible: "Places disponibles", complet: "Complet", annule: "Annulé" };

  /* Une case d'information : elle n'existe que si la donnée existe —
     pas de case « — » qui ne dit rien. C'est ce qui fait que deux
     films n'ont jamais exactement la même page. */
  /* Un repère du film : l'intitulé au-dessus, la valeur en dessous.
     Comme toutes les cases du tableau, il se cale sur la longueur
     de son texte — c'est ce qui permet à deux ou trois repères
     courts de tenir sur la même rangée, y compris sur mobile. */
  function celluleInfo(label, valeur) {
    if (!valeur) return "";
    return (
      '<div class="m-cell m-info ' + C.classe() + '">' +
      '<p class="m-cell__label">' + label + "</p>" +
      '<p class="m-cell__value">' + R.escapeHtml(valeur) + "</p></div>"
    );
  }

  /* « Première en présence de », les invité·es, puis le jour et
     l'heure en dessous (le cinéma, 21.12.2026). */
  function presenceHTML(presence) {
    if (!presence) return "";
    return (
      '<div class="m-cell m-info ' + C.classe() + '">' +
      '<p class="m-cell__label">' + R.escapeHtml(presence.label) + "</p>" +
      '<p class="m-cell__value">' + R.escapeHtml(presence.invite) + "</p>" +
      (presence.quand ? '<p class="m-cell__value">' + R.escapeHtml(presence.quand) + "</p>" : "") +
      "</div>"
    );
  }

  function seancesAVenir(film) {
    return (film.screenings || []).filter(function (s) {
      var date = R.parseISODate(s.date);
      var aujourdhui = new Date();
      aujourdhui.setHours(0, 0, 0, 0);
      return date >= aujourdhui;
    });
  }

  function chipHTML(seance, film) {
    /* Une séance spéciale dit déjà sa mention dans le bandeau de son
       jour : la pastille garde la salle. */
    var speciale = R.particularitesDeLaSeance(seance, film).length > 0;
    var note = (speciale ? "" : seance.versionNote) || seance.room || "";
    if (seance.status !== "disponible") {
      return (
        '<span class="m-seances__chip m-seances__chip--off">' + R.escapeHtml(R.formatHeure(seance.time)) +
        '<span class="m-seances__chip-note">' + statusSeance[seance.status] + "</span></span>"
      );
    }
    var contenu =
      R.escapeHtml(R.formatHeure(seance.time)) +
      (note ? '<span class="m-seances__chip-note">' + R.escapeHtml(note) + "</span>" : "");
    var etiquette = 'aria-label="Acheter un billet pour la séance de ' + R.escapeHtml(R.formatHeure(seance.time)) + '"';

    /* Caisse en ligne : la pastille ouvre le panneau d'achat. */
    if (window.ZinemaData.billetterieEnLigne) {
      return (
        '<button type="button" class="m-seances__chip" data-achat="' +
        R.escapeHtml(seance._id) + '" ' + etiquette + ">" + contenu + "</button>"
      );
    }

    /* Sinon : le lien de paiement collé à la main dans Sanity. */
    var url = seance.sumupCheckoutUrl || film.sumupCheckoutUrl;
    if (url) {
      return (
        '<a class="m-seances__chip" href="' + R.escapeHtml(url) + '" target="_blank" rel="noopener noreferrer" ' +
        etiquette + ">" + contenu + "</a>"
      );
    }
    return '<span class="m-seances__chip">' + contenu + "</span>";
  }

  /* Le jour d'une séance spéciale — en présence de la réalisatrice,
     avant-première — porte un bandeau d'encre sous son nom : on le
     repère d'un coup d'œil dans la liste des jours (demande du cinéma,
     3 novembre 2026). Quand le jour a plusieurs séances, le bandeau dit
     laquelle. */
  function specialesDuJour(seances, film) {
    var actives = seances.filter(function (s) { return s.status !== "annule"; });
    var lignes = actives
      .map(function (s) {
        var morceaux = R.particularitesDeLaSeance(s, film);
        if (!morceaux.length) return "";
        var texte = morceaux.join(" · ");
        return R.escapeHtml(actives.length > 1 ? R.formatHeure(s.time) + " — " + texte : texte);
      })
      .filter(Boolean);
    if (!lignes.length) return "";
    return lignes.map(function (ligne) {
      return '<p class="m-seances__special">' + ligne + "</p>";
    }).join("");
  }

  function seancesHTML(film) {
    var seances = seancesAVenir(film);
    if (seances.length === 0) {
      return '<p class="m-seances__vide">Aucune séance pour le moment.</p>';
    }
    var jours = [];
    var index = {};
    seances.forEach(function (s) {
      if (!(s.date in index)) {
        index[s.date] = jours.length;
        jours.push({ date: s.date, liste: [] });
      }
      jours[index[s.date]].liste.push(s);
    });
    var blocs = jours
      .map(function (jour) {
        var chips = jour.liste.map(function (s) { return chipHTML(s, film); }).join("");
        var speciales = specialesDuJour(jour.liste, film);
        return (
          '<div class="m-seances__bloc' + (speciales ? " m-seances__bloc--special" : "") + '">' +
          '<p class="m-seances__jour">' + R.formatDayHeading(jour.date) + "</p>" + speciales +
          '<div class="m-seances__chips">' + chips + "</div></div>"
        );
      })
      .join("");
    return '<div class="m-seances__jours">' + blocs + "</div>";
  }

  /* Un film annoncé n'a pas encore d'horaires : sa case ne dit donc
     pas « Séances » mais « Sortie », et annonce le jour où il arrive.
     Dès qu'une séance est programmée, la case redevient la liste des
     horaires — même si le film est resté sur « Prochainement » dans
     le Studio, ce sont les séances qui font foi. */
  function estAnnonce(film) {
    return film.status === "prochainement" && seancesAVenir(film).length === 0;
  }

  function sortieHTML(film) {
    var date = R.formatDateSortie(film.releaseDate);
    if (!date) {
      return '<p class="m-seances__vide">Date de sortie à venir.</p>';
    }
    return '<p class="m-sortie__date">À partir du ' + R.escapeHtml(date) + "</p>";
  }

  /* Une avant-première ou une première porte son nom en tête de la
     case, à la place de « Séances ». Ses horaires sont ceux de sa
     séance, créée par la fiche du film ; tant qu'elle n'est pas là, la
     case annonce le jour et l'heure écrits dans la fiche plutôt que
     « Aucune séance ». */
  function projectionHTML(film) {
    var quand = R.formatRendezVous(film.projectionDate, film.projectionHeure);
    if (!quand) return '<p class="m-seances__vide">Date à venir.</p>';
    return '<p class="m-sortie__date">' + R.escapeHtml(quand) + "</p>";
  }

  function caseSeancesHTML(film) {
    var annonce = estAnnonce(film);
    /* Une avant-première qui est AUSSI à l'affiche (plusieurs cases
       cochées) liste toutes ses séances : la case reste « Séances ». */
    var rubriques = Array.isArray(film.statuts) && film.statuts.length ? film.statuts : [film.status];
    var projection = R.estUneProjection(film.status) && rubriques.length === 1;
    var label = annonce ? "Sortie" : projection ? R.statusLabel(film.status) : "Séances";
    var contenu = annonce
      ? sortieHTML(film)
      : projection && seancesAVenir(film).length === 0
        ? projectionHTML(film)
        : seancesHTML(film);
    return (
      '<div class="m-cell m-seances ' + C.classeSansSurvol() + '">' +
      '<p class="m-cell__label">' + label + "</p>" + contenu + "</div>"
    );
  }

  /* Le chemin vers l'agenda, juste sous les séances. C'est une case
     du tableau comme les autres — son trait noir autour, sa couleur
     au survol — et non plus une pastille encadrée posée dans la
     case des séances : à côté des horaires, qui sont des pastilles
     eux aussi, elle avait l'air d'une séance de plus. */
  function caseAgendaHTML() {
    return (
      '<a href="' + root + 'agenda/" class="m-cell m-action m-agenda ' + C.classe() + '">' +
      "<span>Voir les séances</span></a>"
    );
  }

  /* Le geste principal de la page : acheter un billet. Toujours vert,
     avec les deux tarifs du cinéma. */
  function acheterHTML(film) {
    var prochaine = seancesAVenir(film).filter(function (s) {
      return s.status === "disponible";
    })[0];
    var indisponible =
      '<div class="m-cell m-action m-acheter m-acheter--indisponible">' +
      "<span>Billetterie bientôt disponible</span></div>";

    /* Caisse en ligne : le bouton ouvre le panneau d'achat sur la
       séance la plus proche — celle du jour s'il y en a une. Comme
       il n'a pas dit quel horaire il voulait, le panneau lui laisse
       le choix parmi toutes les séances à venir (data-achat-choix).
       Une pastille d'horaire, elle, n'ouvre que la sienne. */
    if (window.ZinemaData.billetterieEnLigne) {
      if (!prochaine) return indisponible;
      return (
        '<button type="button" class="m-cell m-action m-acheter" data-achat="' +
        R.escapeHtml(prochaine._id) + '" data-achat-choix>' +
        "<span>Acheter</span>" +
        '<span class="m-acheter__prix">' + R.escapeHtml(R.prixLabel(film, prochaine, reglages)) + "</span></button>"
      );
    }

    var url = (prochaine && prochaine.sumupCheckoutUrl) || film.sumupCheckoutUrl;
    if (!url) return indisponible;
    var prix = R.prixLabel(film, prochaine, reglages);
    return (
      '<a class="m-cell m-action m-acheter" href="' + R.escapeHtml(url) + '" target="_blank" rel="noopener noreferrer">' +
      "<span>Acheter</span>" +
      '<span class="m-acheter__prix">' + R.escapeHtml(prix) + "</span></a>"
    );
  }

  /* La bande-annonce occupe sa propre case, à côté de l'affiche :
     une vignette sobre, la vidéo YouTube ne se charge qu'au clic
     (rapide et discret). */
  function baHTML(embed, titre) {
    var idYoutube = embed ? /\/embed\/([\w-]+)/.exec(embed) : null;
    var media;
    if (idYoutube) {
      media =
        '<button type="button" class="m-ba__media m-ba__media--bouton" data-embed="' + R.escapeHtml(embed) + '" aria-label="Lire la bande-annonce">' +
        '<img src="https://i.ytimg.com/vi/' + idYoutube[1] + '/hqdefault.jpg" alt="" loading="lazy" width="480" height="360">' +
        R.triangleLecture() + "</button>";
    } else if (embed) {
      media =
        '<div class="m-ba__media"><iframe src="' + R.escapeHtml(embed) + '" title="Bande-annonce — ' + R.escapeHtml(titre) + '" ' +
        'loading="lazy" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>';
    } else {
      return "";
    }
    return (
      '<div class="m-cell m-ba ' + C.classe() + '">' +
      '<p class="m-cell__label">Bande-annonce</p>' + media + "</div>"
    );
  }

  function brancherBandeAnnonce() {
    var bouton = app.querySelector(".m-ba__media--bouton");
    if (!bouton) return;
    bouton.addEventListener("click", function () {
      var cadre = document.createElement("div");
      cadre.className = "m-ba__media";
      cadre.innerHTML =
        '<iframe src="' + bouton.dataset.embed + '?autoplay=1&rel=0" title="Bande-annonce" ' +
        'allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>';
      bouton.replaceWith(cadre);
    });
  }

  /* La presse ferme la fiche : une case cliquable qui ouvre
     l'article. Il n'y a qu'un lien à coller dans le Studio, rien
     d'autre — une citation demandait de relire l'article et de
     choisir une phrase, ce que personne ne faisait. Sans lien, la
     case disparaît et la rangée du bas se repartage sa largeur.

     Un seul mot dans la case, écrit en grand, comme « Notre
     histoire » sur la page Infos : un intitulé au-dessus d'un
     « Article de presse » disait deux fois la même chose en petit.
     Ce que le mot seul ne dit pas — qu'il ouvre l'article, dans un
     nouvel onglet — reste porté par aria-label, pour les lecteurs
     d'écran. */
  function presseHTML(film) {
    var lien = String(film.presseUrl || "").trim();
    if (!lien) return "";
    return (
      '<a class="m-cell m-presse ' + C.classe() + '" href="' + R.escapeHtml(lien) +
      '" target="_blank" rel="noopener noreferrer" aria-label="Lire l\'article de presse">' +
      '<p class="m-presse__titre">Presse</p>' +
      "</a>"
    );
  }

  /* Une bande : une rangée de cases qui traverse le tableau.
     Seules les six informations générales en ont besoin, parce
     qu'elles se partagent une même ligne. Toutes les autres cases
     sont posées à plat dans le tableau, pour que la grille
     ordinateur puisse les replacer une par une. */
  function bande(classe, contenu) {
    return '<div class="m-bande ' + classe + '">' + contenu + "</div>";
  }

  /* Le type du film, tel qu'il est écrit dans le Studio. Les films
     saisis avant le champ « Type de film » ont encore une liste de
     genres : on la lit en attendant. Le point médian est collé au
     genre qui le suit (espace insécable) : à la coupure, il descend
     avec lui au lieu de rester orphelin en bout de ligne. */
  function typeDuFilm(film) {
    var texte = String(film.typeDeFilm || "").trim();
    if (texte) return texte;
    return (film.genres || []).join(" ·\u00A0");
  }

  function renderFilm(film) {
    document.title = film.title + " — Zinéma";
    var embed = R.toEmbedUrl(film.trailerUrl);

    /* Les deux titres s'affichent en capitales : « Nomadland » et
       « NOMADLAND » sont donc le même titre, inutile de le répéter. */
    var original =
      film.originalTitle &&
      film.originalTitle.trim().toLocaleUpperCase("fr") !==
        String(film.title || "").trim().toLocaleUpperCase("fr")
        ? '<p class="m-titre__original">' + R.escapeHtml(film.originalTitle) + "</p>"
        : "";

    var realisation = film.director
      ? '<p class="m-titre__realisation">Un film de ' + R.escapeHtml(film.director) + "</p>"
      : "";

    var vraieAffiche = Boolean(R.sanityImageUrl(film.poster, 1200));

    var titreHTML =
      '<header class="m-cell m-titre ' + C.classe() + '">' +
      "<h1>" + R.escapeHtml(film.title) + "</h1>" + original + realisation + "</header>";

    var afficheHTML =
      '<div class="m-affiche m-affiche--film' + (vraieAffiche ? "" : " m-affiche--generee") + '">' +
      R.posterHTML(film, { priority: true }) + "</div>";

    var presence = R.presenceDuFilm(film);

    var infosHTML =
      celluleInfo("Année", film.year ? String(film.year) : "") +
      celluleInfo("Pays", film.country) +
      celluleInfo("Durée", Reperes.duree(film.duration)) +
      celluleInfo("Genre", typeDuFilm(film)) +
      celluleInfo("Version", Reperes.version(film.language, film.subtitles)) +
      celluleInfo("Âge", film.ageRating) +
      /* L'invité·e annoncé dans le Studio. La même information qu'en
         page Événements, mais ici au moment où l'on choisit sa
         séance — c'est là qu'elle décide d'une venue. Le jour rejoint
         l'intitulé quand il est précisé ; sinon l'invité·e est là à
         toutes les séances du film, et il n'y a rien à ajouter. */
      presenceHTML(presence);

    var synopsisHTML =
      '<div class="m-cell m-synopsis ' + C.classe() + '"><p class="m-cell__label">Synopsis</p>' +
      '<p class="m-synopsis__texte">' + R.escapeHtml(film.synopsis || "Synopsis à venir.") + "</p></div>";

    var seancesCellHTML = caseSeancesHTML(film);

    /* La rangée du bas : synopsis, presse et retour aux films.
       Ses trois cases se partagent la largeur au prorata de leur
       texte — le synopsis prend donc l'essentiel, le lien de
       retour juste ce qu'il lui faut. */
    var basHTML = bande(
      "m-bande--bas",
      synopsisHTML +
        presseHTML(film) +
        '<a href="' + root + 'films/" class="m-cell m-action m-lien-retour ' + C.classe() + '">' +
        "<span>Tous les films</span></a>"
    );

    /* Les photos du film (« Photos du film » dans le Studio), en une
       bande sous la fiche. Sans photo, pas de bande : jamais de case
       vide dans le tableau. */
    var photosHTML = (film.stillImages || [])
      .map(function (image) {
        var src = R.sanityImageUrl(image, 1200);
        if (!src) return "";
        return (
          '<div class="m-cell m-photo"><img src="' + R.escapeHtml(src) + '" alt="' +
          R.altDeLImage(image, "Photo du film " + film.title) + '" loading="lazy"></div>'
        );
      })
      .filter(Boolean)
      .join("");

    /* Sans bande-annonce, la grille ordinateur laisserait un trou
       noir à sa place : on prévient la feuille de style, qui
       redistribue alors la case aux séances. */
    var baCellHTML = baHTML(embed, film.title);
    var classes = "mondrian mondrian--film" + (baCellHTML ? "" : " mondrian--film-sans-ba");

    app.innerHTML =
      '<article class="' + classes + '">' +
      titreHTML +
      acheterHTML(film) +
      afficheHTML +
      (infosHTML ? bande("m-bande--reperes", infosHTML) : "") +
      baCellHTML +
      seancesCellHTML +
      caseAgendaHTML() +
      basHTML +
      (photosHTML ? bande("m-bande--photos", photosHTML) : "") +
      "</article>";

    brancherBandeAnnonce();
    brancherAchat(film);
  }

  /* Un seul écouteur pour toutes les pastilles d'horaire et le
     bouton d'achat : ils portent l'identifiant de leur séance.
     Le bouton « Acheter » porte en plus « data-achat-choix » — il
     n'a pas demandé d'horaire, le panneau les proposera tous. */
  function brancherAchat(film) {
    if (!window.ZinemaData.billetterieEnLigne) return;
    app.addEventListener("click", function (evenement) {
      var bouton = evenement.target.closest("[data-achat]");
      if (!bouton) return;
      var id = bouton.getAttribute("data-achat");
      var seance = (film.screenings || []).filter(function (s) {
        return s._id === id;
      })[0];
      if (!seance) return;
      var auChoix = bouton.hasAttribute("data-achat-choix") ? seancesAVenir(film) : null;
      window.ZinemaAchat.ouvrir(seance, film, auChoix);
    });
  }

  function renderNotFound() {
    app.innerHTML =
      '<article class="mondrian">' +
      bande(
        "m-bande--introuvable",
        '<div class="m-cell m-introuvable ' + C.classe() + '"><p class="m-cell__label">Film introuvable</p>' +
          '<p class="m-cell__value">Ce film n\'existe pas ou plus.</p></div>'
      ) +
      bande(
        "m-bande--retour",
        '<a href="' + root + 'films/" class="m-cell m-action m-lien-retour ' + C.classe() + '"><span>Tous les films</span></a>'
      ) +
      "</article>";
  }

  var D = window.ZinemaData;
  var slug = new URLSearchParams(window.location.search).get("s") || "";

  app.innerHTML = R.etatChargement("du film");

  Promise.all([D.getFilmBySlug(slug), D.getReglages()]).then(function (r) {
    var film = r[0];

    if (D.estUneErreur(film)) {
      app.innerHTML = R.etatErreur();
      return;
    }

    /* Les tarifs affichés sur le bouton d'achat viennent des
       « Réglages du cinéma » : un prix changé dans Sanity est
       immédiatement le bon ici. */
    reglages = D.estUneErreur(r[1]) ? null : r[1];

    if (!film) {
      renderNotFound();
    } else {
      renderFilm(film);
    }
  });
})();
