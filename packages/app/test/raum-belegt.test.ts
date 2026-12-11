/**
 * Drachen und Figuren überdecken keine gemalten Requisiten, Bäume oder Gebäude des Raumbilds (Auftraggeber
 * 2026-12-10: Drache auf den Bauklötzen der Kinderstube, Ruheständler vor den Bäumen im Hof). Jede Variante nennt die
 * belegten Bildbereiche ihres Hintergrunds (`Variante.belegt`); geprüft wird jeder Drache und jede Personenfigur aller
 * Vorführstände in allen Varianten aller Räume, dazu der Unterstand der Sonnenwiese (frei auf die Wiese gestellt).
 *
 * Es zählt die Tiefe: Die Unterkante eines belegten Bereichs ist seine Fußlinie. Steht ein Stück deutlich hinter der
 * Figur (Fußlinie mindestens `TIEFE` px weiter oben), darf die Figur es verdecken – so steht ein Jungtier vor dem
 * Kletterbalken. Steht es auf der Höhe der Figur oder davor, müsste es die Figur verdecken; das kann ein gemaltes Stück
 * nicht, also dürfen sich beide nicht berühren.
 *
 * Der Rahmen eines Drachen ist geschätzt: Grenzen des stehenden Zeichenplans im Maßstab der Szene, Bodenpunkt auf dem
 * Anker. Liegende und schlafende Drachen sind flacher und kaum länger; die Schätzung liegt damit eher zu hoch.
 */
import { describe, expect, it } from 'vitest';
import type { Spielstand } from '@drachen/kern';
import { zeichenplan } from '../../darstellung/src/webgl/plan.ts';
import { DEMOS, mitAdresse } from '../src/lib/demo.ts';
import type { RaumId } from '../src/lib/fenster.ts';
import { imPolygon, objektRahmen, polygonRahmen, type Rechteck } from '../src/raeume/geometrie.ts';
import { RAEUME, szeneFuer } from '../src/raeume/index.ts';
import type { Objekt, Polygon, Variante } from '../src/raeume/typen.ts';

type DrachenObjekt = Extract<Objekt, { art: 'drache' }>;

/** So weit (Bühnenpixel) muss die Fußlinie eines gemalten Stücks hinter der Figur liegen, damit sie es verdecken darf. */
const TIEFE = 15;
/** Bildteile, die wie Figuren frei auf eine Fläche gestellt sind. */
const FREI_GESTELLT = new Set(['sonnenwiese-unterstand']);

const plaene = new Map<string, { bbox: Rechteck; bezug: Record<'boden' | 'mitte' | 'auge', number> }>();
/** Geschätzter Rahmen eines Drachen auf der Bühne (Bühnenpixel). */
export function drachenRahmenGeschaetzt(o: DrachenObjekt): Rechteck {
  const schluessel = JSON.stringify(o.aussehen);
  let p = plaene.get(schluessel);
  if (!p) {
    const plan = zeichenplan(o.aussehen, { pose: 'stehend' });
    const b = plan.bbox;
    p = {
      bbox: { x0: b.minX, y0: b.minY, x1: b.maxX, y1: b.maxY },
      bezug: { boden: plan.boden.x, mitte: (b.minX + b.maxX) / 2, auge: plan.auge?.[0] ?? plan.boden.x },
    };
    plaene.set(schluessel, p);
  }
  const m = o.massstab;
  const bx = p.bezug[o.ausrichten ?? 'boden'];
  const links = (p.bbox.x0 - bx) * m, rechts = (p.bbox.x1 - bx) * m;
  const [x0, x1] = o.spiegeln ? [o.x - rechts, o.x - links] : [o.x + links, o.x + rechts];
  return { x0, x1, y0: o.y - p.bbox.y1 * m, y1: o.y - p.bbox.y0 * m };
}

/** Rahmen einer Figur (Drache oder Person), die belegte Bereiche nicht überdecken darf; sonst `null`. */
export function figurRahmen(o: Objekt): Rechteck | null {
  if (o.art === 'drache') return o.portraet || o.pose === 'boxtuer' ? null : drachenRahmenGeschaetzt(o);
  if (o.art === 'bild' && (o.id.startsWith('person-') || o.bild.startsWith('figuren/') || FREI_GESTELLT.has(o.id))) return objektRahmen(o);
  return null;
}

/** Verdeckt eine Figur mit Rahmen `r` und Fußlinie `fuss` das gemalte Stück `p` unzulässig? */
export function verdeckt(r: Rechteck, fuss: number, p: Polygon): boolean {
  return polygonRahmen(p).y1 > fuss - TIEFE && schneidet(r, p);
}

/** Schneidet ein Rechteck das Polygon? (Ecken des Polygons im Rechteck, sonst ein Raster über der Schnittfläche.) */
export function schneidet(r: Rechteck, p: Polygon): boolean {
  const pr = polygonRahmen(p);
  if (r.x1 <= pr.x0 || r.x0 >= pr.x1 || r.y1 <= pr.y0 || r.y0 >= pr.y1) return false;
  if (p.some(([x, y]) => x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1)) return true;
  const schritt = 4;
  for (let y = Math.max(r.y0, pr.y0); y <= Math.min(r.y1, pr.y1); y += schritt) {
    for (let x = Math.max(r.x0, pr.x0); x <= Math.min(r.x1, pr.x1); x += schritt) if (imPolygon(p, x, y)) return true;
  }
  return false;
}

/** Vorführstände, dazu je einer mit bis zu vier erwachsenen Drachen auf der Großen Sonnenwiese. */
function staende(): [string, Spielstand][] {
  const liste: [string, Spielstand][] = [];
  for (const [name, demo] of Object.entries(DEMOS)) {
    const s = demo().stand;
    liste.push([name, s]);
    const alte = Object.values(s.drachen).filter((d) => d.status === 'stall').slice(0, 4).map((d) => d.id);
    if (alte.length) liste.push([`${name}+wiese`, mitAdresse(s, new URLSearchParams({ ruhestand: alte.join(','), stufen: 'sonnenwiese:2' }))]);
  }
  return liste;
}

/** Alle Szenen: jeder Stand in jeder Variante jedes Raums (die Box für jeden Drachen des Stands). */
function* szenen(): Generator<{ raum: RaumId; v: Variante; name: string; objekte: readonly Objekt[] }> {
  for (const [name, s] of staende()) {
    for (const [raum, def] of Object.entries(RAEUME) as [RaumId, (typeof RAEUME)[RaumId]][]) {
      const parameter = raum === 'box' ? Object.keys(s.drachen) : [undefined];
      for (const v of def.varianten) for (const p of parameter) {
        let objekte: readonly Objekt[];
        try {
          objekte = szeneFuer(raum, s, p, v).objekte;
        } catch {
          continue; // Variante passt nicht zum Stand (fehlender Anker eines anderen Ausbaus)
        }
        yield { raum, v, name: `${name}${p ? `/${p}` : ''}`, objekte };
      }
    }
  }
}

describe('Drachen und Figuren überdecken keine belegten Bildbereiche', () => {
  it('in allen Vorführständen, Varianten und Räumen', () => {
    const fehler = new Set<string>();
    let figuren = 0;
    for (const { v, name, objekte } of szenen()) {
      for (const o of objekte) {
        const r = figurRahmen(o);
        if (!r) continue;
        figuren++;
        for (const [id, p] of Object.entries(v.belegt)) {
          if (verdeckt(r, o.y, p)) fehler.add(`${v.id}: ${o.id} (${name}, Anker ${o.anker}) überdeckt ${id}`);
        }
      }
    }
    expect(figuren).toBeGreaterThan(100);
    expect([...fehler]).toEqual([]);
  }, 120_000);

  it('erkennt den Befund vom 2026-12-10 (Jungtier auf den Bauklötzen der Kinderstube)', () => {
    const v = RAEUME.bruthaus.varianten.find((x) => x.id === 'bruthaus-3')!;
    const s = DEMOS.jungtiere().stand;
    const drache = szeneFuer('bruthaus', s, undefined, v).objekte.find((o): o is DrachenObjekt => o.art === 'drache')!;
    const alt = { ...drache, x: 2120, y: 790 };
    expect(verdeckt(drachenRahmenGeschaetzt(alt), alt.y, v.belegt['bauklötze']!)).toBe(true);
    // derselbe Drache vor dem Kletterbalken ist in Ordnung
    expect(verdeckt(drachenRahmenGeschaetzt(alt), alt.y, v.belegt['kletterbalken']!)).toBe(false);
  });

  it('erkennt den Befund vom 2026-12-10 (Ruheständler und Unterstand im Wald unten rechts im Hof)', () => {
    const v = RAEUME.hof.varianten[0]!;
    const s = staende().find(([n]) => n === 'zucht+wiese')![1];
    const objekte = szeneFuer('hof', s, undefined, v).objekte;
    const drache = objekte.find((o): o is DrachenObjekt => o.art === 'drache' && o.anker === 'wiese-3')!;
    const alt = { ...drache, x: 1235, y: 800 };
    expect(verdeckt(drachenRahmenGeschaetzt(alt), alt.y, v.belegt['wald-rechts']!)).toBe(true);
    const unterstand = objekte.find((o) => o.id === 'sonnenwiese-unterstand')!;
    const altU = { ...unterstand, x: 1380, y: 740 };
    expect(verdeckt(figurRahmen(altU)!, altU.y, v.belegt['wald-rechts']!)).toBe(true);
  });
});
