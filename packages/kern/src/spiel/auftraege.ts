/**
 * Lieferaufträge und Deckanfragen per Brief (ADR 0035):
 *
 * - **Lieferaufträge:** Kunden aus der Region wünschen sich einen Drachen mit 1–2 sichtbaren Merkmalen (Farbe, Muster,
 *   Hörner, Rücken, Schwanz, Schillern, Geschlecht) und optional einer bestimmten Art bis zu einer Frist. Keine
 *   Leistungsaufträge. Lohn: mäßiges Gold, Ruf und häufig eine besondere Dreingabe (Andenken fürs Trophäenzimmer,
 *   seltenes Ei, kostenloses Deckrecht im Deckkatalog oder ein fehlender Gegenstand). Höchstens zwei aktive Aufträge
 *   zugleich; angenommene Aufträge erscheinen an der Pinnwand.
 * - **Deckanfragen:** Nachbargestüte fragen per Brief nach einem zuchtreifen eigenen Männchen für eine Woche. Annehmen
 *   bringt sofort die Deckgebühr (höher mit Qualität und Titeln), das Männchen ist eine Woche abwesend (`unterwegs.ts`),
 *   kehrt danach mit +1 Ruf und Lebensbuch-Eintrag zurück.
 */
import type { Aussehen, HornTyp, MusterTyp, RueckenTyp, SchwanzSpitze } from '../aussehen.ts';
import { trageEin } from '../abstammung.ts';
import { ARTEN } from '../daten/arten.ts';
import { HORN_TYP_JE_ALLEL } from '../daten/loci.ts';
import { artFrequenzen } from '../genetik/gruender.ts';
import { GEN_KATALOG } from '../genetik/katalog.ts';
import { ausdruecken } from '../genetik/phaenotyp.ts';
import { verpaare } from '../genetik/vererbung.ts';
import type { Zufall } from '../zufall.ts';
import { GEGENSTAENDE, GEGENSTAND_IDS, type GegenstandId } from './daten/abenteuer.ts';
import { SELTENE_ARTEN, SPIEL_ART, type SpielArt, VERBREITETE_ARTEN } from './daten/arten.ts';
import {
  AUFTRAGGEBER, AUFTRAG_ANDENKEN, AUFTRAG_REGELN, AUFTRAG_TEXTE, DECKANFRAGE_REGELN, DECK_ANFRAGER,
  FARBFAMILIEN, FARBFAMILIE_TEXT, GESCHLECHT_WUNSCH_TEXT, HORN_WUNSCH_TEXT, MUSTER_WUENSCHE, MUSTER_WUNSCH_TEXT,
  RUECKEN_WUNSCH_TEXT, SCHWANZ_WUNSCH_TEXT, beiGestuet, type Farbfamilie, type MusterWunsch,
} from './daten/auftraege.ts';
import { BESONDERE_FUNDSTUECKE, type FundstueckId } from './daten/trophaeenzimmer.ts';
import { ABGABE_TEXTE, MARKT } from './daten/wirtschaft.ts';
import { mitLebensbuch } from './drachenleben.ts';
import { erzeugeWildDrache, idealAllele } from './erzeugung.ts';
import { besitztFundstueck, nimmFundstueckAuf } from './fundstuecke.ts';
import {
  artBezeichnung, aussehenVon, eigeneDrachen, festerZufall, fuelleText, gibZuwendungFrei, hauptart, istEigen, istZuchtreif, letzterImStall,
  kalender, lebensphase, mitDrache, stallDrachen, zufallsname,
} from './grundlagen.ts';
import { qualitaet } from './markt.ts';
import { briefschluss, schreibeBrief } from './post.ts';
import { preisNachGrad, stellwerte } from './stellwerte.ts';
import { zuchtRuf } from './wettbewerb-ruf.ts';
import {
  type AuftragDreingabe, type AuftragLohn, type AuftragsStand, type AuftragWunsch, type AussehensWunsch, type Deckanfrage,
  type Drache, type Ei, type Ereignis, type Lieferauftrag,
  type Spielstand, Spielfehler,
} from './typen.ts';
import { abwesenheitsGrund } from './unterwegs.ts';

/** Bedeutung des fehlenden Felds `Spielstand.auftraege`. */
export const KEINE_AUFTRAEGE: AuftragsStand = {
  lieferauftraege: [],
  deckanfragen: [],
  deckrechte: 0,
  naechsteId: 1,
  letzterAuftragWoche: -99,
  letzteDeckanfrageWoche: -99,
};

export function auftraegeVon(stand: Spielstand): AuftragsStand {
  return stand.auftraege;
}

function mitAuftraegen(stand: Spielstand, a: AuftragsStand): Spielstand {
  return { ...stand, auftraege: a };
}

/** Zahl der verdienten kostenlosen Deckrechte für den Deckkatalog. */
export function deckrechteVon(stand: Spielstand): number {
  return auftraegeVon(stand).deckrechte;
}

/** Aktive (angebotene oder angenommene) Lieferaufträge. */
export function aktiveLieferauftraege(stand: Spielstand): readonly Lieferauftrag[] {
  return auftraegeVon(stand).lieferauftraege.filter((a) => a.status === 'offen' || a.status === 'angenommen');
}

/** Angenommene Lieferaufträge (für Pinnwand und Übersicht). */
export function angenommeneLieferauftraege(stand: Spielstand): readonly Lieferauftrag[] {
  return auftraegeVon(stand).lieferauftraege.filter((a) => a.status === 'angenommen');
}

/** Offene oder gerade laufende Deckanfragen. */
export function aktiveDeckanfragen(stand: Spielstand): readonly Deckanfrage[] {
  return auftraegeVon(stand).deckanfragen.filter((d) => d.status === 'offen' || d.status === 'unterwegs');
}

// ---------------------------------------------------------------- Merkmalsprüfung & Beschreibungen

/** Prüft, ob ein sichtbares Aussehen eine Farbfamilie trifft. */
export function trifftFarbfamilie(aussehen: Aussehen, familie: Farbfamilie): boolean {
  const { h, s, l } = aussehen.farbe;
  switch (familie) {
    case 'hell': return l >= 0.65 || s < 0.16;
    case 'dunkel': return l <= 0.32;
    case 'rot': return s >= 0.18 && l > 0.22 && l < 0.78 && (h < 35 || h >= 330);
    case 'gold': return s >= 0.18 && l > 0.25 && l < 0.80 && h >= 35 && h < 75;
    case 'gruen': return s >= 0.18 && l > 0.22 && l < 0.78 && h >= 75 && h < 170;
    case 'blau': return s >= 0.18 && l > 0.22 && l < 0.78 && h >= 170 && h < 330;
    default: return familie satisfies never;
  }
}

/** Prüft, ob ein Drache einen einzelnen Merkmalswunsch erfüllt (nur sichtbares Aussehen / Geschlecht). */
export function erfuelltWunsch(d: Drache, woche: number, wunsch: AuftragWunsch): boolean {
  return wunsch.art === 'geschlecht' ? d.geschlecht === wunsch.wert : trifftAussehen(aussehenVon(d, woche), wunsch);
}

/** Prüft einen Wunsch an ein sichtbares Aussehen. */
export function trifftAussehen(a: Aussehen, wunsch: AussehensWunsch): boolean {
  switch (wunsch.art) {
    case 'farbe': return trifftFarbfamilie(a, wunsch.wert);
    case 'muster':
      return wunsch.wert === 'glatt'
        ? a.muster.kontrast < 0.15
        : a.muster.kontrast >= 0.15 && a.muster.typ === wunsch.wert;
    case 'horn': return a.hornTyp === wunsch.wert;
    case 'ruecken': return a.rueckenTyp === wunsch.wert;
    case 'schwanz': return a.schwanzSpitze === wunsch.wert;
    case 'schillern': return a.schillern >= 0.2;
    default: return wunsch satisfies never;
  }
}

/** Prüft, ob ein Drache Art und alle Wünsche eines Lieferauftrags erfüllt. */
export function erfuelltAuftrag(d: Drache, woche: number, auftrag: Pick<Lieferauftrag, 'drachenArt' | 'wuensche'>): boolean {
  if (auftrag.drachenArt !== null && hauptart(d.artanteile) !== auftrag.drachenArt) return false;
  return auftrag.wuensche.every((w) => erfuelltWunsch(d, woche, w));
}

/** Lesbare Beschreibung eines einzelnen Wunsches. */
export function wunschText(wunsch: AuftragWunsch): string {
  switch (wunsch.art) {
    case 'farbe': return FARBFAMILIE_TEXT[wunsch.wert].name;
    case 'muster': return MUSTER_WUNSCH_TEXT[wunsch.wert];
    case 'horn': return HORN_WUNSCH_TEXT[wunsch.wert];
    case 'ruecken': return RUECKEN_WUNSCH_TEXT[wunsch.wert];
    case 'schwanz': return SCHWANZ_WUNSCH_TEXT[wunsch.wert];
    case 'schillern': return 'schillerndes Schuppenkleid';
    case 'geschlecht': return GESCHLECHT_WUNSCH_TEXT[wunsch.wert];
    default: return wunsch satisfies never;
  }
}

/** Lesbare Zusammenfassung aller Anforderungen eines Auftrags (Art + Wünsche). */
export function auftragWuenscheText(auftrag: Pick<Lieferauftrag, 'drachenArt' | 'wuensche'>): string {
  const teile: string[] = [];
  if (auftrag.drachenArt) teile.push(ARTEN[auftrag.drachenArt].name);
  for (const w of auftrag.wuensche) teile.push(wunschText(w));
  return teile.join(', ');
}

/** Lesbare Beschreibung einer besonderen Dreingabe. */
export function dreingabeText(d: AuftragDreingabe): string {
  switch (d.art) {
    case 'andenken': return `Andenken „${BESONDERE_FUNDSTUECKE[d.fundstueck].name}“`;
    case 'ei': return `seltenes ${ARTEN[d.spielArt].name}-Ei`;
    case 'deckrecht': return 'ein kostenloses Deckrecht im Deckkatalog';
    case 'gegenstand': return GEGENSTAENDE[d.gegenstand].name;
    default: return d satisfies never;
  }
}

/** Lesbare Zusammenfassung des gesamten Lohns. */
export function auftragLohnText(lohn: AuftragLohn): string {
  const teile = [`${lohn.gold} Gold`, ...(lohn.ruf > 0 ? [`+${lohn.ruf} Ruf`] : [])];
  if (lohn.dreingabe) teile.push(dreingabeText(lohn.dreingabe));
  return teile.join(', ');
}

// ---------------------------------------------------------------- Abfragen für die App

export interface LieferauftragKandidat {
  readonly drachenId: string;
  readonly rufname: string;
  readonly art: string;
  readonly grund: string | null;
}

export interface LieferauftragInfo {
  readonly auftrag: Lieferauftrag;
  readonly wuenscheText: string;
  readonly lohnText: string;
  readonly restWochen: number;
  readonly annehmenGrund: string | null;
  readonly kandidaten: readonly LieferauftragKandidat[];
}

export interface DeckanfrageInfo {
  readonly anfrage: Deckanfrage;
  readonly drachenName: string;
  readonly annehmenGrund: string | null;
  readonly restAngebotWochen: number;
}

/** Alle eigenen Stall-Drachen, die den Auftrag grundsätzlich erfüllen (mit Prüfgrund für die Lieferung). */
export function passendeDrachenFuerAuftrag(stand: Spielstand, auftragId: string): LieferauftragKandidat[] {
  const a = auftraegeVon(stand).lieferauftraege.find((x) => x.id === auftragId);
  if (!a) return [];
  return stallDrachen(stand)
    .filter((d) => erfuelltAuftrag(d, stand.woche, a))
    .map((d) => ({
      drachenId: d.id,
      rufname: d.benannt ? d.rufname : d.name,
      art: artBezeichnung(d.artanteile),
      grund: pruefeAuftragLiefern(stand, auftragId, d.id),
    }));
}

/** Alle Informationen zu einem Lieferauftrag (für BriefFenster), oder `null`, falls nicht mehr im Archiv. */
export function auftragInfo(stand: Spielstand, auftragId: string): LieferauftragInfo | null {
  const a = auftraegeVon(stand).lieferauftraege.find((x) => x.id === auftragId);
  if (!a) return null;
  return {
    auftrag: a,
    wuenscheText: auftragWuenscheText(a),
    lohnText: auftragLohnText({ ...a.lohn, ruf: zuchtRuf(stand, a.lohn.ruf).ruf }),
    restWochen: Math.max(0, a.fristWoche - stand.woche),
    annehmenGrund: pruefeAuftragAnnehmen(stand, auftragId),
    kandidaten: a.status === 'angenommen' ? passendeDrachenFuerAuftrag(stand, auftragId) : [],
  };
}

/** Alle Informationen zu einer Deckanfrage (für BriefFenster), oder `null`, falls nicht mehr im Archiv. */
export function deckanfrageInfo(stand: Spielstand, anfrageId: string): DeckanfrageInfo | null {
  const q = auftraegeVon(stand).deckanfragen.find((x) => x.id === anfrageId);
  if (!q) return null;
  const d = stand.drachen[q.drachenId];
  return {
    anfrage: q,
    drachenName: d ? (d.benannt ? d.rufname : d.name) : q.drachenId,
    annehmenGrund: pruefeDeckanfrageAnnehmen(stand, anfrageId),
    restAngebotWochen: Math.max(0, q.angebotBisWoche - stand.woche),
  };
}

// ---------------------------------------------------------------- Aktionen: Lieferaufträge

/** Prüft, ob ein angebotener Lieferauftrag angenommen werden kann. */
export function pruefeAuftragAnnehmen(stand: Spielstand, auftragId: string): string | null {
  const a = auftraegeVon(stand).lieferauftraege.find((x) => x.id === auftragId);
  if (!a) return AUFTRAG_TEXTE.nichtGefunden;
  if (a.status !== 'offen') return AUFTRAG_TEXTE.nichtOffen;
  if (stand.woche > a.angebotBisWoche) return AUFTRAG_TEXTE.fristVorbei;
  const angenommen = angenommeneLieferauftraege(stand).length;
  if (angenommen >= AUFTRAG_REGELN.maxAktiv) return AUFTRAG_TEXTE.zuVieleAktiv;
  return null;
}

/** Nimmt einen angebotenen Lieferauftrag an (erscheint danach an der Pinnwand). */
export function nehmeAuftragAn(stand: Spielstand, auftragId: string): Spielstand {
  const grund = pruefeAuftragAnnehmen(stand, auftragId);
  if (grund) throw new Spielfehler('auftragNichtAnnehmbar', grund);
  const st = auftraegeVon(stand);
  return mitAuftraegen(stand, {
    ...st,
    lieferauftraege: st.lieferauftraege.map((a) => (a.id === auftragId ? { ...a, status: 'angenommen' as const } : a)),
  });
}

/** Lehnt einen offenen Lieferauftrag ab. */
export function lehneAuftragAb(stand: Spielstand, auftragId: string): Spielstand {
  const st = auftraegeVon(stand);
  const a = st.lieferauftraege.find((x) => x.id === auftragId);
  if (!a) throw new Spielfehler('unbekannterAuftrag', AUFTRAG_TEXTE.nichtGefunden);
  if (a.status !== 'offen') throw new Spielfehler('auftragNichtOffen', AUFTRAG_TEXTE.nichtOffen);
  return mitAuftraegen(stand, {
    ...st,
    lieferauftraege: kappeAuftraege(st.lieferauftraege.map((x) => (x.id === auftragId ? { ...x, status: 'abgelehnt' as const } : x))),
  });
}

/** Gibt einen bereits angenommenen Lieferauftrag auf (ohne Rufverlust). */
export function gebeAuftragAuf(stand: Spielstand, auftragId: string): Spielstand {
  const st = auftraegeVon(stand);
  const a = st.lieferauftraege.find((x) => x.id === auftragId);
  if (!a) throw new Spielfehler('unbekannterAuftrag', AUFTRAG_TEXTE.nichtGefunden);
  if (a.status !== 'angenommen') throw new Spielfehler('auftragNichtAngenommen', AUFTRAG_TEXTE.nichtAngenommen);
  return mitAuftraegen(stand, {
    ...st,
    lieferauftraege: kappeAuftraege(st.lieferauftraege.map((x) => (x.id === auftragId ? { ...x, status: 'abgelehnt' as const } : x))),
  });
}

/** Prüft, ob dieser Drache für den angenommenen Lieferauftrag geliefert werden darf. */
export function pruefeAuftragLiefern(stand: Spielstand, auftragId: string, drachenId: string): string | null {
  const a = auftraegeVon(stand).lieferauftraege.find((x) => x.id === auftragId);
  if (!a) return AUFTRAG_TEXTE.nichtGefunden;
  if (a.status !== 'angenommen') return AUFTRAG_TEXTE.nichtAngenommen;
  if (stand.woche > a.fristWoche) return AUFTRAG_TEXTE.fristVorbei;
  const d = stand.drachen[drachenId];
  if (!d || d.status !== 'stall') return AUFTRAG_TEXTE.dracheNichtImStall;
  if (lebensphase(d, stand.woche) === 'schluepfling') return fuelleText(AUFTRAG_TEXTE.dracheZuJung, d);
  if (stand.wettbewerb.offeneStarts.some((x) => x.drachenId === drachenId)) return `${d.rufname} ist für einen Wettbewerb angemeldet.`;
  const weg = abwesenheitsGrund(stand, drachenId);
  if (weg) return weg;
  if (letzterImStall(stand, drachenId)) return ABGABE_TEXTE.letzterDrache;
  if (!erfuelltAuftrag(d, stand.woche, a)) return fuelleText(AUFTRAG_TEXTE.erfuelltNicht, d);
  return null;
}

/** Erzeugt ein seltenes Belohnungs-Ei aus zwei fremden Zuchttieren mit Ideal-Allelen. */
export function erzeugeBelohnungsEi(stand: Spielstand, art: SpielArt, z: Zufall): { stand: Spielstand; ei: Ei } {
  let s = stand;
  const idM = `D${s.naechsteNummer}`;
  const idV = `D${s.naechsteNummer + 1}`;
  const idEi = `D${s.naechsteNummer + 2}`;
  s = { ...s, naechsteNummer: s.naechsteNummer + 3 };

  const idealM = idealAllele(art, z, 2, 0.5).genotypen;
  const idealV = idealAllele(art, z, 2, 0.5).genotypen;
  const nameM = zufallsname(z);
  const nameV = zufallsname(z);
  const mutter: Drache = {
    ...erzeugeWildDrache(art, z, {
      id: idM, name: `${nameM} (Auftragszucht)`, rufname: nameM, kennzeichen: `AZ-${idM}`,
      woche: s.woche, alter: 40, herkunft: 'markt', geschlecht: 'weiblich', genotypen: idealM, bindung: 30, trainiert: 0,
    }),
    status: 'fremd',
  };
  const vater: Drache = {
    ...erzeugeWildDrache(art, z, {
      id: idV, name: `${nameV} (Auftragszucht)`, rufname: nameV, kennzeichen: `AZ-${idV}`,
      woche: s.woche, alter: 40, herkunft: 'markt', geschlecht: 'maennlich', genotypen: idealV, bindung: 30, trainiert: 0,
    }),
    status: 'fremd',
  };
  const zeugung = verpaare(mutter.genom, vater.genom, z, { kindId: idEi });
  const embryo = ausdruecken(zeugungsGenom(zeugung.genom));
  const ei: Ei = {
    id: idEi,
    genom: zeugung.genom,
    musterSeed: Math.floor(z.zahl() * 2 ** 31),
    mutter: idM,
    vater: idV,
    artanteile: { [art]: 1 },
    gelegt: s.woche,
    zustand: 'gelagert',
    brutBeginn: null,
    schlupfWoche: null,
    brutmodus: null,
    vitalitaet: Math.max(0.75, embryo.zucht.schlupfchance),
    fruchtbarkeitsFaktor: 1,
  };
  s = {
    ...s,
    drachen: { ...s.drachen, [idM]: mutter, [idV]: vater },
    stammbaum: trageEin(trageEin(s.stammbaum, idM), idV),
    eier: { ...s.eier, [idEi]: ei },
  };
  return { stand: s, ei };
}

function zeugungsGenom<T>(g: T): T { return g; }

/** Liefert den gewählten Drachen, zahlt Gold, Ruf und Dreingabe aus und markiert den Auftrag als erfüllt. */
export function liefereAuftrag(stand: Spielstand, auftragId: string, drachenId: string): { stand: Spielstand; meldung: string } {
  const grund = pruefeAuftragLiefern(stand, auftragId, drachenId);
  if (grund) throw new Spielfehler('lieferungNichtMoeglich', grund);
  const st = auftraegeVon(stand);
  const auftrag = st.lieferauftraege.find((x) => x.id === auftragId)!;
  const d = stand.drachen[drachenId]!;

  let s = gibZuwendungFrei(stand, drachenId, `${d.rufname} wurde im Lieferauftrag übergeben.`);
  const { kinderstube: _, ...ohneKinderstube } = d;
  const abgabe = mitLebensbuch(
    { ...ohneKinderstube, status: 'verkauft' },
    { woche: s.woche, art: 'abgabe', text: `Für den Lieferauftrag an ${auftrag.kunde} übergeben.` },
  );
  s = mitDrache(s, abgabe);

  // Gold & Ruf (unter dem Deckel für Zucht und Handel)
  const rufLohn = zuchtRuf(s, auftrag.lohn.ruf).ruf;
  s = {
    ...s,
    gestuet: {
      ...s.gestuet,
      geld: Math.round((s.gestuet.geld + auftrag.lohn.gold) * 10) / 10,
      ruf: s.gestuet.ruf + rufLohn,
    },
  };

  // Dreingabe
  let deckrechte = st.deckrechte;
  const dreingabe = auftrag.lohn.dreingabe;
  if (dreingabe) {
    switch (dreingabe.art) {
      case 'andenken': {
        const res = nimmFundstueckAuf(s, dreingabe.fundstueck, drachenId);
        s = res.stand;
        break;
      }
      case 'ei': {
        const z = festerZufall(s.zufall.seed, `auftrag-ei:${auftrag.id}`);
        s = erzeugeBelohnungsEi(s, dreingabe.spielArt, z).stand;
        break;
      }
      case 'deckrecht': {
        deckrechte += 1;
        break;
      }
      case 'gegenstand': {
        if (!s.ausfluege.gegenstaende.includes(dreingabe.gegenstand)) {
          s = { ...s, ausfluege: { ...s.ausfluege, gegenstaende: [...s.ausfluege.gegenstaende, dreingabe.gegenstand] } };
        }
        break;
      }
      default:
        dreingabe satisfies never;
    }
  }

  const aktualisiert = kappeAuftraege(
    st.lieferauftraege.map((x) => (x.id === auftragId ? { ...x, status: 'erfuellt' as const, gelieferterDrache: drachenId } : x)),
  );
  s = mitAuftraegen(s, { ...st, lieferauftraege: aktualisiert, deckrechte, ersterErfuellt: st.ersterErfuellt ?? s.woche });

  const meldung = fuelleText(AUFTRAG_TEXTE.geliefertEreignis, d, {
    kunde: auftrag.kunde,
    lohn: auftragLohnText({ ...auftrag.lohn, ruf: rufLohn }),
  });
  return { stand: s, meldung };
}

// ---------------------------------------------------------------- Aktionen: Deckanfragen

/** Prüft, ob eine offene Deckanfrage angenommen werden kann. */
export function pruefeDeckanfrageAnnehmen(stand: Spielstand, anfrageId: string): string | null {
  const q = auftraegeVon(stand).deckanfragen.find((x) => x.id === anfrageId);
  if (!q) return AUFTRAG_TEXTE.deckNichtGefunden;
  if (q.status !== 'offen') return AUFTRAG_TEXTE.deckNichtOffen;
  if (stand.woche > q.angebotBisWoche) return AUFTRAG_TEXTE.fristVorbei;
  const d = stand.drachen[q.drachenId];
  if (!d || !istEigen(d)) return fuelleText(AUFTRAG_TEXTE.deckDracheWeg, d ?? null);
  if (d.status === 'ruhestand') return fuelleText(AUFTRAG_TEXTE.deckRuhestand, d);
  if (!istZuchtreif(d, stand.woche)) return fuelleText(AUFTRAG_TEXTE.deckNichtZuchtreif, d);
  if (stand.wettbewerb.offeneStarts.some((x) => x.drachenId === d.id)) return fuelleText(AUFTRAG_TEXTE.deckGenannt, d);
  const weg = abwesenheitsGrund(stand, d.id);
  if (weg) return weg;
  return null;
}

/** Nimmt eine Deckanfrage an: Deckgebühr sofort gutgeschrieben, Drache ist 1 Woche abwesend. */
export function nehmeDeckanfrageAn(stand: Spielstand, anfrageId: string): Spielstand {
  const grund = pruefeDeckanfrageAnnehmen(stand, anfrageId);
  if (grund) throw new Spielfehler('deckanfrageNichtAnnehmbar', grund);
  const st = auftraegeVon(stand);
  const q = st.deckanfragen.find((x) => x.id === anfrageId)!;
  const zurueckWoche = stand.woche + DECKANFRAGE_REGELN.dauerWochen;
  const s: Spielstand = {
    ...stand,
    gestuet: { ...stand.gestuet, geld: Math.round((stand.gestuet.geld + q.gebuehr) * 10) / 10 },
  };
  return mitAuftraegen(s, {
    ...st,
    deckanfragen: st.deckanfragen.map((x) => (x.id === anfrageId ? { ...x, status: 'unterwegs' as const, zurueckWoche } : x)),
  });
}

/** Lehnt eine offene Deckanfrage ab. */
export function lehneDeckanfrageAb(stand: Spielstand, anfrageId: string): Spielstand {
  const st = auftraegeVon(stand);
  const q = st.deckanfragen.find((x) => x.id === anfrageId);
  if (!q) throw new Spielfehler('unbekannteDeckanfrage', AUFTRAG_TEXTE.deckNichtGefunden);
  if (q.status !== 'offen') throw new Spielfehler('deckanfrageNichtOffen', AUFTRAG_TEXTE.deckNichtOffen);
  return mitAuftraegen(stand, {
    ...st,
    deckanfragen: kappeDeckanfragen(st.deckanfragen.map((x) => (x.id === anfrageId ? { ...x, status: 'abgelehnt' as const } : x))),
  });
}

/** Verbraucht ein freies Deckrecht (aufgerufen aus `verpaareDrachen`). */
export function verbraucheDeckrecht(stand: Spielstand): Spielstand {
  const st = auftraegeVon(stand);
  if (st.deckrechte <= 0) return stand;
  return mitAuftraegen(stand, { ...st, deckrechte: st.deckrechte - 1 });
}

// ---------------------------------------------------------------- Erzeugung & Wochenwechsel

function kappeAuftraege(liste: readonly Lieferauftrag[]): Lieferauftrag[] {
  const aktiv = liste.filter((x) => x.status === 'offen' || x.status === 'angenommen');
  const archiv = liste.filter((x) => x.status !== 'offen' && x.status !== 'angenommen').slice(-AUFTRAG_REGELN.archivMax);
  return [...archiv, ...aktiv];
}

function kappeDeckanfragen(liste: readonly Deckanfrage[]): Deckanfrage[] {
  const aktiv = liste.filter((x) => x.status === 'offen' || x.status === 'unterwegs');
  const archiv = liste.filter((x) => x.status !== 'offen' && x.status !== 'unterwegs').slice(-DECKANFRAGE_REGELN.archivMax);
  return [...archiv, ...aktiv];
}

function zugaenglicheArten(stand: Spielstand): SpielArt[] {
  const liste: SpielArt[] = [...VERBREITETE_ARTEN];
  for (const s of SELTENE_ARTEN) {
    if (stand.gestuet.ruf >= s.abRuf) liste.push(s.art);
  }
  return liste;
}

function waehleDreingabe(stand: Spielstand, arten: readonly SpielArt[], z: Zufall): AuftragDreingabe | undefined {
  if (!z.chance(AUFTRAG_REGELN.dreingabeChance)) return undefined;
  const optionen: AuftragDreingabe[] = [{ art: 'deckrecht' }];

  const fehlendeAndenken = AUFTRAG_ANDENKEN.filter((id) => !besitztFundstueck(stand, id));
  if (fehlendeAndenken.length > 0) {
    optionen.push({ art: 'andenken', fundstueck: z.auswahl(fehlendeAndenken) as FundstueckId });
  }

  const fehlendeGegenstaende = GEGENSTAND_IDS.filter(
    (id) => GEGENSTAENDE[id].herkunft.art === 'haendler' && !stand.ausfluege.gegenstaende.includes(id),
  );
  if (fehlendeGegenstaende.length > 0) {
    optionen.push({ art: 'gegenstand', gegenstand: z.auswahl(fehlendeGegenstaende) });
  }

  // Seltenes Ei aus den zugänglichen Arten (bevorzugt seltene Arten, falls schon freigeschaltet)
  const seltene = SELTENE_ARTEN.filter((s) => stand.gestuet.ruf >= s.abRuf).map((s) => s.art);
  const eiArt = seltene.length > 0 && z.chance(0.5) ? z.auswahl(seltene) : z.auswahl(arten);
  optionen.push({ art: 'ei', spielArt: eiArt });

  return z.auswahl(optionen);
}

/** Alle Allele einer Art an einem Locus mit Frequenz über der Schwelle (`artFrequenzen`). */
function artAllele(art: SpielArt, locusId: string, minFreq = 0): string[] {
  const locus = GEN_KATALOG.nachId[locusId]!;
  return Object.entries(artFrequenzen(art, locus))
    .filter(([, p]) => p > minFreq)
    .map(([id]) => id);
}

/** Sichtbare Farbfamilien, die in einer Art regulär (ohne seltene Albino-Reinerbigkeit) entstehen können. */
function moeglicheFarbfamilien(art: SpielArt): Farbfamilie[] {
  const hues = artAllele(art, 'HUE', 0);
  const sats = artAllele(art, 'SAT', 0.04);
  const mels = artAllele(art, 'MEL', 0.04);
  const gefunden = new Set<Farbfamilie>();
  const klemme = (x: number) => Math.min(1, Math.max(0, x));
  for (const hId of hues) {
    const hw = GEN_KATALOG.allele.HUE?.[hId]?.werte;
    if (!hw) continue;
    for (const sId of sats) {
      const ds = GEN_KATALOG.allele.SAT?.[sId]?.werte?.saettigung ?? 0;
      for (const mId of mels) {
        const mw = GEN_KATALOG.allele.MEL?.[mId]?.werte;
        const farbe = {
          h: hw['farbe.h'] ?? 0,
          s: klemme((hw['farbe.s'] ?? 0.5) + ds + (mw?.saettigung ?? 0)),
          l: klemme((hw['farbe.l'] ?? 0.5) + (mw?.helligkeit ?? 0)),
        };
        for (const fam of FARBFAMILIEN) {
          if (trifftFarbfamilie({ farbe } as Aussehen, fam)) gefunden.add(fam);
        }
      }
    }
  }
  return FARBFAMILIEN.filter((f) => gefunden.has(f));
}

/** Prüft, ob ein Merkmalswunsch bei einer festgelegten Art genetisch aus `artFrequenzen` erreichbar ist (ADR 0037). */
export function moeglicheAuftragWuensche(art: SpielArt | null, ruf: number): {
  readonly farben: readonly Farbfamilie[];
  readonly muster: readonly MusterWunsch[];
  readonly hoerner: readonly HornTyp[];
  readonly ruecken: readonly RueckenTyp[];
  readonly schwaenze: readonly SchwanzSpitze[];
  readonly schillern: boolean;
} {
  if (art === null) {
    return {
      farben: FARBFAMILIEN,
      muster: MUSTER_WUENSCHE.filter((m) => m !== 'glatt'),
      hoerner: ['gebogen', 'gerade', 'geweih', 'stummel'],
      ruecken: ['stacheln', 'platten', 'maehne', 'keine'],
      schwaenze: ['spaten', 'stachel', 'keule', 'quaste', 'keine'],
      schillern: ruf >= 20,
    };
  }
  const farben = moeglicheFarbfamilien(art);
  const muster = artAllele(art, 'PAT', 0) as MusterTyp[];
  const hoerner = [...new Set(artAllele(art, 'HORN', 0).map((a) => HORN_TYP_JE_ALLEL[a]).filter((x): x is HornTyp => x !== undefined))];
  const ruecken = artAllele(art, 'DORS', 0) as RueckenTyp[];
  const schwaenze = artAllele(art, 'TAIL', 0) as SchwanzSpitze[];
  const kannSchillern = artAllele(art, 'IRI', 0).some((a) => (GEN_KATALOG.allele.IRI?.[a]?.werte?.schillern ?? 0) >= 0.2);
  return {
    farben,
    muster,
    hoerner,
    ruecken,
    schwaenze,
    schillern: kannSchillern && (ruf >= 20 || art === 'himmelsdrache'),
  };
}

function erzeugeNeuenAuftrag(stand: Spielstand, z: Zufall): Spielstand {
  const st = auftraegeVon(stand);
  const arten = zugaenglicheArten(stand);
  const kunde = z.auswahl(AUFTRAGGEBER);
  // 70 % mit bestimmter Art, 30 % artenoffen
  const drachenArt: SpielArt | null = z.chance(0.7) ? z.auswahl(arten) : null;
  const istSelten = drachenArt !== null && SPIEL_ART[drachenArt].verbreitung.art === 'selten';

  // 1 bis 2 sichtbare Merkmalswünsche, bei festgelegter Art gegen `artFrequenzen` gefiltert (ADR 0037)
  const anzahlWuensche = drachenArt === null ? 2 : z.chance(0.45) ? 2 : 1;
  const moeglich = moeglicheAuftragWuensche(drachenArt, stand.gestuet.ruf);
  const pool: (() => AuftragWunsch)[] = [
    () => ({ art: 'geschlecht', wert: z.chance(0.5) ? 'weiblich' : 'maennlich' }),
  ];
  if (moeglich.farben.length > 0) pool.push(() => ({ art: 'farbe', wert: z.auswahl(moeglich.farben) }));
  if (moeglich.muster.length > 0) pool.push(() => ({ art: 'muster', wert: z.auswahl(moeglich.muster) }));
  if (moeglich.hoerner.length > 0) pool.push(() => ({ art: 'horn', wert: z.auswahl(moeglich.hoerner) }));
  if (moeglich.ruecken.length > 0) pool.push(() => ({ art: 'ruecken', wert: z.auswahl(moeglich.ruecken) }));
  if (moeglich.schwaenze.length > 0) pool.push(() => ({ art: 'schwanz', wert: z.auswahl(moeglich.schwaenze) }));
  if (moeglich.schillern) pool.push(() => ({ art: 'schillern' }));

  const wuensche: AuftragWunsch[] = [];
  const rest = [...pool];
  while (wuensche.length < anzahlWuensche && rest.length > 0) {
    const idx = z.ganzzahl(0, rest.length - 1);
    wuensche.push(rest.splice(idx, 1)[0]!());
  }

  const dauer = z.ganzzahl(AUFTRAG_REGELN.lieferFristMin, AUFTRAG_REGELN.lieferFristMax);
  const fristWoche = stand.woche + dauer;
  const artGrund = drachenArt !== null ? MARKT.grundwert[drachenArt] : AUFTRAG_REGELN.goldBasis;
  const basisGold = artGrund + wuensche.length * AUFTRAG_REGELN.goldJeMerkmal + (istSelten ? AUFTRAG_REGELN.goldSelteneArt : 0);
  const gold = Math.round(preisNachGrad(stellwerte(stand), basisGold) / 10) * 10;
  const ruf = AUFTRAG_REGELN.rufBasis + (wuensche.length >= 2 || istSelten ? AUFTRAG_REGELN.rufBonus : 0);
  const dreingabe = waehleDreingabe(stand, arten, z);
  const lohn: AuftragLohn = { gold, ruf, ...(dreingabe ? { dreingabe } : {}) };

  const id = `A${st.naechsteId}`;
  const kFrist = kalender(fristWoche);
  const entwurfAuftrag = { drachenArt, wuensche };
  const text = [
    fuelleText(AUFTRAG_TEXTE.einleitung, null, { anlass: kunde.anlass }),
    fuelleText(AUFTRAG_TEXTE.wunschZeile, null, { wuensche: auftragWuenscheText(entwurfAuftrag) }),
    `${fuelleText(AUFTRAG_TEXTE.fristZeile, null, { woche: String(kFrist.wocheImJahr), jahr: String(kFrist.jahr) })} ${fuelleText(AUFTRAG_TEXTE.lohnZeile, null, { lohn: auftragLohnText(lohn) })}`,
    briefschluss(kunde.gruss, kunde.name),
  ].join('\n\n');

  const mitBrief = schreibeBrief(stand, {
    art: 'auftrag',
    absender: `${kunde.name} (${kunde.ort})`,
    betreff: fuelleText(AUFTRAG_TEXTE.betreff, null, { kunde: kunde.name }),
    text,
    auftragId: id,
  });
  const briefId = mitBrief.post[mitBrief.post.length - 1]!.id;

  const neu: Lieferauftrag = {
    id,
    briefId,
    kunde: kunde.name,
    ort: kunde.ort,
    drachenArt,
    wuensche,
    lohn,
    gestelltWoche: stand.woche,
    angebotBisWoche: stand.woche + AUFTRAG_REGELN.angebotsFrist,
    fristWoche,
    status: 'offen',
  };

  return mitAuftraegen(mitBrief, {
    ...st,
    lieferauftraege: [...st.lieferauftraege, neu],
    naechsteId: st.naechsteId + 1,
    letzterAuftragWoche: stand.woche,
  });
}

export function berechneDeckgebuehr(d: Drache, woche: number): number {
  const q = Math.min(1, Math.max(0, qualitaet(d, woche)));
  const titel = d.titel.length;
  const roh = DECKANFRAGE_REGELN.gebuehrBasis
    + Math.round(q * DECKANFRAGE_REGELN.gebuehrGueteMax)
    + titel * DECKANFRAGE_REGELN.gebuehrJeTitel;
  return Math.min(DECKANFRAGE_REGELN.gebuehrMax, Math.round(roh / 10) * 10);
}

function erzeugeNeueDeckanfrage(stand: Spielstand, z: Zufall): Spielstand {
  const st = auftraegeVon(stand);
  const kandidaten = stallDrachen(stand).filter((d) => {
    if (d.geschlecht !== 'maennlich') return false;
    if (!istZuchtreif(d, stand.woche)) return false;
    if (abwesenheitsGrund(stand, d.id) !== null) return false;
    const kuerzlich = st.deckanfragen.some(
      (q) => q.drachenId === d.id && stand.woche - q.gestelltWoche < DECKANFRAGE_REGELN.drachenPause,
    );
    return !kuerzlich;
  });
  if (kandidaten.length === 0) return stand;

  const hatTitel = kandidaten.some((d) => d.titel.length > 0);
  const chance = hatTitel ? DECKANFRAGE_REGELN.chanceMitTitel : DECKANFRAGE_REGELN.chanceBasis;
  if (!z.chance(chance)) return stand;

  // Bevorzuge Titelträger, sonst zufällig aus den Kandidaten
  const mitTitel = kandidaten.filter((d) => d.titel.length > 0);
  const drache = mitTitel.length > 0 && z.chance(0.7) ? z.auswahl(mitTitel) : z.auswahl(kandidaten);
  const anfrager = z.auswahl(DECK_ANFRAGER);
  const gebuehr = berechneDeckgebuehr(drache, stand.woche);
  const id = `DK${st.naechsteId}`;

  const text = [
    fuelleText(AUFTRAG_TEXTE.deckText, drache, { ort: beiGestuet(anfrager.gestuet) }),
    `Als Deckgebühr bieten wir ${gebuehr} Gold.`,
    briefschluss(anfrager.gruss, `${anfrager.name}, ${anfrager.gestuet}`),
  ].join('\n\n');

  const mitBrief = schreibeBrief(stand, {
    art: 'deckanfrage',
    absender: `${anfrager.name} (${anfrager.gestuet})`,
    betreff: fuelleText(AUFTRAG_TEXTE.deckBetreff, drache),
    text,
    drachenId: drache.id,
    deckanfrageId: id,
  });
  const briefId = mitBrief.post[mitBrief.post.length - 1]!.id;

  const neu: Deckanfrage = {
    id,
    briefId,
    anfrager: anfrager.name,
    gestuet: anfrager.gestuet,
    drachenId: drache.id,
    gebuehr,
    gestelltWoche: stand.woche,
    angebotBisWoche: stand.woche + DECKANFRAGE_REGELN.angebotsFrist,
    status: 'offen',
  };

  return mitAuftraegen(mitBrief, {
    ...st,
    deckanfragen: [...st.deckanfragen, neu],
    naechsteId: st.naechsteId + 1,
    letzteDeckanfrageWoche: stand.woche,
  });
}

/**
 * Wochenwechsel für Lieferaufträge und Deckanfragen (eigene benannte Zufallsströme, Kern-Regel 7):
 * 1. Rückkehr von Männchen aus einem Auswärts-Deckdienst (+1 Ruf, Lebensbuch, Ereignis).
 * 2. Ablauf unbeantworteter Angebote und abgelaufener Lieferfristen.
 * 3. Gegebenenfalls ein neuer Lieferauftrag oder eine neue Deckanfrage per Brief.
 */
export function auftraegeImWochenwechsel(stand: Spielstand): { stand: Spielstand; ereignisse: Ereignis[] } {
  let s = stand;
  const ereignisse: Ereignis[] = [];
  let st = auftraegeVon(s);
  let geaendert = false;

  // 1. Rückkehr aus Deckdienst & Ablauf alter Deckanfragen
  const neueDeckanfragen: Deckanfrage[] = [];
  for (const q of st.deckanfragen) {
    if (q.status === 'unterwegs' && q.zurueckWoche !== undefined && s.woche >= q.zurueckWoche) {
      geaendert = true;
      neueDeckanfragen.push({ ...q, status: 'erfuellt' });
      const d = s.drachen[q.drachenId];
      if (d) {
        const ort = beiGestuet(q.gestuet);
        const eintrag = fuelleText(AUFTRAG_TEXTE.deckLebensbuch, d, { ort, gebuehr: String(q.gebuehr) });
        s = mitDrache(s, mitLebensbuch(d, { woche: s.woche, art: 'nachkommen', text: eintrag }));
        const ruf = zuchtRuf(s, DECKANFRAGE_REGELN.ruf).ruf;
        s = { ...s, gestuet: { ...s.gestuet, ruf: s.gestuet.ruf + ruf } };
        ereignisse.push({
          art: 'deckdienst',
          drachenId: d.id,
          text: fuelleText(ruf > 0 ? AUFTRAG_TEXTE.deckZurueckEreignis : AUFTRAG_TEXTE.deckZurueckOhneRuf, d, { ort, ruf: String(ruf) }),
        });
      }
    } else if (q.status === 'offen' && s.woche > q.angebotBisWoche) {
      geaendert = true;
      neueDeckanfragen.push({ ...q, status: 'abgelaufen' });
    } else {
      neueDeckanfragen.push(q);
    }
  }

  // 2. Ablauf alter Lieferaufträge
  const neueAuftraege: Lieferauftrag[] = [];
  for (const a of st.lieferauftraege) {
    if (a.status === 'offen' && s.woche > a.angebotBisWoche) {
      geaendert = true;
      neueAuftraege.push({ ...a, status: 'abgelaufen' });
    } else if (a.status === 'angenommen' && s.woche > a.fristWoche) {
      geaendert = true;
      neueAuftraege.push({ ...a, status: 'abgelaufen' });
      ereignisse.push({ art: 'auftrag', text: fuelleText(AUFTRAG_TEXTE.abgelaufenEreignis, null, { kunde: a.kunde }) });
    } else {
      neueAuftraege.push(a);
    }
  }

  if (geaendert) {
    st = { ...st, lieferauftraege: kappeAuftraege(neueAuftraege), deckanfragen: kappeDeckanfragen(neueDeckanfragen) };
    s = mitAuftraegen(s, st);
  }

  // 3. Neuer Lieferauftrag (eigener benannter Zufallsstrom)
  const aktivAuftraege = aktiveLieferauftraege(s).length;
  if (
    s.woche >= AUFTRAG_REGELN.abWoche
    && aktivAuftraege < AUFTRAG_REGELN.maxAktiv
    && s.woche - auftraegeVon(s).letzterAuftragWoche >= AUFTRAG_REGELN.abklingzeit
  ) {
    const zA = festerZufall(s.zufall.seed, `lieferauftrag:W${s.woche}`);
    if (zA.chance(AUFTRAG_REGELN.chanceJeWoche)) {
      s = erzeugeNeuenAuftrag(s, zA);
    }
  }

  // 4. Neue Deckanfrage (eigener benannter Zufallsstrom)
  const offenDeck = auftraegeVon(s).deckanfragen.filter((d) => d.status === 'offen').length;
  if (
    s.woche >= DECKANFRAGE_REGELN.abWoche
    && offenDeck < DECKANFRAGE_REGELN.maxOffen
    && s.woche - auftraegeVon(s).letzteDeckanfrageWoche >= DECKANFRAGE_REGELN.abklingzeit
  ) {
    const zD = festerZufall(s.zufall.seed, `deckanfrage:W${s.woche}`);
    s = erzeugeNeueDeckanfrage(s, zD);
  }

  return { stand: s, ereignisse };
}
