import { defineField, defineType } from "sanity";

/* ============================================================
   Une pub permanente : une annonce qui vaut tous les jours, par
   exemple « CHF 10.- la place pour les étudiant·e·s ».

   Demande du cinéma, 11 décembre 2026 : passée par la fiche
   Événement, la pub gardait la date du jour où elle avait été
   publiée (le « Premier jour » se remplit tout seul), et le site
   l'écrivait au-dessus du titre.

   Une pub n'a donc aucune date. Elle s'affiche sur la page
   Événements et sur le mur de l'accueil, au même endroit et de la
   même façon qu'un événement, mais sans date. Elle reste en ligne
   jusqu'à ce qu'on la supprime. Comme un événement, elle peut être
   rappelée dans chaque newsletter (case « rappel »).
   ============================================================ */
export const pub = defineType({
  name: "pub",
  title: "Pub permanente",
  type: "document",
  fields: [
    defineField({
      name: "title",
      title: "Titre de la pub",
      type: "string",
      description: "Ex. « Tous·tes les étudiant·e·s à 10.- la place ».",
      validation: (Rule) => Rule.required().error("Donnez un titre à la pub."),
    }),
    defineField({
      name: "image",
      title: "Visuel de la pub",
      type: "imageZinema",
      description:
        "L'image de la pub sur la page Événements. Une image large (paysage) rend le mieux.",
    }),
    defineField({
      name: "imageAccueil",
      title: "Visuel vertical pour l'accueil (facultatif)",
      type: "imageZinema",
      description:
        "La version portrait (en hauteur) du visuel, pour le mur d'affiches de la page d'accueil. Laissez vide pour reprendre le visuel ci-dessus.",
    }),
    defineField({
      name: "rappelNewsletter",
      title: "Le rappeler dans chaque newsletter",
      type: "boolean",
      initialValue: false,
      description:
        "Cochée, cette case annonce la pub dans chaque newsletter, dans la rubrique « Rendez-vous », sans date.",
    }),
    defineField({
      name: "excerpt",
      title: "Résumé en deux ou trois phrases (facultatif)",
      type: "text",
      rows: 3,
      validation: (Rule) => Rule.max(400).error("Le résumé est limité à 400 signes."),
    }),
    defineField({
      name: "body",
      title: "Texte complet (facultatif)",
      type: "array",
      of: [{ type: "block" }],
    }),
    defineField({
      name: "linkUrl",
      title: "Lien externe (facultatif)",
      type: "url",
      description: "Un bouton apparaîtra sur la pub.",
    }),
    defineField({
      name: "linkLabel",
      title: "Texte du bouton",
      type: "string",
      description: "Par défaut : « En savoir plus ».",
      hidden: ({ document }) => !document?.linkUrl,
    }),
  ],
  preview: {
    select: { title: "title", media: "image" },
    prepare({ title, media }) {
      return { title: title || "Pub sans titre", subtitle: "Pub permanente", media };
    },
  },
});
