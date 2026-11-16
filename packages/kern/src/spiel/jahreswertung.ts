/**
 * Jahreswertung der Gestüte (ADR 0013): Je Liga und Disziplin sammeln das eigene Gestüt und die acht
 * Rivalen-Gestüte bei jeder Veranstaltung Punkte für Platz 1–4 (`JAHRESWERTUNG.punkte`). Gibt es an einem Festtag
 * mehrere Klassen – Artklassen der Schau, Flug- und Bodenrennen (ADR 0017) –, zählt je Gestüt nur sein bester Platz
 * in einer davon. So bringt ein Festtag jedem Gestüt höchstens einmal Punkte je Liga und Disziplin. In Woche 24 ehrt der Verband die drei besten Gestüte jeder
 * Wertung; ist das eigene darunter, gibt es Brief, Preisgeld und Ruf (Ruf nur unter dem Deckel der Liga).
 *
 * Die Wertung wird aus dem Kalender berechnet: Die NPC-Ergebnisse sind fest je Spiel und Veranstaltung
 * (`gegnerfeld`), die eigenen stehen in `stand.wettbewerb.ergebnisse`. Gewertet sind Festtage vergangener Wochen.
 */
import { ARTIKEL, DISZIPLIN, DISZIPLIN_NAMEN, JAHRESWERTUNG, LIGA_REIHENFOLGE, LIGEN, RIVALEN_GESTUETE } from './daten/wettbewerb.ts';
import { type Veranstaltung, festtageImJahr, ligaImDativ } from './festtage.ts';
import { kalender } from './grundlagen.ts';
import { ABSENDER, AMTLICHER_GRUSS, briefschluss, schreibeBrief } from './post.ts';
import { type Disziplin, DISZIPLINEN, type Ehrung, type Ereignis, type Liga, type Platzierung, type Spielstand } from './typen.ts';
import { gegnerfeld } from './wettbewerb-wertung.ts';
import { stellwerte } from './stellwerte.ts';
import { inHeutigerEinheit, ordnung, platzUnter } from './wettbewerb-einheit.ts';
import { ligaRuf, rufDeckelFolge } from './wettbewerb.ts';

export interface GestuetPunkte {
  readonly gestuet: string;
  readonly eigen: boolean;
  readonly punkte: number;
  /** Anzahl der Plätze 1, 2, 3 und 4. */
  readonly plaetze: readonly number[];
  /** Rang in der Wertung (1 = bestes Gestüt). */
  readonly rang: number;
}

export interface Wertungstabelle {
  readonly liga: Liga;
  readonly disziplin: Disziplin;
  readonly rangliste: readonly GestuetPunkte[];
}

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
    ...gegnerfeld(stand.zufall.seed, v, stellwerte(stand)).map((g) => ({ name: g.name, gestuet: g.gestuet, ergebnis: g.ergebnis, eigen: false, art: g.art, ...(g.gast ? { gast: true } : {}) })),
    // Eigene Ergebnisse von vor ADR 0021 (alte Leistungszahl in Rennen und Schießen) lassen sich nicht einreihen.
    ...stand.wettbewerb.ergebnisse.filter((e) => e.veranstaltungId === v.id && inHeutigerEinheit(e)).map((e) => ({
      name: stand.drachen[e.drachenId]?.name ?? e.drachenId, gestuet: stand.gestuet.name, ergebnis: e.ergebnis, eigen: true, drachenId: e.drachenId,
    })),
  ].sort(ordnung(v.disziplin));
}

/** Jahreswertung eines Jahres (Standard: das laufende), Stand nach den vergangenen Wochen. */
export function jahreswertung(stand: Spielstand, jahr: number = kalender(stand.woche).jahr): Jahreswertung {
  const tage = festtageImJahr(jahr);
  const gewertet = tage.filter((f) => f.woche < stand.woche);
  const konten = new Map<string, { punkte: number; plaetze: number[] }>();
  const konto = (liga: Liga, disziplin: Disziplin, gestuet: string) => {
    const k = `${liga}|${disziplin}|${gestuet}`;
    let x = konten.get(k);
    if (!x) konten.set(k, (x = { punkte: 0, plaetze: JAHRESWERTUNG.punkte.map(() => 0) }));
    return x;
  };
  for (const f of gewertet) {
    // Bester Platz je Gestüt, Liga und Disziplin an diesem Festtag (mehrere Artklassen zählen einmal).
    const beste = new Map<string, number>();
    for (const v of f.veranstaltungen) {
      // Gleichstand teilt sich den Platz und bekommt dessen Punkte (wie Preisgeld und Ruf, `platzUnter`).
      const liste = wertungsRangliste(stand, v);
      for (const x of liste) {
        const i = platzUnter(v.disziplin, x.ergebnis, liste.filter((y) => y !== x).map((y) => y.ergebnis)) - 1;
        if (i >= JAHRESWERTUNG.punkte.length) continue;
        const k = `${v.liga}|${v.disziplin}|${x.gestuet}`;
        beste.set(k, Math.min(beste.get(k) ?? Infinity, i));
      }
    }
    for (const [k, i] of beste) {
      const [liga, disziplin, gestuet] = k.split('|') as [Liga, Disziplin, string];
      const x = konto(liga, disziplin, gestuet);
      x.punkte += JAHRESWERTUNG.punkte[i]!;
      x.plaetze[i]!++;
    }
  }
  const gestuete = [stand.gestuet.name, ...RIVALEN_GESTUETE.filter((g) => g !== stand.gestuet.name)];
  const tabellen: Wertungstabelle[] = [];
  for (const liga of LIGA_REIHENFOLGE) {
    for (const disziplin of DISZIPLINEN) {
      const zeilen = gestuete.map((g) => {
        const k = konto(liga, disziplin, g);
        return { gestuet: g, eigen: g === stand.gestuet.name, punkte: k.punkte, plaetze: k.plaetze };
      }).sort((a, b) => b.punkte - a.punkte || vergleichePlaetze(a.plaetze, b.plaetze) || a.gestuet.localeCompare(b.gestuet, 'de'));
      tabellen.push({ liga, disziplin, rangliste: zeilen.map((z, i) => ({ ...z, rang: i + 1 })) });
    }
  }
  return { jahr, gewertet: gewertet.length, ausstehend: tage.length - gewertet.length, tabellen };
}

/** Bei Punktgleichheit entscheiden mehr erste, dann zweite Plätze … */
function vergleichePlaetze(a: readonly number[], b: readonly number[]): number {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return (b[i] ?? 0) - (a[i] ?? 0);
  return 0;
}

/** Titel des besten Gestüts einer Wertung, z. B. „Gestüt des Jahres – Dorfliga Schau“. */
export function wertungsTitel(liga: Liga, disziplin: Disziplin): string {
  return `Gestüt des Jahres – ${LIGEN[liga].bezeichnung} ${DISZIPLIN_NAMEN[disziplin]}`;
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
