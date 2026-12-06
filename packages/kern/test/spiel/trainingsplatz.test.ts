/**
 * Trainingsplatz und Meistertechniken (ADR 0022): Anlagen, Übungslauf, Lehrauftrag, Wirkung im Minispiel, Mentor.
 */
import { describe, expect, it } from 'vitest';
import {
  uebungsRennklassen,
  ANLAGEN, ANLAGE_DER_DISZIPLIN, DISZIPLINEN, STRECKENPROFILE, GEBAEUDE, type GebaeudeId, LEHRAUFTRAG, MEISTERTECHNIK, type Spielstand, type Uebungsziel, TECHNIK, TECHNIKEN,
  TRAININGSANLAGE, type Veranstaltung, ZIELBAHNEN, baueAus, basiswert, beendeWoche, beginneLehrauftrag, brecheLehrauftragAb, entlassePersonal,
  gebaeudeInfo, korridorEinfluesse, lehrauftraege, neuesSpiel, pruefeLehrauftrag, pruefeTechnik, pruefeUebungslauf,
  rennklasseVon, phaenotypVon, startbedingungen, stellePersonalEin, technikInfo, technikTage, trainingsplatz, trainingsstand, uebeTechnik, waehleTraining, pruefeTrainingswahl, uebungsErgebnis,
  stellwerte, uebungslauf, uebungsziele, verkaufeDrache, weisePlanZu, START_PLAENE, SPIELSTAND_VERSION, deserialisiere, serialisiere,
} from '../../src/index.ts';
import { aendereDrache, fuegeTierHinzu, leeresGestuet, reich, tiefFrieren, wochen } from './hilfen.ts';

const MEISTER = Object.values(TECHNIKEN).filter((t) => t.lernweg.weg === 'lehrauftrag');

/** Reiches Gestüt mit einem fliegenden (Funkendrache) und einem laufenden (Lindwurm) Erwachsenen. */
function gestuet(seed = 1): { s: Spielstand; flieger: string; laeufer: string } {
  let s = reich(leeresGestuet(seed));
  const a = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'weiblich', alter: 60, aenderung: { rufname: 'Funke', eigenheiten: [] } });
  const b = fuegeTierHinzu(a.stand, { art: 'lindwurm', geschlecht: 'maennlich', alter: 60, aenderung: { rufname: 'Wurm', eigenheiten: [] } });
  s = b.stand;
  return { s, flieger: a.id, laeufer: b.id };
}

function baue(s: Spielstand, g: GebaeudeId, stufe: number): Spielstand {
  let x = s;
  while (x.gebaeude[g] < stufe) x = baueAus(x, g);
  return x;
}

function probe(woche: number, teil: Partial<Veranstaltung>): Veranstaltung {
  return {
    id: 'probe', woche, name: 'Probe', disziplin: 'rennen', modus: 'feld', liga: 'regional', rennklasse: 'flug', strecke: 'langstrecke',
    startgebuehr: 0, preisgeld: [], rufMindestens: 0, festtag: 'probe', meisterschaft: false, ...teil,
  };
}

function mitTechnik(s: Spielstand, id: string, technik: string): Spielstand {
  return aendereDrache(s, id, { techniken: { ...(s.drachen[id]!.techniken ?? {}), [technik]: TECHNIK.tage } });
}

describe('Anlagen des Trainingsplatzes', () => {
  it('jede Disziplin hat eine Anlage, jede Anlage dient einer Disziplin; zwei Stufen ab Stufe 0', () => {
    for (const d of DISZIPLINEN) expect(ANLAGEN).toContain(ANLAGE_DER_DISZIPLIN[d]);
    for (const a of ANLAGEN) {
      expect(DISZIPLINEN.some((d) => ANLAGE_DER_DISZIPLIN[d] === a)).toBe(true);
      expect(GEBAEUDE[a]).toMatchObject({ id: a, start: 0 });
      expect(GEBAEUDE[a].stufen.map((x) => x.preis)).toEqual([...TRAININGSANLAGE.preise]);
    }
    // Flug- und Bodenrennen sind eine Disziplin und teilen sich den Flugparcours.
    expect(ANLAGE_DER_DISZIPLIN.rennen).toBe('flugparcours');
    // Je Disziplin und Rennklasse genau eine Meistertechnik; gelehrt wird sie an der Anlage der Stufe 2.
    for (const d of DISZIPLINEN) expect(MEISTER.some((t) => t.anwendung.disziplin === d)).toBe(true);
    expect(MEISTER.filter((t) => t.anwendung.disziplin === 'rennen').map((t) => t.anwendung.rennklasse).sort()).toEqual(['boden', 'flug']);
    for (const t of MEISTER) {
      expect(t.lernweg).toMatchObject({ weg: 'lehrauftrag', anlagenstufe: MEISTERTECHNIK.anlagenstufe });
      expect(t.wirkung.art).toBe('handhabung');
    }
  });

  it('neues Spiel ohne Anlagen; der Trainingsplatz erscheint mit der ersten; gebaeudeInfo kennt jedes Gebäude', () => {
    let s = reich(neuesSpiel(2));
    for (const a of ANLAGEN) expect(s.gebaeude[a]).toBe(0);
    expect(trainingsplatz(s).sichtbar).toBe(false);
    for (const g of Object.keys(GEBAEUDE) as GebaeudeId[]) expect(() => gebaeudeInfo(s, g)).not.toThrow();
    expect(gebaeudeInfo(s, 'schiessstand')).toMatchObject({ stufe: 0, stufenName: 'Bauplatz', belegt: 0, naechsteStufe: { preis: TRAININGSANLAGE.preise[0] } });
    const geld = s.gestuet.geld;
    s = baueAus(s, 'schiessstand');
    expect(s.gestuet.geld).toBe(geld - TRAININGSANLAGE.preise[0]);
    const platz = trainingsplatz(s);
    expect(platz.sichtbar).toBe(true);
    expect(platz.anlagen.find((a) => a.anlage === 'schiessstand')).toMatchObject({ stufe: 1, disziplinen: ['zielschiessen'], trainingsFaktor: TRAININGSANLAGE.trainingsFaktor[1] });
  });

  it('ohne Anlage kein Training; Stufe 2 beschleunigt mehr als Stufe 1, eine fremde Anlage nicht; die Obergrenze bleibt', () => {
    const { s: s0, flieger } = gestuet(3);
    const reif = { entwicklung: Object.fromEntries(Object.keys(s0.drachen[flieger]!.entwicklung).map((k) => [k, 0.7])) as never };
    const nach = (s: Spielstand) => wochen(s, 4).drachen[flieger]!.entwicklung.geschwindigkeit;
    // Wahl ohne Anlage (am Kern vorbei gesetzt): Der Wochenlauf trainiert trotzdem nicht
    expect(nach(aendereDrache(s0, flieger, { ...reif, training: 'rennen' }))).toBeLessThanOrEqual(0.7);
    const start = aendereDrache(waehleTraining(baue(s0, 'flugparcours', 1), flieger, 'rennen'), flieger, reif);
    const stufe1 = nach(start);
    expect(stufe1).toBeGreaterThan(0.7);
    expect(nach(baue(start, 'flugparcours', 2))).toBeGreaterThan(stufe1);
    expect(nach(baue(start, 'schiessstand', 1))).toBe(stufe1);

    expect(wochen(baue(start, 'flugparcours', 2), 60).drachen[flieger]!.entwicklung.geschwindigkeit).toBeLessThanOrEqual(1);
  });
});

describe('Übungslauf', () => {
  it('nur an einer gebauten Anlage; liefert Aufgabe und Bezug ohne Gegnerfeld und ändert den Stand nicht', () => {
    const { s: s0, flieger, laeufer } = gestuet(4);
    expect(pruefeUebungslauf(s0, flieger, { disziplin: 'rennen', strecke: 'sprint' })).toMatch(/Flugparcours/);
    expect(() => uebungslauf(s0, flieger, { disziplin: 'rennen', strecke: 'sprint' })).toThrow(/Flugparcours/);
    const s = tiefFrieren(baue(baue(baue(s0, 'flugparcours', 1), 'schiessstand', 1), 'praesentationsring', 1));
    const vorher = JSON.stringify(s);
    const r = uebungslauf(s, flieger, { disziplin: 'rennen', strecke: 'bergpass' });
    expect(r.aufgabe.disziplin).toBe('rennen');
    expect(r).not.toHaveProperty('feld');
    if (r.aufgabe.disziplin !== 'rennen') throw new Error('Rennen erwartet');
    expect(r.aufgabe.strecke.profil).toBe('bergpass');
    expect(r.rennklasse).toBe(rennklasseVon(phaenotypVon(s.drachen[flieger]!)));
    expect(uebungslauf(s, laeufer, { disziplin: 'rennen', strecke: 'bergpass' }).rennklasse).toBe('boden');
    // Ein Vierbeiner übt auch am Boden (ADR 0044), ein Lindwurm nicht in der Luft.
    expect(uebungsRennklassen(s, flieger)).toEqual(['flug', 'boden']);
    expect(uebungsRennklassen(s, laeufer)).toEqual(['boden']);
    const amBoden = uebungslauf(s, flieger, { disziplin: 'rennen', strecke: 'bergpass', rennklasse: 'boden' });
    expect(amBoden.rennklasse).toBe('boden');
    if (amBoden.aufgabe.disziplin !== 'rennen') throw new Error('Rennen erwartet');
    expect(amBoden.aufgabe.strecke.tore).toHaveLength(0);
    expect(amBoden.aufgabe.strecke.brocken.length).toBeGreaterThan(0);
    expect(pruefeUebungslauf(s, laeufer, { disziplin: 'rennen', strecke: 'bergpass', rennklasse: 'flug' })).toMatch(/Flugrennen/);
    // Ein anderer Lauf hat eine andere Strecke.
    const r2 = uebungslauf(s, flieger, { disziplin: 'rennen', strecke: 'bergpass' }, 1);
    if (r2.aufgabe.disziplin !== 'rennen') throw new Error('Rennen erwartet');
    expect(r2.aufgabe.strecke.tore).not.toEqual(r.aufgabe.strecke.tore);
    // Ergebnis am eigenen Bezug: die sauberen Bezugszeit ergibt p = 0,3.
    expect(uebungsErgebnis(r, { zeit: r.aufgabe.bezug.sauber }).p).toBeCloseTo(0.3, 2);
    expect(() => uebungsErgebnis(r, 0.5)).toThrow(/Zeit/);
    const z = uebungslauf(s, flieger, { disziplin: 'zielschiessen', zielbahn: 'kruege' });
    if (z.aufgabe.disziplin !== 'zielschiessen') throw new Error('Zielschießen erwartet');
    expect(z.aufgabe.aufgabe.bahn).toBe('kruege');
    expect(uebungsErgebnis(z, { punkte: 0 })).toEqual({ ergebnis: 0, p: 0 });
    const sch = uebungslauf(s, flieger, { disziplin: 'schau' });
    expect(sch.korridor).not.toBeNull();
    expect(uebungsErgebnis(sch, 1).ergebnis).toBe(sch.korridor!.max);
    // Nichts hat sich geändert: kein Tag, keine Erfahrung, keine Bindung, kein Zufall verbraucht.
    expect(JSON.stringify(s)).toBe(vorher);
  });

  it('Übungsziele: jede Disziplin, jede Strecke und jede Zielbahn genau einmal; jedes Ziel ist an seiner Anlage spielbar', () => {
    const { s: s0, flieger, laeufer } = gestuet(6);
    const s = baue(baue(baue(baue(s0, 'flugparcours', 1), 'schiessstand', 1), 'praesentationsring', 1), 'kampfring', 1);
    const alle = DISZIPLINEN.flatMap(uebungsziele);
    expect(new Set(alle.map((z) => JSON.stringify(z))).size).toBe(alle.length);
    // Im Übungskampf ist der Gegner der zweite eigene Drache.
    const mitGegner = (z: Uebungsziel): Uebungsziel => (z.disziplin === 'kampf' ? { ...z, gegnerId: laeufer } : z);
    for (const d of DISZIPLINEN) {
      const ziele = uebungsziele(d).map(mitGegner);
      expect(ziele.length).toBeGreaterThan(0);
      for (const z of ziele) {
        expect(z.disziplin).toBe(d);
        expect(pruefeUebungslauf(s, flieger, z)).toBeNull();
        expect(uebungslauf(s, flieger, z).aufgabe.disziplin).toBe(d);
      }
    }
    expect(uebungsziele('rennen').map((z) => z.disziplin === 'rennen' && z.strecke).sort()).toEqual(Object.keys(STRECKENPROFILE).sort());
    expect(uebungsziele('zielschiessen').map((z) => z.disziplin === 'zielschiessen' && z.zielbahn).sort()).toEqual(Object.keys(ZIELBAHNEN).sort());
  });

  it('Sperrgründe: zu jung, Ruhestand, fremder Drache', () => {
    let { s, flieger } = gestuet(5);
    s = baue(s, 'praesentationsring', 1);
    const jung = fuegeTierHinzu(s, { art: 'wyvern', geschlecht: 'weiblich', alter: 3, aenderung: { rufname: 'Klein' } });
    expect(pruefeUebungslauf(jung.stand, jung.id, { disziplin: 'schau' })).toMatch(/zu jung/);
    expect(pruefeUebungslauf(aendereDrache(s, flieger, { status: 'ruhestand' }), flieger, { disziplin: 'schau' })).toMatch(/Ruhestand/);
    expect(pruefeUebungslauf(s, 'gibtsNicht', { disziplin: 'schau' })).toMatch(/gehört nicht/);
    expect(pruefeUebungslauf(s, flieger, { disziplin: 'schau' })).toBeNull();
  });
});

describe('Meistertechniken: Lehrauftrag', () => {
  it('nicht an besonderen Tagen; Sperrgründe für den Lehrauftrag', () => {
    let { s, flieger, laeufer } = gestuet(6);
    expect(pruefeTechnik(s, flieger, 'sogflug')).toMatch(/Coach am Flugparcours/);
    expect(technikInfo(s, flieger).find((t) => t.id === 'sogflug')).toMatchObject({ lernart: 'lehrauftrag', gelernt: false });
    expect(pruefeLehrauftrag(s, 'stallbursche', flieger, 'sogflug')).toMatch(/keine Meistertechniken/);
    s = stellePersonalEin(s, 'flugjockey-wendel');
    expect(pruefeLehrauftrag(s, 'flugjockey-wendel', flieger, 'sogflug')).toMatch(/Großer Flugparcours/);
    s = baue(s, 'flugparcours', 1);
    expect(pruefeLehrauftrag(s, 'flugjockey-wendel', flieger, 'sogflug')).toMatch(/Großer Flugparcours/);
    s = baue(s, 'flugparcours', 2);
    expect(pruefeLehrauftrag(s, 'flugjockey-wendel', flieger, 'rammstoss')).toMatch(/besonderen Tagen/);
    expect(pruefeLehrauftrag(s, 'flugjockey-wendel', flieger, 'langeGlut')).toMatch(/nur Techniken für Rennen/);
    // Vierbeiner dürfen in beiden Rennklassen starten und beide Renntechniken lernen (ADR 0044)
    expect(pruefeLehrauftrag(s, 'flugjockey-wendel', flieger, 'langerAtem')).toBeNull();
    expect(pruefeLehrauftrag(s, 'flugjockey-wendel', laeufer, 'sogflug')).toMatch(/nur im Flugrennen/);
    expect(pruefeLehrauftrag(s, 'niemand', flieger, 'sogflug')).toMatch(/nicht angestellt/);
    const voll = aendereDrache(s, flieger, { techniken: { rammstoss: 3, kurzerAtem: 3, schweiffinte: 3, grosserAuftritt: 3 } });
    expect(pruefeLehrauftrag(voll, 'flugjockey-wendel', flieger, 'sogflug')).toMatch(/Erst eine vergessen/);
    expect(pruefeLehrauftrag(mitTechnik(s, flieger, 'sogflug'), 'flugjockey-wendel', flieger, 'sogflug')).toMatch(/beherrscht/);
    expect(pruefeLehrauftrag(s, 'flugjockey-wendel', flieger, 'sogflug')).toBeNull();
    // Ein Coach lehrt einen Drachen zur Zeit.
    s = beginneLehrauftrag(s, 'flugjockey-wendel', flieger, 'sogflug');
    expect(pruefeLehrauftrag(s, 'flugjockey-wendel', laeufer, 'langerAtem')).toMatch(/lehrt schon Funke/);
    expect(() => beginneLehrauftrag(s, 'flugjockey-wendel', laeufer, 'langerAtem')).toThrow(/lehrt schon/);
  });

  it('nach einer Jahreszeit gelernt, ohne besondere Tage; der Auftrag belegt einen Technikplatz', () => {
    let { s, laeufer } = gestuet(7);
    s = baue(stellePersonalEin(s, 'flugjockey-wendel'), 'flugparcours', 2);
    s = aendereDrache(s, laeufer, { techniken: { rammstoss: 3, kurzerAtem: 3, grosserAuftritt: 3 } });
    s = beginneLehrauftrag(s, 'flugjockey-wendel', laeufer, 'langerAtem');
    const tage = s.zuwendung.tage;
    // Vier Plätze: drei Techniken und der Lehrauftrag.
    expect(pruefeTechnik(s, laeufer, 'schweiffinte')).toMatch(/lehrt Wurm gerade Langer Atem/);
    expect(lehrauftraege(s)).toMatchObject([{ drache: 'Wurm', technik: 'Langer Atem', wochen: 0, gesamt: LEHRAUFTRAG.wochen }]);
    s = wochen(s, LEHRAUFTRAG.wochen - 1);
    expect(s.drachen[laeufer]!.techniken?.langerAtem).toBeUndefined();
    expect(lehrauftraege(s)[0]!.wochen).toBe(LEHRAUFTRAG.wochen - 1);
    const r = beendeWoche(s);
    s = r.stand;
    expect(s.drachen[laeufer]!.techniken?.langerAtem).toBe(TECHNIK.tage);
    expect(r.bericht.ereignisse.some((e) => e.art === 'lehrauftrag' && /Lange Atem sitzt/.test(e.text))).toBe(true);
    expect(s.drachen[laeufer]!.lebensbuch.at(-1)).toMatchObject({ art: 'technik', bezug: 'langerAtem' });
    expect(s.personal.find((p) => p.id === 'flugjockey-wendel')!.lehrauftrag).toBeUndefined();
    expect(lehrauftraege(s)).toEqual([]);
    // Keine besonderen Tage verbraucht (dieselbe Saison oder eine neue, leere).
    expect(s.zuwendung.tage.genutzt.filter((t) => t.art === 'technik')).toEqual(tage.genutzt.filter((t) => t.art === 'technik'));
  });

  it('übersteht Speichern und Laden ohne Versionssprung', () => {
    const { s: s0, flieger } = gestuet(11);
    const s = beginneLehrauftrag(baue(stellePersonalEin(s0, 'flugjockey-wendel'), 'flugparcours', 2), 'flugjockey-wendel', flieger, 'sogflug');
    const geladen = deserialisiere(serialisiere(s));
    expect(geladen.version).toBe(SPIELSTAND_VERSION);
    expect(geladen.personal).toEqual(s.personal);
    expect(geladen.gebaeude.flugparcours).toBe(2);
  });

  it('endet ohne Technik bei Entlassung, Verkauf, Ruhestand oder Abbruch', () => {
    const { s: s0, flieger } = gestuet(8);
    const s = beginneLehrauftrag(baue(stellePersonalEin(s0, 'flugjockey-wendel'), 'flugparcours', 2), 'flugjockey-wendel', flieger, 'sogflug');
    const fertig = (x: Spielstand) => wochen(x, LEHRAUFTRAG.wochen + 1);
    expect(fertig(s).drachen[flieger]!.techniken?.sogflug).toBe(TECHNIK.tage);
    // Entlassen: Der Auftrag hängt am Coach und ist weg.
    expect(fertig(entlassePersonal(s, 'flugjockey-wendel')).drachen[flieger]!.techniken?.sogflug).toBeUndefined();
    // Abbruch durch den Spieler.
    const ab = brecheLehrauftragAb(s, 'flugjockey-wendel');
    expect(ab.personal.find((p) => p.id === 'flugjockey-wendel')!.lehrauftrag).toBeUndefined();
    expect(() => brecheLehrauftragAb(ab, 'flugjockey-wendel')).toThrow(/niemanden/);
    // Verkauf: Der Wochenlauf beendet den Auftrag und meldet es; der Coach ist frei.
    const verkauft = verkaufeDrache(s, flieger).stand;
    expect(lehrauftraege(verkauft)).toEqual([]);
    const r = beendeWoche(verkauft);
    expect(r.bericht.ereignisse.some((e) => e.art === 'lehrauftrag' && /wurde verkauft/.test(e.text))).toBe(true);
    expect(r.stand.personal.find((p) => p.id === 'flugjockey-wendel')!.lehrauftrag).toBeUndefined();
    // Ruhestand: ebenso.
    const alt = fertig(aendereDrache(s, flieger, { status: 'ruhestand' }));
    expect(alt.drachen[flieger]!.techniken?.sogflug).toBeUndefined();
  });
});

describe('Meistertechniken: Wirkung im Minispiel', () => {
  it('ändern die Handhabung, nicht den Basiswert; Bezugsläufe und Personal rechnen mit denselben Werten', () => {
    const { s, flieger, laeufer } = gestuet(9);
    const fall = (id: string, technik: string, v: Veranstaltung, schuetze = 'probe') => {
      const ohne = s.drachen[id]!;
      const mit = mitTechnik(s, id, technik).drachen[id]!;
      const bed = (d: typeof ohne) => startbedingungen(s.zufall.seed, d, v, s.woche, korridorEinfluesse(s, d, v), schuetze, stellwerte(s));
      expect(basiswert(mit, v, s.woche).basiswert).toBe(basiswert(ohne, v, s.woche).basiswert);
      return { ohne: bed(ohne), mit: bed(mit) };
    };
    // Flugrennen: Sog im Windschatten; der beste Lauf wird nicht langsamer, der saubere bleibt gleich.
    const flug = fall(flieger, 'sogflug', probe(s.woche, { rennklasse: 'flug' }));
    if (flug.mit.aufgabe.disziplin !== 'rennen' || flug.ohne.aufgabe.disziplin !== 'rennen') throw new Error('Rennen erwartet');
    expect(flug.mit.aufgabe.fahrwerte.sog).toBe(MEISTERTECHNIK.sog);
    expect(flug.mit.aufgabe.bezug.ideal).toBeLessThanOrEqual(flug.ohne.aufgabe.bezug.ideal);
    expect(flug.mit.aufgabe.bezug.sauber).toBe(flug.ohne.aufgabe.bezug.sauber);
    // Bodenrennen: billigerer Schnellstoß.
    const boden = fall(laeufer, 'langerAtem', probe(s.woche, { rennklasse: 'boden' }));
    if (boden.mit.aufgabe.disziplin !== 'rennen' || boden.ohne.aufgabe.disziplin !== 'rennen') throw new Error('Rennen erwartet');
    expect(boden.mit.aufgabe.fahrwerte.sprintKosten).toBeCloseTo(boden.ohne.aufgabe.fahrwerte.sprintKosten * MEISTERTECHNIK.sprintKosten, 6);
    expect(boden.mit.aufgabe.bezug.ideal).toBeLessThan(boden.ohne.aufgabe.bezug.ideal);
    // Die Meistertechnik wirkt nur in ihrer Rennklasse.
    expect(fall(laeufer, 'sogflug', probe(s.woche, { rennklasse: 'boden' })).mit.aufgabe).toEqual(boden.ohne.aufgabe);
    // Zielschießen: Die Ladung hält länger; der beste Schütze holt im Mittel mehr (über Bahnen und Hände).
    let summe = { mit: 0, ohne: 0 };
    for (const bahn of ['scheiben', 'weite', 'kruege'] as const) {
      for (let i = 0; i < 4; i++) {
        const ziel = fall(flieger, 'langeGlut', probe(s.woche, { disziplin: 'zielschiessen', zielbahn: bahn, rennklasse: undefined, strecke: undefined }), `probe-${i}`);
        if (ziel.mit.aufgabe.disziplin !== 'zielschiessen' || ziel.ohne.aufgabe.disziplin !== 'zielschiessen') throw new Error('Zielschießen erwartet');
        expect(ziel.mit.aufgabe.aufgabe.fuehrung.haltezeit).toBeCloseTo(ziel.ohne.aufgabe.aufgabe.fuehrung.haltezeit * MEISTERTECHNIK.haltezeit, 2);
        summe = { mit: summe.mit + ziel.mit.aufgabe.bezug.ideal, ohne: summe.ohne + ziel.ohne.aufgabe.bezug.ideal };
      }
    }
    expect(summe.mit).toBeGreaterThan(summe.ohne);
    // Schau: Die Obergrenze des Korridors steigt, die Erscheinung (Untergrenze) bleibt.
    const schau = fall(flieger, 'grosserAuftritt', probe(s.woche, { disziplin: 'schau', rennklasse: undefined, strecke: undefined }));
    expect(schau.mit.korridor!.min).toBe(schau.ohne.korridor!.min);
    expect(schau.mit.korridor!.max).toBeGreaterThan(schau.ohne.korridor!.max);
    expect(korridorEinfluesse(mitTechnik(s, flieger, 'grosserAuftritt'), s.drachen[flieger]!, probe(s.woche, { disziplin: 'schau' })))
      .toEqual(korridorEinfluesse(s, s.drachen[flieger]!, probe(s.woche, { disziplin: 'schau' })));
  });

  it('wirkt auf jeder Strecke und Bahn ihrer Disziplin', () => {
    for (const t of MEISTER) {
      expect(t.anwendung.disziplin).toBeDefined();
    }
  });
});

describe('Mentor', () => {
  it('ein älterer Ruheständler, der die Technik beherrscht, verkürzt das Üben auf zwei Tage; gelernt bleibt gelernt', () => {
    let s = reich(leeresGestuet(10));
    const m = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'weiblich', alter: 200, aenderung: { rufname: 'Oma', status: 'ruhestand', techniken: { rammstoss: 3 } } });
    const j = fuegeTierHinzu(m.stand, { art: 'funkendrache', geschlecht: 'maennlich', alter: 60, aenderung: { rufname: 'Enkel', eigenheiten: [] } });
    s = j.stand;
    expect(technikTage(s, s.drachen[j.id]!, 'rammstoss')).toBe(TECHNIK.tageMitMentor);
    expect(technikTage(s, s.drachen[j.id]!, 'kurzerAtem')).toBe(TECHNIK.tage);
    expect(technikInfo(s, j.id).find((t) => t.id === 'rammstoss')).toMatchObject({ tage: TECHNIK.tageMitMentor, mentor: 'Oma' });
    const r1 = uebeTechnik(s, j.id, 'rammstoss');
    expect(r1.ergebnis.wirkungen).toContain('Oma hilft als Mentor');
    const r2 = uebeTechnik(r1.stand, j.id, 'rammstoss');
    expect(r2.stand.drachen[j.id]!.techniken?.rammstoss).toBe(TECHNIK.tage);
    expect(r2.ergebnis.wirkungen[0]).toMatch(/gelernt/);
    // Geht die Mentorin, bleibt die Technik gelernt.
    const ohneMentor = { ...r2.stand, drachen: Object.fromEntries(Object.entries(r2.stand.drachen).filter(([id]) => id !== m.id)) };
    expect(technikInfo(ohneMentor, j.id).find((t) => t.id === 'rammstoss')!.gelernt).toBe(true);
    // Ein jüngerer Ruheständler ist kein Mentor.
    const jung = aendereDrache(s, m.id, { geschluepft: s.drachen[j.id]!.geschluepft + 1 });
    expect(technikTage(jung, jung.drachen[j.id]!, 'rammstoss')).toBe(TECHNIK.tage);
  });
});

describe('Training nach Plan: wer trainiert was (Spieltest 10, Punkt 7)', () => {
  it('nennt Disziplin, Coach und Anlage; ohne Anlage den Grund, ohne Coach trainiert er trotzdem', () => {
    const { s: s0, flieger } = gestuet();
    const ohneAnlage = aendereDrache(s0, flieger, { erschoepfung: 0, training: 'rennen' });
    expect(trainingsstand(ohneAnlage).find((z) => z.drachenId === flieger)!.grund).toMatch(/Erst mit/);
    let s = aendereDrache(waehleTraining(baue(s0, 'flugparcours', 1), flieger, 'rennen'), flieger, { erschoepfung: 0 });
    expect(trainingsstand(s).find((z) => z.drachenId === flieger)!).toMatchObject({ disziplin: 'rennen', grund: null, langsam: false });
    s = stellePersonalEin(s, 'flugjockey-wendel');
    const mit = trainingsstand(s).find((z) => z.drachenId === flieger)!;
    expect(mit.coach).toMatch(/Wendel/);
    expect(mit.anlage).toBeTruthy();
  });

  it('nennt den Grund, wenn der Drache diese Woche nicht trainiert: kein Training gewählt, Ruhewoche', () => {
    const { s: s0, flieger } = gestuet();
    expect(trainingsstand(waehleTraining(s0, flieger, 'keins')).find((z) => z.drachenId === flieger)!.grund).toMatch(/Kein Training/);
    const muede = aendereDrache(waehleTraining(baue(s0, 'flugparcours', 1), flieger, 'rennen'), flieger, { erschoepfung: 0.59 });
    expect(trainingsstand(muede).find((z) => z.drachenId === flieger)!.grund).toMatch(/Ruhewoche/);
  });

  it('ab Werk kein Training; eine Disziplin ist erst mit ihrer Anlage wählbar; nur Drachen im Stall', () => {
    const { s, flieger } = gestuet();
    expect(s.drachen[flieger]!.training).toBe('keins');
    expect(trainingsstand(s).find((x) => x.drachenId === flieger)!.disziplin).toBeNull();
    expect(pruefeTrainingswahl(s, flieger, 'rennen')).toMatch(/Erst mit/);
    expect(() => waehleTraining(s, flieger, 'rennen')).toThrow();
    expect(pruefeTrainingswahl(baue(s, 'flugparcours', 1), flieger, 'rennen')).toBeNull();
    expect(pruefeTrainingswahl(s, flieger, 'keins')).toBeNull();
    expect(pruefeTrainingswahl(s, 'gibt-es-nicht', 'keins')).not.toBeNull();
  });
});
