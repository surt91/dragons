/**
 * Ausflüge (ADR 0013, drachenleben.md): ein besonderer Tag mit einem Drachen an einem Ziel der Reisekarte, als
 * Text-Szene mit zwei Wahlmöglichkeiten. Ablauf für die App:
 *   1. `ausflugsziele(stand, drachenId)` – Ziele mit Grund, warum eines (noch) nicht geht (Reiten ab „Verbunden“)
 *   2. `beginneAusflug(stand, drachenId, zielId)` → Szene mit Text und zwei Wahlmöglichkeiten (verbraucht den Tag)
 *   3. `waehleImAusflug(stand, wahl)` → Ergebnis-Text, Wirkungen, neuer Stand
 * Solange die Wahl aussteht, liefert `laufenderAusflug(stand)` die Szene erneut (z. B. nach dem Laden).
 *
 * Die Szene wird gewichtet gewählt: Szenen, die zu Eigenheiten, Art, Wesen oder Lieblingsbeschäftigung passen, kommen
 * öfter; die zuletzt erlebten werden gemieden, solange es am Ziel andere gibt. In Frage kommen nur Szenen, deren
 * Voraussetzungen erfüllt sind, die nicht abgeschlossen sind und in denen mindestens eine Wahl möglich ist.
 *
 * Mit der Wahl merkt sich das Gestüt die Szene dauerhaft (`stand.ausfluege.erlebt`): wie oft, wann und mit wem zuerst,
 * welche Wahlen schon getroffen wurden und ob eine Wahl sie abgeschlossen hat.
 */
import type { Zufall } from '../zufall.ts';
import {
  AUSFLUG, AUSFLUGSZIELE, AUSFLUG_SZENEN, type AusflugSzeneDef, type AusflugVoraussetzung, type AusflugszielDef,
  type AusflugszielId,
} from './daten/ausfluege.ts';
import { TAETIGKEITEN } from './daten/drachenleben.ts';
import { DISZIPLIN_NAMEN } from './daten/wettbewerb.ts';
import { reitGrund } from './bindungsmomente.ts';
import {
  type TagErgebnis, abschliessen, mitTagesStimmung, nutzeTag, pruefeBesondererTag, tagesBindung, zahlText,
} from './besondere-tage.ts';
import {
  type Verborgenes, deckeZufaelligAuf, erfahrungsZuwachs, hatEigenheit, mitLebensbuch, verborgenes, wesenZuege,
} from './drachenleben.ts';
import { fuelleText, hauptart, istEigen, lebensphase, mitDrache, zufallsstrom } from './grundlagen.ts';
import { BESONDERE_FUNDSTUECKE } from './daten/trophaeenzimmer.ts';
import { nimmFundstueckAuf } from './fundstuecke.ts';
import { STIMMUNGEN } from './daten/drachenleben.ts';
import { type Ausflugsstand, type Drache, type Spielstand, Spielfehler } from './typen.ts';

export interface AusflugszielInfo {
  readonly id: AusflugszielId;
  readonly name: string;
  readonly beschreibung: string;
  /** Nur im Flug (Reiten, ab „Verbunden“). */
  readonly reiten: boolean;
  /** Warum das Ziel gerade nicht geht, oder `null`. */
  readonly grund: string | null;
}

function drachenGrund(stand: Spielstand, drachenId: string): string | null {
  const d = stand.drachen[drachenId];
  if (!d || !istEigen(d)) return 'Der Drache gehört nicht zum Gestüt.';
  if (!AUSFLUG.abPhasen.includes(lebensphase(d, stand.woche))) return `${d.rufname} ist noch zu klein für einen Ausflug.`;
  return null;
}

/** Prüft einen Ausflug mit einem Drachen zu einem Ziel; Grund oder `null`. */
export function pruefeAusflug(stand: Spielstand, drachenId: string, zielId: string): string | null {
  const allgemein = pruefeBesondererTag(stand);
  if (allgemein) return allgemein;
  const ziel = AUSFLUGSZIELE[zielId as AusflugszielId];
  if (!ziel) return 'Dieses Ausflugsziel gibt es nicht.';
  const grund = drachenGrund(stand, drachenId);
  if (grund) return grund;
  if (ziel.reiten) {
    const r = reitGrund(stand.drachen[drachenId]!, stand.woche);
    if (r) return `Nur im Flug: ${r}`;
  }
  return null;
}

/** Ausflugsziele für einen Drachen (Reisekarte) mit Grund, warum eines nicht geht. */
export function ausflugsziele(stand: Spielstand, drachenId: string): AusflugszielInfo[] {
  return Object.values(AUSFLUGSZIELE).map((z: AusflugszielDef) => ({
    id: z.id, name: z.name, beschreibung: z.beschreibung, reiten: z.reiten, grund: pruefeAusflug(stand, drachenId, z.id),
  }));
}

/** Wie gut eine Szene zum Drachen passt (Zahl der Treffer). */
function treffer(szene: AusflugSzeneDef, d: Drache): number {
  const p = szene.passtZu;
  if (!p) return 0;
  const art = hauptart(d.artanteile);
  const wesen = wesenZuege(d);
  return (p.eigenheiten ?? []).filter((e) => hatEigenheit(d, e)).length
    + (art && p.arten?.includes(art) ? 1 : 0)
    + (p.wesen ?? []).filter((w) => wesen.includes(w)).length
    + (p.beschaeftigung?.includes(d.vorlieben.beschaeftigung) ? 1 : 0);
}

/** Ist eine Voraussetzung im Stand der Ausflüge erfüllt? */
export function voraussetzungErfuellt(v: AusflugVoraussetzung, a: Ausflugsstand): boolean {
  switch (v.art) {
    case 'erlebt': return a.erlebt[v.szene] !== undefined;
    case 'abgeschlossen': return a.erlebt[v.szene]?.abgeschlossen !== undefined;
    case 'geruecht': return a.geruechte.includes(v.geruecht);
    case 'gegenstand': return a.gegenstaende.includes(v.gegenstand);
    default: {
      const unbekannt: never = v;
      throw new Error(`Unbekannte Voraussetzung ${JSON.stringify(unbekannt)}`);
    }
  }
}

function alleErfuellt(liste: readonly AusflugVoraussetzung[] | undefined, a: Ausflugsstand): boolean {
  return (liste ?? []).every((v) => voraussetzungErfuellt(v, a));
}

/** Kann die Szene vorkommen? Voraussetzungen erfüllt, nicht abgeschlossen, mindestens eine Wahl möglich. */
export function szeneMoeglich(def: AusflugSzeneDef, a: Ausflugsstand): boolean {
  return a.erlebt[def.id]?.abgeschlossen === undefined && alleErfuellt(def.voraussetzungen, a)
    && def.wahl.some((w) => alleErfuellt(w.voraussetzungen, a));
}

/** Wählt die Szene am Ziel: passende öfter, zuletzt erlebte nicht so bald wieder. */
export function waehleSzene(
  stand: Spielstand, d: Drache, ziel: AusflugszielId, zufall: Zufall, szenen: readonly AusflugSzeneDef[] = AUSFLUG_SZENEN,
): AusflugSzeneDef {
  const alle = szenen.filter((x) => x.ziel === ziel && szeneMoeglich(x, stand.ausfluege));
  if (alle.length === 0) throw new Error(`Am Ausflugsziel ${ziel} ist keine Szene möglich.`);
  const verlauf = stand.zuwendung.szenen;
  const kuerzlich = new Set(verlauf.slice(-AUSFLUG.erinnerung));
  let pool = alle.filter((x) => !kuerzlich.has(x.id));
  if (pool.length === 0) {
    // Alle kürzlich erlebt: die am längsten zurückliegende.
    const zuletzt = (id: string) => verlauf.lastIndexOf(id);
    pool = [[...alle].sort((a, b) => zuletzt(a.id) - zuletzt(b.id))[0]!];
  }
  const gewichte = pool.map((x) => AUSFLUG.passendGewicht ** treffer(x, d));
  let r = zufall.zahl() * gewichte.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) {
    r -= gewichte[i]!;
    if (r < 0) return pool[i]!;
  }
  return pool[pool.length - 1]!;
}

export interface AusflugSzene {
  readonly drachenId: string;
  readonly name: string;
  readonly ziel: { readonly id: AusflugszielId; readonly name: string; readonly reiten: boolean };
  readonly szeneId: string;
  readonly titel: string;
  readonly text: string;
  /** Zwei Wahlmöglichkeiten; `waehleImAusflug(stand, index)`. `moeglich`: Voraussetzungen der Wahl erfüllt. */
  readonly wahl: readonly { readonly index: 0 | 1; readonly text: string; readonly moeglich: boolean }[];
}

function szeneAnzeige(a: Ausflugsstand, d: Drache, def: AusflugSzeneDef): AusflugSzene {
  const ziel = AUSFLUGSZIELE[def.ziel];
  return {
    drachenId: d.id, name: d.rufname, ziel: { id: ziel.id, name: ziel.name, reiten: ziel.reiten }, szeneId: def.id,
    titel: fuelleText(def.titel, d), text: fuelleText(def.text, d),
    wahl: def.wahl.map((w, i) => ({ index: i as 0 | 1, text: fuelleText(w.text, d), moeglich: alleErfuellt(w.voraussetzungen, a) })),
  };
}

/** Beginnt einen Ausflug (verbraucht einen besonderen Tag) und liefert die Szene mit zwei Wahlmöglichkeiten. */
export function beginneAusflug(stand: Spielstand, drachenId: string, zielId: string): { stand: Spielstand; szene: AusflugSzene } {
  const grund = pruefeAusflug(stand, drachenId, zielId);
  if (grund) throw new Spielfehler('ausflugNichtMoeglich', grund);
  const ziel = AUSFLUGSZIELE[zielId as AusflugszielId];
  const strom = zufallsstrom(stand);
  const d = strom.stand.drachen[drachenId]!;
  const def = waehleSzene(strom.stand, d, ziel.id, strom.zufall);
  let s = nutzeTag(strom.stand, 'ausflug', drachenId, `Ausflug mit ${d.rufname} ${ziel.richtung}: ${fuelleText(def.titel, d)}.`, drachenId);
  s = {
    ...s,
    zuwendung: {
      ...s.zuwendung,
      ausflug: { drachenId, ziel: ziel.id, szene: def.id, woche: s.woche },
      szenen: [...s.zuwendung.szenen, def.id].slice(-2 * AUSFLUG.erinnerung),
    },
  };
  return { stand: s, szene: szeneAnzeige(s.ausfluege, d, def) };
}

/** Die Szene des begonnenen Ausflugs (Wahl steht noch aus) oder `null`. */
export function laufenderAusflug(stand: Spielstand): AusflugSzene | null {
  const a = stand.zuwendung.ausflug;
  const d = a ? stand.drachen[a.drachenId] : undefined;
  const def = a ? AUSFLUG_SZENEN.find((x) => x.id === a.szene) : undefined;
  return d && def ? szeneAnzeige(stand.ausfluege, d, def) : null;
}

/** Prüft eine Wahl im laufenden Ausflug; Grund oder `null`. */
export function pruefeAusflugswahl(stand: Spielstand, wahl: number): string | null {
  const szene = laufenderAusflug(stand);
  if (!szene) return 'Gerade ist kein Ausflug unterwegs.';
  if (wahl !== 0 && wahl !== 1) return 'Bitte eine der beiden Möglichkeiten wählen.';
  if (!szene.wahl[wahl]!.moeglich) return 'Dafür fehlt euch noch etwas.';
  return null;
}

export interface AusflugErgebnis extends TagErgebnis {
  /** Die gewählte Möglichkeit. */
  readonly wahl: string;
  /** Neu entdeckte Eigenheit oder Vorliebe (Text) oder `null`. */
  readonly entdeckung: string | null;
  readonly fundstueck: string | null;
}

/**
 * Vermerkt eine erlebte Szene mit der getroffenen Wahl: zählt, merkt das erste Mal (Woche, Drache), die Wahl und ob
 * sie die Szene abschließt.
 */
export function vermerkeSzene(
  a: Ausflugsstand, def: AusflugSzeneDef, wahl: 0 | 1, drachenId: string, woche: number,
): Ausflugsstand {
  const alt = a.erlebt[def.id];
  const gewaehlt = alt?.gewaehlt.includes(wahl) ? alt.gewaehlt : [...(alt?.gewaehlt ?? []), wahl].sort((x, y) => x - y);
  const abgeschlossen = alt?.abgeschlossen ?? (def.wahl[wahl].ergebnis.schliesstAb ? woche : undefined);
  return {
    ...a,
    erlebt: {
      ...a.erlebt,
      [def.id]: {
        anzahl: (alt?.anzahl ?? 0) + 1, ersteWoche: alt?.ersteWoche ?? woche, ersterDrache: alt?.ersterDrache ?? drachenId,
        gewaehlt, ...(abgeschlossen === undefined ? {} : { abgeschlossen }),
      },
    },
  };
}

/** Hebt die angezeigte Stimmung sofort um eine Stufe (die Woche rechnet sie am Ende mit den Stimmungspunkten neu). */
function froher(d: Drache): Drache {
  const i = STIMMUNGEN.findIndex((x) => x.stufe === d.stimmung);
  return { ...d, stimmung: STIMMUNGEN[Math.min(STIMMUNGEN.length - 1, i + 1)]!.stufe };
}

/** Trifft die Wahl im laufenden Ausflug: Bindung, Stimmung, Entdeckungen, Erfahrung und kleine Funde. */
export function waehleImAusflug(stand: Spielstand, wahl: number): { stand: Spielstand; ergebnis: AusflugErgebnis } {
  const grund = pruefeAusflugswahl(stand, wahl);
  if (grund) throw new Spielfehler('ausflugswahlNichtMoeglich', grund);
  const a = stand.zuwendung.ausflug!;
  const def = AUSFLUG_SZENEN.find((x) => x.id === a.szene)!;
  const ziel = AUSFLUGSZIELE[def.ziel];
  const w = def.wahl[wahl as 0 | 1];
  const e = w.ergebnis;
  const strom = zufallsstrom(stand);
  let s = strom.stand;
  let d = s.drachen[a.drachenId]!;
  const wirkungen: string[] = [];

  // Bindung: der Ausflug selbst und die Wahl.
  const b = tagesBindung(d, s.woche, TAETIGKEITEN.ausflug.bindung + (e.bindung ?? 0));
  d = b.drache;
  wirkungen.push(`Bindung +${zahlText(b.zuwachs)}`);
  if (e.erfahrung) {
    const x = erfahrungsZuwachs(d.erfahrung[e.erfahrung.disziplin], e.erfahrung.wert);
    d = { ...d, erfahrung: { ...d.erfahrung, [e.erfahrung.disziplin]: Math.min(100, d.erfahrung[e.erfahrung.disziplin] + x) } };
    if (x > 0) wirkungen.push(`Erfahrung ${DISZIPLIN_NAMEN[e.erfahrung.disziplin]} +${zahlText(x)}`);
  }
  if (e.erschoepfung) d = { ...d, erschoepfung: Math.min(1, Math.round((d.erschoepfung + e.erschoepfung) * 10000) / 10000) };

  // Entdecken: zuerst, was zur Szene passt.
  let entdeckung: string | null = null;
  if (e.aufdecken) {
    const p = def.passtZu;
    const passend = (v: Verborgenes) => (v.art === 'eigenheit' && (p?.eigenheiten ?? []).includes(v.id))
      || (v.art === 'vorliebe' && v.vorliebe === 'beschaeftigung' && (p?.beschaeftigung ?? []).includes(d.vorlieben.beschaeftigung));
    const auswahl = verborgenes(d).some(passend) ? passend : () => true;
    const r = deckeZufaelligAuf(d, strom.zufall, e.aufdecken, s.woche, 'ausflug', auswahl);
    d = r.drache;
    if (r.ereignis) {
      entdeckung = r.ereignis.text;
      wirkungen.push(`Entdeckt: ${r.ereignis.text}`);
    }
  }

  // Funde.
  const gold = (e.gold ?? 0) + (e.futter ?? 0);
  if (e.gold) wirkungen.push(`+${e.gold} Gold`);
  if (e.futter) wirkungen.push(`Futter im Wert von ${e.futter} Gold`);
  if (e.fundstueck) {
    d = mitLebensbuch(d, { woche: s.woche, art: 'fundstueck', text: `Fand ${e.fundstueck}.`, bezug: def.id });
    wirkungen.push(`Fundstück fürs Lebensbuch: ${e.fundstueck}`);
  }
  d = mitLebensbuch(d, { woche: s.woche, art: 'ausflug', text: `Ausflug ${ziel.richtung}: ${fuelleText(def.titel, d)}.`, bezug: def.id });
  let besonderes: ReturnType<typeof nimmFundstueckAuf> | null = null;
  if (e.besonderesFundstueck) {
    besonderes = nimmFundstueckAuf(s, e.besonderesFundstueck, d.id);
    if (besonderes.neu) d = mitLebensbuch(d, { woche: s.woche, art: 'fundstueck', text: `Fand ${BESONDERE_FUNDSTUECKE[e.besonderesFundstueck].name}.`, bezug: def.id });
    wirkungen.push(besonderes.zeile);
  }

  const stimmung = 1 + (e.stimmung ?? 0);
  d = froher(d);
  s = mitTagesStimmung(mitDrache(besonderes?.stand ?? s, d), d.id, stimmung);
  s = {
    ...s,
    gestuet: { ...s.gestuet, geld: Math.round((s.gestuet.geld + gold) * 10) / 10 },
    zuwendung: { ...s.zuwendung, ausflug: null },
    ausfluege: vermerkeSzene(s.ausfluege, def, wahl as 0 | 1, d.id, a.woche),
  };
  const fertig = abschliessen(s);
  return {
    stand: fertig.stand,
    ergebnis: {
      art: 'ausflug', zielId: d.id, titel: fuelleText(def.titel, d), text: fuelleText(e.text, d), wirkungen,
      bindungsmomente: fertig.bindungsmomente, wahl: fuelleText(w.text, d), entdeckung, fundstueck: e.fundstueck ?? null,
    },
  };
}

/** Zustand eines Ausflugsziels auf der Karte im Kontor (design/systeme/abenteuer.md, „Karte im Kontor“). */
export type KartenZustand = 'unbekannt' | 'besucht' | 'abgeschlossen';

/**
 * Die Karte im Kontor füllt sich mit dem Erlebten: je Ausflugsziel unbekannt (noch nie dort), besucht (eine Szene
 * erlebt) oder abgeschlossen (eine Szene dort abgeschlossen, z. B. ein gehobener Schatz). Abgeleitet aus
 * `stand.ausfluege.erlebt`, nichts gespeichert. Verborgene Ziele gibt es noch nicht.
 */
export function karte(stand: Spielstand): Readonly<Record<AusflugszielId, KartenZustand>> {
  const zustand = (ziel: AusflugszielId): KartenZustand => {
    const erlebt = AUSFLUG_SZENEN.filter((sz) => sz.ziel === ziel).map((sz) => stand.ausfluege.erlebt[sz.id]).filter((e) => e !== undefined);
    if (erlebt.some((e) => e.abgeschlossen !== undefined)) return 'abgeschlossen';
    return erlebt.length > 0 ? 'besucht' : 'unbekannt';
  };
  return Object.fromEntries((Object.keys(AUSFLUGSZIELE) as AusflugszielId[]).map((z) => [z, zustand(z)])) as Record<AusflugszielId, KartenZustand>;
}
