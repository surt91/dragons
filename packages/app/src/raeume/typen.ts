/**
 * Raumbeschreibung als Daten (ADR 0009, raumansichten.md) – Format siehe README.md in diesem Ordner.
 *
 * - `Variante`: ein Hintergrund (je Ausbaustufe; Jahreszeiten teilen die Anker) mit Weltmaßstab, Ankern,
 *   Prioritätsmasken und Hotspot-Flächen. Das ist der Teil, den der Editor bearbeitet und der Asset-Agent liefert.
 * - `Szene`: was die Bühne zeigt – reine Funktion aus Spielstand und Variante (`RaumDef.aufbauen`).
 *
 * Alle Koordinaten sind Bühnenpixel: 1600 × 900, Ursprung oben links; Panoramen sind breiter und scrollen.
 */
import type { Aussehen, Disziplin, EiAussehen, ErinnerungsArt, GebaeudeId, Jahreszeit, Pose, Seltenheit, Spielstand } from '@drachen/kern';
import type { Aktion, RaumId } from '../lib/fenster.ts';
import type { DrachenRaum } from './drachenmassstab.ts';
import type { Seitenreserve } from '../lib/komponenten/buehnenpassung.ts';

export type Punkt = readonly [number, number];
export type Polygon = readonly Punkt[];

export const BUEHNE = { breite: 1600, hoehe: 900 } as const;

/** Schlüssel eines Bildes im Manifest (Pfad ohne Endung, z. B. „stall/stall-1“). */
export type BildId = string;

/**
 * Ladeklasse beim Vorladen (Standard `'stufen'`): `'stufen'` lädt vor, sobald ein Raum des Spielstands das Bild zeigt
 * oder bald zeigen wird (`lib/vorladen/`); `'bedarf'` lädt nie vor (z. B. Abenteuer-Szenenbilder, Halle des Wächters).
 */
export type Ladeklasse = 'stufen' | 'bedarf';

export interface BildEintrag {
  /** Datei relativ zu src/raeume/bilder/. */
  readonly datei: string;
  /** Optionale 2×-Fassung (1800 px Höhe) für 4K-/HiDPI-Bildschirme, relativ zu src/raeume/bilder/. */
  readonly zweiX?: string;
  readonly art: 'hintergrund' | 'sprite' | 'ui' | 'schatten';
  readonly breite: number;
  readonly hoehe: number;
  /** Ladeklasse beim Vorladen; ohne Angabe gilt `'stufen'`. */
  readonly vorladen?: Ladeklasse;
  /** Sprites: unterster Punkt der Silhouette (u, v normiert). */
  readonly fuss?: readonly [number, number];
  /** Sprites: Breite der Standfläche (u0, u1) – für Kontaktschatten. */
  readonly stand?: readonly [number, number];
  readonly schwerpunkt?: readonly [number, number];
  /**
   * Schatten-Ebene (Ebenenpaar): Bild mit dem Abdunklungsfaktor (weiß = unverändert), multiplikativ unter dem Objekt
   * und über allem dahinter. Gleicher Bildausschnitt wie das Objekt, sonst mit `schattenVersatz` (Pixel des Objektbilds).
   */
  readonly schatten?: BildId;
  readonly schattenVersatz?: readonly [number, number];
  /** Platzhalter-Skizze: wird ersetzt, sobald ein echtes Bild unter demselben Schlüssel liegt. */
  readonly platzhalter?: boolean;
  /** Nur für die Bildpipeline: `quelle` und `hinweis` fehlen im Build (`manifestOhneHerkunft`, vite.config.ts). */
  readonly quelle?: string;
  readonly hinweis?: string;
}

/**
 * Ein Stück Hintergrund. Ein Hintergrund ist ein einzelnes Bild (BildId) oder eine Folge von Kacheln – etwa ein
 * Panorama aus Ausschnitten eines Bildes (Platzhalter für breitere Ställe) oder eine vergrößerte Nahansicht.
 */
export interface Kachel {
  readonly bild: BildId;
  /** Linke Kante auf der Bühne (Standard 0). */
  readonly x?: number;
  /** Ausschnitt des Bildes in Bildpixeln [x0, y0, x1, y1]; Standard: ganzes Bild. */
  readonly ausschnitt?: readonly [number, number, number, number];
  /** Breite auf der Bühne; Standard: so breit, dass der Ausschnitt die Bühnenhöhe füllt. */
  readonly breite?: number;
  /** CSS-Filter, z. B. für erkennbar abgedunkelte Platzhalter. */
  readonly filter?: string;
}

export type HintergrundBild = BildId | readonly Kachel[];

export interface Anker {
  readonly x: number;
  readonly y: number;
  /** Anzeigebreite bzw. -höhe der Requisite in Bühnenpixeln (eines von beiden genügt). */
  readonly b?: number;
  readonly h?: number;
  /** Faktor auf den Weltmaßstab für Drachen und Eier an diesem Anker (Tiefe: hinten < 1). */
  readonly tiefe?: number;
  /**
   * Standlinie für die Zeichenreihenfolge, falls sie nicht y sein soll (z. B. ein Gerät, das an der Wand hängt).
   * Ersetzt y beim Sortieren für alle Objekte an diesem Anker; Prioritätsmasken bleiben darüber.
   */
  readonly z?: number;
}

/** Licht-Overlay je Raum (Farbstimmung und Vignette). */
interface Licht {
  readonly art: 'warm' | 'tag' | 'kuehl' | 'dunkel';
  /** Lichtquelle in Bühnenanteilen (Standard oben links). */
  readonly x?: number;
  readonly y?: number;
}

export interface Variante {
  /** Eindeutig, z. B. „stall-2“. */
  readonly id: string;
  /** Hintergrund je Jahreszeit; `standard` gilt für alle fehlenden (deckungsgleich, ein Ankersatz). */
  readonly hintergrund: { readonly standard: HintergrundBild } & Partial<Record<Jahreszeit, HintergrundBild>>;
  /** Breite der Welt in Bühnenpixeln (1600; Panoramen breiter). */
  readonly breite: number;
  /**
   * Bühnenpixel je Seite, die das Hintergrundbild über die Welt hinausreicht (Bild `breite + links + rechts` breit;
   * eine Zahl gilt für beide Seiten). Breite Formate zeigen davon so viel, wie hineinpasst, Panoramen scrollen auch
   * hinein; Anker, Masken und Flächen bleiben im Kern (x = 0 … breite).
   */
  readonly seitenreserve?: Seitenreserve;
  /**
   * Panoramen: Mitte des Ausschnitts beim Betreten (Welt-x); ohne Angabe steht der Ausschnitt mittig. Das Kontor
   * beginnt im alten Raum, der Bauwinkel liegt rechts.
   */
  readonly blickStart?: number;
  /**
   * Größte Breite des Raumtitels in Bühnenpixeln (samt Etikett). Längere Titel brechen um, statt in die Seiten zu
   * wachsen – auf der Übersicht stehen links und rechts des Titels Gebäude (langer Gestütsname).
   */
  readonly titelBreite?: number;
  /** Mitte des Raumtitels oben (x in Bühnenpixeln der Welt); ohne Angabe die Mitte des sichtbaren Ausschnitts. */
  readonly titelMitte?: number;
  /**
   * Bühnenpixel je Welteinheit des Drachen-Renderers an der Bodenlinie der Anker. Danach richtet sich die Erzeugung
   * der Bilder (Bezug siehe README); Drachen und Eier werden genau in diesem Maßstab gerendert.
   */
  readonly weltmassstab: number;
  /**
   * Raumklasse der Drachen (drachenmassstab.ts): Drachen folgen dann nicht dem Weltmaßstab, sondern dem zentralen
   * Darstellungsmaßstab je Art – sie sind die Hauptdarsteller. Ohne Angabe (Übersicht, Stadt): Weltmaßstab.
   */
  readonly drachen?: DrachenRaum;
  readonly anker: Readonly<Record<string, Anker>>;
  /** Prioritätsmasken: Teile des Hintergrunds, die vor Drachen und Requisiten liegen (z. B. Boxenpfosten). */
  readonly masken: readonly Polygon[];
  /**
   * Belegte Bildbereiche: gemalte Requisiten, Bäume und Gebäude des Hintergrunds, die Drachen und Personenfiguren nicht
   * überdecken dürfen (Auftraggeber 2026-12-10; Prüfung: test/raum-belegt.test.ts). Leer nur, wo keine Figur in die Nähe
   * gemalter Stücke kommt; der Schlüssel nennt das Stück.
   */
  readonly belegt: Readonly<Record<string, Polygon>>;
  /** Hotspot-Flächen im Hintergrund (Möbel, Türen, Wege); die Bedeutung legt `aufbauen` fest. */
  readonly flaechen: Readonly<Record<string, Polygon>>;
  readonly licht?: Licht;
  /** Gesetzt, wenn der Hintergrund ein Platzhalter ist: Text des Schilds auf der Bühne. */
  readonly platzhalter?: string;
}

// ------------------------------------------------------------------ Szene

/** Mauszeiger über einem Hotspot. */
export type Zeiger = 'benutzen' | 'ansehen' | 'gehen' | 'sprechen';

export interface Hotspot {
  /** Text der Statuszeile, z. B. „Futtertrog von Funkel – Futterplan ändern“. */
  readonly text: string;
  readonly aktion: Aktion;
  readonly zeiger?: Zeiger;
}

/**
 * Schatten-Ebene eines Objekts: liegt multiplikativ unter dem eigenen Objekt und über allem dahinter. Drei Quellen, alle
 * im selben Modell: das Schattenbild eines Ebenenpaars (Manifest, hat Vorrang), ein weicher Kontaktschatten unter der
 * Standfläche (Anteile der Objektbreite) und ein projizierter Schlagschatten der Silhouette (Licht von oben links).
 */
export interface Schatten {
  readonly breite?: number;
  readonly hoehe?: number;
  readonly deckung?: number;
  readonly dx?: number;
  readonly dy?: number;
  /** Schlagschatten: Silhouette am Fußpunkt geklappt (`richtung`), um `stauchung` gestaucht und um `scher` Grad nach rechts geschert. */
  readonly schlag?: Schlagschatten;
}

/**
 * Wohin der Schlagschatten fällt: `vorn` zum Betrachter (unter den Fußpunkt geklappt, Licht von hinten oben links),
 * `hinten` vom Betrachter weg (über den Fußpunkt, ins Bild hinein; das Objekt selbst verdeckt ihn teilweise).
 */
export type SchlagRichtung = 'vorn' | 'hinten';

export interface Schlagschatten {
  readonly richtung: SchlagRichtung;
  readonly stauchung: number;
  readonly scher: number;
  /** Weichzeichnung in Bühnenpixeln. */
  readonly weich: number;
  readonly deckung: number;
}

interface ObjektBasis {
  readonly id: string;
  /** Anker, an dem das Objekt steht (Editor: Begrenzungen; Raumdaten: Standlinie `z`). */
  readonly anker?: string;
  /** Fuß- bzw. Bodenpunkt auf der Bühne. */
  readonly x: number;
  readonly y: number;
  /** Zeichenreihenfolge; Standard: y (weiter unten = weiter vorn). */
  readonly z?: number;
  readonly hotspot?: Hotspot;
  readonly schatten?: Schatten | false;
  /** Platzhalter-Requisite bzw. Stellvertreter-Bild (für die Liste der fehlenden Bilder). */
  readonly platzhalter?: boolean;
  readonly spiegeln?: boolean;
}

/** 9-Slice-Rahmen (Ecken unverzerrt, Leisten gedehnt via CSS `border-image`). */
export interface NeunSlice {
  /** Schnitte in Prozent der Bildmaße [oben, rechts, unten, links]. */
  readonly schnitt: readonly [number, number, number, number];
  /** Darstellungsbreite der 9-Slice-Ränder in Bühnenpixeln [oben, rechts, unten, links]. */
  readonly rand: readonly [number, number, number, number];
}

/** Bild aus dem Manifest, mit seinem Fußpunkt auf dem Anker. */
export interface BildObjekt extends ObjektBasis {
  readonly art: 'bild';
  readonly bild: BildId;
  readonly b?: number;
  readonly h?: number;
  /** 9-Slice-Darstellung (z. B. Bilderrahmen der Erinnerungswand in beliebigen Formaten). */
  readonly neunSlice?: NeunSlice;
  /** Kein Winterbild vorhanden: per CSS-Filter angleichen. */
  readonly winterFilter?: boolean;
  /** `false`: die Schatten-Ebene des Ebenenpaars nicht zeichnen (z. B. Rosette an der Tür statt auf dem Bord). */
  readonly schattenEbene?: false;
  /** Schrift auf einer leeren Fläche des gemalten Trägers (Aushang, Schiefertafel, Kalenderblatt). */
  readonly beschriftung?: Beschriftung;
  /** Deckungsgleiches zweites Bild, nur bis zur Füllhöhe sichtbar (Quecksilbersäule des Thermometers). */
  readonly fuellung?: Fuellung;
  /** Weitere Einzelbilder (gleicher Fußpunkt und gleiche Höhe), die weich darüber flackern (Feuer). */
  readonly flackern?: readonly BildId[];
}

/**
 * Text auf einem gemalten Träger. Die Fläche ist in Bildanteilen (u0, v0, u1, v1) angegeben; der Text wird darin
 * zentriert, leicht gedreht und in der Schrift des Trägers gesetzt: `kreide` (Schiefertafel), `tinte`
 * (Handschrift auf Papier), `druck` (Holzschnitt-Plakat, Warnschild), `gravur` (Messingschild an der Box).
 */
export interface Beschriftung {
  readonly flaeche: readonly [number, number, number, number];
  /**
   * Zeilen; `gross` hebt hervor (Titel), `groesse` setzt die Schriftgröße relativ zur Grundgröße (Standard 1 bzw. 1,35).
   * `kurz` steht statt `text`, wenn dieser an der Lesegrenze nicht in die Breite passt; leer: Die Zeile entfällt.
   */
  readonly zeilen: readonly { readonly text: string; readonly kurz?: string; readonly gross?: boolean; readonly groesse?: number }[];
  readonly schrift: 'kreide' | 'tinte' | 'druck' | 'gravur';
  /** Drehung in Grad (leicht schräg angepinnt). */
  readonly drehung?: number;
  /**
   * Schrift nur als Zierde des Bildes: Sie darf unter die Lesegrenze (`LESEGRENZE`, geometrie.ts) fallen, weil der
   * Träger zu klein ist. Was dort steht, sagt der Hinweistext des Hotspots.
   */
  readonly zierschrift?: true;
  /**
   * Bis zu so viel größer darf der Träger werden, damit an der Lesegrenze nichts gekürzt wird (Smartphone). Alle solchen
   * Träger einer Szene wachsen gleich (`mitLesbarenTraegern`, geometrie.ts).
   */
  readonly waechstBis?: number;
}

/** Füllung: `bild` deckt sich mit dem Grundbild; sichtbar ist es von unten bis `anteil` zwischen v1 (leer) und v0 (voll). */
interface Fuellung {
  readonly bild: BildId;
  /** 0 … 1 */
  readonly anteil: number;
  /** Bildanteile (senkrecht) der Säule: oben (voll) und unten (leer). */
  readonly v0: number;
  readonly v1: number;
}

/** Drache aus dem Renderer, mit seinem Bodenpunkt auf dem Anker. */
export interface DrachenObjekt extends ObjektBasis {
  readonly art: 'drache';
  readonly drachenId: string;
  readonly aussehen: Aussehen;
  readonly pose: Pose;
  /** Bühnenpixel je Welteinheit. */
  readonly massstab: number;
  /** Porträt im Rahmen statt ganzer Drache (Breite × Höhe in Bühnenpixeln). */
  readonly portraet?: { readonly breite: number; readonly hoehe: number };
  /**
   * Waagrechter Bezug zum Anker: `boden` (Mitte zwischen den Füßen, Standard), `mitte` (Schwerpunkt der
   * Silhouette – lange Schwänze stehen dann nicht aus der Box heraus) oder `auge` (das Auge steht über dem Anker,
   * z. B. beim Fressen am Trog). Senkrecht steht der Drache immer mit den Füßen auf der Höhe des Ankers.
   * In der Boxtür-Pose (`boxtuer`) gilt stattdessen die Türkante bzw. beim Fressen das Auge, siehe `BoxtuerAngabe`.
   */
  readonly ausrichten?: 'boden' | 'mitte' | 'auge';
  /**
   * Boxtür-Pose (Stall von vorn): Hals und Kopf schauen über die Halbtür, der Körper steckt dahinter. Gesetzt, rendert
   * die Bühne den Drachen in dieser Pose statt in `pose`.
   */
  readonly boxtuer?: BoxtuerAngabe;
  /**
   * Waagrechte Grenzen [x0, x1] (z. B. die Boxöffnung): Der Drache wird nach dem Ausrichten so verschoben, dass seine
   * Silhouette darin bleibt; ist er breiter, steht er mittig.
   */
  readonly grenzen?: readonly [number, number];
}

/** Variante der Boxtür-Pose: wach (Blick nach links oder rechts), dösend (Kopf auf der Tür), fressend (Kopf im Trog). */
export type BoxtuerVariante = 'wach' | 'doesen' | 'fressen';

/**
 * Lage eines Drachen in der Boxtür-Pose. Der Anker (x, y) des Objekts liegt auf der Kante der Halbtür (y = `kante`):
 * Dort sitzt der Punkt, an dem der Hals die Türkante kreuzt (`tuerkante` der Darstellung). Waagrecht steht bei `wach`
 * und `doesen` der Hals auf dem Anker, bei `fressen` das Auge (über dem Trog an der Tür). Was vom Hals unterhalb der
 * Kante liegt, verdeckt die Tür: Die Bühne schneidet dort einen Streifen um den Hals weg (Halsbreite der Darstellung)
 * bzw. beim Platzhalter die ganze Türbreite.
 */
interface BoxtuerAngabe {
  readonly variante: BoxtuerVariante;
  /** Oberkante der Halbtür (Bühnen-y). */
  readonly kante: number;
  /** Lichte Breite der Türöffnung [x0, x1] (Bühnen-x). */
  readonly tuer: readonly [number, number];
  /**
   * Höhe der Türkante über dem Boden in Welteinheiten, nur für Jungtiere: die Türhöhe des erwachsenen Tiers – dann
   * schaut der Kopf gerade so über die Tür. Ohne Angabe wählt die Darstellung sie passend zum Drachen.
   */
  readonly tuerHoehe?: number;
  /**
   * Nur `fressen`: Bühnenpunkt der Schnauzenspitze im Trog (Anker `fressen-i`, knapp hinter dem vorderen Trogrand).
   * Dort sitzt die Schnauze der Darstellung (`RaumBitmap.schnauze`) statt des Auges; die Türkante des Bildes rückt dabei
   * nie über die Kante der Halbtür.
   */
  readonly schnauze?: readonly [number, number];
  /**
   * Standlinie einer eigenen Ebene für den Kopf (Bühnen-z). Die Bühne zeichnet den Kopf dort ein zweites Mal, beschnitten
   * auf seinen Umriss (`RaumBitmap.kopf`); so liegt etwas zwischen Hals und Kopf (beim Fressen das Futter im Trog).
   * Ohne Angabe gibt es keine Kopfebene.
   */
  readonly kopfZ?: number;
  /**
   * Bühnen-y, unter dem vom Drachen nichts mehr zu sehen ist (beim Fressen hinter der Vorderwand des Trogs): Eine lange
   * Schnauze schaute sonst unter dem Trog hervor.
   */
  readonly sichtbarBis?: number;
}

/** Ei aus dem Renderer. */
export interface EiObjekt extends ObjektBasis {
  readonly art: 'ei';
  readonly eiId: string;
  readonly ei: EiAussehen;
  readonly massstab: number;
}

/** Gezeichnete Requisite (SVG) – nur Platzhalter, solange das gemalte Bild fehlt (auch für Thermometer und Tafel). */
export type Requisit =
  | { readonly typ: 'nest'; readonly teil: 'hinten' | 'vorn' }
  | { readonly typ: 'thermometer'; readonly temperatur: number; readonly min: number; readonly max: number }
  | { readonly typ: 'feuer'; readonly staerke: number }
  | { readonly typ: 'poststapel'; readonly anzahl: number }
  | { readonly typ: 'pokal'; readonly stufe: 'gold' | 'silber' | 'bronze' }
  | { readonly typ: 'rosette'; readonly stufe: 'gold' | 'silber' | 'bronze' }
  | { readonly typ: 'tafel'; readonly titel: string; readonly zeilen: readonly string[] }
  | { readonly typ: 'kalenderblatt'; readonly woche: number; readonly jahr: number }
  | { readonly typ: 'ausblick'; readonly jahreszeit: Jahreszeit }
  | { readonly typ: 'figur'; readonly name: string; readonly farbe: string }
  | { readonly typ: 'geraet'; readonly name: string }
  | { readonly typ: 'staubumriss' }
  | { readonly typ: 'strohlager' }
  /** Sichtbarer Hort eines Drachen in der Box (drei Größen, ohne Regeln). */
  | { readonly typ: 'hort'; readonly groesse: 1 | 2 | 3 }
  /**
   * Trophäe im Regal des Kontors: Die Disziplin bestimmt die Form des Pokals (Schau Kelch mit Schleife, Rennen
   * geflügelte Figur), die Liga das Material; Platz 2 und 3 sind Rosetten. `anzahl` > 1 zeigt eine Plakette.
   */
  | {
    readonly typ: 'trophaee'; readonly art: 'pokal' | 'rosette' | 'meisterpokal' | 'ehrenteller' | 'urkunde';
    readonly disziplin: Disziplin | null; readonly material: 'zinn' | 'messing' | 'gold';
    readonly stufe: 'gold' | 'silber' | 'bronze'; readonly krone: boolean; readonly anzahl: number;
  }
  | { readonly typ: 'brief'; readonly anzahl: number }
  | { readonly typ: 'buerste' }
  | { readonly typ: 'ball' }
  | { readonly typ: 'sattel' }
  | { readonly typ: 'pergament' }
  | { readonly typ: 'buch' }
  | { readonly typ: 'rahmen' }
  /** Besonderes Fundstück (Trophäenzimmer), bis sein Bild gemalt ist; Farbe je Seltenheit. */
  | { readonly typ: 'fundstueck'; readonly seltenheit: Seltenheit }
  /** Inhalt eines Rahmens der Erinnerungswand je Art (ohne Rahmen; das Bildnis zeigt den Drachen), Gedenktafel mit Trauerflor. */
  | { readonly typ: 'erinnerung'; readonly art: ErinnerungsArt; readonly gedenktafel: boolean };

export interface RequisitObjekt extends ObjektBasis {
  readonly art: 'requisit';
  readonly requisit: Requisit;
  /** Größe in Bühnenpixeln; der Fußpunkt ist die Mitte der Unterkante. */
  readonly b: number;
  readonly h: number;
}

export type Objekt = BildObjekt | DrachenObjekt | EiObjekt | RequisitObjekt;

export interface Flaeche {
  readonly id: string;
  readonly punkte: Polygon;
  readonly hotspot: Hotspot;
}

/** Namensschild, Hängeschild bzw. Beschriftung (HTML, gut lesbar). */
export interface Schild {
  readonly id: string;
  /** Mitte des Schilds; beim Hängeschild die Aufhängung (Mitte der Oberkante). */
  readonly x: number;
  readonly y: number;
  /** Leer beim `pfeil`: Dort nennt der Hotspot das Ziel. */
  readonly text: string;
  readonly klein?: string;
  /** `haengeschild`: Holzbrett an zwei Ketten unter einem Namensschild mit dem Zustand des Drachen (Stall). */
  /** `pfeil`: kleines Etikett mit einem Zeichen statt Text (Box: zum vorigen und nächsten Drachen). */
  readonly art?: 'messing' | 'holz' | 'leer' | 'warnung' | 'haengeschild' | 'pfeil';
  /** Piktogramm vor dem Text. */
  readonly zeichen?: 'karte' | 'verband' | 'pokal' | 'pfeilLinks' | 'pfeilRechts';
  readonly rosetten?: readonly ('gold' | 'silber' | 'bronze')[];
  /** Steht nur da, solange alle Hotspots gezeigt werden (Taste H): Ortsnamen der Übersicht. */
  readonly nurMitHotspots?: true;
  readonly hotspot?: Hotspot;
}

export interface Szene {
  readonly raum: RaumId;
  readonly titel: string;
  /** Was ein Klick auf das Titelschild tut; `szeneFuer` setzt es aus `RaumDef.ausbau`. */
  readonly titelHotspot?: Hotspot;
  /** Was der Raum gerade zu melden hat (Schonung, unterwegs); steht in der Statuszeile, solange nichts überfahren wird. */
  readonly meldung?: string;
  readonly variante: Variante;
  readonly hintergrund: HintergrundBild;
  readonly breite: number;
  readonly objekte: readonly Objekt[];
  readonly flaechen: readonly Flaeche[];
  readonly schilder: readonly Schild[];
  readonly masken: readonly Polygon[];
  readonly licht?: Licht;
  readonly winter: boolean;
  readonly platzhalter?: string;
}

export interface RaumKontext {
  readonly stand: Spielstand;
  /** Raum-Parameter, z. B. die Drachen-ID der Boxansicht. */
  readonly parameter?: string;
}

export interface RaumDef {
  readonly id: RaumId;
  /** Kurzname in der Leiste (Schnellnavigation, Knopf „Zurück“). Der Titel über der Bühne kommt aus `aufbauen`. */
  readonly name: string;
  /** Wohin „Zurück“ (und Esc) führt; `null` nur auf der Übersicht. Ein Raum hinter einer Tür nennt hier den Raum davor. */
  zurueck(k: RaumKontext): RaumId | null;
  /** Welcher Eintrag der Schnellnavigation hervorgehoben ist, solange man hier ist (`null`: keiner, etwa in der Box). */
  readonly leistenEintrag: RaumId | null;
  /** Gebäude, dessen Ausbau das Titelschild öffnet (`Szene.titelHotspot`); `null`: Das Schild bleibt ein bloßes Schild. */
  readonly ausbau: GebaeudeId | null;
  /** Alle Varianten (für Editor und Tests). */
  readonly varianten: readonly Variante[];
  /** Variante zum Spielstand (Ausbaustufe, Ort). */
  variante(k: RaumKontext): Variante;
  /** Szene aus Spielstand und Variante – rein und deterministisch. */
  aufbauen(k: RaumKontext, v: Variante): Szene;
}
