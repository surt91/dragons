/**
 * Trainingsplatz in der App (ADR 0022): Raum, Übersicht, Stall, Schnellnavigation, Übungsziele und der Vorführstand.
 */
import { describe, expect, it } from 'vitest';
import {
  ANLAGEN, DISZIPLINEN, MEISTERTECHNIK, TECHNIK, TECHNIKEN, type Spielstand, baueAus, gebaeudeStufe, lehrauftraege, neuesSpiel,
  stallDrachen, stellePersonalEin, trainingsplatz, uebungslauf, uebungsziele,
} from '@drachen/kern';
import { DEMOS } from '../src/lib/demo.ts';
import { fensterAusText } from '../src/lib/fenster.ts';
import { BAU_GRUPPE, gebaeudeBild, mitUebungsfuehrung, mitUebungsgegner, mitUebungsklasse, uebungszielAusText, uebungszielText } from '../src/lib/trainingsplatz.ts';
import { BILDER, gibtBild, istPlatzhalter } from '../src/raeume/bilder.ts';
import { ANLAGEN_LAGE, STELLPLAETZE, TRAININGSTAFEL_LAGE, STELLPLATZ_DER_ANLAGE, TRAININGSPLATZ } from '../src/raeume/daten/trainingsplatz.ts';
import { HOF } from '../src/raeume/daten/hof.ts';
import { sichtbareNavigation, szeneFuer } from '../src/raeume/index.ts';
import { anlagenBild, coachesAmPlatz } from '../src/raeume/trainingsplatz.ts';

const reich = (s: Spielstand): Spielstand => ({ ...s, gestuet: { ...s.gestuet, geld: 99999 } });
const demo = DEMOS.trainingsplatz().stand;
const start = neuesSpiel(7);
const ids = (stand: Spielstand, raum: Parameters<typeof szeneFuer>[0]) => szeneFuer(raum, stand).objekte.map((o) => o.id);

/** Spielstand für die Kurzformen der Fenster-Adressen. */
const stand0 = neuesSpiel(1);

describe('Vorführstand trainingsplatz', () => {
  it('hat Anlagen in verschiedenen Stufen, einen laufenden Lehrauftrag und einen Drachen mit Meistertechnik', () => {
    expect(gebaeudeStufe(demo, 'praesentationsring')).toBe(1);
    expect(gebaeudeStufe(demo, 'flugparcours')).toBe(2);
    expect(gebaeudeStufe(demo, 'schiessstand')).toBe(0);
    const laufend = lehrauftraege(demo);
    expect(laufend).toHaveLength(1);
    expect(laufend[0]!.wochen).toBeGreaterThan(0);
    const meister = Object.values(TECHNIKEN).filter((t) => t.lernweg.weg === 'lehrauftrag').map((t) => t.id);
    const gelernt = stallDrachen(demo).filter((d) => meister.some((m) => (d.techniken?.[m] ?? 0) >= TECHNIK.tage));
    expect(gelernt.length).toBeGreaterThan(0);
  });

  it('die gelernte Meistertechnik kommt im Übungslauf als Handhabung des Minispiels an (Kern-Werte, ADR 0022)', () => {
    const d = stallDrachen(demo).find((x) => (x.techniken?.['sogflug'] ?? 0) >= TECHNIK.tage || (x.techniken?.['langerAtem'] ?? 0) >= TECHNIK.tage)!;
    const ohne: Spielstand = { ...demo, drachen: { ...demo.drachen, [d.id]: { ...d, techniken: {} } } };
    const fahrwerte = (s: Spielstand) => {
      const a = uebungslauf(s, d.id, { disziplin: 'rennen', strecke: 'sprint' }).aufgabe;
      if (a.disziplin !== 'rennen') throw new Error('kein Rennen');
      return a.fahrwerte;
    };
    const mit = fahrwerte(demo), vorher = fahrwerte(ohne);
    if ((d.techniken?.['sogflug'] ?? 0) >= TECHNIK.tage) expect(mit.sog / vorher.sog).toBeCloseTo(MEISTERTECHNIK.sog);
    else expect(mit.sprintKosten / vorher.sprintKosten).toBeCloseTo(MEISTERTECHNIK.sprintKosten);
  });
});

describe('Raum Trainingsplatz', () => {
  it('jede Anlage hat einen eigenen Stellplatz; der Kampfring steht auf dem vierten', () => {
    const plaetze = ANLAGEN.map((a) => STELLPLATZ_DER_ANLAGE[a]);
    expect(new Set(plaetze).size).toBe(plaetze.length);
    for (const n of plaetze) expect(n >= 1 && n <= STELLPLAETZE).toBe(true);
    expect(STELLPLATZ_DER_ANLAGE.kampfring).toBe(4);
    for (let n = 1; n <= STELLPLAETZE; n++) {
      const a = TRAININGSPLATZ.anker[`stellplatz-${n}`]!;
      expect(a.x - (a.b ?? 0) / 2, `stellplatz-${n}`).toBeGreaterThanOrEqual(0);
      expect(a.x + (a.b ?? 0) / 2, `stellplatz-${n}`).toBeLessThanOrEqual(TRAININGSPLATZ.breite);
      expect(TRAININGSPLATZ.anker[`coach-${n}-1`], `coach-${n}-1`).toBeDefined();
    }
  });

  it('das gemalte Panorama entstand mit den Stellplätzen der Anker (Werte aus werkzeuge/raeume/layout.py)', () => {
    const fs = (globalThis as unknown as { process: { getBuiltinModule(n: string): { readFileSync(p: URL, k: 'utf8'): string } } }).process.getBuiltinModule('node:fs');
    const layout = fs.readFileSync(new URL('../../../werkzeuge/raeume/layout.py', import.meta.url), 'utf8');
    const tp = layout.slice(layout.indexOf('TRAININGSPLATZ = {'));
    expect(tp).toContain(`"breite": ${TRAININGSPLATZ.breite},`);
    const mitten = Array.from({ length: STELLPLAETZE }, (_, i) => TRAININGSPLATZ.anker[`stellplatz-${i + 1}`]!);
    expect(tp).toContain(`"mitten": (${mitten.map((a) => a.x).join(', ')}), "fuss": ${mitten[0]!.y}, "stellplatz_breite": ${mitten[0]!.b},`);
    for (const a of mitten) expect([a.y, a.b]).toEqual([mitten[0]!.y, mitten[0]!.b]);
  });

  it('die gemalten Bildteile stehen dort, wo sie in situ gemalt wurden (Herkunft: bbox_buehne, Manifest: Fußpunkt)', () => {
    const herkunft = import.meta.glob<{ bbox_buehne: [number, number, number, number] }>(
      ['../src/raeume/bilder/trainingsplatz/*.herkunft.json', '../src/raeume/bilder/hof/trainingsplatz*.herkunft.json'],
      { eager: true, import: 'default' });
    const pruefe = (schluessel: string, a: { x: number; y: number; b?: number }, seitenreserve: number) => {
      const h = Object.entries(herkunft).find(([pfad]) => pfad.endsWith(`/${schluessel}.herkunft.json`))?.[1];
      expect(h, schluessel).toBeDefined();
      const [x0, y0, x1, y1] = h!.bbox_buehne;
      const { fuss } = BILDER[schluessel]!;
      expect(Math.abs(a.x - (x0 + fuss![0] * (x1 - x0) - seitenreserve)), `${schluessel} x`).toBeLessThanOrEqual(1);
      expect(Math.abs(a.y - (y0 + fuss![1] * (y1 - y0))), `${schluessel} y`).toBeLessThanOrEqual(1);
      expect(Math.abs((a.b ?? 0) - (x1 - x0)), `${schluessel} b`).toBeLessThanOrEqual(1);
    };
    for (const [k, a] of Object.entries(ANLAGEN_LAGE)) pruefe(`trainingsplatz/${k}`, a, 0);
    pruefe('trainingsplatz/trainingstafel', TRAININGSTAFEL_LAGE, 0);
  });

  it('auf der Übersicht stehen Sommer- und Winterbild zueinander wie in situ gemalt (gemeinsam verschoben und skaliert)', () => {
    // Der Platz wurde nach dem Malen vom Kontor abgerückt (Rückmeldung 2026-11-17, test/hof-ueberdeckung.test.ts);
    // beide Fassungen tragen denselben Versatz und Maßstab, damit der Winter nicht springt.
    const herkunft = import.meta.glob<{ bbox_buehne: [number, number, number, number] }>(
      '../src/raeume/bilder/hof/trainingsplatz*.herkunft.json', { eager: true, import: 'default' });
    const gemalt = (k: string) => {
      const [x0, y0, x1, y1] = Object.entries(herkunft).find(([p]) => p.endsWith(`/${k}.herkunft.json`))![1].bbox_buehne;
      const [fu, fv] = BILDER[`hof/${k}`]!.fuss!;
      return { x: x0 + fu * (x1 - x0) - 344, y: y0 + fv * (y1 - y0), b: x1 - x0 };
    };
    const [gs, gw] = [gemalt('trainingsplatz'), gemalt('trainingsplatz-winter')];
    const [s, w] = [HOF.anker['trainingsplatz']!, HOF.anker['trainingsplatz-winter']!];
    const m = s.b! / gs.b;
    expect(Math.abs(w.x - (s.x + (gw.x - gs.x) * m))).toBeLessThanOrEqual(1);
    expect(Math.abs(w.y - (s.y + (gw.y - gs.y) * m))).toBeLessThanOrEqual(1);
    expect(Math.abs(w.b! - gw.b * m)).toBeLessThanOrEqual(1);
  });

  it('zeigt nur gebaute Anlagen, je Stufe ihr Bild (Platzhalter erkennbar), und davor die Coaches', () => {
    const o = ids(demo, 'trainingsplatz');
    expect(o).toContain('anlage-praesentationsring');
    expect(o).toContain('anlage-flugparcours');
    expect(o).not.toContain('anlage-schiessstand');
    expect(o).toContain('coach-flugjockey-wendel');
    for (const a of ANLAGEN) for (const stufe of [1, 2]) {
      expect(gibtBild(gebaeudeBild(a, stufe)), `${a}-${stufe}`).toBe(true);
      expect(anlagenBild(a, stufe).ersatz, `${a}-${stufe}`).toBe(false);
    }
    const ring = szeneFuer('trainingsplatz', demo).objekte.find((x) => x.id === 'anlage-flugparcours');
    expect(ring?.art === 'bild' && ring.bild).toBe('trainingsplatz/flugparcours-2');
    expect(istPlatzhalter('trainingsplatz/trainingsplatz')).toBe(false);
  });

  it('ohne Anlage ist der Platz leer; Coaches stehen erst an ihrer gebauten Anlage, der Stallbursche bleibt im Stall', () => {
    const mitCoach = reich(stellePersonalEin(reich(start), 'flugjockey-wendel'));
    expect(ids(mitCoach, 'trainingsplatz').filter((x) => x.startsWith('anlage-') || x.startsWith('coach-'))).toEqual([]);
    expect(ids(mitCoach, 'stall')).toContain('person-flugjockey-wendel');
    const gebaut = baueAus(mitCoach, 'flugparcours');
    expect([...coachesAmPlatz(gebaut).keys()]).toEqual(['flugjockey-wendel']);
    expect(ids(gebaut, 'stall')).not.toContain('person-flugjockey-wendel');
    expect(ids(gebaut, 'stall')).toContain('person-stallbursche');
    expect(ids(gebaut, 'trainingsplatz')).toContain('coach-flugjockey-wendel');
  });
});

describe('Übersicht und Schnellnavigation', () => {
  it('der Trainingsplatz erscheint erst mit der ersten Anlage, auf der Übersicht und in der Leiste', () => {
    expect(trainingsplatz(start).sichtbar).toBe(false);
    expect(ids(start, 'hof')).not.toContain('trainingsplatz');
    expect(sichtbareNavigation(start).map((n) => n.raum)).not.toContain('trainingsplatz');
    const gebaut = baueAus(reich(start), 'schiessstand');
    expect(ids(gebaut, 'hof')).toContain('trainingsplatz');
    expect(sichtbareNavigation(gebaut).map((n) => n.raum)).toContain('trainingsplatz');
    const a = HOF.anker['trainingsplatz']!;
    expect(a.x - (a.b ?? 0) / 2).toBeGreaterThanOrEqual(0);
  });
});

describe('Übungsziele und Bautisch', () => {
  it('jedes Übungsziel übersteht den Weg durch die Adresse', () => {
    const ziele = DISZIPLINEN.flatMap(uebungsziele).flatMap((x) => [
      x, mitUebungsgegner(x, 'D4'), mitUebungsfuehrung(mitUebungsgegner(x, 'D4'), 'selbst'),
      mitUebungsklasse(x, 'flug'), mitUebungsklasse(x, 'boden'),
    ]);
    for (const z of ziele) {
      expect(uebungszielAusText(uebungszielText(z))).toEqual(z);
      expect(fensterAusText(`uebungslauf:D3:${uebungszielText(z)}`, stand0)).toEqual({ art: 'uebungslauf', drachenId: 'D3', ziel: z });
    }
    expect(uebungszielAusText('kampf-baender~D4~quatsch')).toBeNull();
    expect(fensterAusText('uebungslauf:D3:quatsch', stand0)).toBeNull();
    expect(fensterAusText('anlage:flugparcours', stand0)).toEqual({ art: 'anlage', anlage: 'flugparcours' });
    expect(fensterAusText('anlage:stall', stand0)).toBeNull();
  });

  it('die Anlagen stehen am Bautisch in der Gruppe Trainingsplatz', () => {
    for (const a of ANLAGEN) expect(BAU_GRUPPE[a]).toBe('trainingsplatz');
    expect(BAU_GRUPPE.stall).toBe('gestuet');
  });
});

describe('Trainingstafel', () => {
  it('steht immer am Weg und öffnet das Fenster „Training“', () => {
    for (const stand of [start, demo]) {
      const tafel = szeneFuer('trainingsplatz', stand).objekte.find((o) => o.id === 'trainingstafel');
      expect(tafel?.hotspot?.aktion).toEqual(expect.objectContaining({ art: 'fenster', fenster: { art: 'training' } }));
    }
  });
});
