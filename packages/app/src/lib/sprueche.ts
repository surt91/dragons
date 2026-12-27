/**
 * Was Personal und Stadtfiguren sagen, wenn man sie anklickt (`spruchwahl.ts`): je Figur drei Sätze, die sich
 * abwechseln, alle im „du“-Ton (design/oberflaeche/texte-und-hilfen.md, Figurenstimmen). Jeder Satz hat eine Aufnahme
 * (ADR 0059); wer einen ändert oder ergänzt, nimmt ihn neu auf (Skill `sprachaufnahmen`).
 */
import type { Personal, Sprechtext, StimmeId } from '@drachen/kern';

export interface Figurensprueche {
  readonly stimme: StimmeId;
  readonly saetze: readonly [string, ...string[]];
}

/** Stadtfiguren. */
export const STADT_SPRUECHE = {
  rieke: {
    stimme: 'rieke',
    saetze: [
      'Wildfänge und Züchtertiere! Die Zertifikate lügen nicht.',
      'Schau dich um, aber schau genau. Die guten sind schnell weg.',
      'Zahn, Schuppe, Blick: Bei mir darfst du alles prüfen.',
    ],
  },
  kaspar: {
    stimme: 'kaspar',
    saetze: [
      'Laterne, Seil, Spaten – alles für unterwegs, fest und wetterfest.',
      'Wer ohne Seil loszieht, kommt mit Geschichten zurück. Oder gar nicht.',
      'Stöbere ruhig. Das Beste liegt immer ganz unten.',
    ],
  },
  zahnrad: {
    stimme: 'zahnrad',
    saetze: [
      'Jedes meiner Geräte zeigt dir, was tief in deinen Drachen steckt.',
      'Vorsicht mit der Linse! Drei Winter Arbeit, mein Lieblingsstück.',
      'Hörst du das Ticken? So klingt Genauigkeit.',
    ],
  },
  siegelmann: {
    stimme: 'siegelmann',
    saetze: [
      'Willkommen im Verbandshaus, womit kann ich dir heute helfen?',
      'Alles hat seine Ordnung. Auch deine Linie steht bei mir im Regal.',
      'Der Stempel ist trocken, die Feder ist spitz. Was darf ich eintragen?',
    ],
  },
  agathe: {
    stimme: 'agathe',
    saetze: [
      'Coaches führen deine Starts, Gelehrte sehen, was dir sonst verborgen bleibt.',
      'Gute Leute sind wie gute Drachen: Man muss sie finden, ehe es ein anderer tut.',
      'Sag mir, was dir fehlt, und ich sage dir, wer es kann.',
    ],
  },
  malerin: {
    stimme: 'malerin',
    saetze: [
      'Sag mir, was ich dir malen darf: Räume, Porträts oder ein neues Wappen.',
      'Tritt nicht auf das Blau! Das trocknet noch.',
      'Heute ist das Licht so weich. Da malt sich alles fast von selbst.',
    ],
  },
} as const satisfies Readonly<Record<string, Figurensprueche>>;
export type Stadtfigur = keyof typeof STADT_SPRUECHE;

/** Angestellte nach `Personal.id`. */
export const PERSONAL_SPRUECHE: Readonly<Record<string, Figurensprueche>> = {
  stallbursche: {
    stimme: 'jost',
    saetze: [
      'Die Tröge sind voll, und deine Starts übernehme ich jederzeit gern.',
      'Alle satt, alle trocken. So mag ich den Stall am liebsten.',
      'Ich habe frisches Heu geholt. Riechst du den Sommer darin?',
    ],
  },
  'flugjockey-wendel': {
    stimme: 'wendel',
    saetze: [
      'Mit gutem Wind holen wir aus jedem deiner Flieger noch ein Stück heraus.',
      'Vor dem Start sage ich nichts. Danach erzähle ich dir alles.',
      'Der Wind dreht gleich. Spürst du es auch?',
    ],
  },
  'flugjockey-ilka': {
    stimme: 'ilka',
    saetze: [
      'Ich fliege nur auf Bestzeit – gib mir deine schnellsten Tiere.',
      'Bremsen? Das ist etwas für die anderen.',
      'Wer als Zweiter landet, putzt die Sättel. Ich putze selten.',
    ],
  },
  'handlerin-ammerland': {
    stimme: 'handlerin',
    saetze: [
      'Haltung, Gang und Glanz entscheiden im Ring – ich mache deine Drachen vorzeigbar.',
      'Kopf hoch, langsam gehen. Das gilt für Drachen und für Züchter.',
      'Ein Drache, der sich schön findet, sieht auch schön aus.',
    ],
  },
  'schiessmeister-konrad': {
    stimme: 'konrad',
    saetze: [
      'Ruhig atmen, sauber anlegen – am Schießstand zählt jeder Funke.',
      'Erst schauen, dann feuern. Andersherum wird es teuer.',
      'Ein guter Schuss ist leise. Den Krach macht der Krug.',
    ],
  },
  'arenameister-bruno': {
    stimme: 'bruno',
    saetze: [
      'Im Ring schaut man dem Gegner in die Augen, nicht auf die Bänder.',
      'Wer fest steht, hat schon halb gewonnen.',
      'Verlieren ist keine Schande. Nicht üben schon.',
    ],
  },
  'talentspaeher-rudi': {
    stimme: 'rudi',
    saetze: [
      'Ich schaue mir deine Drachen genau an – ein paar Stufen erkenne ich immer.',
      'Der Kleine da hinten, der hat etwas! Glaube ich jedenfalls.',
      'Ich habe mir schon Notizen gemacht. Wo ist bloß der Zettel?',
    ],
  },
  'talentspaeherin-marga': {
    stimme: 'marga',
    saetze: [
      'Keine groben Schätzungen bei mir: Ich nenne dir jeden Wert auf den Punkt.',
      'Gefühl ist gut. Nachmessen ist besser.',
      'Einmal hinsehen genügt mir. Zweimal, wenn das Licht schlecht ist.',
    ],
  },
  'tieraerztin-hella': {
    stimme: 'hella',
    saetze: [
      'Ich prüfe das Blut auf Erbkrankheiten und pflege Blessuren rasch wieder gesund.',
      'Keine Sorge, das wird wieder. Drachen sind zäher, als sie tun.',
      'Eine warme Hand und etwas Geduld, das ist die halbe Medizin.',
    ],
  },
  'farbkundler-lorenz': {
    stimme: 'lorenz',
    saetze: [
      'Jeder Schimmer verrät sich in den Schuppen – ich lese Farbe und Muster ab.',
      'Rot ist nicht gleich Rot! Komm, ich zeige dir elf davon.',
      'Hast du sie heute früh in der Sonne gesehen? Dieses Gold!',
    ],
  },
  'anatomin-verena': {
    stimme: 'verena',
    saetze: [
      'Knochenbau, verdeckte Flügelanlagen und das Potenzial zeigen sich mir schon am Wuchs.',
      'Knochen lügen nicht. Sie reden nur leise.',
      'Halt ihn bitte kurz fest. Er ist kitzlig hinter dem dritten Wirbel.',
    ],
  },
};

/** Sprüche für Angestellte ohne eigene (künftiges Personal) – je Rolle, damit eine neue Rolle hier auffällt; ohne Stimme. */
export const ROLLEN_SPRUECHE = {
  coach: 'Schick mich zu den Starts, wenn du selbst nicht führen willst.',
  wissenschaftler: 'Ich sage dir, was ich in deinen Tieren sehe.',
} as const satisfies Readonly<Record<Personal['rolle'], string>>;

/** Was die Aufnahme sagt, während jemand auf Fortbildung ist; bis wann, steht nur im Fenster. */
export const FORTBILDUNG = 'Ich bin gerade auf Fortbildung, aber bald wieder da.';

/** Alle Sprüche für die Aufnahmeliste. */
export function alleSprueche(): readonly (Sprechtext & { readonly ort: string })[] {
  const figuren: readonly (readonly [string, Figurensprueche])[] = [...Object.entries(STADT_SPRUECHE), ...Object.entries(PERSONAL_SPRUECHE)];
  return [
    ...figuren.flatMap(([id, f]) => f.saetze.map((text, i) => ({ stimme: f.stimme, text, ort: `spruch/${id}-${i + 1}` }))),
    ...Object.entries(PERSONAL_SPRUECHE).map(([id, f]) => ({ stimme: f.stimme, text: FORTBILDUNG, ort: `spruch/${id}-fortbildung` })),
  ];
}
