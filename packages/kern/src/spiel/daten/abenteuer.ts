/**
 * Abenteuer und Schatzsuchen (design/systeme/abenteuer.md): Gegenstände, Gerüchte, Beinamen und Texte. Die
 * Schatzsuchen selbst stehen in `schatzsuchen.ts`, ihre Szenen sind Ausflugsszenen. Alles mit „vorläufig“ hat der Auftraggeber noch nicht
 * abgenommen: Namen, Texte und Preise sind seine Welt.
 *
 * Gegenstände sind Schlüssel, nie Leistungsboni (entschieden 2026-11-15; einzige Ausnahme: Glücksbringer in
 * `gluecksbringer.ts`, nur für Expeditionen, Idee des Auftraggebers vom 2026-11-17). Sie gehören dem Gestüt, jeder Drache hat sie
 * auf dem Ausflug dabei, und sie werden nicht verbraucht. Alltägliches gibt es beim Händler, Besonderes nur zu finden.
 */
import type { Geschlecht } from '../../genetik/typen.ts';

/**
 * Woher ein Gegenstand kommt: beim Händler zu kaufen (mit Preis), nur zu finden (in einer Szene oder von einer
 * Expedition) oder an der Werkbank aus Gefundenem gefertigt (`REZEPTE`, Teil 3).
 */
export type GegenstandHerkunft =
  | { readonly art: 'haendler'; readonly preis: number }
  | { readonly art: 'fund' }
  | { readonly art: 'werkbank' };

export interface GegenstandDef {
  readonly name: string;
  /** Beschreibung (Zustand, ein bis zwei kurze Sätze). */
  readonly beschreibung: string;
  readonly herkunft: GegenstandHerkunft;
}

/**
 * Katalog der Gegenstände. Händlerware (vorläufig, Preise abzunehmen): Laterne, Seil, Spaten, Proviantbeutel. Fundstücke
 * der Schatzsuchen: je eine Karte oder Skizze, die die Grabungsstelle eingrenzt (vorläufig).
 */
export const GEGENSTAENDE = {
  laterne: {
    name: 'Laterne', beschreibung: 'Eine Sturmlaterne mit Öl für Keller, Höhlen und Nebel.',
    herkunft: { art: 'haendler', preis: 40 },
  },
  seil: {
    name: 'Seil', beschreibung: 'Zwanzig Klafter Hanfseil mit eisernem Haken.',
    herkunft: { art: 'haendler', preis: 30 },
  },
  spaten: {
    name: 'Spaten', beschreibung: 'Ein kräftiger Spaten mit Eschenstiel.',
    herkunft: { art: 'haendler', preis: 35 },
  },
  proviant: {
    name: 'Proviantbeutel', beschreibung: 'Ein wetterfester Beutel für lange Flüge, der Krämer füllt ihn jedes Mal neu.',
    herkunft: { art: 'haendler', preis: 25 },
  },
  koehlerskizze: {
    name: 'Skizze der Köhlerin', beschreibung: 'Ein rußiges Blatt mit Strichen und Zeichen, gefunden in ihrer Hütte.',
    herkunft: { art: 'fund' },
  },
  seekarte: {
    name: 'Seekarte des Kapitäns', beschreibung: 'Eine fleckige Karte der Bucht aus dem Wrack.',
    herkunft: { art: 'fund' },
  },
  burgplan: {
    name: 'Plan der Burg', beschreibung: 'Ein Plan der alten Burg auf Pergament, aus dem Keller unter den Ruinen.',
    herkunft: { art: 'fund' },
  },
  sternkarte: {
    name: 'Sternkarte', beschreibung: 'Eine Tafel aus Bernstein mit eingeritzten Sternen, aus dem Horst hinter der Klamm.',
    herkunft: { art: 'fund' },
  },
  // Teil 3 (vorläufig, abzunehmen): Funde der Expeditionen und der eisernen Truhe, und was die Werkbank daraus macht.
  bruchschluessel: {
    name: 'Zerbrochener Schlüssel', beschreibung: 'Ein schwerer Eisenschlüssel aus einem Nest an den Nordklippen, der Bart ist abgebrochen.',
    herkunft: { art: 'fund' },
  },
  rohgranat: {
    name: 'Roher Granat', beschreibung: 'Ein dunkelroter Stein, so groß wie eine Haselnuss, noch ungeschliffen.',
    herkunft: { art: 'fund' },
  },
  ruinenschluessel: {
    name: 'Alter Schlüssel', beschreibung: 'Der Schlüssel von den Nordklippen, wieder ganz, mit dem Drachenkopf vom Burgtor der Ruinen im Griff.',
    herkunft: { art: 'werkbank' },
  },
  messingrohr: {
    name: 'Messingrohr', beschreibung: 'Ein Rohr aus Messing aus der eisernen Truhe, an beiden Enden ein Gewinde, aber ohne Glas.',
    herkunft: { art: 'fund' },
  },
  glaslinse: {
    name: 'Kristalllinse', beschreibung: 'Ein Bergkristall, vom Wasser rund und klar geschliffen wie eine Linse.',
    herkunft: { art: 'fund' },
  },
  fernrohr: {
    name: 'Fernrohr', beschreibung: 'Messingrohr und Kristalllinse, an der Werkbank zusammengesetzt, für den Blick weit über die Gipfel.',
    herkunft: { art: 'werkbank' },
  },
  // L4 (ADR 0032, überarbeitet 2026-12-12): Materialien zum Lösen der Bannstücke an der Werkbank.
  glockenbronze: {
    name: 'Echte Glockenspeise', beschreibung: 'Ein grüner Bronzebarren aus Odilas alter Gießhütte am Bergsee – das richtige Metall für einen neuen Klöppel.',
    herkunft: { art: 'fund' },
  },
  bernsteinoel: {
    name: 'Bernstein-Harzöl', beschreibung: 'Goldenes Küstenharz mit Bernsteinsplittern – es brennt selbst bei Sturm und Frost ruhig und warm.',
    herkunft: { art: 'fund' },
  },
  // L5 (Katalog-Abenteuer, Paket 2):
  sternsplitter: {
    name: 'Sternsplitter', beschreibung: 'Ein schweres, schwarzes Eisenstück vom gefallenen Stern, das Eisen wie von selbst anzieht.',
    herkunft: { art: 'fund' },
  },
  magnetangel: {
    name: 'Magnetangel', beschreibung: 'Ein starkes Seil mit eingefasstem Sternsplitter – holt Eisen auch aus tiefsten Schächten.',
    herkunft: { art: 'werkbank' },
  },
  // Skelettdrachen-Quest (überarbeitet 2026-12-12): Materialien zum Lösen der Bannstücke 3–6.
  harfensaiten: {
    name: 'Messing-Harfensaiten', beschreibung: 'Ein Bündel fein gezogener Messingsaiten mit Stimmwirbeln aus Schmiedin Gerdas Werkstatt in Eisenbach.',
    herkunft: { art: 'fund' },
  },
  sattelfett: {
    name: 'Bienenwachs-Sattelfett', beschreibung: 'Eine Zinnkruke mit wohlriechendem Bienenwachs-Sattelfett von Imker Bode aus Lindenau für erstarrtes Leder.',
    herkunft: { art: 'fund' },
  },
  polierkreide: {
    name: 'Feine Schlämmkreide', beschreibung: 'Reine weiße Kreide von den Kreideklippen an der Küste, die angelaufenes Messing behutsam blank reibt.',
    herkunft: { art: 'fund' },
  },
  glutasche: {
    name: 'Feine Meilerasche', beschreibung: 'Silbergraue Buchenasche aus dem Herz eines Kohlenmeilers – sie hält die Hitze der Esse lange und gleichmäßig.',
    herkunft: { art: 'fund' },
  },
} as const satisfies Readonly<Record<string, GegenstandDef>>;
export type GegenstandId = keyof typeof GEGENSTAENDE;
export const GEGENSTAND_IDS = Object.keys(GEGENSTAENDE) as readonly GegenstandId[];

export interface GeruechtDef {
  /** Was man gehört hat (Erzählung, kurz): Es kündigt an, was es zu finden gibt, ohne den Weg zu verraten. */
  readonly text: string;
}

/**
 * Katalog der Gerüchte. Jedes gehört zu genau einer Schatzsuche (`SCHATZSUCHEN`: als ihre Ankündigung oder als
 * zusätzlicher Hinweis für die Karte), einer Expedition (`EXPEDITIONEN`) oder einem Abenteuer (`ABENTEUER`). Sie kommen aus
 * Ausflugsszenen und von Expeditionen (vorläufig).
 */
export const GERUECHTE = {
  koehlerin: { text: 'Der Förster erzählt von der alten Köhlerin. Bevor sie fortzog, soll sie im Wald etwas vergraben haben.' },
  meilerquelle: { text: 'Ein Holzsammler weiß noch, wo der Meiler der Köhlerin stand.' },
  wrack: { text: 'Der Fischer erzählt von einem Wrack draußen in der Bucht. Bei Ebbe kommt man hinein.' },
  flaschenpost: { text: 'Auf dem Zettel der Flaschenpost lässt sich ein Satz lesen. Er handelt von der Sandbank an der Küste.' },
  drachenreiter: { text: 'Eine Inschrift im Burghof erzählt vom Helm des letzten Drachenreiters. Er liegt irgendwo unter der Burg.' },
  burggraben: { text: 'Hoch über den Ruinen siehst du im alten Burggraben ein Muster, das man vom Boden aus nicht erkennt.' },
  steinkreis: {
    text: 'Auf der größten Nebelinsel steht ein Steinkreis. Dort soll die Krone der Nebelkönigin liegen. Den Weg zeigt eine Sternkarte hinter der Klamm am Wolkenkamm.',
  },
  nebellied: { text: 'Ein Muschelsammler singt ein altes Lied von der Nebelkönigin und dem Ort, an dem ihre Krone ruht.' },
  // Teil 3 (vorläufig): Gerüchte, die eine Expedition ankündigen.
  kristallhoehlen: { text: 'Ein Fischer an den Nordklippen erzählt von Höhlen voller Kristall hinter dem Bergsee. Ohne Licht findet man dort nicht hinaus.' },
  wildweiden: { text: 'Ein Hirte erzählt von Weiden hinter dem Nebel, auf denen wilde Wyvern ihre Jungen großziehen.' },
  gletscher: {
    text: 'Ein vergilbter Brief aus der Truhe: Hinter dem Wolkenkamm liegt der Himmelsgletscher. Den Weg hinauf sieht nur, wer ein gutes Glas hat.',
  },
  // Bauabschnitt 3 (ADR 0032, vorläufig): kündigt das Horn-Abenteuer am Wolkenkamm an.
  wilddrache: {
    text: 'Am Wolkenkamm soll noch ein uralter Wilddrache leben. Tief hinter der Wolkenwand sucht ihn kaum jemand.',
  },
  // L4 (ADR 0032, vorläufig): Gerüchte für die Bannstück-Abenteuer A und B.
  glocke: {
    text: 'In der alten Burgkapelle der Ruinen hängt eine stumme Glocke, um die selbst im Sommer Reif liegt.',
  },
  laterne: {
    text: 'Im verlassenen Leuchtturm an der Küste brennt manchmal ein kaltes Licht, das niemanden wärmt.',
  },
  odila: {
    text: 'Über dem Bergsee lebt Odila, einst Glockengießerin und Chronistin der Drachenreiter. Sie kennt die alten Geschichten.',
  },
  windharfe: {
    text: 'Im Steinkreis der Nebelinseln wacht ein wilder Wyvern über eine alte Windharfe, deren Saiten auch ohne Wind klirren.',
  },
  // L5 (Katalog-Abenteuer, Paket 1):
  burgbrunnen: {
    text: 'Im Brunnen der alten Burg jammert es, sobald es dunkel wird. Die Ziegenhirtin geht deshalb außen um die Mauer.',
  },
  erlenbruch: {
    text: 'Im Erlenbruch tanzen abends Lichter über dem Wasser. Der Großvater der Pilzsammlerin verlor dort einst seinen Karren.',
  },
  drachenpost: {
    text: 'Drei Briefe finden ihren Empfänger nicht: Forsthaus, Sennhütte, Salzhafen. Postmeister Fritz meint, ein Drache käme überall hin.',
  },
  netzdieb: {
    text: 'In Salzhafen verschwindet jede Nacht ein Fischernetz samt seinen grünen Glasschwimmern vom Steg – ohne eine Fußspur im Sand.',
  },
  // L5 (Katalog-Abenteuer, Pakete 2 & 3):
  gefallenerStern: {
    text: 'In klaren Nächten fallen oft Sterne, erzählen die Kinder aus Mathildes Klasse. Vom Wolkenkamm aus sieht man, wo einer herunterkommt.',
  },
  meeresleuchten: {
    text: 'In windstillen Nächten leuchtet das Meer vor den Nebelinseln blau wie Feuer. Der Krabbenfischer fährt dann nicht hinaus.',
  },
  geroellEi: {
    text: 'Seit dem letzten Steinschlag scharrt nachts etwas im Geröll über dem Bergsee – und es wird jede Nacht leiser.',
  },
  lichterfest: {
    text: 'In der längsten Winternacht stellen die Leute vom Bergsee hundert Eislaternen aufs Eis. Wer beim Eisschneiden hilft, feiert mit.',
  },
  schlittenbahn: {
    text: 'Sobald Schnee liegt, wollen die Kinder aus Birkenried am Waldhang die längste Schlittenbahn der Welt bauen.',
  },
  // Skelettdrachen-Quest (ADR 0032, Entscheidung 2026-11-29): Bannstücke 4–6 und das Finale.
  handschuh: {
    text: 'Am kalten Nordufer des Bergsees soll tief in einer Eisspalte noch der Reiterhandschuh des letzten Drachenreiters liegen.',
  },
  namensband: {
    text: 'Im stillen Teil des Waldes, wo keine Vögel singen, soll unter einer uralten Eiche ein Namensband aus Messing ruhen.',
  },
  steinei: {
    text: 'Hoch auf dem vereisten Wachgrat am Wolkenkamm bewahrt ein alter Horst ein klirrend kaltes Steinei.',
  },
  gruft: {
    text: 'Unter dem Burghof der Ruinen liegt die Gruft des Fahlen. Odila warnt: Erst wenn sechs seiner sieben Bannstücke gelöst sind, weicht der Frost von ihm.',
  },
  // Grauschwinge-Überarbeitung (entschieden 2026-12-12): Gewölbe-Quest & Materialbeschaffung je Bannstück.
  gewoelbe: {
    text: 'Odila las in ihrer Chronik, dass unser Herrenhaus auf einer alten Nebenwarte der Drachenreiter steht – mit einem vergessenen Gewölbe darunter.',
  },
  glockenklang: {
    text: 'Ohne Klöppel bleibt die Glocke stumm. Odila am Bergsee hat sie einst gegossen und weiß, wo noch echte Glockenspeise liegt.',
  },
  harzoel: {
    text: 'Normales Öl gefriert in der Sturmlaterne sofort wieder. Kapitänin Wiebke in Salzhafen kennt das Harzöl der alten Küstenwache.',
  },
  odilaHarfe: {
    text: 'Die Windharfe vom Steinkreis ist stumm, ihre Saiten sind zerfressen. Odila am Bergsee kennt das Instrument und weiß, was fehlt.',
  },
  bienenwachs: {
    text: 'Der Reiterhandschuh ist hart wie Stein gefroren. Imker Bode in Lindenau am Waldrand macht das beste Bienenwachs-Sattelfett der Gegend.',
  },
  kreideklippe: {
    text: 'Das Messingschild des Namensbands liegt unter dickem Grünspan. Nur feine weiße Kreide von den Kreideklippen an der Küste legt die Schrift frei.',
  },
  meilerasche: {
    text: 'Direkte Glut würde das durchgefrorene Steinei sprengen. Ein alter Köhler im Wald weiß, wo feine, wärmehaltende Meilerasche liegt.',
  },
} as const satisfies Readonly<Record<string, GeruechtDef>>;
export type GeruechtId = keyof typeof GERUECHTE;
export const GERUECHT_IDS = Object.keys(GERUECHTE) as readonly GeruechtId[];

/**
 * Ein Beiname (ADR 0032) in beiden Geschlechtsformen, wie er hinter dem Namen steht („Funkel, die Unbeirrte“). Ein
 * Ergebnis vergibt ihn (`AusflugErgebnisDef.beiname`); am Drachen steht nur die Kennung, der erste bleibt.
 */
export type BeinameDef = Readonly<Record<Geschlecht, string>>;

/** Die Beinamen aus Abenteuern (ADR 0032, vorläufig, abzunehmen). */
export const BEINAMEN = {
  sturmgaenger: { maennlich: 'Sturmgänger', weiblich: 'Sturmgängerin' },
  unbeirrt: { maennlich: 'der Unbeirrte', weiblich: 'die Unbeirrte' },
  raetselfreund: { maennlich: 'Rätselfreund', weiblich: 'Rätselfreundin' },
  wolkenruh: { maennlich: 'Wolkenruh', weiblich: 'Wolkenruh' },
  // L5 (Katalog-Abenteuer, Paket 1):
  geisterschreck: { maennlich: 'Geisterschreck', weiblich: 'Geisterschreck' },
  moorlicht: { maennlich: 'Moorlicht', weiblich: 'Moorlicht' },
  eilbote: { maennlich: 'der Eilbote', weiblich: 'die Eilbotin' },
  gezeitenfreund: { maennlich: 'der Gezeitenfreund', weiblich: 'die Gezeitenfreundin' },
  // L5 (Katalog-Abenteuer, Pakete 2 & 3):
  sternjaeger: { maennlich: 'der Sternjäger', weiblich: 'die Sternjägerin' },
  nesthueter: { maennlich: 'der Nesthüter', weiblich: 'die Nesthüterin' },
  lichtbringer: { maennlich: 'der Lichtbringer', weiblich: 'die Lichtbringerin' },
  // Skelettdrachen-Quest (ADR 0032, Entscheidung 2026-11-29):
  waechterfreund: { maennlich: 'der Wächterfreund', weiblich: 'die Wächterfreundin' },
} as const satisfies Readonly<Record<string, BeinameDef>>;
export type BeinameId = keyof typeof BEINAMEN;
export const BEINAME_IDS: readonly BeinameId[] = Object.keys(BEINAMEN) as BeinameId[];

/** Ein Beiname nach Kennung (wie `abenteuerDef`, solange der Katalog leer sein kann). */
export function beinameDef(id: BeinameId): BeinameDef {
  return BEINAMEN[id];
}

/** Sperrgründe und kurze Zustände rund um Abenteuer (design/oberflaeche/texte-und-hilfen.md). */
export const ABENTEUER_TEXTE = {
  gegenstandUnbekannt: 'Diesen Gegenstand gibt es nicht.',
  nichtZuKaufen: 'Das gibt es beim Krämer nicht zu kaufen.',
  schonDa: 'Das hat das Gestüt schon.',
  zuWenigGeld: 'Dafür reicht das Geld nicht.',
  aufAusflug: '{name} ist gerade auf einem Ausflug.',
  probeFehlt: 'Diese Wahl verlangt keine Probe.',
  probeNichtBegonnen: 'Diese Probe hat noch nicht begonnen.',
  probeBegonnen: 'Die Probe hat schon begonnen.',
  falscheProbe: 'Beim Karte lesen zählt die Stelle, an der gegraben wird.',
  keineKarte: 'Diese Probe ist kein Karte lesen.',
  probeZaehltPunkte: 'In dieser Probe zählen die Punkte.',
  probeZaehltZiele: 'In dieser Probe zählt, wie viele Ziele gefallen sind.',
  karteLesen: 'Karte lesen',
  /** Sperrgrund einer Probe im Flug, wenn der Drache des Ausflugs nicht fliegen kann (Q1). */
  fliegtNicht: '{name} kann nicht fliegen, und diese Probe geht nur im Flug.',
  neuesGeruecht: 'Neues Gerücht im Abenteuerbuch',
  /** Neues Gerücht, dem man gleich nachgehen kann (sonst folgt auf `neuesGeruecht` der Grund, Spieltest 10, Nr. 18). */
  neuesGeruechtSpur: 'Neues Gerücht im Abenteuerbuch – ihr könnt ihm nachgehen',
  seiteLeer: 'Diese Seite ist noch leer.',
  /** Anmerkung des Buchautors auf einer Seite, auf der noch etwas offen ist (Spieltest 2, Nr. 16). */
  mehrZuEntdecken: 'Ich denke, hier gibt es noch mehr zu entdecken.',
  /** Weitere Anmerkungen des Buchautors auf einer Seite (Platzhalter `{ort}`, `{liste}`). */
  spurFuehrt: 'Ich vermute, die Spur führt weiter: {ort}.',
  /** Mehrere offene Ziele zugleich (ungeordnete Gruppe, C1). */
  spurenFuehren: 'Ich vermute, die Spur führt an mehrere Orte zugleich: {orte}.',
  dafuerFehlt: 'Dafür fehlt mir noch: {liste}.',
  mirFehlt: 'Mir fehlt noch: {liste}.',
  werkbankLiesse: 'An der Werkbank ließe sich anfertigen: {liste}',
  schluesselPasst: 'Ich glaube, hier lässt sich ein Stück von der Werkbank einsetzen: {gegenstand}.',
  zielUnbekannt: 'Dieses Ausflugsziel gibt es nicht.',
  amHofNurSpur: 'Am eigenen Gestüt geht man nur offenen Spuren nach.',
  werkbankSpurUnbekannt: 'Diese Spur gibt es nicht.',
  geruechtUnbekannt: 'Davon hat das Gestüt noch nichts gehört.',
  geruechtErledigt: 'Diesem Gerücht seid ihr schon bis zum Ende nachgegangen.',
  geruechtNochNicht: 'Diese Spur führt erst später weiter.',
  /** Das Gerücht führt weiter, aber nicht an dieses Ziel (C1). */
  geruechtAnderswo: 'Diese Spur führt an einen anderen Ort.',
  geruechtExpedition: 'Diesem Gerücht geht man auf einer Expedition nach.',
  geruechtHinweis: 'Dieses Gerücht hilft erst beim Karte lesen.',
  fehltEuch: 'Dafür fehlt euch:',
  fehltEuchEtwas: 'Dafür fehlt euch noch etwas.',
} as const;
