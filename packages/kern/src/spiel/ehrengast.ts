/**
 * Ehrengast der Königlichen Liga (ADR 0047): der Weg nach oben über die Bindung statt über die Zucht. Ein Drache, der
 * das Seelenband erreicht hat, Stücke aus Abenteuern in seinem Hort hütet, eine lange Laufbahn hinter sich hat und ab der
 * Regionalliga mehrmals oder eine Meisterschaft gewonnen hat, bekommt einmal eine Einladung des Königshauses (Brief `ehreneinladung`). Sie gilt für sein ganzes Leben:
 * - Er darf in der Königlichen Liga im Feld starten (Schau, Rennen, Zielschießen), auch wenn dem Gestüt der Ruf fehlt.
 * - Dort bringt ihm jeder Platz in der oberen Hälfte Ruf, nicht nur der Sieg.
 *
 * Alle Bedingungen können nur wachsen; der Stand (`ehrengastWeg`) ist abgeleitet, gespeichert ist nur die Woche der
 * Einladung (`Drache.ehrengast`).
 */
import { EHRENGAST, LIGA_REIHENFOLGE, LIGEN } from './daten/wettbewerb.ts';
import { mitLebensbuch } from './drachenleben.ts';
import type { Veranstaltung } from './festtage.ts';
import { eigeneDrachen, fuelleText, idNummer, mitDrache, stallDrachen } from './grundlagen.ts';
import { hortInfo } from './hort.ts';
import { schreibeBrief } from './post.ts';
import { aufnahmen } from './sprechen.ts';
import { sprichEhreneinladung } from './sprechtexte.ts';
import type { Drache, Spielstand } from './typen.ts';
import { ehrenplatz } from './wettbewerb-einheit.ts';
import { istMeistersieg, zugangsGrund } from './wettbewerb-ruf.ts';

export type EhrengastBedingung = 'seelenband' | 'hort' | 'starts' | 'erfolg';

export interface EhrengastSchritt {
  readonly art: EhrengastBedingung;
  readonly ist: number;
  readonly soll: number;
  readonly erfuellt: boolean;
}

/** Wie weit ein Drache auf dem Weg zur Einladung ist; `eingeladen`: Woche der Einladung oder `null`. */
export interface EhrengastWeg {
  readonly eingeladen: number | null;
  readonly schritte: readonly EhrengastSchritt[];
}

export function ehrengastWeg(stand: Spielstand, d: Drache): EhrengastWeg {
  const schritt = (art: EhrengastBedingung, ist: number, soll: number): EhrengastSchritt => ({ art, ist: Math.min(ist, soll), soll, erfuellt: ist >= soll });
  const ergebnisse = stand.wettbewerb.ergebnisse.filter((e) => e.drachenId === d.id);
  const siege = ergebnisse.filter((e) => ehrenplatz(e) === 1 && LIGA_REIHENFOLGE.indexOf(e.liga) >= LIGA_REIHENFOLGE.indexOf(EHRENGAST.erfolgAb));
  return {
    eingeladen: d.ehrengast ?? null,
    schritte: [
      schritt('seelenband', (d.bindungsmomente ?? []).some((m) => m.stufe === 'seelenband') ? 1 : 0, 1),
      schritt('hort', hortInfo(d).anzahl, EHRENGAST.hortstuecke),
      schritt('starts', ergebnisse.length, EHRENGAST.starts),
      // Eine gewonnene Meisterschaft zählt so viel wie alle verlangten Siege
      schritt('erfolg', siege.some(istMeistersieg) ? EHRENGAST.siege : siege.length, EHRENGAST.siege),
    ],
  };
}

/** Gilt die Einladung des Drachen für diese Veranstaltung? Nur im Feld der Königlichen Liga, nicht im Kampf. */
export function istEhrengastBei(d: Drache, v: Pick<Veranstaltung, 'liga' | 'modus'>): boolean {
  return d.ehrengast !== undefined && v.liga === EHRENGAST.liga && v.modus === 'feld';
}

/** Warum der Ruf den Start dieses Drachen verhindert, oder `null` (Ehrengäste brauchen keinen Ruf). */
export function ligaGrund(stand: Spielstand, v: Veranstaltung, d: Drache): string | null {
  return stand.gestuet.ruf >= v.rufMindestens || istEhrengastBei(d, v) ? null : zugangsGrund(v);
}

/** Warum eine Veranstaltung dem ganzen Gestüt verschlossen ist, oder `null`, wenn der Ruf reicht oder ein Ehrengast im Stall steht. */
export function veranstaltungsGrund(stand: Spielstand, v: Veranstaltung): string | null {
  if (stand.gestuet.ruf >= v.rufMindestens) return null;
  return stallDrachen(stand).some((d) => istEhrengastBei(d, v)) ? null : zugangsGrund(v);
}

/** Ruf laut Tabelle für einen Platz: wie in der Liga üblich, für Ehrengäste mindestens `EHRENGAST.ruf` in der oberen Hälfte. */
export function platzRuf(d: Drache, v: Veranstaltung, platz: number, teilnehmer: number): number {
  const ueblich = LIGEN[v.liga].ruf[platz - 1] ?? 0;
  return istEhrengastBei(d, v) && platz <= teilnehmer / 2 ? Math.max(ueblich, EHRENGAST.ruf) : ueblich;
}

/** Lädt alle eigenen Drachen ein, die den Weg geschafft haben und noch keine Einladung tragen (Wochenlauf). */
export function ladeEhrengaesteEin(stand: Spielstand): Spielstand {
  let s = stand;
  for (const d of stallDrachen(stand).sort((a, b) => idNummer(a.id) - idNummer(b.id))) {
    if (d.ehrengast !== undefined || !ehrengastWeg(s, d).schritte.every((x) => x.erfuellt)) continue;
    const t = EHRENGAST.brief;
    s = mitDrache(s, mitLebensbuch({ ...d, ehrengast: s.woche }, { woche: s.woche, art: 'titel', text: EHRENGAST.lebensbuch }));
    s = schreibeBrief(s, {
      art: 'ehreneinladung', absender: t.absender, betreff: fuelleText(t.betreff, d), text: fuelleText(t.text, d),
      folgen: t.folgen.map((f) => fuelleText(f, d)), drachenId: d.id, aufnahmen: aufnahmen(sprichEhreneinladung()),
    });
  }
  return s;
}

/** Eigene Drachen mit Einladung. */
export function ehrengaeste(stand: Spielstand): string[] {
  return eigeneDrachen(stand).filter((d) => d.ehrengast !== undefined).map((d) => d.id);
}
