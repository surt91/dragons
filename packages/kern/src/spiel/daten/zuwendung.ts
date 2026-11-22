/**
 * Zuwendung je Jahreszeit (ADR 0013, drachenleben.md): besondere Tage, Techniken, Schauvorbereitung und Brutpflege.
 * Die Schwerpunkte selbst stehen in `daten/drachenleben.ts` (`SCHWERPUNKTE_JE_JAHRESZEIT`, `TAETIGKEITEN`).
 * Startwerte fürs Balancing.
 */
import type { Disziplin, Rennklasse, Jahreszeit, Ringregel, Streckenprofil, Zielbahn } from '../typen.ts';
import { type Handhabung, KAMPF_TECHNIK } from './minispiele.ts';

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
  /** Kampf: nur unter dieser Ringregel. */
  readonly ringregel?: Ringregel;
  /** Nur in dieser Rennklasse; lernen kann sie nur, wer dort startet. */
  readonly rennklasse?: Rennklasse;
  readonly klasse?: 'art' | 'offen';
  readonly jahreszeit?: Jahreszeit;
}

/**
 * Wie eine Technik gelernt wird (ADR 0022):
 * - `uebung`: an besonderen Tagen („Technik üben“), `TECHNIK.tage` Tage, mit einem Mentor weniger.
 * - `lehrauftrag`: Meistertechnik; ein Coach der Disziplin lehrt sie nebenher (`LEHRAUFTRAG`), sobald die Anlage der
 *   Disziplin mindestens `anlagenstufe` hat.
 */
export type TechnikLernweg =
  | {
    readonly weg: 'uebung';
    /** Sätze für einen Übungstag (Platzhalter wie bei den Ausflügen, siehe `AUSFLUG_PLATZHALTER`); der Reihe nach je Fortschritt. */
    readonly uebung: readonly [string, string, string];
  }
  | {
    readonly weg: 'lehrauftrag';
    readonly anlagenstufe: number;
    /** Satz, wenn der Drache die Technik beherrscht (Platzhalter wie bei den Ausflügen, dazu `{coach}`). */
    readonly gelernt: string;
  };

/**
 * Was eine gelernte Technik in ihrem Anwendungsfall bewirkt:
 * - `basiswert`: hebt den Basiswert um `TECHNIK.bonus` (die zwölf Techniken der besonderen Tage, ADR 0013).
 * - `handhabung`: ändert einen sichtbaren Stellwert der Handhabung im Minispiel (Meistertechniken, ADR 0022).
 */
export type TechnikWirkungDef =
  | { readonly art: 'basiswert' }
  | {
    readonly art: 'handhabung';
    readonly handhabung: Partial<Handhabung>;
    /** Was man im Minispiel merkt, kurz (z. B. „Ein Schnellstoß kostet weniger Kraft.“). */
    readonly text: string;
  };

export interface TechnikDef {
  readonly id: string;
  readonly name: string;
  readonly anwendung: TechnikAnwendung;
  /** Wo sie wirkt, in Worten (z. B. „Rennen auf der Sprintstrecke“). */
  readonly anwendungText: string;
  readonly beschreibung: string;
  readonly lernweg: TechnikLernweg;
  readonly wirkung: TechnikWirkungDef;
}

/** Übungstechnik: an besonderen Tagen gelernt, +`TECHNIK.bonus` auf den Basiswert. */
function geuebt(def: Omit<TechnikDef, 'lernweg' | 'wirkung'>, uebung: readonly [string, string, string]): TechnikDef {
  return { ...def, lernweg: { weg: 'uebung', uebung }, wirkung: { art: 'basiswert' } };
}

/**
 * Übungstechnik des Kampfs: an besonderen Tagen gelernt wie die übrigen, wirkt aber auf die Handhabung (ADR 0022: der
 * Kampf hat keinen Basiswert, der sich heben ließe; man sieht die Wirkung an den Kraftkosten).
 */
function kampfGeuebt(
  def: Omit<TechnikDef, 'lernweg' | 'wirkung'>, uebung: readonly [string, string, string], handhabung: Partial<Handhabung>, text: string,
): TechnikDef {
  return { ...def, lernweg: { weg: 'uebung', uebung }, wirkung: { art: 'handhabung', handhabung, text } };
}

/**
 * Wirkung der Meistertechniken auf die Handhabung (ADR 0022). Vorläufig, abzunehmen im Spieltest: spürbar, aber kein
 * Muss (Langzeit-Probe in `design/balancing.md`).
 */
export const MEISTERTECHNIK = {
  /** Flugrennen: Der Windschatten zieht so viel schneller als der Schrittmacher; der Drache rückt dicht an ihn heran. */
  sog: 1.08,
  /** Bodenrennen: Ein Schnellstoß kostet nur diesen Anteil der Energie. */
  sprintKosten: 0.8,
  /** Zielschießen: Die volle Ladung hält so viel länger, die Hand wird dabei langsamer unruhig. */
  haltezeit: 1.6,
  /** Schau: Die Korridor-Obergrenze steigt um so viele Prozentpunkte (eine gute Vorführung bringt mehr). */
  korridorO: 0.025,
  /** Anlagenstufe, ab der ein Coach die Meistertechnik lehrt. */
  anlagenstufe: 2,
} as const;

/**
 * Lehrauftrag (ADR 0022): Ein Coach lehrt einem Drachen nebenher eine Meistertechnik, ohne besondere Tage. Er lehrt
 * einen Drachen zur Zeit. Vorläufig, abzunehmen.
 */
export const LEHRAUFTRAG = {
  /** Wochen bis zur gelernten Technik: eine Jahreszeit. */
  wochen: 6,
} as const;

/**
 * Je Schau, Rennklasse und Zielschießen drei Übungstechniken (ADR 0013, Bodenrennen ADR 0017, Zielschießen ADR 0018)
 * und je eine Meistertechnik, die auf jeder Strecke bzw. Bahn der Disziplin gilt (ADR 0022). Im Kampf je Ringregel eine
 * Übungstechnik und eine Meistertechnik (vorläufig, abzunehmen); alle vier wirken auf die Handhabung (`KAMPF_TECHNIK`).
 */
export const TECHNIKEN: Readonly<Record<string, TechnikDef>> = {
  blitzstart: geuebt({
    id: 'blitzstart', name: 'Blitzstart', anwendung: { disziplin: 'rennen', strecke: 'sprint', rennklasse: 'flug' }, anwendungText: 'Flugrennen auf der Sprintstrecke',
    beschreibung: 'Mit zwei kräftigen Flügelschlägen aus dem Stand auf volle Fahrt.',
  }, [
    '{name} übt den Absprung auf der Koppel. Noch etwas zu früh, aber mit viel Schwung.',
    '{name} trifft den Moment schon öfter. Die Hühner flattern jedes Mal empört davon.',
    '{name} schnellt auf dein Zeichen in die Luft. Der Blitzstart sitzt!',
  ]),
  thermikflug: geuebt({
    id: 'thermikflug', name: 'Thermikflug', anwendung: { disziplin: 'rennen', strecke: 'langstrecke', rennklasse: 'flug' }, anwendungText: 'Flugrennen auf der Langstrecke',
    beschreibung: 'Warme Aufwinde finden und so Kraft sparen.',
  }, [
    '{name} kreist über dem Feld und sucht die warme Luft. Noch fällt {er} öfter durch, als {ihm} lieb ist.',
    '{name} findet den ersten Aufwind allein und steigt ohne einen Flügelschlag.',
    '{name} gleitet von Aufwind zu Aufwind, als hätte {er} nie etwas anderes getan.',
  ]),
  steilkurve: geuebt({
    id: 'steilkurve', name: 'Steilkurve', anwendung: { disziplin: 'rennen', strecke: 'bergpass', rennklasse: 'flug' }, anwendungText: 'Flugrennen über den Bergpass',
    beschreibung: 'Eng um Felsnadeln, ohne Fahrt zu verlieren.',
  }, [
    '{name} umrundet die alte Eiche. Weit, aber sauber.',
    '{name} legt sich schon tief in die Kurve. Ein paar Blätter bleiben auf der Strecke.',
    '{name} zieht so eng um die Eiche, dass dir die Mütze davonfliegt. Die Steilkurve sitzt.',
  ]),
  standhaltung: geuebt({
    id: 'standhaltung', name: 'Standhaltung', anwendung: { disziplin: 'schau', klasse: 'art' }, anwendungText: 'Schauen in der Artklasse',
    beschreibung: 'Ruhig und gerade stehen, wie es der Standard verlangt.',
  }, [
    '{name} soll still stehen. Nach zehn Atemzügen juckt es aber doch am Schwanz.',
    '{name} steht schon eine ganze Weile ruhig, Kopf hoch, Flügel angelegt.',
    '{name} steht wie aus Stein gehauen, bis du lobst. Die Standhaltung sitzt.',
  ]),
  fluegelfaecher: geuebt({
    id: 'fluegelfaecher', name: 'Flügelfächer', anwendung: { disziplin: 'schau', klasse: 'offen' }, anwendungText: 'Schauen in der offenen Klasse',
    beschreibung: 'Die Flügel langsam öffnen, damit die Richter die ganze Zeichnung sehen.',
  }, [
    '{name} reißt die Flügel auf wie ein erschrockener Hahn. Das wird noch.',
    '{name} öffnet die Flügel schon ruhiger und hält sie einen Moment.',
    '{name} fächert die Flügel langsam auf, Feder um Feder. Der Flügelfächer sitzt.',
  ]),
  hallenauftritt: geuebt({
    id: 'hallenauftritt', name: 'Hallenauftritt', anwendung: { disziplin: 'schau', jahreszeit: 'winter' }, anwendungText: 'Hallenschauen im Winter',
    beschreibung: 'Gelassen bleiben bei Lampen, Echo und vielen Zuschauern.',
  }, [
    'In der Scheune hallt jedes Geräusch. {name} zuckt bei jedem Eimer zusammen.',
    '{name} schaut sich die Laternen schon neugierig an, statt sich zu ducken.',
    '{name} schreitet durch die volle Scheune, als gehöre sie {ihm}. Der Hallenauftritt sitzt.',
  ]),
  schnellstoss: geuebt({
    id: 'schnellstoss', name: 'Schnellstoß', anwendung: { disziplin: 'rennen', strecke: 'sprint', rennklasse: 'boden' }, anwendungText: 'Bodenrennen auf der Sprintstrecke',
    beschreibung: 'Den Leib wie eine Feder spannen und auf das Zeichen vorschnellen.',
  }, [
    '{name} spannt sich auf der Koppel zusammen und schnellt los. Meist zu früh, aber mit Kraft.',
    '{name} wartet schon auf dein Zeichen. Die Gänse machen {ihm} respektvoll Platz.',
    '{name} schießt auf dein Zeichen über die Wiese wie ein losgelassenes Seil. Der Schnellstoß sitzt.',
  ]),
  gleichschritt: geuebt({
    id: 'gleichschritt', name: 'Gleichschritt', anwendung: { disziplin: 'rennen', strecke: 'langstrecke', rennklasse: 'boden' }, anwendungText: 'Bodenrennen auf der Langstrecke',
    beschreibung: 'Im eigenen Takt bleiben und die Kraft über den ganzen Weg einteilen.',
  }, [
    '{name} läuft die Hofmauer entlang, mal schnell, mal langsam. Der Takt fehlt noch.',
    '{name} findet einen ruhigen Takt und hält ihn eine ganze Runde.',
    '{name} zieht Runde um Runde gleichmäßig dahin und atmet kaum schneller. Der Gleichschritt sitzt.',
  ]),
  geroellgang: geuebt({
    id: 'geroellgang', name: 'Geröllgang', anwendung: { disziplin: 'rennen', strecke: 'bergpass', rennklasse: 'boden' }, anwendungText: 'Bodenrennen über den Bergpass',
    beschreibung: 'Sicher über loses Gestein, ohne abzurutschen.',
  }, [
    '{name} kriecht über den Steinhaufen hinter der Scheune. Ein paar Brocken rollen mit.',
    '{name} setzt die Füße schon mit Bedacht und hält sich gut am Hang.',
    '{name} gleitet über das Geröll, als wäre es eine Wiese. Der Geröllgang sitzt.',
  ]),
  atemruhe: geuebt({
    id: 'atemruhe', name: 'Atemruhe', anwendung: { disziplin: 'zielschiessen', zielbahn: 'scheiben' }, anwendungText: 'Zielschießen auf Scheiben',
    beschreibung: 'Vor dem Schuss ausatmen und ganz still werden.',
  }, [
    '{name} zielt auf die Scheibe am Zaun. Kurz vor dem Schuss zuckt der Schwanz, und der Odem geht daneben.',
    '{name} atmet aus, bevor {er} zielt. Die Scheibe bekommt schon einen Brandfleck am Rand.',
    '{name} wird ganz still, atmet aus und trifft die Mitte. Die Atemruhe sitzt.',
  ]),
  hoherBogen: geuebt({
    id: 'hoherBogen', name: 'Hoher Bogen', anwendung: { disziplin: 'zielschiessen', zielbahn: 'weite' }, anwendungText: 'Zielschießen auf Weitziele',
    beschreibung: 'Den Odem schräg nach oben schicken, damit er weiter trägt.',
  }, [
    '{name} schickt den Odem steil in die Luft. Die Krähen schimpfen, das Ziel bleibt heil.',
    '{name} findet den richtigen Winkel immer öfter. Der Odem landet kurz vor dem Pfahl.',
    '{name} schickt den Odem in einem weiten Bogen bis zum Pfahl am Feldrand. Der Hohe Bogen sitzt.',
  ]),
  volleLadung: geuebt({
    id: 'volleLadung', name: 'Volle Ladung', anwendung: { disziplin: 'zielschiessen', zielbahn: 'kruege' }, anwendungText: 'Zielschießen auf Tonkrüge',
    beschreibung: 'Den Odem bis zum Letzten aufladen und auf einmal loslassen.',
  }, [
    '{name} lädt den Odem auf und hustet ihn zu früh heraus. Der Krug wackelt nur.',
    '{name} hält die Ladung schon länger. Der Krug bekommt einen Sprung.',
    '{name} lädt bis zum Letzten auf und lässt los. Der Krug zerspringt in hundert Scherben. Die volle Ladung sitzt.',
  ]),
  rammstoss: kampfGeuebt({
    id: 'rammstoss', name: 'Rammstoß', anwendung: { disziplin: 'kampf', ringregel: 'draengen' }, anwendungText: 'Kämpfen nach der Regel Drängen',
    beschreibung: 'Tief ansetzen und mit der Schulter schieben statt mit dem ganzen Leib.',
  }, [
    '{name} stemmt sich gegen den Strohballen. Er wackelt, aber {name} pustet schon nach dem dritten Stoß.',
    '{name} setzt tiefer an und schiebt den Ballen bis an den Zaun, ohne außer Atem zu kommen.',
    '{name} rammt den Ballen mit der Schulter quer über den Platz und schnaubt nur einmal. Der Rammstoß sitzt.',
  ], { vorstossKosten: KAMPF_TECHNIK.vorstossKosten }, 'Ein Vorstoß kostet einen Kraftpunkt weniger.'),
  kurzerAtem: kampfGeuebt({
    id: 'kurzerAtem', name: 'Kurzer Atem', anwendung: { disziplin: 'kampf', ringregel: 'flammengang' }, anwendungText: 'Kämpfen im Flammengang',
    beschreibung: 'Den Odem in einem kurzen, harten Stoß speien statt in einem langen Strahl.',
  }, [
    '{name} speit einen langen Strahl auf die Steinplatte und ist danach ganz heiser.',
    '{name} bricht den Strahl schon kürzer ab. Die Platte glüht trotzdem.',
    '{name} speit einen kurzen, heißen Stoß, und die Platte springt. Der Kurze Atem sitzt.',
  ], { odemKosten: KAMPF_TECHNIK.odemKosten }, 'Ein Odem kostet einen Kraftpunkt weniger.'),
  schweiffinte: kampfGeuebt({
    id: 'schweiffinte', name: 'Schweiffinte', anwendung: { disziplin: 'kampf', ringregel: 'baenderjagd' }, anwendungText: 'Kämpfen in der Bänderjagd',
    beschreibung: 'Mit dem Schweif nach links zeigen und nach rechts wegtauchen.',
  }, [
    '{name} soll dem Besen ausweichen und stolpert über den eigenen Schweif.',
    '{name} tänzelt schon zur Seite, bevor der Besen kommt. Nur der Schweif wird noch erwischt.',
    '{name} zeigt mit dem Schweif links, taucht rechts weg und schnappt sich das Band am Besen. Die Schweiffinte sitzt.',
  ], { ausweichenKosten: KAMPF_TECHNIK.ausweichenKosten }, 'Ausweichen kostet einen Kraftpunkt weniger.'),
  // ---- Meistertechniken (ADR 0022): ein Coach lehrt sie an der Anlage der Stufe 2; sie wirken auf die Handhabung.
  grosserAuftritt: {
    id: 'grosserAuftritt', name: 'Großer Auftritt', anwendung: { disziplin: 'schau' }, anwendungText: 'jeder Schau',
    beschreibung: 'Den Ring ganz für sich einnehmen, damit jede gelungene Geste beim Richter ankommt.',
    lernweg: {
      weg: 'lehrauftrag', anlagenstufe: MEISTERTECHNIK.anlagenstufe,
      gelernt: '{name} schreitet in den Ring, als gehöre er {ihm}. {coach} nickt zufrieden: Der Große Auftritt sitzt.',
    },
    wirkung: { art: 'handhabung', handhabung: { korridorO: MEISTERTECHNIK.korridorO }, text: 'Eine gute Vorführung bringt mehr Richterpunkte.' },
  },
  sogflug: {
    id: 'sogflug', name: 'Sogflug', anwendung: { disziplin: 'rennen', rennklasse: 'flug' }, anwendungText: 'jedem Flugrennen',
    beschreibung: 'Sich vom Sog des Schrittmachers bis dicht an seinen Schwanz ziehen lassen.',
    lernweg: {
      weg: 'lehrauftrag', anlagenstufe: MEISTERTECHNIK.anlagenstufe,
      gelernt: '{name} hängt sich hinter den Schrittmacher und lässt sich ziehen. {coach} lacht: Der Sogflug sitzt.',
    },
    wirkung: { art: 'handhabung', handhabung: { sog: MEISTERTECHNIK.sog }, text: 'Im Windschatten rückt er dicht an den Schrittmacher heran.' },
  },
  langerAtem: {
    id: 'langerAtem', name: 'Langer Atem', anwendung: { disziplin: 'rennen', rennklasse: 'boden' }, anwendungText: 'jedem Bodenrennen',
    beschreibung: 'Die Kraft so einteilen, dass sie für einen Schnellstoß mehr reicht.',
    lernweg: {
      weg: 'lehrauftrag', anlagenstufe: MEISTERTECHNIK.anlagenstufe,
      gelernt: '{name} stößt am Hang dreimal vor und atmet kaum schneller. {coach} ist zufrieden: Der Lange Atem sitzt.',
    },
    wirkung: { art: 'handhabung', handhabung: { sprintKosten: MEISTERTECHNIK.sprintKosten }, text: 'Ein Schnellstoß kostet weniger Kraft.' },
  },
  langeGlut: {
    id: 'langeGlut', name: 'Lange Glut', anwendung: { disziplin: 'zielschiessen' }, anwendungText: 'jedem Zielschießen',
    beschreibung: 'Die volle Ladung im Schlund halten, ohne dass die Hand unruhig wird.',
    lernweg: {
      weg: 'lehrauftrag', anlagenstufe: MEISTERTECHNIK.anlagenstufe,
      gelernt: '{name} hält die Glut, bis {coach} das Zeichen gibt, und trifft die Mitte. Die Lange Glut sitzt.',
    },
    wirkung: { art: 'handhabung', handhabung: { haltezeit: MEISTERTECHNIK.haltezeit }, text: 'Die volle Ladung hält länger, die Hand bleibt dabei ruhiger.' },
  },
  ruhigesAuge: {
    id: 'ruhigesAuge', name: 'Ruhiges Auge', anwendung: { disziplin: 'kampf' }, anwendungText: 'jedem Kampf',
    beschreibung: 'Den Gegner ansehen, nicht seinen Körper, und erkennen, was er wirklich vorhat.',
    lernweg: {
      weg: 'lehrauftrag', anlagenstufe: MEISTERTECHNIK.anlagenstufe,
      gelernt: '{name} sieht {coach} in die Augen und weicht dem Hieb aus, bevor er kommt. Das Ruhige Auge sitzt.',
    },
    wirkung: { art: 'handhabung', handhabung: { ruhigesAuge: KAMPF_TECHNIK.ruhigesAuge }, text: 'Einmal je Kampf zeigt es, was der Gegner wirklich vorhat.' },
  },
};

export const TECHNIK = {
  /** Übungstage bis zur gelernten Technik (ein Tag bringt ein Drittel des Wegs). */
  tage: 3,
  /** Übungstage, wenn ein älterer Ruheständler des Gestüts die Technik beherrscht und als Mentor hilft (ADR 0022). */
  tageMitMentor: 2,
  /** Höchstens so viele Techniken (gelernt oder begonnen) je Drache. */
  maxAktiv: 4,
  /** Eine gelernte Übungstechnik hebt den Basiswert in ihrem Anwendungsfall um 2 % (Meistertechniken: `MEISTERTECHNIK`). */
  bonus: 0.02,
  /** Erfahrung in der Disziplin je Übungstag (vor der Dämpfung zur Obergrenze). */
  erfahrung: 0.5,
  /** Erschöpfung je Übungstag. */
  erschoepfung: 0.03,
} as const;

// ---------------------------------------------------------------- Schauvorbereitung und Brutpflege

export const SCHAUVORBEREITUNG = {
  /** Glanz und Präsentation: hebt den Schau-Basiswert am nächsten Festtag je Tag um diesen Anteil. */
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
