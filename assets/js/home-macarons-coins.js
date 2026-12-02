/* ============================================================
   Zinéma — accueil : sur quels coins du mur coller les macarons.

   Le cinéma veut annoncer ses invitations à offrir avec des
   macarons ronds (demande du 2 décembre 2026). Un rond ne peut pas
   devenir une case d'un mur fait d'affiches rectangulaires : il se
   colle PAR-DESSUS, de travers, sur le coin d'une affiche, comme
   un autocollant, et il défile avec le mur.

   Trois promesses :
   1. Rien ne bouge tout seul. Le macaron est collé, il défile avec
      les affiches, et tourne sur lui-même quand on fait défiler la
      page (demande d'Eliott, 2 décembre 2026) : au repos, il est
      immobile.
   2. Le mur reste lisible : à peu près un macaron par écran, à
      cheval sur le trait entre deux colonnes, jamais au bord de
      l'écran, jamais deux l'un sur l'autre.
   3. Le même mur d'un affichage à l'autre, sans tirage au sort. Et
      les macarons se répètent à l'identique là où le défilement se
      recale (voir home-mur.js), sinon un macaron changerait sous
      les yeux du visiteur.

   Ce fichier ne fait que de la géométrie, à partir de celle du mur
   (home-grille.js). Le dessin des macarons vit dans home-macarons.js.
   ============================================================ */
(function (global) {
  "use strict";

  /* Le diamètre, en part de la colonne la plus étroite du mur :
     assez grand pour lire « Offrez des places de cinéma » sur un
     téléphone, assez petit pour laisser voir l'affiche. Tous les
     macarons ont la même taille, comme une planche d'autocollants.
     Agrandis en trois fois à la demande d'Eliott (2 décembre 2026) :
     165 px au lieu de 96 sur téléphone (c'est le minimum qui joue),
     environ 250 au lieu de 167 sur un ordinateur portable. */
  var PART_DE_LA_COLONNE = 0.82;
  var DIAMETRE_MIN = 165;
  var DIAMETRE_MAX = 270;

  /* De combien le centre rentre dans l'affiche depuis son coin, en
     part du diamètre. Le rond est presque centré sur le coin : il
     déborde par-dessus les traits sur les affiches voisines, et
     chacune n'en perd qu'un coin, là où sont les logos et les
     mentions, rarement le titre. C'est aussi ce débord qui le fait
     lire comme un autocollant, et non comme un morceau d'affiche. */
  var RENTREE = 0.15;

  /* La hauteur du premier macaron, en part de l'intervalle entre
     deux macarons : assez haut pour être vu dès l'arrivée, assez bas
     pour ne pas se cacher sous la barre de navigation. */
  var DEPART = 0.35;

  /* De travers, et jamais deux fois du même angle à la suite. */
  var ANGLES = [-8, 6, -11, 9, -5, 12];

  /* Combien de pixels de défilement pour un tour complet : un peu
     plus d'un demi-tour par écran, sur téléphone comme sur
     ordinateur. Le macaron roule avec le mur, il ne tourbillonne
     pas. */
  var PIXELS_PAR_TOUR = 1800;

  function diametre(g) {
    var plusEtroite = Infinity;
    g.colonnes.forEach(function (col) {
      plusEtroite = Math.min(plusEtroite, col.width);
    });
    var voulu = plusEtroite * PART_DE_LA_COLONNE;
    return Math.round(Math.min(DIAMETRE_MAX, Math.max(DIAMETRE_MIN, voulu)));
  }

  /* Les coins d'affiche qui touchent le trait entre la colonne
     « jointure » et la suivante : le coin droit des affiches de
     gauche, le coin gauche des affiches de droite. */
  function coinsDeLaJointure(g, jointure) {
    var coins = [];
    [
      { col: g.colonnes[jointure], aGauche: true },
      { col: g.colonnes[jointure + 1], aGauche: false },
    ].forEach(function (cote) {
      var col = cote.col;
      var bord = cote.aGauche ? col.left + col.width : col.left;
      for (var i = 0; i < col.cases; i++) {
        var haut = col.decalage + i * col.pas;
        coins.push({ x: bord, y: haut, versLaGauche: cote.aGauche, versLeBas: true });
        coins.push({ x: bord, y: haut + col.height, versLaGauche: cote.aGauche, versLeBas: false });
      }
    });
    return coins;
  }

  /* Le coin le plus proche de la hauteur voulue ; à égalité, le
     premier trouvé, pour que le mur reste le même à chaque fois. */
  function coinLePlusProche(coins, cible) {
    var meilleur = coins[0];
    coins.forEach(function (coin) {
      if (Math.abs(coin.y - cible) < Math.abs(meilleur.y - cible)) meilleur = coin;
    });
    return meilleur;
  }

  /** Où coller les macarons dans UN cycle du mur : la même pose se
      répète dans chaque copie du cycle. Environ un macaron par
      écran : un pour deux traits entre colonnes, un au moins. */
  function placements(g) {
    var jointures = g.colonnes.length - 1;
    if (jointures < 1) return [];

    var nombre = Math.max(1, Math.ceil(jointures / 2));
    var d = diametre(g);
    var rentree = d * RENTREE;
    var intervalle = g.cycle / nombre;
    var liste = [];

    for (var j = 0; j < nombre; j++) {
      /* Les macarons se répartissent sur les traits, de part et
         d'autre du milieu, et se suivent en descendant. */
      var jointure = Math.round((j + 0.5) * (jointures / nombre) - 0.5);
      jointure = Math.min(jointures - 1, Math.max(0, jointure));
      var coin = coinLePlusProche(coinsDeLaJointure(g, jointure), (j + DEPART) * intervalle);
      var centreX = coin.x + (coin.versLaGauche ? -rentree : rentree);
      var centreY = coin.y + (coin.versLeBas ? rentree : -rentree);
      liste.push({
        left: Math.round(centreX - d / 2),
        top: Math.round(centreY - d / 2),
        taille: d,
        angle: ANGLES[j % ANGLES.length],
      });
    }
    return liste;
  }

  /** Quel macaron va sur le coin j de la copie « copie ». Ils passent
      à tour de rôle d'un coin à l'autre, et reviennent au premier tous
      les « saut » cycles : c'est exactement le pas dont le défilement
      se recale, donc rien ne change sous les yeux du visiteur. */
  function rangDuMacaron(j, copie, parCycle, nombre, saut) {
    var tour = ((copie % saut) + saut) % saut;
    return (tour * parCycle + j) % nombre;
  }

  /** De combien les macarons ont tourné, en degrés, quand le mur est
      défilé de y pixels. Le défilement infini se recale de « saut »
      cycles d'un coup (home.js) : le nombre de tours sur cette
      distance est donc arrondi à un entier, et le recalage tombe sur
      le même angle. Sinon, chaque macaron sauterait d'un cran. */
  function angleDuDefilement(y, cycle, saut) {
    var periode = saut * cycle;
    if (!(periode > 0)) return 0;
    var tours = Math.max(1, Math.round(periode / PIXELS_PAR_TOUR));
    var angle = ((y / periode) * tours * 360) % 360;
    return Math.round((angle < 0 ? angle + 360 : angle) * 10) / 10;
  }

  global.ZinemaHomeMacaronsCoins = {
    placements: placements,
    rangDuMacaron: rangDuMacaron,
    angleDuDefilement: angleDuDefilement,
  };
})(window);
