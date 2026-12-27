/**
 * Ablauf des Echtzeit-Kampfs in der App (ADR 0061, Prototyp), ohne DOM: führt die Schritte des Kerns der Spielzeit nach,
 * merkt sich kurz zu früh gedrückte Kommandos und sagt, was die Figuren gerade zeigen. Gerechnet wird im Kern
 * (`echtzeitkampf`); hier entstehen nur Bilder und die Liste der angenommenen Kommandos.
 */
import { type Angriffskommando, KAMPF_ECHTZEIT, type Zeichen, echtzeitkampf as ek } from '@drachen/kern';
import { type Bewegungswunsch, HOEHEPUNKT } from '../figur.ts';

/** Stellwerte der Darstellung und Bedienung, in Sekunden. */
export const ECHTZEIT_BILD = {
  /** Bevor es losgeht, stehen beide so lange bereit. */
  vorlauf: 2.4,
  /** So lange wartet ein zu früh gedrücktes Kommando, bis es geht. */
  puffer: 0.15,
  /** Nach einem Ruckler wird höchstens so viel nachgeholt, damit nichts ungesehen geschieht. */
  nachholen: 0.1,
  /** Der sichtbare Schlag nimmt höchstens diesen Anteil des Anlaufs ein; davor steht die Haltung. */
  schlagAnteil: 0.5,
  /** Die Abwehr beginnt schon in der Bewegung, weil sie sofort wirkt. */
  schutzAb: 0.15,
  ende: 2.6,
} as const;

const HZ = KAMPF_ECHTZEIT.schritteJeSekunde;

export type Kampftempo = 'ruhig' | 'normal' | 'flott';
/** Uhr des ganzen Kampfs; die Regeln bleiben gleich. */
export const KAMPFTEMPO: Readonly<Record<Kampftempo, { readonly name: string; readonly faktor: number }>> = {
  ruhig: { name: 'ruhig', faktor: 0.65 }, normal: { name: 'normal', faktor: 1 }, flott: { name: 'flott', faktor: 1.25 },
};

/** Eine Bewegung, die nach ihrem Anlass zu Ende läuft: `t` der Bewegung im Schritt `ab`. */
interface Nachklang {
  readonly wunsch: Bewegungswunsch;
  readonly ab: number;
  readonly t: number;
}

export interface Zaehler {
  /** Angriffe des Gegners, die getroffen haben, nach der Antwort des Spielers. */
  readonly gekontert: number;
  readonly falsch: number;
  readonly offen: number;
  /** Eigene Treffer, die nicht gekontert wurden. */
  readonly durchgekommen: number;
  readonly eigeneAngriffe: number;
  /** Schritte vom Beginn eines Gegnerangriffs bis zur ersten Abwehr des Spielers. */
  readonly reaktionen: readonly number[];
  /** Finten des Gegners, und bei wie vielen der Spieler vergebens abgewehrt hat. */
  readonly finten: number;
  readonly hereingefallen: number;
  /** Eigene Finten, und auf wie viele der Gegner hereingefallen ist. */
  readonly eigeneFinten: number;
  readonly gelungen: number;
}

export interface EchtzeitAblauf {
  readonly zustand: ek.Echtzeitzustand;
  readonly zuege: readonly ek.Echtzeitzug[];
  /** Spielzeit des letzten Bilds und der Bruchteil eines Schritts, der noch nicht gerechnet ist. */
  readonly zeit: number;
  readonly rest: number;
  readonly wunsch: { readonly eingabe: ek.Spielereingabe; readonly bis: number } | null;
  readonly nachklang: Readonly<Record<ek.Kampfseite, Nachklang | null>>;
  /** Letzter Treffer auf jede Seite. */
  readonly getroffen: Readonly<Record<ek.Kampfseite, ek.Treffer | null>>;
  readonly letzter: ek.Treffer | null;
  /** Bis zu diesem Schritt kann der getäuschte Gegner nicht abwehren. */
  readonly getaeuschtBis: number;
  readonly zaehler: Zaehler;
}

export function beginne(a: ek.Echtzeitaufgabe): EchtzeitAblauf {
  return {
    zustand: ek.beginneEchtzeit(a), zuege: [], zeit: 0, rest: 0, wunsch: null, nachklang: { eigen: null, gegner: null },
    getroffen: { eigen: null, gegner: null }, letzter: null, getaeuschtBis: 0,
    zaehler: { gekontert: 0, falsch: 0, offen: 0, durchgekommen: 0, eigeneAngriffe: 0, reaktionen: [], finten: 0, hereingefallen: 0, eigeneFinten: 0, gelungen: 0 },
  };
}

/** Kommando des Spielers vormerken; es gilt ab dem nächsten Schritt, in dem es geht. */
export function druecke(ab: EchtzeitAblauf, eingabe: ek.Spielereingabe): EchtzeitAblauf {
  return { ...ab, wunsch: { eingabe, bis: ab.zustand.schritt + Math.round(ECHTZEIT_BILD.puffer * HZ) } };
}

function einSchritt(a: ek.Echtzeitaufgabe, ab: EchtzeitAblauf, gegner: ek.Echtzeitpilot, selbst: ek.Echtzeitpilot | null): EchtzeitAblauf {
  const z = ab.zustand;
  const eingabe = selbst ? selbst(z) : ab.wunsch && ek.pruefeEingabe(z, 'eigen', ab.wunsch.eingabe) === null ? ab.wunsch.eingabe : null;
  const neu = ek.echtzeitSchritt(a, z, { eigen: eingabe, gegner: gegner(z) });
  const nachklang = { ...ab.nachklang };
  const getroffen = { ...ab.getroffen };
  let n = ab.zaehler;
  const er = z.gegner.haltung;
  if (eingabe !== null && eingabe !== 'ruhigesAuge') {
    if (ek.istAbbruch(z, 'eigen', eingabe)) n = { ...n, eigeneAngriffe: n.eigeneAngriffe - 1, eigeneFinten: n.eigeneFinten + 1 };
    else if (typeof eingabe !== 'string' || ek.istAngriff(eingabe)) n = { ...n, eigeneAngriffe: n.eigeneAngriffe + 1 };
    else if (er.art === 'abbruch') n = { ...n, hereingefallen: n.hereingefallen + 1 };
    else if (er.art === 'anlauf') n = { ...n, reaktionen: [...n.reaktionen, z.schritt - er.beginn] };
  }
  if (er.art !== 'abbruch' && neu.gegner.haltung.art === 'abbruch') {
    n = { ...n, finten: n.finten + 1, hereingefallen: n.hereingefallen + (neu.eigen.haltung.art === 'schutz' ? 1 : 0) };
  }
  let getaeuschtBis = ab.getaeuschtBis;
  const schutz = neu.gegner.haltung;
  if (schutz.art === 'schutz' && schutz.getaeuscht) {
    if (!(er.art === 'schutz' && er.getaeuscht)) n = { ...n, gelungen: n.gelungen + 1 };
    getaeuschtBis = schutz.ende + ek.sperreNach(schutz, 'gegner');
  }
  // Hat er doch gekontert, ist er wieder frei
  if (neu.treffer.some((t) => t.angreifer === 'eigen')) getaeuschtBis = 0;
  // Eine Abwehr ohne Treffer läuft als Bewegung aus
  for (const seite of ek.KAMPFSEITEN) {
    const h = z[seite].haltung;
    if (h.art === 'schutz' && neu[seite].haltung.art !== 'schutz') {
      nachklang[seite] = { wunsch: { art: 'ausfuehrung', kommando: h.kommando }, ab: neu.schritt, t: ECHTZEIT_BILD.schutzAb + (neu.schritt - h.beginn) / HZ };
    }
  }
  for (const t of neu.treffer) {
    const ziel = ek.andereSeite(t.angreifer);
    nachklang[t.angreifer] = { wunsch: { art: 'ausfuehrung', kommando: t.kommando }, ab: neu.schritt, t: HOEHEPUNKT[t.kommando] };
    getroffen[ziel] = t;
    if (t.angreifer === 'gegner') n = { ...n, [t.antwort]: n[t.antwort] + 1 };
    else if (t.antwort !== 'gekontert') n = { ...n, durchgekommen: n.durchgekommen + 1 };
  }
  // Wer selbst gerade zuschlug, führt den Schlag zu Ende; sonst zuckt der Getroffene
  for (const t of neu.treffer) {
    const ziel = ek.andereSeite(t.angreifer);
    if (t.antwort !== 'gekontert' && !neu.treffer.some((x) => x.angreifer === ziel)) nachklang[ziel] = { wunsch: { art: 'getroffen' }, ab: neu.schritt, t: 0 };
  }
  return {
    ...ab, zustand: neu, nachklang, getroffen, letzter: neu.treffer.at(-1) ?? ab.letzter, getaeuschtBis, zaehler: n,
    // Finten gibt nur ein Pilot, sie gehören nicht zu den Eingaben des Spielers
    zuege: typeof eingabe === 'string' ? [...ab.zuege, { schritt: z.schritt, eingabe }] : ab.zuege,
    wunsch: eingabe || (ab.wunsch && neu.schritt > ab.wunsch.bis) ? null : ab.wunsch,
  };
}

/** Rechnet bis zur Spielzeit `zeit` (s, ohne Vorlauf) weiter. `selbst`: ein Pilot führt den eigenen Drachen (Prüfläufe). */
export function weiter(
  a: ek.Echtzeitaufgabe, ab: EchtzeitAblauf, zeit: number, tempo: number, gegner: ek.Echtzeitpilot, selbst: ek.Echtzeitpilot | null = null,
): EchtzeitAblauf {
  const dt = Math.min(ECHTZEIT_BILD.nachholen, Math.max(0, zeit - ab.zeit));
  let offen = ab.rest + dt * tempo * HZ;
  let neu: EchtzeitAblauf = { ...ab, zeit };
  while (offen >= 1 && neu.zustand.sieger === null) {
    neu = einSchritt(a, neu, gegner, selbst);
    offen -= 1;
  }
  return { ...neu, rest: neu.zustand.sieger === null ? offen : 0 };
}

/** Ring eines Anlaufs. */
export interface Anlaufring {
  readonly kommando: Angriffskommando;
  /** Anlauf: 1 = gerade begonnen, 0 = trifft. Zersprungen: 1 = gerade eben, 0 = vorbei. */
  readonly rest: number;
  /** `erkannt`: Das Ruhige Auge sieht eine Finte kommen; `zersprungen`: Sie ist gerade abgebrochen. */
  readonly finte: 'erkannt' | 'zersprungen' | null;
}

export function anlaufRing(ab: EchtzeitAblauf, seite: ek.Kampfseite): Anlaufring | null {
  const z = ab.zustand;
  const h = z[seite].haltung;
  if (z.sieger !== null) return null;
  switch (h.art) {
    case 'frei': case 'schutz': case 'nachlauf': return null;
    case 'anlauf': case 'abbruch': return {
      kommando: h.kommando, rest: Math.max(0, h.ende - z.schritt - ab.rest) / (h.ende - h.beginn),
      finte: h.art === 'abbruch' ? 'zersprungen' : h.abbruch !== null && seite === 'gegner' && augeRest(ab) > 0 ? 'erkannt' : null,
    };
    default: return h satisfies never;
  }
}

/** Ist der Gegner gerade auf eine Finte hereingefallen und ohne Abwehr? */
export function getaeuscht(ab: EchtzeitAblauf): boolean {
  return ab.zustand.sieger === null && ab.zustand.schritt < ab.getaeuschtBis;
}

/** So viele Sekunden wirkt das Ruhige Auge des Spielers noch. */
export function augeRest(ab: EchtzeitAblauf): number {
  return Math.max(0, ab.zustand.eigen.augeBis - ab.zustand.schritt) / HZ;
}

const ZEICHEN_DES_ANGRIFFS = { vorstoss: 'ducken', odem: 'luftholen' } as const satisfies Readonly<Record<Angriffskommando, Zeichen>>;

/** Zeit der Ansage-Bewegung nach so vielen Schritten Anlauf; sie läuft schneller als im rundenweisen Kampf. */
const ansageZeit = (vergangen: number): number => 1.6 * vergangen / HZ;

/** Was eine Figur zeigt und wie weit die Bewegung ist. `seitEnde`: Sekunden seit dem Ende des Kampfs. */
export function figurBild(ab: EchtzeitAblauf, seite: ek.Kampfseite, uhr: number, seitEnde: number): { readonly wunsch: Bewegungswunsch; readonly t: number } {
  const z = ab.zustand;
  const jetzt = z.schritt + ab.rest;
  switch (z.sieger) {
    case null: break;
    case 'keiner': return { wunsch: { art: 'niedergesunken' }, t: seitEnde };
    case 'eigen': case 'gegner': return { wunsch: { art: z.sieger === seite ? 'jubel' : 'niedergesunken' }, t: seitEnde };
    default: z.sieger satisfies never;
  }
  const h = z[seite].haltung;
  switch (h.art) {
    case 'anlauf': {
      const rest = (h.ende - jetzt) / HZ;
      const schlag = Math.min(HOEHEPUNKT[h.kommando], ECHTZEIT_BILD.schlagAnteil * (h.ende - h.beginn) / HZ);
      return rest > schlag
        ? { wunsch: { art: 'ansage', zeichen: ZEICHEN_DES_ANGRIFFS[h.kommando], fein: null }, t: ansageZeit(jetzt - h.beginn) }
        : { wunsch: { art: 'ausfuehrung', kommando: h.kommando }, t: HOEHEPUNKT[h.kommando] * (1 - Math.max(0, rest) / schlag) };
    }
    // Er löst sich aus der Ansage zurück in den Stand
    case 'abbruch': return {
      wunsch: { art: 'ansage', zeichen: ZEICHEN_DES_ANGRIFFS[h.kommando], fein: null, geloest: Math.min(1, (jetzt - h.beginn) / (h.ende - h.beginn)) },
      t: 1,
    };
    case 'schutz': return { wunsch: { art: 'ausfuehrung', kommando: h.kommando }, t: ECHTZEIT_BILD.schutzAb + (jetzt - h.beginn) / HZ };
    case 'frei': case 'nachlauf': {
      const n = ab.nachklang[seite];
      const t = n ? n.t + (jetzt - n.ab) / HZ : Infinity;
      // Nach ihrer Dauer geht jede Bewegung von selbst in den Stand über; danach zählt wieder die Uhr
      return n && t < 2 ? { wunsch: n.wunsch, t } : { wunsch: { art: 'bereit' }, t: uhr };
    }
    default: return h satisfies never;
  }
}
