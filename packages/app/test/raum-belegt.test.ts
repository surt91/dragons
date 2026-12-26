/**
 * Drachen und Figuren überdecken keine gemalten Requisiten, Bäume oder Gebäude des Raumbilds (Auftraggeber
 * 2026-12-10: Drache auf den Bauklötzen der Kinderstube, Ruheständler vor den Bäumen im Hof). Jede Variante nennt die
 * belegten Bildbereiche ihres Hintergrunds (`Variante.belegt`); geprüft wird jeder Drache und jede Personenfigur aller
 * Vorführstände in allen Varianten aller Räume, dazu der Unterstand der Sonnenwiese (frei auf die Wiese gestellt).
 *
 * Geprüft werden auch frei auf den Boden gestellte Bildteile (Nester, Gebäude, Anlagen; Auftraggeber 2026-12-11: Nest 6
 * stand im Lesepult).
 *
 * Es zählt, ob es physikalisch plausibel aussieht (Auftraggeber 2026-12-11): Die Unterkante eines belegten Bereichs ist
 * seine Fußlinie. Steht ein Stück klar hinter der Figur (Fußlinie mindestens `TIEFE` px weiter oben), darf die Figur es
 * verdecken – ein Drache läuft auf dem Hof vor den Strohballen. Steht es auf derselben Höhe, knapp davor oder dahinter,
 * dürfen sich beide nicht berühren (Nest im Pult, Jungtier auf den Bauklötzen).
 *
 * Der Rahmen eines Drachen ist aus der Gliederfigur in seiner Pose gerechnet (`drachenRahmenGeschaetzt`).
 */
import { describe, expect, it } from 'vitest';
import type { Spielstand } from '@drachen/kern';
import { stellung } from '../../darstellung/src/figur/bewegung.ts';
import { befehlsGrenzen, formGrenzen, gliederfigur } from '../../darstellung/src/figur/gliederung.ts';
import { auf } from '../../darstellung/src/figur/matrix.ts';
import { abtastZeiten, posenFigur, standStellung } from '../../darstellung/src/figur/raum.ts';
import { loese } from '../../darstellung/src/figur/stellung.ts';
import { DEMOS, mitAdresse } from '../src/lib/demo.ts';
import type { RaumId } from '../src/lib/fenster.ts';
import { imPolygon, objektRahmen, polygonRahmen, type Rechteck } from '../src/raeume/geometrie.ts';
import { RAEUME, szeneFuer } from '../src/raeume/index.ts';
import type { Objekt, Polygon, Variante } from '../src/raeume/typen.ts';

type DrachenObjekt = Extract<Objekt, { art: 'drache' }>;

/** So weit (Bühnenpixel) muss die Fußlinie eines gemalten Stücks hinter der Figur liegen, damit sie es verdecken darf. */
const TIEFE = 60;
/**
 * Am Bild geprüft und plausibel, obwohl der geschätzte Rahmen das Stück berührt (`Variante: Anker → Stück`). Die
 * Schätzung ist ein Rechteck um Bewegung und Pose; ein langer Schwanz macht es weit größer als den Umriss.
 */
const AM_BILD_GEPRUEFT = new Set([
  // 2026-12-11: Jungtier steht hinter den Bauklötzen bzw. vor dem Ball, ohne sie zu berühren
  'bruthaus-2: kinderstube-1 → bauklötze', 'bruthaus-3: kinderstube-1 → bauklötze', 'bruthaus-3: kinderstube-1 → ball',
  'bruthaus-3: kinderstube-2 → bauklötze',
  // 2026-12-11: Drache steht rechts neben dem Trog vor dem Gatter
  'haendlerhof: platz-2 → trog',
  // 2026-12-11: nach dem Abrücken endet die Schwanzspitze vor dem Heuballen (Jungtiere- und Zucht-Stand angesehen)
  'haendlerhof: platz-4 → heuballen',
  // 2026-12-11: Bewerber stehen auf der Veranda vor der Bank
  'stadt: bewerber-2 → bank', 'stadt: bewerber-3 → bank',
  // 2026-12-26: dieselbe Veranda im Herbst- und im Winterbild
  'stadt-herbst: bewerber-2 → bank', 'stadt-herbst: bewerber-3 → bank', 'stadt-winter: bewerber-2 → bank', 'stadt-winter: bewerber-3 → bank',
]);
/** Bildteile, die wie Figuren frei auf den Boden gestellt sind (nicht in ein gemaltes Möbel, Regal oder an die Wand). */
const FREI_GESTELLT = /^(sonnenwiese-unterstand|nest-\d+-(hinten|vorn)|gebaeude-|trainingsplatz|anlage-|werkbank)/;

const grenzen = new Map<string, { welt: Rechteck; bezug: Record<'boden' | 'mitte' | 'auge', number> }>();
/**
 * Rahmen eines Drachen auf der Bühne (Bühnenpixel), aus der Gliederfigur in seiner Pose: die Schnittformen aller Glieder
 * im Standbild und in jedem abgetasteten Bild der Bewegung (die Bühne zeichnet bewegte Drachen in diesem Rahmen), der
 * Bodenpunkt wie bei `figurBild` auf dem Anker. Ohne Texturen, also ohne WebGL; Häute und Bänder fehlen, die Formen
 * umschließen sie aber.
 */
export function drachenRahmenGeschaetzt(o: DrachenObjekt): Rechteck {
  const schluessel = `${o.pose}|${JSON.stringify(o.aussehen)}`;
  let e = grenzen.get(schluessel);
  if (!e) {
    const pf = posenFigur(o.pose)!;
    const f = gliederfigur(o.aussehen, { haltung: pf.haltung });
    const stand = loese(f, standStellung(f, pf));
    const loesungen = [stand, ...abtastZeiten(pf.bewegung).map((t) => loese(f, stellung(f, pf.bewegung, t)))];
    const teile = f.teile.map((g) => {
      const ebene = befehlsGrenzen(f.ebenen[g.ebene] ?? []);
      const formen = g.formen?.map(formGrenzen);
      if (!formen) return ebene;
      const r = formen.reduce((a, b) => ({ minX: Math.min(a.minX, b.minX), minY: Math.min(a.minY, b.minY), maxX: Math.max(a.maxX, b.maxX), maxY: Math.max(a.maxY, b.maxY) }));
      return ebene ? { minX: Math.max(r.minX, ebene.minX), minY: Math.max(r.minY, ebene.minY), maxX: Math.min(r.maxX, ebene.maxX), maxY: Math.min(r.maxY, ebene.maxY) } : r;
    });
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    // Schwerpunkt der Silhouette im Standbild (die Bühne richtet `mitte` am Schwerpunkt der deckenden Pixel aus)
    let flaeche = 0, summe = 0;
    teile.forEach((t, i) => {
      if (!t || t.minX > t.maxX || t.minY > t.maxY) return;
      const a = (t.maxX - t.minX) * (t.maxY - t.minY);
      flaeche += a;
      summe += a * auf(stand.zeichnen[i]!, [(t.minX + t.maxX) / 2, (t.minY + t.maxY) / 2])[0];
    });
    for (const l of loesungen) teile.forEach((t, i) => {
      if (!t || t.minX > t.maxX || t.minY > t.maxY) return;
      for (const ecke of [[t.minX, t.minY], [t.maxX, t.minY], [t.minX, t.maxY], [t.maxX, t.maxY]] as [number, number][]) {
        const [x, y] = auf(l.zeichnen[i]!, ecke);
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
    });
    const plan = f.plan;
    const rumpf = stand.lage[f.leib[f.wurzel]!]!;
    const boden = auf(rumpf, [plan.boden.x, plan.boden.amBoden ? 0 : f.geo.koerper.mitte[f.geo.index.schulter]![1]])[0];
    const auge = plan.auge ? auf(stand.lage[f.kopf]!, plan.auge)[0] : boden;
    e = { welt: { x0, y0, x1, y1 }, bezug: { boden, mitte: flaeche > 0 ? summe / flaeche : (x0 + x1) / 2, auge } };
    grenzen.set(schluessel, e);
  }
  const m = o.massstab;
  const bx = e.bezug[o.ausrichten ?? 'boden'];
  const links = (e.welt.x0 - bx) * m, rechts = (e.welt.x1 - bx) * m;
  // waagrecht 4 % Rand: Der Schwerpunkt (`mitte`) ist aus den Gliedern genähert (am Händlerhof bis 3,6 % daneben)
  const rand = 0.04 * (rechts - links);
  const [x0, x1] = o.spiegeln ? [o.x - rechts - rand, o.x - links + rand] : [o.x + links - rand, o.x + rechts + rand];
  // Welt: y nach oben, Boden bei 0
  return { x0, x1, y0: o.y - e.welt.y1 * m, y1: o.y - e.welt.y0 * m };
}

/** Rahmen einer Figur (Drache oder Person), die belegte Bereiche nicht überdecken darf; sonst `null`. */
export function figurRahmen(o: Objekt): Rechteck | null {
  if (o.art === 'drache') return o.portraet || o.pose === 'boxtuer' ? null : drachenRahmenGeschaetzt(o);
  if (o.art === 'bild' && (o.id.startsWith('person-') || o.bild.startsWith('figuren/') || FREI_GESTELLT.test(o.id))) return objektRahmen(o);
  return null;
}

/** Verdeckt eine Figur mit Rahmen `r` und Fußlinie `fuss` das gemalte Stück `p` unplausibel? */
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
export function* szenen(): Generator<{ raum: RaumId; v: Variante; name: string; objekte: readonly Objekt[] }> {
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
          if (!AM_BILD_GEPRUEFT.has(`${v.id}: ${o.anker} → ${id}`) && verdeckt(r, o.y, p)) fehler.add(`${v.id}: Anker ${o.anker} (${o.art === 'drache' ? 'Drache' : o.id}) überdeckt ${id}`);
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
  });

  it('erkennt den Befund vom 2026-12-11 (Nest 6 vor dem Lesepult im Brutgewölbe)', () => {
    const v = RAEUME.bruthaus.varianten.find((x) => x.id === 'bruthaus-3')!;
    const nest = szeneFuer('bruthaus', DEMOS.zucht().stand, undefined, v).objekte.find((o) => o.id === 'nest-6-vorn')!;
    const alt = { ...nest, x: 1365, y: 880 };
    expect(verdeckt(figurRahmen(alt)!, alt.y, v.belegt['pult']!)).toBe(true);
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
