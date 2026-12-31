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
        {
          text: 'Am Geröll entlangsuchen',
          ergebnis: {
            text: 'Ihr sucht Stein für Stein ab. Wo der Reif am dicksten liegt, bleibt {name} stehen: Dahinter öffnet sich eine enge, blau schimmernde Felsspalte.',
            bindung: 1.5, erschoepfung: 0.02, schliesstAb: true,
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
      ausklang: {
        id: 'handschuh-spalte-ausklang',
        titel: 'Wieder am Nordufer',
        bild: 'handschuh-ufer',
        misslungen: 'Draußen am Ufer riecht die Luft nach Wasser und Stein. In der Spalte schimmert noch immer das dunkle Leder. Ein schmaler Sims führt an der Wand entlang; langsam käme man auch dort hin.',
        wahl: [
          {
            text: 'Den Rückweg antreten',
            ergebnis: { text: '{name} schüttelt sich das Eis von den Schuppen, und ihr geht am Ufer entlang heim.', bindung: 0.5 },
          },
          {
            text: 'Kurz am Ufer rasten',
            ergebnis: { text: 'Ihr setzt euch ans Ufer und rückt dicht zusammen, bis deine Finger wieder warm sind. {name} schaut lange über den See.', bindung: 0.5, stimmung: 1 },
          },
        ],
      },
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
      text: 'Auf dem Felsabsatz liegt der steif gefrorene Reiterhandschuh des letzten Drachenreiters. Das Leder ist so hart und brüchig wie Glas. Biegt man es jetzt, zerreißt es.',
      amSelbenTag: true,
      passtZu: { wesen: ['neugierig', 'gelassen'] },
      wahl: [
        {
          text: 'Den Handschuh behutsam bergen',
          ergebnis: {
            text: 'Du wickelst den erstarrten Handschuh vorsichtig in ein Tuch. Gewöhnliches Fett reicht hier nicht. Imker Bode in Lindenau am Waldrand macht das beste Bienenwachs-Sattelfett der Gegend.',
            bindung: 2.5, stimmung: 1, besonderesFundstueck: 'bannstueckHandschuh', geruecht: 'bienenwachs', schliesstAb: true,
          },
        },
        {
          text: 'Die alte Prägung prüfen',
          oeffnetDurch: { art: 'wesen', zug: 'neugierig' },
          ergebnis: {
            text: 'Auf dem breiten Rand des Handschuhs ist ein Eichenblatt eingeprägt, das Zeichen des letzten Reiters. {name} schnuppert am Leder. Imker Bode am Waldrand kennt das rechte Bienenwachs-Sattelfett.',
            bindung: 3, stimmung: 2, besonderesFundstueck: 'bannstueckHandschuh', geruecht: 'bienenwachs', schliesstAb: true,
          },
        },
        {
          text: 'Den Absatz erst absuchen',
          ergebnis: {
            text: 'Außer dem Handschuh liegt nur Eis auf dem Fels. Du wickelst ihn behutsam in ein Tuch. Imker Bode in Lindenau am Waldrand hat vielleicht das Fett, das solches Leder rettet.',
            bindung: 2.5, besonderesFundstueck: 'bannstueckHandschuh', geruecht: 'bienenwachs', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
