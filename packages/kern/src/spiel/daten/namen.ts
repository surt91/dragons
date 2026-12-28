import type { Geschlecht } from '../../genetik/typen.ts';
import type { SpielArt } from './arten.ts';

/** Silben für Namen fremder Drachen (`zufallsname`): Händler, Deckrüden, Gegner. */
export const NAMEN_VORNE = [
  'Asch', 'Glut', 'Funk', 'Wind', 'Stein', 'Nebel', 'Sturm', 'Feuer', 'Silber', 'Gold',
  'Dorn', 'Schatten', 'Mond', 'Sonnen', 'Flamm', 'Rauch', 'Kupfer', 'Wolken', 'Blitz', 'Moos',
] as const;

export const NAMEN_HINTEN = [
  'herz', 'fang', 'schwinge', 'klaue', 'zahn', 'blick', 'feder', 'glanz', 'horn', 'flug',
  'funke', 'brand', 'sang', 'wind', 'schweif', 'kralle', 'auge', 'stern',
] as const;

/** So viele Vorschläge zeigt das Namensschild auf einmal. */
export const NAMENSVORSCHLAEGE_ANZAHL = 5;

/**
 * Rufnamen für das Namensschild, je Art und Geschlecht (`namensvorschlaege`). Jeder Name steht nur einmal in der ganzen
 * Tabelle und trägt keinen Namen einer Figur (`design/figuren/`).
 */
export const RUFNAMEN = {
  // Feuer, Vulkan und Schmiede
  glutdrache: {
    maennlich: [
      'Zunder', 'Aschwin', 'Brandolf', 'Vulkan', 'Rußbart', 'Glutbert', 'Ignaz', 'Feuerkopf',
      'Kohlrabe', 'Schmauch', 'Brenno', 'Krater', 'Obsidian', 'Rotbart', 'Zinnober', 'Schlot',
      'Docht', 'Pyrus', 'Rubin', 'Karfunkel', 'Feurio', 'Kamin', 'Ingwer', 'Pfeffer',
      'Schürer', 'Glutkern', 'Flammbert', 'Brandur', 'Schwelbrand', 'Chili',
    ],
    weiblich: [
      'Asche', 'Lohe', 'Esse', 'Glut', 'Fackel', 'Lava', 'Kohle', 'Flamme',
      'Ignatia', 'Brandis', 'Paprika', 'Feuerlilie', 'Glutrose', 'Cayenne', 'Rubina', 'Scarlett',
      'Ätna', 'Vesta', 'Pyra', 'Purpura', 'Karmina', 'Granata', 'Brunhild', 'Safrana',
      'Hekla', 'Fiametta', 'Zündelina', 'Feuernelke', 'Lavinia', 'Glutmarie',
    ],
  },
  // Giftpflanzen, Stacheln und Klippenvögel
  wyvern: {
    maennlich: [
      'Eisenhut', 'Stachel', 'Fingerhut', 'Dornbart', 'Schierling', 'Efeu', 'Absinth', 'Nachtschatten',
      'Viperich', 'Habicht', 'Sperber', 'Distelfink', 'Skorpion', 'Stechapfel', 'Giftzahn', 'Kreuzdorn',
      'Wermut', 'Säbel', 'Sturzflug', 'Pfeil', 'Milan', 'Taxus', 'Arsenio', 'Fliegenpilz',
      'Flitz', 'Schlehdorn', 'Smaragd', 'Haken', 'Grünspan', 'Klippenspringer',
    ],
    weiblich: [
      'Distel', 'Tollkirsche', 'Belladonna', 'Viper', 'Natter', 'Herbstzeitlose', 'Nessel', 'Raute',
      'Akelei', 'Christrose', 'Schlehe', 'Hornisse', 'Wespe', 'Klinge', 'Sichel', 'Smaragda',
      'Mamba', 'Atropa', 'Klippenrose', 'Schwalbe', 'Digitalis', 'Aronia', 'Mistel', 'Elster',
      'Eibe', 'Alraune', 'Ranke', 'Zaubernuss', 'Oleandra', 'Toxina',
    ],
  },
  // Licht, Blüten und kleines Flatterzeug
  funkendrache: {
    maennlich: [
      'Funkel', 'Glimmer', 'Blitz', 'Wirbel', 'Falter', 'Kolibri', 'Zitrin', 'Schimmer',
      'Flimmer', 'Krokus', 'Strahl', 'Lampion', 'Leuchtkäfer', 'Knirps', 'Opal', 'Löwenzahn',
      'Kristall', 'Lucius', 'Lumin', 'Pfiffikus', 'Topas', 'Flirr', 'Rittersporn', 'Mohn',
      'Zaunkönig', 'Kobold', 'Taler', 'Glühwurm', 'Lichtblick', 'Wuschel',
    ],
    weiblich: [
      'Flocke', 'Libelle', 'Primel', 'Blüte', 'Lumina', 'Luzia', 'Perle', 'Kerze',
      'Laterne', 'Elfe', 'Mimose', 'Pusteblume', 'Butterblume', 'Margerite', 'Lucinda', 'Zinnia',
      'Kirschblüte', 'Sternschnuppe', 'Aurelia', 'Fee', 'Mirabella', 'Biene', 'Zikade', 'Praline',
      'Pfingstrose', 'Iris', 'Ringelblume', 'Kamille', 'Hummel', 'Diamantina',
    ],
  },
  // Gestein, Erde und Wald
  lindwurm: {
    maennlich: [
      'Granit', 'Lehmbert', 'Fels', 'Kiesel', 'Bernstein', 'Findling', 'Schiefer', 'Quarz',
      'Humus', 'Fafnir', 'Maulwurf', 'Erzbart', 'Torf', 'Marmor', 'Dolomit', 'Basalt',
      'Stollen', 'Achat', 'Eichbert', 'Knorr', 'Kupfer', 'Trüffel', 'Gneis', 'Grubert',
      'Moosbart', 'Dachs', 'Hinkelstein', 'Tuff', 'Jaspis', 'Wurzelsepp',
    ],
    weiblich: [
      'Wurzel', 'Kastanie', 'Haselnuss', 'Erle', 'Eiche', 'Terra', 'Gaia', 'Scholle',
      'Morchel', 'Heide', 'Linde', 'Buche', 'Steinrose', 'Tonka', 'Ulme', 'Kreide',
      'Ammonita', 'Malachita', 'Rinde', 'Petra', 'Kartoffel', 'Lindgard', 'Grotte', 'Krume',
      'Gemme', 'Eichel', 'Walnuss', 'Rübe', 'Tanne', 'Moosbeere',
    ],
  },
  // Wind, Wolken und Gestirne
  himmelsdrache: {
    maennlich: [
      'Nebel', 'Zephir', 'Föhn', 'Passat', 'Orkan', 'Monsun', 'Mistral', 'Boreas',
      'Äolus', 'Taifun', 'Cirrus', 'Nimbus', 'Azur', 'Polaris', 'Orion', 'Kranich',
      'Albatros', 'Sirius', 'Morgenstern', 'Windhauch', 'Abendwind', 'Komet', 'Merkur', 'Saphir',
      'Regenbogen', 'Nordwind', 'Schirokko', 'Wolkenreiter', 'Altair', 'Luftikus',
    ],
    weiblich: [
      'Wolke', 'Brise', 'Aura', 'Böe', 'Aurora', 'Luna', 'Stella', 'Selene',
      'Cassiopeia', 'Andromeda', 'Vega', 'Celeste', 'Seide', 'Morgenröte', 'Abendröte', 'Feder',
      'Lerche', 'Nebula', 'Schneeflocke', 'Bora', 'Windrose', 'Daune', 'Venus', 'Lyra',
      'Harfe', 'Sommerbrise', 'Dämmerung', 'Mondsichel', 'Azura', 'Nimue',
    ],
  },
} as const satisfies Readonly<Record<SpielArt, Readonly<Record<Geschlecht, readonly string[]>>>>;
