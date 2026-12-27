/**
 * Zuchttausch mit Rivalen (ADR 0053): ein eigenes Ei gegen ein Ei aus der Linie eines Züchters. Das Angebot folgt allein
 * aus Weltsamen, Rivale und Spieljahr (eigene Zufallsströme) und steht nicht im Spielstand. Eltern sind das
 * Aushängeschild des Jahres und ein Partner aus demselben Gestüt. Erst der Tausch setzt sie als fremde Tiere ein, samt der
 * Linie des Aushängeschilds im Stammbaum: So gelten Eier desselben Züchters als verwandt.
 */
import { type Stammbaum, trageEin } from '../abstammung.ts';
import type { EiAussehen } from '../aussehen.ts';
import { ausdruecken } from '../genetik/phaenotyp.ts';
import { verpaare } from '../genetik/vererbung.ts';
import { SPIEL_ART, type SpielArt } from './daten/arten.ts';
import { AUSHAENGESCHILD, VERHAELTNIS_STUFE, VERHAELTNIS_STUFEN } from './daten/rivalen.ts';
import type { RivaleId } from './daten/wettbewerb.ts';
import { TAUSCH, TAUSCH_GRUENDE, TAUSCH_TEXTE } from './daten/zuchttausch.ts';
import { mitLebensbuch } from './drachenleben.ts';
import { eiAussehen } from './eier.ts';
import { erzeugeWildDrache, idealAllele } from './erzeugung.ts';
import { absoluteWoche, begrenzteMap, festerZufall, fuelleText, idNummer, kalender, mitDrache, zufallsname } from './grundlagen.ts';
import { type Aushaengeschild, aushaengeschild, aushaengeschildGeneration, rivalenGestuet } from './rivalen.ts';
import { schreibeTauschbrief } from './rivalen-post.ts';
import { mitVerhaeltnis, rivalenVerhaeltnis } from './rivalen-verhaeltnis.ts';
import { type Drache, type Ei, type Spielstand, Spielfehler } from './typen.ts';
import { eiErloes, fremdesEi } from './zucht.ts';

// ---------------------------------------------------------------- Angebot

/** Ein Gelege, das ein Rivale in einem Spieljahr zum Tausch stellt. Rohdaten mit Genom, nicht anzeigen. */
interface Tauschgelege {
  readonly schild: Aushaengeschild;
  readonly partner: Drache;
  readonly mutter: Drache;
  readonly vater: Drache;
}

const GELEGE = begrenzteMap<string, Tauschgelege>(100);

/** Eltern des Tauschgeleges: das Aushängeschild des Jahres und ein fester Partner; `null` bei Gestüten ohne Züchter. */
function tauschgelege(seed: number, id: RivaleId, jahr: number): Tauschgelege | null {
  const schild = aushaengeschild(seed, id, jahr)?.schild;
  if (!schild) return null;
  return GELEGE.hole(`${seed}:${id}:${jahr}`, () => {
    const z = festerZufall(seed, `zuchttausch:${id}:${jahr}`);
    const rufname = zufallsname(z);
    const partner: Drache = {
      ...erzeugeWildDrache(schild.art, z, {
        id: `T-${id}-${jahr}`, name: `${rufname}, ${schild.gestuet}`, rufname, woche: absoluteWoche(jahr, 1), alter: TAUSCH.partnerAlter,
        herkunft: 'markt', geschlecht: schild.geschlecht === 'weiblich' ? 'maennlich' : 'weiblich',
        genotypen: idealAllele(schild.art, z, AUSHAENGESCHILD.idealAllele, AUSHAENGESCHILD.reinerbigChance).genotypen,
        bindung: AUSHAENGESCHILD.bindung, trainiert: AUSHAENGESCHILD.trainiert, erfahrung: AUSHAENGESCHILD.erfahrung,
      }),
      status: 'fremd',
    };
    const [mutter, vater] = schild.geschlecht === 'weiblich' ? [schild.drache, partner] : [partner, schild.drache];
    return { schild, partner, mutter, vater };
  });
}

/** Das `nr`-te Ei (ab 0) eines Tauschgeleges, unter der Kennung `eiId`; außer der Kennung hängt nichts von ihr ab. */
function tauschEi(seed: number, id: RivaleId, jahr: number, gelege: Tauschgelege, nr: number, eiId: string, woche: number): Ei {
  const z = festerZufall(seed, `zuchttausch:${id}:${jahr}:${nr}`);
  let genom = verpaare(gelege.mutter.genom, gelege.vater.genom, z, { kindId: eiId }).genom;
  for (let versuch = 1; versuch < TAUSCH.versuche && ausdruecken(genom).erkrankungen.length > 0; versuch++) {
    genom = verpaare(gelege.mutter.genom, gelege.vater.genom, z, { kindId: eiId }).genom;
  }
  return fremdesEi(
    { id: eiId, genom, musterSeed: Math.floor(z.zahl() * 2 ** 31), mutter: gelege.mutter.id, vater: gelege.vater.id }, gelege.schild.art, woche,
  );
}

/** Ein angebotenes Ei: nur, was man ihm ohne Gerät ansieht. */
export interface TauschEiInfo {
  readonly nr: number;
  readonly aussehen: EiAussehen;
}

export interface Tauschangebot {
  readonly rivale: RivaleId;
  readonly art: SpielArt;
  /** Rufnamen der Eltern; `schild` nennt, welcher das Aushängeschild ist. */
  readonly mutter: string;
  readonly vater: string;
  readonly schild: string;
  readonly eier: readonly TauschEiInfo[];
  /** So viel muss die Gegengabe mindestens bringen (Erlös beim Halter). */
  readonly mindestwert: number;
}

/** Mindestruf für Eier dieser Art (seltene Arten wie bei Händler und Deckkatalog). */
function rufFuerArt(art: SpielArt): number {
  const v = SPIEL_ART[art].verbreitung;
  switch (v.art) {
    case 'verbreitet': return 0;
    case 'selten': return v.abRuf;
    default: { const _erschoepfend: never = v; return _erschoepfend; }
  }
}

/** Rivalen, mit denen das Gestüt im laufenden Spieljahr schon getauscht hat (je Rivale höchstens ein Tausch im Jahr). */
function getauschtImJahr(stand: Spielstand): RivaleId[] {
  const jahr = kalender(stand.woche).jahr;
  return (Object.entries(stand.rivalen.tausch ?? {}) as [RivaleId, number][]).filter(([, w]) => kalender(w).jahr === jahr).map(([id]) => id);
}

/** Warum dieser Rivale gerade gar nicht tauscht (unabhängig von den Eiern), oder `null`. */
export function tauschGrund(stand: Spielstand, id: RivaleId): string | null {
  const v = rivalenVerhaeltnis(stand, id);
  const gelege = tauschgelege(stand.zufall.seed, id, kalender(stand.woche).jahr);
  if (!v || !gelege) return TAUSCH_GRUENDE.unbekannt;
  if (TAUSCH.eier[v.stufe] === 0) {
    const ab = VERHAELTNIS_STUFEN.find((x) => TAUSCH.eier[x] > 0)!;
    return fuelleText(TAUSCH_GRUENDE.verhaeltnis, null, { stufe: VERHAELTNIS_STUFE[ab].name });
  }
  const ruf = rufFuerArt(gelege.schild.art);
  if (stand.gestuet.ruf < ruf) return fuelleText(TAUSCH_GRUENDE.ruf, null, { ruf: String(ruf) });
  const getauscht = getauschtImJahr(stand);
  if (getauscht.includes(id)) return TAUSCH_GRUENDE.schonGetauscht;
  if (getauscht.length >= TAUSCH.jeJahr) return fuelleText(TAUSCH_GRUENDE.jahresgrenze, null, { anzahl: String(TAUSCH.jeJahr) });
  return null;
}

/** Was dieser Rivale im laufenden Spieljahr zum Tausch stellt; `null`, wenn er nicht tauscht (`tauschGrund`). */
export function tauschangebot(stand: Spielstand, id: RivaleId): Tauschangebot | null {
  const v = rivalenVerhaeltnis(stand, id);
  if (!v || tauschGrund(stand, id)) return null;
  const { jahr } = kalender(stand.woche);
  const gelege = tauschgelege(stand.zufall.seed, id, jahr)!;
  const eier = Array.from({ length: TAUSCH.eier[v.stufe] }, (_, nr) => tauschEi(stand.zufall.seed, id, jahr, gelege, nr, `${gelege.partner.id}-${nr}`, stand.woche));
  return {
    rivale: id, art: gelege.schild.art, mutter: gelege.mutter.rufname, vater: gelege.vater.rufname, schild: gelege.schild.name,
    eier: eier.map((e, nr) => ({ nr, aussehen: eiAussehen(e) })),
    mindestwert: eiErloes(stand, eier[0]!),
  };
}

// ---------------------------------------------------------------- Gegengabe und Tausch

/** Warum ein Rivale dieses Ei nicht als Gegengabe nimmt, oder `null`. Fragt nie nach Genen (verriete sie). */
export function pruefeGegengabe(stand: Spielstand, angebot: Pick<Tauschangebot, 'mindestwert'>, eiId: string): string | null {
  const e = stand.eier[eiId];
  if (!e) return TAUSCH_GRUENDE.eiFehlt;
  if (e.zustand !== 'gelagert') return TAUSCH_GRUENDE.imNest;
  if (stand.drachen[e.mutter]?.status === 'fremd') return TAUSCH_GRUENDE.fremdeZucht;
  return eiErloes(stand, e) < angebot.mindestwert ? fuelleText(TAUSCH_GRUENDE.zuWenigWert, null, { gold: String(angebot.mindestwert) }) : null;
}

/** Die ungebrüteten Eier mit dem Grund, warum sie als Gegengabe nicht taugen (`null` = angenommen); älteste zuerst. */
export function gegengaben(stand: Spielstand, angebot: Pick<Tauschangebot, 'mindestwert'>): { readonly eiId: string; readonly grund: string | null }[] {
  return Object.values(stand.eier).filter((e) => e.zustand === 'gelagert')
    .sort((a, b) => a.gelegt - b.gelegt || idNummer(a.id) - idNummer(b.id))
    .map((e) => ({ eiId: e.id, grund: pruefeGegengabe(stand, angebot, e.id) }));
}

/** Prüft einen Tausch: Ei `nr` des Angebots gegen das eigene Ei `eiId`; Grund oder `null`. */
export function pruefeZuchttausch(stand: Spielstand, id: RivaleId, nr: number, eiId: string): string | null {
  const grund = tauschGrund(stand, id);
  if (grund) return grund;
  const angebot = tauschangebot(stand, id)!;
  if (!angebot.eier.some((e) => e.nr === nr)) return TAUSCH_GRUENDE.keinAngebot;
  return pruefeGegengabe(stand, angebot, eiId);
}

/** Kennung der Eltern eines Aushängeschilds im Stammbaum: der Vorgänger; sein Partner ist unbekannt (nicht verwandt). */
function elternImStammbaum(vorgaenger: Aushaengeschild | null): { readonly mutter: string | null; readonly vater: string | null } {
  if (!vorgaenger) return { mutter: null, vater: null };
  return vorgaenger.geschlecht === 'weiblich' ? { mutter: vorgaenger.drache.id, vater: null } : { mutter: null, vater: vorgaenger.drache.id };
}

/**
 * Setzt die Eltern des Tauschgeleges als fremde Tiere ein: Partner, Aushängeschild und dessen Vorgänger (als Großelter
 * sichtbar). Der Stammbaum kennt die ganze Linie bis zum Begründer.
 */
function mitTauscheltern(stand: Spielstand, gelege: Tauschgelege): Spielstand {
  const seed = stand.zufall.seed;
  const { schild, partner } = gelege;
  const eintrag = { woche: stand.woche, art: 'ankunft' as const, text: fuelleText(TAUSCH_TEXTE.linie, null, { gestuet: schild.gestuet }) };
  let stammbaum: Stammbaum = stand.stammbaum;
  let vorgaenger: Aushaengeschild | null = null;
  let s = stand;
  for (let g = 0; g <= schild.generation; g++) {
    const glied: Aushaengeschild = aushaengeschildGeneration(seed, schild.rivale, g)!;
    const eltern = elternImStammbaum(vorgaenger);
    if (!stammbaum[glied.drache.id]) stammbaum = trageEin(stammbaum, glied.drache.id, eltern);
    // Als Tier stehen nur das Aushängeschild und sein Vorgänger im Stand; Eltern nennt nur, wessen Eltern auch dort stehen.
    if (g >= schild.generation - 1 && !s.drachen[glied.drache.id]) {
      s = mitDrache(s, mitLebensbuch({ ...glied.drache, ...(g === schild.generation ? eltern : {}) }, eintrag));
    }
    vorgaenger = glied;
  }
  return mitDrache({ ...s, stammbaum: trageEin(stammbaum, partner.id) }, mitLebensbuch(partner, eintrag));
}

/**
 * Tauscht das eigene Ei `eiId` gegen Ei `nr` des Rivalen. Das neue Ei liegt danach wie frisch gelegt in der Eierkiste, die
 * dadurch nie voller wird; das Verhältnis wächst, und der Züchter schreibt dazu.
 */
export function tauscheEi(stand: Spielstand, id: RivaleId, nr: number, eiId: string): { stand: Spielstand; ei: Ei } {
  const grund = pruefeZuchttausch(stand, id, nr, eiId);
  if (grund) throw new Spielfehler('tauschNichtMoeglich', grund);
  const { jahr } = kalender(stand.woche);
  const gelege = tauschgelege(stand.zufall.seed, id, jahr)!;
  const { [eiId]: gegeben, ...eier } = stand.eier;
  const ei = tauschEi(stand.zufall.seed, id, jahr, gelege, nr, `D${stand.naechsteNummer}`, stand.woche);
  let s = mitTauscheltern({ ...stand, naechsteNummer: stand.naechsteNummer + 1 }, gelege);
  s = { ...s, eier: { ...eier, [ei.id]: ei }, rivalen: { ...s.rivalen, tausch: { ...s.rivalen.tausch, [id]: stand.woche } } };
  const mutter = s.drachen[gegeben!.mutter];
  if (mutter) {
    s = mitDrache(s, mitLebensbuch(mutter, { woche: s.woche, art: 'nachkommen', text: fuelleText(TAUSCH_TEXTE.mutter, null, { gestuet: rivalenGestuet(id) }) }));
  }
  s = mitVerhaeltnis(s, id, TAUSCH.verhaeltnis);
  const v = rivalenVerhaeltnis(s, id)!;
  return { stand: schreibeTauschbrief(s, id, gelege.partner.rufname, [`Verhältnis +${TAUSCH.verhaeltnis}, ${v.name}`]), ei };
}
