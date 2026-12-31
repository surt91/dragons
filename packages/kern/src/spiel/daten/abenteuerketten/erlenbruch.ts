import type { AbenteuerDef } from '../abenteuerketten.ts';

export const erlenbruch = {
  name: 'Irrlichter im Erlenbruch',
  ziel: 'wald',
  geruecht: 'erlenbruch',
  stationen: [
    {
      id: 'bruch-rand',
      ziel: 'wald',
      titel: 'Am Rand des Bruchs',
      text: 'Nebel liegt zwischen den schwarzen Erlen. Über dem dunklen Wasser schweben blasse Lichtpunkte und wiegen sich lautlos im Abendwind.',
      braucht: ['laterne'],
      passtZu: { wesen: ['vorsichtig', 'gelassen'] },
      nichtIm: ['winter'], // das Moor liegt unter Eis
      wahl: [
        {
          text: 'Den Lichtern nachgehen',
          ergebnis: {
            text: 'Ihr stapft über nasses Moos tiefer ins Moor. Die Stiefel werden schwer, doch die Lichter führen sicher weiter hinein.',
            bindung: 1.5, erschoepfung: 0.04, schliesstAb: true,
          },
        },
        {
          text: 'Am Rand bleiben',
          ergebnis: {
            text: 'Ihr wartet am trockenen Ufer und beobachtet den stillen Tanz über dem Wasser. Ein andermal wagt ihr euch hinein.',
            bindung: 0.5, stimmung: 1,
          },
        },
        {
          text: '{name} prüfen lassen',
          oeffnetDurch: { art: 'wesen', zug: 'vorsichtig' },
          ergebnis: {
            text: '{name} prüft jeden Schritt mit der Vorderpranke und findet unter dem Moos einen alten Holzsteg. Trockenen Fußes kommt ihr voran.',
            bindung: 2, stimmung: 1, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'bruch-mitte',
      ziel: 'wald',
      titel: 'Mitten im Bruch',
      text: 'Die Lichter stehen jetzt rings um euch. Die Laterne flackert ohne Wind. Irgendwo zwischen den Erlen weint ein Kind. {name} hebt den Kopf.',
      amSelbenTag: true,
      passtZu: { wesen: ['gelassen', 'vorsichtig'] },
      wahl: [
        {
          text: 'Auf das Weinen zugehen',
          ergebnis: {
            text: 'Auf einem trockenen Hügel sitzt Till, der Enkel der Pilzsammlerin, mit vollem Korb. Sicher geleitet ihr ihn aus dem Moor nach Hause.',
            bindung: 2, stimmung: 1, schliesstAb: true,
          },
        },
        {
          text: 'Die Laterne löschen',
          ergebnis: {
            text: 'Im Dunkeln siehst du es klar: Die Lichter stehen dort, wo der Boden trägt. Sie führen geradewegs zu Till, dem Enkel der Pilzsammlerin, auf seinem trockenen Hügel.',
            bindung: 2.5, stimmung: 2, schliesstAb: true,
          },
        },
        {
          text: '{name} still stehen lassen',
          oeffnetDurch: { art: 'wesen', zug: 'gelassen' },
          ergebnis: {
            text: 'Ein Licht setzt sich auf das Horn von {name|deinem Drachen}, bald sind es zwanzig. Ruhig geht {er} voran, bis der Enkel der Pilzsammlerin lacht: „Ich bin Till!“',
            bindung: 3, stimmung: 2, beiname: 'moorlicht', schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'bruch-karren',
      ziel: 'wald',
      titel: 'Großvaters Karren',
      text: 'Am hellen Morgen führt Till euch zu einer gestürzten Erle. Aus dem Torf ragen Rad und Messingschild von Großvaters altem Glashändlerkarren.',
      mindestPhase: 'halbstarker',
      passtZu: { wesen: ['gelassen', 'mutig'] },
      nichtIm: ['winter'], // der Torf ist gefroren
      wahl: [
        {
          text: 'Den Karren herausziehen',
          voraussetzungen: [{ art: 'gegenstand', gegenstand: 'seil' }],
          ergebnis: {
            text: 'Gemeinsam zieht ihr den Karren frei. Keine einzige Scheibe ist gesprungen; die Pilzsammlerin schenkt euch ein funkelndes Prisma.',
            bindung: 2, stimmung: 2, fundstueck: 'glasprisma', erschoepfung: 0.04, schliesstAb: true,
          },
        },
        {
          text: 'Nur das Schild abnehmen',
          ergebnis: {
            text: 'Ihr löst das Messingschild für die Pilzsammlerin und lasst den schweren Karren im Torf. Zum Dank gibt sie euch getrocknete Pilze.',
            bindung: 1.5, stimmung: 1, futter: 8, schliesstAb: true,
          },
        },
        {
          text: '{name} allein ziehen lassen',
          oeffnetDurch: { art: 'wert', attribut: 'masse', ab: 55 },
          voraussetzungen: [{ art: 'gegenstand', gegenstand: 'seil' }],
          ergebnis: {
            text: '{name} stemmt sich ins Seil und hebt den ganzen Karren mit einem ruhigen Ruck aus dem Torf. Till staunt mit offenem Mund.',
            bindung: 2.5, stimmung: 2, fundstueck: 'glasprisma', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
