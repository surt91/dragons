import type { AbenteuerDef } from '../abenteuerketten.ts';

// Skelettdrachen-Quest (ADR 0032, Entscheidung 2026-11-29): Abenteuer E–H bis zum Finale mit Grauschwinge.
export const erstarrterHandschuh = {
  name: 'Der erstarrte Handschuh',
  ziel: 'bergsee',
  geruecht: 'handschuh',
  stationen: [
    {
      id: 'handschuh-ufer',
      ziel: 'bergsee',
      titel: 'Reif am Nordufer',
      text: 'Am schattigen Nordufer des Bergsees liegt selbst an milden Tagen eine dünne Kruste Reif über dem Geröll. Zwischen den Steinen klafft ein schmaler Felsspalt voll stiller Kälte.',
      passtZu: { wesen: ['vorsichtig', 'neugierig'] },
      wahl: [
        {
          text: 'Der Reifspur folgen',
          ergebnis: {
            text: 'Ihr folgt den vereisten Steinen bis vor eine enge, blau schimmernde Felsspalte, aus der leise Kälte weht.',
            bindung: 1.5, schliesstAb: true,
          },
        },
        {
          text: 'Den Frostzug prüfen',
          oeffnetDurch: { art: 'wesen', zug: 'vorsichtig' },
          ergebnis: {
            text: '{name} schnuppert ruhig an den Steinen und zeigt dir die festesten Tritte bis zum Eingang der vereisten Spalte.',
            bindung: 2, stimmung: 1, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'handschuh-spalte',
      ziel: 'bergsee',
      titel: 'Die Kristallspalte',
      text: 'Hinter dem Eingang weitet sich die Felskluft zu einer schmalen, eisglatten Schlucht. Ganz hinten auf einem Felsabsatz schimmert dunkles Leder im blassen Licht.',
      amSelbenTag: true,
      passtZu: { wesen: ['mutig', 'gelassen'] },
      wahl: [
        {
          text: 'Durch die Felsspalte fliegen',
          probe: { art: 'disziplin', kulisse: 'kristallspalte', schwierigkeit: 38 },
          ergebnis: {
            text: '{name} windet sich sauber zwischen den vereisten Felsrippen hindurch und erreicht den inneren Absatz ohne einen Kratzer.',
            bindung: 2.5, erfahrung: { disziplin: 'rennen', wert: 1 }, schliesstAb: true,
          },
          misslungen: {
            text: 'Die eisglatten Wände sind heute zu eng. Ihr zieht euch vorsichtig zurück und versucht es ein andermal erneut.',
            bindung: 0.5, erschoepfung: 0.04,
          },
        },
        {
          text: 'Am Sims entlangtasten',
          ergebnis: {
            text: 'Es kostet Zeit und Kraft, doch Schritt für Schritt erreicht ihr den inneren Absatz der Spalte unversehrt.',
            bindung: 1.5, erschoepfung: 0.03, schliesstAb: true,
          },
        },
        {
          text: 'An der Wand entlanggleiten',
          oeffnetDurch: { art: 'wert', attribut: 'wendigkeit', ab: 50 },
          ergebnis: {
            text: 'Mit sicherem Gleichgewicht und feinen Drehungen trägt {name} dich mühelos bis zum hinteren Absatz der Spalte.',
            bindung: 2.5, stimmung: 1, erfahrung: { disziplin: 'rennen', wert: 1 }, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'handschuh-fund',
      ziel: 'bergsee',
      titel: 'Der Reiterhandschuh',
      text: 'Auf dem Felsabsatz liegt ein steif gefrorener Reiterhandschuh neben einer kleinen Zinnkruke. Im Futter steckt ein schmaler Pergamentstreifen mit einer Zeichnung: sieben Eichen und ein Namensband.',
      amSelbenTag: true,
      passtZu: { wesen: ['neugierig', 'gelassen'] },
      wahl: [
        {
          text: 'Handschuh und Kruke bergen',
          ergebnis: {
            text: 'Du packst Handschuh und Sattelfett ein. Der Zettel weist zu einem alten Eichenkreis im stillen Wald, wo ein Namensband liegen soll.',
            bindung: 2.5, stimmung: 1, besonderesFundstueck: 'bannstueckHandschuh', gegenstand: 'sattelfett', geruecht: 'namensband', schliesstAb: true,
          },
        },
        {
          text: 'Die Skizze genau prüfen',
          oeffnetDurch: { art: 'wesen', zug: 'neugierig' },
          ergebnis: {
            text: 'Während {name} die Kruke beschnuppert, prägst du dir die Skizze genau ein: sieben Eichen im stillen Wald und darunter ein Namensband. Dann packt ihr Handschuh und Sattelfett ein.',
            bindung: 3, stimmung: 2, besonderesFundstueck: 'bannstueckHandschuh', gegenstand: 'sattelfett', geruecht: 'namensband', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
