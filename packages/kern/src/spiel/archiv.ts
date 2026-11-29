/**
 * Spielstand-Archiv für lange Partien (Kern-Regel 6): hält die Größe des Spielstands über Jahrzehnte stabil,
 * ohne sichtbare Daten, Stammbäume, Trophäen, Erinnerungen oder Zählungen (wie Ausflüge/Expeditionen) zu verlieren.
 *
 * Läuft deterministisch im Wochenablauf (`woche.ts`, Schritt 10):
 * 1. `verdichteLebensbuch`: kappt bei langen Lebensbüchern nur die wiederholten Routine-Arten (`LEBENSBUCH_ARCHIV`),
 *    behält älteste und neueste davon sowie alle Meilensteine vollständig.
 * 2. `archiviereDrachen`: entfernt verabschiedete oder verkaufte Drachen aus `stand.drachen` (und ihre Blatt-Einträge
 *    aus `stand.stammbaum`), die nirgends im Spielstand mehr referenziert werden und keine Vorfahren eines behaltenen
 *    Tiers sind.
 */
import { LEBENSBUCH_ARCHIV } from './daten/drachenleben.ts';
import type { Drache, Erinnerung, LebensbuchArt, LebensbuchEintrag, Spielstand } from './typen.ts';

const ROUTINE_ARTEN: ReadonlySet<LebensbuchArt> = new Set(LEBENSBUCH_ARCHIV.routineArten);

/**
 * Verdichtet ein langes Lebensbuch: Meilensteine bleiben immer vollzählig; je Routine-Art bleiben die ältesten
 * `LEBENSBUCH_ARCHIV.anfang` und die neuesten `LEBENSBUCH_ARCHIV.ende` Einträge. Liefert dieselbe Referenz, wenn
 * nichts gekürzt wird.
 */
export function verdichteLebensbuch(eintraege: readonly LebensbuchEintrag[]): readonly LebensbuchEintrag[] {
  const maxJeArt = LEBENSBUCH_ARCHIV.anfang + LEBENSBUCH_ARCHIV.ende;
  const gesamt = new Map<LebensbuchArt, number>();
  for (const e of eintraege) {
    if (ROUTINE_ARTEN.has(e.art)) gesamt.set(e.art, (gesamt.get(e.art) ?? 0) + 1);
  }
  let kuerzen = false;
  for (const n of gesamt.values()) {
    if (n > maxJeArt) {
      kuerzen = true;
      break;
    }
  }
  if (!kuerzen) return eintraege;

  const gesehen = new Map<LebensbuchArt, number>();
  return eintraege.filter((e) => {
    const total = gesamt.get(e.art);
    if (total === undefined || total <= maxJeArt) return true;
    const idx = gesehen.get(e.art) ?? 0;
    gesehen.set(e.art, idx + 1);
    return idx < LEBENSBUCH_ARCHIV.anfang || idx >= total - LEBENSBUCH_ARCHIV.ende;
  });
}

function erinnerungsDrachen(e: Erinnerung, ziel: Set<string>): void {
  switch (e.art) {
    case 'bildnis':
      ziel.add(e.drachenId);
      return;
    case 'moment':
      ziel.add(e.drachenId);
      return;
    case 'schleife':
    case 'zuchterfolg':
    case 'brief':
    case 'jahresbild':
      return;
    default: {
      const _erschoepfend: never = e;
      return _erschoepfend;
    }
  }
}

/** Alle Drachen-IDs, die im Spielstand noch leben, referenziert werden oder Vorfahren eines solchen Tiers sind. */
function benoetigteDrachen(stand: Spielstand): Set<string> {
  const behalten = new Set<string>();
  const merke = (id: string | null | undefined): void => {
    if (id) behalten.add(id);
  };

  for (const d of Object.values(stand.drachen)) {
    if (d.status !== 'verabschiedet' && d.status !== 'verkauft') behalten.add(d.id);
  }
  for (const e of Object.values(stand.eier)) {
    merke(e.mutter);
    merke(e.vater);
  }
  for (const h of stand.zucht.halterEier) {
    merke(h.ei.mutter);
    merke(h.ei.vater);
  }
  for (const id of stand.zucht.zuchtbuch) merke(id);
  for (const d of stand.zucht.deckakte) {
    merke(d.mutter);
    merke(d.vater);
  }
  for (const f of stand.zucht.farbschlaege) {
    for (const id of f.tiere) merke(id);
  }
  for (const a of stand.ahnengalerie) merke(a.drachenId);
  for (const s of stand.wettbewerb.offeneStarts) merke(s.drachenId);
  for (const e of stand.wettbewerb.ergebnisse) {
    merke(e.drachenId);
    for (const r of e.rangliste) merke(r.drachenId);
  }
  for (const b of stand.post) merke(b.drachenId);
  for (const p of stand.personal) merke(p.lehrauftrag?.drachenId);
  for (const sp of stand.zuwendung.schwerpunkte) merke(sp?.ziel);
  merke(stand.zuwendung.ausflug?.drachenId);
  for (const id of Object.keys(stand.zuwendung.stimmung)) merke(id);
  for (const h of stand.zeit.halte) merke(h.drachenId);
  for (const e of stand.zeit.zeitraum.ereignisse) merke(e.drachenId);
  for (const e of Object.values(stand.ausfluege.erlebt)) merke(e.ersterDrache);
  if (stand.trophaeenzimmer) {
    for (const f of stand.trophaeenzimmer.fundstuecke) merke(f.drachenId);
    for (const id of stand.trophaeenzimmer.gedenktafeln) merke(id);
    for (const r of stand.trophaeenzimmer.rahmen) erinnerungsDrachen(r.erinnerung, behalten);
    for (const g of stand.trophaeenzimmer.gemalt) erinnerungsDrachen(g, behalten);
  }
  if (stand.werkbank) {
    for (const g of Object.values(stand.werkbank.gefertigt)) merke(g.drachenId);
    merke(stand.werkbank.inArbeit?.drachenId);
  }
  if (stand.expeditionen) {
    for (const l of stand.expeditionen.unterwegs) merke(l.drachenId);
    for (const e of Object.values(stand.expeditionen.erlebt)) merke(e.ersterDrache);
  }
  if (stand.auftraege) {
    for (const d of stand.auftraege.deckanfragen) merke(d.drachenId);
  }

  // Transitive Ahnen-Hülle: jeder Vorfahre eines behaltenen Tiers bleibt im Stand und Stammbaum.
  const schlange = [...behalten];
  while (schlange.length > 0) {
    const id = schlange.pop()!;
    const d = stand.drachen[id];
    const sb = stand.stammbaum[id];
    for (const elternId of [d?.mutter, d?.vater, sb?.mutter, sb?.vater]) {
      if (elternId && !behalten.has(elternId)) {
        behalten.add(elternId);
        schlange.push(elternId);
      }
    }
  }

  return behalten;
}

/** Letzte bekannte Aktivitätswoche eines verabschiedeten oder verkauften Drachen (für die Schonfrist). */
function letzteWoche(d: Drache): number {
  let max = d.geschluepft;
  for (const e of d.lebensbuch) if (e.woche > max) max = e.woche;
  return max;
}

/**
 * Wochenablauf-Archiv für Drachen und Lebensbücher:
 * - entfernt unreferenzierte verabschiedete/verkaufte Tiere nach der Schonfrist (`LEBENSBUCH_ARCHIV.drachenNachWochen`)
 *   samt ihrer verwaisten Stammbaum-Blätter,
 * - verdichtet lange Lebensbücher (`verdichteLebensbuch`).
 * Liefert denselben Stand, wenn nichts zu bereinigen war.
 */
export function archiviereDrachen(stand: Spielstand): Spielstand {
  const behalten = benoetigteDrachen(stand);
  let geaendert = false;
  const drachen: Record<string, Drache> = {};

  for (const [id, d] of Object.entries(stand.drachen)) {
    const abgelaufen = (d.status === 'verabschiedet' || d.status === 'verkauft')
      && stand.woche - letzteWoche(d) >= LEBENSBUCH_ARCHIV.drachenNachWochen;
    if (abgelaufen && !behalten.has(id)) {
      geaendert = true;
      continue;
    }
    const lb = verdichteLebensbuch(d.lebensbuch);
    if (lb !== d.lebensbuch) {
      geaendert = true;
      drachen[id] = { ...d, lebensbuch: lb };
    } else {
      drachen[id] = d;
    }
  }

  let stammbaum = stand.stammbaum;
  let stammbaumGeaendert = false;
  const neuerStammbaum: Record<string, { readonly mutter: string | null; readonly vater: string | null }> = {};
  for (const [id, e] of Object.entries(stand.stammbaum)) {
    if (!behalten.has(id) && !(id in drachen)) {
      stammbaumGeaendert = true;
      continue;
    }
    neuerStammbaum[id] = e;
  }
  if (stammbaumGeaendert) {
    stammbaum = neuerStammbaum;
    geaendert = true;
  }

  return geaendert ? { ...stand, drachen, stammbaum } : stand;
}
