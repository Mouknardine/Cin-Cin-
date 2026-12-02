/* ============================================================
   Zinéma — accueil : le dessin des macarons.

   Où les coller se décide dans home-macarons-coins.js. Ici :
   l'image de chaque macaron, son lien éventuel, et le morceau de
   page qui le pose sur le mur. Les macarons se gèrent dans le
   Studio, rubrique « Accueil » (voir SANITY.md).
   ============================================================ */
(function (global) {
  "use strict";

  /* ---------------- L'image ----------------
     Une image carrée, découpée sur le recadrage choisi dans le
     Studio et centrée sur son point important : si le fichier livré
     a des marges autour du rond, on les enlève là-bas, sans
     redemander le fichier. Le cercle, lui, est taillé en CSS. */
  var REF_IMAGE = /^image-([a-f0-9]+)-(\d+)x(\d+)-(\w+)$/;

  function partEntre0Et1(valeur, defaut) {
    return typeof valeur === "number" && isFinite(valeur) ? Math.min(1, Math.max(0, valeur)) : defaut;
  }

  /** Le carré à découper dans l'image d'origine, en pixels :
      [gauche, haut, côté, côté]. */
  function carreDeLImage(image, largeur, hauteur) {
    var crop = image.crop || {};
    var hotspot = image.hotspot || {};
    var gauche = partEntre0Et1(crop.left, 0) * largeur;
    var haut = partEntre0Et1(crop.top, 0) * hauteur;
    var droite = largeur - partEntre0Et1(crop.right, 0) * largeur;
    var bas = hauteur - partEntre0Et1(crop.bottom, 0) * hauteur;
    var cote = Math.max(1, Math.min(droite - gauche, bas - haut));
    var centreX = partEntre0Et1(hotspot.x, 0.5) * largeur;
    var centreY = partEntre0Et1(hotspot.y, 0.5) * hauteur;
    var x = Math.min(droite - cote, Math.max(gauche, centreX - cote / 2));
    var y = Math.min(bas - cote, Math.max(haut, centreY - cote / 2));
    return [Math.round(x), Math.round(y), Math.round(cote), Math.round(cote)];
  }

  /** L'adresse de l'image, en carré de « pixels » de côté. Null si
      ce n'est pas une image Sanity lisible. */
  function urlDuMacaron(image, pixels, projet, dataset) {
    var ref = image && image.asset && (image.asset._ref || image.asset._id);
    var lu = REF_IMAGE.exec(String(ref || ""));
    if (!lu || !projet || !dataset) return null;
    var largeur = Number(lu[2]);
    var hauteur = Number(lu[3]);
    return (
      "https://cdn.sanity.io/images/" + projet + "/" + dataset + "/" +
      lu[1] + "-" + largeur + "x" + hauteur + "." + lu[4] +
      "?rect=" + carreDeLImage(image, largeur, hauteur).join(",") +
      "&w=" + pixels + "&h=" + pixels + "&fit=crop&auto=format"
    );
  }

  /* Deux fois la taille affichée, pour les écrans nets, arrondie à la
     cinquantaine : deux mises en page voisines demandent la même
     image, que le navigateur a déjà. */
  function pixelsPour(taille) {
    return Math.min(600, Math.ceil((taille * 2) / 50) * 50);
  }

  /* ---------------- Le lien ---------------- */

  /** Le lien du macaron s'il en a un, et seulement s'il mène à une
      page web : une adresse « javascript: » saisie par erreur ne doit
      jamais devenir un lien cliquable. */
  function lienSur(lien, base) {
    if (typeof lien !== "string" || !lien.trim()) return null;
    try {
      var adresse = new URL(lien.trim(), base);
      return adresse.protocol === "https:" || adresse.protocol === "http:" ? adresse.href : null;
    } catch (erreur) {
      return null;
    }
  }

  /* ---------------- Les campagnes ---------------- */

  /** Les campagnes du Studio, mises à plat : un macaron par image,
      chacun avec le lien de sa campagne. */
  function aplatir(campagnes) {
    var liste = [];
    (Array.isArray(campagnes) ? campagnes : []).forEach(function (campagne) {
      if (!campagne || !Array.isArray(campagne.images)) return;
      campagne.images.forEach(function (image) {
        if (image && image.asset) liste.push({ image: image, lien: campagne.lien || null });
      });
    });
    return liste;
  }

  /* ---------------- Le dessin ---------------- */
  function macaronHTML(macaron, pose, prioritaire) {
    var D = global.ZinemaData;
    var R = global.ZinemaRender;
    var src = urlDuMacaron(macaron.image, pixelsPour(pose.taille), D.projectId, D.dataset);
    if (!src) return "";

    var style =
      "left:" + pose.left + "px;top:" + pose.top + "px;width:" + pose.taille +
      "px;height:" + pose.taille + "px;--macaron-angle:" + pose.angle + "deg";
    var image =
      '<img class="macaron__image" src="' + R.escapeHtml(src) + '" alt="' +
      R.altDeLImage(macaron.image, "Macaron du Zinéma") + '" width="' + pose.taille +
      '" height="' + pose.taille + '" loading="' + (prioritaire ? "eager" : "lazy") +
      '" decoding="async">';

    var lien = lienSur(macaron.lien, global.location.href);
    if (lien) {
      return '<a class="macaron macaron--lien" href="' + R.escapeHtml(lien) + '" style="' + style + '">' + image + "</a>";
    }
    return '<div class="macaron" style="' + style + '">' + image + "</div>";
  }

  /** Les macarons d'une copie du cycle, prêts à poser par-dessus ses
      affiches. Chargés tout de suite seulement s'ils sont visibles à
      l'arrivée, comme les affiches. */
  function coucheHTML(macarons, poses, copie, saut, ecran) {
    if (!macarons.length || !poses.length) return "";
    var C = global.ZinemaHomeMacaronsCoins;
    var html = "";
    poses.forEach(function (pose, j) {
      var macaron = macarons[C.rangDuMacaron(j, copie, poses.length, macarons.length, saut)];
      html += macaronHTML(macaron, pose, copie === saut && pose.top < ecran);
    });
    return html;
  }

  /* ---------------- La rotation au défilement ----------------
     Le visiteur qui a demandé à son appareil de réduire les
     animations garde des macarons penchés et immobiles. */
  var mouvementReduit = global.matchMedia ? global.matchMedia("(prefers-reduced-motion: reduce)") : null;

  /** Fait tourner les macarons du mur selon le défilement. Appelé à
      chaque image du défilement : quelques dizaines de macarons au
      plus, une seule valeur écrite sur chacun. */
  function tourner(scene, y, cycle, saut) {
    if (mouvementReduit && mouvementReduit.matches) return;
    var angle = global.ZinemaHomeMacaronsCoins.angleDuDefilement(y, cycle, saut) + "deg";
    var macarons = scene.querySelectorAll(".macaron");
    for (var i = 0; i < macarons.length; i++) {
      macarons[i].style.setProperty("--macaron-tour", angle);
    }
  }

  global.ZinemaHomeMacarons = {
    urlDuMacaron: urlDuMacaron,
    lienSur: lienSur,
    aplatir: aplatir,
    coucheHTML: coucheHTML,
    tourner: tourner,
  };
})(window);
