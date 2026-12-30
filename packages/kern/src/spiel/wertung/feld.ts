/**
 * Das Gegnerfeld einer Veranstaltung: wer antritt (Zufallszüge, fest je Spiel und Veranstaltung), mit welchen Werten und
 * mit welchem Ergebnis. Was je Disziplin verschieden ist, kommt aus `DISZIPLINWERTUNG`.
 */
import { SPIEL_ART, type SpielArt } from '../daten/arten.ts';
import { BINDUNGSSTUFEN } from '../daten/drachenleben.ts';
import type { Stellwerte } from '../daten/schwierigkeit.ts';
import {
  GAST_GESTUETE, NPC_FELD, NPC_TAGESFORM, type RivaleDef, type RivaleId, RIVALEN, RIVALE_SCHWERPUNKT, TEILNEHMER,
} from '../daten/wettbewerb.ts';
import { erfahrungsFaktor } from '../drachenleben.ts';
import type { Veranstaltung } from '../festtage.ts';
import { festerZufall, kalender, zufallsname } from '../grundlagen.ts';
import { istGesetztImKampf, ligaMitglieder, mitGeladenen } from '../kampfliga-plan.ts';
import { gegnerFuehrungHoechstens, gegnerStaerke, stellwerte } from '../stellwerte.ts';
import type { Gegner, Liga, Platzierung, Spielstand } from '../typen.ts';
import type { Zufall } from '../../zufall.ts';
import { gestuetVerweis } from '../wettbewerb-einheit.ts';
import { type KampfNpc, ligaFeld } from '../wettbewerb-kampf.ts';
import { DISZIPLINWERTUNG } from './disziplinen.ts';
import { coachP, feldSchluessel, gewichtet, runde } from './gemeinsam.ts';
import { type Kampfgegner, kampfGast, kampfNpc, kampfgegnerIndex, losgegner, spieltagsplan } from './kampf.ts';
import * as schau from './schau.ts';
import type { Feld, FeldStarter, Npc, NpcErgebnis, NpcZug } from './schnittstelle.ts';
import * as zielschiessen from './zielschiessen.ts';

/**
 * Wer das Feld stellt: die Rivalen-Gestüte, in Klassen nur seltener Arten (Bodenrennen) die
 * Gastgestüte aus deren Heimat (`GAST_GESTUETE`, ADR 0017, 0029).
 */
function teilnehmendeGestuete(v: Veranstaltung): { readonly gestuete: readonly RivaleDef[]; readonly gast: boolean } {
  const arten = DISZIPLINWERTUNG[v.disziplin].arten(v);
  const gast = arten.every((a) => SPIEL_ART[a].verbreitung.art === 'selten');
  return { gestuete: gast ? GAST_GESTUETE.filter((g) => arten.includes(g.schwerpunkt)) : RIVALEN, gast };
}

/** Kennung eines Rivalen-Gestüts im Feld; `null` bei Gastgestüten (sie stehen nicht in `RIVALEN`). */
function rivalenKennung(g: RivaleDef): RivaleId | null {
  return RIVALEN.find((r) => r === g)?.id ?? null;
}

/** Mischt eine Liste mit festem Zufall (Fisher-Yates). */
function gemischt<T>(liste: readonly T[], zufall: Zufall): T[] {
  const x = [...liste];
  for (let i = x.length - 1; i > 0; i--) {
    const j = Math.floor(zufall.zahl() * (i + 1));
    [x[i], x[j]] = [x[j]!, x[i]!];
  }
  return x;
}

/**
 * Gegnerfeld einer Veranstaltung: fest je Spiel (Seed) und Veranstaltung. Sieben der acht Rivalen-Gestüte
 * schicken je einen Drachen. NPCs haben wie eigene Drachen Erfahrung (bis `ERFAHRUNG.bonus`) und gelegentlich eine Bindungsstufe.
 * - Schau: Die Stärke ist ein Anteil am Idealwert der Art (`NPC_FELD[liga].schau`); das Ergebnis liegt im Korridor.
 * - Rennen und Zielschießen (ADR 0021): Die Werte der Art mal dem Niveau ergeben den Drachen; sein Ergebnis folgt aus
 *   den Bezugsläufen auf der Aufgabe der Veranstaltung und der Führungsgüte des NPC (`ergebnisBeiP`).
 * `erwartet` ist das Ergebnis ohne die verborgene Tagesform; `ergebnis` enthält sie (± 3 %).
 * Niveau und Führungsdeckel folgen dem Grad des Spiels (`w` aus `stellwerte(stand)`); die Zufallszüge nicht.
 * Das Feld wird je Spiel, Veranstaltung und Grad zwischengespeichert (die Bezugsläufe sind Simulationen).
 */
export function gegnerfeld(seed: number, v: Veranstaltung, w: Stellwerte): Gegner[] {
  return FELDER(feldSchluessel(seed, v, w), () => rechneGegnerfeld(seed, v, w));
}

const FELDER = (() => {
  const m = new Map<string, Gegner[]>();
  return (schluessel: string, rechne: () => Gegner[]): Gegner[] => {
    const da = m.get(schluessel);
    if (da) return da;
    const neu = rechne();
    if (m.size >= 400) m.delete(m.keys().next().value!);
    m.set(schluessel, neu);
    return neu;
  };
})();

export function feldBesetzung(seed: number, v: Veranstaltung): readonly FeldStarter[] {
  return npcZuege(seed, v).map((z) => ({ rivale: z.rivale, gast: z.gast, art: z.art, name: z.name }));
}

const ZUEGE = new Map<string, readonly NpcZug[]>();

/** Alle Zufallszüge des Gegnerfelds (fest je Spiel und Veranstaltung, zwischengespeichert); in Liga und Turnier die des Spieltags. */
function npcZuege(seed: number, v: Veranstaltung): readonly NpcZug[] {
  const schluessel = `${seed}|${v.id}`;
  const da = ZUEGE.get(schluessel);
  if (da) return da;
  let neu: readonly NpcZug[];
  switch (v.modus) {
    case 'feld': neu = feldZuege(seed, v); break;
    case 'liga':
    case 'turnier':
      neu = ligaZuege(seed, v);
      break;
    default: return v.modus satisfies never;
  }
  if (ZUEGE.size >= 2000) ZUEGE.delete(ZUEGE.keys().next().value!);
  ZUEGE.set(schluessel, neu);
  return neu;
}

/**
 * Züge eines Felds: sieben Starter aus dem Strom der Veranstaltung – sieben der acht Rivalen, in Klassen nur seltener
 * Arten Gastgestüte, im Rennen dazu einige Gastgestüte der Gastart (`Disziplinwertung.gaeste`, ADR 0044).
 */
function feldZuege(seed: number, v: Veranstaltung): readonly NpcZug[] {
  const zufall = festerZufall(seed, `gegner:${v.id}`);
  const feld = NPC_FELD[v.liga];
  const [skillMin, skillMax] = feld.skill;
  const { gestuete, gast } = teilnehmendeGestuete(v);
  const wertung = DISZIPLINWERTUNG[v.disziplin];
  const einladung = wertung.gaeste(v);
  const gaeste = gemischt(einladung.gestuete, zufall).slice(0, einladung.anzahl);
  const starter = [
    ...gaeste.map((rivale) => ({ rivale, gast: true })),
    ...geladeneZuerst(gemischt(gestuete, zufall), v).slice(0, TEILNEHMER - 1 - gaeste.length).map((rivale) => ({ rivale, gast })),
  ];
  // Nur Felder mit Gästen werden noch einmal gemischt; alle anderen ziehen genau wie bisher.
  return (gaeste.length > 0 ? gemischt(starter, zufall) : starter).map(({ rivale, gast: istGast }): NpcZug => {
    const gezogen = istGast && einladung.gestuete.includes(rivale) ? rivale.schwerpunkt : wertung.npcArt(v, rivale, zufall);
    const art = istGeladen(rivale, v) && wertung.arten(v).includes(rivale.schwerpunkt) ? rivale.schwerpunkt : gezogen;
    const niveauZug = zufall.gauss();
    const erfahrungZug = zufall.zahl();
    const bindung = gewichtet(zufall, feld.bindung);
    const p = coachP(skillMin + (skillMax - skillMin) * zufall.zahl(), zufall);
    const tagesformZug = zufall.gauss();
    const name = zufallsname(zufall);
    const rauschen = zufall.gauss();
    return { rivale, gast: istGast, art, niveauZug, erfahrungZug, bindung, p, tagesformZug, name, rauschen };
  });
}

/** Ist dieses Gestüt zum eigenen Hoffest geladen (ADR 0049)? */
function istGeladen(g: RivaleDef, v: Veranstaltung): boolean {
  const id = rivalenKennung(g);
  return id !== null && (v.gaeste?.includes(id) ?? false);
}

/** Geladene Gestüte nach vorn, sonst dieselbe Reihenfolge: So stehen sie sicher im Feld. */
function geladeneZuerst(gestuete: readonly RivaleDef[], v: Veranstaltung): RivaleDef[] {
  return [...gestuete.filter((g) => istGeladen(g, v)), ...gestuete.filter((g) => !istGeladen(g, v))];
}

/** Fester Saisonkämpfer eines Rivalen in dieser Liga und diesem Jahr, mit der Tagesform dieser Veranstaltung. */
function ligaNpcZug(seed: number, jahr: number, liga: Liga, id: RivaleId, veranstaltungId: string): NpcZug {
  const rivale = RIVALEN.find((r) => r.id === id)!;
  const zufall = festerZufall(seed, `kampfliga-kaempfer:${jahr}:${liga}:${id}`);
  const schild = istGesetztImKampf(seed, id, jahr, liga);
  const feld = NPC_FELD[liga];
  const [skillMin, skillMax] = feld.skill;
  const art = schild || zufall.chance(RIVALE_SCHWERPUNKT) ? rivale.schwerpunkt : gewichtet(zufall, feld.kampfArten);
  const niveauZug = zufall.gauss();
  const erfahrungZug = zufall.zahl();
  const bindung = gewichtet(zufall, feld.bindung);
  const p = coachP(skillMin + (skillMax - skillMin) * zufall.zahl(), zufall);
  const name = zufallsname(zufall);
  const tagesformZug = festerZufall(seed, `kampfliga-tagesform:${veranstaltungId}:${id}`).gauss();
  return { rivale, gast: false, art, niveauZug, erfahrungZug, bindung, p, tagesformZug, name, rauschen: 0 };
}

/**
 * Züge eines Spieltags der Kampfliga (ADR 0033): die sieben Rivalen der Liga in der Reihenfolge des Spielplans
 * (`ligaMitglieder`), jeder mit seinem Kämpfer der Saison.
 */
function ligaZuege(seed: number, v: Veranstaltung): NpcZug[] {
  const jahr = kalender(v.woche).jahr;
  return mitGeladenen(ligaMitglieder(seed, jahr, v.liga), v.gaeste ?? []).map((id) => ligaNpcZug(seed, jahr, v.liga, id, v.id));
}

function npcDatenAusZug(v: Veranstaltung, w: Stellwerte, z: NpcZug): Npc {
  const feld = NPC_FELD[v.liga];
  const [erfahrungMin, erfahrungMax] = feld.erfahrung;
  const staerke = gegnerStaerke(w, v.liga, v.disziplin);
  const grenzen = staerke.grenzen;
  const { rivale, art, bindung, p, name, rauschen } = z;
  const niveau = Math.min(grenzen[1], Math.max(grenzen[0], staerke.mittel + staerke.streuung * z.niveauZug))
    * (1 + rivale.staerke);
  const erfahrung = Math.round(erfahrungMin + (erfahrungMax - erfahrungMin) * z.erfahrungZug);
  const b = runde(Math.max(5, DISZIPLINWERTUNG[v.disziplin].npcGrundwert(art, v) * niveau * erfahrungsFaktor(erfahrung)));
  // Für den Korridor bzw. das Tempo zählt nur die Bindungsstufe; ihre Untergrenze steht für die Stufe.
  const bindungO = BINDUNGSSTUFEN.find((x) => x.stufe === bindung)!.korridorO;
  const tagesform = Math.max(-NPC_TAGESFORM.max, Math.min(NPC_TAGESFORM.max, NPC_TAGESFORM.streuung * z.tagesformZug));
  return { art, niveau, erfahrung, b, bindungO, p, tagesform, rauschen, name };
}

/** Das Feld einer Veranstaltung mit Niveau, Erfahrung, Bindung, Führung und Tagesform der Gegner (ohne Ergebnis). */
export function feldVon(seed: number, v: Veranstaltung, w: Stellwerte): Feld {
  return { seed, v, w, gegner: npcZuege(seed, v).map((zug) => ({ zug, npc: npcDatenAusZug(v, w, zug) })) };
}

function rechneGegnerfeld(seed: number, v: Veranstaltung, w: Stellwerte): Gegner[] {
  const feld = feldVon(seed, v, w);
  const ergebnisse = feldErgebnisse(feld);
  return feld.gegner.map(({ zug: z, npc: n }, i) => ({
    name: z.name, gestuet: z.rivale.name, rivale: rivalenKennung(z.rivale), gast: z.gast, art: z.art, basiswert: n.b, erfahrung: n.erfahrung,
    bindungsstufe: z.bindung, p: z.p, ...ergebnisse[i]!,
  }));
}

/** Saisonkämpfer und Zugdaten eines einzelnen Rivalen für das Kampfturnier (gleicher Kämpfer wie an den Spieltagen). */
export function kampfNpcFuerRivale(
  seed: number, v: Veranstaltung, w: Stellwerte, id: RivaleId,
): { readonly rivale: RivaleDef; readonly art: SpielArt; readonly name: string; readonly npc: KampfNpc } {
  const jahr = kalender(v.woche).jahr;
  const z = ligaNpcZug(seed, jahr, v.liga, id, v.id);
  const n = npcDatenAusZug(v, w, z);
  return { rivale: z.rivale, art: z.art, name: z.name, npc: kampfNpc(v, n) };
}

/** Ergebnisse aller Gegner: im Feld jeder für sich, in der Kampfliga aus den Paarungen des Spieltags (`ligaFeld`). */
function feldErgebnisse(feld: Feld): NpcErgebnis[] {
  const { seed, v, w, gegner } = feld;
  switch (v.modus) {
    case 'feld': return gegner.map((_, i) => DISZIPLINWERTUNG[v.disziplin].npcErgebnis(feld, i));
    case 'liga': {
      const plan = spieltagsplan(seed, v);
      const r = ligaFeld(seed, v, plan.mitglieder, plan.paarungen, gegner.map(({ npc }) => kampfNpc(v, npc)), kampfGast(seed, v, w), gegnerFuehrungHoechstens(w));
      return r.map((x) => ({ ...x, korridor: null }));
    }
    // Im Turnier entstehen Kampfausgänge im K.-o.-Baum, nicht im Spieltag-Pool.
    case 'turnier': return gegner.map(() => ({ erwartet: 0, ergebnis: 0, korridor: null }));
    default: return v.modus satisfies never;
  }
}

/**
 * Die Gegner einer Veranstaltung mit ihrem Ergebnis, wie sie im Spielstand stehen (für Rangliste, Jahreswertung und
 * Bilanz). In der Kampfliga ändert der eigene Start das Ergebnis seines Gegners laut Spielplan: Ist er gewertet, gilt das
 * Ergebnis aus dem Kampf gegen den eigenen Drachen (`StartErgebnis.zweikampf`); wartet der Start noch, fehlt der Gegner
 * (sein Ergebnis entsteht erst mit dem Kampf); sonst gilt sein Kampf gegen den Gastkämpfer.
 */
export function gegnerImFeld(stand: Spielstand, v: Veranstaltung): Platzierung[] {
  const seed = stand.zufall.seed;
  const feld: Platzierung[] = gegnerfeld(seed, v, stellwerte(stand)).map((g) => ({
    name: g.name, ...gestuetVerweis(g), ergebnis: g.ergebnis, eigen: false, art: g.art, ...(g.gast ? { gast: true } : {}),
  }));
  const los = kampfgegnerIndex(seed, v);
  if (los === null) return feld;
  const gewertet = stand.wettbewerb.ergebnisse.find((e) => e.veranstaltungId === v.id && e.zweikampf);
  if (gewertet?.zweikampf) return feld.map((x, i) => (i === los ? { ...x, ergebnis: gewertet.zweikampf!.gegnerErgebnis } : x));
  if (stand.wettbewerb.offeneStarts.some((x) => x.veranstaltungId === v.id)) return feld.filter((_, i) => i !== los);
  return feld;
}

export function kampfgegner(seed: number, v: Veranstaltung, w: Stellwerte): Kampfgegner {
  return losgegner(feldVon(seed, v, w));
}

/** Alle Gegner einer Schaumeisterschaft (C10, ADR 0043). */
export function schauMeisterschaftsGegner(seed: number, v: Veranstaltung, w: Stellwerte): readonly schau.SchauGegner[] {
  return schau.meisterschaftsgegner(feldVon(seed, v, w));
}

/** Alle Gegner einer Zielschieß-Meisterschaft (C10, ADR 0043). */
export function schiessMeisterschaftsGegner(seed: number, v: Veranstaltung, w: Stellwerte): readonly zielschiessen.SchiessGegner[] {
  return zielschiessen.meisterschaftsgegner(feldVon(seed, v, w));
}
