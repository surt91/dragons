/**
 * Jahreswertung der Gestüte (ADR 0013): Je Liga und Disziplin sammeln das eigene Gestüt und die acht
 * Rivalen-Gestüte bei jeder Veranstaltung Punkte für Platz 1–4 (`JAHRESWERTUNG.punkte`). Gibt es an einem Festtag
 * mehrere Klassen – Flug- und Bodenrennen (ADR 0017) –, zählt je Gestüt nur sein bester Platz
 * in einer davon. So bringt ein Festtag jedem Gestüt höchstens einmal Punkte je Liga und Disziplin. In Woche 24 ehrt der Verband die drei besten Gestüte jeder
 * Wertung; ist das eigene darunter, gibt es Brief, Preisgeld und Ruf (Ruf nur unter dem Deckel der Liga).
 * In der Kampfliga (ADR 0033) ist die Wertung die Ligatabelle (`ligatabelle`); ihr Erster bekommt statt des
 * Ehrentellers den Ligapokal, der dem Stammkämpfer als Sieg zum Championtitel zählt (`ehrenSiege`).
 *
 * Die Wertung wird aus dem Kalender berechnet: Die NPC-Ergebnisse sind fest je Spiel und Veranstaltung
 * (`gegnerfeld`), die eigenen stehen in `stand.wettbewerb.ergebnisse`. Gewertet sind Festtage vergangener Wochen und im
 * laufenden Festtag jede Veranstaltung, deren eigener Start schon ausgetragen ist (`veranstaltungGewertet`).
 */
import {
  ARTIKEL, DISZIPLIN, DISZIPLIN_NAMEN, JAHRESWERTUNG, LIGA_REIHENFOLGE, LIGEN, RIVALEN, type RivaleId, WETTBEWERBSMODUS,
} from './daten/wettbewerb.ts';
import { type Festtag, type Veranstaltung, festtageImJahr, ligaImDativ } from './festtage.ts';
import { absoluteWoche, kalender, mitDrache } from './grundlagen.ts';
import { ABSENDER, AMTLICHER_GRUSS, briefschluss, schreibeBrief } from './post.ts';
import { aufnahmen } from './sprechen.ts';
import { sprichVerband } from './sprechtexte.ts';
import { type Disziplin, DISZIPLINEN, type Ehrung, type Ereignis, type Liga, type Platzierung, type Spielstand } from './typen.ts';
import { gegnerfeld } from './wettbewerb-wertung.ts';
import { stellwerte } from './stellwerte.ts';
import { gestuetVerweis, ordnung, platzUnter, rivaleVon } from './wettbewerb-einheit.ts';
import { ligaRuf, mitChampiontitel, rufDeckelFolge } from './wettbewerb.ts';
import { type Ligatabelle, ligatabelle, stammkaempfer } from './kampfliga.ts';
import { wertetAlsLiga } from './kampfliga-plan.ts';
import { ehrenplatz, veranstaltungGewertet } from './wettbewerb-einheit.ts';

export interface GestuetPunkte {
  /** Name zur Anzeige (bei Rivalen aus dem Katalog). */
  readonly gestuet: string;
  readonly eigen: boolean;
  /** Kennung des Rivalen-Gestüts; `null` beim eigenen Gestüt. */
  readonly rivale: RivaleId | null;
  readonly punkte: number;
  /** Anzahl der Plätze 1, 2, 3 und 4. */
  readonly plaetze: readonly number[];
  /** Rang in der Wertung (1 = bestes Gestüt). */
  readonly rang: number;
}

/**
 * Eine Wertung je Liga und Disziplin. `feld`: Punkte für Platz 1–4 je Veranstaltung (`plaetze`). `liga` (Kampfliga,
 * ADR 0033): die Ligatabelle; `rangliste` trägt dort die Tabellenpunkte und den Tabellenplatz (`plaetze` leer).
 */
export type Wertungstabelle =
  | { readonly modus: 'feld'; readonly liga: Liga; readonly disziplin: Disziplin; readonly rangliste: readonly GestuetPunkte[] }
  | { readonly modus: 'liga'; readonly liga: Liga; readonly disziplin: Disziplin; readonly rangliste: readonly GestuetPunkte[]; readonly tabelle: Ligatabelle };

export interface Jahreswertung {
  readonly jahr: number;
  /** Gewertete Festtage (vergangene Wochen) und noch ausstehende. */
  readonly gewertet: number;
  readonly ausstehend: number;
  /** Je Liga (`LIGA_REIHENFOLGE`) und Disziplin (`DISZIPLINEN`) eine Tabelle. */
  readonly tabellen: readonly Wertungstabelle[];
}

/**
 * Vollständige Rangliste einer Veranstaltung: die Gegner (mit ihrer Tagesform) und alle gewerteten eigenen
 * Starts. Ohne eigene Starts ist sie das reine NPC-Feld.
 */
export function wertungsRangliste(stand: Spielstand, v: Veranstaltung): Platzierung[] {
  return [
    ...gegnerfeld(stand.zufall.seed, v, stellwerte(stand)).map((g) => ({ name: g.name, ...gestuetVerweis(g), ergebnis: g.ergebnis, eigen: false, art: g.art, ...(g.gast ? { gast: true } : {}) })),
    ...stand.wettbewerb.ergebnisse.filter((e) => e.veranstaltungId === v.id).map((e) => ({
      name: stand.drachen[e.drachenId]?.name ?? e.drachenId, gestuetName: stand.gestuet.name, ergebnis: e.ergebnis, eigen: true, drachenId: e.drachenId,
    })),
  ].sort(ordnung(v.disziplin));
}

/** Die Veranstaltungen eines Festtags, die in den Tabellen der Klasse „Feld“ Punkte bringen und schon gewertet sind. */
function gewerteteFelder(stand: Spielstand, f: Festtag): Veranstaltung[] {
  // Die Kampfliga zählt in ihrer eigenen Tabelle (`ligatabelle`), das Kampfturnier gar nicht in der Jahreswertung.
  return f.veranstaltungen.filter((v) => veranstaltungGewertet(stand, v) && WETTBEWERBSMODUS[v.modus].inJahreswertung && !wertetAlsLiga(v.disziplin));
}

/**
 * Rechnet die Gegnerfelder, die `jahreswertung` für dieses Jahr braucht, einzeln vor (je Schritt eine Veranstaltung).
 * Die Felder sind Simulationen und werden zwischengespeichert (`gegnerfeld`); nach dem Laden eines Stands kosteten sie
 * sonst alle auf einmal beim ersten Blick auf die Wertung.
 */
export function* jahreswertungVorrechnen(stand: Spielstand, jahr: number): Generator<void, void, void> {
  const w = stellwerte(stand);
  for (const f of festtageImJahr(jahr)) {
    for (const v of gewerteteFelder(stand, f)) {
      gegnerfeld(stand.zufall.seed, v, w);
      yield;
    }
  }
}

/** Jahreswertung eines Jahres (Standard: das laufende), Stand nach den vergangenen Wochen. */
export function jahreswertung(stand: Spielstand, jahr: number = kalender(stand.woche).jahr): Jahreswertung {
  const tage = festtageImJahr(jahr);
  // Ein Festtag zählt mit den Veranstaltungen, die schon gewertet sind (`veranstaltungGewertet`): vergangene ganz, der
  // laufende mit den eigenen ausgetragenen Starts.
  const gewertet = tage.filter((f) => f.veranstaltungen.some((v) => veranstaltungGewertet(stand, v)));
  const konten = new Map<string, { punkte: number; plaetze: number[] }>();
  // Konten je Liga, Disziplin und Gestüt (das eigene oder ein Rivale; Gastgestüte stehen nicht in der Wertung).
  const konto = (liga: Liga, disziplin: Disziplin, gestuet: RivaleId | 'eigen') => {
    const k = `${liga}|${disziplin}|${gestuet}`;
    let x = konten.get(k);
    if (!x) konten.set(k, (x = { punkte: 0, plaetze: JAHRESWERTUNG.punkte.map(() => 0) }));
    return x;
  };
  for (const f of gewertet) {
    // Bester Platz je Gestüt, Liga und Disziplin an diesem Festtag (mehrere Klassen zählen einmal).
    const beste = new Map<string, { readonly liga: Liga; readonly disziplin: Disziplin; readonly gestuet: RivaleId | 'eigen'; platz: number }>();
    for (const v of gewerteteFelder(stand, f)) {
      // Gleichstand teilt sich den Platz und bekommt dessen Punkte (wie Preisgeld und Ruf, `platzUnter`).
      const liste = wertungsRangliste(stand, v);
      for (const x of liste) {
        const i = platzUnter(v.disziplin, x.ergebnis, liste.filter((y) => y !== x).map((y) => y.ergebnis)) - 1;
        const gestuet = x.eigen ? 'eigen' : rivaleVon(x);
        if (i >= JAHRESWERTUNG.punkte.length || gestuet === null) continue;
        const k = `${v.liga}|${v.disziplin}|${gestuet}`;
        const da = beste.get(k);
        if (da) da.platz = Math.min(da.platz, i);
        else beste.set(k, { liga: v.liga, disziplin: v.disziplin, gestuet, platz: i });
      }
    }
    for (const { liga, disziplin, gestuet, platz } of beste.values()) {
      const x = konto(liga, disziplin, gestuet);
      x.punkte += JAHRESWERTUNG.punkte[platz]!;
      x.plaetze[platz]!++;
    }
  }
  const gestuete = [
    { schluessel: 'eigen' as const, gestuet: stand.gestuet.name, rivale: null },
    ...RIVALEN.map((r) => ({ schluessel: r.id, gestuet: r.name, rivale: r.id })),
  ];
  const tabellen: Wertungstabelle[] = [];
  for (const liga of LIGA_REIHENFOLGE) {
    for (const disziplin of DISZIPLINEN) {
      const modus = DISZIPLIN[disziplin].modus;
      switch (modus) {
        case 'feld': {
          const zeilen = gestuete.map((g) => {
            const k = konto(liga, disziplin, g.schluessel);
            return { gestuet: g.gestuet, eigen: g.rivale === null, rivale: g.rivale, punkte: k.punkte, plaetze: k.plaetze };
          }).sort((a, b) => b.punkte - a.punkte || vergleichePlaetze(a.plaetze, b.plaetze) || a.gestuet.localeCompare(b.gestuet, 'de'));
          tabellen.push({ modus, liga, disziplin, rangliste: zeilen.map((z, i) => ({ ...z, rang: i + 1 })) });
          break;
        }
        case 'liga': {
          const tabelle = ligatabelle(stand, liga, jahr);
          const rangliste = tabelle.zeilen.map((z) => ({ gestuet: z.gestuet, eigen: z.eigen, rivale: z.team === 'eigen' ? null : z.team, punkte: z.punkte, plaetze: [], rang: z.rang }));
          tabellen.push({ modus, liga, disziplin, rangliste, tabelle });
          break;
        }
        default: modus satisfies never;
      }
    }
  }
  return { jahr, gewertet: gewertet.length, ausstehend: tage.length - gewertet.length, tabellen };
}

/** Bei Punktgleichheit entscheiden mehr erste, dann zweite Plätze … */
function vergleichePlaetze(a: readonly number[], b: readonly number[]): number {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return (b[i] ?? 0) - (a[i] ?? 0);
  return 0;
}

/**
 * Titel des besten Gestüts einer Wertung, z. B. „Gestüt des Jahres – Dorfliga Schau“; in der Kampfliga der Ligapokal
 * („Ligapokal Dorfliga Kampf“, ADR 0033).
 */
export function wertungsTitel(liga: Liga, disziplin: Disziplin): string {
  return wertetAlsLiga(disziplin) ? `Ligapokal ${LIGEN[liga].bezeichnung} ${DISZIPLIN_NAMEN[disziplin]}` : `Gestüt des Jahres – ${LIGEN[liga].bezeichnung} ${DISZIPLIN_NAMEN[disziplin]}`;
}

/**
 * Ehrung am Ende der Woche 24 (aus `beendeWoche`): Brief des Verbands mit den drei Besten jeder Wertung;
 * landet das eigene Gestüt unter den ersten drei, gibt es Preisgeld und Ruf (`JAHRESWERTUNG.ehrung`).
 * Ehrungen mit Punkten bleiben in `stand.wettbewerb.ehrungen`.
 */
export function ehreGestuete(stand: Spielstand): { stand: Spielstand; ereignisse: Ereignis[] } {
  const { jahr } = kalender(stand.woche);
  const wertung = jahreswertung({ ...stand, woche: stand.woche + 1 }, jahr);
  const ehrungen: Ehrung[] = [];
  /** Wertungen mit Punkten (nur ob es welche gibt, zählt für den Brief). */
  const zeilen: string[] = [];
  // Ruf der Ehrungen nacheinander, jeweils unter dem Deckel ihrer Liga.
  let rufJetzt = stand.gestuet.ruf;
  for (const t of wertung.tabellen) {
    const beste = t.rangliste.slice(0, 3).filter((x) => x.punkte > 0);
    if (beste.length === 0) continue;
    zeilen.push(`– ${LIGEN[t.liga].bezeichnung} ${DISZIPLIN_NAMEN[t.disziplin]}: ${beste.map((x) => `${x.rang}. ${x.gestuet} (${x.punkte})`).join(', ')}`);
    const eigen = beste.find((x) => x.eigen);
    if (!eigen) continue;
    const lohn = JAHRESWERTUNG.ehrung[t.liga];
    const r = ligaRuf(rufJetzt, t.liga, lohn.ruf[eigen.rang - 1] ?? 0);
    rufJetzt += r.ruf;
    ehrungen.push({
      jahr, liga: t.liga, disziplin: t.disziplin, rang: eigen.rang, punkte: eigen.punkte,
      preisgeld: lohn.preisgeld[eigen.rang - 1] ?? 0, ruf: r.ruf, ...(r.gedeckelt ? { rufGedeckelt: true } : {}),
    });
  }
  const preisgeld = ehrungen.reduce((s, e) => s + e.preisgeld, 0);
  const ruf = ehrungen.reduce((s, e) => s + e.ruf, 0);
  let s: Spielstand = {
    ...stand,
    gestuet: { ...stand.gestuet, geld: stand.gestuet.geld + preisgeld, ruf: Math.min(100, Math.max(0, stand.gestuet.ruf + ruf)) },
    wettbewerb: { ...stand.wettbewerb, ehrungen: [...stand.wettbewerb.ehrungen, ...ehrungen] },
  };
  // Ligapokal: Er zählt für den Stammkämpfer wie ein Sieg auf dem Weg zum Championtitel (ADR 0033, vorläufig).
  for (const e of ehrungen) {
    if (e.rang !== 1 || !wertetAlsLiga(e.disziplin)) continue;
    const id = stammkaempfer(s, e.liga, jahr);
    const d = id ? s.drachen[id] : undefined;
    if (!d) continue;
    s = mitDrache(s, mitChampiontitel(d, e.disziplin, ehrenSiege(s).filter((x) => x.drachenId === d.id && x.disziplin === e.disziplin).length, s.woche));
  }
  const ereignisse: Ereignis[] = [];
  if (zeilen.length > 0) {
    const name = (e: Ehrung) => (e.rang === 1 ? wertungsTitel(e.liga, e.disziplin) : `Platz ${e.rang}, ${LIGEN[e.liga].bezeichnung} ${DISZIPLIN_NAMEN[e.disziplin]}`);
    const rufFolge = (e: Ehrung) => (e.ruf > 0 ? `, Ruf +${e.ruf}` : e.rufGedeckelt ? `, ${rufDeckelFolge(e.liga).replace(/^Kein/, 'kein')}` : '');
    const erste = ehrungen[0];
    const beehrt = 'Der Verband beehrt sich, Ihnen eine Auszeichnung mitzuteilen.';
    const gratulation = 'Wir gratulieren herzlich.';
    const eigen = !erste
      ? 'Der Verband ehrt die besten Gestüte des Jahres. Ihr Gestüt ist diesmal nicht unter den Geehrten. Für das neue Jahr wünschen wir Ihnen viel Erfolg.'
      : ehrungen.length > 1 ? `Der Verband beehrt sich, Ihnen mitzuteilen: Ihr Gestüt wird in ${ehrungen.length} Wertungen geehrt. ${gratulation}`
        : erste.rang === 1 ? `${beehrt} Ihr Gestüt trägt den Titel „${wertungsTitel(erste.liga, erste.disziplin)}“. ${gratulation}`
          : `${beehrt} Ihr Gestüt belegt Platz ${erste.rang} ${ARTIKEL[DISZIPLIN[erste.disziplin].genus].imDativ} ${DISZIPLIN_NAMEN[erste.disziplin]} der ${ligaImDativ(erste.liga)}. ${gratulation}`;
    s = schreibeBrief(s, {
      art: 'ehrung', absender: ABSENDER.verband, betreff: `Jahreswertung der Gestüte, Jahr ${jahr}`,
      aufnahmen: aufnahmen(sprichVerband(erste ? 'ehrung' : 'ohneEhrung')),
      text: `Das Zuchtjahr ${jahr} ist beendet. ${eigen}\n\n${briefschluss(AMTLICHER_GRUSS, ABSENDER.verband)}`,
      ...(ehrungen.length > 0 ? { folgen: ehrungen.map((e) => `${name(e)}: ${e.preisgeld} Gold${rufFolge(e)}`) } : {}),
    });
    ereignisse.push({
      art: 'wettbewerb',
      text: ehrungen.length > 0
        ? `Ehrung in der Jahreswertung: ${preisgeld} Gold${ruf > 0 ? ` und Ruf +${ruf}` : ''}.`
        : 'Der Verband hat die besten Gestüte des Jahres geehrt.',
    });
  }
  return { stand: s, ereignisse };
}

/** Ein Sieg, der für Championtitel zählt: erster Platz im Feld oder Ligapokal des Stammkämpfers. */
export interface EhrenSieg {
  readonly drachenId: string;
  readonly disziplin: Disziplin;
  readonly woche: number;
  readonly liga: Liga;
  /** Veranstaltung bzw. Jahreswertung, in der der Sieg errungen wurde. */
  readonly anlass: string;
}

/**
 * Siege, die für Championtitel zählen, älteste zuerst: erste Plätze im Feld (`ehrenplatz`) und jeder Ligapokal, der dem
 * Stammkämpfer der Saison angerechnet wird (`stammkaempfer`, ADR 0033; Woche der Ehrung). Ein einzelner Ligasieg zählt nicht.
 */
export function ehrenSiege(stand: Spielstand): EhrenSieg[] {
  const liste: EhrenSieg[] = stand.wettbewerb.ergebnisse
    .filter((e) => ehrenplatz(e) === 1)
    .map((e) => ({ drachenId: e.drachenId, disziplin: e.disziplin, woche: e.woche, liga: e.liga, anlass: e.veranstaltung }));
  for (const e of stand.wettbewerb.ehrungen) {
    if (e.rang !== 1 || !wertetAlsLiga(e.disziplin)) continue;
    const id = stammkaempfer(stand, e.liga, e.jahr);
    if (id) {
      liste.push({
        drachenId: id, disziplin: e.disziplin, woche: absoluteWoche(e.jahr, JAHRESWERTUNG.ehrungWoche), liga: e.liga,
        anlass: `Jahreswertung ${LIGEN[e.liga].bezeichnung} ${DISZIPLIN_NAMEN[e.disziplin]}`,
      });
    }
  }
  return liste.map((x, i) => ({ x, i })).sort((a, b) => a.x.woche - b.x.woche || a.i - b.i).map(({ x }) => x);
}
