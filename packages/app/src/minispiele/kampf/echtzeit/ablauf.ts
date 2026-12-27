/**
 * Ablauf des K.-o.-Kampfs in der App (ADR 0061), ohne DOM: führt die Schritte des Kerns der Spielzeit nach,
 * merkt sich kurz zu früh gedrückte Kommandos und sagt, was die Figuren gerade zeigen. Gerechnet wird im Kern
 * (`echtzeitkampf`); hier entstehen nur Bilder und die Liste der angenommenen Kommandos.
 */
import { type Angriffskommando, KAMPF_ECHTZEIT, type Zeichen, echtzeitkampf as ek } from '@drachen/kern';
import type { Kampfklang } from '../../../lib/klang.ts';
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
  /** Gedrückt, aber noch nicht angenommen. */
  readonly wunsch: Readonly<Record<ek.Kampfseite, { readonly eingabe: ek.Spielereingabe; readonly bis: number } | null>>;
  readonly nachklang: Readonly<Record<ek.Kampfseite, Nachklang | null>>;
  /** Letzter Treffer auf jede Seite. */
  readonly getroffen: Readonly<Record<ek.Kampfseite, ek.Treffer | null>>;
  readonly letzter: ek.Treffer | null;
  /** Bis zu diesem Schritt kann, wer auf eine Finte hereinfiel, nicht abwehren. */
  readonly getaeuschtBis: Readonly<Record<ek.Kampfseite, number>>;
  readonly zaehler: Zaehler;
}

/** Wer die Drachen führt: ein Pilot oder (`null`) ein Mensch an den Tasten. */
export type Fuehrung = Readonly<Record<ek.Kampfseite, ek.Echtzeitpilot | null>>;

export function beginne(a: ek.Echtzeitaufgabe): EchtzeitAblauf {
  return {
    zustand: ek.beginneEchtzeit(a), zuege: [], zeit: 0, rest: 0, wunsch: { eigen: null, gegner: null }, nachklang: { eigen: null, gegner: null },
    getroffen: { eigen: null, gegner: null }, letzter: null, getaeuschtBis: { eigen: 0, gegner: 0 },
    zaehler: { gekontert: 0, falsch: 0, offen: 0, durchgekommen: 0, eigeneAngriffe: 0, reaktionen: [], finten: 0, hereingefallen: 0, eigeneFinten: 0, gelungen: 0 },
  };
}

/** Kommando des Spielers vormerken; es gilt ab dem nächsten Schritt, in dem es geht. */
export function druecke(ab: EchtzeitAblauf, eingabe: ek.Spielereingabe, seite: ek.Kampfseite = 'eigen'): EchtzeitAblauf {
  return { ...ab, wunsch: { ...ab.wunsch, [seite]: { eingabe, bis: ab.zustand.schritt + Math.round(ECHTZEIT_BILD.puffer * HZ) } } };
}

/** Was davon der Kern zum Nachspielen braucht: die Eingaben der Spieler. Finten als eigene Eingabe gibt nur ein Pilot. */
function zuegeAus(a: ek.Echtzeitaufgabe, schritt: number, eingaben: ek.Eingaben): ek.Echtzeitzug[] {
  const { eigen, gegner } = eingaben;
  return [
    ...(typeof eigen === 'string' ? [{ schritt, eingabe: eigen }] : []),
    ...(a.zweispieler && typeof gegner === 'string' ? [{ schritt, eingabe: gegner, gegner: true as const }] : []),
  ];
}

function einSchritt(a: ek.Echtzeitaufgabe, ab: EchtzeitAblauf, fuehrung: Fuehrung): EchtzeitAblauf {
  const z = ab.zustand;
  const eingabeVon = (seite: ek.Kampfseite): ek.Eingabe | null => {
    const pilot = fuehrung[seite];
    if (pilot) return pilot(z);
    const w = ab.wunsch[seite];
    return w && ek.pruefeEingabe(a, z, seite, w.eingabe) === null ? w.eingabe : null;
  };
  const eingaben = { eigen: eingabeVon('eigen'), gegner: eingabeVon('gegner') };
  const eingabe = eingaben.eigen;
  const neu = ek.echtzeitSchritt(a, z, eingaben);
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
  const getaeuschtBis = { ...ab.getaeuschtBis };
  for (const seite of ek.KAMPFSEITEN) {
    const vorher = z[seite].haltung, schutz = neu[seite].haltung;
    if (schutz.art === 'schutz' && schutz.getaeuscht && a[seite].buesst) {
      if (seite === 'gegner' && !(vorher.art === 'schutz' && vorher.getaeuscht)) n = { ...n, gelungen: n.gelungen + 1 };
      getaeuschtBis[seite] = schutz.ende + ek.sperreNach(schutz, a[seite]);
    }
    // Hat er doch gekontert, ist er wieder frei
    if (neu.treffer.some((t) => t.angreifer !== seite)) getaeuschtBis[seite] = 0;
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
  const offen = (seite: ek.Kampfseite) => {
    const w = ab.wunsch[seite];
    return eingaben[seite] || (w && neu.schritt > w.bis) ? null : w;
  };
  return {
    ...ab, zustand: neu, nachklang, getroffen, letzter: neu.treffer.at(-1) ?? ab.letzter, getaeuschtBis, zaehler: n,
    zuege: [...ab.zuege, ...zuegeAus(a, z.schritt, eingaben)],
    wunsch: { eigen: offen('eigen'), gegner: offen('gegner') },
  };
}

/** Rechnet bis zur Spielzeit `zeit` (s, ohne Vorlauf) weiter. */
export function weiter(
  a: ek.Echtzeitaufgabe, ab: EchtzeitAblauf, zeit: number, tempo: number, fuehrung: Fuehrung,
): EchtzeitAblauf {
  const dt = Math.min(ECHTZEIT_BILD.nachholen, Math.max(0, zeit - ab.zeit));
  let offen = ab.rest + dt * tempo * HZ;
  let neu: EchtzeitAblauf = { ...ab, zeit };
  while (offen >= 1 && neu.zustand.sieger === null) {
    neu = einSchritt(a, neu, fuehrung);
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

/**
 * Was zwischen zwei Bildern zu hören ist. Angriffe des Gegners klingen schon im Anlauf (im Zweispieler-Kampf die beider
 * Seiten), denn daran erkennt man sie auch mit geschlossenen Augen; der eigene Anlauf bleibt stumm.
 */
export function klaenge(vorher: EchtzeitAblauf, neu: EchtzeitAblauf, beide: boolean): Kampfklang[] {
  const liste: Kampfklang[] = [];
  for (const seite of ek.KAMPFSEITEN) {
    const alt = vorher.zustand[seite].haltung, h = neu.zustand[seite].haltung;
    if (h.art === 'abbruch' && alt.art !== 'abbruch') liste.push('finte');
    if (h.art === 'anlauf' && !(alt.art === 'anlauf' && alt.beginn === h.beginn) && (beide || seite === 'gegner')) {
      liste.push(h.kommando === 'odem' ? 'anlaufOdem' : 'anlaufVorstoss');
    }
    const t = neu.getroffen[seite];
    if (t && t !== vorher.getroffen[seite]) liste.push(t.antwort === 'gekontert' ? 'konter' : 'treffer');
  }
  if (neu.zustand.sieger !== null && vorher.zustand.sieger === null) liste.push('ko');
  return liste;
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

/** Ist er gerade auf eine Finte hereingefallen und ohne Abwehr? */
export function getaeuscht(ab: EchtzeitAblauf, seite: ek.Kampfseite): boolean {
  return ab.zustand.sieger === null && ab.zustand.schritt < ab.getaeuschtBis[seite];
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
    // Beide zugleich k. o. oder die Zeit ist um
    case 'keiner': return { wunsch: { art: z[seite].lp > 0 ? 'verbeugen' : 'niedergesunken' }, t: seitEnde };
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
