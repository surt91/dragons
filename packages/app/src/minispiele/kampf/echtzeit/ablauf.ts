/**
 * Ablauf des Echtzeit-Kampfs in der App (ADR 0061, Prototyp), ohne DOM: führt die Schritte des Kerns der Spielzeit nach,
 * merkt sich kurz zu früh gedrückte Kommandos und sagt, was die Figuren gerade zeigen. Gerechnet wird im Kern
 * (`echtzeitkampf`); hier entstehen nur Bilder und die Liste der angenommenen Kommandos.
 */
import { type Angriffskommando, KAMPF_ECHTZEIT, type Kommando, echtzeitkampf as ek } from '@drachen/kern';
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
}

export interface EchtzeitAblauf {
  readonly zustand: ek.Echtzeitzustand;
  readonly zuege: readonly ek.Echtzeitzug[];
  /** Spielzeit des letzten Bilds und der Bruchteil eines Schritts, der noch nicht gerechnet ist. */
  readonly zeit: number;
  readonly rest: number;
  readonly wunsch: { readonly kommando: Kommando; readonly bis: number } | null;
  readonly nachklang: Readonly<Record<ek.Kampfseite, Nachklang | null>>;
  /** Letzter Treffer auf jede Seite. */
  readonly getroffen: Readonly<Record<ek.Kampfseite, ek.Treffer | null>>;
  readonly letzter: ek.Treffer | null;
  readonly zaehler: Zaehler;
}

export function beginne(a: ek.Echtzeitaufgabe): EchtzeitAblauf {
  return {
    zustand: ek.beginneEchtzeit(a), zuege: [], zeit: 0, rest: 0, wunsch: null, nachklang: { eigen: null, gegner: null },
    getroffen: { eigen: null, gegner: null }, letzter: null,
    zaehler: { gekontert: 0, falsch: 0, offen: 0, durchgekommen: 0, eigeneAngriffe: 0, reaktionen: [] },
  };
}

/** Kommando des Spielers vormerken; es gilt ab dem nächsten Schritt, in dem es geht. */
export function druecke(ab: EchtzeitAblauf, kommando: Kommando): EchtzeitAblauf {
  return { ...ab, wunsch: { kommando, bis: ab.zustand.schritt + Math.round(ECHTZEIT_BILD.puffer * HZ) } };
}

function einSchritt(a: ek.Echtzeitaufgabe, ab: EchtzeitAblauf, gegner: ek.Echtzeitpilot, selbst: ek.Echtzeitpilot | null): EchtzeitAblauf {
  const z = ab.zustand;
  const kommando = selbst ? selbst(z) : ab.wunsch && ek.pruefeKommando(z, 'eigen', ab.wunsch.kommando) === null ? ab.wunsch.kommando : null;
  const neu = ek.echtzeitSchritt(a, z, { eigen: kommando, gegner: gegner(z) });
  const nachklang = { ...ab.nachklang };
  const getroffen = { ...ab.getroffen };
  let n = ab.zaehler;
  if (kommando) {
    const er = z.gegner.haltung;
    if (ek.istAngriff(kommando)) n = { ...n, eigeneAngriffe: n.eigeneAngriffe + 1 };
    else if (er.art === 'anlauf') n = { ...n, reaktionen: [...n.reaktionen, z.schritt - er.beginn] };
  }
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
    ...ab, zustand: neu, nachklang, getroffen, letzter: neu.treffer.at(-1) ?? ab.letzter, zaehler: n,
    zuege: kommando ? [...ab.zuege, { schritt: z.schritt, kommando }] : ab.zuege,
    wunsch: kommando || (ab.wunsch && neu.schritt > ab.wunsch.bis) ? null : ab.wunsch,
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

/** Stand des Anlaufs einer Seite für den Ring: 1 = gerade begonnen, 0 = trifft. */
export function anlaufRest(ab: EchtzeitAblauf, seite: ek.Kampfseite): { readonly kommando: Angriffskommando; readonly rest: number } | null {
  const h = ab.zustand[seite].haltung;
  if (h.art !== 'anlauf' || ab.zustand.sieger !== null) return null;
  return { kommando: h.kommando, rest: Math.max(0, h.ende - ab.zustand.schritt - ab.rest) / (h.ende - h.beginn) };
}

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
        ? { wunsch: { art: 'ansage', zeichen: h.kommando === 'vorstoss' ? 'ducken' : 'luftholen', fein: null }, t: 1.6 * (jetzt - h.beginn) / HZ }
        : { wunsch: { art: 'ausfuehrung', kommando: h.kommando }, t: HOEHEPUNKT[h.kommando] * (1 - Math.max(0, rest) / schlag) };
    }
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
