/**
 * Haltungsprofile je Bauplan (raumansichten.md, „Haltungsprofile je Bauplan“) und Boxtür-Pose: Charakter der Silhouetten,
 * Grenzen (nichts durch den Boden bzw. unter die Türkante), Kopfhöhen und Determinismus.
 */
import { type Aussehen, type ArtId, type Bauplan, type Pose, REFERENZ_AUSSEHEN } from '@drachen/kern';
import { describe, expect, it } from 'vitest';
import {
  BOXTUER_MAUL, BOXTUER_VARIANTEN, HALTUNGSPROFILE, POSEN, allePunkte, bauen, bildDaten, bildInhalt, bildRahmen, nackenForm, rollWinkel,
  tuerHoehe, zeichenplan, type Geometrie,
} from '../src/index.ts';
import { ersteUnendliche } from './hilfen.ts';

const ARTEN = Object.keys(REFERENZ_AUSSEHEN) as ArtId[];
const BAUPLAENE: Bauplan[] = ['vierbeiner', 'wyvern', 'wurm', 'himmel'];
const mit = (art: ArtId, aenderung: Partial<Aussehen>): Aussehen => ({ ...structuredClone(REFERENZ_AUSSEHEN[art]), ...aenderung });
const tiefster = (g: Geometrie): number => Math.min(...allePunkte(g).map((p) => p[1]));
const winkel = (t: readonly [number, number]): number => (Math.atan2(t[1], t[0]) * 180) / Math.PI;

/** Summe der Richtungsänderungen (Grad, + = gegen den Uhrzeigersinn) der Körpermittellinie zwischen zwei Stützstellen. */
function drehung(g: Geometrie, von: number, bis: number): number {
  let summe = 0;
  for (let i = von + 1; i <= bis; i++) {
    let d = winkel(g.koerper.tang[i]!) - winkel(g.koerper.tang[i - 1]!);
    d = ((d + 540) % 360) - 180;
    summe += d;
  }
  return summe;
}

/** Wendepunkte der Leiblinie (Schwanzspitze ausgenommen): Vorzeichenwechsel der Krümmung über gröbere Schritte. */
function wendepunkte(g: Geometrie, bis = g.index.schulter): number {
  const schritt = 4;
  let letztes = 0, wechsel = 0;
  const ab = Math.round(g.index.huefte * 0.3);
  for (let i = ab + schritt; i + schritt <= bis; i += schritt) {
    const k = drehung(g, i - schritt, i);
    if (Math.abs(k) < 1.5) continue;
    const vz = Math.sign(k);
    if (letztes !== 0 && vz !== letztes) wechsel++;
    letztes = vz;
  }
  return wechsel;
}

describe('Haltungsprofile – Tabelle und Kurven', () => {
  it('jeder Bauplan hat ein Profil mit allen Posen und eine passende Gelenkkette', () => {
    for (const b of BAUPLAENE) {
      const p = HALTUNGSPROFILE[b];
      expect(p.bauplan).toBe(b);
      for (const pose of [...POSEN, 'boxtuer' as Pose]) expect(p.posen[pose], `${b} ${pose}`).toBeDefined();
      expect(p.posen.boxtuer.lage).toBe('tuer');
    }
    expect(HALTUNGSPROFILE.wyvern.beine).toMatchObject({ paare: 'hinten', art: 'vogel' });
    expect(HALTUNGSPROFILE.wurm.beine.paare).toBe('vorne');
    expect(HALTUNGSPROFILE.wyvern.stand.traeger).toBe('huefte');
  });

  it('Nackenform ist eine S-Kurve, die Rollung wächst zur Spitze hin immer stärker', () => {
    expect(nackenForm(0)).toBeLessThan(0);
    expect(nackenForm(0.7)).toBeGreaterThan(0.4);
    expect(nackenForm(1)).toBeLessThan(0);
    expect(rollWinkel(0.5, 280, 0.3)).toBe(0);
    expect(rollWinkel(1, 280, 0.3)).toBeCloseTo(280);
    const zuwachs1 = rollWinkel(0.8, 280, 0.3) - rollWinkel(0.75, 280, 0.3);
    const zuwachs2 = rollWinkel(1, 280, 0.3) - rollWinkel(0.95, 280, 0.3);
    expect(zuwachs2).toBeGreaterThan(zuwachs1);
  });
});

describe('Wyvern: aufrecht auf zwei langen Vogelbeinen', () => {
  const a = REFERENZ_AUSSEHEN.wyvern;
  const g = bauen(a);
  const schulter = g.koerper.mitte[g.index.schulter]!, huefte = g.koerper.mitte[g.index.huefte]!, kopf = g.koerper.mitte[g.index.kopf]!;

  it('Kopf deutlich über dem Rumpf, Rumpf um die Hüfte geneigt, Hals S-förmig erhoben', () => {
    expect(kopf[1] - schulter[1]).toBeGreaterThan(a.halsLaenge * 0.7);
    expect(schulter[1] - huefte[1]).toBeGreaterThan(a.rumpfLaenge * 0.2);
    // S-Hals: steigt in der Mitte steiler als am Ansatz und am Kopf
    const i0 = g.index.schulter, n = g.index.kopf - i0;
    const steigung = (f: number): number => winkel(g.koerper.tang[i0 + Math.round(n * f)]!);
    expect(steigung(0.6)).toBeGreaterThan(steigung(0.05) + 15);
    expect(steigung(0.6)).toBeGreaterThan(steigung(0.98) + 15);
  });

  it('Beine mit drei Gliedern: Knie vorn, Ferse hinten, Zeh vor der Ferse; Hüfte hoch über dem Boden', () => {
    expect(g.beine.nah).toHaveLength(1);
    expect(huefte[1]).toBeGreaterThan(a.beinHoehe * 1.5);
    for (const b of [...g.beine.nah, ...g.beine.fern]) {
      expect(b.kette).toBe('vogel');
      expect(b.knie[0]).toBeGreaterThan(b.anker[0]);
      expect(b.knoechel[0]).toBeLessThan(b.knie[0] - 5);
      expect(b.zehe[0]).toBeGreaterThan(b.knoechel[0]);
      expect(b.knoechel[1]).toBeLessThan(b.knie[1]);
    }
  });

  it('Schwanz als Gegengewicht leicht angehoben, Spitze eingerollt', () => {
    // am Ansatz nicht nach unten
    expect(winkel(g.koerper.tang[g.index.huefte - 2]!)).toBeLessThan(10);
    const ende = Math.round(g.index.huefte * 0.4);
    expect(Math.abs(drehung(g, 0, ende))).toBeGreaterThan(150);
    const gestreckt = bauen(mit('wyvern', { schwanzRollung: 0 }));
    expect(Math.abs(drehung(gestreckt, 0, ende))).toBeLessThan(70);
  });

  it('liegend auf Bauch und Flügelbug, fressend aufgestützt, schlafend eingerollt', () => {
    for (const pose of ['liegend', 'fressend'] as const) {
      const p = bauen(a, { pose });
      expect(p.fluegel?.nah.art, pose).toBe('stuetzen');
      expect(p.fluegel!.nah.W[1], pose).toBeLessThan(p.fluegel!.nah.spannweite * 0.05);
      expect(p.boden.von, pose).toBeLessThanOrEqual(p.fluegel!.nah.W[0]);
      expect(p.boden.bis, pose).toBeGreaterThanOrEqual(p.fluegel!.nah.W[0]);
    }
    const s = bauen(a, { pose: 'schlafend' });
    expect(s.schwanzWende).toBeGreaterThan(0);
    expect(s.fluegel?.nah.art).toBe('angelegt');
    expect(s.bbox.maxX - s.bbox.minX).toBeLessThan((g.bbox.maxX - g.bbox.minX) * 0.75);
  });
});

describe('Himmelsdrache: Leib in Bögen', () => {
  it.each(POSEN)('%s: Leib mit mehreren Wendepunkten', (pose) => {
    const g = bauen(REFERENZ_AUSSEHEN.himmelsdrache, { pose, phase: 0.3 });
    expect(wendepunkte(g)).toBeGreaterThanOrEqual(2);
  });

  it('liegend und schlafend: Bögen am Boden – Täler liegen auf, Scheitel stehen frei', () => {
    for (const pose of ['liegend', 'schlafend'] as const) {
      const g = bauen(REFERENZ_AUSSEHEN.himmelsdrache, { pose });
      const leib = g.koerper.unten.slice(g.index.huefte - 30, g.index.schulter + 1).map((p) => p[1]);
      expect(Math.min(...leib), pose).toBeLessThan(3 * g.statur);
      expect(Math.max(...leib), pose).toBeGreaterThan(REFERENZ_AUSSEHEN.himmelsdrache.rumpfDicke * 1.2);
    }
  });

  it('stehend schwebt mit hängenden Beinen', () => {
    const g = bauen(REFERENZ_AUSSEHEN.himmelsdrache);
    expect(g.schwebt).toBe(true);
    for (const b of g.beine.nah) expect(b.zehe[1]).toBeLessThan(b.anker[1]);
  });
});

describe('Lindwurm: Vorderkörper erhoben, S-Bögen am Boden', () => {
  const a = REFERENZ_AUSSEHEN.lindwurm;

  it('stehend: Brust auf den Vorderbeinen erhoben, dahinter ein freier Bogen, Schwanz eingerollt', () => {
    const g = bauen(a);
    const schulter = g.koerper.mitte[g.index.schulter]!;
    expect(schulter[1]).toBeGreaterThan(a.rumpfDicke * 1.5);
    const hinten = g.koerper.unten.slice(0, g.index.schulter - 8).map((p) => p[1]);
    expect(Math.min(...hinten)).toBeLessThan(3 * g.statur);
    expect(Math.max(...hinten)).toBeGreaterThan(a.rumpfDicke * 0.9);
    expect(wendepunkte(g)).toBeGreaterThanOrEqual(2);
    expect(Math.abs(drehung(g, 0, Math.round(g.index.huefte * 0.35)))).toBeGreaterThan(120);
  });

  it('schlafend eingerollt: kurz und kompakt mit umgelegtem Schwanz', () => {
    const liegend = bauen(a, { pose: 'liegend' }), schlafend = bauen(a, { pose: 'schlafend' });
    expect(schlafend.schwanzWende).toBeGreaterThan(0);
    expect(schlafend.bbox.maxX - schlafend.bbox.minX).toBeLessThan((liegend.bbox.maxX - liegend.bbox.minX) * 0.75);
  });
});

describe('Vierbeiner: wie bisher, Schwanz in sanfter S-Form', () => {
  it('Schwanz sinkt erst ab und steigt dann wieder; die Rollung folgt dem Gen', () => {
    const g = bauen(REFERENZ_AUSSEHEN.glutdrache);
    const schwanz = g.koerper.mitte.slice(0, g.index.huefte + 1).map((p) => p[1]);
    const tief = Math.min(...schwanz);
    expect(tief).toBeLessThan(schwanz.at(-1)! - 10);
    expect(tief).toBeLessThan(schwanz[0]! - 10);
    const ende = (x: number): number => Math.abs(drehung(bauen(mit('funkendrache', { schwanzRollung: x })), 0, Math.round(g.index.huefte * 0.35)));
    expect(ende(1)).toBeGreaterThan(ende(0.4) + 40);
    expect(ende(0.4)).toBeGreaterThan(ende(0) + 20);
  });
});

describe('Kopfhöhen im Stand (raumansichten.md, „Drachen sind größer als Menschen“)', () => {
  const verhaeltnis = (art: ArtId): number => {
    const plan = zeichenplan(REFERENZ_AUSSEHEN[art]);
    return plan.auge![1] / (plan.bbox.maxX - plan.bbox.minX);
  };

  it('Augenhöhe relativ zur Länge passt zur Tabelle', () => {
    expect(verhaeltnis('wyvern')).toBeGreaterThan(0.45);
    expect(verhaeltnis('glutdrache')).toBeGreaterThan(0.4);
    expect(verhaeltnis('funkendrache')).toBeGreaterThan(0.4);
    expect(verhaeltnis('lindwurm')).toBeGreaterThan(0.2);
    expect(verhaeltnis('lindwurm')).toBeLessThan(0.35);
    expect(verhaeltnis('himmelsdrache')).toBeGreaterThan(0.25);
    expect(verhaeltnis('himmelsdrache')).toBeLessThan(0.5);
  });

  it('der Wyvern steht aufrecht und ist höher als der gleich lange Glutdrache relativ zur Länge', () => {
    expect(verhaeltnis('wyvern')).toBeGreaterThan(verhaeltnis('glutdrache'));
    expect(verhaeltnis('lindwurm')).toBeLessThan(verhaeltnis('funkendrache'));
  });
});

describe('Schwanzrollung und Boden', () => {
  it.each(ARTEN)('%s: auch voll eingerollt taucht in keiner Bodenpose etwas in den Boden', (art) => {
    const a = mit(art, { schwanzRollung: 1 });
    for (const pose of POSEN) {
      const g = bauen(a, { pose, phase: 0.6 });
      if (g.schwebt) continue;
      expect(tiefster(g), pose).toBeGreaterThan(-2 * g.statur);
      expect(zeichenplan(a, { pose, phase: 0.6 }).bbox.minY, pose).toBeGreaterThan(-3 * g.statur);
    }
  });

  it('fehlende Rollung (alter Spielstand) läuft durch und gilt als gestreckt', () => {
    const alt = structuredClone(REFERENZ_AUSSEHEN.wyvern) as Partial<Aussehen>;
    delete alt.schwanzRollung;
    const g = bauen(alt as Aussehen);
    expect(ersteUnendliche(g)).toBeNull();
    expect(g).toEqual(bauen(mit('wyvern', { schwanzRollung: 0 })));
  });
});

describe('Boxtür-Pose', () => {
  it.each(ARTEN)('%s: nur Hals und Kopf über der Türkante, in allen Varianten', (art) => {
    const a = REFERENZ_AUSSEHEN[art];
    for (const variante of BOXTUER_VARIANTEN) {
      const plan = zeichenplan(a, { pose: 'boxtuer', variante });
      expect(ersteUnendliche(plan.befehle.map((b) => b.netz)), variante).toBeNull();
      expect(plan.pose).toBe('boxtuer');
      expect(plan.bbox.minY, variante).toBe(0);
      expect(plan.befehle.some((b) => /^(bein|fluegel|schwanz)/.test(b.name)), variante).toBe(false);
      // jede Fläche wird an der Türkante abgeschnitten
      expect(plan.befehle.every((b) => b.schatten || b.material.fadeEbene?.[1] === -1), variante).toBe(true);
      expect(plan.tuer, variante).not.toBeNull();
      expect(plan.tuer!.von, variante).toBeLessThan(plan.tuer!.x);
      expect(plan.tuer!.bis, variante).toBeGreaterThan(plan.tuer!.x);
      expect(plan.boden).toMatchObject({ x: plan.tuer!.x, amBoden: true });
      expect(plan.auge![1], variante).toBeGreaterThan(0);
    }
  });

  it('wach erhoben, dösend mit dem Kinn auf der Tür und geschlossenen Augen, fressend mit der Schnauze hinter der Kante', () => {
    for (const art of ARTEN) {
      const a = REFERENZ_AUSSEHEN[art];
      const wach = zeichenplan(a, { pose: 'boxtuer' });
      const doesen = zeichenplan(a, { pose: 'boxtuer', variante: 'doesen' });
      const fressen = zeichenplan(a, { pose: 'boxtuer', variante: 'fressen' });
      expect(wach.kopfTief!, art).toBeGreaterThan(a.kopfHoehe * 0.3);
      expect(doesen.kopfTief!, art).toBeGreaterThan(-1);
      expect(doesen.kopfTief!, art).toBeLessThan(a.kopfHoehe * 0.2);
      expect(fressen.kopfTief!, art).toBeLessThan(0);
      expect(doesen.bbox.maxY, art).toBeLessThan(wach.bbox.maxY);
      expect(doesen.befehle.find((b) => b.name === 'kopf')?.material.auge?.zu, art).toBe(true);
      expect(wach.befehle.find((b) => b.name === 'kopf')?.material.auge?.zu, art).toBe(false);
    }
  });

  it('fressend kaut: Die Stufen öffnen das Maul verschieden weit, Kopf und Hals bleiben, wo sie sind', () => {
    for (const art of ARTEN) {
      const a = REFERENZ_AUSSEHEN[art];
      const stufen = BOXTUER_MAUL.fressen.map((_, kauStufe) => zeichenplan(a, { pose: 'boxtuer', variante: 'fressen', kauStufe }));
      expect(stufen.length, art).toBeGreaterThan(1);
      for (const p of stufen.slice(1)) {
        expect(p.auge, art).toEqual(stufen[0]!.auge);
        expect(p.tuer, art).toEqual(stufen[0]!.tuer);
        expect(p.kopfTief, art).toBe(stufen[0]!.kopfTief);
      }
      const unterkiefer = (p: (typeof stufen)[number]) => p.befehle.find((b) => b.name === 'kopf-kiefer')?.netz.pos;
      expect(new Set(stufen.map((p) => JSON.stringify(unterkiefer(p)))).size, art).toBe(stufen.length);
    }
  });

  it('Größe über der Tür: Hals und Kopf etwa eine halbe bis ganze Rumpflänge hoch', () => {
    for (const art of ['glutdrache', 'wyvern', 'funkendrache', 'lindwurm'] as const) {
      const a = REFERENZ_AUSSEHEN[art];
      const b = zeichenplan(a, { pose: 'boxtuer' }).bbox;
      expect(b.maxY, art).toBeGreaterThan(a.rumpfLaenge * 0.45);
      expect(b.maxY, art).toBeLessThan(a.rumpfLaenge * 1.2);
    }
  });

  it('Jungtier hinter der Tür der Erwachsenen: der Kopf schaut gerade so hervor', () => {
    const erwachsen = REFERENZ_AUSSEHEN.glutdrache;
    const s = 0.35 + 0.65 * 0.1;
    const jung: Aussehen = {
      ...structuredClone(erwachsen),
      rumpfLaenge: erwachsen.rumpfLaenge * s, rumpfDicke: erwachsen.rumpfDicke * s, beinHoehe: erwachsen.beinHoehe * s,
      halsLaenge: erwachsen.halsLaenge * s, halsDicke: erwachsen.halsDicke * s, kopfLaenge: erwachsen.kopfLaenge * s,
      kopfHoehe: erwachsen.kopfHoehe * s, schwanzLaenge: erwachsen.schwanzLaenge * s, schwanzDicke: erwachsen.schwanzDicke * s,
      hornLaenge: erwachsen.hornLaenge * 0.1 * s,
    };
    const hoehe = tuerHoehe(erwachsen);
    expect(hoehe).toBeGreaterThan(tuerHoehe(jung));
    const plan = zeichenplan(jung, { pose: 'boxtuer', tuerHoehe: hoehe });
    expect(plan.auge![1]).toBeGreaterThan(0);
    expect(plan.bbox.maxY).toBeGreaterThan(jung.kopfHoehe * 0.3);
    expect(plan.bbox.maxY).toBeLessThan(jung.kopfHoehe * 2);
  });

  it('Bildmetadaten: Türkante auf der Unterkante des Inhalts, Halsbreite, Spiegeln über die Bildbreite', () => {
    const plan = zeichenplan(REFERENZ_AUSSEHEN.wyvern, { pose: 'boxtuer', variante: 'doesen' });
    const rahmen = bildRahmen(bildInhalt(plan), { massstab: 0.8, rand: 2 });
    const d = bildDaten(plan, rahmen);
    expect(d.tuerkante).toBeDefined();
    expect(d.tuerkante![1]).toBeCloseTo(d.hoehe - 2, 0);
    expect(d.tuerkante).toEqual(d.boden);
    expect(d.tuerkante![0]).toBeGreaterThan(0);
    expect(d.tuerkante![0]).toBeLessThan(d.breite);
    expect(d.halsBreite).toBeCloseTo(d.auflage[1] - d.auflage[0], 6);
    expect(d.halsBreite!).toBeGreaterThan(REFERENZ_AUSSEHEN.wyvern.halsDicke * 0.8 * 0.8);
    // andere Posen haben keine Türkante
    const stehend = zeichenplan(REFERENZ_AUSSEHEN.wyvern);
    expect(bildDaten(stehend, bildRahmen(bildInhalt(stehend))).tuerkante).toBeUndefined();
  });
});

describe('Determinismus aller Profile', () => {
  it.each(ARTEN)('%s: gleiche Eingabe → gleiche Geometrie in allen Posen und Varianten', (art) => {
    for (const pose of POSEN) {
      expect(bauen(structuredClone(REFERENZ_AUSSEHEN[art]), { pose, phase: 0.42 })).toEqual(bauen(REFERENZ_AUSSEHEN[art], { pose, phase: 0.42 }));
    }
    for (const variante of BOXTUER_VARIANTEN) {
      expect(bauen(structuredClone(REFERENZ_AUSSEHEN[art]), { pose: 'boxtuer', variante })).toEqual(bauen(REFERENZ_AUSSEHEN[art], { pose: 'boxtuer', variante }));
    }
    // die Variante wirkt nur an der Boxtür
    expect(bauen(REFERENZ_AUSSEHEN[art], { variante: 'doesen' })).toEqual(bauen(REFERENZ_AUSSEHEN[art]));
  });
});
