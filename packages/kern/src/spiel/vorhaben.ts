/**
 * Vorhaben der Jahreszeit (ADR 0062, drachenleben.md): Zu Beginn jeder Jahreszeit nimmt sich der Spieler eines vor, meist
 * mit einem Drachen. Es wirkt jede Woche und schließt am Ende der Jahreszeit mit einem Brief des Stallburschen. Welche es
 * gibt und was sie tun, steht in `daten/vorhaben.ts`; hier stehen Wahl, Wochenwirkung, Abschluss und die Ansicht für den
 * „Plan der Jahreszeit“.
 */
import { BESONDERE_TAGE } from './daten/zuwendung.ts';
import { VORHABEN, VORHABEN_TEXTE, type VorhabenDef, type VorhabenId } from './daten/vorhaben.ts';
import { type BesondereTage, besondereTage } from './besondere-tage.ts';
import { type Verborgenes, bindungsZuwachs, deckeAuf, mitBindung, mitLebensbuch, saisonSchluessel, verborgenes } from './drachenleben.ts';
import { eigeneDrachen, festerZufall, fuelleText, halterDef, hebeGlanz, idNummer, istEigen, kannFliegen, JAHRESZEIT_NAMEN, kalender, lebensphase, mitDrache, phaenotypVon } from './grundlagen.ts';
import { ABSENDER, schreibeBrief } from './post.ts';
import { aufnahmen } from './sprechen.ts';
import { sprichVorhaben } from './sprechtexte.ts';
import {
  type Brief, type Drache, type EntfallenesVorhaben, type Ereignis, type GewaehltesVorhaben, type Jahreszeit, type Lebensphase,
  type Spielstand, Spielfehler,
} from './typen.ts';
import { abwesenheitsGrund } from './unterwegs.ts';

const IDS = Object.keys(VORHABEN) as VorhabenId[];
const JUNG: ReadonlySet<Lebensphase> = new Set(['schluepfling', 'jungdrache', 'halbstarker']);
/** Rundet einen Anteil auf vier Stellen, höchstens 1. */
export const vierStellen = (x: number) => Math.min(1, Math.round(x * 10000) / 10000);

/** Das Vorhaben der laufenden Jahreszeit oder `null`. */
export function aktivesVorhaben(stand: Spielstand): GewaehltesVorhaben | null {
  const v = stand.zuwendung.vorhaben;
  return v && v.saison === saisonSchluessel(stand.woche) ? v : null;
}

/** Name des laufenden Vorhabens, wenn es gerade diesem Drachen gilt, sonst `null`. */
export function vorhabenFuer(stand: Spielstand, drachenId: string): string | null {
  const v = aktivesVorhaben(stand);
  return v?.ziel === drachenId ? VORHABEN[v.id].name : null;
}

// ---------------------------------------------------------------- Wahl

/** Braucht das Vorhaben einen Drachen, den der Spieler wählt? */
function mitDrachen(def: VorhabenDef): boolean {
  switch (def.fuer) {
    case 'drache': case 'startbereiter': case 'flieger': case 'vermittelter': return true;
    case 'alle': case 'junge': case 'gestuet': return false;
    default: return def.fuer satisfies never;
  }
}

/** Warum dieser Drache gerade nicht für das Vorhaben infrage kommt, oder `null`. */
export function pruefeVorhabenZiel(stand: Spielstand, id: VorhabenId, drachenId: string): string | null {
  const def = VORHABEN[id];
  const d = stand.drachen[drachenId];
  if (def.fuer === 'vermittelter') return d?.status === 'halter' ? null : 'Dieser Drache lebt nicht bei einem Halter.';
  if (!d || !istEigen(d)) return 'Der Drache gehört nicht zum Gestüt.';
  const weg = abwesenheitsGrund(stand, drachenId);
  if (weg) return weg;
  if (def.fuer === 'startbereiter' || def.fuer === 'flieger') {
    if (d.status === 'ruhestand') return `${d.rufname} genießt den Ruhestand.`;
    const phase = lebensphase(d, stand.woche);
    if (phase === 'schluepfling' || phase === 'jungdrache') return `${d.rufname} ist dafür noch zu jung.`;
    if (def.fuer === 'flieger' && !kannFliegen(phaenotypVon(d).aussehen)) return `${d.rufname} kann nicht fliegen.`;
  }
  if (def.deckAuf && verborgenes(d).length === 0) return `Über ${d.rufname} weißt du schon alles.`;
  return null;
}

/** Drachen, aus denen der Spieler für dieses Vorhaben wählt (nach ID, auch die gerade unpassenden). */
function zurWahl(stand: Spielstand, def: VorhabenDef): Drache[] {
  if (!mitDrachen(def)) return [];
  const liste = def.fuer === 'vermittelter' ? Object.values(stand.drachen).filter((d) => d.status === 'halter' && d.beiHalter?.weg === 'vermittelt') : eigeneDrachen(stand);
  return [...liste].sort((a, b) => idNummer(a.id) - idNummer(b.id));
}

/** Eigene Drachen, auf die das Vorhaben jede Woche wirkt (nach ID); wer gerade unterwegs ist, fehlt. */
function betroffene(stand: Spielstand, def: VorhabenDef, ziel: string | null): Drache[] {
  const da = eigeneDrachen(stand).filter((d) => abwesenheitsGrund(stand, d.id) === null).sort((a, b) => idNummer(a.id) - idNummer(b.id));
  switch (def.fuer) {
    case 'drache': case 'startbereiter': case 'flieger': return da.filter((d) => d.id === ziel);
    case 'alle': return da;
    case 'junge': return da.filter((d) => JUNG.has(lebensphase(d, stand.woche)));
    case 'vermittelter': case 'gestuet': return [];
    default: return def.fuer satisfies never;
  }
}

/** Warum sich die Wahl dieser Jahreszeit nicht mehr ändern lässt, oder `null`. */
function festGrund(stand: Spielstand): string | null {
  const v = aktivesVorhaben(stand);
  if (!v) return null;
  if (v.woche !== stand.woche) return `Für diesen ${JAHRESZEIT_NAMEN[kalender(stand.woche).jahreszeit]} hast du dir schon etwas vorgenommen.`;
  // Ein zusätzlicher Tag, der schon verbraucht ist, lässt sich nicht zurückgeben.
  if (VORHABEN[v.id].besondereTage && besondereTage(stand).genutzt.length > BESONDERE_TAGE.jeJahreszeit) return 'Der zusätzliche Tag ist schon verbraucht.';
  return null;
}

/** Prüft das Vorhaben ohne Blick auf einen bestimmten Drachen: Jahreszeit, und ob es überhaupt jemandem gelten kann. */
function vorhabenGrund(stand: Spielstand, def: VorhabenDef): string | null {
  const jahreszeit = kalender(stand.woche).jahreszeit;
  if (def.jahreszeit !== null && def.jahreszeit !== jahreszeit) return `Das geht nur im ${JAHRESZEIT_NAMEN[def.jahreszeit]}.`;
  if (def.fuer === 'gestuet') return null;
  if (mitDrachen(def)) {
    const gruende = zurWahl(stand, def).map((d) => pruefeVorhabenZiel(stand, def.id, d.id));
    if (gruende.includes(null)) return null;
    if (def.fuer === 'vermittelter') return 'Du hast noch keinen Drachen an einen Halter vermittelt.';
    return gruende.length === 1 ? gruende[0]! : 'Gerade passt kein Drache dafür.';
  }
  if (betroffene(stand, def, null).length > 0) return null;
  return def.fuer === 'junge' ? 'Im Gestüt gibt es gerade keine Jungtiere.' : 'Gerade ist kein Drache im Gestüt.';
}

/** Prüft, ob sich der Spieler dieses Vorhaben (mit diesem Drachen) vornehmen kann; Grund oder `null`. */
export function pruefeVorhaben(stand: Spielstand, id: VorhabenId, ziel: string | null = null): string | null {
  const def = VORHABEN[id];
  if (!def) return 'Dieses Vorhaben gibt es nicht.';
  const grund = festGrund(stand) ?? vorhabenGrund(stand, def);
  if (grund) return grund;
  if (!mitDrachen(def)) return ziel === null ? null : 'Dieses Vorhaben gilt keinem einzelnen Drachen.';
  return ziel === null ? 'Wähle einen Drachen.' : pruefeVorhabenZiel(stand, id, ziel);
}

/** Nimmt sich ein Vorhaben für die laufende Jahreszeit vor. Bis zum Ende der Woche lässt sich die Wahl noch ändern. */
export function waehleVorhaben(stand: Spielstand, id: VorhabenId, ziel: string | null = null): Spielstand {
  const grund = pruefeVorhaben(stand, id, ziel);
  if (grund) throw new Spielfehler('vorhabenNichtMoeglich', grund);
  return {
    ...stand,
    zuwendung: { ...stand.zuwendung, vorhaben: { id, saison: saisonSchluessel(stand.woche), ziel, woche: stand.woche }, entfallen: null },
  };
}

// ---------------------------------------------------------------- Wirkung

/** Faktor, wenn der Drache dabei seiner Lieblingsbeschäftigung nachgeht. */
function gernFaktor(def: VorhabenDef, d: Drache): number {
  return def.vorliebe?.beschaeftigung === d.vorlieben.beschaeftigung ? def.vorliebe.faktor : 1;
}

/** Wirkung des Vorhabens in einer Woche: neuer Stand, Ereignisse und Stimmungspunkte je Drache. */
export function wirkeVorhaben(stand: Spielstand): { stand: Spielstand; ereignisse: Ereignis[]; stimmung: ReadonlyMap<string, number> } {
  const v = aktivesVorhaben(stand);
  const ereignisse: Ereignis[] = [];
  const stimmung = new Map<string, number>();
  if (!v) return { stand, ereignisse, stimmung };
  const def = VORHABEN[v.id];
  const w = def.jeWoche;
  let s = stand;
  for (const d of betroffene(stand, def, v.ziel)) {
    const zuwachs = bindungsZuwachs(d, lebensphase(d, s.woche), (w.bindung ?? 0) * gernFaktor(def, d));
    const b = mitBindung({
      ...d,
      glanz: w.glanz ? hebeGlanz(d.glanz, w.glanz.zuwachs, w.glanz.bis) : d.glanz,
      praesentation: vierStellen(d.praesentation + (w.praesentation ?? 0)),
      praegung: { ...d.praegung, zuwendung: d.praegung.zuwendung + (w.praegung ?? 0) },
    }, d.bindung + zuwachs, s.woche);
    if (b.ereignis) ereignisse.push(b.ereignis);
    s = mitDrache(s, b.drache);
    if (w.stimmung) stimmung.set(d.id, w.stimmung);
  }
  return { stand: s, ereignisse, stimmung };
}

/** Wie viel stärker das Training dieses Drachen durch das Vorhaben wirkt (Faktor). */
export function vorhabenTrainingsFaktor(stand: Spielstand, d: Drache): number {
  const v = aktivesVorhaben(stand);
  if (v?.ziel !== d.id) return 1;
  const def = VORHABEN[v.id];
  return 1 + (def.training ?? 0) * gernFaktor(def, d);
}

/** Führt dieser Drache auf freien Ausflügen gerade zu Szenen, die das Gestüt noch nicht erlebt hat? */
export function fuehrtZuNeuem(stand: Spielstand, drachenId: string): boolean {
  const v = aktivesVorhaben(stand);
  return v?.ziel === drachenId && VORHABEN[v.id].spur === true;
}

/** Was das Vorhaben am Ende sicher über den Drachen verrät, oder `null`. */
function entdeckung(stand: Spielstand, def: VorhabenDef, d: Drache, saison: string): Verborgenes | null {
  const offen = verborgenes(d);
  if (def.deckAuf && offen.length > 0) return festerZufall(stand.zufall.seed, `vorhaben:${saison}:${d.id}`).auswahl(offen);
  if (def.vorliebe?.beschaeftigung !== d.vorlieben.beschaeftigung) return null;
  return offen.find((x) => x.art === 'vorliebe' && x.vorliebe === 'beschaeftigung') ?? null;
}

/**
 * Schließt das Vorhaben der eben vergangenen Jahreszeit ab (Wochenwechsel, `stand.woche` steht schon in der neuen): was
 * es über den Drachen verrät, und der Brief des Stallburschen. Danach ist die Wahl wieder offen.
 */
export function schliesseVorhabenAb(stand: Spielstand): { stand: Spielstand; ereignisse: Ereignis[] } {
  const v = stand.zuwendung.vorhaben;
  let s: Spielstand = { ...stand, zuwendung: { ...stand.zuwendung, vorhaben: null, entfallen: null } };
  if (!v) return { stand: s, ereignisse: [] };
  const def = VORHABEN[v.id];
  const d = v.ziel ? (s.drachen[v.ziel] ?? null) : null;
  const halter = d?.beiHalter ? halterDef(d.beiHalter.id).name : '';
  const ereignisse: Ereignis[] = [];
  let geheimnis: Parameters<typeof sprichVorhaben>[1] = null;
  const absaetze = [fuelleText(def.abschluss.text, d, { halter })];
  if (d && def.fuer === 'vermittelter') {
    s = mitDrache(s, mitLebensbuch(d, { woche: s.woche, art: 'besuch', text: fuelleText(VORHABEN_TEXTE.besuchLebensbuch, d, { gestuet: s.gestuet.name }) }));
  } else if (d) {
    const was = entdeckung(s, def, d, v.saison);
    if (was) {
      const r = deckeAuf(d, was, s.woche, 'vorhaben');
      s = mitDrache(s, r.drache);
      ereignisse.push(r.ereignis);
      geheimnis = 'entdeckt';
      absaetze.push(fuelleText(VORHABEN_TEXTE.entdeckt, d, { entdeckung: r.ereignis.text }));
    } else if (def.deckAuf) {
      geheimnis = 'nichtsNeues';
      absaetze.push(fuelleText(VORHABEN_TEXTE.nichtsNeues, d));
    }
  }
  if (def.ruf) s = { ...s, gestuet: { ...s.gestuet, ruf: Math.min(100, s.gestuet.ruf + def.ruf) } };
  const betreff = fuelleText(def.abschluss.betreff, d);
  s = schreibeBrief(s, {
    art: 'vorhaben', absender: ABSENDER.stallbursche, betreff, text: absaetze.join('\n\n'), aufnahmen: aufnahmen(sprichVorhaben(v.id, geheimnis)),
    folgen: [...def.abschluss.folgen.map((f) => fuelleText(f, d)), ...(def.ruf ? [`Ruf +${def.ruf}`] : [])], ...(d ? { drachenId: d.id } : {}),
  });
  ereignisse.unshift({ art: 'vorhaben', text: `${def.name}: ${betreff}.`, ...(d ? { drachenId: d.id } : {}) });
  return { stand: s, ereignisse };
}

// ---------------------------------------------------------------- Ansicht

export interface VorhabenKandidat {
  readonly drachenId: string;
  readonly name: string;
  /** Warum gerade nicht, sonst `null`. */
  readonly grund: string | null;
  /** Dieser Drache tut das gern (nur, wenn der Spieler seine Lieblingsbeschäftigung schon kennt). */
  readonly gern: boolean;
}

export interface VorhabenAngebot {
  readonly id: VorhabenId;
  readonly name: string;
  readonly beschreibung: string;
  /** Steht nur in dieser Jahreszeit zur Wahl. */
  readonly derJahreszeit: boolean;
  /** Drachen zur Wahl (nach ID), leer, wenn das Vorhaben keinem einzelnen gilt. */
  readonly kandidaten: readonly VorhabenKandidat[];
  /** Warum das Vorhaben als Ganzes gerade nicht geht, sonst `null`. */
  readonly grund: string | null;
}

export interface Jahreszeitplan {
  readonly jahreszeit: Jahreszeit;
  /** Das gewählte Vorhaben (Name des Drachen, falls es einem gilt), sonst `null`. */
  readonly vorhaben: { readonly id: VorhabenId; readonly name: string; readonly beschreibung: string; readonly ziel: string | null; readonly zielName: string | null } | null;
  /** Lässt sich (noch) ein Vorhaben wählen oder die Wahl ändern? Grund oder `null`. */
  readonly festGrund: string | null;
  /** Was zur Wahl steht: erst die festen, dann die der Jahreszeit. */
  readonly angebot: readonly VorhabenAngebot[];
  /** Ein Vorhaben dieser Jahreszeit, dessen Drache weggefallen ist. */
  readonly entfallen: EntfallenesVorhaben | null;
  /** Brief zum Vorhaben der vorigen Jahreszeit, solange er in dieser Woche gekommen ist, sonst `null`. */
  readonly rueckblick: Brief | null;
  readonly besondereTage: BesondereTage;
}

/** Der Plan der Jahreszeit – Datenquelle für das gleichnamige Fenster. */
export function jahreszeitplan(stand: Spielstand): Jahreszeitplan {
  const jahreszeit = kalender(stand.woche).jahreszeit;
  const v = aktivesVorhaben(stand);
  const angebot = IDS.map((id) => VORHABEN[id]).filter((def) => def.jahreszeit === null || def.jahreszeit === jahreszeit)
    .map((def): VorhabenAngebot => ({
      id: def.id, name: def.name, beschreibung: def.beschreibung, derJahreszeit: def.jahreszeit !== null,
      kandidaten: zurWahl(stand, def).map((d) => ({
        drachenId: d.id, name: d.rufname, grund: pruefeVorhabenZiel(stand, def.id, d.id),
        gern: d.vorlieben.aufgedeckt.beschaeftigung !== null && def.vorliebe?.beschaeftigung === d.vorlieben.beschaeftigung,
      })),
      grund: vorhabenGrund(stand, def),
    }));
  return {
    jahreszeit,
    vorhaben: v ? {
      id: v.id, name: VORHABEN[v.id].name, beschreibung: VORHABEN[v.id].beschreibung, ziel: v.ziel,
      zielName: v.ziel ? (stand.drachen[v.ziel]?.rufname ?? null) : null,
    } : null,
    festGrund: festGrund(stand), angebot, entfallen: stand.zuwendung.entfallen,
    rueckblick: stand.post.find((b) => b.art === 'vorhaben' && b.woche === stand.woche) ?? null,
    besondereTage: besondereTage(stand),
  };
}
