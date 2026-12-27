import type { AbenteuerDef } from '../abenteuerketten.ts';

/** Brief von Odila nach dem Öffnen der Wächterhalle (Grauschwinge-Überarbeitung 2026-12-12). */
const BRIEF_ODILA_GEWOELBE = {
  absender: 'Odila vom Bergsee', stimme: 'odila',
  betreff: 'Das alte Gewölbe unter deinem Haus',
  text: 'Meine Dohle brachte deine Nachricht noch vor der Dämmerung. Also standen die sieben Sockel all die Jahre genau unter deinem Dach.\n\nDie alte Nebenwarte hat ihren Wächter nie vergessen. Jedes Bannstück, das du birgst und löst, findet dort nun seinen würdigen Platz.\n\nMit dankbarem Gruß\nOdila vom Bergsee',
} as const;

// Eigene Questreihe zur Freischaltung der Halle des Wächters (entschieden 2026-12-12).
export const vergessenesGewoelbe = {
  name: 'Das vergessene Gewölbe',
  ziel: 'gestuet',
  geruecht: 'gewoelbe',
  stationen: [
    {
      id: 'gewoelbe-grundriss',
      ziel: 'ruinen',
      titel: 'Der alte Grundriss',
      text: 'Im halbdunklen Archivgewölbe der Burg liegen vergilbte Baurollen auf einem Steintisch. Nach Odilas Chronik soll hier der Grundriss jener alten Nebenwarte ruhen, auf der dein Herrenhaus steht.',
      passtZu: { wesen: ['neugierig', 'gelassen'] },
      wahl: [
        {
          text: 'Die Baurollen durchsehen',
          ergebnis: {
            text: 'Unter einer rissigen Wachshülle findest du den Grundriss deines Herrenhauses. Hinter der Holzverkleidung des Trophäenzimmers ist eine Pforte eingezeichnet. Ein schwerer Vierkantriegel sichert sie.',
            bindung: 1.5, schliesstAb: true,
          },
        },
        {
          text: 'Das Wappen am Rand prüfen',
          oeffnetDurch: { art: 'wesen', zug: 'neugierig' },
          ergebnis: {
            text: '{name} stupst eine vergessene Skizze unter der Rolle hervor. Sie zeigt das exakte Maß des Vierkantschlüssels für die Pforte hinter deiner Holzverkleidung.',
            bindung: 2, stimmung: 1, schliesstAb: true,
          },
        },
        {
          text: 'Die Steinregale durchsuchen',
          ergebnis: {
            text: 'Ganz hinten im Regal steckt eine Rolle mit dem Wappen deines Hauses. Sie zeigt eine Pforte hinter der Holzverkleidung des Trophäenzimmers und das Maß ihres Vierkantriegels.',
            bindung: 1.5, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'gewoelbe-schluessel',
      ziel: 'wald',
      titel: 'Der Vierkantschlüssel',
      text: 'In Eisenbach am Waldrand klirrt der Hammer von Schmiedin Gerda. Sie hält deinen Grundriss gegen das Licht der Esse und nickt: „Einen alten Wachtschlüssel schmiede ich dir, wenn dein Drache mir die Glut ruhig hält.“',
      passtZu: { wesen: ['mutig', 'ehrgeizig'] },
      wahl: [
        {
          text: 'Am Blasebalg mithelfen',
          ergebnis: {
            text: 'Du ziehst den schweren Blasebalg, während {name} mit kleinen Atemstößen nachhilft. Nach einer Stunde liegt ein schwerer, schwarz geglühter Vierkantschlüssel im Wasserbad.',
            bindung: 2, erschoepfung: 0.03, schliesstAb: true,
          },
        },
        {
          text: 'Die Esse gleichmäßig heizen',
          oeffnetDurch: { art: 'wert', attribut: 'odemKraft', ab: 35 },
          ergebnis: {
            text: '{name} legt eine ruhige, strahlend weiße Glut in Gerdas Esse. Die Schmiedin lacht anerkennend und formt den Vierkantschlüssel in wenigen, sicheren Schlägen.',
            bindung: 2.5, stimmung: 1, erfahrung: { disziplin: 'zielschiessen', wert: 1 }, schliesstAb: true,
          },
        },
        {
          text: 'Das glühende Eisen halten',
          ergebnis: {
            text: 'Du führst die Zange, Gerda schlägt, und {name} facht zwischen den Schlägen die Glut an. Am Ende liegt ein schwerer Vierkantschlüssel im Wasserbad.',
            bindung: 2, erschoepfung: 0.02, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'gewoelbe-pforte',
      ziel: 'gestuet',
      titel: 'Hinter der Holzverkleidung',
      text: 'Zurück im Trophäenzimmer klopft Stallbursche Jost mit dir die dunkle Eichenwand ab. {name} schnuppert an der dritten Fuge. Dahinter weht ein kühler Zug, und im Holz verbirgt sich das alte Vierkantschloss.',
      passtZu: { wesen: ['vorsichtig', 'mutig'] },
      wahl: [
        {
          text: 'Den Schlüssel ansetzen',
          ergebnis: {
            text: 'Gerdas Schlüssel greift beim ersten Dreh. Die Holzplatte gleitet zur Seite und gibt eine niedrige, bogenförmige Eichentür mit Eisengitter frei.',
            bindung: 2, schliesstAb: true,
          },
        },
        {
          text: '{name} die Fuge prüfen lassen',
          oeffnetDurch: { art: 'wesen', zug: 'vorsichtig' },
          ergebnis: {
            text: '{name} prüft erst die feuchte Luft hinter der Holzplatte und nickt ruhig. Dann drehst du Gerdas Schlüssel, und die verborgene Eichentür schwingt ohne Knarren auf.',
            bindung: 2.5, stimmung: 1, schliesstAb: true,
          },
        },
        {
          text: 'Jost die Lampe halten lassen',
          ergebnis: {
            text: 'Im Lampenlicht findest du das Schloss auf Anhieb. Gerdas Schlüssel dreht sich schwer, dann gleitet die Holzplatte zur Seite und gibt eine niedrige Eichentür mit Eisengitter frei.',
            bindung: 2, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'gewoelbe-halle',
      ziel: 'gestuet',
      titel: 'Die sieben leeren Sockel',
      text: 'Hinter der Pforte führt eine alte Steintreppe hinab in eine weite Sandsteinhöhle unter dem Gestüt. Sieben geschnitzte Steinsockel umgeben ein leeres Mittelpodest. Die Luft ist kühl, aber friedlich.',
      amSelbenTag: true,
      passtZu: { wesen: ['gelassen', 'neugierig'] },
      wahl: [
        {
          text: 'Die Wandlaternen entzünden',
          ergebnis: {
            text: 'Warmes Licht flutet über den Sandstein und die sieben Sockel. Die Halle des Wächters ist wieder offen. Ab jetzt kannst du sie direkt vom Trophäenzimmer aus betreten.',
            bindung: 2.5, stimmung: 2, brief: BRIEF_ODILA_GEWOELBE, schliesstAb: true,
          },
        },
        {
          text: 'Still an den Sockeln entlanggehen',
          ergebnis: {
            text: 'Schritt für Schritt gehst du mit {name|deinem Drachen} an den sieben Sockeln vorbei. Die Halle des Wächters wartet nun hinter dem Tor im Trophäenzimmer auf die Bannstücke des Fahlen.',
            bindung: 3, stimmung: 1, brief: BRIEF_ODILA_GEWOELBE, schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
