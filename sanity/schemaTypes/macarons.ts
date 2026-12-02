import { defineArrayMember, defineField, defineType } from "sanity";

/* ============================================================
   Les macarons de l'accueil : une campagne par fiche.

   Demande du cinéma, 2 décembre 2026 : annoncer les invitations à
   offrir pour Noël avec leurs macarons ronds. Le site les colle de
   travers sur le coin de quelques affiches du mur, comme des
   autocollants (voir assets/js/home-macarons-coins.js).

   Une fiche par campagne, pour pouvoir préparer la suivante à
   l'avance. Comme pour les événements, les dates font tout le
   travail : la campagne monte sur le mur à son premier jour et en
   redescend le lendemain du dernier, sans rien décocher.
   ============================================================ */

/* Le jour à l'heure du cinéma, comme le site : juste après minuit, la
   date UTC aurait encore un jour de retard. */
const AUJOURDHUI = (): string => {
  const maintenant = new Date();
  const mois = String(maintenant.getMonth() + 1).padStart(2, "0");
  const jour = String(maintenant.getDate()).padStart(2, "0");
  return `${maintenant.getFullYear()}-${mois}-${jour}`;
};

interface PeriodeCampagne {
  premierJour?: string;
  dernierJour?: string;
}

interface ImageDeMacaron {
  asset?: unknown;
  alt?: string;
}

/* « 2026-12-24 » → « 24/12/2026 », comme dans le reste du Studio. */
function dateLisible(date: string): string {
  const [annee, mois, jour] = date.split("-");
  return annee && mois && jour ? `${jour}/${mois}/${annee}` : date;
}

function periodeLisible(premier?: string, dernier?: string): string {
  if (premier && dernier) return `du ${dateLisible(premier)} au ${dateLisible(dernier)}`;
  if (premier) return `dès le ${dateLisible(premier)}`;
  if (dernier) return `jusqu'au ${dateLisible(dernier)}`;
  return "sans fin prévue";
}

function etatDeLaCampagne(premier?: string, dernier?: string): string {
  const jour = AUJOURDHUI();
  if (dernier && dernier < jour) return "terminée";
  if (premier && premier > jour) return "à venir";
  return "sur le mur";
}

export const macarons = defineType({
  name: "macarons",
  title: "Macarons de l'accueil",
  type: "document",
  fields: [
    defineField({
      name: "nom",
      title: "Nom de la campagne",
      type: "string",
      description:
        "Pour vous y retrouver dans le Studio : il n'apparaît pas sur le site. Ex. « Invitations de Noël 2026 ».",
      validation: (Rule) => Rule.required().error("Donnez un nom à la campagne."),
    }),
    defineField({
      name: "images",
      title: "Les macarons",
      type: "array",
      description:
        "Une image par macaron (par exemple une par couleur). Le site les découpe en rond et les colle de travers sur le coin de quelques affiches du mur, chacun à son tour. Le mieux : un PNG détouré (fond transparent), carré et centré sur le rond, car le macaron tourne sur lui-même quand on fait défiler la page. Si l'image a des marges autour du rond, recadrez-la sur le rond avec l'outil de recadrage de l'image.",
      of: [
        defineArrayMember({
          type: "imageZinema",
          /* Le texte du macaron EST l'annonce : sans lui, une personne
             aveugle ne sait pas ce que le cinéma propose. D'où une
             règle plus stricte qu'ailleurs, où ce n'est qu'un rappel. */
          validation: (Rule) =>
            Rule.custom((image: ImageDeMacaron | undefined) => {
              if (!image?.asset) return true;
              return typeof image.alt === "string" && image.alt.trim().length >= 5
                ? true
                : "Recopiez le texte du macaron dans « Décrire l'image en une phrase » : c'est ce que lisent les personnes aveugles.";
            }),
        }),
      ],
      validation: (Rule) => Rule.min(1).error("Déposez au moins un macaron."),
    }),
    defineField({
      name: "premierJour",
      title: "Premier jour",
      type: "date",
      options: { dateFormat: "dddd D MMMM YYYY" },
      description:
        "Le jour où les macarons apparaissent sur le mur. Laissé vide : dès la publication.",
      initialValue: AUJOURDHUI,
    }),
    defineField({
      name: "dernierJour",
      title: "Dernier jour",
      type: "date",
      options: { dateFormat: "dddd D MMMM YYYY" },
      description:
        "Le dernier jour où ils restent sur le mur : le lendemain, ils s'en vont tout seuls. Laissé vide, ils restent jusqu'à ce que vous retiriez la fiche du site (« Unpublish »).",
      validation: (Rule) =>
        Rule.custom((dernier, contexte) => {
          const premier = (contexte.document as PeriodeCampagne | undefined)?.premierJour;
          if (typeof dernier !== "string" || !premier) return true;
          return dernier >= premier ? true : "Le dernier jour ne peut pas être avant le premier jour.";
        }),
    }),
    defineField({
      name: "lien",
      title: "Où mène un clic sur un macaron (facultatif)",
      type: "url",
      description:
        "Laissez vide : le macaron se regarde, il ne mène nulle part. Sinon, collez l'adresse d'une page, par exemple celle de la page Infos (https://www.zinema.ch/contact/) pour les horaires de la caisse.",
      validation: (Rule) =>
        Rule.uri({ scheme: ["http", "https"], allowRelative: true }).error(
          "Collez une adresse de page web, qui commence par https://"
        ),
    }),
  ],
  orderings: [
    {
      title: "La plus récente d'abord",
      name: "premierJourDesc",
      by: [{ field: "premierJour", direction: "desc" }],
    },
  ],
  preview: {
    select: { nom: "nom", premier: "premierJour", dernier: "dernierJour", media: "images.0" },
    prepare({ nom, premier, dernier, media }) {
      const debut = typeof premier === "string" ? premier : undefined;
      const fin = typeof dernier === "string" ? dernier : undefined;
      return {
        title: typeof nom === "string" && nom ? nom : "Campagne sans nom",
        subtitle: `${periodeLisible(debut, fin)} · ${etatDeLaCampagne(debut, fin)}`,
        media,
      };
    },
  },
});
