/**
 * Hilfen für die Zucht-Fenster (rein, testbar): Gelege am Ei vergleichen, Partner für ein Weibchen (eigene Männchen,
 * Rückdecker, Deckrüden), Orte und Verwandtschaft in der Linie, Inzucht in Worten, Schale lesen.
 *
 * Alles Sichtbare kommt aus den Abfragen des Kerns (`bruthausInfo`, `zuchtbuch`, `deckkatalog`, …); Rohdaten des
 * Spielstands dienen hier nur für das, was der Spieler ohnehin sieht (Aussehen, Geschlecht, Wohnort, Stammbaum).
 */
import {
  type AllelSpur, type Artanteile, type ElternAnlagen, type KopienAnteile, type ZuchtzielAussicht, type Aussehen, type Drache, type EiAussehen, type EiInfo, type LinienEintrag, type LinienOrt, type PartnerArt, type Spielstand, RUECKDECKUNG,
  SPIEL_ART, artanteileNachwuchs, aussehenVon, bruthausInfo, deckkatalog, erwarteteInzucht, istZuchtreif, lebensphase, mitPartner, rueckdeckungenImJahr, stallDrachen,
  standardArtVon, zuchtbuch, istUnterwegs,
} from '@drachen/kern';
import { kurzname } from '../raeume/hilfen.ts';
import { formatAnteil } from './texte.ts';

// ---------------------------------------------------------------- Arten

/** Gehört das Tier zu einer seltenen Art (`SPIEL_ART[art].verbreitung`, z. B. Lindwurm)? Mischlinge nie. */
export function istSelten(artanteile: Artanteile): boolean {
  const art = standardArtVon(artanteile);
  return art !== null && SPIEL_ART[art].verbreitung.art === 'selten';
}

/**
 * Tiere seltener Arten zuerst, sonst in der Reihenfolge des Kerns – für das Angebot der Händlerin (Gehege und Fenster)
 * und den Deckkatalog, damit das neue Tier nicht unten in der Liste verschwindet.
 */
export function seltenZuerst<T>(liste: readonly T[], artanteile: (t: T) => Artanteile): T[] {
  return [...liste.filter((t) => istSelten(artanteile(t))), ...liste.filter((t) => !istSelten(artanteile(t)))];
}

/** Artanteile des Nachwuchses eines Paares (auch mit Deckrüden), für den Hybridnamen in der Vorschau. */
export function nachwuchsAnteile(stand: Spielstand, mutterId: string, vaterId: string): Artanteile | null {
  const s = mitPartner(stand, vaterId);
  const m = s.drachen[mutterId], v = s.drachen[vaterId];
  return m && v ? artanteileNachwuchs(m.artanteile, v.artanteile) : null;
}

// ---------------------------------------------------------------- Prognose

/** Warum es keine Zuchtziele gibt (`artBezeichnung`, `artMischung`): Mischlinge und Arten ohne Standard. */
export function ohneZuchtzieleText(art: string, mischung: string | null): string {
  return mischung !== null ? `Ein ${art} hat keine Zuchtziele.` : `Für ${art} gibt es noch keinen Standard.`;
}

/** „doppelt 25 % · einfach 50 %“; was nicht vorkommt, fehlt. */
const anteileText = (teile: readonly { wort: string; anteil: number; zusatz?: string }[]): string =>
  teile.filter((t) => t.anteil > 0).map((t) => `${t.wort} ${formatAnteil(t.anteil)}${t.zusatz ?? ''}`).join(' · ');

const kopienText = (k: KopienAnteile): string =>
  anteileText([{ wort: 'doppelt', anteil: k.doppelt }, { wort: 'einfach', anteil: k.einfach }, { wort: 'gar nicht', anteil: k.ohne }]);

/** Wie oft ein Kind das Ideal-Gen trägt, je Zeile ein Text: eine für alle Kinder oder je eine für Söhne und Töchter. */
export function aussichtZeilen(a: ZuchtzielAussicht): string[] {
  switch (a.art) {
    case 'alle': return [kopienText(a)];
    case 'nachGeschlecht': return [
      `Söhne: ${kopienText(a.soehne)}`,
      `Töchter: ${anteileText([{ wort: 'einfach', anteil: a.toechter.voll, zusatz: ', wirkt voll' }, { wort: 'gar nicht', anteil: a.toechter.ohne }])}`,
    ];
    default: return a satisfies never;
  }
}

/** Mengengene: „von der Mutter scheu oder mutig · vom Vater vorsichtig“. */
export function anlagenText(a: ElternAnlagen): string {
  return `von der Mutter ${a.mutter.join(' oder ')}${a.mutterNurSoehne ? ', nur an Söhne' : ''} · vom Vater ${a.vater.join(' oder ')}`;
}

// ---------------------------------------------------------------- Gelege

/**
 * Die Eier eines Geleges (gleiche Eltern, gleiche Legewoche) – im Nest wie in der Eierkiste, nach Ei-ID. Das
 * gefragte Ei ist immer dabei; gibt es es nicht mehr, ist die Liste leer.
 */
export function gelegeVon(stand: Spielstand, eiId: string): EiInfo[] {
  const eier = bruthausInfo(stand).eier;
  const ei = eier.find((e) => e.id === eiId);
  if (!ei) return [];
  return eier
    .filter((e) => e.mutter.id === ei.mutter.id && e.vater.id === ei.vater.id && e.gelegt === ei.gelegt)
    .sort((a, b) => idNummer(a.id) - idNummer(b.id));
}

const idNummer = (id: string): number => Number(/\d+/.exec(id)?.[0] ?? 0);

/** Farbname eines Farbtons (Schale, grob in Worten). */
function farbname(h: number, s: number, l: number): string {
  if (l >= 0.88 && s < 0.25) return 'fast weiß';
  if (s < 0.12) return l > 0.7 ? 'hellgrau' : l > 0.45 ? 'grau' : 'dunkelgrau';
  const ton = h < 14 ? 'rot' : h < 26 ? 'rostrot' : h < 40 ? 'braun' : h < 58 ? 'gelb' : h < 80 ? 'olivgrün' : h < 140 ? 'grün'
    : h < 175 ? 'türkis' : h < 205 ? 'blau' : h < 255 ? 'blauviolett' : h < 300 ? 'violett' : h < 340 ? 'rosa' : 'rot';
  return l > 0.78 ? `hell${ton}` : l < 0.42 ? `dunkel${ton}` : ton;
}

const MUSTER_TEXT: Readonly<Record<EiAussehen['muster'], string>> = {
  glatt: 'ohne Zeichnung', gesprenkelt: 'gesprenkelt', gestreift: 'gestreift', marmoriert: 'marmoriert',
};

/**
 * Was man an der Schale lesen kann, ohne Gerät: Farbe, Zeichnung (mit ihrer Stärke), Glanz, Größe und Form – in
 * Worten, wie es das Bild zeigt („hellgelb, kräftig gesprenkelt, glänzend, rundlich“).
 */
export function schaleText(ei: EiAussehen): string {
  const teile = [farbname(ei.schale.h, ei.schale.s, ei.schale.l)];
  if (ei.muster === 'glatt') teile.push('glatt, ohne Zeichnung');
  else teile.push(`${ei.kontrast >= 0.6 ? 'kräftig ' : ei.kontrast < 0.3 ? 'zart ' : ''}${MUSTER_TEXT[ei.muster]}`);
  if (ei.glanz >= 0.5) teile.push('schimmernd');
  else if (ei.glanz >= 0.25) teile.push('glänzend');
  teile.push(ei.form >= 0.78 ? 'rundlich' : ei.form <= 0.66 ? 'länglich' : 'eiförmig');
  return teile.join(', ');
}

// ---------------------------------------------------------------- Partner

export interface PartnerWahl {
  readonly id: string;
  readonly name: string;
  readonly art: PartnerArt;
  /** Aussehen zum Zeichnen (nur Sichtbares). */
  readonly aussehen: Aussehen;
  /** Kurz in Worten: Art, Halter bzw. Gestüt, Gebühr. */
  readonly zusatz: string;
  readonly gebuehr: number;
  /** Deckrüde hat in dieser Jahreszeit schon gedeckt. */
  readonly genutzt: boolean;
}

export const PARTNER_GRUPPE: Readonly<Record<PartnerArt, string>> = {
  eigen: 'Eigene Männchen',
  rueckdeckung: 'Rückdecker',
  deckrued: 'Deckrüden',
};

/**
 * Wer als Vater in Frage kommt: eigene Männchen im Stall (ab dem Jungdrachen), eingetragene, zuchtreife Männchen bei
 * Haltern (Rückdeckung) und die Deckrüden der Jahreszeit – je mit Aussehen und Gebühr. Ob eine Verpaarung geht,
 * sagt `pruefeVerpaarung`.
 */
export function partnerListe(stand: Spielstand): PartnerWahl[] {
  const eigene = stallDrachen(stand)
    .filter((d) => d.geschlecht === 'maennlich' && lebensphase(d, stand.woche) !== 'schluepfling' && !d.kinderstube)
    .map((d): PartnerWahl => ({
      id: d.id, name: kurzname(d), art: 'eigen', aussehen: aussehenVon(d, stand.woche), gebuehr: 0, genutzt: false,
      zusatz: istUnterwegs(stand, d.id) ? 'unterwegs' : istZuchtreif(d, stand.woche) ? 'im Stall' : 'im Stall, noch nicht zuchtreif',
    }));
  const rueck = zuchtbuch(stand).filter((e) => e.rueckdecker).map((e): PartnerWahl => ({
    id: e.id, name: e.rufname, art: 'rueckdeckung', aussehen: e.aussehen, gebuehr: RUECKDECKUNG.gebuehr, genutzt: false,
    zusatz: `bei ${e.halter?.name ?? 'einem Halter'}, Rückdeckung ${RUECKDECKUNG.gebuehr} Gold`,
  }));
  const fremd = deckkatalog(stand).map((d): PartnerWahl => ({
    id: d.id, name: d.rufname, art: 'deckrued', aussehen: d.aussehen, gebuehr: d.gebuehr, genutzt: d.genutzt,
    zusatz: `${d.art}, Deckgebühr ${d.gebuehr} Gold${d.genutzt ? ', deckt erst nächste Jahreszeit' : ''}`,
  }));
  return [...eigene, ...rueck, ...fremd];
}

/** Rückdeckungen, die in diesem Spieljahr noch möglich sind. */
export const rueckdeckungenUebrig = (stand: Spielstand): number => Math.max(0, RUECKDECKUNG.jeJahr - rueckdeckungenImJahr(stand));

// ---------------------------------------------------------------- Linie: Orte, Verwandtschaft, Inzucht

/** Wohnort in der Linie: Wort und Piktogramm (nie nur Farbe). */
export function ortText(e: Pick<LinienEintrag, 'ort' | 'halter'>): { text: string; kurz: string; zeichen: string } {
  const ORTE: Readonly<Record<LinienOrt, { text: string; kurz: string; zeichen: string }>> = {
    box: { text: 'im Stall', kurz: 'Stall', zeichen: 'stall' },
    notunterbringung: { text: 'in der Notunterbringung', kurz: 'Notunterbringung', zeichen: 'warnung' },
    bruthaus: { text: 'im Nest im Bruthaus', kurz: 'Nest', zeichen: 'ei' },
    kinderstube: { text: 'in der Kinderstube', kurz: 'Kinderstube', zeichen: 'ei' },
    sonnenwiese: { text: 'auf der Sonnenwiese', kurz: 'Wiese', zeichen: 'stern' },
    halter: { text: 'bei einem Halter', kurz: 'Halter', zeichen: 'person' },
    verabschiedet: { text: 'verabschiedet', kurz: 'verabschiedet', zeichen: 'kreuz' },
  };
  const o = ORTE[e.ort];
  if (e.ort === 'halter' && e.halter) return { ...o, text: `bei ${e.halter.name}${e.halter.ort ? ` in ${e.halter.ort}` : ''}`, kurz: e.halter.name };
  return o;
}

/** Inzucht in Worten (Stufen nach dem Inzuchtkoeffizienten; ab 25 % zählt ein Tier nicht mehr für den Farbschlag). */
export function inzuchtStufe(f: number): { stufe: 'keine' | 'gering' | 'merklich' | 'hoch' | 'sehrHoch'; text: string } {
  if (f < 0.005) return { stufe: 'keine', text: 'keine' };
  if (f < 0.0625) return { stufe: 'gering', text: 'gering' };
  if (f < 0.125) return { stufe: 'merklich', text: 'merklich' };
  if (f < 0.25) return { stufe: 'hoch', text: 'hoch' };
  return { stufe: 'sehrHoch', text: 'sehr hoch' };
}

/**
 * Wie zwei Tiere der Linie verwandt sind, in Worten aus Sicht von `b` gegenüber `a` („Mutter“, „Kind“,
 * „Vollgeschwister“, „Halbgeschwister“, „Großvater“, „Enkelin“ …) oder `null`, wenn nicht nah verwandt.
 */
export function beziehung(linie: readonly Pick<LinienEintrag, 'id' | 'eltern' | 'geschlecht'>[], a: string, b: string): string | null {
  if (a === b) return null;
  const nach = new Map(linie.map((e) => [e.id, e]));
  const eltern = (id: string): [string | null, string | null] => {
    const e = nach.get(id);
    return [e?.eltern.mutter?.id ?? null, e?.eltern.vater?.id ?? null];
  };
  const w = nach.get(b)?.geschlecht === 'weiblich';
  const [am, av] = eltern(a);
  const [bm, bv] = eltern(b);
  if (b === am || b === av) return w ? 'Mutter' : 'Vater';
  if (a === bm || a === bv) return w ? 'Tochter' : 'Sohn';
  const gemeinsam = [am, av].filter((x) => x && (x === bm || x === bv)).length;
  if (gemeinsam === 2) return w ? 'Vollschwester' : 'Vollbruder';
  if (gemeinsam === 1) return w ? 'Halbschwester' : 'Halbbruder';
  const grosseltern = [am, av].flatMap((x) => (x ? eltern(x) : [])).filter(Boolean);
  if (grosseltern.includes(b)) return w ? 'Großmutter' : 'Großvater';
  const enkelVon = [bm, bv].flatMap((x) => (x ? eltern(x) : [])).filter(Boolean);
  if (enkelVon.includes(a)) return w ? 'Enkelin' : 'Enkel';
  // Tante/Onkel: Geschwister eines Elternteils von a
  const geschwister = (x: string, y: string): boolean => {
    const [xm, xv] = eltern(x);
    const [ym, yv] = eltern(y);
    return x !== y && [xm, xv].some((p) => p && (p === ym || p === yv));
  };
  if ([am, av].some((p) => p && geschwister(p, b))) return w ? 'Tante' : 'Onkel';
  if ([bm, bv].some((p) => p && geschwister(p, a))) return w ? 'Nichte' : 'Neffe';
  if ([am, av].some((p) => p && [bm, bv].some((q) => q && geschwister(p, q)))) return w ? 'Cousine' : 'Cousin';
  return null;
}

/** Inzucht, die ein gemeinsames Kind zweier Tiere hätte (Verwandtschaft als Zahl); Deckrüden über `mitPartner`. */
export function inzuchtEinesKindes(stand: Spielstand, mutter: string, vater: string): number {
  try {
    return erwarteteInzucht(mitPartner(stand, vater).stammbaum, mutter, vater);
  } catch {
    return 0;
  }
}

const URSPRUNG = { start: 'Gründer', markt: 'Zukauf', zucht: 'Ursprung' } as const satisfies Readonly<Record<Drache['herkunft'], string>>;

/** Wie die Spur eines Allels endet, in Worten: Ursprung, Mutation oder die Grenze des Wissens. */
export function spurEndeText(stand: Spielstand, spur: AllelSpur): string {
  switch (spur.ende) {
    case 'ursprung': {
      const d = stand.drachen[spur.stationen.at(-1)?.id ?? ''];
      return !d ? 'Ursprung' : d.status === 'fremd' ? 'Deckrüde' : URSPRUNG[d.herkunft];
    }
    case 'mutation': return 'hier neu entstanden';
    case 'unbekannt': return 'davor unbekannt';
    default: return spur.ende satisfies never;
  }
}

/** Kinder eines Tiers in der Linie (nach ID). */
export function kinderVon(linie: readonly LinienEintrag[], id: string): LinienEintrag[] {
  return linie.filter((e) => e.eltern.mutter?.id === id || e.eltern.vater?.id === id);
}

/** Generationen der Linie, jüngste zuletzt: `[[generation, tiere], …]`. */
export function nachGeneration(linie: readonly LinienEintrag[]): [number, LinienEintrag[]][] {
  const gruppen = new Map<number, LinienEintrag[]>();
  for (const e of linie) gruppen.set(e.generation, [...(gruppen.get(e.generation) ?? []), e]);
  return [...gruppen.entries()].sort((a, b) => a[0] - b[0]);
}

export const generationText = (g: number): string => (g === 0 ? 'Gründer und Zukäufe' : `${g}. Generation`);

/**
 * Wen ein neuer Eintrag bei vollem Buch ablöst: der älteste Eintrag (so rechnet auch der Kern, `eintragGrund`), aber
 * lieber kein Rückdecker, solange es andere gibt.
 */
export function ersatzVorschlag(stand: Spielstand, linie: readonly LinienEintrag[] = zuchtbuch(stand)): string | undefined {
  const nach = new Map(linie.map((e) => [e.id, e]));
  const eingetragen = stand.zucht.zuchtbuch.filter((id) => nach.has(id));
  return eingetragen.find((id) => !nach.get(id)!.lebt) ?? eingetragen.find((id) => !nach.get(id)!.rueckdecker) ?? eingetragen[0];
}
