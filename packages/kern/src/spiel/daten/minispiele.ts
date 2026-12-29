/**
 * Stellwerte der Minispiele Rennen und Zielschießen (ADR 0018, 0021). Seit ADR 0021 ist das Ergebnis des Minispiels
 * die Wertung: die Rennzeit bzw. die Punkte. Gegner, Personal und Assistenzmodus bekommen ihr Ergebnis aus denselben
 * Regeln: Personal und Assistenzmodus aus einem simulierten Lauf (ADR 0067), Gegner zwischen zwei Bezugsläufen (beide in `minispiele/rennlauf.ts` und `minispiele/schiessstand.ts`). Deshalb stehen die Stellwerte
 * im Kern und nicht in der App.
 */
import type { Kampfart, Rennklasse, Streckenprofil, Zielbahn } from '../id-typen.ts';

// ---------------------------------------------------------------- Rennen

/** Welt des Rennens in logischen Pixeln (Seitenansicht, der Drache fliegt nach rechts). */
export const RENN_WELT_HOEHE = 600;

export const RENNLAUF = {
  decke: 40,
  boden: 560,
  /** Simulationsschritt in s (fest, für Determinismus). */
  dt: 1 / 60,
  /** Ein Rennen endet spätestens nach dieser Zeit (s); länger braucht kein Drache. */
  maxZeit: 240,
  /**
   * Grundtempo: Reisetempo in px/s = `bezugsTempo · (Rennwert / bezugsWert) ^ exponent`. Der Rennwert ist der
   * Renn-Basiswert des Drachen (Attribute nach Strecke, Tagesform, Erfahrung, Alter, Techniken). Ein Exponent unter 1
   * hält die Spanne der Tempi spielbar: Ein Drache mit halbem Rennwert braucht nicht doppelt so lange.
   */
  bezugsTempo: 320,
  bezugsWert: 40,
  exponent: 0.6,
  torLuecke: 150,
  thermikHoehe: 190,
  sprintFaktor: 1.42,
  erschoepftFaktor: 0.72,
  erschoepfungsDauer: 2.5,
  /** Tempo gleicht sich mit dieser Rate (1/s) dem Sollwert an. */
  tempoAnpassung: 3,
  windschattenSprintKosten: 0.5,
  /**
   * Windschatten: Abstand hinter dem Schrittmacher in Sekunden Reiseflug (so gilt er für schnelle und langsame Drachen
   * gleich) und Höhenabweichung (px).
   */
  windschattenAbstand: [0.15, 0.8] as const,
  windschattenDy: 60,
  thermikErholung: 30,
  thermikAuftrieb: 45,
  torStrafe: 1.5,
  /** Schrittmacher: Tempo relativ zum eigenen Reisetempo und Vorsprung in s Reiseflug. */
  rivaleFaktor: 1.12,
  rivaleVorsprung: 1.5,
  /** Güte 0: so viel länger als der saubere Lauf ohne Taktik. */
  nullFaktor: 1.12,
  /** Der beste Lauf ist mindestens so viel schneller als der saubere (s). */
  idealVorsprung: 0.5,
  /** Eine gemeldete Rennzeit unter diesem Anteil des besten Laufs ist zu schnell für den Drachen (Gültigkeit). */
  zuSchnell: 0.8,
} as const;

export interface RennstreckeDef {
  /** Länge der Strecke in Sekunden bei Bezugstempo (`RENNLAUF.bezugsTempo`). */
  readonly dauer: number;
  /** Torabstand in Sekunden bei Bezugstempo. */
  readonly torAbstand: readonly [number, number];
  /** Größter Höhensprung von Tor zu Tor (px): Je größer, desto mehr zählt die Wendigkeit. */
  readonly torSprung: number;
  readonly thermiken: number;
}

/**
 * Gestalt der Strecke je Profil. Alle Starter einer Veranstaltung fliegen dieselbe Strecke (`rennstrecke`). Der Sprint
 * ist kurz, die Langstrecke lang (Ausdauer), der Bergpass hat enge Tore mit großen Höhensprüngen (Wendigkeit).
 */
export const RENNSTRECKEN = {
  sprint: { dauer: 28, torAbstand: [2.1, 2.8], torSprung: 200, thermiken: 4 },
  langstrecke: { dauer: 46, torAbstand: [2.4, 3.2], torSprung: 200, thermiken: 6 },
  bergpass: { dauer: 36, torAbstand: [1.5, 2.1], torSprung: 320, thermiken: 5 },
} as const satisfies Readonly<Record<Streckenprofil, RennstreckeDef>>;

/**
 * Bodenrennen ohne Tore (ADR 0044): Linienwahl am Geröllhang. Statt Toren gibt es eine durchgängige brockenfreie Gasse
 * und vier Gelände-Elemente; jeder Fehler kostet unmittelbar Tempo, nie Strafzeit.
 * - `gasse`: halbe Breite der brockenfreien Gasse um die Ideallinie (px).
 * - `brockenRadius`: Halbmesser der Felsbrocken (px); `koerper`: Trefferhalbmesser des Drachen (px).
 * - `stolperFaktor`: Ein Brocken drückt das Tempo auf diesen Anteil; `stolperDauer`: so lange (s) bleibt es unten,
 *   bei Wendigkeit 0 bzw. 100 (der Drache rutscht am Brocken vorbei, je Brocken höchstens einmal).
 * - `geroellVerlust`: Tempoverlust im losen Geröll ohne Panzerung; `panzerDaempfung`: so viel davon fängt Panzerung 100 ab.
 * - `plattenBonus`: Tempo-Plus auf festen Felsplatten.
 * - `sonnensteinFrei`: um einen Sonnenstein und den Weg dorthin liegen keine Brocken (px Abstand).
 * - `feldOben`: Geröllfelder und Felsplatten beginnen nicht höher als hier (px). Darüber zeigen die Hangbilder den Grat
 *   und den Nebel am oberen Rand, auf dem ein flaches Feld in der Luft zu schweben schiene.
 */
export const BODENLAUF = {
  gasse: 85,
  brockenRadius: [24, 38] as readonly [number, number],
  koerper: 20,
  stolperFaktor: 0.45,
  stolperDauer: [0.6, 0.3] as readonly [number, number],
  geroellVerlust: 0.3,
  panzerDaempfung: 0.6,
  plattenBonus: 0.12,
  sonnensteinFrei: 40,
  feldOben: 110,
} as const;

export interface BodenstreckeDef {
  /** Felsbrocken je Abschnitt (zwischen zwei Wegpunkten der Gasse). */
  readonly brocken: readonly [number, number];
  /** Chance je Abschnitt auf ein Geröllfeld, seine Länge (s bei Bezugstempo) und Höhe (px). */
  readonly geroell: number;
  readonly geroellLaenge: readonly [number, number];
  readonly geroellHoehe: readonly [number, number];
  /** Chance, dass ein Geröllfeld auf der Ideallinie liegt (sonst daneben). */
  readonly geroellAufLinie: number;
  /** Chance je Abschnitt auf eine feste Felsplatte, ihre Länge (s) und die Chance, dass sie auf der Ideallinie liegt. */
  readonly platten: number;
  readonly plattenLaenge: readonly [number, number];
  readonly plattenAufLinie: number;
}

/**
 * Gelände je Profil am Boden (ADR 0044): Sprint offener mit mehr Felsplatten, Langstrecke mit breiten Geröllfeldern,
 * Bergpass mit dichten Brocken und schnellen Geröllwechseln. Länge, Wegpunkte und Sonnensteine wie `RENNSTRECKEN`.
 */
export const BODENSTRECKEN = {
  sprint: { brocken: [1, 2], geroell: 0.3, geroellLaenge: [0.6, 1.0], geroellHoehe: [110, 170], geroellAufLinie: 0.3, platten: 0.7, plattenLaenge: [0.7, 1.1], plattenAufLinie: 0.6 },
  langstrecke: { brocken: [1, 3], geroell: 0.6, geroellLaenge: [1.0, 1.6], geroellHoehe: [160, 240], geroellAufLinie: 0.45, platten: 0.4, plattenLaenge: [0.6, 1.0], plattenAufLinie: 0.5 },
  bergpass: { brocken: [3, 4], geroell: 0.55, geroellLaenge: [0.4, 0.7], geroellHoehe: [110, 170], geroellAufLinie: 0.4, platten: 0.35, plattenLaenge: [0.5, 0.8], plattenAufLinie: 0.5 },
} as const satisfies Readonly<Record<Streckenprofil, BodenstreckeDef>>;

/**
 * Ob ein Schrittmacher mitfliegt (C2, Entscheidung Auftraggeber 2026-12-03): Im Wettbewerb fliegt er voraus, sein
 * Windschatten (am Boden seine Spur) zieht den Drachen; in Renn-Proben fliegt der Drache allein, ohne Windschatten
 * (auch die Meistertechnik Sogflug wirkt dort nicht). Gilt für Spiel, Zeichnung und die simulierten Bezugsläufe.
 */
export type Schrittmacher = 'mit' | 'ohne';

/**
 * Ob eine Strecke ihre Hilfen hat (Q2, Auftraggeber 2026-12-08): im Flug Thermik, am Boden Sonnensteine. Wettbewerbe
 * und die meisten Proben haben sie; in der Nebelschlucht wärmt keine Sonne die Steine („Es ist schließlich nebelig.“).
 * Gilt für Spiel, Zeichnung und die simulierten Bezugsläufe, die Schwelle setzen.
 */
export type Streckenhilfen = 'mit' | 'ohne';

export const STRECKENHILFEN = {
  mit: { hilfen: true },
  ohne: { hilfen: false },
} as const satisfies Readonly<Record<Streckenhilfen, { readonly hilfen: boolean }>>;

export const SCHRITTMACHER = {
  mit: { windschatten: true },
  ohne: { windschatten: false },
} as const satisfies Readonly<Record<Schrittmacher, { readonly windschatten: boolean }>>;

/**
 * Format eines Rennens (C8, ADR 0042, Entscheidung Auftraggeber 2026-12-03):
 * - `zeit`: gewöhnliches Zeitrennen mit Schrittmacher, Windschatten und Zeiten-Marken auf der Leiste.
 * - `feld`: echtes Rennen der Rennmeisterschaft (Woche 11, Flug- und Bodenrennen) mit dem ganzen Feld gleichzeitig
 *   im Bild, ohne Schrittmacher und ohne Windschatten (auch Sogflug wirkt nicht).
 */
export const RENN_FORMATE = ['zeit', 'feld'] as const;
export type Rennformat = (typeof RENN_FORMATE)[number];

export const RENNFORMAT = {
  zeit: { name: 'Zeitrennen', schrittmacher: 'mit' as Schrittmacher, hilfen: 'mit' as Streckenhilfen },
  feld: { name: 'Feldrennen', schrittmacher: 'ohne' as Schrittmacher, hilfen: 'mit' as Streckenhilfen },
} as const satisfies Readonly<Record<Rennformat, { readonly name: string; readonly schrittmacher: Schrittmacher; readonly hilfen: Streckenhilfen }>>;

/** Spielstärke eines simulierten Spielers (Testmodus der Minispiele, Prüfungen). */
export type Spielstaerke = 'gut' | 'mittel' | 'schwach';
export const SPIELSTAERKEN: readonly Spielstaerke[] = ['gut', 'mittel', 'schwach'];

/**
 * Fahrwerte eines Drachen (`fahrwerte` in `minispiele/rennlauf.ts`): Steigen und Beschleunigen aus der Wendigkeit,
 * Energievorrat und Erholung aus der Ausdauer (am Boden zum Teil Panzerung, `bodenAusdauer`), Sprintkosten vor der
 * Handhabung der Meistertechniken. Lineare Werte: `grund + je · w` mit dem Eigenschaftswert w (0–100).
 */
export const FAHRWERTE = {
  steig: { grund: 190, je: 3.3 },
  beschl: { grund: 650, je: 16 },
  energieMax: { grund: 55, je: 0.85 },
  erholung: { grund: 2, je: 0.06 },
  sprintKosten: 32,
  bodenAusdauer: { ausdauer: 0.7, panzerung: 0.3 },
} as const;

/** Simulierter Pilot im Rennen: Bezugsläufe (`ideal`, `sauber`), Testmodus (Spielstärken) und `dauersprint`. */
export type PilotArt = 'ideal' | 'sauber' | Spielstaerke | 'dauersprint';

export interface PilotProfil {
  /** Zielhöhe: Ideallinie so viele Sekunden Reiseflug voraus. */
  readonly vorschau: number;
  /** Ungenauigkeit der Zielhöhe (px). */
  readonly rauschen: number;
  /** Fliegt bei Bedarf eine Thermik an. */
  readonly thermik: boolean;
  /** Taktik: Schrittmacher einholen, im Windschatten bleiben, Erschöpfung vermeiden. */
  readonly taktik: boolean;
  /** Ohne Taktik: Sprint ab diesem Energieanteil, bis dieser unterschritten ist (Hysterese). */
  readonly sprintAb: number;
  readonly sprintBis: number;
  /** Spurtet am Ende, wenn die Energie bis ins Ziel reicht. */
  readonly endspurt: boolean;
}

export const RENN_PILOTEN = {
  ideal: { vorschau: 0.3, rauschen: 0, thermik: true, taktik: true, sprintAb: 2, sprintBis: 0, endspurt: true },
  gut: { vorschau: 0.26, rauschen: 18, thermik: false, taktik: true, sprintAb: 2, sprintBis: 0, endspurt: false },
  mittel: { vorschau: 0.12, rauschen: 34, thermik: false, taktik: false, sprintAb: 0.85, sprintBis: 0, endspurt: false },
  schwach: { vorschau: 0, rauschen: 64, thermik: false, taktik: false, sprintAb: 2, sprintBis: 0, endspurt: false },
  sauber: { vorschau: 0.3, rauschen: 0, thermik: false, taktik: false, sprintAb: 2, sprintBis: 0, endspurt: false },
  dauersprint: { vorschau: 0.3, rauschen: 0, thermik: false, taktik: false, sprintAb: 0, sprintBis: -1, endspurt: false },
} as const satisfies Readonly<Record<PilotArt, PilotProfil>>;

/**
 * Pilot von Personal und Assistenzmodus (ADR 0067), aus der Führungsgüte p. Über `P_SAUBER` fliegt er die Taktik des
 * besten Laufs, sprintet aber nur mit einem Teil von dessen Sprintzeit (Anteil der Taktik hoch `sprint`), über die
 * Strecke verteilt (`vorlauf`: Anteil, den er vorziehen darf; mit Schrittmacher mehr, um ihn einzuholen), und zittert (`rauschen` px). Darunter sprintet er nicht, schaut weniger
 * voraus und steuert ungenauer (`schwach` px). Ab `thermikAb` (Anteil der Taktik) fliegt er Thermiken an.
 */
export const COACH_PILOT = {
  vorschau: 0.3, rauschen: 12, schwach: 220, thermikAb: 0.4,
  einteilung: { mit: { vorlauf: 0.45, sprint: 0.9 }, ohne: { vorlauf: 0.08, sprint: 1 } } satisfies Readonly<Record<Schrittmacher, unknown>>,
} as const;

/**
 * Gegner-Pilot im Feldrennen (C8, ADR 0042): Sprintzeit `sprintBudget · Führung` (s), Sprint nur über dem
 * Energieanteil `sprintAb`, Zielhöhe `vorschau` Sekunden Reiseflug voraus.
 */
export const GEGNER_PILOT = {
  vorschau: 0.3, sprintBudget: 18, sprintAb: 0.14,
  /**
   * Startaufstellung im Feldrennen: Die Gegner starten abwechselnd über und unter dem eigenen Drachen (der auf der
   * Starthöhe bleibt), je Paar um `startStaffel` (px) weiter außen. Von dort gehen sie über `startAufloesung`
   * (s Reiseflug, vor dem ersten Tor) gleichmäßig in ihre Bahn über.
   */
  startStaffel: 60,
  startAufloesung: 2.5,
  /**
   * Eigene Bahn neben der Ideallinie, von −1 (oben außen) bis 1 (unten außen): Wer außen startet, bleibt außen
   * (`aussen` ist der Startversatz der äußersten Bahn, px). Um `pendeln` schwankt die Bahn über `pendelDauer`
   * (s Reiseflug), so wechseln Nachbarn auch einmal die Plätze.
   */
  bahn: { aussen: 240, pendeln: 0.22, pendelDauer: [7, 13] as readonly [number, number] },
  /**
   * Abstand der äußersten Bahn zur Ideallinie (px): `eng` im Tor bzw. in der brockenfreien Gasse, `weit` dazwischen,
   * `thermik` von der Mitte einer Thermik bzw. eines Sonnensteins. `reserve` (s): So viel früher als nötig steuert ein
   * Gegner das nächste Tor an; `umsicht` (s Reiseflug): So weit voraus muss der Hang für die weite Bahn frei sein.
   */
  abstand: { eng: 55, weit: 170, thermik: 65, reserve: 0.2, umsicht: 1.3 },
  /**
   * Krafteinteilung: Der erste Sprint endet bei einem Energieanteil aus `ersterBis`, der zweite beginnt nach einem
   * Streckenanteil aus `zweiterAb` (oder sobald die Energie wieder voll ist). So überholen sich die Gegner unterwegs.
   */
  einteilung: { ersterBis: [0.15, 0.95] as readonly [number, number], zweiterAb: [0.3, 0.7] as readonly [number, number] },
} as const;

// ---------------------------------------------------------------- Schau

/**
 * Format einer Schau (C10, ADR 0043, Entscheidung Auftraggeber 2026-12-06):
 * - `einzel`: gewöhnliche Ringvorführung vor einem Richter in vier Runden.
 * - `meisterschaft`: Große Kür mit Dreier-Richtergremium (2 Vorrunden, Cut auf die Top 3, danach 2 Kür-Runden im
 *   gemeinsamen Finalring; Vorrunde und Kür zählen zusammen).
 */
export const SCHAU_FORMATE = ['einzel', 'meisterschaft'] as const;
export type Schauformat = (typeof SCHAU_FORMATE)[number];

export interface SchauformatDef {
  readonly name: string;
  readonly richter: number;
  readonly vorrunden: number;
  readonly finalrunden: number;
  readonly finalisten: number;
}

export const SCHAUFORMAT = {
  einzel: { name: 'Ringvorführung', richter: 1, vorrunden: 4, finalrunden: 0, finalisten: 0 },
  meisterschaft: { name: 'Große Kür mit Finalring', richter: 3, vorrunden: 2, finalrunden: 2, finalisten: 3 },
} as const satisfies Readonly<Record<Schauformat, SchauformatDef>>;

/** Ablauf und Wertung der Ringvorführung (Balancing). */
export const SCHAU_ABLAUF = {
  /** Kurzer Halt, bevor der Richter das erste Schild hebt (s). */
  erscheinungVorlauf: 0.6,
  /** So lange spricht der Richter über einen Teil der Erscheinung und hält sein Schild hoch (s). */
  erscheinungJeTeil: 1.6,
  /** So lange zeigt er danach die Summe (s). */
  erscheinungSumme: 2.4,
  vorlauf: 3,
  abschnitte: 4,
  schlaegeJeAbschnitt: 8,
  /** Abstand zweier Schritte bei ruhigem Drachen in s. */
  grundtakt: 0.66,
  kuerzesterTakt: 0.42,
  momentDauer: 4,
  /** Reaktion des Richters nach dem Moment. */
  momentPause: 1,
  /**
   * Danach hält der Richter das Schild mit den Punkten der Runde hoch, und ein Countdown zählt bis zum nächsten Takt
   * (Spieltest 2, Nr. 28: Die Punkte waren kaum zu lesen, während man schon den Takt treffen musste). Ändert nur den
   * Ablauf, nicht die Wertung: In der Pause liegt kein Schritt, ein Druck zählt dort nicht.
   */
  wertungPause: 3,
  /** Ein Druck zählt nur innerhalb dieses Abstands zu einem Schritt (s). */
  fenster: 0.22,
  /** Trefferstufen: höchste Abweichung (s) → Punkte. */
  stufen: [
    { bis: 0.045, punkte: 1, name: 'Perfekt' },
    { bis: 0.09, punkte: 0.75, name: 'Gut' },
    { bis: 0.15, punkte: 0.4, name: 'Knapp' },
    { bis: 0.22, punkte: 0.15, name: 'Ungenau' },
  ],
  /** Abzug je Druck ohne Schritt (verhindert Dauerdrücken). */
  fehltrittAbzug: 0.5,
  gewichtRhythmus: 0.55,
  /**
   * Kalibrierkurve p = q^k: Ziel laut wettbewerbe.md – durchschnittlicher Spieler ≈ 0,5,
   * geübter ≈ 0,8. Mit den simulierten Profilen ergibt k = 1,3 etwa 0,9 / 0,55 / 0,3.
   * Feinabstimmung nach Spieltests.
   */
  kalibrierung: 1.3,
  /** Wert einer Wahl: Stärke × (Grund + Vorliebe + Blickbonus). */
  wahlGrund: 0.3,
  blickBonus: 0.6,
} as const;

/** Profile des simulierten Spielers (Kalibrierung: „mittel“ ≈ durchschnittlicher Spieler). */
export const SCHAU_SPIELER: Readonly<Record<Spielstaerke, { streuung: number; auslassen: number; richtig: number; extra: number }>> = {
  gut: { streuung: 0.035, auslassen: 0.02, richtig: 0.95, extra: 0 },
  mittel: { streuung: 0.08, auslassen: 0.1, richtig: 0.5, extra: 0.04 },
  schwach: { streuung: 0.13, auslassen: 0.25, richtig: 0.2, extra: 0.1 },
};

/**
 * Vorführung von Personal und Assistenzmodus (ADR 0067): Streuung des Takts (s) und Anteil ausgelassener Schritte
 * linear aus dem Können (0–1, die Führungsgüte vor der Kalibrierkurve) als `grund + je · Können`; `bedenkzeit` (s) bis zur Wahl.
 */
export const COACH_SCHAU = {
  streuung: { grund: 0.2, je: -0.18 },
  auslassen: { grund: 0.3, je: -0.35 },
  bedenkzeit: [0.8, 2.3] as readonly [number, number],
} as const;

// ---------------------------------------------------------------- Zielschießen

/** Bühne des Zielschießens in logischen Pixeln. */
export const SCHIESSSTAND_BREITE = 960;
export const SCHIESSSTAND_HOEHE = 540;

export const SCHIESSSTAND = {
  /** Simulationsschritt in s (fest, für Determinismus). */
  dt: 1 / 60,
  /** Horizont und Fluchtpunkt der Bahn (logische Pixel). */
  horizont: 200,
  fluchtX: 640,
  /** Seitliche Ausdehnung der Bahn und Höhe des Bodens vorn (bei Maßstab 1). */
  seitenweite: 330,
  bodenTiefe: 420,
  /** Radius des größten Ziels bei Maßstab 1. */
  zielRadius: 78,
  /** Seitenversatz durch Wind in Zielradien je Windstärke 1 und Entfernung 1 (vor der Abdrift). */
  wind: 2.2,
  /** Abfall hinter der Reichweite in Zielradien je Entfernung 0,1. */
  abfall: 0.8,
  /** Eine leere Ladung trägt diesen Anteil der Reichweite, eine volle die ganze. */
  reichweiteLeer: 0.6,
  /** Atem der Hand: Dauer eines Atemzugs in s bei Tempo 1 und der Rest des Ausschlags im ruhigsten Moment. */
  atem: 2.6,
  atemRest: 0.15,
  /** Ausschlag des Fadenkreuzes am Ende der Haltezeit relativ zum Anfang. */
  haltUnruhe: 1.6,
  /** Fadenkreuz beim Laden mit Tasten: Pixel je Sekunde (Umschalt: fein). */
  tempo: 240,
  tempoFein: 70,
  /** Flugzeit des Odems in s: Grundzeit plus Anteil je Entfernung. */
  flug: [0.35, 0.45] as const,
  /** So lange steht der Einschlag, bevor der Drache zum nächsten Ziel schwenkt (s). */
  trefferZeit: 1.6,
  /** Das erste Ziel ist ein ruhiger Auftakt: so viel mal mehr Zeit. */
  auftakt: 2,
  /** Anteil des Schwenks, in dem das vorige Ziel wegklappt; danach klappt das neue hoch. */
  wegklappen: 0.4,
  /** Höhe des Bogens, den der Odem fliegt (logische Pixel): Grundhöhe plus Anteil je Entfernung. */
  bogen: [60, 90] as const,
  /** Die Punkte des sauberen Bezugsschützen liegen in diesem Anteil der bestmöglichen. */
  sauberAnteil: [0.3, 0.65] as const,
  /** Ein Schießen endet spätestens nach dieser Zeit (s). */
  maxZeit: 300,
} as const;

/**
 * Punkte je Schuss (ADR 0021): Zehn gleich breite Ringe zählen 10 (Mitte) bis 1 (außen), wie auf einer echten
 * Schießscheibe. Ein zersprungener Krug zählt die volle Zahl, ein Krug mit Sprung einen Teil.
 */
export const SCHUSS_PUNKTE = { ringe: 10, zersprungen: 10, sprung: 3 } as const;

/** Gestalt eines Ziels: Scheibe auf dem Bock, Scheibe am hohen Mast oder Tonkrug auf der Bank. */
export type ZielForm = 'scheibe' | 'mast' | 'krug';

/** Wie eine Zielbahn spielt (neben Zahl, Entfernung und Größe der Ziele aus `ZIELBAHNEN`): Gestalt und Zeit je Ziel. */
export interface BahnRegel {
  readonly form: ZielForm;
  /** Sekunden je Ziel, der Schwenk zählt mit. */
  readonly zeitJeZiel: number;
  /** Höhe des Ständers über dem Boden (bei Maßstab 1). */
  readonly staender: number;
}

export const BAHN_REGEL = {
  scheiben: { form: 'scheibe', zeitJeZiel: 9, staender: 70 },
  weite: { form: 'mast', zeitJeZiel: 10, staender: 120 },
  kruege: { form: 'krug', zeitJeZiel: 6.5, staender: 40 },
} as const satisfies Readonly<Record<Zielbahn, BahnRegel>>;

/**
 * Format eines Zielschießens (C10, ADR 0043, Entscheidung Auftraggeber 2026-12-06):
 * - `einzelbahn`: gewöhnliches Zielschießen auf einer Zielbahn.
 * - `meisterschaft`: 3-Etappen-Ausscheidungsschießen (2 Weitziele 8→5, 2 Tonkrüge 5→2, Finale 3 Schüsse abwechselnd auf
 *   die große Meisterschaftsscheibe gegen den sichtbaren Finalgegner + Stechschuss bei Gleichstand).
 */
export const SCHIESS_FORMATE = ['einzelbahn', 'meisterschaft'] as const;
export type Schiessformat = (typeof SCHIESS_FORMATE)[number];

export interface SchiessEtappeDef {
  readonly bahn: Zielbahn;
  readonly ziele: number;
  /** Wie viele Starter nach dieser Etappe weiterkommen (1 = Sieger). */
  readonly weiter: number;
}

export const SCHIESSFORMAT = {
  einzelbahn: { name: 'Einzelbahn', etappen: [] as readonly SchiessEtappeDef[] },
  meisterschaft: {
    name: 'Ausscheidung & Scheibenduell',
    etappen: [
      { bahn: 'weite', ziele: 2, weiter: 5 },
      { bahn: 'kruege', ziele: 2, weiter: 2 },
      { bahn: 'scheiben', ziele: 3, weiter: 1 },
    ] as readonly SchiessEtappeDef[],
  },
} as const satisfies Readonly<Record<Schiessformat, { readonly name: string; readonly etappen: readonly SchiessEtappeDef[] }>>;

/**
 * Entfernung und Größe der großen Meisterschaftsscheibe im Finalduell (C10, ADR 0043). Seitlich steht sie mittig
 * zwischen den beiden Drachen (`meisterScheibe` in `schiessstand.ts`).
 */
export const MEISTER_SCHEIBE = { entfernung: 0.42, groesse: 1.35 } as const;

/**
 * Wie die Ziele eines Zielschießens stehen (C6): `nacheinander` – nur das Ziel, das dran ist, klappt hoch und danach
 * wieder weg (Wettbewerb), je Ziel ein Schuss und eine eigene Zeit; `stehend` – alle Ziele stehen von Anfang an im Bild
 * (Ranken-Probe: große Dornenranken hängen im Torbogen und versperren den Durchgang). Stehende Ziele wählt der Spieler
 * frei (K3, Auftraggeber 2026-12-07): Jedes noch stehende Ziel ist Ziel, gewertet wird das getroffene; ein Fehlschuss
 * lässt es stehen. Es gibt so viele Schüsse wie Ziele, und die Zeit läuft für die ganze Probe.
 */
export type ZielAufstellung = 'nacheinander' | 'stehend';

/**
 * Wo stehende Ziele einer Probe stehen (ADR 0045): `haengend` – im selben Bogen auf verschiedenen Höhen (Ranken im
 * Torbogen, Laternen an Ketten von der Decke); `liegend` – auf dem Boden (Eisstücke im Kraterfirn).
 */
export type ZielStellung = 'haengend' | 'liegend';

/**
 * Stehende Ziele je Stellung: seitliche Lage von links nach rechts (Anteil der Bahnbreite) und wie viel ihrer Zufallslage
 * bleibt, gemeinsame Entfernung und Größe (gleich für alle Stellungen, damit die Proben gleich schwer bleiben), und die
 * Höhe der Mitte über dem Boden (bei Maßstab 1) je Platz von links, reihum.
 */
export const STEHENDE_ZIELE = {
  haengend: { seite: [-1.2, 0.5] as const, zufall: 0.02, entfernung: 0.8, groesse: 2.1, hoehen: [255, 0, 200] as const },
  liegend: { seite: [-1.62, 0.48] as const, zufall: 0.02, entfernung: 0.8, groesse: 2.1, hoehen: [10, 40, 0] as const },
} as const satisfies Readonly<Record<ZielStellung, {
  readonly seite: readonly [number, number]; readonly zufall: number; readonly entfernung: number; readonly groesse: number; readonly hoehen: readonly number[];
}>>;

/** Ab dieser Ladung und bis zu diesem Abstand von der Mitte (Zielradien) zerspringt ein Krug, sonst bekommt er einen Sprung. */
export const KRUG_LADUNG = 0.9;
export const KRUG_BAUCH = 0.4;

// ---------------------------------------------------------------- Schützen (Bezugsläufe, Testmodus)

/** Simulierter Schütze: Bezugsläufe (`ideal`, `sauber`) und Testmodus (Spielstärken). */
export type SchuetzenArt = 'ideal' | 'sauber' | Spielstaerke;

export interface SchuetzenProfil {
  /** Anteil von Wind und Abfall, den der Schütze einrechnet. */
  readonly vorhalt: number;
  /** Fester Zielfehler je Ziel in Zielradien (Streuung). */
  readonly fehler: number;
  /** Loslassen: im ruhigsten Moment (vorausschauend), wenn das Fadenkreuz nah genug ist, oder sofort bei voller Ladung. */
  readonly loslassen: 'bester' | 'ruhig' | 'sofort';
  /** Schwelle für „ruhig“: Ausschlag als Anteil des größten. */
  readonly schwelle: number;
  /** Verzögerung nach der vollen Ladung bzw. dem ruhigen Moment (s). */
  readonly verzoegerung: number;
  /** So lange zielt er nach dem Schwenk, bevor er lädt (s). */
  readonly bedenkzeit: number;
}

export const SCHUETZEN = {
  ideal: { vorhalt: 1, fehler: 0.05, loslassen: 'bester', schwelle: 0, verzoegerung: 0, bedenkzeit: 0.3 },
  gut: { vorhalt: 0.9, fehler: 0.12, loslassen: 'ruhig', schwelle: 0.3, verzoegerung: 0.05, bedenkzeit: 0.9 },
  mittel: { vorhalt: 0.75, fehler: 0.2, loslassen: 'ruhig', schwelle: 0.45, verzoegerung: 0.1, bedenkzeit: 1.4 },
  sauber: { vorhalt: 0, fehler: 0.1, loslassen: 'sofort', schwelle: 1, verzoegerung: 0.1, bedenkzeit: 0.8 },
  schwach: { vorhalt: 0.25, fehler: 0.45, loslassen: 'sofort', schwelle: 1, verzoegerung: 0.3, bedenkzeit: 2 },
} as const satisfies Readonly<Record<SchuetzenArt, SchuetzenProfil>>;

/**
 * Gegner-Schütze der Meisterschaft (C10, ADR 0043): Profilwerte linear aus der Führung f (0–1) als `grund + je · f`;
 * ab `ruhigAb` lässt er im ruhigen Moment los, darunter sofort.
 */
export const GEGNER_SCHUETZE = {
  vorhalt: { grund: 0.25, je: 0.72 },
  fehler: { grund: 0.44, je: -0.36 },
  schwelle: { grund: 0.65, je: -0.35 },
  verzoegerung: { grund: 0.22, je: -0.16 },
  ruhigAb: 0.65,
  bedenkzeit: 0.9,
} as const;

/**
 * Schütze von Personal und Assistenzmodus (ADR 0067): Profilwerte linear aus der Führungsgüte p als `grund + je · p`;
 * unter `P_SAUBER` kommt bis zu `schwach` Zielfehler dazu. Ab `ruhigAb` lässt er im ruhigen Moment los, ab `besterAb`
 * im ruhigsten, darunter sofort.
 */
export const COACH_SCHUETZE = {
  vorhalt: { grund: 0.33, je: 0.67 },
  fehler: { grund: 0.42, je: -0.37 },
  schwelle: { grund: 0.6, je: -0.4 },
  verzoegerung: { grund: 0.2, je: -0.2 },
  schwach: 0.6,
  ruhigAb: 0.45,
  besterAb: 0.95,
  bedenkzeit: 0.9,
} as const;

// ---------------------------------------------------------------- Handhabung (Meistertechniken)

/**
 * Stellwerte der Handhabung im Minispiel, die eine Meistertechnik verändert (ADR 0022). Jeder Wert ist ein Faktor bzw.
 * eine Verschiebung; `KEINE_HANDHABUNG` lässt alles, wie es ist. Dieselben Werte gelten im Spiel, in den Bezugsläufen,
 * für Personal und Assistenzmodus.
 */
export interface Handhabung {
  /** Rennen: Faktor auf das Tempo, mit dem der Windschatten zieht (darüber rückt der Drache an den Schrittmacher heran). */
  readonly sog: number;
  /** Rennen: Faktor auf die Energiekosten des Sprints. */
  readonly sprintKosten: number;
  /** Zielschießen: Faktor auf die Haltezeit der vollen Ladung (die Hand wird dabei auch langsamer unruhig). */
  readonly haltezeit: number;
  /**
   * Schau: Verschiebung der Korridor-Obergrenze (0,03 = +3 Prozentpunkte), wie Bindung und Eigenheiten. Sie wirkt nur
   * über den Einfluss der Technik (`korridorEinfluesse`, `o`), nicht über `Basiswert.handhabung` – sonst zählte sie doppelt.
   */
  readonly korridorO: number;
  /**
   * Kampf: Verschiebung der Kraftkosten je Kommando (−0,5 = ein halber Kraftpunkt weniger), aus den drei dauerhaften
   * Kampftechniken (`KAMPF_TECHNIK`, ADR 0037). Nie unter 0.
   */
  readonly vorstossKosten: number;
  readonly odemKosten: number;
  readonly ausweichenKosten: number;
  /** Kampf: wie oft je Kampf das Ruhige Auge die Absicht des Gegners zeigt (Meistertechnik). */
  readonly ruhigesAuge: number;
}

export const KEINE_HANDHABUNG: Handhabung = {
  sog: 1, sprintKosten: 1, haltezeit: 1, korridorO: 0, vorstossKosten: 0, odemKosten: 0, ausweichenKosten: 0, ruhigesAuge: 0,
};

// ---------------------------------------------------------------- Kampf

/**
 * Kommandos des Bänderkampfs (wettbewerbe.md, Kampf): Jeder Drache trägt drei Bänder; wer einen Gang gewinnt, reißt
 * dem anderen eines ab. Die Reihenfolge ist die der Anzeige.
 */
export const KOMMANDOS = ['vorstoss', 'abwehr', 'ausweichen', 'odem'] as const;
export type Kommando = (typeof KOMMANDOS)[number];

/** Grobes Zeichen einer Ansage: was der Drache mit dem ganzen Körper ankündigt. */
export type Zeichen = 'ducken' | 'luftholen' | 'schweifHeben' | 'zurueckweichen';
/** Feines Zeichen: ein kleines Verraten, das nur sieht, wer genau hinschaut. */
export type FeinesZeichen = 'krallen' | 'nuestern' | 'schweifspitze' | 'schuppen';

/** Attribute, aus denen die Wucht der Kommandos kommt (Ausprägung 0–100). */
export type KampfAttribut = 'staerke' | 'masse' | 'panzerung' | 'wendigkeit' | 'geschwindigkeit' | 'odemKraft' | 'odemReichweite';

export interface KommandoDef {
  readonly name: string;
  /** Kraftpunkte, die das Kommando kostet (vor Techniken). */
  readonly kosten: number;
  /** Woraus seine Wucht kommt: Gewichte der Attribute (Summe 1). */
  readonly attribute: Readonly<Partial<Record<KampfAttribut, number>>>;
  /** Grobes Zeichen, mit dem ein Drache es ankündigt, und das feine, mit dem er es verrät. */
  readonly zeichen: Zeichen;
  readonly fein: FeinesZeichen;
  /** Antwort nach Lehrbuch, wenn der Gegner dieses Kommando ansagt (so spielt der saubere Bezugspilot). */
  readonly lehrbuch: Kommando;
}

/**
 * Die vier Kommandos (vorläufig, abzunehmen). Vorstoß und Odem kosten drei Kraftpunkte, Ausweichen zwei, die Abwehr
 * einen. Die Antwort nach Lehrbuch ist das Kommando, das gegen die Ansage im Vorteil ist (`AUFLOESUNG`).
 */
export const KOMMANDO = {
  vorstoss: { name: 'Vorstoß', kosten: 3, attribute: { staerke: 0.6, masse: 0.4 }, zeichen: 'ducken', fein: 'krallen', lehrbuch: 'ausweichen' },
  abwehr: { name: 'Abwehr', kosten: 1, attribute: { panzerung: 0.75, masse: 0.25 }, zeichen: 'zurueckweichen', fein: 'schuppen', lehrbuch: 'vorstoss' },
  ausweichen: { name: 'Ausweichen', kosten: 2, attribute: { wendigkeit: 0.75, geschwindigkeit: 0.25 }, zeichen: 'schweifHeben', fein: 'schweifspitze', lehrbuch: 'odem' },
  odem: { name: 'Odem', kosten: 3, attribute: { odemKraft: 0.8, odemReichweite: 0.2 }, zeichen: 'luftholen', fein: 'nuestern', lehrbuch: 'abwehr' },
} as const satisfies Readonly<Record<Kommando, KommandoDef>>;

/** Zeichen in Worten (für App und Erklärung). */
export const ZEICHEN = {
  ducken: { name: 'duckt sich' },
  luftholen: { name: 'holt Luft' },
  schweifHeben: { name: 'hebt den Schweif' },
  zurueckweichen: { name: 'weicht zurück' },
} as const satisfies Readonly<Record<Zeichen, { readonly name: string }>>;

export const FEINE_ZEICHEN = {
  krallen: { name: 'die Krallen graben sich in den Sand' },
  nuestern: { name: 'die Nüstern glühen' },
  schweifspitze: { name: 'die Schweifspitze zuckt' },
  schuppen: { name: 'die Schuppen sträuben sich' },
} as const satisfies Readonly<Record<FeinesZeichen, { readonly name: string }>>;

/**
 * Wie ein Gang zwischen zwei Kommandos ausgeht, aus Sicht des ersten (Zeile) gegen das zweite (Spalte):
 * - `ruhe`: Beide warten ab; kein Band fällt, beide schöpfen mehr Kraft (`KAMPF.ruheErholung`).
 * - `vergleich`: Die Werte der beiden Kommandos werden verglichen; wer im Vorteil ist (`vorteil`: `ich`, `er` oder
 *   `keiner`), zählt `KAMPF.vorteil` mal so viel. Wer deutlich mehr hat (`KAMPF.patt`), gewinnt den Gang.
 * `satz` erklärt die Paarung einem Menschen in einem Satz; beide Richtungen tragen denselben Satz.
 */
export type PaarungDef =
  | { readonly art: 'ruhe'; readonly satz: string }
  | { readonly art: 'vergleich'; readonly vorteil: 'ich' | 'er' | 'keiner'; readonly satz: string };

const SATZ = {
  vorstossVorstoss: 'Zwei Vorstöße prallen aufeinander: Die größere Wucht gewinnt.',
  vorstossAbwehr: 'Ein Vorstoß drückt die Abwehr beiseite: Wucht gegen Panzer, der Vorstoß im Vorteil.',
  vorstossAusweichen: 'Wer ausweicht, lässt den Vorstoß ins Leere laufen und schnappt nach dem Band: Wendigkeit gegen Wucht, das Ausweichen im Vorteil.',
  vorstossOdem: 'Einer stürmt, einer speit: Wucht gegen Odem, keiner im Vorteil.',
  abwehrAbwehr: 'Beide gehen in Deckung und warten ab: Kein Band fällt, beide schöpfen Kraft.',
  abwehrAusweichen: 'Einer geht in Deckung, einer umkreist ihn: Wendigkeit gegen Panzer, keiner im Vorteil.',
  abwehrOdem: 'Die Abwehr fängt den Odem mit den Schuppen ab: Panzer gegen Odem, die Abwehr im Vorteil.',
  ausweichenAusweichen: 'Beide umkreisen sich und schnappen nach den Bändern: Der Flinkere gewinnt.',
  ausweichenOdem: 'Der Odem füllt den Ring, Ausweichen hilft nicht: Odem gegen Wendigkeit, der Odem im Vorteil.',
  odemOdem: 'Zwei Flammen treffen sich: Die stärkere Glut gewinnt.',
} as const;

/**
 * Tafel der Auflösung (vorläufig, abzunehmen): ein Kreis. Ausweichen schlägt Vorstoß, Vorstoß schlägt Abwehr, Abwehr
 * schlägt Odem, Odem schlägt Ausweichen; die Gegenüber im Kreis (Vorstoß und Odem, Abwehr und Ausweichen) und gleiche
 * Kommandos vergleichen nur die Werte, zwei Abwehren warten ab. Jedes Kommando ist also gegen genau eines im Vorteil und
 * gegen genau eines im Nachteil; keines ist immer das beste. Die Werte entscheiden immer mit: Ein deutlich stärkerer
 * Drache gewinnt auch aus dem Nachteil (`KAMPF.vorteil`).
 */
export const AUFLOESUNG = {
  vorstoss: {
    vorstoss: { art: 'vergleich', vorteil: 'keiner', satz: SATZ.vorstossVorstoss },
    abwehr: { art: 'vergleich', vorteil: 'ich', satz: SATZ.vorstossAbwehr },
    ausweichen: { art: 'vergleich', vorteil: 'er', satz: SATZ.vorstossAusweichen },
    odem: { art: 'vergleich', vorteil: 'keiner', satz: SATZ.vorstossOdem },
  },
  abwehr: {
    vorstoss: { art: 'vergleich', vorteil: 'er', satz: SATZ.vorstossAbwehr },
    abwehr: { art: 'ruhe', satz: SATZ.abwehrAbwehr },
    ausweichen: { art: 'vergleich', vorteil: 'keiner', satz: SATZ.abwehrAusweichen },
    odem: { art: 'vergleich', vorteil: 'ich', satz: SATZ.abwehrOdem },
  },
  ausweichen: {
    vorstoss: { art: 'vergleich', vorteil: 'ich', satz: SATZ.vorstossAusweichen },
    abwehr: { art: 'vergleich', vorteil: 'keiner', satz: SATZ.abwehrAusweichen },
    ausweichen: { art: 'vergleich', vorteil: 'keiner', satz: SATZ.ausweichenAusweichen },
    odem: { art: 'vergleich', vorteil: 'er', satz: SATZ.ausweichenOdem },
  },
  odem: {
    vorstoss: { art: 'vergleich', vorteil: 'keiner', satz: SATZ.vorstossOdem },
    abwehr: { art: 'vergleich', vorteil: 'er', satz: SATZ.abwehrOdem },
    ausweichen: { art: 'vergleich', vorteil: 'ich', satz: SATZ.ausweichenOdem },
    odem: { art: 'vergleich', vorteil: 'keiner', satz: SATZ.odemOdem },
  },
} as const satisfies Readonly<Record<Kommando, Readonly<Record<Kommando, PaarungDef>>>>;

/**
 * Stellwerte des Bänderkampfs (vorläufig, abzunehmen):
 * - `gaenge`: höchstens so viele Gänge; vorher endet der Kampf, wenn ein Drache alle `baender` verloren hat.
 * - `vorteil`: Faktor auf den Wert dessen, der in der Paarung im Vorteil ist. Aus dem Nachteil gewinnt ein Drache den
 *   Gang nur, wenn sein Wert mehr als `vorteil · patt` mal so groß ist: So viel Wertvorsprung schlägt gute Führung.
 * - `patt`: Ist der größere Wert weniger als so viel mal größer, halten beide stand (kein Band).
 * - `deutlich`: Ab diesem Verhältnis ist ein Gang „klar“ bzw. „überlegen“ gewonnen (Wertungspunkte).
 * - `matt`: Reicht die Kraft nicht für das Kommando, wirkt es nur mit diesem Anteil.
 * - Kraftvorrat = `kraft.grund` + Ausdauer · `kraft.jeAusdauer`; Erholung je Gang = `erholung.grund` + Konstitution ·
 *   `erholung.jeKonstitution`; nach einem Gang, in dem beide abwarten, `ruheErholung` mehr.
 * - `gehorsam`: Je Band Rückstand wirkt ein Kommando um diesen Anteil schwächer, mal (1 − Mut/100).
 * - `aggression`: Vorstoß · (1 + a · (Aggression − 50)/100), Abwehr · (1 − a · (Aggression − 50)/100).
 * - `spreizung`: Wie weit die Wucht der vier Kommandos eines Drachen auseinanderliegt, als Exponent um ihr Mittel
 *   (1 = wie die Attribute, 0 = alle gleich). Liegen die Kommandos eines Drachen weiter auseinander als der Vorteil,
 *   verliert die richtig gelesene Antwort gegen seine Stärke, und Lesen ist wertlos; das Mittel (der Abstand zwischen
 *   den Drachen) bleibt.
 */
export const KAMPF = {
  gaenge: 7,
  baender: 3,
  vorteil: 1.3,
  patt: 1.17,
  deutlich: [1.35, 1.75] as const,
  matt: 0.5,
  kraft: { grund: 5, jeAusdauer: 0.07 },
  erholung: { grund: 1.0, jeKonstitution: 0.01 },
  ruheErholung: 1,
  gehorsam: 0.12,
  aggression: 0.36,
  spreizung: 0.5,
} as const;

/** Anzeigenamen der Kampfarten (ADR 0036). */
export const KAMPFART_NAMEN = {
  baender: 'Bänderkampf',
  ko: 'K.-o.-Kampf',
} as const satisfies Readonly<Record<Kampfart, string>>;

/** Eigenschaften und Kurztext je Kampfart (eine Wahrheit für Kern und Oberfläche, ADR 0036). */
export interface KampfartRegelDef {
  readonly name: string;
  readonly kurz: string;
  readonly mitBaendern: boolean;
}

export const KAMPFART_REGEL = {
  baender: {
    name: KAMPFART_NAMEN.baender,
    kurz: 'Drei Bänder je Drache, höchstens sieben Gänge.',
    mitBaendern: true,
  },
  ko: {
    name: KAMPFART_NAMEN.ko,
    kurz: 'Ohne Bänder und in Echtzeit. Gekämpft wird bis 0 Lebenspunkte.',
    mitBaendern: false,
  },
} as const satisfies Readonly<Record<Kampfart, KampfartRegelDef>>;

/** Kommandos des Echtzeit-Kampfs nach ihrer Rolle: Angriffe brauchen Anlauf, Abwehr wirkt sofort. */
export type Angriffskommando = Extract<Kommando, 'vorstoss' | 'odem'>;
export type Schutzkommando = Exclude<Kommando, Angriffskommando>;

/**
 * Stellwerte des K.-o.-Kampfs in Echtzeit (ADR 0061). Zeiten in
 * Sekunden, je Schritt gerundet; Wertepaare `[grund, je]` des Piloten gelten als `grund + je · Führungsgüte`.
 */
export const KAMPF_ECHTZEIT = {
  /** Lebenspunkte aus Konstitution und Panzerung (etwa 100–130). */
  lp: { grund: 80, jeKonstitution: 0.4, jePanzerung: 0.2 },
  /** Punkte ohne Sieg für angerichteten Schaden und eigene Rest-LP; zusammen unter `KAMPF_PUNKTE.sieg` (`kampfwertung`). */
  wertung: { schadenAnteil: 60, restLpAnteil: 35 },
  schritteJeSekunde: 60,
  /** Danach entscheidet der höhere Anteil der Lebenspunkte. */
  hoechstdauer: 120,
  /** Welche Abwehr zu welchem Angriff passt (dieselben Vorteile wie in `AUFLOESUNG`). */
  konter: { vorstoss: 'ausweichen', odem: 'abwehr' } as const satisfies Readonly<Record<Angriffskommando, Schutzkommando>>,
  /** Anteile der Attribute an den Reflexen. */
  reflexe: { wendigkeit: 0.6, gelassenheit: 0.4 },
  anlauf: { vorstoss: 0.9, odem: 1.1 } as const satisfies Readonly<Record<Angriffskommando, number>>,
  /** Anlauf mal `(Reflexe des Verteidigers / Reflexe des Angreifers) ^ exponent`, in diesen Grenzen. */
  reflexwirkung: { exponent: 0.4, grenzen: [0.7, 1.45] as const },
  halten: { ausweichen: 0.45, abwehr: 0.7 } as const satisfies Readonly<Record<Schutzkommando, number>>,
  /**
   * Nach einer Abwehr, die nichts gekontert hat, geht so lange keine neue. `getaeuscht`: Sie galt einer Finte und der
   * Kämpfer büßt dafür (`EchtzeitKaempfer.buesst`); der Spieler gegen den Computer nicht (Auftraggeber 2026-12-27).
   */
  sperre: { normal: 0.35, getaeuscht: 0.9 },
  /** `gekontert` (Auftraggeber 2026-12-27: etwas länger): Bei gleichen Reflexen sitzt ein Vorstoß, der gleich nach dem Konter beginnt; der langsamere Odem noch nicht. */
  nachlauf: { normal: 0.5, gekontert: 1.15 },
  schaden: { basis: 22, exponent: 0.5, grenzen: [8, 45] as const },
  /** Anteil des Schadens, der trotz passender Abwehr bleibt; `matt`: so viel mal mehr, wenn die Kraft fehlte. */
  rest: { anteil: 0.2, grenzen: [0.08, 0.4] as const, matt: 2 },
  falscheAbwehr: 0.85,
  kosten: { vorstoss: 3, odem: 3, ausweichen: 1.5, abwehr: 1 } as const satisfies Readonly<Record<Kommando, number>>,
  /** Kraft je Sekunde als Anteil von `Kampfwerte.erholung`. */
  nachfuellen: 0.7,
  /**
   * Finte (Auftraggeber 2026-12-27): Der Pilot bricht nach dem Anteil `ab` des Anlaufs ab, der Spieler per Abwehrtaste
   * bis dahin. Danach ist der Angreifer `offen` Sekunden lang ohne Deckung. Kostet weniger Kraft als ein Angriff.
   */
  finte: { ab: 0.55, offen: 0.35, kosten: 1.5 },
  /** Ruhiges Auge: So lange (s) dauern Anläufe des Gegners `faktor` mal so lang, und seine Finten sind zu erkennen. */
  auge: { dauer: 5, faktor: 1.5 },
  /**
   * Mut: Unter diesem Anteil der Lebenspunkte füllt sich die Kraft schneller oder langsamer, je Punkt über oder unter
   * `mitte` gleichmäßig bis `hoechstens` beim Abstand `spanne`.
   */
  aufbaeumen: { unter: 0.3, mitte: 50, spanne: 25, hoechstens: 0.25 },
  pilot: {
    auftakt: 0.6,
    reaktion: { mittel: [0.75, -0.35] as const, streuung: 0.08, min: 0.25 },
    aufmerksam: [0.6, 0.38] as const,
    richtig: [0.62, 0.36] as const,
    /** So kurz vor dem Treffer hebt er frühestens die Abwehr. */
    vorhalt: 0.3,
    /**
     * Voreilig: So oft wehrt er ab, sobald es bis zum Treffer reicht, und fällt damit auf Finten herein; seltener, je
     * größer der Anteil der Finten an den Anläufen des anderen war. `luft`: So viel Haltezeit bleibt beim Treffer übrig.
     */
    voreilig: { anteil: [0.9, -0.5] as const, luft: 0.05 },
    pause: { min: 0.2, spanne: [2.2, -1] as const },
    /** Je höher, desto lieber greift er mit dem an, was er besser kann. */
    vorliebe: 3,
    /** Anteil der Fintenneigung nach Führungsgüte (schwache Gegner finten nicht), mehr, je öfter er gekontert wird. */
    finte: { fuehrung: [-0.4, 2] as const, jeKonter: 1, hoechstens: 0.6 },
    /** Ruhiges Auge, sobald er unter diesen Anteil der Lebenspunkte fällt. */
    augeUnter: 0.6,
  },
} as const;

/** Stufen der Lage im Kampf (App: „Vorstoß: du stark · er mittel“), schwächste zuerst. */
export const KAMPF_STUFEN = ['schwach', 'mittel', 'gut', 'stark'] as const;
export type KampfStufe = (typeof KAMPF_STUFEN)[number];

/**
 * Lage im Kampf (vorläufig, abzunehmen): Die Wucht eines Kommandos, geteilt durch das Mittel aller
 * acht Werte beider Drachen, ergibt die Stufe (`grenzen`: obere Grenzen von schwach, mittel und gut). So zeigt die App,
 * womit der bestmögliche Pilot rechnet, ohne Zahlen und ohne zu verraten, was der Gegner vorhat.
 */
export const KAMPF_LAGE = { grenzen: [0.88, 1.0, 1.12] as const } as const;

/**
 * Einschätzung eines Kampfs vor der Nennung (vorläufig, abzunehmen): Im Kampf zählt vor allem, ob der Drache gegen seinen
 * Losgegner gewinnt (Sieger vor Verlierern). Die Siegquote kommt aus `versuche` Kämpfen, zur Hälfte durchschnittlich
 * (Führung `p[0]`), zur Hälfte aufmerksam geführt (`p[1]`); ab `favorit` Favorit, ab `podium` Podestkandidat, ab
 * `aussenseiter` Außenseiter, darunter chancenlos.
 */
export const KAMPF_AUSSICHT = { versuche: 16, p: [0.5, 0.8] as const, favorit: 0.75, podium: 0.5, aussenseiter: 0.15 } as const;

/**
 * Wertung des Kampfs (vorläufig, abzunehmen): je gewonnenem Gang `band` Punkte für das abgerissene Band und nach der
 * Deutlichkeit `gang` (knapp, klar, überlegen); am Ende je eigenes Band, das noch hängt, `jeEigenesBand`. Ein Sieg zählt
 * `sieg` dazu: So stehen Sieger vor Verlierern, unter ihnen entscheiden die Punkte (`kampfwertung`). Sieger ist, wer mehr
 * Bänder behält; bei gleich vielen, wer mehr Punkte hat; sonst keiner.
 */
export const KAMPF_PUNKTE = {
  band: 2, gang: [1, 2, 3] as const, jeEigenesBand: 1,
  /**
   * Gehört zur gespeicherten Form (Kern-Regel 5): Gespeicherte Ergebnisse tragen den Sieg als diesen Aufschlag. Nur mit
   * einer Migration ändern; muss größer bleiben als alle Punkte eines Kampfs (Test in `kampf.test.ts`).
   */
  sieg: 100,
} as const;

/**
 * Ansage und Finte (vorläufig, abzunehmen). Ehrlich zeigt ein Drache mit `ehrlichFein` auch das feine Zeichen seines
 * Kommandos, mit `fehlalarm` das eines anderen (er ist nervös), sonst keines. Bei einer Finte verrät ihn das feine
 * Zeichen seiner wahren Absicht mit `verrat` (weniger, je gelassener er ist), mit `tarnung` zeigt er das feine Zeichen
 * der Finte (perfekt getarnt), sonst keines. Wie oft er fintet, liegt je Gegner in `finte` (aus dem Seed); wer mit
 * Führung 1 führt, fintet bis zu `finteLesen` mal öfter, wenn der Spieler nach Lehrbuch antwortet (höchstens
 * `finteHoechstens`).
 * Wie der Gegner seine Absicht wählt (je mal seine Führungsgüte): `liestSpieler` – er meidet, was die letzten Kommandos
 * des Spielers schlagen, und sucht, was sie schlägt; `meidetLehrbuch` – Exponent, mit dem er lieber ansagt, was die
 * Lehrbuch-Antwort des Spielerdrachens nicht kontern kann (klein halten: sonst bestraft er richtiges Lesen);
 * `vorliebe` – wie sehr er ansagt, was er am besten kann: Gewicht (Wucht / beste Wucht) hoch `schaerfe` plus `grund`.
 */
export const ANSAGE = {
  ehrlichFein: 0.55,
  fehlalarm: 0.06,
  tarnung: 0.12,
  finte: [0.26, 0.4] as const,
  verrat: { grund: 0.58, jeGelassenheit: -0.006 },
  finteLesen: 0.6,
  finteHoechstens: 0.45,
  liestSpieler: 0.6,
  meidetLehrbuch: 0.8,
  vorliebe: { schaerfe: 2, grund: 0.15 },
} as const;

/**
 * Dauerhafte Kampftechniken (besondere Tage) und die Meistertechnik des Kampfs (ADR 0022, ADR 0037):
 * Rammstoß, Kurzer Atem und Schweiffinte senken die Kraftkosten von Vorstoß, Odem bzw. Ausweichen in jedem Kampf
 * (Liga & K. o.) um einen halben Kraftpunkt; das Ruhige Auge zeigt einmal je Kampf die wahre Absicht des Gegners.
 */
export const KAMPF_TECHNIK = { vorstossKosten: -0.5, odemKosten: -0.5, ausweichenKosten: -0.5, ruhigesAuge: 1 } as const;

// ---------------------------------------------------------------- Gegner und Personal

/**
 * Wie gut Gegner, Personal und Assistenzmodus ein Minispiel bestreiten (ADR 0021): Ihre Führungsgüte p (0–1, aus dem
 * Coach-Skill bzw. 0,5 im Assistenzmodus) ordnet sie zwischen die simulierten Bezugsläufe ihres Drachen ein
 * (Personal und Assistenzmodus im Mittel, ihr Lauf wird ganz simuliert, ADR 0067):
 * p = 0 → `null`, p = `P_SAUBER` → sauberer Lauf ohne Taktik, p = 1 → bestmöglicher Lauf.
 * Gegner bleiben unter `gegnerHoechstens`: Auch Spitzengegner lassen Punkte liegen, die Höchstpunktzahl bleibt dem
 * Spieler vorbehalten.
 */
export const FUEHRUNG = {
  gegnerHoechstens: 0.92,
} as const;

// ---------------------------------------------------------------- Proben in Abenteuern

/**
 * Kulisse einer Probe (design/systeme/abenteuer.md, „Proben, sparsam“): eine kurze Fassung eines vorhandenen
 * Minispiels mit eigener Kulisse. Die App zeichnet die Kulisse; der Kern liefert Aufgabe, Bezug und Schwelle.
 */
export type ProbenKulisse = 'schlucht' | 'kristallspalte' | 'windscharte' | 'nebelschlucht' | 'ranken' | 'eiche' | 'laterne' | 'steinkreis' | 'brandung' | 'hafenausfahrt' | 'firn' | 'gruft';

/**
 * Woran sich eine Zielschieß-Probe misst: am Ergebnis in Punkten (Schwelle aus dem Bezugslauf) oder daran, ob alle Ziele
 * fallen (ADR 0045: Ranken verbrennen, Laternen brennen).
 */
export type ProbenMass = 'ergebnis' | 'ziele';

/**
 * Wertung einer Zielschieß-Probe:
 * - `ergebnis`: Punkte wie im Wettbewerb; `schwellenZuschlag` auf die Führungsgüte des Bezugslaufs, der die Schwelle setzt
 *   (`P_SAUBER` + Zuschlag), macht eine Probe schwerer, ohne die Ziele zu ändern.
 * - `ziele` (ADR 0045, Auftraggeber 2026-12-07): Alle Ziele müssen fallen; ein Ziel fällt bei einem Treffer ab dem
 *   Mindest-Ring (aus der Schwierigkeit, `PROBE.ring`, dazu `ringZuschlag`). Der Drache hat `schuesse` Versuche.
 */
export type SchiessProbenWertung =
  | { readonly mass: 'ergebnis'; readonly schwellenZuschlag: number }
  | { readonly mass: 'ziele'; readonly schuesse: number; readonly ringZuschlag: number };

/** Welches Minispiel eine Probe kürzt und wie: ein Rennen auf den ersten Sekunden, ein Zielschießen mit wenigen Zielen oder ein Kampf. */
export type ProbenAufgabeDef =
  | {
    readonly disziplin: 'rennen'; readonly strecke: Streckenprofil; readonly dauer: number;
    /** Rennklasse der Probe, gleich für jeden Drachen: Im Flug (`RENNKLASSEN[k].flugfaehig`) geht sie nur mit einem
     *  Drachen, der fliegen kann (`probenSperre`, Q1, Auftraggeber 2026-12-08); am Boden läuft jeder, auch ein Flieger
     *  (die Glocke trägt jeder zu Fuß durch die Nebelschlucht, P1). */
    readonly rennklasse: Rennklasse;
    /** Ob Thermik bzw. Sonnensteine auf der Strecke liegen (Q2: die Nebelschlucht ohne). */
    readonly hilfen: Streckenhilfen;
    /** Zuschlag auf die Führungsgüte des Bezugslaufs, der die Schwelle setzt (`P_SAUBER` + Zuschlag), wie beim
     *  Zielschießen (P7). Unter `ASSISTENZ_P − P_SAUBER` bleiben, sonst scheitert ein gleich starker Drache allein immer. */
    readonly schwellenZuschlag: number;
  }
  | {
    readonly disziplin: 'zielschiessen'; readonly zielbahn: Zielbahn; readonly ziele: number;
    /** Proben stellen ihre Ziele stehend auf (freie Zielwahl, ADR 0045): wo, sagt die Stellung. */
    readonly stellung: ZielStellung;
    /** Windstill (drinnen, etwa im Burgkeller) statt des Winds der Jahreszeit. */
    readonly windstill: boolean;
    readonly wertung: SchiessProbenWertung;
  }
  /** Kampf bis zum K. o.; `finte`: wie oft der Gegner täuscht. */
  | { readonly disziplin: 'kampf'; readonly finte: number };

/** Disziplinen, in denen es eine kurze Probe gibt (abgeleitet aus `ProbenAufgabeDef`). */
export type ProbenDisziplin = ProbenAufgabeDef['disziplin'];

/**
 * Kulissen der Proben (vorläufig, abzunehmen): eine Schlucht durchfliegen (die ersten Sekunden des Bergpasses, rund die
 * Hälfte des Sprints; nur mit einem Drachen, der fliegt, Q1; dieselbe Aufgabe in der Klamm, der Kristallspalte und der Windscharte,
 * je Ort eine eigene Kulisse, P2), mit der Glocke zu Fuß durch die Nebelschlucht (Bodenrennen für jeden
 * Drachen auf der Langstrecke: Ausdauer und Stärke tragen die Glocke, P1; im Nebel ohne Sonnensteine, Q2), über die Brandung (Sprint). Renn-Proben haben
 * keine Tore (P1, Muster ADR 0044): Es zählt, ob der Drache in der Zeit durchkommt. Dornenranken hoch am Torbogen
 * bzw. vor der Stammhöhlung der alten Eiche (P3) wegbrennen bzw. die kalten Laternen im Leuchtturm entzünden (je drei Weitziele, dieselbe Aufgabe; K10), drei Eisstücke im Kraterfirn brechen (dieselbe Aufgabe auf dem
 * Boden, ADR 0045; windstill, weil der Odem nur kurz in die geschützte Kratermulde fliegt – Wind käme als zweite
 * Schwierigkeit neben dem Mindest-Ring hinzu; Ring-Zuschlag wie die Ranken, sonst bestünde „mittel“ bei Schwierigkeit 40
 * zu 85 %) und am Steinkreis gegen
 * einen wilden Wyvern bzw. in der Gruft gegen Grauschwinge bestehen (K.-o.-Kampfprobe, ADR 0032, ADR 0036).
 */
/** Eine Schlucht durchfliegen: dieselbe Aufgabe an mehreren Orten, je Ort mit eigener Kulisse (P2). */
const SCHLUCHT_AUFGABE = { disziplin: 'rennen', strecke: 'bergpass', dauer: 14, rennklasse: 'flug', hilfen: 'mit', schwellenZuschlag: 0.19 } as const satisfies ProbenAufgabeDef;

/** Dornenranken wegbrennen: dieselbe Aufgabe vor dem Torbogen im Burgkeller und vor der Stammhöhlung der alten Eiche (P3). */
const RANKEN_AUFGABE = {
  disziplin: 'zielschiessen', zielbahn: 'weite', ziele: 3, stellung: 'haengend', windstill: true, wertung: { mass: 'ziele', schuesse: 4, ringZuschlag: 1 },
} as const satisfies ProbenAufgabeDef;

/** Kurzer Flug übers Wasser: Brandung (Netzdieb) und Hafenausfahrt von Salzhafen (Drachenpost). */
const BRANDUNG_AUFGABE = { disziplin: 'rennen', strecke: 'sprint', dauer: 12, rennklasse: 'flug', hilfen: 'mit', schwellenZuschlag: 0.18 } as const satisfies ProbenAufgabeDef;

export const PROBEN_KULISSEN = {
  schlucht: { name: 'Durch die Schlucht', aufgabe: SCHLUCHT_AUFGABE, versuchsErleichterung: true },
  kristallspalte: { name: 'Durch die Kristallspalte', aufgabe: SCHLUCHT_AUFGABE, versuchsErleichterung: true },
  windscharte: { name: 'Durch die Windscharte', aufgabe: SCHLUCHT_AUFGABE, versuchsErleichterung: true },
  nebelschlucht: { name: 'Durch die Nebelschlucht', aufgabe: { disziplin: 'rennen', strecke: 'langstrecke', dauer: 14, rennklasse: 'boden', hilfen: 'ohne', schwellenZuschlag: 0.165 }, versuchsErleichterung: true },
  ranken: { name: 'Ranken wegbrennen', aufgabe: RANKEN_AUFGABE, versuchsErleichterung: true },
  eiche: { name: 'Die Höhlung freibrennen', aufgabe: RANKEN_AUFGABE, versuchsErleichterung: true },
  laterne: { name: 'Die Laternen entzünden', aufgabe: { disziplin: 'zielschiessen', zielbahn: 'weite', ziele: 3, stellung: 'haengend', windstill: true, wertung: { mass: 'ziele', schuesse: 4, ringZuschlag: 0 } }, versuchsErleichterung: true },
  steinkreis: { name: 'Am Steinkreis bestehen', aufgabe: { disziplin: 'kampf', finte: 0.22 }, versuchsErleichterung: true },
  brandung: { name: 'Über die Brandung', aufgabe: BRANDUNG_AUFGABE, versuchsErleichterung: true },
  hafenausfahrt: { name: 'Dem Kutter nach', aufgabe: BRANDUNG_AUFGABE, versuchsErleichterung: true },
  firn: { name: 'Den Firn schmelzen', aufgabe: { disziplin: 'zielschiessen', zielbahn: 'weite', ziele: 3, stellung: 'liegend', windstill: true, wertung: { mass: 'ziele', schuesse: 4, ringZuschlag: 1 } }, versuchsErleichterung: true },
  gruft: { name: 'Vor dem Fahlen bestehen', aufgabe: { disziplin: 'kampf', finte: 0.28 }, versuchsErleichterung: false },
} as const satisfies Readonly<Record<ProbenKulisse, { readonly name: string; readonly aufgabe: ProbenAufgabeDef; readonly versuchsErleichterung: boolean }>>;

/**
 * Wann eine Probe gelingt (vorläufig, abzunehmen). Die Schwelle ist das Ergebnis eines Bezugsdrachen, dessen Werte alle
 * gleich der Schwierigkeit der Probe sind, bei einem sauberen Lauf (`P_SAUBER`) auf derselben Aufgabe. Ein stärkerer
 * Drache schafft sie also leichter, ein schwächerer braucht gute Führung. Abgewählt („Der Drache schafft es allein“)
 * läuft der Drache mit der Führungsgüte des Assistenzmodus (`ASSISTENZ_P`).
 * - `erleichterungJeVersuch` / `maxErleichterung`: Ein früherer Versuch an dieser Szene senkt die Schwierigkeit
 *   („ihr kennt den Weg jetzt“) gedeckelt bis `maxErleichterung` und nie unter `mindestSchwierigkeit`; bei Kulissen mit
 *   `versuchsErleichterung: false` (Grauschwinge-Finale) gibt es keinen Fehlversuchs-Nachlass.
 * - `leichtAb`: Schafft der Drache allein die Schwelle mit diesem Abstand (Anteil), heißt die Einschätzung „leicht“.
 * - `schrittmacher`: Renn-Proben fliegt der Drache allein, ohne Windschatten (C2, Entscheidung Auftraggeber 2026-12-03).
 * - `ring`: Mindest-Ring der Proben „alle Ziele“ (ADR 0045): `ring` bei Schwierigkeit `bei`, je `schwierigkeitJeRing`
 *   Punkte Schwierigkeit ein Ring mehr bzw. weniger (gerundet), dazu der `ringZuschlag` der Probe, begrenzt auf `min`–`max`.
 *   Gemessen 2026-12-07 (40 Seeds, Drache gleich stark, 4 Schüsse, Schwierigkeit 25/40/55 mit Ranken-Zuschlag):
 *   „mittel“ besteht 73/60/65 %, „gut“ 95–98 %, „schwach“ 5–18 %. Firn (80 Seeds, liegend, gleicher Zuschlag): „mittel“
 *   71/63/69 % (Schwierigkeit 42: 74 %); ohne Zuschlag (wie die Laternen) wären es 79/85/93 %.
 */
export const PROBE = {
  erleichterungJeVersuch: 4,
  maxErleichterung: 4,
  mindestSchwierigkeit: 10,
  leichtAb: 0.08,
  schrittmacher: 'ohne',
  ring: { bei: 40, ring: 5, schwierigkeitJeRing: 15, min: 2, max: 9 },
} as const;

// ---------------------------------------------------------------- Karte lesen

/** Gelände eines Felds auf der Karte („Karte lesen“). */
export type GelaendeId = 'wiese' | 'wald' | 'fels' | 'sand' | 'heide' | 'moos';

/** Name und Ort im Satz („Der Schatz liegt im Sand.“). */
export const GELAENDE = {
  wiese: { name: 'Wiese', ort: 'auf der Wiese' },
  wald: { name: 'Wald', ort: 'im Wald' },
  fels: { name: 'Fels', ort: 'zwischen den Felsen' },
  sand: { name: 'Sand', ort: 'im Sand' },
  heide: { name: 'Heide', ort: 'in der Heide' },
  moos: { name: 'Moos', ort: 'im Moos' },
} as const satisfies Readonly<Record<GelaendeId, { readonly name: string; readonly ort: string }>>;

/** Landmarke auf der Karte; sie steht auf einem Feld, dort wird nicht gegraben. */
export type LandmarkeId =
  | 'eiche' | 'quelle' | 'huette' | 'meiler' | 'wrack' | 'pfahl' | 'felsnadel' | 'turm' | 'brunnen' | 'tor' | 'menhir' | 'kiefer';

/** Name und Fälle für die Hinweise („gleich neben dem Brunnen“, „nördlich des Brunnens“). */
export const LANDMARKEN = {
  eiche: { name: 'Eiche', dativ: 'der alten Eiche', genitiv: 'der alten Eiche' },
  quelle: { name: 'Quelle', dativ: 'der Quelle', genitiv: 'der Quelle' },
  huette: { name: 'Hütte', dativ: 'der Hütte', genitiv: 'der Hütte' },
  meiler: { name: 'Meiler', dativ: 'dem alten Meiler', genitiv: 'des alten Meilers' },
  wrack: { name: 'Wrack', dativ: 'dem Wrack', genitiv: 'des Wracks' },
  pfahl: { name: 'Pfahl', dativ: 'dem Pfahl', genitiv: 'des Pfahls' },
  felsnadel: { name: 'Felsnadel', dativ: 'der Felsnadel', genitiv: 'der Felsnadel' },
  turm: { name: 'Turm', dativ: 'dem Turm', genitiv: 'des Turms' },
  brunnen: { name: 'Brunnen', dativ: 'dem Brunnen', genitiv: 'des Brunnens' },
  tor: { name: 'Tor', dativ: 'dem Tor', genitiv: 'des Tors' },
  menhir: { name: 'Menhir', dativ: 'dem Menhir', genitiv: 'des Menhirs' },
  kiefer: { name: 'Kiefer', dativ: 'der Kiefer', genitiv: 'der Kiefer' },
} as const satisfies Readonly<Record<LandmarkeId, { readonly name: string; readonly dativ: string; readonly genitiv: string }>>;

/** Himmelsrichtung eines Hinweises; Norden ist oben (Zeile 0), Osten rechts. */
export type Himmelsrichtung = 'nord' | 'ost' | 'sued' | 'west';

/** Wort im Hinweis und Richtung auf der Karte (Spalte nach rechts, Zeile nach unten). */
export const HIMMELSRICHTUNGEN = {
  nord: { wort: 'nördlich', spalte: 0, zeile: -1 },
  ost: { wort: 'östlich', spalte: 1, zeile: 0 },
  sued: { wort: 'südlich', spalte: 0, zeile: 1 },
  west: { wort: 'westlich', spalte: -1, zeile: 0 },
} as const satisfies Readonly<Record<Himmelsrichtung, { readonly wort: string; readonly spalte: number; readonly zeile: number }>>;

/** Arten von Hinweisen: auf welchem Gelände, gleich neben einer Landmarke, in einer Himmelsrichtung von ihr. */
export type HinweisArt = 'gelaende' | 'nahe' | 'richtung';

/** Was eine Schatzsuche über ihre Karte festlegt; Lage, Schatz und die Größen der Hinweise erzeugt der Kern je Spiel. */
export interface KartenDef {
  /** Gelände, das auf der Karte vorkommt (mindestens zwei). */
  readonly gelaende: readonly GelaendeId[];
  /** Landmarken auf der Karte (je eine). */
  readonly landmarken: readonly LandmarkeId[];
  /** Arten der Hinweise, in der Reihenfolge der Quellen der Schatzsuche. */
  readonly hinweise: readonly HinweisArt[];
}

/**
 * „Karte lesen“ (vorläufig, abzunehmen): Stellwerte des Minispiels der Schatzsuchen.
 * - `breite`, `hoehe`: Felder der Karte.
 * - `versuche`: so oft probiert der Erzeuger eine Karte, bis die Hinweise die Stelle eindeutig machen (fest je Seed).
 * - `spuernase`: wie viele falsche Stellen der Drache vor dem Graben ausschließt, nach seiner Intelligenz (Wesen,
 *   0–100); die höchste erreichte Stufe gilt.
 * - `ausschlussJeVersuch`: Jeder frühere Versuch schließt eine weitere falsche Stelle aus („ihr kennt den Ort jetzt
 *   besser“). So ist Scheitern nie endgültig und die Zahl der Versuche begrenzt.
 * - `ohneZusatzHoechstens`: Mit den sicheren Hinweisen allein (ohne die zusätzlichen aus Gerüchten) bleiben höchstens so
 *   viele Stellen, mindestens zwei. Mit allen Hinweisen ist die Stelle eindeutig.
 * - `landmarkenAbstand`: Landmarken stehen mindestens so viele Felder voneinander entfernt (Schachbrett-Abstand), damit
 *   „gleich neben“ eindeutig bleibt.
 */
export const KARTE_LESEN = {
  breite: 6,
  hoehe: 5,
  versuche: 400,
  spuernase: [{ ab: 0, felder: 0 }, { ab: 50, felder: 1 }, { ab: 70, felder: 2 }],
  ausschlussJeVersuch: 1,
  ohneZusatzHoechstens: 4,
  landmarkenAbstand: 2,
  /** So viele Geländeflecken (je Fleck ein Gelände, die Felder nehmen den nächsten Fleck). */
  flecken: 5,
} as const;

/** Sperrgründe beim Graben (kurz, design/oberflaeche/texte-und-hilfen.md). */
export const KARTE_LESEN_GRUENDE = {
  ausserhalb: 'Diese Stelle liegt nicht auf der Karte.',
  landmarke: 'Unter einem Wahrzeichen kannst du nicht graben.',
  ausgeschlossen: 'Dort hat die Spürnase nichts gewittert.',
  schonGegraben: 'Hier wurde schon gegraben.',
} as const;
