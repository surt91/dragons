import type { AbenteuerDef } from '../abenteuerketten.ts';
import type { AusflugVoraussetzung } from '../ausfluege.ts';
import { LOESBARE_BANNSTUECKE } from '../trophaeenzimmer.ts';

/** Alle lösbaren Bannstücke sind an der Werkbank gelöst (C12). */
const ALLE_BANNSTUECKE: AusflugVoraussetzung = { art: 'bannstuecke', mindestens: LOESBARE_BANNSTUECKE };

/** Noch nicht alle Bannstücke gelöst: Die Gruft warnt, Grauschwinge ist übermächtig (C12). */
const NICHT_ALLE_BANNSTUECKE: AusflugVoraussetzung = { art: 'nicht', voraussetzung: ALLE_BANNSTUECKE };

/** Odilas Brief am Morgen nach dem Epilog in der Halle des Wächters (alle abschließenden Wahlen, C12). */
const BRIEF_ODILA_ABSCHIED = {
  absender: 'Odila vom Bergsee', stimme: 'odila',
  betreff: 'Über den Ruinen singen wieder die Vögel',
  text: 'Heute Morgen saß meine Dohle auf dem alten Glockenstuhl der Burg – und zum ersten Mal seit Menschengedenken sangen dort wieder Amseln.\n\nDu und dein Drache habt getan, was keine Waffe je vermocht hätte: Ihr habt dem alten Wächter den Frieden wiedergegeben. Die Geschichte der Drachenreiter ist nun zu Ende erzählt. Hüte sie gut in deiner Halle.\n\nIn tiefer Dankbarkeit\nOdila vom Bergsee',
} as const;

// Finale (ADR 0032; C12, Auftraggeber 2026-12-04): Grauschwinge lässt sich vor allen Bannstücken stellen. Die Szene
// warnt dann in der Rolle (Odilas Worte, Kälte, Stille), er ist spürbar stärker (`GRAUSCHWINGE_STAERKE`) und man kann
// fliehen. Nach dem Sieg kommt er zur Ruhe (Holzkugel), am Abend der Abschied in der Halle des Wächters (Epilog).
export const ruheDesFahlen = {
  name: 'Die Ruhe des Fahlen',
  ziel: 'ruinen',
  geruecht: 'gruft',
  stationen: [
    {
      id: 'gruft-abstieg',
      ziel: 'ruinen',
      nachStationen: ['gewoelbe-halle'],
      mindestPhase: 'adult',
      titel: 'Die Treppe unter dem Burghof',
      text: 'Unter dem verwitterten Gewölbe der Ruinen öffnet sich eine breite Steintreppe. Der Reif auf den Stufen ist dünn geworden. Aus der Tiefe dringt kein Grollen, sondern eine weite, schwere Stille.',
      textJe: [
        {
          wenn: [NICHT_ALLE_BANNSTUECKE],
          text: 'Unter dem Burghof öffnet sich die vereiste Steintreppe. Odilas Worte klingen dir im Ohr: Niemand suche den Fahlen, ehe seine Bannstücke gelöst sind. Aus der Tiefe steigt eine Kälte, die selbst den Atem von {name|deinem Drachen} gefrieren lässt, und kein Laut dringt herauf.',
        },
      ],
      passtZu: { wesen: ['mutig', 'gelassen'] },
      wahl: [
        {
          text: 'Die Stufen hinabsteigen',
          ergebnis: {
            text: 'Schritt für Schritt steigt ihr in die alte Gewölbehalle hinab. Zwischen den Säulen regt sich ein mächtiger, fahl schimmernder Schatten.',
            bindung: 2, schliesstAb: true,
          },
        },
        {
          text: 'Erst die Bannstücke lösen',
          voraussetzungen: [NICHT_ALLE_BANNSTUECKE],
          ergebnis: {
            text: 'Du legst {name|deinem Drachen} die Hand auf den Hals, und ihr steigt zurück ins Licht. Erst wenn die Bannstücke an der Werkbank gelöst sind, weicht der Frost, hat Odila gesagt.',
            bindung: 1,
          },
        },
        {
          text: 'Ohne Furcht vorangehen',
          oeffnetDurch: { art: 'wesen', zug: 'mutig' },
          voraussetzungen: [ALLE_BANNSTUECKE],
          ergebnis: {
            text: '{name} schreitet mit erhobenem Kopf an deiner Seite hinab. Die Kälte weicht vor {ihm} zurück, als ihr die stille Gewölbehalle betretet.',
            bindung: 2.5, stimmung: 1, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'gruft-begegnung',
      ziel: 'ruinen',
      titel: 'Der Fahle in der Gruft',
      text: 'In der weiten Steinhalle erhebt sich Grauschwinge, der uralte Skelettdrache. Seine Knochen schimmern wie Mondlicht, doch der Frost auf ihnen ist brüchig geworden. Er bewacht seinen Hort nicht aus Hass, sondern weil er den Abschied vergessen hat. Nur ein würdiger Drache kann ihn lösen.',
      textJe: [
        {
          wenn: [NICHT_ALLE_BANNSTUECKE, { art: 'bannstuecke', mindestens: LOESBARE_BANNSTUECKE - 1 }],
          text: 'In der weiten Steinhalle erhebt sich der Fahle, der uralte Skelettdrache. Frost knistert auf seinen Knochen, und in seinen leeren Augenhöhlen glimmt ein kaltes Licht. Ein letztes Bannstück hält ihn noch wach. {name} spürt, wie gewaltig er ist, und weicht keinen Schritt von deiner Seite.',
        },
        {
          wenn: [NICHT_ALLE_BANNSTUECKE],
          text: 'In der weiten Steinhalle erhebt sich der Fahle. Frost wächst in dicken Krusten auf seinen Knochen, die Luft klirrt, und jeder Schritt hallt wie in einer Glocke. Seine Bannstücke halten ihn wach und stark. {name} zittert: Das ist kein Kampf, den man heute gewinnt.',
        },
      ],
      amSelbenTag: true,
      mindestPhase: 'adult',
      passtZu: { wesen: ['mutig', 'gelassen', 'ehrgeizig'] },
      ausklang: {
        id: 'gruft-begegnung-ausklang',
        titel: 'Zurück im Tageslicht',
        bild: 'gruft-abstieg',
        misslungen: 'Oben auf der Treppe wird die Luft wieder warm. Der alte Wächter ist euch nicht gefolgt. {name} atmet schwer, aber hält den Kopf hoch. Ihr könnt wiederkommen, wenn ihr stärker seid.',
        wahl: [
          {
            text: '{name} nach Hause führen',
            ergebnis: { text: 'Ihr geht ohne Eile. Heute gibt es die größte Portion im Stall.', bindung: 0.5 },
          },
          {
            text: 'Noch einmal hinunterlauschen',
            ergebnis: { text: 'Aus der Tiefe kommt kein Laut. Nur ein kalter Hauch streicht die Stufen herauf, fast wie ein Gruß.', bindung: 0.5, stimmung: 1 },
          },
        ],
      },
      wahl: [
        {
          text: 'Dem Fahlen im Kampf entgegentreten',
          probe: { art: 'disziplin', kulisse: 'gruft' },
          ergebnis: {
            text: 'Nach der letzten Runde hält der Fahle inne. Das Eis fällt als Staub von seinen Schwingen, und er neigt den Kopf vor {name|deinem Drachen}.',
            bindung: 5, stimmung: 3, erfahrung: { disziplin: 'kampf', wert: 3 }, beiname: 'waechterfreund', schliesstAb: true,
          },
          misslungen: {
            text: 'Die eisige Wucht des Fahlen ist zu gewaltig. Der alte Wächter drängt {name|deinen Drachen} ohne Groll zur Treppe zurück, und ihr entkommt ins Tageslicht.',
            bindung: 1,
            erschoepfung: 0.08,
          },
        },
        {
          text: 'Zur Treppe fliehen',
          ergebnis: {
            text: 'Ihr weicht Stufe um Stufe zurück, bis das Tageslicht euch wieder hat. Der Fahle folgt euch nicht, doch seine Kälte hängt {name|deinem Drachen} noch lange in den Schuppen.',
            bindung: 1, erschoepfung: 0.03,
          },
        },
        {
          text: 'Seinem Blick standhalten',
          oeffnetDurch: { art: 'wesen', zug: 'gelassen' },
          voraussetzungen: [NICHT_ALLE_BANNSTUECKE],
          ergebnis: {
            text: 'Für einen Atemzug sieht dich der Fahle an, als erkenne er etwas. Dann senkt er den Kopf: noch nicht, scheint er zu sagen. Ihr steigt still hinauf.',
            bindung: 2,
          },
        },
        {
          text: 'Sich still verneigen',
          voraussetzungen: [ALLE_BANNSTUECKE],
          ergebnis: {
            text: '{name} neigt ruhig den Kopf. Grauschwinge erwidert den Gruß mit einem langen, müden Blick, bevor ihr die Stufen hinaufsteigt.',
            bindung: 1,
          },
        },
      ],
    },
    {
      id: 'gruft-ruhe',
      ziel: 'ruinen',
      titel: 'Der Wächter findet Ruhe',
      text: 'Grauschwinge sinkt langsam auf den Steinboden. Zum ersten Mal ist es in der Gruft nicht kalt. Vor {name|deinem Drachen} rollt eine alte, abgegriffene Holzkugel über die Fliesen.',
      textJe: [
        {
          wenn: [NICHT_ALLE_BANNSTUECKE],
          text: 'Der Fahle sinkt langsam auf den Steinboden. Zum ersten Mal ist es in der Gruft nicht kalt. Vor {name|deinem Drachen} rollt eine alte, abgegriffene Holzkugel über die Fliesen.',
        },
      ],
      amSelbenTag: true,
      passtZu: { wesen: ['gelassen', 'neugierig'] },
      wahl: [
        {
          text: 'Die Holzkugel aufheben',
          ergebnis: {
            text: 'Du hebst die Kugel auf. Sie ist warm, als hätte eben noch jemand mit ihr gespielt. Der alte Wächter schließt die Augen und legt friedlich den Kopf ab.',
            bindung: 2, besonderesFundstueck: 'bannstueckHolzkugel', schliesstAb: true,
          },
        },
        {
          text: 'Wachen, bis er schläft',
          ergebnis: {
            text: 'Ihr bleibt bei dem alten Wächter, bis sein letzter Atemzug wie ein Seufzer durch die Halle geht. Dann nimmst du die Holzkugel, die er {name|deinem Drachen} hingerollt hat.',
            bindung: 3, stimmung: 1, besonderesFundstueck: 'bannstueckHolzkugel', schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'gruft-epilog',
      ziel: 'ruinen',
      titel: 'In der Halle des Wächters',
      text: 'Am Abend steigt ihr in das alte Gewölbe hinter dem Trophäenzimmer hinab. Odila ist mit ihrer Dohle vom Bergsee gekommen. Auf dem Podest liegen Grauschwinges bleiche Knochen, als hätten sie den Weg allein gefunden, und davor warten die sieben Sockel.',
      textJe: [
        {
          wenn: [NICHT_ALLE_BANNSTUECKE],
          text: 'Am Abend steigt ihr in das alte Gewölbe hinter dem Trophäenzimmer hinab. Odila ist mit ihrer Dohle vom Bergsee gekommen. Auf dem Podest liegen die bleichen Knochen des Fahlen, als hätten sie den Weg allein gefunden. Noch trägt nicht jeder der sieben Sockel ein gelöstes Stück.',
        },
      ],
      amSelbenTag: true,
      passtZu: { wesen: ['gelassen', 'neugierig'] },
      wahl: [
        {
          text: 'Bannstücke auf die Sockel legen',
          voraussetzungen: [ALLE_BANNSTUECKE],
          ergebnis: {
            text: 'Du legst die Bannstücke auf ihre Sockel, zuletzt die Holzkugel. Odila spricht die alten Abschiedsworte der Drachenreiter. Ein warmer Luftzug geht durch die Halle, und {name} legt sich ruhig neben das Podest.',
            bindung: 3, stimmung: 2, brief: BRIEF_ODILA_ABSCHIED, schliesstAb: true,
          },
        },
        {
          text: 'Holzkugel auf den Sockel legen',
          voraussetzungen: [NICHT_ALLE_BANNSTUECKE],
          ergebnis: {
            text: 'Du legst die Holzkugel auf den letzten Sockel. „Die anderen finden ihren Platz, wenn es so weit ist“, sagt Odila und spricht die alten Abschiedsworte. {name} legt sich ruhig neben das Podest.',
            bindung: 3, stimmung: 2, brief: BRIEF_ODILA_ABSCHIED, schliesstAb: true,
          },
        },
        {
          text: 'Odila zuhören',
          ergebnis: {
            text: 'Odila erzählt vom Tag, an dem der alte Wächter seinen Reiter verlor. „Nun hat er den Abschied gefunden“, sagt sie und streicht {name|deinem Drachen} über die Stirn. Dann steigt sie mit ihrer Dohle die Stufen hinauf.',
            bindung: 3, stimmung: 1, brief: BRIEF_ODILA_ABSCHIED, schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
