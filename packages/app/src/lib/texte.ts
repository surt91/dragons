/**
 * Anzeigetexte und kleine Ableitungen für die Oberfläche (rein, testbar).
 * Spielregeln stehen im Kern; hier wird nur übersetzt und formatiert.
 */
import {
  ART_GENITIV, ATTRIBUTE, AUFZUCHT, type AttributId, type BekannterGenotyp, type Drache, ERBKRANKHEITEN, FUTTER, GERAETE,
  JAHRESZEIT_NAMEN, type Jahreszeit, LEBENSPHASEN, type Lebensphase, type LocusId, type Naehrstoff,
  type Bestleistung, type Disziplin, type RivalenBilanz, type TraegerAnzeige, type Wirkung, type WirkungsZiel, type WertAnzeige, type Zertifikat, allelDef, ergebnisText, fuenfStufen, kalender, locusDef,
} from '@drachen/kern';

export { ART_GENITIV };

const ganz = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
const eins = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const formatGold = (x: number): string => `${ganz.format(Math.round(x))} Gold`;
/** Änderung am Ruf mit Vorzeichen: „Ruf +1“, „Ruf −1“. */
export const rufText = (x: number): string => `Ruf ${x < 0 ? '−' : '+'}${Math.abs(x)}`;
/** Meldung nach einem Verkauf: „Funkel verkauft für 420 Gold, Ruf −1.“ */
/** Was der Ruhestand bedeutet, für die Rückfrage davor (Steckbrief, Sonnenwiese). */
export const RUHESTAND_FOLGE = 'Bleibt dann auf der Sonnenwiese: keine Wettbewerbe, kein Training, keine Zucht mehr.';

export const verkauftText = (name: string, r: { readonly erloes: number; readonly rufAenderung: number }): string =>
  `${name} verkauft für ${formatGold(r.erloes)}${r.rufAenderung !== 0 ? `, ${rufText(r.rufAenderung)}` : ''}.`;
export const formatEins = (x: number): string => eins.format(x);
export const formatAnteil = (x: number): string => `${ganz.format(Math.round(x * 100))} %`;

/** Dateigröße für den Spieler: „34 MB“, nie „0 MB“, solange etwas fehlt. */
export const megabyte = (bytes: number): string => `${ganz.format(Math.max(1, Math.round(bytes / 1e6)))} MB`;

/** „1 Ei“, „2 Eier“ … */
export function anzahl(n: number, einzahl: string, mehrzahl: string): string {
  return `${n.toLocaleString('de-DE')} ${n === 1 ? einzahl : mehrzahl}`;
}

const ZAHLWOERTER = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'] as const;

/** Zahl als Wort im Satz („drei Ranken“); ab 13 in Ziffern. Für die Eins gibt `ein` den Artikel („eine Ranke“). */
export function zahlwort(n: number, ein = 'eins'): string {
  if (n === 1) return ein;
  return ZAHLWOERTER[n] ?? n.toLocaleString('de-DE');
}

/** Zahl mit Vorzeichen: „+12“, „−3“, „0“. */
export function mitVorzeichen(n: number): string {
  return n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0';
}

/** Namen als Aufzählung: „a, b und c“. */
export function aufzaehlung(namen: readonly string[]): string {
  return namen.length < 2 ? (namen[0] ?? '') : `${namen.slice(0, -1).join(', ')} und ${namen.at(-1)}`;
}

export function datumText(woche: number): string {
  const k = kalender(woche);
  return `Jahr ${k.jahr}, Woche ${k.wocheImJahr} · ${JAHRESZEIT_NAMEN[k.jahreszeit]}`;
}

/** Woche ohne Jahr, wo das Jahr schon dasteht: „Woche 7“. */
export const wocheText = (woche: number): string => `Woche ${kalender(woche).wocheImJahr}`;

export const jahreszeitName = (j: Jahreszeit): string => JAHRESZEIT_NAMEN[j];

const PHASEN: Record<string, string> = Object.fromEntries(LEBENSPHASEN.map((p) => [p.phase, p.name]));
export const phaseName = (p: Lebensphase): string => PHASEN[p] ?? 'Alt';
export const LEBENSPHASEN_ALLE: readonly Lebensphase[] = ['schluepfling', 'jungdrache', 'halbstarker', 'adult', 'alt'];

export function alterText(wochen: number): string {
  if (wochen < 0) return 'noch im Ei';
  if (wochen < 24) return anzahl(wochen, 'Woche', 'Wochen');
  const jahre = Math.floor(wochen / 24);
  const rest = wochen % 24;
  return `${anzahl(jahre, 'Jahr', 'Jahre')}${rest ? `, ${rest} Wo.` : ''}`;
}

export const geschlechtText = (g: Drache['geschlecht']): string => (g === 'weiblich' ? 'Weibchen' : 'Männchen');
/** Hinter Zeichen, die auch Emojis sind, steht U+FE0E („als Text“): Safari malt sie sonst bunt. */
export const geschlechtZeichen = (g: Drache['geschlecht']): string => (g === 'weiblich' ? '♀\uFE0E' : '♂\uFE0E');

/** Größe relativ zum ausgewachsenen Tier (wie `aussehenVon` im Kern skaliert). */
export function groessenFaktor(d: Drache, woche: number): number {
  const reife = Math.min(1, Math.max(0, woche - d.geschluepft) / AUFZUCHT.reifeWochen);
  return (0.35 + 0.65 * reife) * d.endgroesse;
}

// ---------------------------------------------------------------- Werte

const ATTRIBUT_NAMEN: Record<string, string> = Object.fromEntries(ATTRIBUTE.map((a) => [a.id, a.name]));
export function attributName(id: AttributId | 'glanz' | 'symmetrie' | string): string {
  if (id === 'glanz') return 'Glanz';
  if (id === 'standardtreue') return 'Standardtreue';
  if (id === 'praesentation') return 'Präsentation';
  if (id === 'schlupfchance') return 'Schlupfchance';
  return ATTRIBUT_NAMEN[id] ?? id;
}

/** Wirkungsziele, die ein Anteil sind und in Prozent genannt werden; die übrigen sind Attributpunkte. */
const WIRKUNG_ALS_ANTEIL = {
  ...(Object.fromEntries(ATTRIBUTE.map((a) => [a.id, false])) as Record<AttributId, false>),
  schlupfchance: true,
} satisfies Record<WirkungsZiel, boolean>;

/** Wirkung eines Gens: „Wendigkeit +4, Ausdauer +4“, „Schlupfchance −10 %“. */
export function wirkungText(w: Wirkung): string {
  return (Object.entries(w) as [WirkungsZiel, number][]).map(([ziel, wert]) => {
    const zahl = WIRKUNG_ALS_ANTEIL[ziel] ? `${wert < 0 ? '−' : '+'}${formatAnteil(Math.abs(wert))}` : mitVorzeichen(wert);
    return `${attributName(ziel)} ${zahl}`;
  }).join(', ');
}

/** Text zu einer Wertanzeige: „stark“, „52–62“ oder „57“. */
export function wertText(w: WertAnzeige): string {
  if (w.art === 'stufe') return w.text;
  if (w.art === 'spanne') return `${w.von}–${w.bis}`;
  return String(w.wert);
}

/** Womit der Steckbrief die Werte vergleicht: gar nicht, mit dem Artmaß oder mit dem eigenen Potenzial. */
export type WerteVergleich = 'art' | 'potenzial';

/**
 * Kurztext eines Werts im Vergleich, im Rahmen dessen, was über den Wert bekannt ist:
 * Art „+8“, „−3 bis +7“, „über Art“; Potenzial „57 / 80“, „52–62 / 80“, „stark / 80“.
 */
export function vergleichText(w: WertAnzeige, bezug: number, vergleich: WerteVergleich): string {
  switch (vergleich) {
    case 'potenzial':
      return `${wertText(w)} / ${bezug}`;
    case 'art': {
      if (w.art === 'exakt') return mitVorzeichen(w.wert - bezug);
      if (w.art === 'spanne') return `${mitVorzeichen(w.von - bezug)} bis ${mitVorzeichen(w.bis - bezug)}`;
      const a = fuenfStufen(bezug);
      const art = a.art === 'stufe' ? a.stufe : w.stufe;
      return w.stufe > art ? 'über Art' : w.stufe < art ? 'unter Art' : 'wie Art';
    }
    default: {
      const nie: never = vergleich;
      return nie;
    }
  }
}

/** Mitte einer Wertanzeige (0–100) für Balken. */
export function wertMitte(w: WertAnzeige): number {
  if (w.art === 'stufe') return w.stufe * 20 - 10;
  if (w.art === 'spanne') return (w.von + w.bis) / 2;
  return w.wert;
}

const KRANKHEIT_NAMEN: Record<string, string> = Object.fromEntries(ERBKRANKHEITEN.map((k) => [k.id, k.name]));
export const krankheitName = (id: string): string => KRANKHEIT_NAMEN[id] ?? id;

export function traegerText(t: TraegerAnzeige): string {
  if (t.art === 'unbekannt') return 'unbekannt';
  if (t.art === 'zertifikat') return 'frei, mit Zertifikat';
  if (t.art === 'spanne') return `Träger-Wahrscheinlichkeit ${formatAnteil(t.von)}–${formatAnteil(t.bis)}`;
  return t.status === 'frei' ? 'frei' : t.status === 'traeger' ? 'Träger' : 'erkrankt';
}

// ---------------------------------------------------------------- Gene

export function locusName(locus: LocusId): string {
  try {
    return locusDef(locus).name;
  } catch {
    return locus;
  }
}

export function allelName(locus: LocusId, allel: string): string {
  try {
    return allelDef(locus, allel).name;
  } catch {
    return allel;
  }
}

/** „Albino (a) / normal (A)“ – Allel-Kürzel mit Namen. */
export function genotypText(locus: LocusId, g: BekannterGenotyp): string {
  return g.allele.map((a) => `${allelName(locus, a)} (${a})`).join(' / ');
}

export function quelleText(q: BekannterGenotyp['quelle']): string {
  return q === 'geraet' ? 'Gerät' : q === 'zertifikat' ? 'Zertifikat' : 'erschlossen';
}

export function zertifikatText(z: Zertifikat): string {
  if (z.typ === 'frei') return `frei von ${krankheitName(z.krankheit)}`;
  return `reinerbig ${locusName(z.locus)}: ${allelName(z.locus, z.allel)}`;
}

// ---------------------------------------------------------------- Futter und Labor

export const NAEHRSTOFFE: readonly { id: Naehrstoff; name: string }[] = [
  { id: 'protein', name: 'Protein' },
  { id: 'fett', name: 'Fett' },
  { id: 'mineralien', name: 'Mineralien' },
  { id: 'pigmente', name: 'Pigmente' },
  { id: 'element', name: 'Elementarstoff' },
];

export const FUTTER_LISTE = Object.values(FUTTER);

/** Einschätzung einer Deckung (1 = genau gedeckt). */
export function deckungText(d: number): string {
  if (d < 0.8) return 'Mangel';
  if (d < 0.95) return 'knapp';
  if (d <= 1.5) return 'gut';
  return 'Überschuss';
}

/** Kurz: „Bernstein / Zitrin“ bzw. „Albino (reinerbig)“ – für lange Listen bekannter Gene. */
export function genKurz(locus: LocusId, g: BekannterGenotyp): string {
  const namen = g.allele.map((a) => allelName(locus, a));
  if (namen.length === 2 && namen[0] === namen[1]) return `${namen[0]} (reinerbig)`;
  return namen.join(' / ');
}

/** Bilanz gegen einen Rivalen in einer Zeile: „3 Begegnungen · 2 Mal du vorn · 1 Mal er vorn“ (ADR 0027). */
export function bilanzText(b: Pick<RivalenBilanz, 'begegnungen' | 'siege' | 'niederlagen'>): string {
  if (b.begegnungen === 0) return 'Noch nicht begegnet';
  return `${anzahl(b.begegnungen, 'Begegnung', 'Begegnungen')} · ${b.siege} Mal du vorn · ${b.niederlagen} Mal er vorn`;
}

const ORDNUNGSZAHLEN = ['Erster', 'Zweiter', 'Dritter', 'Vierter', 'Fünfter', 'Sechster', 'Siebter', 'Achter'] as const;

/** Tabellenplatz als Wort: „Erster“, „Zweiter“ …, darüber „9.“ (Kampfliga, ADR 0033). */
export function ordnungszahl(rang: number): string {
  return ORDNUNGSZAHLEN[rang - 1] ?? `${rang}.`;
}

/** „1 Punkt“, „2 Punkte“. */
export function punkteText(x: number): string {
  return anzahl(x, 'Punkt', 'Punkte');
}

/**
 * Bestleistung einer Disziplin in der Laufbahn: „48,70 s“, „81,3 Punkte“, im Kampf „2 von 3 gewonnen“; nie gelaufen
 * „–“. Zahl und Einheit hängen mit geschütztem Leerzeichen zusammen, damit die schmale Tabelle sie nicht trennt.
 */
export function bestleistungText(disziplin: Disziplin, b: Bestleistung | null): string {
  if (b === null) return '–';
  switch (b.art) {
    case 'ergebnis': return ergebnisText(disziplin, b.ergebnis).replaceAll(' ', '\u00a0');
    case 'siege': return `${b.siege}\u00a0von\u00a0${b.kaempfe} gewonnen`;
    default: return b satisfies never;
  }
}

/** Wo und wann die Bestleistung gelang, für den Hinweis an der Zelle; im Kampf nichts. */
export function bestleistungOrt(b: Bestleistung | null): string | undefined {
  if (b === null) return undefined;
  switch (b.art) {
    case 'ergebnis': return `${b.veranstaltung}, ${datumText(b.woche)}`;
    case 'siege': return undefined;
    default: return b satisfies never;
  }
}
