import { describe, expect, it } from 'vitest';
import {
  gestuetsName,
  RIVALEN,
  DISZIPLINEN, JAHRESWERTUNG, KAMPFLIGA, type Spielstand, type StartErgebnis, beendeWoche, bereiteStartVor, festtageImJahr,
  jahreswertung, jahreswertungVorrechnen, setzeGenotyp, werteStartAus, wertungsRangliste, wertungsTitel,
} from '../../src/index.ts';
import { fuegeTierHinzu, leeresGestuet } from './hilfen.ts';

/** Ein erfundenes eigenes Ergebnis (für Wertungsszenarien ohne Minispiel). */
function ergebnis(veranstaltungId: string, woche: number, wert: number, drachenId = 'T1'): StartErgebnis {
  const [jahrWoche, liga, disziplin] = [veranstaltungId.split('-').slice(0, 2).join('-'), veranstaltungId.split('-')[2], veranstaltungId.split('-')[3]];
  return {
    startId: `S-${veranstaltungId}`, veranstaltungId, veranstaltung: 'Probe', liga: liga as StartErgebnis['liga'], disziplin: disziplin as StartErgebnis['disziplin'],
    festtag: jahrWoche, meisterschaft: false, fuehrung: 'personal', drachenId, woche, p: 0.5, quelleP: 'coach', ergebnis: wert,
    platz: 1, teilnehmer: 8, rangliste: [], preisgeld: 0, rufAenderung: 0, erfahrung: 0,
  };
}

describe('Jahreswertung der Gestüte (ADR 0013)', () => {
  it('Vorrechnen: ein Schritt je gewerteter Veranstaltung im Feld, die Wertung bleibt dieselbe', () => {
    const frisch = (woche: number): Spielstand => ({ ...leeresGestuet(77), woche });
    expect([...jahreswertungVorrechnen(frisch(1), 1)]).toHaveLength(0);
    const ohne = jahreswertung(frisch(12), 1);
    const schritte = [...jahreswertungVorrechnen(frisch(12), 1)].length;
    const erwartet = festtageImJahr(1).flatMap((f) => f.veranstaltungen).filter((v) => v.woche < 12 && v.modus === 'feld').length;
    expect(schritte).toBe(erwartet);
    expect(jahreswertung(frisch(12), 1)).toEqual(ohne);
  });

  it('je Liga und Disziplin eine Tabelle mit dem eigenen und den acht Rivalen-Gestüten; 5 / 3 / 2 / 1 Punkte je Veranstaltung', () => {
    const s: Spielstand = { ...leeresGestuet(4), woche: 24 };
    const w = jahreswertung(s, 1);
    expect(w).toMatchObject({ jahr: 1, gewertet: 8, ausstehend: 0 });
    expect(w.tabellen).toHaveLength(3 * DISZIPLINEN.length);
    const summe = JAHRESWERTUNG.punkte.reduce((a, b) => a + b, 0);
    for (const t of w.tabellen) {
      if (t.modus === 'liga') {
        // Kampfliga (ADR 0033): sieben Rivalen und das eigene Gestüt; jeder Rivale kämpft an jedem der sieben Spieltage.
        expect(t.rangliste).toHaveLength(KAMPFLIGA.gestuete);
        expect(t.tabelle.gewertet).toBe(7);
        for (const z of t.tabelle.zeilen) expect(z.kaempfe).toBe(z.eigen ? 0 : 7);
        expect(t.tabelle.zeilen.find((z) => z.eigen)!.rang).toBe(KAMPFLIGA.gestuete);
        continue;
      }
      expect(t.rangliste).toHaveLength(9);
      expect(t.rangliste.map((x) => x.gestuet).sort()).toEqual([s.gestuet.name, ...RIVALEN.map((r) => r.name)].sort());
      // Je Festtag zählt je Gestüt nur sein bester Platz. Die Klassen nur seltener Arten (Artklasse Lindwurm)
      // bestreiten Gastgestüte, die nicht mitzählen (ADR 0017): Zielschießen 8 Veranstaltungen, Schau aus den
      // Artklassen der drei verbreiteten Arten. Im Bodenrennen laufen Rivalen und Lindwurm-Gäste gemischt (ADR 0044):
      // Die Plätze der Gäste vergeben keine Punkte.
      const gesamt = t.rangliste.reduce((a, x) => a + x.punkte, 0);
      // Gleichstand teilt sich den Platz und dessen Punkte (ADR 0021); bei ganzen Schießpunkten kommt das vor.
      if (t.disziplin === 'rennen') {
        expect(gesamt).toBeGreaterThanOrEqual(8 * summe);
        expect(gesamt).toBeLessThanOrEqual(16 * summe);
      }
      else if (t.disziplin === 'zielschiessen') {
        expect(gesamt).toBeGreaterThanOrEqual(8 * summe);
        expect(gesamt).toBeLessThanOrEqual(8 * (summe + 3));
      } else {
        // mindestens 8 Veranstaltungen; die zusätzlichen Artklassen punkten nur, wenn kein Gastgestüt sie gewinnt
        expect(gesamt).toBeGreaterThanOrEqual(8 * summe);
        expect(gesamt).toBeLessThanOrEqual(4 * summe + 4 * 3 * summe);
      }
      // Höchstens ein Platz je Festtag und Gestüt.
      for (const x of t.rangliste) expect(x.plaetze.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(8);
      expect(t.rangliste.map((x) => x.rang)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
      const punkte = t.rangliste.map((x) => x.punkte);
      expect(punkte).toEqual([...punkte].sort((a, b) => b - a));
      // Ohne eigene Starts sammelt das eigene Gestüt nichts.
      expect(t.rangliste.find((x) => x.eigen)!.punkte).toBe(0);
    }
    // Mitten im Jahr zählen nur vergangene Festtage (Wochen 2 und 5 liegen vor Woche 7).
    expect(jahreswertung({ ...s, woche: 6 }, 1)).toMatchObject({ gewertet: 2, ausstehend: 6 });
    expect(jahreswertung({ ...s, woche: 6 }).jahr).toBe(1);
  });

  it('eigene Plätze zählen mit; die Rangliste der Wertung ist die der Veranstaltung', () => {
    let s: Spielstand = { ...leeresGestuet(5), woche: 1 };
    const r = fuegeTierHinzu(s, { art: 'wyvern', geschlecht: 'maennlich', entwicklung: 1 });
    s = r.stand;
    let d = s.drachen[r.id]!;
    for (const l of ['SPD', 'AGI', 'END']) d = { ...d, genom: setzeGenotyp(d.genom, l, ['h5', 'h5']) };
    s = { ...s, drachen: { ...s.drachen, [d.id]: d } };
    const v = festtageImJahr(1)[0]!.veranstaltungen.find((x) => x.liga === 'dorf' && x.disziplin === 'rennen')!;
    const a = bereiteStartVor(s, v.id, d.id);
    const e = werteStartAus(a.stand, a.vorbereitung.start.id, 1);
    expect(e.ergebnis.platz).toBe(1);
    expect(wertungsRangliste(e.stand, v).map((x) => [gestuetsName(x), x.ergebnis])).toEqual(e.ergebnis.rangliste.map((x) => [gestuetsName(x), x.ergebnis]));
    const w = jahreswertung({ ...e.stand, woche: 2 });
    const eigen = w.tabellen.find((t) => t.liga === 'dorf' && t.disziplin === 'rennen')!.rangliste.find((x) => x.eigen)!;
    expect(eigen).toMatchObject({ punkte: 5, plaetze: [1, 0, 0, 0], rang: 1 });
    // Der verdrängte Rivale verliert seine Punkte.
    const ohne = jahreswertung({ ...s, woche: 2 }).tabellen.find((t) => t.liga === 'dorf' && t.disziplin === 'rennen')!;
    expect(ohne.rangliste[0]!.punkte).toBe(5);
    expect(ohne.rangliste.find((x) => x.eigen)!.punkte).toBe(0);
  });

  it('ein eigener Start zählt, sobald er ausgetragen ist – schon in der Woche des Festtags (Spieltest 2, Nr. 27)', () => {
    let s: Spielstand = { ...leeresGestuet(5), woche: 1 };
    const r = fuegeTierHinzu(s, { art: 'wyvern', geschlecht: 'maennlich', entwicklung: 1 });
    s = r.stand;
    let d = s.drachen[r.id]!;
    for (const l of ['SPD', 'AGI', 'END']) d = { ...d, genom: setzeGenotyp(d.genom, l, ['h5', 'h5']) };
    s = { ...s, drachen: { ...s.drachen, [d.id]: d } };
    const f = festtageImJahr(1)[0]!;
    const v = f.veranstaltungen.find((x) => x.liga === 'dorf' && x.disziplin === 'rennen')!;
    const amFesttag: Spielstand = { ...s, woche: v.woche };
    const tabelle = (x: Spielstand) => jahreswertung(x).tabellen.find((t) => t.liga === 'dorf' && t.disziplin === 'rennen')!;
    // Vor dem Start: Der Festtag dieser Woche zählt noch nicht.
    expect(jahreswertung(amFesttag)).toMatchObject({ gewertet: 0 });
    const a = bereiteStartVor(amFesttag, v.id, d.id);
    // Genannt, aber noch nicht ausgetragen: zählt nicht.
    expect(tabelle(a.stand).rangliste.find((x) => x.eigen)!.punkte).toBe(0);
    const e = werteStartAus(a.stand, a.vorbereitung.start.id, 1);
    expect(e.ergebnis.platz).toBe(1);
    // Direkt nach dem Start, noch in derselben Woche: Sieg gezählt, der Festtag gewertet.
    expect(e.stand.woche).toBe(v.woche);
    const jetzt = jahreswertung(e.stand);
    expect(jetzt.gewertet).toBe(1);
    expect(tabelle(e.stand).rangliste.find((x) => x.eigen)).toMatchObject({ punkte: 5, plaetze: [1, 0, 0, 0], rang: 1 });
    // Nach der Woche dieselbe Wertung dieser Veranstaltung.
    const danach = tabelle({ ...e.stand, woche: v.woche + 1 });
    expect(danach.rangliste.find((x) => x.eigen)).toMatchObject({ punkte: 5, rang: 1 });
  });

  it('Ehrung in Woche 24: Brief, Preisgeld und Ruf für die drei Besten; das eigene Gestüt nur, wenn es darunter ist', () => {
    const basis: Spielstand = { ...leeresGestuet(6), woche: 23 };
    // Das eigene Gestüt hat jede Dorfschau des Jahres gewonnen.
    const siege = festtageImJahr(1).map((f) => f.veranstaltungen.find((v) => v.liga === 'dorf' && v.disziplin === 'schau')!)
      .map((v) => ergebnis(v.id, v.woche, 999));
    const geehrt: Spielstand = { ...basis, wettbewerb: { ...basis.wettbewerb, ergebnisse: siege } };
    const mit = beendeWoche(geehrt);
    const ohne = beendeWoche(basis);
    const lohn = JAHRESWERTUNG.ehrung.dorf;
    expect(mit.stand.wettbewerb.ehrungen).toEqual([{ jahr: 1, liga: 'dorf', disziplin: 'schau', rang: 1, punkte: 40, preisgeld: lohn.preisgeld[0], ruf: lohn.ruf[0] }]);
    expect(mit.stand.gestuet.geld - ohne.stand.gestuet.geld).toBe(lohn.preisgeld[0]);
    expect(mit.stand.gestuet.ruf - ohne.stand.gestuet.ruf).toBe(lohn.ruf[0]);
    const brief = mit.stand.post.find((b) => b.art === 'ehrung')!;
    expect(brief.text).toContain(wertungsTitel('dorf', 'schau'));
    expect(brief.folgen).toEqual([`${wertungsTitel('dorf', 'schau')}: ${lohn.preisgeld[0]} Gold, Ruf +${lohn.ruf[0]}`]);
    expect(mit.bericht.ereignisse.some((e) => e.art === 'wettbewerb' && /Jahreswertung/.test(e.text))).toBe(true);
    // Ohne Erfolg: Brief mit den Besten, aber kein Lohn.
    expect(ohne.stand.wettbewerb.ehrungen).toEqual([]);
    expect(ohne.stand.post.find((b) => b.art === 'ehrung')!.text).toMatch(/nicht unter den Geehrten/);
    // Nur in Woche 24.
    expect(beendeWoche({ ...geehrt, woche: 22 }).stand.wettbewerb.ehrungen).toEqual([]);
  });

  it('Ruf-Deckel: Ehrungen der Dorfliga bringen ab Ruf 25 keinen Ruf mehr, der Brief sagt es', () => {
    const basis: Spielstand = { ...leeresGestuet(6), woche: 23 };
    const siege = festtageImJahr(1).map((f) => f.veranstaltungen.find((v) => v.liga === 'dorf' && v.disziplin === 'schau')!)
      .map((v) => ergebnis(v.id, v.woche, 999));
    const bekannt: Spielstand = { ...basis, gestuet: { ...basis.gestuet, ruf: 25 }, wettbewerb: { ...basis.wettbewerb, ergebnisse: siege } };
    const r = beendeWoche(bekannt);
    expect(r.stand.wettbewerb.ehrungen).toEqual([expect.objectContaining({ liga: 'dorf', rang: 1, ruf: 0, rufGedeckelt: true })]);
    expect(r.stand.gestuet.ruf).toBe(25);
    const brief = r.stand.post.find((b) => b.art === 'ehrung')!;
    expect(brief.folgen).toEqual([expect.stringMatching(/kein Ruf mehr aus der Dorfliga$/)]);
    // Knapp darunter: Ruf bis zum Deckel.
    const knapp = beendeWoche({ ...bekannt, gestuet: { ...bekannt.gestuet, ruf: 24 } });
    expect(knapp.stand.gestuet.ruf).toBe(25);
  });
});
