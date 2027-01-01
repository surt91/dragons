/**
 * Zielschießen als dritte Disziplin (ADR 0018): Kalender, Basiswert, Gegnerfeld, Auswertung, Techniken, Personal und
 * die Abfrage fürs Minispiel. Regeln über mehrere Seeds, keine Einzelergebnisse.
 */
import { describe, expect, it } from 'vitest';
import {
  RIVALEN,
  DISZIPLINEN, WERTUNG, alsLeistung, pAusErgebnis, schiessstand, zielscheiben, LIGA_REIHENFOLGE, NPC_ARTWERTE, NPC_FELD, SPIEL_ARTEN, TECHNIK, TECHNIKEN, ZIELBAHN_REIHENFOLGE,
  SCHIESSSTAND_BREITE, ZIELBAHNEN, ZIELSCHIESSEN, type Spielstand, type Veranstaltung, type Zielwerte, basiswert, bereiteStartVor, besterCoach,
  festtageImJahr, gegnerfeld, kalender, pruefeStart, sichtbareInfo, stellePersonalEin, technikInfo,
  veranstaltungFuer, werteStartAus, zielwerteVon, zielGewichte, zielfuehrung, zielschiessAufgabe, zielwert, zielwind, WINDSTILL, zieleAufstellen,
} from '../../src/index.ts';
import { PROBEN_KULISSEN, mindestRingDerProbe, titelName } from '../../src/index.ts';
import { OHNE_GRAD, aendereDrache, fuegeTierHinzu, leeresGestuet, reich } from './hilfen.ts';

const jahr = [1, 2].flatMap((j) => festtageImJahr(j));
const ziel = (liga: Veranstaltung['liga'] = 'dorf', f = jahr[0]!): Veranstaltung =>
  f.veranstaltungen.find((v) => v.liga === liga && v.disziplin === 'zielschiessen')!;

/** Gestüt in der Woche eines Festtags mit einem erwachsenen Tier jeder spielbaren Art. */
function stall(seed = 1, f = jahr[0]!): { s: Spielstand; ids: string[] } {
  let s: Spielstand = { ...reich(leeresGestuet(seed)), woche: f.woche, gestuet: { ...leeresGestuet(seed).gestuet, geld: 5000, ruf: 100 } };
  const ids: string[] = [];
  for (const art of SPIEL_ARTEN) {
    const r = fuegeTierHinzu(s, { art, geschlecht: 'maennlich', alter: 60 });
    s = r.stand;
    ids.push(r.id);
  }
  return { s, ids };
}

describe('Zielschießen: Kalender und Klassen (ADR 0018)', () => {
  it('je Festtag und Liga ein Zielschießen auf der Zielbahn des Festtags; die Bahn wechselt von Festtag zu Festtag', () => {
    for (const f of jahr) {
      for (const liga of LIGA_REIHENFOLGE) {
        const alle = f.veranstaltungen.filter((v) => v.liga === liga && v.disziplin === 'zielschiessen');
        expect(alle).toHaveLength(1);
        expect(alle[0]!.zielbahn).toBe(f.zielbahn);
        expect(alle[0]!.rennklasse ?? null).toBeNull();
        expect(alle[0]!.name).toContain(alle[0]!.meisterschaft ? 'Meisterschaft' : ZIELBAHNEN[f.zielbahn].name);
      }
    }
    const eins = festtageImJahr(1);
    for (let i = 1; i < eins.length; i++) expect(eins[i]!.zielbahn).not.toBe(eins[i - 1]!.zielbahn);
    expect(new Set(jahr.map((f) => f.zielbahn))).toEqual(new Set(ZIELBAHN_REIHENFOLGE));
  });

  it('Strecke und Zielbahn sind nicht fest gepaart: über zwei Jahre kommt jede Strecke mit jeder Zielbahn vor', () => {
    const paare = new Set(jahr.map((f) => `${f.strecke}/${f.zielbahn}`));
    const strecken = new Set(jahr.map((f) => f.strecke));
    expect(paare.size).toBe(strecken.size * ZIELBAHN_REIHENFOLGE.length);
    const paareEins = new Set(festtageImJahr(1).map((f) => `${f.strecke}/${f.zielbahn}`));
    expect(paareEins.size).toBeGreaterThan(strecken.size);
  });

  it('jede spielbare Art kann starten, auch der Lindwurm; es gibt keine Klassen', () => {
    for (let seed = 1; seed <= 4; seed++) {
      const { s, ids } = stall(seed);
      const f = jahr[0]!;
      for (const id of ids) {
        expect(pruefeStart(s, ziel('dorf', f).id, id)).toBeNull();
        expect(veranstaltungFuer(s, f.id, 'dorf', 'zielschiessen', id)?.id).toBe(ziel('dorf', f).id);
      }
    }
  });
});

describe('Zielschießen: Wertung', () => {
  it('Basiswert aus den Zielwerten nach den Gewichten der Bahn (zur Auskunft; gewertet wird direkt, ADR 0021)', () => {
    const { s, ids } = stall(3);
    for (const f of jahr.slice(0, 3)) {
      const v = ziel('dorf', f);
      for (const id of ids) {
        const d = s.drachen[id]!;
        const b = basiswert(d, v, f.woche);
        expect(Object.keys(b.werte).sort()).toEqual(['ausdauer', 'gelassenheit', 'odemKraft', 'odemReichweite', 'praezision', 'wendigkeit']);
        expect(b.basiswert).toBeCloseTo(zielwert(b.werte as Zielwerte, f.zielbahn) * b.tagesform * b.erfahrung, 0);
      }
      const g = zielGewichte(v);
      expect(Object.values(g).reduce((a, x) => a + x, 0)).toBeCloseTo(1, 6);
    }
    expect(WERTUNG.zielschiessen).toMatchObject({ art: 'direkt', einheit: 'punkte', richtung: 1, stellen: 0 });
  });

  it('keine Art ist krass bevorzugt: jede Bahn hat einen anderen Besten, der Abstand bleibt weit unter dem im Flugrennen', () => {
    const besteJeBahn = ZIELBAHN_REIHENFOLGE.map((b) => [...SPIEL_ARTEN].sort((x, y) => zielwert(NPC_ARTWERTE[y], b) - zielwert(NPC_ARTWERTE[x], b))[0]);
    expect(new Set(besteJeBahn).size).toBeGreaterThan(1);
    for (const b of ZIELBAHN_REIHENFOLGE) {
      const werte = SPIEL_ARTEN.map((a) => zielwert(NPC_ARTWERTE[a], b));
      expect(Math.max(...werte) / Math.min(...werte)).toBeLessThan(1.6);
    }
  });

  it('Gegnerfeld: Rivalen (keine Gäste), Arten nach Liga, nie Lindwürmer; ganze Punkte, die Höchstzahl fast nie', () => {
    let alle = 0;
    let volle = 0;
    for (let seed = 1; seed <= 6; seed++) {
      for (const f of jahr) {
        for (const liga of LIGA_REIHENFOLGE) {
          const v = ziel(liga, f);
          const feld = gegnerfeld(seed, v, OHNE_GRAD);
          expect(feld).toHaveLength(7);
          for (const g of feld) {
            expect(RIVALEN.map((r) => r.name)).toContain(g.gestuet);
            expect(g.gast).toBe(false);
            expect(g.art).not.toBe('lindwurm');
            expect(g.korridor).toBeNull();
            expect(Number.isInteger(g.ergebnis)).toBe(true);
            expect(g.ergebnis).toBeGreaterThanOrEqual(0);
            expect(g.ergebnis).toBeLessThanOrEqual(schiessstand.hoechstpunkte({ ziele: zielscheiben(seed, v) }));
            alle++;
            if (g.ergebnis === schiessstand.hoechstpunkte({ ziele: zielscheiben(seed, v) })) volle++;
          }
        }
      }
    }
    // Höhere Ligen sind stärker.
    const mittel = (liga: Veranstaltung['liga']) => {
      const b = [1, 2, 3, 4].flatMap((seed) => jahr.flatMap((f) => gegnerfeld(seed, ziel(liga, f), OHNE_GRAD).map((g) => g.basiswert)));
      return b.reduce((a, x) => a + x, 0) / b.length;
    };
    expect(mittel('regional')).toBeGreaterThan(mittel('dorf'));
    expect(mittel('koeniglich')).toBeGreaterThan(mittel('regional'));
    expect(NPC_FELD.dorf.zielArten.lindwurm).toBe(0);
    // Auch Spitzengegner lassen Punkte liegen: Die Höchstpunktzahl bleibt dem Spieler vorbehalten.
    expect(volle / alle).toBeLessThan(0.02);
  });

  it('die Punkte aus dem Minispiel sind die Wertung; der Kern prüft sie und misst die Führung am Bezug des Drachen', () => {
    const { s, ids } = stall(5);
    const v = ziel('dorf');
    const n = bereiteStartVor(s, v.id, ids[2]!);
    const a = n.vorbereitung.aufgabe;
    if (a.disziplin !== 'zielschiessen') throw new Error('kein Zielschießen');
    const hoechst = schiessstand.hoechstpunkte(a.aufgabe);
    expect(a.bezug.ideal).toBeLessThanOrEqual(hoechst);
    expect(a.bezug.sauber).toBeLessThan(a.bezug.ideal);
    const id = n.vorbereitung.start.id;
    const r = werteStartAus(n.stand, id, { punkte: 17 });
    expect(r.ergebnis).toMatchObject({ ergebnis: 17, quelleP: 'spieler' });
    expect(r.ergebnis.p).toBeCloseTo(pAusErgebnis('zielschiessen', alsLeistung('zielschiessen', a.bezug), 17), 9);
    // Mehr ist besser: Die Rangliste fällt, der Platz zählt die besseren.
    const e = r.ergebnis;
    for (let k = 1; k < e.rangliste.length; k++) expect(e.rangliste[k]!.ergebnis).toBeLessThanOrEqual(e.rangliste[k - 1]!.ergebnis);
    expect(e.platz).toBe(1 + e.rangliste.filter((x) => x.ergebnis > 17).length);
    // Personal: zwischen den Bezugsschützen, in ganzen Punkten.
    expect(werteStartAus(n.stand, id, 1).ergebnis.ergebnis).toBe(a.bezug.ideal);
    expect(werteStartAus(n.stand, id, 0).ergebnis.ergebnis).toBe(0);
    expect(() => werteStartAus(n.stand, id, { punkte: 2.5 })).toThrow(/ganze Zahl/);
    expect(() => werteStartAus(n.stand, id, { punkte: hoechst + 1 })).toThrow(/Mehr Punkte/);
    expect(() => werteStartAus(n.stand, id, { zeit: 30 })).toThrow(/Punkte/);
  });

  it('Auswertung: Erfahrung im Zielschießen, Urkunde und Titel tragen den Namen der Disziplin', () => {
    for (let seed = 1; seed <= 3; seed++) {
      const { s: s0, ids } = stall(seed);
      // Ein klar überlegener Drache gewinnt: volle Entwicklung, viel Erfahrung.
      const id = ids[2]!;
      const voll = Object.fromEntries(Object.keys(s0.drachen[id]!.entwicklung).map((k) => [k, 1])) as Spielstand['drachen'][string]['entwicklung'];
      let s = aendereDrache(s0, id, { entwicklung: voll, erfahrung: { schau: 0, rennen: 0, zielschiessen: 100, kampf: 0 }, bindung: 90 });
      let siege = 0;
      for (const f of jahr.slice(0, 4)) {
        s = { ...s, woche: f.woche };
        const n = bereiteStartVor(s, ziel('dorf', f).id, id, { fuehrung: 'selbst' });
        const r = werteStartAus(n.stand, n.vorbereitung.start.id, 1);
        expect(r.ergebnis.disziplin).toBe('zielschiessen');
        expect(r.ergebnis.erfahrung).toBeGreaterThanOrEqual(0);
        s = r.stand;
        if (r.ergebnis.platz === 1) {
          siege++;
          const urkunde = s.post.findLast((b) => b.art === 'urkunde')!;
          expect(urkunde.text).toMatch(/gewinnt das Dorfschießen/);
          expect(urkunde.ton).toBe('amtlich');
        }
      }
      expect(siege).toBeGreaterThanOrEqual(3);
      // Gewöhnliche Siege machen keinen Champion (drei Meisterschaften)
      expect(s.drachen[id]!.titel.map(titelName)).not.toContain('Champion');
      expect(sichtbareInfo(s, id).erfahrung.zielschiessen).toBe(100);
    }
  });
});

describe('Zielschießen: Personal, Techniken, Training', () => {
  it('der Schießmeister führt Starts im Zielschießen, nicht in Schau oder Rennen', () => {
    const { s } = stall(2);
    const t = stellePersonalEin(s, 'schiessmeister-konrad');
    expect(besterCoach(t, 'zielschiessen')?.id).toBe('schiessmeister-konrad');
    expect(besterCoach(t, 'rennen')?.id).not.toBe('schiessmeister-konrad');
  });

  it('im Zielschießen gibt es nur noch die Meistertechnik Lange Glut (ADR 0037)', () => {
    const { s, ids } = stall(4);
    const id = ids[1]!;
    const techniken = technikInfo(s, id).filter((t) => t.disziplin === 'zielschiessen');
    expect(techniken.map((t) => [t.id, t.lernart])).toEqual([['langeGlut', 'lehrauftrag']]);
  });

  it('jede Disziplin hat ein Training und einen Coach unter den Kandidaten', async () => {
    const { TRAINING, PERSONAL_KANDIDATEN } = await import('../../src/index.ts');
    for (const d of DISZIPLINEN) {
      expect(TRAINING[d]).toBeDefined();
      expect(PERSONAL_KANDIDATEN.some((k) => k.rolle === 'coach' && k.disziplin === d)).toBe(true);
    }
  });
});

describe('Zielschießen: Abfrage fürs Minispiel', () => {
  const werte = (x: number): Zielwerte => ({ praezision: x, odemReichweite: x, odemKraft: x, wendigkeit: x, ausdauer: x, gelassenheit: x });

  it('bessere Werte machen das Zielen leichter: ruhiger, schneller geladen, länger gehalten, weiter, weniger Abdrift', () => {
    const schwach = zielfuehrung(werte(20));
    const stark = zielfuehrung(werte(80));
    expect(stark.zittern).toBeLessThan(schwach.zittern);
    expect(stark.zitterTempo).toBeLessThan(schwach.zitterTempo);
    expect(stark.aufladezeit).toBeLessThan(schwach.aufladezeit);
    expect(stark.haltezeit).toBeGreaterThan(schwach.haltezeit);
    expect(stark.reichweite).toBeGreaterThan(schwach.reichweite);
    expect(stark.schwenkzeit).toBeLessThan(schwach.schwenkzeit);
    expect(stark.abdrift).toBeLessThan(schwach.abdrift);
    // Die Präzision beruhigt das Fadenkreuz mehr als die Gelassenheit.
    expect(zielfuehrung({ ...werte(50), praezision: 90 }).zittern).toBeLessThan(zielfuehrung({ ...werte(50), gelassenheit: 90 }).zittern);
  });

  it('Ziele und Wind sind fest je Spiel und Veranstaltung, für alle Starter gleich; der Wind folgt der Jahreszeit', () => {
    for (let seed = 1; seed <= 4; seed++) {
      for (const f of jahr) {
        const { s: s0, ids } = stall(seed, f);
        const v = ziel('dorf', f);
        const n1 = bereiteStartVor(s0, v.id, ids[0]!);
        const n2 = bereiteStartVor(n1.stand, v.id, ids[2]!);
        const a = zielschiessAufgabe(n2.stand, n1.vorbereitung.start.id);
        const b = zielschiessAufgabe(n2.stand, n2.vorbereitung.start.id);
        expect(b.ziele).toEqual(a.ziele);
        expect(b.wind).toEqual(a.wind);
        expect(a.bahn).toBe(f.zielbahn);
        expect(a.ziele).toHaveLength(v.meisterschaft ? 7 : ZIELBAHNEN[f.zielbahn].ziele);
        // Die Aufgabe ist die der Startvorbereitung.
        const vb = n1.vorbereitung.aufgabe;
        expect(vb.disziplin === 'zielschiessen' ? vb.aufgabe : null).toEqual(a);
        const [min, max] = ZIELSCHIESSEN.wind[kalender(f.woche).jahreszeit];
        expect(a.wind.staerke).toBeGreaterThanOrEqual(min);
        expect(a.wind.staerke).toBeLessThanOrEqual(max);
        expect(zielwind(seed, v)).toEqual(a.wind);
        for (const z of a.ziele) {
          const bDef = ZIELBAHNEN[z.bahn ?? f.zielbahn];
          if (v.meisterschaft && z.bahn === 'scheiben') continue;
          expect(z.entfernung).toBeGreaterThanOrEqual(bDef.entfernung[0]);
          expect(z.entfernung).toBeLessThanOrEqual(bDef.entfernung[1]);
        }
      }
    }
    const { s: s0, ids } = stall(1);
    const rennen = jahr[0]!.veranstaltungen.find((v) => v.disziplin === 'rennen' && v.liga === 'dorf' && pruefeStart(s0, v.id, ids[1]!) === null)!;
    const n = bereiteStartVor(s0, rennen.id, ids[1]!);
    expect(() => zielschiessAufgabe(n.stand, n.vorbereitung.start.id)).toThrow();
    expect(() => zielschiessAufgabe(s0, 'S999')).toThrow();
  });
});

describe('Zielschießen: stehende Ziele (Ranken-Probe, C6)', () => {
  const werte: Zielwerte = { praezision: 50, gelassenheit: 50, odemKraft: 50, odemReichweite: 50, wendigkeit: 50, ausdauer: 50 };
  it('stehend: von links nach rechts aufgereiht, alle stehen die ganze Zeit, keine zwei überdecken sich', () => {
    for (let seed = 1; seed <= 40; seed++) for (const stellung of ['haengend', 'liegend'] as const) {
      const v = { id: `ranken-${seed}`, zielbahn: 'weite' as const, woche: 1 + (seed % 24) };
      const roh = zielscheiben(seed, v).slice(0, 3);
      const ziele = zieleAufstellen(roh, stellung);
      // alle im selben Bogen: gleiche Entfernung und Größe, verschiedene Höhen
      expect(new Set(ziele.map((z) => z.entfernung)).size).toBe(1);
      expect(new Set(ziele.map((z) => z.staender)).size).toBe(ziele.length);
      for (let i = 1; i < ziele.length; i++) expect(ziele[i]!.seite).toBeGreaterThan(ziele[i - 1]!.seite);
      const stand = schiessstand.erzeugeStand({ bahn: 'weite', aufstellung: 'stehend', ziele, wind: zielwind(seed, v), fuehrung: zielfuehrung(werte) }, seed);
      for (let i = 0; i < stand.lagen.length; i++) {
        for (let j = i + 1; j < stand.lagen.length; j++) {
          const a = stand.lagen[i]!, b = stand.lagen[j]!;
          expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(a.r + b.r);
        }
      }
      let z = schiessstand.startZustand(stand);
      const schuetze = schiessstand.erzeugeSchuetze('gut', stand, seed);
      while (z.phase !== 'fertig') {
        expect(schiessstand.aufgestellt(stand, z)).toEqual(stand.lagen.map((_, ziel) => ({ ziel, hoehe: 1 })));
        z = schiessstand.schritt(stand, z, schuetze(z));
      }
      // so viele Schüsse wie Ziele, kein Ziel zweimal getroffen, die Zeit läuft für alle zusammen
      expect(z.schuesse).toHaveLength(3);
      const treffer = z.schuesse.filter((x) => x.art === 'treffer').map((x) => x.ziel);
      expect(new Set(treffer).size).toBe(treffer.length);
      expect(z.t).toBeLessThanOrEqual(schiessstand.gesamtzeit(stand) + 1e-9);
    }
  });
  it('stehend: freie Wahl – gewertet wird die getroffene Ranke, sie fällt dann als Ziel weg; ohne Schuss endet alles mit der Zeit', () => {
    const v = { id: 'ranken-frei', zielbahn: 'weite' as const, woche: 5 };
    const ziele = zieleAufstellen(zielscheiben(7, v).slice(0, 3), 'haengend');
    const stand = schiessstand.erzeugeStand({ bahn: 'weite', aufstellung: 'stehend', ziele, wind: WINDSTILL, fuehrung: zielfuehrung(werte) }, 7);
    // ein Schütze, der rechts anfängt: zielt auf die letzte offene Ranke
    const vonRechts = (z: schiessstand.Zustand): schiessstand.Eingabe => {
      const offen = schiessstand.offeneZiele(stand, z);
      const l = stand.lagen[offen.at(-1) ?? 0]!;
      const bereit = z.phase === 'laden' ? z.vollSeit === null : z.phase === 'zielen' && !z.gesperrt;
      return { zeigerX: l.x, zeigerY: l.y, dx: 0, dy: 0, fein: false, laden: bereit };
    };
    let z = schiessstand.startZustand(stand);
    while (z.phase !== 'fertig') z = schiessstand.schritt(stand, z, vonRechts(z));
    expect(z.schuesse.map((x) => x.ziel)).toEqual([2, 1, 0]);
    expect(z.schuesse.every((x) => x.art === 'treffer')).toBe(true);
    // ohne Schuss: am Ende der ganzen Zeit verfallen alle Schüsse
    let leer = schiessstand.startZustand(stand);
    while (leer.phase !== 'fertig') leer = schiessstand.schritt(stand, leer, schiessstand.KEINE_EINGABE);
    expect(leer.schuesse.map((x) => x.art)).toEqual(['zeit', 'zeit', 'zeit']);
    expect(leer.t).toBeCloseTo(schiessstand.gesamtzeit(stand), 1);
  });
  it('stehend mit Mindest-Ring und Versuchen (ADR 0045): ein zu schwacher Treffer lässt das Ziel stehen, die Schüsse sind begrenzt', () => {
    const v = { id: 'ranken-ring', zielbahn: 'weite' as const, woche: 5 };
    const ziele = zieleAufstellen(zielscheiben(7, v).slice(0, 3), 'haengend');
    const stand = schiessstand.erzeugeStand({ bahn: 'weite', aufstellung: 'stehend', ziele, wind: WINDSTILL, fuehrung: zielfuehrung(werte), schuesse: 4, mindestRing: 11 }, 7);
    expect(schiessstand.schussZahl(stand.aufgabe)).toBe(4);
    expect(schiessstand.gesamtzeit(stand)).toBeGreaterThan(schiessstand.zeitFuer(stand, 0) + 2 * schiessstand.zeitFuer(stand, 1));
    // Mindest-Ring 11: kein Treffer reicht, alle vier Schüsse gehen hinaus, kein Ziel fällt
    const z = schiessstand.simuliere(stand, schiessstand.erzeugeSchuetze('ideal', stand));
    expect(z.schuesse).toHaveLength(4);
    expect(z.schuesse.some((x) => schiessstand.zuSchwach(stand.aufgabe, x))).toBe(true);
    expect(schiessstand.gefalleneZiele(stand, z)).toBe(0);
    expect(schiessstand.uebrigeSchuesse(stand, z)).toBe(0);
    // Mindest-Ring 1: der beste Schütze braucht genau drei Schüsse, einer bleibt übrig
    const leicht = schiessstand.erzeugeStand({ ...stand.aufgabe, mindestRing: 1 }, 7);
    const zl = schiessstand.simuliere(leicht, schiessstand.erzeugeSchuetze('ideal', leicht));
    expect(schiessstand.gefalleneZiele(leicht, zl)).toBe(3);
    expect(schiessstand.uebrigeSchuesse(leicht, zl)).toBe(1);
    // ohne Schuss verfallen alle vier mit der Zeit
    let leer = schiessstand.startZustand(stand);
    while (leer.phase !== 'fertig') leer = schiessstand.schritt(stand, leer, schiessstand.KEINE_EINGABE);
    expect(leer.schuesse.map((x) => x.art)).toEqual(['zeit', 'zeit', 'zeit', 'zeit']);
  });
  it('Proben „alle Ziele“ (ADR 0045, Ranken und Firn): „mittel“ besteht bei gleich starkem Drachen etwa 55–75 %, „gut“ deutlich öfter, „schwach“ selten', () => {
    const quote = (k: 'ranken' | 'laterne' | 'firn', art: 'gut' | 'mittel' | 'schwach', S: number) => {
      const { stellung, wertung } = PROBEN_KULISSEN[k].aufgabe;
      const w = { praezision: S, odemReichweite: S, odemKraft: S, wendigkeit: S, ausdauer: S, gelassenheit: S };
      let ok = 0;
      for (let seed = 1; seed <= 40; seed++) {
        const ziele = zieleAufstellen(zielscheiben(seed, { id: `m-${seed}`, zielbahn: 'weite' }).slice(0, 3), stellung);
        const stand = schiessstand.erzeugeStand({
          bahn: 'weite', aufstellung: 'stehend', ziele, wind: WINDSTILL, fuehrung: zielfuehrung(w),
          schuesse: wertung.schuesse, mindestRing: mindestRingDerProbe(S, wertung.ringZuschlag),
        }, seed);
        if (schiessstand.gefalleneZiele(stand, schiessstand.simuliere(stand, schiessstand.erzeugeSchuetze(art, stand, seed))) === 3) ok++;
      }
      return ok / 40;
    };
    for (const k of ['ranken', 'firn'] as const) {
      for (const S of [25, 40, 55]) {
        const mittel = quote(k, 'mittel', S);
        expect(mittel, `${k} S ${S}`).toBeGreaterThanOrEqual(0.55);
        expect(mittel, `${k} S ${S}`).toBeLessThanOrEqual(0.75);
        expect(quote(k, 'gut', S), `${k} S ${S}`).toBeGreaterThanOrEqual(mittel + 0.15);
        expect(quote(k, 'schwach', S), `${k} S ${S}`).toBeLessThanOrEqual(0.25);
      }
    }
  });
});

describe('Große Scheibe im Finalduell der Meisterschaft', () => {
  const finale = (): schiessstand.Stand => {
    const scheibe = schiessstand.meisterScheibe();
    const ziele = [{ entfernung: 0.2, seite: 0.3, groesse: 1, bahn: 'scheiben' as const }, scheibe, scheibe];
    const werte: Zielwerte = { praezision: 50, gelassenheit: 50, odemKraft: 50, odemReichweite: 50, wendigkeit: 50, ausdauer: 50 };
    return schiessstand.erzeugeStand({ bahn: 'scheiben', aufstellung: 'nacheinander', ziele, wind: WINDSTILL, fuehrung: zielfuehrung(werte) }, 1);
  };

  it('steht mittig zwischen dem eigenen Drachen und dem gespiegelten Gegner', () => {
    const s = finale();
    expect(s.lagen[1]!.x).toBeCloseTo(SCHIESSSTAND_BREITE / 2, 6);
  });

  it('klappt zwischen zwei Schüssen auf dieselbe Scheibe nicht weg, eine andere Scheibe schon', () => {
    const s = finale();
    const z0 = schiessstand.startZustand(s);
    const schwenk = (ziel: number, t: number) => schiessstand.aufgestellt(s, { ...z0, ziel, phase: 'schwenk', phaseSeit: 0, t });
    // Ziel 1 → 2: dieselbe große Scheibe, zu jeder Zeit des Schwenks voll aufgestellt
    for (const t of [0, 0.05, 0.2, 0.5]) expect(schwenk(2, t)).toEqual([{ ziel: 2, hoehe: 1 }]);
    // Ziel 0 → 1: eine andere Scheibe, die alte klappt zuerst weg
    expect(schwenk(1, 0.01)[0]!.ziel).toBe(0);
    expect(schwenk(1, 0.01)[0]!.hoehe).toBeLessThan(1);
  });
});
