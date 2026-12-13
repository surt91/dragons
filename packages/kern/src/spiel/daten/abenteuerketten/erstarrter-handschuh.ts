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
          brauchtFlug: true,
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
      text: 'Auf dem Felsabsatz liegt der steif gefrorene Reiterhandschuh des letzten Drachenreiters. Das Leder ist so hart und brüchig wie Glas – biegt man es jetzt, zerreißt es.',
      amSelbenTag: true,
      passtZu: { wesen: ['neugierig', 'gelassen'] },
      wahl: [
        {
          text: 'Den Handschuh behutsam bergen',
          ergebnis: {
            text: 'Du wickelst den erstarrten Handschuh vorsichtig in ein Tuch. Gewöhnliches Fett reicht hier nicht – Imker Bode in Lindenau am Waldrand macht das beste Bienenwachs-Sattelfett der Gegend.',
            bindung: 2.5, stimmung: 1, besonderesFundstueck: 'bannstueckHandschuh', geruecht: 'bienenwachs', schliesstAb: true,
          },
        },
        {
          text: 'Die alte Prägung prüfen',
          oeffnetDurch: { art: 'wesen', zug: 'neugierig' },
          ergebnis: {
            text: 'Auf der Stulpe prangt ein geprägtes Eichenblatt, das Zeichen des letzten Reiters. {name} schnuppert leise am steifen Leder; Imker Bode am Waldrand kennt das rechte Bienenwachs-Sattelfett dafür.',
            bindung: 3, stimmung: 2, besonderesFundstueck: 'bannstueckHandschuh', geruecht: 'bienenwachs', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
