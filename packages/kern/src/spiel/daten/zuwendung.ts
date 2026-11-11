/**
 * Zuwendung je Jahreszeit (ADR 0013, drachenleben.md): besondere Tage, Techniken, Schauvorbereitung und Brutpflege.
 * Die Schwerpunkte selbst stehen in `daten/drachenleben.ts` (`SCHWERPUNKTE_JE_JAHRESZEIT`, `TAETIGKEITEN`).
 * Startwerte fürs Balancing.
 */
import type { Disziplin, Jahreszeit, Streckenprofil } from '../typen.ts';

/** Besondere Tage je Jahreszeit; nicht genutzte verfallen am Ende der Jahreszeit. */
export const BESONDERE_TAGE = {
  jeJahreszeit: 3,
} as const;

// ---------------------------------------------------------------- Techniken

/**
 * Anwendungsfall einer Technik: Disziplin und – je nach Technik – Streckenprofil, Art der Schauklasse
 * (Artklasse oder offene Klasse) oder Jahreszeit des Festtags (Hallenschau im Winter).
 */
export interface TechnikAnwendung {
  readonly disziplin: Disziplin;
  readonly strecke?: Streckenprofil;
  readonly klasse?: 'art' | 'offen';
  readonly jahreszeit?: Jahreszeit;
}

export interface TechnikDef {
  readonly id: string;
  readonly name: string;
  readonly anwendung: TechnikAnwendung;
  /** Wo sie wirkt, in Worten (z. B. „Rennen auf der Sprintstrecke“). */
  readonly anwendungText: string;
  readonly beschreibung: string;
  /** Sätze für einen Übungstag (Platzhalter wie bei den Ausflügen, siehe `AUSFLUG_PLATZHALTER`); der Reihe nach je Fortschritt. */
  readonly uebung: readonly [string, string, string];
}

/** Je Disziplin drei Techniken (ADR 0013). */
export const TECHNIKEN: Readonly<Record<string, TechnikDef>> = {
  blitzstart: {
    id: 'blitzstart', name: 'Blitzstart', anwendung: { disziplin: 'rennen', strecke: 'sprint' }, anwendungText: 'Rennen auf der Sprintstrecke',
    beschreibung: 'Aus dem Stand mit zwei kräftigen Flügelschlägen auf volle Fahrt.',
    uebung: [
      '{name} übt den Absprung auf der Koppel – noch etwas zu früh, aber mit viel Schwung.',
      '{name} trifft den Moment schon öfter. Die Hühner flattern jedes Mal empört davon.',
      '{name} schnellt auf dein Zeichen in die Luft. Der Blitzstart sitzt!',
    ],
  },
  thermikflug: {
    id: 'thermikflug', name: 'Thermikflug', anwendung: { disziplin: 'rennen', strecke: 'langstrecke' }, anwendungText: 'Rennen auf der Langstrecke',
    beschreibung: 'Warme Aufwinde finden und Kraft sparen.',
    uebung: [
      '{name} kreist über dem Feld und sucht die warme Luft. Noch fällt {er} öfter durch, als {ihm} lieb ist.',
      '{name} findet den ersten Aufwind allein und steigt ohne einen Flügelschlag.',
      '{name} gleitet von Aufwind zu Aufwind, als hätte {er} nie etwas anderes getan.',
    ],
  },
  steilkurve: {
    id: 'steilkurve', name: 'Steilkurve', anwendung: { disziplin: 'rennen', strecke: 'bergpass' }, anwendungText: 'Rennen über den Bergpass',
    beschreibung: 'Eng um Felsnadeln, ohne Fahrt zu verlieren.',
    uebung: [
      '{name} umrundet die alte Eiche – weit, aber sauber.',
      '{name} legt sich schon tief in die Kurve. Ein paar Blätter bleiben auf der Strecke.',
      '{name} zieht so eng um die Eiche, dass dir der Wind die Mütze vom Kopf weht. Die Steilkurve sitzt.',
    ],
  },
  standhaltung: {
    id: 'standhaltung', name: 'Standhaltung', anwendung: { disziplin: 'schau', klasse: 'art' }, anwendungText: 'Schauen in der Artklasse',
    beschreibung: 'Ruhig und gerade stehen, wie es der Standard der Art verlangt.',
    uebung: [
      '{name} soll still stehen. Nach zehn Atemzügen juckt es aber doch am Schwanz.',
      '{name} steht schon eine ganze Weile ruhig, Kopf hoch, Flügel angelegt.',
      '{name} steht wie aus Stein gehauen, bis du lobst. Die Standhaltung sitzt.',
    ],
  },
  fluegelfaecher: {
    id: 'fluegelfaecher', name: 'Flügelfächer', anwendung: { disziplin: 'schau', klasse: 'offen' }, anwendungText: 'Schauen in der offenen Klasse',
    beschreibung: 'Die Flügel langsam und gleichmäßig öffnen, damit die Richter die ganze Zeichnung sehen.',
    uebung: [
      '{name} reißt die Flügel auf wie ein erschrockener Hahn. Das wird noch.',
      '{name} öffnet die Flügel schon ruhiger und hält sie einen Moment.',
      '{name} fächert die Flügel langsam auf, Feder um Feder. Der Flügelfächer sitzt.',
    ],
  },
  hallenauftritt: {
    id: 'hallenauftritt', name: 'Hallenauftritt', anwendung: { disziplin: 'schau', jahreszeit: 'winter' }, anwendungText: 'Schauen im Winter (in der Halle)',
    beschreibung: 'Gelassen bleiben unter Lampen, Echo und dicht gedrängtem Publikum.',
    uebung: [
      'In der Scheune hallt jedes Geräusch. {name} zuckt bei jedem Eimer zusammen.',
      '{name} schaut sich die Laternen schon neugierig an, statt sich zu ducken.',
      '{name} schreitet durch die volle Scheune, als gehöre sie {ihm}. Der Hallenauftritt sitzt.',
    ],
  },
};

export const TECHNIK = {
  /** Übungstage bis zur gelernten Technik (ein Tag bringt ein Drittel des Wegs). */
  tage: 3,
  /** Höchstens so viele Techniken (gelernt oder begonnen) je Drache. */
  maxAktiv: 4,
  /** Eine gelernte Technik hebt den Basiswert in ihrem Anwendungsfall um 2 %. */
  bonus: 0.02,
  /** Erfahrung in der Disziplin je Übungstag (vor der Dämpfung zur Obergrenze). */
  erfahrung: 0.5,
  /** Erschöpfung je Übungstag. */
  erschoepfung: 0.03,
} as const;

// ---------------------------------------------------------------- Schauvorbereitung und Brutpflege

export const SCHAUVORBEREITUNG = {
  /** Glanz und Präsentation: Schau-Basiswert am nächsten Festtag +3 % je Tag. */
  bonusJeTag: 0.02,
  /** Höchstens zwei Tage für denselben Festtag. */
  maxTage: 2,
} as const;

export const BRUTPFLEGE_TAG = {
  /** Ein Tag Brutpflege wirkt wie drei der früheren Tagewerke am Ei (Schlupfchance, Startbindung, Startwerte). */
  einheiten: 3,
  /** Jungtier füttern: Bindung · Faktor (vor Phasenfaktor und Dämpfung) und Entwicklung je Einheit. */
  bindungsFaktor: 2,
} as const;

/** Texte der besonderen Tage (Platzhalter wie bei den Ausflügen, dazu `{mutter}` und `{festtag}`). */
export const TAG_TEXTE = {
  brutpflegeEi: {
    titel: 'Ein Tag am Nest',
    text: 'Du wendest das Ei von {mutter} den ganzen Tag, hältst es warm und lauschst. Einmal glaubst du, ein leises Kratzen zu hören.',
  },
  brutpflegeJungtier: {
    titel: 'Ein Tag mit {name}',
    text: 'Du fütterst {name} den ganzen Tag aus der Hand, trägst {ihn} herum und zeigst {ihm} den Hof. Am Abend schläft {name} auf deinem Schoß ein.',
  },
  schauvorbereitung: {
    titel: 'Schauvorbereitung für {festtag}',
    text: [
      'Ihr übt im Ring: still stehen, Kopf hoch, Flügel zeigen. Danach polierst du die Schuppen von {name}, bis sie glänzen.',
      'Noch ein Tag Feinschliff: Du ölst die Krallen, bürstest die Flügelhaut, und {name} läuft die Runde im Ring schon wie ein alter Hase.',
    ],
  },
  technik: { titel: '{name} übt: {technik}' },
} as const;

/** Anzeigenamen der Disziplinen in Zuwendungstexten („Training Rennen“, „Erfahrung Schau“). */
export const DISZIPLIN_NAMEN: Readonly<Record<Disziplin, string>> = { schau: 'Schau', rennen: 'Rennen' };
