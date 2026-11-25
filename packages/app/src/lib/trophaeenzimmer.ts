/**
 * Trophäenzimmer aus Sicht der Oberfläche (rein, ADR 0023): welche Möbel ein Raster haben, wie man sich mit der
 * Tastatur über die möglichen Lagen bewegt und welche Felder ein Stück an einer Lage bedeckt. Alle Regeln (Größen,
 * mögliche Lagen, Sperrgründe, was im Lager liegt) rechnet der Kern (`trophaeenzimmer`, `moeglicheLagen`,
 * `pruefeAufstellen` …).
 */
import {
  AUSSTELLORT, RASTER_ORTE, type AusstellstueckInfo, type ErinnerungInfo, type Groesse, type Rasterlage, type Rasterort, type Spielstand, WANDSTUECKE, type WandstueckId,
  ausstellbareStuecke, erinnerungen, haengeAuf, legeInsLager, moeglicheEhrenplaetze, moeglicheLagen, moeglicheWandplaetze, nimmAb, pruefeAbnehmen,
  pruefeAufhaengen, pruefeAufstellen, pruefeInsLager, Spielfehler, stelleAuf, zimmerMasse,
} from '@drachen/kern';

/** Die Möbel mit Raster, in die der Spieler Stücke frei setzt (abgeleitet aus dem Kern). */
export const RASTER = RASTER_ORTE;
export type Raster = Rasterort;

/** Name der Möbel mit Raster (Titel, Statuszeile). */
export const RASTER_NAME = {
  pokalschrank: AUSSTELLORT.pokalschrank.name,
  vitrine: AUSSTELLORT.vitrine.name,
} as const satisfies Readonly<Record<Raster, string>>;

export function istRaster(x: string): x is Raster {
  return (RASTER as readonly string[]).includes(x);
}

export function istWandstueck(x: string): x is WandstueckId {
  return Object.hasOwn(WANDSTUECKE, x);
}

export function gleicheLage(a: Rasterlage, b: Rasterlage): boolean {
  return a.spalte === b.spalte && a.zeile === b.zeile;
}

/** Die Felder, die ein Stück der Größe `g` mit der linken oberen Ecke an `lage` bedeckt (Vorschau beim Ablegen). */
export function bedeckteFelder(lage: Rasterlage, g: Groesse): Rasterlage[] {
  const felder: Rasterlage[] = [];
  for (let z = 0; z < g.hoehe; z++) for (let s = 0; s < g.breite; s++) felder.push({ spalte: lage.spalte + s, zeile: lage.zeile + z });
  return felder;
}

export type Richtung = 'links' | 'rechts' | 'hoch' | 'runter';

const PFEILE: Readonly<Record<string, Richtung>> = { ArrowLeft: 'links', ArrowRight: 'rechts', ArrowUp: 'hoch', ArrowDown: 'runter' };

export function pfeilRichtung(taste: string): Richtung | null {
  return PFEILE[taste] ?? null;
}

/**
 * Nächste Lage in einer Richtung (Tastatur): unter den Lagen, die in dieser Richtung liegen, die nächste – erst nach
 * dem Abstand in der Richtung, dann quer dazu. Ohne eine solche Lage bleibt es bei `von`.
 */
export function naechsteLage(lagen: readonly Rasterlage[], von: Rasterlage, richtung: Richtung): Rasterlage {
  const vor = (l: Rasterlage): { weit: number; quer: number } => {
    switch (richtung) {
      case 'links': return { weit: von.spalte - l.spalte, quer: Math.abs(l.zeile - von.zeile) };
      case 'rechts': return { weit: l.spalte - von.spalte, quer: Math.abs(l.zeile - von.zeile) };
      case 'hoch': return { weit: von.zeile - l.zeile, quer: Math.abs(l.spalte - von.spalte) };
      case 'runter': return { weit: l.zeile - von.zeile, quer: Math.abs(l.spalte - von.spalte) };
      default: return richtung satisfies never;
    }
  };
  let beste: { lage: Rasterlage; quer: number; weit: number } | null = null;
  for (const l of lagen) {
    const { weit, quer } = vor(l);
    if (weit <= 0) continue;
    if (!beste || quer < beste.quer || (quer === beste.quer && weit < beste.weit)) beste = { lage: l, quer, weit };
  }
  return beste?.lage ?? von;
}

/** Name einer Lage für Bildschirmleser und Statuszeile: Pokalschrank nach Fach und Platz, Vitrine nach Reihe und Feld. */
export function lageName(moebel: Raster, l: Rasterlage): string {
  switch (moebel) {
    case 'pokalschrank': return `Fach ${l.zeile + 1}, Platz ${l.spalte + 1}`;
    case 'vitrine': return `Reihe ${l.zeile + 1}, Feld ${l.spalte + 1}`;
    default: return moebel satisfies never;
  }
}

// ------------------------------------------------------------------ Ziehen und Ablegen im Raum (ADR 0026)

/** Was man im Raum greift: ein ausstellbares Stück oder eine Erinnerung (je mit Schlüssel aus dem Kern). */
export type Quelle =
  | { readonly art: 'stueck'; readonly schluessel: string }
  | { readonly art: 'erinnerung'; readonly schluessel: string };

/** Wohin man es legt: ein Platz im Raum oder ein Lager. */
export type Ablage =
  | { readonly art: 'raster'; readonly moebel: Raster; readonly lage: Rasterlage }
  | { readonly art: 'ehrenplatz'; readonly platz: number }
  | { readonly art: 'wandplatz'; readonly platz: number }
  | { readonly art: 'rahmen'; readonly platz: number }
  | { readonly art: 'truhe' }
  | { readonly art: 'schubladenschrank' };

/** Text einer Ablage für den Haken `data-ablage` (und zurück mit `ablageAus`). */
export function ablageText(a: Ablage): string {
  switch (a.art) {
    case 'raster': return `raster:${a.moebel}:${a.lage.spalte},${a.lage.zeile}`;
    case 'ehrenplatz': case 'wandplatz': case 'rahmen': return `${a.art}:${a.platz}`;
    case 'truhe': case 'schubladenschrank': return a.art;
    default: return a satisfies never;
  }
}

export function ablageAus(text: string | undefined): Ablage | null {
  if (!text) return null;
  const [art, a, b] = text.split(':');
  const zahl = (x: string | undefined) => (x !== undefined && /^\d+$/.test(x) ? Number(x) : null);
  switch (art) {
    case 'raster': {
      const [sp, ze] = (b ?? '').split(',').map(zahl);
      return a && istRaster(a) && sp != null && ze != null ? { art, moebel: a, lage: { spalte: sp, zeile: ze } } : null;
    }
    case 'ehrenplatz': case 'wandplatz': case 'rahmen': {
      const p = zahl(a);
      return p === null ? null : { art, platz: p };
    }
    case 'truhe': case 'schubladenschrank': return { art };
    default: return null;
  }
}

export function gleicheAblage(a: Ablage | null, b: Ablage | null): boolean {
  return a !== null && b !== null && ablageText(a) === ablageText(b);
}

/** Das Stück bzw. die Erinnerung zur Quelle (aus dem Kern gelesen); `null`, wenn es sie nicht gibt. */
export function quelleInfo(stand: Spielstand, q: Quelle):
  | { readonly art: 'stueck'; readonly info: AusstellstueckInfo }
  | { readonly art: 'erinnerung'; readonly info: ErinnerungInfo }
  | null {
  switch (q.art) {
    case 'stueck': {
      const info = ausstellbareStuecke(stand).find((x) => x.schluessel === q.schluessel);
      return info ? { art: 'stueck', info } : null;
    }
    case 'erinnerung': {
      const info = erinnerungen(stand).find((x) => x.schluessel === q.schluessel);
      return info ? { art: 'erinnerung', info } : null;
    }
    default: return q satisfies never;
  }
}

/** Grund aus dem Kern, warum die Quelle nicht an diese Ablage kann; `null` = es geht. */
export function pruefeAblage(stand: Spielstand, q: Quelle, a: Ablage): string | null {
  const x = quelleInfo(stand, q);
  if (!x) return 'Das gibt es nicht mehr.';
  switch (x.art) {
    case 'stueck':
      switch (a.art) {
        case 'raster': return pruefeAufstellen(stand, x.info.stueck, { ort: a.moebel, lage: a.lage });
        case 'ehrenplatz': return pruefeAufstellen(stand, x.info.stueck, { ort: 'ehrenplatz', platz: a.platz });
        case 'wandplatz': return pruefeAufstellen(stand, x.info.stueck, { ort: 'wandplatz', platz: a.platz });
        case 'truhe': return pruefeInsLager(stand, x.info.stueck);
        case 'rahmen': case 'schubladenschrank': return 'Hier hängen Erinnerungen.';
        default: return a satisfies never;
      }
    case 'erinnerung':
      switch (a.art) {
        case 'rahmen': return pruefeAufhaengen(stand, x.info.erinnerung, a.platz);
        case 'schubladenschrank': return x.info.platz === null ? 'Die Erinnerung liegt schon im Schubladenschrank.' : pruefeAbnehmen(stand, x.info.platz);
        case 'raster': case 'ehrenplatz': case 'wandplatz': case 'truhe': return 'Erinnerungen hängen an der Wand.';
        default: return a satisfies never;
      }
    default: return x satisfies never;
  }
}

/** Die Kern-Aktion, die die Quelle an die Ablage bringt (wirft `Spielfehler`, wenn es nicht geht). */
export function legeAb(stand: Spielstand, q: Quelle, a: Ablage): Spielstand {
  const grund = pruefeAblage(stand, q, a);
  const x = quelleInfo(stand, q);
  if (grund || !x) throw new Spielfehler('trophaeenzimmer', grund ?? 'Das gibt es nicht mehr.');
  switch (x.art) {
    case 'stueck':
      switch (a.art) {
        case 'raster': return stelleAuf(stand, x.info.stueck, { ort: a.moebel, lage: a.lage });
        case 'ehrenplatz': return stelleAuf(stand, x.info.stueck, { ort: 'ehrenplatz', platz: a.platz });
        case 'wandplatz': return stelleAuf(stand, x.info.stueck, { ort: 'wandplatz', platz: a.platz });
        case 'truhe': return legeInsLager(stand, x.info.stueck);
        case 'rahmen': case 'schubladenschrank': return stand;
        default: return a satisfies never;
      }
    case 'erinnerung':
      switch (a.art) {
        case 'rahmen': return haengeAuf(stand, x.info.erinnerung, a.platz);
        case 'schubladenschrank': return x.info.platz === null ? stand : nimmAb(stand, x.info.platz);
        case 'raster': case 'ehrenplatz': case 'wandplatz': case 'truhe': return stand;
        default: return a satisfies never;
      }
    default: return x satisfies never;
  }
}

/**
 * Alle Ablagen, an die die Quelle kann (aus dem Kern: `moeglicheLagen`, `moeglicheEhrenplaetze`, `moeglicheWandplaetze`,
 * `pruefeAufhaengen`, Lager). Raster-Ablagen nennen die linke obere Ecke einer möglichen Lage.
 */
export function moeglicheAblagen(stand: Spielstand, q: Quelle): Ablage[] {
  const x = quelleInfo(stand, q);
  if (!x) return [];
  switch (x.art) {
    case 'stueck': {
      const liste: Ablage[] = [];
      for (const moebel of RASTER) for (const lage of moeglicheLagen(stand, x.info.stueck, moebel)) liste.push({ art: 'raster', moebel, lage });
      for (const platz of moeglicheEhrenplaetze(stand, x.info.stueck)) liste.push({ art: 'ehrenplatz', platz });
      for (const platz of moeglicheWandplaetze(stand, x.info.stueck)) liste.push({ art: 'wandplatz', platz });
      if (pruefeInsLager(stand, x.info.stueck) === null) liste.push({ art: 'truhe' });
      return liste;
    }
    case 'erinnerung': {
      const liste: Ablage[] = [];
      for (let platz = 0; platz < zimmerMasse(stand).rahmen; platz++) {
        if (pruefeAufhaengen(stand, x.info.erinnerung, platz) === null) liste.push({ art: 'rahmen', platz });
      }
      if (x.info.platz !== null) liste.push({ art: 'schubladenschrank' });
      return liste;
    }
    default: return x satisfies never;
  }
}

/**
 * Zu einem Feld unter dem Zeiger die mögliche Lage eines Stücks der Größe `g`, die das Feld bedeckt und deren Mitte ihm
 * am nächsten liegt; ohne eine solche das Feld selbst (dann nennt der Kern den Grund).
 */
export function lageFuerFeld(lagen: readonly Rasterlage[], feld: Rasterlage, g: Groesse): Rasterlage {
  let beste: { lage: Rasterlage; d: number } | null = null;
  for (const l of lagen) {
    if (!bedeckteFelder(l, g).some((f) => gleicheLage(f, feld))) continue;
    const d = Math.hypot(l.spalte + (g.breite - 1) / 2 - feld.spalte, l.zeile + (g.hoehe - 1) / 2 - feld.zeile);
    if (!beste || d < beste.d) beste = { lage: l, d };
  }
  return beste?.lage ?? feld;
}
