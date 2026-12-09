import { type Aussehen, type ArtId, REFERENZ_AUSSEHEN } from '@drachen/kern';
import { describe, expect, it } from 'vitest';
import {
  BAND_FALL, BAND_ORTE, BEWEGUNGEN, KAMPF_BLENDE, KAMPF_BEWEGUNG, KAMPF_BEWEGUNGEN, KAMPF_FEINE_ZEICHEN, KAMPF_ZEICHEN, type Gliederfigur, type KampfBewegung,
  type Punkt, type Stellung, auf, feinesZeichen, gliederfigur, kampfFolge, kampfGang, kampfMasse, kampfPaar, kampfStellung, kieferMaximum, loese,
  stellung,
} from '../src/index.ts';
import { bandUmrisse } from '../src/figur/baender.ts';
import { hautAbbildung } from '../src/figur/haut.ts';
import { ersteUnendliche } from './hilfen.ts';

const ARTEN = Object.keys(REFERENZ_AUSSEHEN) as ArtId[];
/** Jungtier wie im Kern: alle Längen mit dem Wachstumsfaktor. */
function jungtier(a: Aussehen, reife: number): Aussehen {
  const s = 0.35 + 0.65 * reife, l = (x: number): number => x * s;
  return {
    ...structuredClone(a), rumpfLaenge: l(a.rumpfLaenge), rumpfDicke: l(a.rumpfDicke), beinHoehe: l(a.beinHoehe), halsLaenge: l(a.halsLaenge),
    halsDicke: l(a.halsDicke), kopfLaenge: l(a.kopfLaenge), kopfHoehe: l(a.kopfHoehe), schwanzLaenge: l(a.schwanzLaenge),
    schwanzDicke: l(a.schwanzDicke), hornLaenge: l(a.hornLaenge * reife), hornBreite: l(a.hornBreite), rueckenGroesse: l(a.rueckenGroesse),
    spitzenGroesse: l(a.spitzenGroesse),
  };
}
const FAELLE: [string, Gliederfigur][] = [
  ...ARTEN.map((art): [string, Gliederfigur] => [art, gliederfigur(REFERENZ_AUSSEHEN[art])]),
  ['funkendrache-jung', gliederfigur(jungtier(REFERENZ_AUSSEHEN.funkendrache, 0.2))],
  ['lindwurm-jung', gliederfigur(jungtier(REFERENZ_AUSSEHEN.lindwurm, 0.3))],
  ['glutdrache-urschwinge', gliederfigur({ ...REFERENZ_AUSSEHEN.glutdrache, fluegelPaare: 2 })],
];
const STILL = { morphe: { atmen: false, stauchen: false, blinzeln: false, wellen: true } };
const abstand = (a: Punkt, b: Punkt): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Merkpunkte einer Stellung: Schnauze, Kopfgelenk, Schwanzende, Rumpfmitte, Flügelspitze, Füße. */
function merkpunkte(f: Gliederfigur, p: Stellung): Punkt[] {
  const l = loese(f, p);
  const ende = f.spitze >= 0 && f.geo.spitze ? auf(l.lage[f.spitze]!, f.geo.spitze.p) : auf(l.lage[f.leib[0]!]!, f.geo.koerper.mitte[0]!);
  const pts: Punkt[] = [auf(l.lage[f.kopf]!, f.schnauze), auf(l.lage[f.kopf]!, f.teile[f.kopf]!.gelenk), ende, auf(l.lage[f.leib[f.wurzel]!]!, f.teile[f.leib[f.wurzel]!]!.gelenk)];
  for (const r of f.fluegel) pts.push(auf(l.lage[r.hand >= 0 ? r.hand : r.innen]!, r.fluegel.F[0]!));
  for (const r of f.beine) pts.push(auf(l.lage[r.fuss]!, r.bein.zehe));
  return pts;
}
const laenge = (f: Gliederfigur): number => f.geo.bbox.maxX - f.geo.bbox.minX;

describe('Kampf – Vollständigkeit und Namen', () => {
  it('jede Bewegung des Kampfs steht in der Tabelle und unter den Bewegungen der Figur', () => {
    expect(Object.keys(KAMPF_BEWEGUNG).sort()).toEqual([...KAMPF_BEWEGUNGEN].sort());
    for (const b of KAMPF_BEWEGUNGEN) expect(BEWEGUNGEN.some((x) => x.id === b), b).toBe(true);
  });

  it('Namen wie im Kern (Zeichen, feine Zeichen)', () => {
    expect([...KAMPF_ZEICHEN].sort()).toEqual(['ducken', 'luftholen', 'schweifHeben', 'zurueckweichen']);
    expect([...KAMPF_FEINE_ZEICHEN].sort()).toEqual(['krallen', 'nuestern', 'schuppen', 'schweifspitze']);
  });

  it('stellung() und kampfStellung() liefern dasselbe', () => {
    const f = FAELLE[0]![1];
    for (const b of KAMPF_BEWEGUNGEN) expect(stellung(f, b, 0.7)).toEqual(kampfStellung(f, b, 0.7));
  });
});

describe.each(FAELLE)('Kampf – %s', (_, f) => {
  const L = laenge(f);

  it('jede Ansage ist von der Grundstellung und den anderen Ansagen deutlich verschieden', () => {
    const stand = merkpunkte(f, kampfStellung(f, 'kampfstand', 2, STILL));
    const ansagen = KAMPF_ZEICHEN.map((z) => merkpunkte(f, kampfStellung(f, z, 2, STILL)));
    // größte Verschiebung eines Merkpunkts
    const unterschied = (a: Punkt[], b: Punkt[]): number => Math.max(...a.map((p, i) => abstand(p, b[i]!)));
    for (let i = 0; i < ansagen.length; i++) {
      expect(unterschied(ansagen[i]!, stand), KAMPF_ZEICHEN[i]).toBeGreaterThan(0.08 * L);
      for (let j = i + 1; j < ansagen.length; j++) expect(unterschied(ansagen[i]!, ansagen[j]!), `${KAMPF_ZEICHEN[i]}/${KAMPF_ZEICHEN[j]}`).toBeGreaterThan(0.08 * L);
    }
  });

  it('alle Bewegungen bleiben in den Gelenkgrenzen und über dem Boden', () => {
    const max = kieferMaximum(f);
    for (const b of KAMPF_BEWEGUNGEN) {
      for (let t = 0; t < 3; t += 0.1) {
        const p = kampfStellung(f, b, t);
        const wo = `${b} t=${t.toFixed(1)}`;
        for (const w of [...p.vorn, ...p.hinten]) expect(Math.abs(w), wo).toBeLessThan((60 * Math.PI) / 180);
        expect(Math.abs(p.kopf), wo).toBeLessThan((85 * Math.PI) / 180);
        expect(Math.abs(p.dreh), wo).toBeLessThan((25 * Math.PI) / 180);
        expect(p.kiefer, wo).toBeLessThanOrEqual(max + 1e-9);
        expect(p.wende, wo).toBeGreaterThanOrEqual(0);
        expect(p.wende, wo).toBeLessThanOrEqual(1);
        for (const z of KAMPF_FEINE_ZEICHEN) expect(p.fein[z], wo).toBeLessThanOrEqual(1);
        const l = loese(f, p);
        expect(ersteUnendliche({ lage: l.lage }), wo).toBeNull();
        // Schnauze nicht im Boden
        expect(auf(l.lage[f.kopf]!, f.schnauze)[1], wo).toBeGreaterThan(-0.02 * L);
      }
    }
  });

  it('Zeitverläufe sind stetig, auch über die Schritte einer Folge', () => {
    // stetig: in einer Zehntausendstelsekunde bewegt sich nichts merklich – geprüft im Raster und an den Nahtstellen
    // (Anlauf, Ende der Ausführung, Beginn eines Schritts, Ende der Überblendung)
    const eps = 1e-4;
    const pruefe = (wo: string, zu: (t: number) => Punkt[], zeiten: number[]): void => {
      for (const t of zeiten) {
        const a = zu(t - eps), b = zu(t + eps);
        expect(Math.max(...a.map((p, i) => abstand(p, b[i]!))), `${wo} t=${t.toFixed(4)}`).toBeLessThan(0.004 * L);
      }
    };
    const raster = (bis: number, naht: number[]): number[] => [...Array.from({ length: Math.ceil(bis * 60) }, (_, i) => i / 60 + 0.003), ...naht];
    for (const b of KAMPF_BEWEGUNGEN) {
      const d = KAMPF_BEWEGUNG[b].dauer;
      pruefe(b, (t) => merkpunkte(f, kampfStellung(f, b, t, STILL)), raster(d + 0.6, [d, 0.5, d * 0.6]));
    }
    const folge = [{ bewegung: 'ducken' as const, ab: 0, fein: 'krallen' as const }, { bewegung: 'vorstoss' as const, ab: 1.5 }, { bewegung: 'getroffen' as const, ab: 2.1 }];
    pruefe('Folge', (t) => merkpunkte(f, kampfFolge(f, folge, t, STILL)), raster(4, [1.5, 1.5 + KAMPF_BLENDE, 2.1, 2.1 + KAMPF_BLENDE]));
  });

  it('Ausführungen beginnen und enden in der Grundstellung (außer Aufgeben und Jubel)', () => {
    for (const b of KAMPF_BEWEGUNGEN) {
      const def = KAMPF_BEWEGUNG[b];
      if (def.art !== 'ausfuehrung') continue;
      const anfang = merkpunkte(f, kampfStellung(f, b, 0, STILL)), stand0 = merkpunkte(f, kampfStellung(f, 'kampfstand', 0, STILL));
      anfang.forEach((p, i) => expect(abstand(p, stand0[i]!), `${b} Anfang`).toBeLessThan(0.01 * L));
      if (def.bleibt) continue;
      const t = def.dauer - 0.001, ende = merkpunkte(f, kampfStellung(f, b, t, STILL)), stand = merkpunkte(f, kampfStellung(f, 'kampfstand', t, STILL));
      ende.forEach((p, i) => expect(abstand(p, stand[i]!), `${b} Ende`).toBeLessThan(0.02 * L));
    }
  });

  it('feine Zeichen: jedes setzt seine Stärke, jedes ist mit jeder Ansage kombinierbar', () => {
    for (const z of KAMPF_ZEICHEN) {
      for (const fz of KAMPF_FEINE_ZEICHEN) {
        const p = kampfStellung(f, z, 2, { fein: fz });
        expect(p.fein[fz], `${z}+${fz}`).toBeGreaterThan(0.7);
        for (const andere of KAMPF_FEINE_ZEICHEN) if (andere !== fz) expect(p.fein[andere]).toBe(0);
      }
    }
    // Krallen bewegen die grabenden Füße, Schweifspitze die Spitze bzw. das Schwanzende
    const ohne = kampfStellung(f, 'kampfstand', 2.44, STILL);
    expect(feinesZeichen(f, kampfStellung(f, 'kampfstand', 2.44, STILL), 'krallen', 2.44).fuss).not.toEqual(ohne.fuss);
    const zuck = feinesZeichen(f, kampfStellung(f, 'kampfstand', 2.44, STILL), 'schweifspitze', 2.44);
    expect(zuck.spitze !== ohne.spitze || zuck.hinten.at(-1) !== ohne.hinten.at(-1)).toBe(true);
  });

  it('Bänder folgen der Haut an ihrer Stelle; ein abgerissenes fällt und ist danach weg', () => {
    for (const b of ['kampfstand', 'vorstoss', 'schweifhieb', 'aufgeben'] as KampfBewegung[]) {
      const l = loese(f, kampfStellung(f, b, 0.6));
      const formen = bandUmrisse(f, l);
      expect(formen.length).toBe(BAND_ORTE.length * 5);
      BAND_ORTE.forEach((ort, k) => {
        const a = f.baender[ort], mitte = auf(hautAbbildung(f, l.zeichnen, a.stelle), a.mitte), dicke = abstand(a.oben, a.unten);
        // der Querstreifen (dritte Form des Bandes) liegt um die Leibmitte des Ankers
        const streifen = formen[k * 5 + 2]!.punkte;
        const c: Punkt = [streifen.reduce((s, p) => s + p[0], 0) / streifen.length, streifen.reduce((s, p) => s + p[1], 0) / streifen.length];
        expect(abstand(c, mitte), `${b} ${ort}`).toBeLessThan(dicke * 0.6);
      });
    }
    const hoehe = (u: number): number => {
      const p = kampfStellung(f, 'kampfstand', 1, STILL);
      p.band.hals = u;
      // das Halsband kommt zuerst; abgerissen ist es eine einzige Form
      const fallend = bandUmrisse(f, loese(f, p))[0]!;
      return fallend.punkte.reduce((s, q) => s + q[1], 0) / fallend.punkte.length;
    };
    expect(hoehe(1.1)).toBeLessThan(hoehe(0.3));
    const weg = kampfStellung(f, 'kampfstand', 1, STILL);
    weg.band.hals = BAND_FALL + 0.1;
    expect(bandUmrisse(f, loese(f, weg)).length).toBe((BAND_ORTE.length - 1) * 5);
  });

  it('die Wende spiegelt die Figur um die Rumpfmitte', () => {
    const p = kampfStellung(f, 'kampfstand', 0, STILL), q = { ...p, wende: 1 };
    const a = loese(f, p), b = loese(f, q), mitte = auf(a.lage[f.leib[f.wurzel]!]!, f.teile[f.leib[f.wurzel]!]!.gelenk);
    const s = auf(a.lage[f.kopf]!, f.schnauze), t = auf(b.lage[f.kopf]!, f.schnauze);
    expect(t[0]).toBeCloseTo(2 * mitte[0] - s[0], 6);
    expect(t[1]).toBeCloseTo(s[1], 6);
  });

  // Die Halswinkel werden an genau der gezeigten Endhaltung gesucht; früher verfehlte die Verbeugung ihr Ziel (Lindwurm
  // mit der Schnauze im Boden, Himmelsdrache zu tief). Reicht der Hals nicht (Wyvern steht hoch auf zwei Beinen), ist er
  // ganz gebeugt (150°) und die Schnauze bleibt darüber.
  it.each([['aufgeben', 0.5], ['niedergesunken', 0.2]] as const)('%s: die Schnauze endet auf ihrer Zielhöhe', (b, anteil) => {
    const p = kampfStellung(f, b, 3, STILL), l = loese(f, p);
    const kinn = f.kiefer ? Math.min(...f.kiefer.lage.kiefer.map((q) => auf(l.lage[f.kiefer!.teil]!, q)[1])) : Infinity;
    const tief = Math.min(auf(l.lage[f.kopf]!, f.schnauze)[1], kinn), ziel = f.aussehen.kopfHoehe * anteil;
    const toleranz = f.aussehen.kopfHoehe * 0.05;
    expect(tief).toBeGreaterThan(ziel - toleranz);
    const ganzGebeugt = -p.vorn.reduce((a, x) => a + x, 0) > (149 * Math.PI) / 180;
    if (!ganzGebeugt) expect(tief).toBeLessThan(ziel + toleranz);
  });

  it('ist deterministisch', () => {
    expect(kampfFolge(f, [{ bewegung: 'luftholen', ab: 0, fein: 'nuestern' }, { bewegung: 'odem', ab: 1 }], 1.7))
      .toEqual(kampfFolge(f, [{ bewegung: 'luftholen', ab: 0, fein: 'nuestern' }, { bewegung: 'odem', ab: 1 }], 1.7));
  });
});

describe('Kampf – zwei Figuren gegenüber', () => {
  const paare: [ArtId, ArtId][] = [['funkendrache', 'lindwurm'], ['glutdrache', 'wyvern'], ['wyvern', 'himmelsdrache'], ['lindwurm', 'funkendrache']];
  it.each(paare)('%s gegen %s: Vorstoß reicht an den Gegner, Odem erreicht ihn, Ausweichen führt aus der Linie', (x, y) => {
    const a = gliederfigur(REFERENZ_AUSSEHEN[x]), b = gliederfigur(REFERENZ_AUSSEHEN[y]);
    const p = kampfPaar(a, b), ma = kampfMasse(a), mb = kampfMasse(b);
    // Vorderseiten in der Grundstellung: links bei ma.vorn, rechts (gespiegelt) bei abstand − mb.vorn
    expect(p.abstand - mb.vorn - ma.vorn).toBeCloseTo(p.luecke, 6);
    expect(p.luecke).toBeGreaterThan(0);
    // Vorstoß: die Vorderseite erreicht die des Gegners
    expect(ma.stossOhneWeite + p.weite[0]).toBeGreaterThanOrEqual(p.abstand - mb.vorn);
    expect(mb.stossOhneWeite + p.weite[1]).toBeGreaterThanOrEqual(p.abstand - ma.vorn);
    // Odem: die Flamme reicht über die Lücke
    expect(ma.odem).toBeGreaterThanOrEqual(p.abstand - mb.vorn);
    expect(mb.odem).toBeGreaterThanOrEqual(p.abstand - ma.vorn);
    // Ausweichen: beim Höhepunkt ist der Ausweichende weiter zurück als die Lücke breit ist
    expect(mb.vorn - mb.ausweichen).toBeGreaterThan(0.5 * p.luecke);
    expect(ma.vorn - ma.ausweichen).toBeGreaterThan(0.5 * p.luecke);
    // das Maul liegt vorn am Kopf
    expect(ma.maul[0]).toBeGreaterThan((ma.vorn + ma.hinten) / 2);
  });
});

describe('Kampf – Gang', () => {
  it('Sieger und Verlierer treffen sich zum selben Zeitpunkt; gewonnenes Ausweichen kontert mit dem Schweifhieb', () => {
    const start = 2;
    const sieg = kampfGang({ zeichen: 'schweifHeben', fein: 'schweifspitze', kommando: 'ausweichen', gegner: 'vorstoss', ausgang: 'sieg', start });
    const nieder = kampfGang({ zeichen: 'ducken', kommando: 'vorstoss', gegner: 'ausweichen', ausgang: 'niederlage', start });
    expect(sieg.treffer).toBe(nieder.treffer);
    expect(sieg.schritte.map((s) => s.bewegung)).toEqual(['schweifHeben', 'ausweichen', 'schweifhieb']);
    expect(nieder.schritte.map((s) => s.bewegung)).toEqual(['ducken', 'vorstoss', 'getroffen']);
    expect(sieg.treffer).toBeCloseTo(start + KAMPF_BEWEGUNG.ausweichen.konterAb! + KAMPF_BEWEGUNG.schweifhieb.hoehepunkt, 9);
    const offen = kampfGang({ zeichen: 'zurueckweichen', kommando: 'abwehr', gegner: 'abwehr', ausgang: 'offen', start });
    expect(offen.treffer).toBeNull();
    expect(offen.schritte).toHaveLength(2);
  });
});
