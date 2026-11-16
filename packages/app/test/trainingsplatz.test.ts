/**
 * Trainingsplatz in der App (ADR 0022): Raum, Übersicht, Stall, Schnellnavigation, Übungsziele und der Vorführstand.
 */
import { describe, expect, it } from 'vitest';
import {
  ANLAGEN, DISZIPLINEN, MEISTERTECHNIK, TECHNIK, TECHNIKEN, type Spielstand, baueAus, gebaeudeStufe, lehrauftraege, neuesSpiel,
  stallDrachen, stellePersonalEin, trainingsplatz, uebungslauf,
} from '@drachen/kern';
import { DEMOS } from '../src/lib/demo.ts';
import { fensterAusText } from '../src/lib/fenster.ts';
import { BAU_GRUPPE, gebaeudeBild, uebungsziele, uebungszielAusText, uebungszielText } from '../src/lib/trainingsplatz.ts';
import { gibtBild, istPlatzhalter } from '../src/raeume/bilder.ts';
import { STELLPLAETZE, STELLPLATZ_DER_ANLAGE, TRAININGSPLATZ } from '../src/raeume/daten/trainingsplatz.ts';
import { HOF } from '../src/raeume/daten/hof.ts';
import { sichtbareNavigation, szeneFuer } from '../src/raeume/index.ts';
import { coachesAmPlatz } from '../src/raeume/trainingsplatz.ts';

const reich = (s: Spielstand): Spielstand => ({ ...s, gestuet: { ...s.gestuet, geld: 99999 } });
const demo = DEMOS.trainingsplatz().stand;
const start = neuesSpiel(7);
const ids = (stand: Spielstand, raum: Parameters<typeof szeneFuer>[0]) => szeneFuer(raum, stand).objekte.map((o) => o.id);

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
  it('jede Anlage hat einen eigenen Stellplatz; einer bleibt frei für den Kampfring', () => {
    const plaetze = ANLAGEN.map((a) => STELLPLATZ_DER_ANLAGE[a]);
    expect(new Set(plaetze).size).toBe(plaetze.length);
    for (const n of plaetze) expect(n >= 1 && n <= STELLPLAETZE).toBe(true);
    expect(STELLPLAETZE - plaetze.length).toBeGreaterThanOrEqual(1);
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

  it('zeigt nur gebaute Anlagen, je Stufe ihr Bild (Platzhalter erkennbar), und davor die Coaches', () => {
    const o = ids(demo, 'trainingsplatz');
    expect(o).toContain('anlage-praesentationsring');
    expect(o).toContain('anlage-flugparcours');
    expect(o).not.toContain('anlage-schiessstand');
    expect(o).toContain('coach-flugjockey-wendel');
    for (const a of ANLAGEN) for (const stufe of [1, 2]) expect(gibtBild(gebaeudeBild(a, stufe)), `${a}-${stufe}`).toBe(true);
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
    for (const z of DISZIPLINEN.flatMap(uebungsziele)) {
      expect(uebungszielAusText(uebungszielText(z))).toEqual(z);
      expect(fensterAusText(`uebungslauf:D3:${uebungszielText(z)}`)).toEqual({ art: 'uebungslauf', drachenId: 'D3', ziel: z });
    }
    expect(fensterAusText('uebungslauf:D3:quatsch')).toBeNull();
    expect(fensterAusText('anlage:flugparcours')).toEqual({ art: 'anlage', anlage: 'flugparcours' });
    expect(fensterAusText('anlage:stall')).toBeNull();
  });

  it('die Anlagen stehen am Bautisch in der Gruppe Trainingsplatz', () => {
    for (const a of ANLAGEN) expect(BAU_GRUPPE[a]).toBe('trainingsplatz');
    expect(BAU_GRUPPE.stall).toBe('gestuet');
  });
});
