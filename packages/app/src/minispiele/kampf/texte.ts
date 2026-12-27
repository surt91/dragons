/**
 * Texte des Kampfs (rein): die Ansage als Beobachtung (nie als Deutung), was in einem Gang geschah und warum, die
 * aufgedeckte Finte. Die Sätze der Paarungen kommen aus dem Kern (`AUFLOESUNG`, über `Gang.satz`), die Namen der Zeichen
 * aus `ZEICHEN` und `FEINE_ZEICHEN`; hier steht nur, wie sie zu Sätzen werden.
 */
import {
  AUFLOESUNG, type Ansage, KAMPF_STUFEN, type KampfLage, type Kampfart, type Kampfaufgabe, type Kampfergebnis, type Kampfzustand, type Ligaausgang,
  kampfartVon, ligaausgangAus, FEINE_ZEICHEN, type FeinesZeichen, type Gang, KAMPF, KOMMANDO, KOMMANDOS, type Kommando, ZEICHEN, type Zeichen, kampf,
} from '@drachen/kern';
import type { Erklaerung } from '../../lib/katalog.ts';

/** Die drei Bänder an der Figur. */
export type Band = 'hals' | 'flanke' | 'schweif';

/** In dieser Reihenfolge fallen die Bänder (das Halsband zuletzt). Reine Darstellung: Der Kern zählt nur Bänder. */
export const BAND_REIHENFOLGE: readonly Band[] = ['schweif', 'flanke', 'hals'];

const BAND_NAME = { hals: 'Halsband', flanke: 'Flankenband', schweif: 'Schweifband' } as const satisfies Readonly<Record<Band, string>>;

/** Welche Bänder noch hängen, wenn so viele übrig sind. */
export function haengendeBaender(anzahl: number): readonly Band[] {
  return BAND_REIHENFOLGE.slice(Math.max(0, BAND_REIHENFOLGE.length - anzahl));
}

/** Das Band, das fällt, wenn jemand von `vorher` Bändern eines verliert. */
export function fallendesBand(vorher: number): Band {
  return BAND_REIHENFOLGE[Math.max(0, Math.min(BAND_REIHENFOLGE.length - 1, BAND_REIHENFOLGE.length - vorher))]!;
}

/** Wer verraten hat: der Körperteil des feinen Zeichens als Satzanfang („Die Nüstern“). */
const VERRAETER = {
  krallen: 'Die Krallen', nuestern: 'Die Nüstern', schweifspitze: 'Die Schweifspitze', schuppen: 'Die Schuppen',
} as const satisfies Readonly<Record<FeinesZeichen, string>>;
const VERRAETER_VERB = { krallen: 'haben', nuestern: 'haben', schweifspitze: 'hat', schuppen: 'haben' } as const satisfies Readonly<Record<FeinesZeichen, string>>;

/** Das grobe Zeichen als Satzanfang („Das Ducken war nur Schein“). */
const ZEICHEN_NOMEN = {
  ducken: 'Das Ducken', luftholen: 'Das Luftholen', schweifHeben: 'Der gehobene Schweif', zurueckweichen: 'Das Zurückweichen',
} as const satisfies Readonly<Record<Zeichen, string>>;

/** Was ein Kommando tut, als Verb („wollte vorstoßen“). */
const TUN = {
  vorstoss: 'vorstoßen', abwehr: 'sich decken', ausweichen: 'ausweichen', odem: 'Odem speien',
} as const satisfies Readonly<Record<Kommando, string>>;

const gross = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Die Ansage in Worten, wie man sie sieht – die Beobachtung, nicht die Deutung: „Brocken duckt sich. Die Nüstern
 * glühen.“ Für Bildschirmleser und die Einstellung „Zeichen ansagen“.
 */
export function ansageText(name: string, a: Ansage): string {
  const fein = a.fein ? ` ${gross(FEINE_ZEICHEN[a.fein].name)}.` : '';
  return `${name} ${ZEICHEN[a.grob].name}.${fein}`;
}

/** Ausgang eines Gangs als Überschrift (im Bänderkampf welches Band fällt; im K.-o.-Kampf LP-Schaden / Streifschaden). */
export function ausgangText(
  g: Gang, gegner: string, vorher: { eigen: number; gegner: number }, eigenName?: string, art: Kampfart = 'baender',
): string {
  switch (art) {
    case 'baender':
      switch (g.ausgang) {
        case 'gewonnen': return `Punkt für ${eigenName ?? 'dich'}: ${gegner} verliert das ${BAND_NAME[fallendesBand(vorher.gegner)]}.`;
        case 'verloren': return `Punkt für ${gegner}: ${eigenName ?? 'Dein Drache'} verliert das ${BAND_NAME[fallendesBand(vorher.eigen)]}.`;
        case 'standgehalten': return 'Kein Punkt: Beide halten stand.';
        case 'abgewartet': return 'Kein Punkt: Beide warten ab.';
        default: return g.ausgang satisfies never;
      }
    case 'ko':
      switch (g.ausgang) {
        case 'gewonnen': return `Treffer für ${eigenName ?? 'dich'}: ${gegner} verliert ${g.schaden.gegner} LP.`;
        case 'verloren': return `Treffer für ${gegner}: ${eigenName ?? 'Dein Drache'} verliert ${g.schaden.eigen} LP.`;
        case 'standgehalten':
          if (g.schaden.eigen > 0 && g.schaden.gegner > 0) {
            return `Schlagabtausch: ${eigenName ?? 'Dein Drache'} −${g.schaden.eigen} LP, ${gegner} −${g.schaden.gegner} LP.`;
          }
          if (g.schaden.gegner > 0) return `Streiftreffer: ${gegner} verliert ${g.schaden.gegner} LP.`;
          if (g.schaden.eigen > 0) return `Streiftreffer: ${eigenName ?? 'Dein Drache'} verliert ${g.schaden.eigen} LP.`;
          return 'Beide halten stand.';
        case 'abgewartet': return 'Kein Treffer: Beide warten ab.';
        default: return g.ausgang satisfies never;
      }
    default: return art satisfies never;
  }
}

/** Was auf der Tafel des Richters steht: `titel` klein darüber, `wert` groß; `fuer` bestimmt Zeichen und Farbe. */
export interface RichterTafel {
  readonly fuer: Sieger;
  readonly titel: string;
  readonly wert: string;
}

/** Die Namen beider Drachen, wie sie auf der Tafel stehen. */
type Kaempfernamen = Readonly<Record<'eigen' | 'gegner', string>>;

const TAFEL_TITEL = {
  baender: { fuer: 'Punkt für', keiner: 'Kein Punkt' },
  ko: { fuer: 'Treffer für', keiner: 'Kein Treffer' },
} as const satisfies Readonly<Record<Kampfart, Readonly<Record<'fuer' | 'keiner', string>>>>;

/** Tafel nach einem Gang, kurz, was der Gangbericht ausführlich sagt (`ausgangText`). */
export function gangTafel(g: Pick<Gang, 'ausgang' | 'schaden'>, namen: Kaempfernamen, art: Kampfart): RichterTafel {
  const titel = TAFEL_TITEL[art];
  switch (g.ausgang) {
    case 'gewonnen': return { fuer: 'eigen', titel: titel.fuer, wert: namen.eigen };
    case 'verloren': return { fuer: 'gegner', titel: titel.fuer, wert: namen.gegner };
    case 'standgehalten': {
      // Im K.-o.-Kampf kostet es dabei meist Lebenspunkte: „Kein Treffer“ stimmte dann nicht
      const getroffen = [g.schaden.eigen, g.schaden.gegner].filter((x) => x > 0).length;
      return { fuer: 'keiner', titel: getroffen === 2 ? 'Schlagabtausch' : getroffen === 1 ? 'Streiftreffer' : titel.keiner, wert: 'Beide halten stand' };
    }
    case 'abgewartet': return { fuer: 'keiner', titel: titel.keiner, wert: 'Beide warten ab' };
    default: return g.ausgang satisfies never;
  }
}

/** Tafel am Ende des Kampfs. */
export function endTafel(sieger: Sieger, namen: Kaempfernamen): RichterTafel {
  return sieger === 'keiner' ? { fuer: sieger, titel: 'Kampf zu Ende', wert: 'Unentschieden' } : { fuer: sieger, titel: 'Sieg für', wert: namen[sieger] };
}

const DEUTLICH = ['', 'knapp', 'klar', 'überlegen'] as const;
const KNAPP_TEXT = {
  baender: 'zu knapp für einen Punkt',
  ko: 'auf Augenhöhe',
} as const satisfies Readonly<Record<Kampfart, string>>;
const zahl = (x: number): string => String(Math.round(x));

/**
 * Die Werte hinter dem Gang, verständlich: wer im Vorteil war, wessen Wert größer war, ob Kraft fehlte.
 * „Du warst im Vorteil. Wert 64 gegen 52: klar gewonnen.“
 */
export function werteText(g: Gang, gegner: string, eigenName?: string, art: Kampfart = 'baender'): string {
  const teile: string[] = [];
  switch (g.vorteil) {
    case 'ich': teile.push(eigenName ? `${eigenName} war im Vorteil.` : 'Du warst im Vorteil.'); break;
    case 'er': teile.push(`${gegner} war im Vorteil.`); break;
    case 'keiner': teile.push('Keiner war im Vorteil.'); break;
    case null: break;
    default: g.vorteil satisfies never;
  }
  if (g.matt.eigen) teile.push(eigenName ? `${eigenName} fehlte die Kraft.` : 'Deinem Drachen fehlte die Kraft.');
  if (g.matt.gegner) teile.push(`${gegner} fehlte die Kraft.`);
  if (g.ausgang !== 'abgewartet') {
    const wie = g.deutlichkeit === 0 ? KNAPP_TEXT[art] : `${DEUTLICH[g.deutlichkeit]} ${g.ausgang === 'gewonnen' ? 'gewonnen' : 'verloren'}`;
    teile.push(`Wert ${zahl(g.wert.eigen)} gegen ${zahl(g.wert.gegner)}: ${wie}.`);
  }
  return teile.join(' ');
}

/**
 * Nach dem Gang aufgedeckt: War die Ansage eine Finte, was er wirklich wollte und ob ihn ein feines Zeichen verraten hat.
 * War sie ehrlich, aber ein feines Zeichen passte nicht (Unruhe), auch das. Sonst `null`.
 */
export function finteText(g: Gang, gegner: string): string | null {
  const fein = g.ansage.fein;
  if (g.finte) {
    const kopf = `Es war eine Finte: ${ZEICHEN_NOMEN[g.ansage.grob]} war nur Schein, ${gegner} wollte ${TUN[g.gegnerKommando]}.`;
    if (fein === KOMMANDO[g.gegnerKommando].fein) return `${kopf} ${VERRAETER[fein]} ${VERRAETER_VERB[fein]} ihn verraten.`;
    if (fein) return `${kopf} Auch das feine Zeichen war vorgetäuscht.`;
    return `${kopf} Kein feines Zeichen hat ihn verraten.`;
  }
  if (fein && fein !== KOMMANDO[g.gegnerKommando].fein && !g.ansage.sicher) {
    return `Keine Finte: ${gross(FEINE_ZEICHEN[fein].name)} nur aus Unruhe.`;
  }
  return null;
}

/** Dreht eine `KampfLage` bei Bedarf aus Sicht des Gegners um (für den Zweispieler-Übungskampf). */
export function lageFuer(l: KampfLage, seite: 'eigen' | 'gegner'): KampfLage {
  if (seite === 'eigen') return l;
  return { eigen: l.gegner, gegner: l.eigen, ueberlegen: l.ueberlegen === 'ich' ? 'er' : l.ueberlegen === 'er' ? 'ich' : 'gleich' };
}

/**
 * Die Lage eines Kommandos auf seinem Knopf (Spieltest 2, Nr. 18): wer mit diesem Kommando stärker ist, in Worten aus
 * Sicht des eigenen Drachen – „stärker als Brocken“, „viel schwächer als Brocken“, „gleich stark“. „Viel“ ab zwei
 * Stufen Abstand (`KAMPF_STUFEN`). Ohne Namen (`null`) kurz – „viel stärker“ – für die Knöpfe im Kampf; die Stufen
 * beider und der lange Satz stehen im Titel des Knopfs.
 */
export function lageText(l: KampfLage, gegner: string | null): string {
  const abstand = Math.abs(KAMPF_STUFEN.indexOf(l.eigen) - KAMPF_STUFEN.indexOf(l.gegner));
  const viel = abstand >= 2 ? 'viel ' : '';
  const als = gegner === null ? '' : ` als ${gegner}`;
  switch (l.ueberlegen) {
    case 'ich': return `${viel}stärker${als}`;
    case 'er': return `${viel}schwächer${als}`;
    case 'gleich': return 'gleich stark';
    default: return l.ueberlegen satisfies never;
  }
}

/** Was „schlägt“ eine Zeile der Tafel (`AUFLOESUNG`): gegen welches Kommando dieses im Vorteil bzw. Nachteil ist. */
export function tafelZeile(k: Kommando): { readonly schlaegt: readonly Kommando[]; readonly unterliegt: readonly Kommando[] } {
  const p = (gegen: Kommando) => AUFLOESUNG[k][gegen];
  return {
    schlaegt: KOMMANDOS.filter((x) => { const q = p(x); return q.art === 'vergleich' && q.vorteil === 'ich'; }),
    unterliegt: KOMMANDOS.filter((x) => { const q = p(x); return q.art === 'vergleich' && q.vorteil === 'er'; }),
  };
}

/**
 * Erklärzettel zu einem Kommando (Info-Zeichen neben dem Knopf): was es schlägt, wovon es gekontert wird und woran man
 * es beim Gegner erkennt. Alles aus den Kerndaten (`AUFLOESUNG` über `tafelZeile`, `ZEICHEN`, `FEINE_ZEICHEN`).
 */
export function kommandoErklaerung(k: Kommando): Erklaerung {
  const def = KOMMANDO[k];
  const { schlaegt, unterliegt } = tafelZeile(k);
  const namen = (liste: readonly Kommando[]): string => liste.map((x) => KOMMANDO[x].name).join(' und ');
  const zeilen: string[] = [];
  if (schlaegt.length > 0) zeilen.push(`Schlägt ${namen(schlaegt)}.`);
  if (unterliegt.length > 0) zeilen.push(`Wird gekontert von ${namen(unterliegt)}.`);
  zeilen.push(`So kündigt der Gegner es an: Er ${ZEICHEN[def.zeichen].name} – ${FEINE_ZEICHEN[def.fein].name}.`);
  return { titel: def.name, zeilen, handbuch: 'kampfKommandos', haken: `kommando-${k}` };
}

/** „wirkt nur halb“: Anteil der Wucht, wenn die Kraft fehlt (`KAMPF.matt`). */
export function mattText(): string {
  return KAMPF.matt === 0.5 ? 'wirkt nur halb' : `wirkt nur zu ${Math.round(KAMPF.matt * 100)} %`;
}

/** Wer einen Kampf gewonnen hat, aus Sicht des eigenen Drachen. */
export type Sieger = Kampfergebnis['sieger'];

/** Ausgang eines Kampfs am Ende je Kampfart (Bänderkampf vs. K.-o.-Kampf, ADR 0036). */
export const KAMPFAUSGANG = {
  baender: {
    eigen: { ende: 'Gewonnen! Beide verbeugen sich.' },
    gegner: { ende: 'Verloren. Beide verbeugen sich.' },
    keiner: { ende: 'Unentschieden. Beide verbeugen sich.' },
  },
  ko: {
    eigen: { ende: 'K.-o.-Sieg! Der Gegner sinkt erschöpft zu Boden.' },
    gegner: { ende: 'Besiegt – dein Drache sinkt erschöpft zu Boden.' },
    keiner: { ende: 'Unentschieden nach hartem Kampf.' },
  },
} as const satisfies Readonly<Record<Kampfart, Readonly<Record<Sieger, { readonly ende: string }>>>>;

/** Sieger je Ausgang der Kampfliga (aus Sicht des eigenen Drachen). */
const SIEGER = { sieg: 'eigen', unentschieden: 'keiner', niederlage: 'gegner' } as const satisfies Readonly<Record<Ligaausgang, Sieger>>;

/**
 * Wer gewonnen hat, nach den Bändern am Ende (Kampfliga, ADR 0033: gleich viele sind ein Unentschieden). Die feine
 * Wertung des Kerns entscheidet hier nicht; sie misst nur die Führung.
 */
function siegerNachBaendern(z: Pick<Kampfzustand, 'eigen' | 'gegner'>): Sieger {
  return SIEGER[ligaausgangAus({ eigen: z.eigen.baender, gegner: z.gegner.baender })];
}

/** Sieger je Kampfart: im Bänderkampf nach Bändern, im K.-o.-Kampf aus dem Kernergebnis (`ergebnis.sieger`). */
export function siegerDesKampfs(a: Pick<Kampfaufgabe, 'art'>, z: Pick<Kampfzustand, 'eigen' | 'gegner' | 'ergebnis'>): Sieger {
  const art = kampfartVon(a);
  switch (art) {
    case 'baender': return siegerNachBaendern(z);
    case 'ko': return z.ergebnis?.sieger ?? 'keiner';
    default: return art satisfies never;
  }
}
