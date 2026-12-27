/**
 * Ausflüge (ADR 0013, drachenleben.md): ein besonderer Tag mit einem Drachen an einem Ziel der Reisekarte, als
 * Text-Szene mit zwei bis vier Wahlmöglichkeiten. Ablauf für die App:
 *   1. `ausflugsziele(stand, drachenId)` – Ziele mit Grund, warum eines (noch) nicht geht (Reiten ab „Verbunden“)
 *   2. `beginneAusflug(stand, drachenId, zielId)` → Szene mit Text und ihren Wahlmöglichkeiten (verbraucht den Tag)
 *   3. `waehleImAusflug(stand, wahl)` → Ergebnis-Text, Wirkungen, neuer Stand
 * Solange die Wahl aussteht, liefert `laufenderAusflug(stand)` die Szene erneut (z. B. nach dem Laden).
 *
 * Die Szene wird gewichtet gewählt: Szenen, die zu Eigenheiten, Art, Wesen oder Lieblingsbeschäftigung passen, kommen
 * öfter; die zuletzt erlebten werden gemieden, solange es am Ziel andere gibt. In Frage kommen nur Szenen, deren
 * Voraussetzungen erfüllt sind, die nicht abgeschlossen sind und in denen mindestens eine Wahl möglich ist. Ist am Ziel
 * ein Schritt einer Schatzsuche möglich, kommt er vor allen anderen (auch wenn er zuletzt erlebt wurde): Wer mit dem
 * Gerücht und der Ausrüstung kommt, findet die Fortsetzung. Dasselbe gilt für eine Szene, die ein an der Werkbank
 * gefertigter Schlüssel öffnet (`WERKBANK_SZENEN`), und für die Stationen eines Abenteuers (`ABENTEUER`); alle tragen
 * dafür `vorrang`.
 *
 * Eine Wahl kann eine Probe verlangen (`abenteuer-probe.ts`): Die App holt die Aufgabe mit `ausflugsProbe`, lässt das
 * Minispiel spielen oder abwählen und übergibt das Ergebnis an `waehleImAusflug`. Misslingt die Probe, gilt das zweite
 * Ergebnis der Wahl (`misslungen`); es schließt nie ab.
 *
 * Ein Ergebnis kann eine Folgeszene am selben Tag nennen (`folge`, ADR 0032): Sie tritt an die Stelle der laufenden
 * Szene (`laufenderAusflug` liefert dann sie), ohne einen weiteren besonderen Tag; der Ausflug bringt seine eigene
 * Bindung nur einmal.
 *
 * Mit der Wahl merkt sich das Gestüt die Szene dauerhaft (`stand.ausfluege.erlebt`): wie oft, wann und mit wem zuerst,
 * welche Wahlen schon getroffen wurden und ob eine Wahl sie abgeschlossen hat. Gerüchte und gefundene Gegenstände kommen
 * in `stand.ausfluege.geruechte` bzw. `.gegenstaende`.
 */
import { fuehrtZuNeuem } from './vorhaben.ts';
import { HORTSTUECKE } from './daten/hortstuecke.ts';
import { ARTEN } from '../daten/arten.ts';
import type { Zufall } from '../zufall.ts';
import {
  AUSFLUG, AUSFLUGSZIELE, type AusflugErgebnisDef, type AusflugSzeneDef, type AusflugVoraussetzung, type AusflugWahlDef,
  type AusflugszielDef, type AusflugszielId, WERT_OEFFNET_TEXTE, WESEN_ZUG_NAMEN, type WahlIndex, wahlAn,
} from './daten/ausfluege.ts';
import { ABENTEUER_TEXTE, GEGENSTAENDE, GERUECHTE, type GeruechtId, beinameDef } from './daten/abenteuer.ts';
import { freieSzeneZurueckgestellt, neuesGeruechtZeile } from './geruecht-folge.ts';
import { PROBEN_KULISSEN, type ProbenDisziplin } from './daten/minispiele.ts';
import { AUSFLUG_SZENEN } from './daten/schatzsuchen.ts';
import { type ProbenAusfuehrung, type ProbenErgebnis, probenSperre, werteProbeAus } from './abenteuer-probe.ts';
import { aufnahmen } from './sprechen.ts';
import { sprichAbenteuerbrief, sprichSzene } from './sprechtexte.ts';
import {
  alleErfuellt, fehlendeGegenstaende, fehltText, lageVon, szeneMoeglich, szenenBild, szenenText, voraussetzungErfuellt, wahlErscheint,
} from './voraussetzungen.ts';
import { EIGENHEITEN, EIGENHEIT_WIRKUNG, STIMMUNGEN, TAG_ARTEN } from './daten/drachenleben.ts';
import { DISZIPLIN_NAMEN } from './daten/wettbewerb.ts';
import { reitGrund } from './bindungsmomente.ts';
import { erzeugeBelohnungsEi } from './auftraege.ts';
import { schreibeBrief } from './post.ts';
import {
  type TagErgebnis, abschliessen, mitTagesStimmung, nutzeTag, pruefeBesondererTag, pruefeKeinAusflugOffen, tagesBindung, zahlText,
} from './besondere-tage.ts';
import {
  type Verborgenes, beinamenIdsVon, deckeZufaelligAuf, erfahrungsZuwachs, hatEigenheit, mitErfahrung, mitBeiname, mitLebensbuch, verborgenes,
  wesenZuege,
} from './drachenleben.ts';
import { auspraegung, festerZufall, fuelleText, hauptart, istEigen, kalender, kannFliegen, lebensphase, mitDrache, mitZeitraumEreignis, phaenotypVon, zufallsstrom } from './grundlagen.ts';
import { BESONDERE_FUNDSTUECKE, type FundstueckDef } from './daten/trophaeenzimmer.ts';
import { nimmFundstueckAuf } from './fundstuecke.ts';
import { mitKraemerfund } from './kraemer.ts';
import { nimmGluecksbringerAuf } from './gluecksbringer.ts';
import { anwesendeTieraerztin, blessurText, mitBlessur, ziehKoBlessur } from './blessur.ts';
import { type Ausflugsstand, type Drache, type Spielstand, Spielfehler } from './typen.ts';

import { abwesenheitsGrund, schonungsGrund } from './unterwegs.ts';

export interface AusflugszielInfo {
  readonly id: AusflugszielId;
  readonly name: string;
  readonly beschreibung: string;
  /** Nur im Flug (Reiten, ab „Verbunden“). */
  readonly reiten: boolean;
  /** Ort am eigenen Hof (verbraucht keinen besonderen Tag). */
  readonly amHof: boolean;
  /** Warum das Ziel gerade nicht geht, oder `null`. */
  readonly grund: string | null;
}

function drachenGrund(stand: Spielstand, drachenId: string): string | null {
  const d = stand.drachen[drachenId];
  if (!d || !istEigen(d)) return 'Der Drache gehört nicht zum Gestüt.';
  const weg = abwesenheitsGrund(stand, drachenId);
  if (weg) return weg;
  if (!AUSFLUG.abPhasen.includes(lebensphase(d, stand.woche))) return `${d.rufname} ist noch zu klein für einen Ausflug.`;
  return null;
}

/**
 * Prüft einen Aufbruch zu einem Ziel (auch für gezielte Spuren am eigenen Hof, die keinen besonderen Tag verbrauchen);
 * Grund oder `null`.
 */
export function pruefeAufbruch(stand: Spielstand, drachenId: string, zielId: string): string | null {
  const ziel = AUSFLUGSZIELE[zielId as AusflugszielId];
  if (!ziel) return ABENTEUER_TEXTE.zielUnbekannt;
  const allgemein = ziel.amHof ? pruefeKeinAusflugOffen(stand) : pruefeBesondererTag(stand);
  if (allgemein) return allgemein;
  const grund = drachenGrund(stand, drachenId);
  if (grund) return grund;
  if (ziel.reiten) {
    const r = reitGrund(stand.drachen[drachenId]!, stand.woche);
    if (r) return `Nur im Flug: ${r}`;
  }
  return null;
}

/** Prüft einen freien Ausflug mit einem Drachen zu einem Reiseziel; Grund oder `null`. */
export function pruefeAusflug(stand: Spielstand, drachenId: string, zielId: string): string | null {
  const ziel = AUSFLUGSZIELE[zielId as AusflugszielId];
  if (!ziel) return ABENTEUER_TEXTE.zielUnbekannt;
  if (ziel.amHof) return ABENTEUER_TEXTE.amHofNurSpur;
  return pruefeAufbruch(stand, drachenId, zielId);
}

/**
 * Ziele, die das Spiel von Anfang an als Ausflug anbietet, auch die nur im Flug erreichbaren. Quelle für die Reisekarte
 * (`ausflugsziele`) und die Karte im Kontor (`karte`).
 */
export function angeboteneZiele(): readonly AusflugszielDef[] {
  return Object.values(AUSFLUGSZIELE).filter((z) => !z.amHof);
}

/** Ausflugsziele für einen Drachen (Reisekarte der freien Ausflüge) mit Grund, warum eines nicht geht. */
export function ausflugsziele(stand: Spielstand, drachenId: string): AusflugszielInfo[] {
  return angeboteneZiele().map((z) => ({
    id: z.id, name: z.name, beschreibung: z.beschreibung, reiten: z.reiten, amHof: z.amHof, grund: pruefeAusflug(stand, drachenId, z.id),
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

export { fehlendeGegenstaende, szeneMoeglich, voraussetzungErfuellt };

/**
 * Wählt die Szene am Ziel: eine mögliche Szene mit Vorrang zuerst (Schritt einer Schatzsuche, Station eines Abenteuers,
 * Szene hinter einem Schlüssel); sonst passende öfter, zuletzt erlebte nicht so bald wieder.
 */
export function waehleSzene(
  stand: Spielstand, d: Drache, ziel: AusflugszielId, zufall: Zufall, szenen: readonly AusflugSzeneDef[] = AUSFLUG_SZENEN,
): AusflugSzeneDef {
  const lage = lageVon(stand, d);
  const moeglich = szenen.filter((x) => x.ziel === ziel && !x.nurUeberSpur && szeneMoeglich(x, stand.ausfluege, lage));
  // Freie Szenen mit schon bekanntem Gerücht zurückstellen, sobald sie selbst schon erlebt wurden (R4), außer am Ziel bliebe sonst nichts.
  const ohneBekanntes = moeglich.filter((x) => !freieSzeneZurueckgestellt(x, stand.ausfluege));
  const alle = ohneBekanntes.length > 0 ? ohneBekanntes : moeglich;
  if (alle.length === 0) throw new Error(`Am Ausflugsziel ${ziel} ist keine Szene möglich.`);
  const schritte = alle.filter((x) => x.vorrang);
  // Spurensuche (ADR 0062): Der Drache führt zu einer Szene, die das Gestüt noch nicht erlebt hat, solange es hier eine gibt.
  const neue = fuehrtZuNeuem(stand, d.id) ? alle.filter((x) => !stand.ausfluege.erlebt[x.id]) : [];
  const verlauf = stand.zuwendung.szenen;
  const kuerzlich = new Set(verlauf.slice(-AUSFLUG.erinnerung));
  let pool = schritte.length > 0 ? schritte : neue.length > 0 ? neue : alle.filter((x) => !kuerzlich.has(x.id));
  if (pool.length === 0) {
    // Alle kürzlich erlebt: die am längsten zurückliegende.
    const zuletzt = (id: string) => verlauf.lastIndexOf(id);
    pool = [[...alle].sort((a, b) => zuletzt(a.id) - zuletzt(b.id))[0]!];
  }
  const gewichte = pool.map((x) => AUSFLUG.passendGewicht ** treffer(x, d) * (stand.ausfluege.erlebt[x.id] ? 1 : AUSFLUG.neuGewicht));
  let r = zufall.zahl() * gewichte.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) {
    r -= gewichte[i]!;
    if (r < 0) return pool[i]!;
  }
  return pool[pool.length - 1]!;
}

/** Eine Wahlmöglichkeit in der Szene. */
export interface AusflugWahl {
  /** Stelle der Wahl in der Szene (`waehleImAusflug(stand, index)`). */
  readonly index: WahlIndex;
  readonly text: string;
  /** Voraussetzungen der Wahl erfüllt. */
  readonly moeglich: boolean;
  /** Fehlende Gegenstände in Worten („Laterne“), leer, wenn nichts fehlt oder etwas anderes fehlt. */
  readonly fehlt: readonly string[];
  /**
   * Warum der Drache des Ausflugs diese Wahl gerade nicht nehmen kann, sonst `null`: eine körperliche Probe während der
   * Schonung (ADR 0037) oder eine Probe im Flug, wenn er nicht fliegt (`probenSperre`, Q1). Dann ist `moeglich` falsch.
   */
  readonly gesperrt: string | null;
  /**
   * Probe der Wahl (`ausflugsProbe` liefert die Aufgabe), sonst `null`: Name, und ob sie ein Minispiel einer Disziplin
   * oder „Karte lesen“ ist.
   */
  readonly probe: { readonly name: string; readonly art: ProbenDisziplin | 'karte' } | null;
  /** Vermerk, warum der Drache diese Wahl geöffnet hat („Weil Funkel mutig ist.“), sonst `null` (`wahlOffen`). */
  readonly geoeffnet: string | null;
}

export interface AusflugSzene {
  readonly drachenId: string;
  readonly name: string;
  readonly ziel: { readonly id: AusflugszielId; readonly name: string; readonly reiten: boolean; readonly amHof: boolean };
  readonly szeneId: string;
  /** Schlüssel des Szenenbilds in dieser Lage (`szenenBild`): meist `szeneId`, bei einer Fassung mit eigenem Bild dieses. */
  readonly bild: string;
  readonly titel: string;
  readonly text: string;
  /** Aufnahmen zum Text (ADR 0059). */
  readonly aufnahmen: readonly string[];
  /**
   * Die Wahlmöglichkeiten, die dem Drachen offen stehen; `waehleImAusflug(stand, index, ausfuehrung?)`. Eine vom Wesen
   * oder einem Wert geöffnete Wahl fehlt, wenn sie ihm nicht offen ist (ADR 0032), darum zählt `index`, nicht die Stelle.
   */
  readonly wahl: readonly AusflugWahl[];
}

/** Probe einer Wahl für die Anzeige. */
function probeAnzeige(w: AusflugWahlDef): AusflugWahl['probe'] {
  const p = w.probe;
  if (!p) return null;
  switch (p.art) {
    case 'disziplin': return { name: PROBEN_KULISSEN[p.kulisse].name, art: PROBEN_KULISSEN[p.kulisse].aufgabe.disziplin };
    case 'karte': return { name: ABENTEUER_TEXTE.karteLesen, art: 'karte' };
    default: return p satisfies never;
  }
}

const ZU = { offen: false, vermerk: null } as const;

/**
 * Steht eine Wahl diesem Drachen offen, und warum (ADR 0032)? Ohne `oeffnetDurch` immer, ohne Vermerk; sonst mit
 * dem passenden Wesenszug oder ab der Ausprägung des Werts, mit Vermerk („Weil Funkel mutig ist.“).
 */
const BESCHAEFTIGUNG_OEFFNET = {
  spielen: 'gern spielt',
  fliegen: 'gern fliegt',
  schwimmen: 'gern schwimmt',
  graben: 'gern gräbt',
  sonnenbaden: 'gern in der Sonne liegt',
} as const;

export function wahlOffen(stand: Spielstand, d: Drache, w: AusflugWahlDef): { readonly offen: boolean; readonly vermerk: string | null } {
  if (w.brauchtFlug && !kannFliegen(phaenotypVon(d).aussehen)) return ZU;
  const o = w.oeffnetDurch;
  if (!o) return { offen: true, vermerk: null };
  switch (o.art) {
    case 'wesen': return wesenZuege(d).includes(o.zug) ? { offen: true, vermerk: `Weil ${fuelleText(`{name} ${WESEN_ZUG_NAMEN[o.zug]} ist`, d)}.` } : ZU;
    case 'wert': return auspraegung(d, stand.woche)[o.attribut] >= o.ab ? { offen: true, vermerk: `Weil ${fuelleText(WERT_OEFFNET_TEXTE[o.attribut], d)}.` } : ZU;
    case 'art': return hauptart(d.artanteile) === o.spielArt ? { offen: true, vermerk: `Weil ${fuelleText(`{name} ein ${ARTEN[o.spielArt].name} ist`, d)}.` } : ZU;
    case 'eigenheit': return hatEigenheit(d, o.eigenheit) ? { offen: true, vermerk: `Weil ${fuelleText(`{name} ${EIGENHEITEN[o.eigenheit].name} ist`, d)}.` } : ZU;
    case 'beschaeftigung': return d.vorlieben.beschaeftigung === o.beschaeftigung ? { offen: true, vermerk: `Weil ${fuelleText(`{name} ${BESCHAEFTIGUNG_OEFFNET[o.beschaeftigung]}`, d)}.` } : ZU;
    default: return o satisfies never;
  }
}

/**
 * Die Szene, wie der Spieler sie sieht. Als Ort steht der Ort der Szene da: Die Schlussstation nach einer ungeordneten
 * Gruppe (C1) kann auf jedes ihrer Ziele folgen und spielt trotzdem an ihrem eigenen (Wegscheid liegt am Wald).
 */
function szeneAnzeige(stand: Spielstand, d: Drache, def: AusflugSzeneDef): AusflugSzene {
  const ziel = AUSFLUGSZIELE[def.ziel];
  const a = stand.ausfluege;
  const lage = lageVon(stand, d);
  const schonung = schonungsGrund(stand, d.id);
  return {
    drachenId: d.id, name: d.rufname, ziel: { id: ziel.id, name: ziel.name, reiten: ziel.reiten, amHof: ziel.amHof }, szeneId: def.id, bild: szenenBild(def, a, lage),
    titel: fuelleText(def.titel, d), text: fuelleText(szenenText(def, a, lage), d),
    aufnahmen: aufnahmen(sprichSzene(szenenText(def, a, lage))),
    wahl: def.wahl.flatMap((w: AusflugWahlDef, i): AusflugWahl[] => {
      const offen = wahlOffen(stand, d, w);
      const gesperrt = (w.probe?.art === 'disziplin' ? schonung : null) ?? (w.probe ? probenSperre(d, w.probe) : null);
      return offen.offen && wahlErscheint(w, a, lage)
        ? [{
          index: i as WahlIndex, text: fuelleText(w.text, d), moeglich: alleErfuellt(w.voraussetzungen, a, lage) && gesperrt === null,
          fehlt: fehlendeGegenstaende(w.voraussetzungen, a), gesperrt, probe: probeAnzeige(w), geoeffnet: offen.vermerk,
        }]
        : [];
    }),
  };
}

/** Beginnt einen Ausflug (verbraucht einen besonderen Tag) und liefert die Szene mit ihren Wahlmöglichkeiten. */
export function beginneAusflug(stand: Spielstand, drachenId: string, zielId: string): { stand: Spielstand; szene: AusflugSzene } {
  const grund = pruefeAusflug(stand, drachenId, zielId);
  if (grund) throw new Spielfehler('ausflugNichtMoeglich', grund);
  const ziel = AUSFLUGSZIELE[zielId as AusflugszielId];
  return brichAuf(stand, drachenId, (s, d, zufall) => waehleSzene(s, d, ziel.id, zufall));
}

/**
 * Bricht zu einem Ausflug auf, dessen Szene `szene` bestimmt (aus dem Stand nach dem Zug des Zufallsstroms): verbraucht
 * den Tag, merkt die Szene als laufenden Ausflug. Die Prüfung macht der Aufrufer (`beginneAusflug`, `geheGeruechtNach`).
 */
export function brichAuf(
  stand: Spielstand, drachenId: string, szene: (s: Spielstand, d: Drache, zufall: Zufall) => AusflugSzeneDef,
): { stand: Spielstand; szene: AusflugSzene } {
  const strom = zufallsstrom(stand);
  const d = strom.stand.drachen[drachenId]!;
  const def = szene(strom.stand, d, strom.zufall);
  const ziel = AUSFLUGSZIELE[def.ziel];
  let s = ziel.amHof
    ? mitZeitraumEreignis(strom.stand, { art: 'besondererTag', text: `Am Gestüt mit ${d.rufname}: ${fuelleText(def.titel, d)}.`, drachenId })
    : nutzeTag(strom.stand, 'ausflug', drachenId, `Ausflug mit ${d.rufname} ${ziel.richtung}: ${fuelleText(def.titel, d)}.`, drachenId);
  s = {
    ...s,
    zuwendung: {
      ...s.zuwendung,
      ausflug: { drachenId, ziel: ziel.id, szene: def.id, woche: s.woche },
      szenen: [...s.zuwendung.szenen, def.id].slice(-2 * AUSFLUG.erinnerung),
    },
  };
  return { stand: s, szene: szeneAnzeige(s, d, def) };
}

/** Die Szene des begonnenen Ausflugs (Wahl steht noch aus) oder `null`. */
export function laufenderAusflug(stand: Spielstand): AusflugSzene | null {
  const a = stand.zuwendung.ausflug;
  const d = a ? stand.drachen[a.drachenId] : undefined;
  const def = a ? AUSFLUG_SZENEN.find((x) => x.id === a.szene) : undefined;
  return a && d && def ? szeneAnzeige(stand, d, def) : null;
}

/**
 * Prüft eine Wahl im laufenden Ausflug; Grund oder `null`. Ob ein gespieltes Ergebnis einer Probe stimmen kann (Rennzeit,
 * Punkte, Grabungsstelle), prüft erst die Auswertung (`waehleImAusflug` wirft dann), wie bei `werteStartAus`.
 */
export function pruefeAusflugswahl(stand: Spielstand, wahl: number, ausfuehrung?: ProbenAusfuehrung): string | null {
  const szene = laufenderAusflug(stand);
  if (!szene) return 'Gerade ist kein Ausflug unterwegs.';
  const w = szene.wahl.find((x) => x.index === wahl);
  if (!w) return 'Bitte eine der Möglichkeiten wählen.';
  // Schonung (ADR 0037) und Flugproben ohne Flug (Q1) sperren eine Wahl mit eigenem Grund (`szeneAnzeige`).
  if (w.gesperrt) return w.gesperrt;
  if (!w.moeglich) return fehltText(w.fehlt);
  // „Allein“ heißt: ohne Minispiel; das geht bei jeder Wahl. Ein gespieltes Ergebnis nur bei einer Probe.
  if (ausfuehrung !== undefined && ausfuehrung !== 'allein' && !w.probe) return ABENTEUER_TEXTE.probeFehlt;
  const begonnen = stand.zuwendung.ausflug?.probeBegonnen;
  if (begonnen === undefined) return ausfuehrung === 'aufgegeben' ? ABENTEUER_TEXTE.probeNichtBegonnen : null;
  // Eine begonnene Probe gilt: keine andere Wahl mehr, und allein versucht sie der Drache auch nicht
  return wahl === begonnen && ausfuehrung !== undefined && ausfuehrung !== 'allein' ? null : ABENTEUER_TEXTE.probeBegonnen;
}

/** Prüft, ob die Probe dieser Wahl im Minispiel beginnen kann; Grund oder `null`. */
export function pruefeProbenbeginn(stand: Spielstand, wahl: number): string | null {
  const grund = pruefeAusflugswahl(stand, wahl);
  if (grund) return grund;
  return laufenderAusflug(stand)?.wahl.find((x) => x.index === wahl)?.probe ? null : ABENTEUER_TEXTE.probeFehlt;
}

/**
 * Die Probe der Wahl beginnt im Minispiel. Ab jetzt zählt sie: `waehleImAusflug` beendet sie mit dem Ergebnis oder
 * `'aufgegeben'` (misslungen). Beim Karte lesen läuft keine Zeit und es zeigt sich nichts vor dem Graben; diese Probe
 * beginnt die App nicht.
 */
export function beginneProbe(stand: Spielstand, wahl: WahlIndex): Spielstand {
  const grund = pruefeProbenbeginn(stand, wahl);
  if (grund) throw new Spielfehler('probeNichtMoeglich', grund);
  return { ...stand, zuwendung: { ...stand.zuwendung, ausflug: { ...stand.zuwendung.ausflug!, probeBegonnen: wahl } } };
}

export interface AusflugErgebnis extends TagErgebnis {
  /** Aufnahmen zum Text (ADR 0059). */
  readonly aufnahmen: readonly string[];
  /** Die gewählte Möglichkeit. */
  readonly wahl: string;
  /** Neu entdeckte Eigenheit oder Vorliebe (Text) oder `null`. */
  readonly entdeckung: string | null;
  readonly fundstueck: string | null;
  /** Ausgang der Probe, wenn die Wahl eine verlangte, sonst `null`. */
  readonly probe: ProbenErgebnis | null;
  /** Die Folgeszene am selben Tag, wenn das Ergebnis eine nennt und sie möglich ist (ADR 0032), sonst `null`. */
  readonly folge: AusflugSzene | null;
  /**
   * Was das Gestüt in dieser Szene neu gehört hat (Texte der Gerüchte, `GERUECHTE`): das Gerücht, von dem die Szene
   * erzählt (`AusflugSzeneDef.erzaehlt`), dann das der Wahl; schon bekannte fehlen. So erfährt man es in der Szene
   * selbst, nicht erst im Abenteuerbuch (Spieltest 2, Nr. 30).
   */
  readonly geruechte: readonly string[];
}

/**
 * Vermerkt eine erlebte Szene mit der getroffenen Wahl: zählt, merkt das erste Mal (Woche, Drache), die Wahl und ob
 * sie die Szene abschließt (ohne Angabe: ob das Ergebnis der Wahl abschließt; eine misslungene Probe schließt nie ab).
 */
export function vermerkeSzene(
  a: Ausflugsstand, def: AusflugSzeneDef, wahl: WahlIndex, drachenId: string, woche: number,
  schliesstAb: boolean = wahlAn(def, wahl)?.ergebnis.schliesstAb === true,
): Ausflugsstand {
  const alt = a.erlebt[def.id];
  const gewaehlt = alt?.gewaehlt.includes(wahl) ? alt.gewaehlt : [...(alt?.gewaehlt ?? []), wahl].sort((x, y) => x - y);
  const abgeschlossen = alt?.abgeschlossen ?? (schliesstAb ? woche : undefined);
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

/** Die Gerüchte, die eine Wahl dieser Szene bringt: das, von dem die Szene erzählt, dann das des Ergebnisses. */
function geruechteDerWahl(def: AusflugSzeneDef, e: AusflugErgebnisDef): GeruechtId[] {
  return [def.erzaehlt, e.geruecht].filter((g): g is GeruechtId => g !== undefined);
}

/**
 * Nimmt die Gerüchte der Wahl und einen Gegenstand aus dem Ergebnis in den Stand der Ausflüge auf; Zeilen für die
 * Wirkungen und die neu gehörten Gerüchte.
 */
function nimmAuf(a: Ausflugsstand, def: AusflugSzeneDef, e: AusflugErgebnisDef): { ausfluege: Ausflugsstand; zeilen: string[]; neu: GeruechtId[] } {
  let ausfluege = a;
  const zeilen: string[] = [];
  const neu: GeruechtId[] = [];
  for (const g of geruechteDerWahl(def, e)) {
    if (ausfluege.geruechte.includes(g)) continue;
    ausfluege = { ...ausfluege, geruechte: [...ausfluege.geruechte, g] };
    neu.push(g);
  }
  if (e.gegenstand && !ausfluege.gegenstaende.includes(e.gegenstand)) {
    ausfluege = { ...ausfluege, gegenstaende: [...ausfluege.gegenstaende, e.gegenstand] };
    zeilen.push(`Gefunden: ${GEGENSTAENDE[e.gegenstand].name}`);
  }
  return { ausfluege, zeilen, neu };
}

/**
 * Trifft die Wahl im laufenden Ausflug: Bindung, Stimmung, Entdeckungen, Erfahrung, kleine Funde, Gerüchte und
 * Gegenstände. Verlangt die Wahl eine Probe, sagt `ausfuehrung`, wie sie lief (ohne Angabe versucht es der Drache
 * allein, `'allein'`); das Ergebnis der Probe entscheidet zwischen `ergebnis` und `misslungen`.
 */
export function waehleImAusflug(
  stand: Spielstand, wahl: number, ausfuehrung?: ProbenAusfuehrung,
): { stand: Spielstand; ergebnis: AusflugErgebnis } {
  const grund = pruefeAusflugswahl(stand, wahl, ausfuehrung);
  if (grund) throw new Spielfehler('ausflugswahlNichtMoeglich', grund);
  const a = stand.zuwendung.ausflug!;
  const { probeBegonnen: _, ...ohneProbe } = a;
  const def = AUSFLUG_SZENEN.find((x) => x.id === a.szene)!;
  const ziel = AUSFLUGSZIELE[def.ziel];
  const index = wahl as WahlIndex;
  const w = wahlAn(def, index)!;
  const probe = w.probe ? werteProbeAus(stand, wahl, ausfuehrung ?? 'allein') : null;
  const e: AusflugErgebnisDef = w.misslungen && probe && !probe.gelungen ? w.misslungen : w.ergebnis;
  const strom = zufallsstrom(stand);
  let s = strom.stand;
  let d = s.drachen[a.drachenId]!;
  const wirkungen: string[] = [];
  if (probe) wirkungen.push(`${probe.name}: ${probe.gelungen ? 'gelungen' : 'misslungen'}`);

  // Bindung: der Ausflug selbst (nicht in einer Folgeszene und nicht bei Hof-Szenen ohne besonderen Tag) und die Wahl; Wasserratten gewinnen an Küste und Bergsee mehr.
  const amWasser = EIGENHEIT_WIRKUNG.wasserratteZiele.includes(def.ziel);
  const wasserFaktor = amWasser && hatEigenheit(d, 'wasserratte') ? EIGENHEIT_WIRKUNG.wasserratteFaktor : 1;
  const grundBindung = a.folge || ziel.amHof ? 0 : TAG_ARTEN.ausflug.bindung;
  const b = tagesBindung(d, s.woche, (grundBindung + (e.bindung ?? 0)) * wasserFaktor);
  d = b.drache;
  if (b.zuwachs > 0) wirkungen.push(`Bindung +${zahlText(b.zuwachs)}`);
  if (e.erfahrung) {
    const x = erfahrungsZuwachs(d.erfahrung[e.erfahrung.disziplin], e.erfahrung.wert * wasserFaktor);
    d = mitErfahrung(d, e.erfahrung.disziplin, x, s.woche);
    if (x > 0) wirkungen.push(`Erfahrung ${DISZIPLIN_NAMEN[e.erfahrung.disziplin]} +${zahlText(x)}`);
  }
  if (e.erschoepfung) d = { ...d, erschoepfung: Math.min(1, Math.round((d.erschoepfung + e.erschoepfung) * 10000) / 10000) };

  // Entdecken: zuerst, was zur Szene passt (am Wasser auch „Wasserratte“).
  let entdeckung: string | null = null;
  if (e.aufdecken) {
    const p = def.passtZu;
    const passend = (v: Verborgenes) => (v.art === 'eigenheit' && ((p?.eigenheiten ?? []).includes(v.id) || (amWasser && v.id === 'wasserratte')))
      || (v.art === 'vorliebe' && v.vorliebe === 'beschaeftigung' && (p?.beschaeftigung ?? []).includes(d.vorlieben.beschaeftigung));
    const auswahl = verborgenes(d).some(passend) ? passend : () => true;
    const r = deckeZufaelligAuf(d, strom.zufall, e.aufdecken, s.woche, 'ausflug', auswahl);
    d = r.drache;
    if (r.ereignis) {
      entdeckung = r.ereignis.text;
      wirkungen.push(`Entdeckt: ${r.ereignis.text}`);
    }
  }

  // E2: Wurde die Wahl über eine noch unentdeckte Eigenheit geöffnet, deckt sie diese direkt auf.
  if (w.oeffnetDurch?.art === 'eigenheit') {
    const eigId = w.oeffnetDurch.eigenheit;
    const eintrag = d.eigenheiten.find((x) => x.id === eigId && !x.aufgedeckt);
    if (eintrag) {
      d = { ...d, eigenheiten: d.eigenheiten.map((x) => (x.id === eigId ? { ...x, aufgedeckt: { woche: s.woche, quelle: 'ausflug' as const } } : x)) };
      entdeckung = `${d.rufname}: Eigenheit ${EIGENHEITEN[eigId].name} entdeckt.`;
      wirkungen.push(`Entdeckt: ${entdeckung}`);
    }
  }

  // Funde.
  const gold = (e.gold ?? 0) + (e.futter ?? 0);
  if (e.gold) wirkungen.push(`+${e.gold} Gold`);
  if (e.futter) wirkungen.push(`Futter im Wert von ${e.futter} Gold`);
  if (e.fundstueck) {
    const andenken = HORTSTUECKE[e.fundstueck].text;
    d = mitLebensbuch(d, { woche: s.woche, art: 'fundstueck', text: `Fand ${andenken}.`, bezug: def.id, hort: { art: 'andenken', id: e.fundstueck } });
    wirkungen.push(`Fundstück fürs Lebensbuch: ${andenken}`);
  }
  // Das gezeigte Bild (Lage vor der Wahl): Eine Fassung mit eigenem Bild bleibt so in Erinnerung, wie sie gesehen wurde.
  const bild = szenenBild(def, stand.ausfluege, lageVon(stand));
  d = mitLebensbuch(d, {
    woche: s.woche, art: 'ausflug', text: ziel.amHof ? `Am Gestüt: ${fuelleText(def.titel, d)}.` : `Ausflug ${ziel.richtung}: ${fuelleText(def.titel, d)}.`, bezug: def.id,
    ...(bild === def.id ? {} : { bild }),
  });
  // Beiname: alle verdienten sammeln (ohne Doppelte); der erste wird aktiv, weitere lassen sich im Steckbrief wählen.
  if (e.beiname !== undefined && !beinamenIdsVon(d).includes(e.beiname)) {
    d = mitBeiname(d, e.beiname);
    const name = beinameDef(e.beiname)[d.geschlecht];
    d = mitLebensbuch(d, { woche: s.woche, art: 'beiname', text: `Bekam den Beinamen „${name}“.`, bezug: def.id });
    wirkungen.push(`Beiname: ${name}`);
  }
  let besonderes: ReturnType<typeof nimmFundstueckAuf> | null = null;
  if (e.besonderesFundstueck) {
    besonderes = nimmFundstueckAuf(s, e.besonderesFundstueck, d.id);
    if (besonderes.neu) {
      d = mitLebensbuch(d, { woche: s.woche, art: 'fundstueck', text: `Fand ${BESONDERE_FUNDSTUECKE[e.besonderesFundstueck].name}.`, bezug: def.id, hort: { art: 'fundstueck', id: e.besonderesFundstueck } });
    }
    wirkungen.push(besonderes.zeile);
  }

  const aufgenommen = nimmAuf(s.ausfluege, def, e);
  wirkungen.push(...aufgenommen.zeilen);
  let glueck: ReturnType<typeof nimmGluecksbringerAuf> | null = null;
  if (e.gluecksbringer) {
    glueck = nimmGluecksbringerAuf(mitDrache(besonderes?.stand ?? s, d), e.gluecksbringer, d.id);
    d = glueck.stand.drachen[d.id]!;
    if (glueck.zeile) wirkungen.push(glueck.zeile);
  }

  const stimmung = (ziel.amHof ? 0 : 1) + (e.stimmung ?? 0);
  if (!ziel.amHof || (e.stimmung ?? 0) > 0) d = froher(d);
  // K.-o.-Kampfproben (Grauschwinge, Steinkreis) prüfen Blessuren nach eigenem Rest-LP-Anteil (ADR 0037).
  let blessurEreignis: string | null = null;
  if (probe && 'eigenLp' in probe && probe.eigenLp) {
    const aerztin = anwesendeTieraerztin(s);
    const restAnteil = probe.eigenLp.eigen / Math.max(1, probe.eigenLp.max);
    const bis = ziehKoBlessur(s.zufall.seed, `ausflug:${def.id}:${s.woche}:${d.id}`, d, restAnteil, s.woche, aerztin !== null);
    if (bis !== null) {
      const anlass = 'auf dem Ausflug';
      d = mitBlessur(d, s.woche, bis, anlass, aerztin !== null);
      blessurEreignis = blessurText(d, anlass, bis, aerztin?.name ?? null);
      wirkungen.push(`Blessur: geschont bis Woche ${kalender(bis).wocheImJahr}`);
    }
  }
  s = mitTagesStimmung(mitDrache(glueck?.stand ?? besonderes?.stand ?? s, d), d.id, stimmung);
  if (blessurEreignis) s = mitZeitraumEreignis(s, { art: 'blessur', text: blessurEreignis, drachenId: d.id });
  const ausfluege = vermerkeSzene(aufgenommen.ausfluege, def, index, d.id, a.woche, e.schliesstAb === true);
  // Je neuem Gerücht: ob man ihm nachgehen kann, sonst warum nicht (im Stand nach dieser Szene)
  for (const g of aufgenommen.neu) wirkungen.push(neuesGeruechtZeile(ausfluege, lageVon(s), g));
  // Folgeszene am selben Tag: Sie ersetzt die laufende Szene (`folge: true`, keine zweite Grundbindung).
  const folgeDef = e.folge === undefined ? undefined : AUSFLUG_SZENEN.find((x) => x.id === e.folge);
  const folge = folgeDef && szeneMoeglich(folgeDef, ausfluege, lageVon(s, d)) ? folgeDef : null;
  s = {
    ...s,
    gestuet: { ...s.gestuet, geld: Math.round((s.gestuet.geld + gold) * 10) / 10 },
    zuwendung: {
      ...s.zuwendung,
      ausflug: folge ? { ...ohneProbe, szene: folge.id, folge: true } : null,
      ...(folge ? { szenen: [...s.zuwendung.szenen, folge.id].slice(-2 * AUSFLUG.erinnerung) } : {}),
    },
    ausfluege,
  };
  // Ware für den Krämer (ADR 0055): einmal je Ausflug, nicht noch einmal in der Folgeszene.
  if (!a.folge) {
    const ware = mitKraemerfund(s, ziel.id);
    s = ware.stand;
    if (ware.zeile) wirkungen.push(ware.zeile);
  }
  // E3: Einmaliges wildes Ei ins Bruthaus (Eierkiste)
  if (e.wildesEi && !stand.ausfluege.erlebt[def.id]?.abgeschlossen) {
    const zEi = festerZufall(s.zufall.seed, `ausflug-ei:${def.id}`);
    s = erzeugeBelohnungsEi(s, e.wildesEi, zEi).stand;
    wirkungen.push(`Wildes ${ARTEN[e.wildesEi].name}-Ei im Bruthaus`);
  }
  // E4 / R6: Persönlicher Abenteuerbrief (Alltagston, im Schubladenschrank aufbewahrbar und rahmbar).
  if (e.brief) {
    s = schreibeBrief(s, {
      art: 'abenteuerbrief',
      absender: e.brief.absender,
      betreff: fuelleText(e.brief.betreff, d),
      text: fuelleText(e.brief.text, d),
      aufnahmen: aufnahmen(sprichAbenteuerbrief(e.brief)),
    });
    wirkungen.push(`Neuer Brief: ${e.brief.betreff}`);
  }
  const fertig = abschliessen(s);
  return {
    stand: fertig.stand,
    ergebnis: {
      art: 'ausflug', zielId: d.id, titel: fuelleText(def.titel, d), text: fuelleText(e.text, d), aufnahmen: aufnahmen(sprichSzene(e.text)), wirkungen,
      bindungsmomente: fertig.bindungsmomente, wahl: fuelleText(w.text, d), entdeckung, fundstueck: e.fundstueck ? HORTSTUECKE[e.fundstueck].text : null, probe,
      folge: folge ? szeneAnzeige(fertig.stand, fertig.stand.drachen[d.id]!, folge) : null,
      geruechte: aufgenommen.neu.map((g) => GERUECHTE[g].text),
    },
  };
}
