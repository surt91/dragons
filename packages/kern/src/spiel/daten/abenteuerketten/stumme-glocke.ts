import type { AbenteuerDef } from '../abenteuerketten.ts';
import { GRAUSCHWINGE_RUHT, GRAUSCHWINGE_WACHT } from './gemeinsam.ts';

// L4 Abenteuer A (ADR 0032; C4, Auftraggeber 2026-12-03): Beim ersten Besuch die Glocke sehen, den Fahlen sichten und
// ohne sie fliehen (seinen Namen nennt erst Odila); das Gießerzeichen führt zu Odila. Erst nach Odilas Rat (`odila-stube`) die Rückkehr, die die
// Glocke als Bannstück birgt; der Brief zum alten Gewölbe folgt dem ersten Bannstück (`ausflug.ts`).
export const stummeGlocke = {
  name: 'Die stumme Glocke',
  ziel: 'ruinen',
  geruecht: 'glocke',
  stationen: [
    {
      id: 'glocke-kapelle',
      ziel: 'ruinen',
      titel: 'Die Burgkapelle',
      text: 'Kein Vogel singt in den alten Mauern. Unter dem hölzernen Balken hängt die grüne Bronzeglocke ohne Klöppel, dick überzogen von Reif. Am Rand ist ein kleines Zeichen eingeprägt: eine Dohle über einer Welle.',
      passtZu: { wesen: ['vorsichtig', 'neugierig'] },
      wahl: [
        {
          text: 'Die Glocke vom Balken lösen',
          ergebnis: {
            text: 'Das Eisen sitzt fest, als wäre es mit dem Balken verwachsen. Je länger ihr zerrt, desto kälter wird es in der Kapelle, bis selbst {name} zurückweicht.',
            bindung: 1.5, schliesstAb: true,
          },
        },
        {
          text: 'Die Inschrift am Rand prüfen',
          oeffnetDurch: { art: 'wesen', zug: 'neugierig' },
          ergebnis: {
            text: 'Neben der Dohle schimmern alte Zeichen der Drachenreiter: „Gegossen am Bergsee, zu wecken, wer wacht.“ {name} stupst die Glocke an. Sie bleibt stumm, und es wird eisig still.',
            bindung: 2, stimmung: 1, schliesstAb: true,
          },
        },
        {
          text: 'Die Mauern der Kapelle absuchen',
          ergebnis: {
            text: 'Unter dem Efeu findet ihr nur leere Nischen und kalten Stein. Keine Spur, wer die Glocke hier hängte. Nur das Zeichen mit der Dohle prägst du dir gut ein.',
            bindung: 1.5, erschoepfung: 0.02, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'glocke-sichtung',
      ziel: 'ruinen',
      titel: 'Auf der Burgmauer',
      text: 'Draußen im Burghof steht dünner Nebel über dem Kopfsteinpflaster. Oben auf der geborstenen Mauer ruht still ein bleicher Skelettdrache und sieht schweigend herab. {name} presst sich dicht an dich.',
      textJe: [
        {
          wenn: [GRAUSCHWINGE_RUHT],
          text: 'Draußen im Burghof steht dünner Nebel über dem Kopfsteinpflaster. Auf der geborstenen Mauer singen Amseln, doch um die Kapelle bleibt es kalt, als hielte die Glocke den Winter fest.',
          bild: 'glocke-sichtung-ruhe', // Burghof ohne den Fahlen, Amseln auf der Mauer (K10)
        },
      ],
      amSelbenTag: true,
      passtZu: { wesen: ['mutig', 'gelassen'] },
      wahl: [
        {
          text: 'Rasch zum Torbogen hinaus',
          ergebnis: {
            text: 'Ihr eilt hinaus bis an den Rand der Schlucht. Erst dort fällt dir das Zeichen am Glockenrand wieder ein: eine Dohle über einer Welle. So zeichnet die alte Glockengießerin vom Bergsee ihre Arbeit.',
            bindung: 1.5, erschoepfung: 0.03, geruecht: 'odila', schliesstAb: true,
          },
        },
        {
          text: 'Ruhig stehen bleiben',
          oeffnetDurch: { art: 'wesen', zug: 'gelassen' },
          voraussetzungen: [GRAUSCHWINGE_WACHT],
          ergebnis: {
            text: '{name} senkt ruhig den Kopf. Für einen Atemzug wirkt der bleiche Drache nicht drohend, sondern bloß unendlich müde. Auf dem Heimweg denkst du an die Dohle am Glockenrand, das Zeichen der Glockengießerin vom Bergsee.',
            bindung: 2.5, stimmung: 1, geruecht: 'odila', schliesstAb: true,
          },
        },
        {
          text: 'Hinter die Mauer ducken',
          ergebnis: {
            text: 'Eng aneinandergedrückt wartet ihr hinter den Steinen, bis der Nebel dichter wird. Dann schleicht ihr davon. Unterwegs fällt dir die Dohle über der Welle ein: So zeichnet die alte Glockengießerin vom Bergsee.',
            bindung: 2, geruecht: 'odila', schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'glocke-mittag',
      ziel: 'ruinen',
      titel: 'Die Glocke zur Mittagsstunde',
      text: 'Zur Mittagsstunde liegt der Burghof still. Oben auf der Mauer döst der Fahle, den Schädel auf die Klauen gelegt. In der Kapelle glänzt der Reif um die Glocke, so wie Odila es beschrieben hat.',
      textJe: [
        {
          wenn: [GRAUSCHWINGE_RUHT],
          text: 'Zur Mittagsstunde singen die Amseln im Burghof. Nur in der Kapelle glänzt noch der Reif um die Glocke, so wie Odila es beschrieben hat.',
          bild: 'glocke-mittag-ruhe', // Burghof mit leerer Mauer, Amseln statt des Fahlen (L6)
        },
      ],
      nachStationen: ['odila-stube'],
      mindestPhase: 'halbstarker',
      passtZu: { wesen: ['gelassen', 'vorsichtig'] },
      wahl: [
        {
          text: 'Reif mit warmem Atem lösen',
          ergebnis: {
            text: '{name} haucht das Eisen an, ruhig und gleichmäßig, wie Odila geraten hat. Tropfen für Tropfen gibt der Reif nach, und die Glocke sinkt schwer in deine Arme.',
            bindung: 2, schliesstAb: true,
          },
        },
        {
          text: 'Den Burghof im Blick behalten',
          oeffnetDurch: { art: 'wesen', zug: 'vorsichtig' },
          ergebnis: {
            text: '{name} lässt die Mauer nicht aus den Augen, während du den Reif mit warmen Händen vom Eisen streichst. Schließlich gleitet die Glocke schwer vom Balken.',
            bindung: 2.5, stimmung: 1, schliesstAb: true,
          },
        },
        {
          text: 'Reif mit den Händen wärmen',
          ergebnis: {
            text: 'Du legst beide Hände ans kalte Eisen, und {name} schiebt sich dicht neben dich. Es dauert fast die ganze Mittagsstunde, dann gleitet die Glocke in deine Arme.',
            bindung: 2, erschoepfung: 0.03, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'glocke-schlucht',
      ziel: 'ruinen',
      titel: 'Durch die kalte Schlucht',
      text: 'Hinter dem Torbogen verengt sich der Weg zwischen vereisten Sandsteinwänden. Nebelschwaden ziehen durch die Schlucht, doch vorn schimmert schon das helle Licht der Wiesen.',
      amSelbenTag: true,
      mindestPhase: 'halbstarker',
      passtZu: { wesen: ['mutig', 'ehrgeizig'] },
      ausklang: {
        id: 'glocke-schlucht-ausklang',
        titel: 'Vor der Schlucht',
        bild: 'glocke-schlucht',
        misslungen: 'Außer Atem steht ihr wieder im Licht. Hinter euch zieht der Nebel durch die Schlucht, und irgendwo am Torbogen liegt die Glocke. Es gibt auch einen sicheren Randpfad.',
        wahl: [
          {
            text: 'Den Heimweg antreten',
            ergebnis: { text: 'Ihr geht langsam heim. {name} bleibt noch lange dicht an deiner Seite.', bindung: 0.5 },
          },
          {
            text: 'Kurz in der Sonne sitzen',
            ergebnis: { text: 'Ihr wärmt euch auf den Steinen, bis die Kälte aus den Gliedern weicht.', bindung: 0.5, stimmung: 1 },
          },
        ],
      },
      wahl: [
        {
          text: 'Mit der Glocke hindurcheilen',
          probe: { art: 'disziplin', kulisse: 'nebelschlucht', schwierigkeit: 38 },
          ergebnis: {
            text: '{name} trägt die schwere Glocke sicher durch den Nebel und hinaus ins Sonnenlicht.',
            bindung: 2.5, erfahrung: { disziplin: 'rennen', wert: 1 }, schliesstAb: true,
          },
          misslungen: {
            text: 'Der Nebel nimmt euch die Sicht. Ihr entkommt sicher, doch die Glocke bleibt am Torbogen liegen, bis ihr wiederkommt.',
            bindung: 0.5, erschoepfung: 0.04,
          },
        },
        {
          text: 'Den sicheren Randpfad nehmen',
          ergebnis: {
            text: 'Langsam, aber sicher führt {name} dich mit der Glocke aus dem Nebel hinaus.',
            bindung: 1.5, erschoepfung: 0.04, schliesstAb: true,
          },
        },
        {
          text: 'Über die Felsbänder eilen',
          oeffnetDurch: { art: 'wert', attribut: 'wendigkeit', ab: 50 },
          ergebnis: {
            text: '{name} nutzt jeden Vorsprung mühelos und trägt die Glocke flink ins Warme.',
            bindung: 3, stimmung: 1, erfahrung: { disziplin: 'rennen', wert: 1 }, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'glocke-heimweg',
      ziel: 'ruinen',
      titel: 'Die Glocke im Wiesenlicht',
      text: 'Hinter der Schlucht liegen die Wiesen in der Sonne. Der Reif ist von der Glocke gewichen, doch ohne Klöppel bleibt sie stumm. Das erste der sieben Bannstücke, hat Odila gesagt.',
      amSelbenTag: true,
      passtZu: { wesen: ['gelassen', 'neugierig'] },
      wahl: [
        {
          text: 'Die Glocke heimtragen',
          ergebnis: {
            text: '{name} trägt die schwere Bronzeglocke behutsam heim. Ohne echten Klöppel aus Glockenbronze bleibt sie stumm. Odila am Bergsee hat sie einst gegossen und weiß, welches Metall ihr den Klang zurückgibt.',
            bindung: 2, besonderesFundstueck: 'bannstueckGlocke', geruecht: 'glockenklang', schliesstAb: true,
          },
        },
        {
          text: 'Die Glocke einmal anstoßen',
          ergebnis: {
            text: 'Kein Ton, nur ein mattes Klopfen. Ihr tragt die Glocke heim. Odila am Bergsee hat sie einst gegossen und weiß, wo noch echte Glockenbronze für einen neuen Klöppel liegt.',
            bindung: 2, stimmung: 1, besonderesFundstueck: 'bannstueckGlocke', geruecht: 'glockenklang', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
