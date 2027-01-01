/**
 * Was Personal und Stadtfiguren sagen, wenn man sie anklickt (`spruchwahl.ts`): je Figur drei bis fünf deutlich
 * verschiedene Sätze, von denen der Zufall einen wählt, alle im „du“-Ton (design/oberflaeche/texte-und-hilfen.md,
 * Figurenstimmen). Jeder Satz hat eine Aufnahme (ADR 0059); wer einen ändert oder ergänzt, nimmt ihn neu auf (Skill
 * `sprachaufnahmen`).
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
      'Keine Angst vor den Zähnen! Mein Handschuh hat schon Schlimmeres erlebt.',
      'Du willst verkaufen? Dann sag mir ehrlich, was dein Tier kann. Ich merke es sowieso.',
    ],
  },
  kaspar: {
    stimme: 'kaspar',
    saetze: [
      'Laterne, Seil, Spaten. Alles für unterwegs, fest und wetterfest.',
      'Wer ohne Seil loszieht, kommt mit Geschichten zurück. Oder gar nicht.',
      'Stöbere ruhig. Das Beste liegt immer ganz unten.',
      'Dieser Spaten gehörte schon meinem Großvater. Also fast wie neu!',
      'Du warst unterwegs? Dann erzähl! Eine gute Geschichte ist mir so lieb wie ein guter Fund.',
    ],
  },
  zahnrad: {
    stimme: 'zahnrad',
    saetze: [
      'Jedes meiner Geräte zeigt dir, was tief in deinen Drachen steckt.',
      'Vorsicht mit der Linse! Drei Winter Arbeit, mein Lieblingsstück.',
      'Hörst du das Ticken? So klingt Genauigkeit.',
      'Ein Rädchen zu viel, und alles steht still. Eines zu wenig, und es steht auch.',
      'Bitte nicht niesen! Hier liegen zwölf Schräubchen, und ich brauche alle zwölf.',
    ],
  },
  siegelmann: {
    stimme: 'siegelmann',
    saetze: [
      'Willkommen im Verbandshaus. Womit kann ich dir heute helfen?',
      'Alles hat seine Ordnung. Auch deine Linie steht bei mir im Regal.',
      'Der Stempel ist trocken, die Feder ist spitz. Was darf ich eintragen?',
      'Schreib bitte leserlich. Das Zuchtbuch überdauert uns beide.',
      'Hier gilt für jedes Gestüt dieselbe Regel. Auch für die großen Namen.',
    ],
  },
  agathe: {
    stimme: 'agathe',
    saetze: [
      'Coaches führen deine Starts, Gelehrte sehen, was dir sonst verborgen bleibt.',
      'Gute Leute sind wie gute Drachen: Man muss sie finden, bevor es ein anderer tut.',
      'Sag mir, was dir fehlt, und ich sage dir, wer es kann.',
      'Ich frage nicht zuerst nach dem Zeugnis. Ich frage, wie jemand mit einem müden Drachen umgeht.',
      'Fleißig, pünktlich, gut gelaunt: Zwei davon finde ich sofort. Für alle drei brauche ich etwas Zeit.',
    ],
  },
  malerin: {
    stimme: 'malerin',
    saetze: [
      'Sag mir, was ich dir malen darf: Räume, Porträts oder ein neues Wappen.',
      'Tritt nicht auf das Blau! Das trocknet noch.',
      'Heute ist das Licht so weich. Da malt sich alles fast von selbst.',
      'Dein Drache darf gern blinzeln, während ich ihn male. Das macht das Bild erst lebendig.',
      'Ocker, Gold und ein Hauch Grün. Für diese Farbe suche ich noch einen Namen.',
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
      'Heute Nacht hat einer so laut geschnarcht, dass die Eimer gewackelt haben. Ich sage nicht, wer.',
      'Setz dich kurz auf den Strohballen. Der Hof läuft uns nicht weg.',
    ],
  },
  'flugjockey-wendel': {
    stimme: 'wendel',
    saetze: [
      'Mit gutem Wind holen wir aus jedem deiner Flieger noch ein Stück heraus.',
      'Vor dem Start sage ich nichts. Danach erzähle ich dir alles.',
      'Der Wind dreht gleich. Spürst du es auch?',
      'Kopf runter, Flügel eng, dann warten. Der richtige Augenblick kommt von selbst.',
      'Halt einen nassen Finger in die Luft. Er zeigt dir, wo wir Zeit gewinnen.',
    ],
  },
  'flugjockey-ilka': {
    stimme: 'ilka',
    saetze: [
      'Ich fliege nur auf Bestzeit. Gib mir deine schnellsten Tiere.',
      'Bremsen? Das ist etwas für die anderen.',
      'Wer als Zweiter landet, putzt die Sättel. Ich putze selten.',
      'Hast du meine letzte Kurve gesehen? Nein? Dann war ich wohl zu schnell.',
      'Mein Handgeld war hoch, ich weiß. Dafür sind meine Zeiten niedrig.',
    ],
  },
  'handlerin-ammerland': {
    stimme: 'handlerin',
    saetze: [
      'Haltung, Gang und Glanz entscheiden im Ring. Ich mache deine Drachen vorzeigbar.',
      'Kopf hoch, langsam gehen. Das gilt für Drachen und für Züchter.',
      'Ein Drache, der sich schön findet, sieht auch schön aus.',
      'Vor dem Ring atmen wir beide einmal tief durch, du und ich. Die Ruhe geht auf das Tier über.',
      'Weiße Handschuhe im Stall sind kein Leichtsinn. Sie zeigen mir, ob gut geputzt wurde.',
    ],
  },
  'schiessmeister-konrad': {
    stimme: 'konrad',
    saetze: [
      'Ruhig atmen, sauber anlegen. Am Schießstand zählt jeder Funke.',
      'Erst schauen, dann feuern. Andersherum wird es teuer.',
      'Ein guter Schuss ist leise. Den Krach macht der Krug.',
      'Der Mantel hat Brandlöcher. Jedes davon war eine Lehrstunde.',
      'Durch das Fernrohr ist jedes Ziel nah. Treffen muss dein Drache trotzdem.',
    ],
  },
  'arenameister-bruno': {
    stimme: 'bruno',
    saetze: [
      'Im Ring schaut man dem Gegner in die Augen, nicht auf die Bänder.',
      'Wer fest steht, hat schon halb gewonnen.',
      'Verlieren ist keine Schande. Nicht üben schon.',
      'Angst haben darf hier jeder. Weglaufen üben wir nicht.',
      'Nach dem Kampf gibt man sich die Hand. Oder die Kralle.',
    ],
  },
  'talentspaeher-rudi': {
    stimme: 'rudi',
    saetze: [
      'Ich schaue mir deine Drachen genau an. Ein paar Stufen erkenne ich immer.',
      'Der Kleine da hinten, der hat etwas! Glaube ich jedenfalls.',
      'Ich habe mir schon Notizen gemacht. Wo ist bloß der Zettel?',
      'Darf ich kurz messen? Nur die Flügel. Und den Schwanz. Und vielleicht noch die Hörner.',
      'Gestern habe ich einen Drachen zweimal aufgeschrieben. Oder waren es doch zwei?',
    ],
  },
  'talentspaeherin-marga': {
    stimme: 'marga',
    saetze: [
      'Keine groben Schätzungen bei mir: Ich nenne dir jeden Wert auf den Punkt.',
      'Gefühl ist gut. Nachmessen ist besser.',
      'Einmal hinsehen genügt mir. Zweimal, wenn das Licht schlecht ist.',
      'Du willst etwas Nettes hören? Dann frag jemand anderen. Von mir bekommst du Zahlen.',
      'Schulter, Atem, Schwingenzug. Mehr brauche ich nicht, weniger reicht nicht.',
    ],
  },
  'tieraerztin-hella': {
    stimme: 'hella',
    saetze: [
      'Ich prüfe das Blut auf Erbkrankheiten und sorge dafür, dass Blessuren schnell heilen.',
      'Keine Sorge, das wird wieder. Drachen sind zäher, als sie tun.',
      'Eine warme Hand und etwas Geduld, das ist die halbe Medizin.',
      'Sprich ruhig mit deinen Drachen. Sie verstehen nicht jedes Wort, aber jeden Ton.',
      'Manche fürchten sich vor meiner Tasche. Dabei stecken vor allem Salben und Tücher darin.',
    ],
  },
  'farbkundler-lorenz': {
    stimme: 'lorenz',
    saetze: [
      'Jeder Schimmer verrät sich in den Schuppen. Ich lese Farbe und Muster ab.',
      'Rot ist nicht gleich Rot! Komm, ich zeige dir elf davon.',
      'Hast du sie heute früh in der Sonne gesehen? Dieses Gold!',
      'Geh bitte einen Schritt zur Seite! Im vollen Licht schimmert diese Schuppe wie Kupfer.',
      'Manche Farben trägt ein Drache verborgen in sich. Vielleicht sieht man sie erst bei seinem Nachwuchs.',
    ],
  },
  'anatomin-verena': {
    stimme: 'verena',
    saetze: [
      'Knochenbau, verdeckte Flügelanlagen und das Potenzial zeigen sich mir schon am Wuchs.',
      'Knochen lügen nicht. Sie reden nur leise.',
      'Halt ihn bitte kurz fest. Er ist kitzlig hinter dem dritten Wirbel.',
      'Ich zeichne jeden Flügel zweimal. Einmal, wie er ist, und einmal, wie der Drache ihn gern hätte.',
      'Du stehst schief. Nimm es nicht schwer, das sage ich Drachen auch.',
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
