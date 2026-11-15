/**
 * Zuwendung je Jahreszeit (ADR 0013, drachenleben.md): besondere Tage, Techniken, Schauvorbereitung und Brutpflege.
 * Die Schwerpunkte selbst stehen in `daten/drachenleben.ts` (`SCHWERPUNKTE_JE_JAHRESZEIT`, `TAETIGKEITEN`).
 * Startwerte fürs Balancing.
 */
import type { Disziplin, Rennklasse, Jahreszeit, Streckenprofil, Zielbahn } from '../typen.ts';

/** Besondere Tage je Jahreszeit; nicht genutzte verfallen am Ende der Jahreszeit. */
export const BESONDERE_TAGE = {
  jeJahreszeit: 3,
} as const;

// ---------------------------------------------------------------- Techniken

/**
 * Anwendungsfall einer Technik: Disziplin und – je nach Technik – Streckenprofil und Rennklasse (Flug- oder
 * Bodenrennen), Art der Schauklasse (Artklasse oder offene Klasse), Zielbahn des Zielschießens oder Jahreszeit des
 * Festtags (Hallenschau im Winter).
 */
export interface TechnikAnwendung {
  readonly disziplin: Disziplin;
  readonly strecke?: Streckenprofil;
  readonly zielbahn?: Zielbahn;
  /** Nur in dieser Rennklasse; lernen kann sie nur, wer dort startet. */
  readonly rennklasse?: Rennklasse;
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

/** Je Schau, Rennklasse und Zielschießen drei Techniken (ADR 0013, Bodenrennen ADR 0017, Zielschießen ADR 0018). */
export const TECHNIKEN: Readonly<Record<string, TechnikDef>> = {
  blitzstart: {
    id: 'blitzstart', name: 'Blitzstart', anwendung: { disziplin: 'rennen', strecke: 'sprint', rennklasse: 'flug' }, anwendungText: 'Flugrennen auf der Sprintstrecke',
    beschreibung: 'Mit zwei kräftigen Flügelschlägen aus dem Stand auf volle Fahrt.',
    uebung: [
      '{name} übt den Absprung auf der Koppel. Noch etwas zu früh, aber mit viel Schwung.',
      '{name} trifft den Moment schon öfter. Die Hühner flattern jedes Mal empört davon.',
      '{name} schnellt auf dein Zeichen in die Luft. Der Blitzstart sitzt!',
    ],
  },
  thermikflug: {
    id: 'thermikflug', name: 'Thermikflug', anwendung: { disziplin: 'rennen', strecke: 'langstrecke', rennklasse: 'flug' }, anwendungText: 'Flugrennen auf der Langstrecke',
    beschreibung: 'Warme Aufwinde finden und so Kraft sparen.',
    uebung: [
      '{name} kreist über dem Feld und sucht die warme Luft. Noch fällt {er} öfter durch, als {ihm} lieb ist.',
      '{name} findet den ersten Aufwind allein und steigt ohne einen Flügelschlag.',
      '{name} gleitet von Aufwind zu Aufwind, als hätte {er} nie etwas anderes getan.',
    ],
  },
  steilkurve: {
    id: 'steilkurve', name: 'Steilkurve', anwendung: { disziplin: 'rennen', strecke: 'bergpass', rennklasse: 'flug' }, anwendungText: 'Flugrennen über den Bergpass',
    beschreibung: 'Eng um Felsnadeln, ohne Fahrt zu verlieren.',
    uebung: [
      '{name} umrundet die alte Eiche. Weit, aber sauber.',
      '{name} legt sich schon tief in die Kurve. Ein paar Blätter bleiben auf der Strecke.',
      '{name} zieht so eng um die Eiche, dass dir die Mütze davonfliegt. Die Steilkurve sitzt.',
    ],
  },
  standhaltung: {
    id: 'standhaltung', name: 'Standhaltung', anwendung: { disziplin: 'schau', klasse: 'art' }, anwendungText: 'Schauen in der Artklasse',
    beschreibung: 'Ruhig und gerade stehen, wie es der Standard verlangt.',
    uebung: [
      '{name} soll still stehen. Nach zehn Atemzügen juckt es aber doch am Schwanz.',
      '{name} steht schon eine ganze Weile ruhig, Kopf hoch, Flügel angelegt.',
      '{name} steht wie aus Stein gehauen, bis du lobst. Die Standhaltung sitzt.',
    ],
  },
  fluegelfaecher: {
    id: 'fluegelfaecher', name: 'Flügelfächer', anwendung: { disziplin: 'schau', klasse: 'offen' }, anwendungText: 'Schauen in der offenen Klasse',
    beschreibung: 'Die Flügel langsam öffnen, damit die Richter die ganze Zeichnung sehen.',
    uebung: [
      '{name} reißt die Flügel auf wie ein erschrockener Hahn. Das wird noch.',
      '{name} öffnet die Flügel schon ruhiger und hält sie einen Moment.',
      '{name} fächert die Flügel langsam auf, Feder um Feder. Der Flügelfächer sitzt.',
    ],
  },
  hallenauftritt: {
    id: 'hallenauftritt', name: 'Hallenauftritt', anwendung: { disziplin: 'schau', jahreszeit: 'winter' }, anwendungText: 'Hallenschauen im Winter',
    beschreibung: 'Gelassen bleiben bei Lampen, Echo und vielen Zuschauern.',
    uebung: [
      'In der Scheune hallt jedes Geräusch. {name} zuckt bei jedem Eimer zusammen.',
      '{name} schaut sich die Laternen schon neugierig an, statt sich zu ducken.',
      '{name} schreitet durch die volle Scheune, als gehöre sie {ihm}. Der Hallenauftritt sitzt.',
    ],
  },
  schnellstoss: {
    id: 'schnellstoss', name: 'Schnellstoß', anwendung: { disziplin: 'rennen', strecke: 'sprint', rennklasse: 'boden' }, anwendungText: 'Bodenrennen auf der Sprintstrecke',
    beschreibung: 'Den Leib wie eine Feder spannen und auf das Zeichen vorschnellen.',
    uebung: [
      '{name} spannt sich auf der Koppel zusammen und schnellt los. Meist zu früh, aber mit Kraft.',
      '{name} wartet schon auf dein Zeichen. Die Gänse machen {ihm} respektvoll Platz.',
      '{name} schießt auf dein Zeichen über die Wiese wie ein losgelassenes Seil. Der Schnellstoß sitzt.',
    ],
  },
  gleichschritt: {
    id: 'gleichschritt', name: 'Gleichschritt', anwendung: { disziplin: 'rennen', strecke: 'langstrecke', rennklasse: 'boden' }, anwendungText: 'Bodenrennen auf der Langstrecke',
    beschreibung: 'Im eigenen Takt bleiben und die Kraft über den ganzen Weg einteilen.',
    uebung: [
      '{name} läuft die Hofmauer entlang, mal schnell, mal langsam. Der Takt fehlt noch.',
      '{name} findet einen ruhigen Takt und hält ihn eine ganze Runde.',
      '{name} zieht Runde um Runde gleichmäßig dahin und atmet kaum schneller. Der Gleichschritt sitzt.',
    ],
  },
  geroellgang: {
    id: 'geroellgang', name: 'Geröllgang', anwendung: { disziplin: 'rennen', strecke: 'bergpass', rennklasse: 'boden' }, anwendungText: 'Bodenrennen über den Bergpass',
    beschreibung: 'Sicher über loses Gestein, ohne abzurutschen.',
    uebung: [
      '{name} kriecht über den Steinhaufen hinter der Scheune. Ein paar Brocken rollen mit.',
      '{name} setzt die Füße schon mit Bedacht und hält sich gut am Hang.',
      '{name} gleitet über das Geröll, als wäre es eine Wiese. Der Geröllgang sitzt.',
    ],
  },
  atemruhe: {
    id: 'atemruhe', name: 'Atemruhe', anwendung: { disziplin: 'zielschiessen', zielbahn: 'scheiben' }, anwendungText: 'Zielschießen auf Scheiben',
    beschreibung: 'Vor dem Schuss ausatmen und ganz still werden.',
    uebung: [
      '{name} zielt auf die Scheibe am Zaun. Kurz vor dem Schuss zuckt der Schwanz, und der Odem geht daneben.',
      '{name} atmet aus, bevor {er} zielt. Die Scheibe bekommt schon einen Brandfleck am Rand.',
      '{name} wird ganz still, atmet aus und trifft die Mitte. Die Atemruhe sitzt.',
    ],
  },
  hoherBogen: {
    id: 'hoherBogen', name: 'Hoher Bogen', anwendung: { disziplin: 'zielschiessen', zielbahn: 'weite' }, anwendungText: 'Zielschießen auf Weitziele',
    beschreibung: 'Den Odem schräg nach oben schicken, damit er weiter trägt.',
    uebung: [
      '{name} schickt den Odem steil in die Luft. Die Krähen schimpfen, das Ziel bleibt heil.',
      '{name} findet den richtigen Winkel immer öfter. Der Odem landet kurz vor dem Pfahl.',
      '{name} schickt den Odem in einem weiten Bogen bis zum Pfahl am Feldrand. Der Hohe Bogen sitzt.',
    ],
  },
  volleLadung: {
    id: 'volleLadung', name: 'Volle Ladung', anwendung: { disziplin: 'zielschiessen', zielbahn: 'kruege' }, anwendungText: 'Zielschießen auf Tonkrüge',
    beschreibung: 'Den Odem bis zum Letzten aufladen und auf einmal loslassen.',
    uebung: [
      '{name} lädt den Odem auf und hustet ihn zu früh heraus. Der Krug wackelt nur.',
      '{name} hält die Ladung schon länger. Der Krug bekommt einen Sprung.',
      '{name} lädt bis zum Letzten auf und lässt los. Der Krug zerspringt in hundert Scherben. Die volle Ladung sitzt.',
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
    text: 'Du wendest das Ei von {mutter}, hältst es warm und lauschst. Einmal glaubst du, ein leises Kratzen zu hören.',
  },
  brutpflegeJungtier: {
    titel: 'Ein Tag mit {name}',
    text: 'Du fütterst {name} aus der Hand und zeigst {ihm} den ganzen Hof. Am Abend schläft {er} auf deinem Schoß ein.',
  },
  schauvorbereitung: {
    titel: 'Schauvorbereitung für {festtag}',
    text: [
      'Ihr übt im Ring: still stehen, Kopf hoch, Flügel zeigen. Danach polierst du die Schuppen von {name}, bis sie glänzen.',
      'Noch ein Tag Feinschliff: Du ölst die Krallen und bürstest die Flügelhaut. {name} läuft im Ring schon wie ein alter Hase.',
    ],
  },
  technik: { titel: '{name} übt: {technik}' },
} as const;
