/**
 * Kampf (wettbewerbe.md, Kampf): Tafel der Auflösung, Ansage und Finte, Nachspielen, Bezugspiloten, Werte, Ringregeln,
 * Paarung und Rangliste, Blessur, Techniken und Übungskampf.
 */
import { describe, expect, it } from 'vitest';
import {
  AUFLOESUNG, BLESSUR, KAMPF, KAMPF_HOECHSTWERTUNG, KAMPF_KO, KAMPF_PUNKTE, KOMMANDO, KOMMANDOS, type Kampfaufgabe, type Kommando, NPC_FELD, RINGREGELN,
  type Spielstand, Spielfehler, TECHNIKEN, TECHNIK, anschlagbrett, baueAus, beendeWoche, bereiteStartVor, blessurChance, blickMitAuge,
  einsatzGrund, festtageImJahr, gegnerfeld, kampf, kampfVerlauf, kampfwertung, kampfgegnerIndex, pruefeSchwerpunktZiel,
  pruefeStart, pruefeTechnik, pruefeUebungslauf, uebungsgegner, schonungsGrund, startaussicht, startvorbereitung, technikWirkung, uebungsErgebnis,
  uebungslauf, werteStartAus, festtag, veranstaltung, EINER_JE_GESTUET_TEXT, probeKampfaufgabe, NPC_ARTWERTE, ergebnisZahl, ergebnisText,
  SPIEL_ARTEN, RINGREGEL_REIHENFOLGE, type Kampfattribute, type SpielArt, kampfLage, KAMPF_AUSSICHT, kampfSiegquote,
  KAMPFLIGA, eigeneZeile, gegnerImFeld, ligatabelle,
} from '../../src/index.ts';
import { OHNE_GRAD, aendereDrache, fuegeTierHinzu, leeresGestuet, reich } from './hilfen.ts';

const { erzeugePilot, simuliereKampf, kampfbezug, koeder, loeseGang, absichtNachAnsage, kampfZuEnde, aufmerksamerZug } = kampf;

/** Ein Kämpfer mit festen Werten (Wucht je Kommando gleich `w`, sofern nicht anders angegeben). */
function kaempfer(w: number, anders: Partial<Record<Kommando | 'lp' | 'kraft' | 'erholung' | 'mut', number>> = {}): kampf.Kaempfer {
  return {
    werte: { vorstoss: w, abwehr: w, ausweichen: w, odem: w, lp: 110, kraft: 8, erholung: 1, mut: 50, ...anders },
    kosten: { vorstoss: KOMMANDO.vorstoss.kosten, abwehr: KOMMANDO.abwehr.kosten, ausweichen: KOMMANDO.ausweichen.kosten, odem: KOMMANDO.odem.kosten },
    auge: 0,
  };
}

function aufgabe(
  seed: number, eigen: kampf.Kaempfer, gegner: kampf.Kaempfer, ringregel: Kampfaufgabe['ringregel'] = 'draengen', fuehrung = 0.5,
  art?: Kampfaufgabe['art'],
): Kampfaufgabe {
  const gewichte = { vorstoss: 1, abwehr: 1, ausweichen: 1, odem: 1 };
  return { ringregel, seed, eigen, gegner: { ...gegner, neigung: { gewichte, finte: 0.2, verrat: 0.6 }, fuehrung }, ...(art ? { art } : {}) };
}

function siegquote(n: number, a: (i: number) => Kampfaufgabe, pilot: kampf.Pilotart | number): number {
  let s = 0;
  for (let i = 0; i < n; i++) if (simuliereKampf(a(i), erzeugePilot(pilot, i)).ergebnis!.sieger === 'eigen') s++;
  return s / n;
}

describe('Tafel der Auflösung', () => {
  it('ist vollständig, symmetrisch und je Paarung in einem Satz erklärt', () => {
    for (const a of KOMMANDOS) {
      for (const b of KOMMANDOS) {
        const p = AUFLOESUNG[a][b];
        const q = AUFLOESUNG[b][a];
        expect(q.art).toBe(p.art);
        expect(q.satz).toBe(p.satz);
        expect(p.satz).toMatch(/^[A-ZÄÖÜ].*\.$/);
        expect(p.satz.split('. ').length).toBe(1);
        if (p.art === 'vergleich' && q.art === 'vergleich') {
          const gespiegelt = { ich: 'er', er: 'ich', keiner: 'keiner' } as const;
          expect(q.vorteil).toBe(gespiegelt[p.vorteil]);
        }
      }
    }
  });

  it('kein Kommando ist immer das beste: jedes ist gegen genau eines im Vorteil und gegen genau eines im Nachteil', () => {
    for (const a of KOMMANDOS) {
      const vorteile = KOMMANDOS.map((b) => AUFLOESUNG[a][b]).filter((p) => p.art === 'vergleich');
      expect(vorteile.filter((p) => p.art === 'vergleich' && p.vorteil === 'ich')).toHaveLength(1);
      expect(vorteile.filter((p) => p.art === 'vergleich' && p.vorteil === 'er')).toHaveLength(1);
    }
  });

  it('die Antwort nach Lehrbuch ist gegen die Ansage im Vorteil; jede Absicht hat einen Köder für die Finte', () => {
    const antworten = new Set<Kommando>();
    for (const k of KOMMANDOS) {
      const p = AUFLOESUNG[KOMMANDO[k].lehrbuch][k];
      expect(p.art === 'vergleich' && p.vorteil).toBe('ich');
      antworten.add(KOMMANDO[k].lehrbuch);
      expect(koeder(k).length).toBeGreaterThan(0);
    }
    expect(antworten.size).toBe(KOMMANDOS.length);
  });

  it('ein deutlich schwächerer Drache verliert den Gang auch bei richtiger Wahl', () => {
    const a = aufgabe(1, kaempfer(20), kaempfer(40));
    const s = { baender: 3, lp: 110, kraft: 8, punkte: 0 };
    // Der Gegner stößt vor, der Spieler weicht richtig aus – und verliert trotzdem, weil der Gegner doppelt so stark ist.
    expect(loeseGang(a, s, s, 'ausweichen', 'vorstoss').ausgang).toBe('verloren');
    // Gleich stark gewinnt die richtige Wahl.
    expect(loeseGang(aufgabe(1, kaempfer(30), kaempfer(30)), s, s, 'ausweichen', 'vorstoss').ausgang).toBe('gewonnen');
  });
});

describe('Ansage und Finte', () => {
  it('die Ansage ist meist ehrlich; Finten sind selten und oft am feinen Zeichen zu erkennen', () => {
    let gaenge = 0, finten = 0, verraten = 0;
    for (let i = 0; i < 200; i++) {
      const z = simuliereKampf(aufgabe(i, kaempfer(30), kaempfer(30)), erzeugePilot('sauber', i));
      for (const g of z.gaenge) {
        gaenge++;
        if (g.finte) {
          finten++;
          if (g.ansage.fein === KOMMANDO[g.gegnerKommando].fein) verraten++;
        } else {
          expect(g.ansage.grob).toBe(KOMMANDO[g.gegnerKommando].zeichen);
        }
      }
    }
    expect(finten / gaenge).toBeGreaterThan(0.1);
    expect(finten / gaenge).toBeLessThan(0.4);
    expect(verraten / finten).toBeGreaterThan(0.4);
  });

  it('das Ruhige Auge zeigt die wahre Absicht, einmal je Kampf', () => {
    const a = aufgabe(3, { ...kaempfer(30), auge: 1 }, kaempfer(30));
    const blick = blickMitAuge(a, []);
    expect(blick.sicher).toBe(true);
    const z = kampfVerlauf(a, [{ kommando: 'abwehr', auge: true }]);
    expect(KOMMANDO[z.gaenge[0]!.gegnerKommando].zeichen).toBe(blick.grob);
    expect(z.augeUebrig).toBe(0);
    expect(() => blickMitAuge(a, [{ kommando: 'abwehr', auge: true }])).toThrow(Spielfehler);
    expect(() => kampfVerlauf(a, [{ kommando: 'abwehr', auge: true }, { kommando: 'abwehr', auge: true }])).toThrow(/einmal/);
    expect(() => kampfVerlauf(aufgabe(3, kaempfer(30), kaempfer(30)), [{ kommando: 'abwehr', auge: true }])).toThrow(/beherrscht/);
  });

  it('die Lesart des bestmöglichen Piloten ist eine Verteilung; eine sichere Ansage ist sicher', () => {
    const a = aufgabe(1, kaempfer(30), kaempfer(30));
    const g = absichtNachAnsage(a, { grob: 'ducken', fein: null, sicher: false });
    expect(KOMMANDOS.reduce((s, k) => s + g[k], 0)).toBeCloseTo(1, 9);
    expect(g.vorstoss).toBeGreaterThan(0.5);
    expect(absichtNachAnsage(a, { grob: 'ducken', fein: null, sicher: true }).vorstoss).toBe(1);
  });
});

describe('Nachspielen', () => {
  it('ist deterministisch und gibt denselben Kampf wie der Pilot, der die Kommandos wählte', () => {
    for (let i = 0; i < 20; i++) {
      const a = aufgabe(100 + i, kaempfer(25 + i), kaempfer(30));
      const sim = simuliereKampf(a, erzeugePilot(0.7, i));
      const zuege = sim.gaenge.map((g) => ({ kommando: g.kommando }));
      const nach = kampfVerlauf(a, zuege);
      expect(nach).toEqual(kampfVerlauf(a, zuege));
      expect(nach.ergebnis).toEqual(sim.ergebnis);
      expect(nach.vorbei).toBe(true);
    }
  });

  it('zeigt Gang für Gang die nächste Ansage, aber nicht die Absicht', () => {
    const a = aufgabe(5, kaempfer(30), kaempfer(30));
    const z0 = kampfVerlauf(a, []);
    expect(z0.vorbei).toBe(false);
    expect(z0.ansage).not.toBeNull();
    expect(Object.keys(z0.ansage!).sort()).toEqual(['fein', 'grob', 'sicher']);
    const z1 = kampfVerlauf(a, [{ kommando: 'abwehr' }]);
    expect(z1.gaenge).toHaveLength(1);
    expect(z1.gaenge[0]!.ansage).toEqual(z0.ansage);
  });

  it('ungültige Listen sind ein Spielfehler; fehlende Gänge führt ein Pilot zu Ende', () => {
    const a = aufgabe(7, kaempfer(30), kaempfer(30));
    expect(() => kampfVerlauf(a, [{ kommando: 'beissen' as Kommando }])).toThrow(Spielfehler);
    expect(() => kampfVerlauf(a, Array.from({ length: KAMPF.gaenge + 1 }, () => ({ kommando: 'abwehr' as const })))).toThrow(Spielfehler);
    // Ein überlegener Gegner beendet den Kampf früh; Kommandos danach sind ungültig.
    const stark = aufgabe(7, kaempfer(10), kaempfer(60));
    const kurz = simuliereKampf(stark, erzeugePilot('sauber', 1));
    expect(kurz.gaenge.length).toBeLessThan(KAMPF.gaenge);
    expect(() => kampfVerlauf(stark, [...kurz.gaenge.map((g) => ({ kommando: g.kommando })), { kommando: 'abwehr' }])).toThrow(/vorbei/);
    const fertig = kampfZuEnde(a, [], erzeugePilot(0.5, 1));
    expect(fertig.vorbei).toBe(true);
    expect(fertig.ergebnis).not.toBeNull();
  });
});

describe('Bezugspiloten und Werte', () => {
  const gleich = (i: number) => aufgabe(i, kaempfer(30), kaempfer(30));

  it('die Bezugspiloten ordnen sich: Zufall < sauber < mittlere Führung < bestmöglich', () => {
    const q = (p: kampf.Pilotart | number) => siegquote(300, gleich, p);
    const [z, s, m, b] = [q('zufall'), q('sauber'), q(0.6), q('ideal')];
    expect(z).toBeLessThan(s + 0.05);
    expect(s).toBeLessThan(m);
    expect(m).toBeLessThan(b);
    expect(b).toBeGreaterThan(0.8);
    for (let i = 0; i < 30; i++) {
      const r = kampfbezug(gleich(i));
      expect(r.null).toBeLessThanOrEqual(r.sauber);
      expect(r.sauber).toBeLessThanOrEqual(r.ideal);
    }
  });

  it('Zucht entscheidet: Gegen 1,6-fache Werte gewinnt auch der bestmögliche Pilot selten', () => {
    expect(siegquote(300, (i) => aufgabe(i, kaempfer(25), kaempfer(40)), 'ideal')).toBeLessThan(0.15);
    expect(siegquote(300, (i) => aufgabe(i, kaempfer(40), kaempfer(25)), 'sauber')).toBeGreaterThan(0.85);
  });

  it('mehr Kraft hilft, Kraft wird nie negativ, ohne Kraft wirkt ein Kommando matt', () => {
    const wenig = siegquote(300, (i) => aufgabe(i, kaempfer(30, { kraft: 5 }), kaempfer(30)), 0.7);
    const viel = siegquote(300, (i) => aufgabe(i, kaempfer(30, { kraft: 12 }), kaempfer(30)), 0.7);
    expect(viel).toBeGreaterThan(wenig);
    const z = simuliereKampf(aufgabe(9, kaempfer(30, { kraft: 5, erholung: 0.2 }), kaempfer(30)), () => 'vorstoss');
    for (const g of z.gaenge) expect(g.nachher.eigen.kraft).toBeGreaterThanOrEqual(0);
    expect(z.gaenge.some((g) => g.matt.eigen)).toBe(true);
  });

  it('Mut wirkt im Rückstand: Ein ängstlicher Drache kämpft dann schwächer', () => {
    const vorn = { baender: 3, lp: 110, kraft: 8, punkte: 0 }, hinten = { baender: 1, lp: 40, kraft: 8, punkte: 0 };
    const mutig = loeseGang(aufgabe(1, kaempfer(30, { mut: 90 }), kaempfer(30)), hinten, vorn, 'vorstoss', 'vorstoss');
    const bang = loeseGang(aufgabe(1, kaempfer(30, { mut: 10 }), kaempfer(30)), hinten, vorn, 'vorstoss', 'vorstoss');
    expect(bang.wert.eigen).toBeLessThan(mutig.wert.eigen);
    const gleichauf = loeseGang(aufgabe(1, kaempfer(30, { mut: 10 }), kaempfer(30)), vorn, vorn, 'vorstoss', 'vorstoss');
    expect(gleichauf.wert.eigen).toBe(30 * RINGREGELN.draengen.faktor);
  });

  it('jede Ringregel stärkt ihr Kommando', () => {
    for (const r of Object.keys(RINGREGELN) as (keyof typeof RINGREGELN)[]) {
      const k = RINGREGELN[r].kommando;
      const s = { baender: 3, lp: 110, kraft: 8, punkte: 0 };
      const andere: Kampfaufgabe['ringregel'] = r === 'draengen' ? 'baenderjagd' : 'draengen';
      expect(loeseGang(aufgabe(1, kaempfer(30), kaempfer(30), r), s, s, k, k).wert.eigen)
        .toBeGreaterThan(loeseGang(aufgabe(1, kaempfer(30), kaempfer(30), andere), s, s, k, k).wert.eigen);
    }
  });

  it('der Aufschlag für den Sieg ist größer als alle Punkte eines Kampfs (gespeicherte Form)', () => {
    expect(KAMPF_HOECHSTWERTUNG - KAMPF_PUNKTE.sieg).toBeLessThan(KAMPF_PUNKTE.sieg);
  });

  it('Wertung: Sieger stehen vor Verlierern, dann zählen die Punkte', () => {
    for (let i = 0; i < 50; i++) {
      const e = simuliereKampf(gleich(i), erzeugePilot(0.6, i)).ergebnis!;
      const ich = kampfwertung(e.wertung.eigen), er = kampfwertung(e.wertung.gegner);
      expect(ich.sieg).toBe(e.sieger === 'eigen');
      expect(er.sieg).toBe(e.sieger === 'gegner');
      if (e.sieger !== 'keiner') expect(Math.max(e.wertung.eigen, e.wertung.gegner)).toBeGreaterThan(Math.min(e.wertung.eigen, e.wertung.gegner));
      expect(e.wertung.eigen).toBeLessThanOrEqual(KAMPF_HOECHSTWERTUNG);
    }
  });
});

// ---------------------------------------------------------------- Im Wettbewerb

/** Gestüt mit einem Glutdrachen in der Woche des ersten Festtags. */
function kampfstall(seed = 1, art: 'glutdrache' | 'funkendrache' = 'glutdrache') {
  const f = festtageImJahr(1)[0]!;
  let s: Spielstand = { ...reich(leeresGestuet(seed)), woche: f.woche };
  const ids: string[] = [];
  for (let i = 0; i < 2; i++) {
    const r = fuegeTierHinzu(s, { art, geschlecht: 'maennlich', alter: 60 });
    s = r.stand;
    ids.push(r.id);
  }
  const v = f.veranstaltungen.find((x) => x.liga === 'dorf' && x.disziplin === 'kampf')!;
  return { s, ids, v, f };
}

describe('Kampf im Wettbewerb', () => {
  it('jeder Spieltag hat je Liga einen Ligakampf mit Ringregel, Woche 11 ein neutrales K.-o.-Kampfturnier; die Ringregel wechselt', () => {
    const regeln = new Set<string>();
    for (const f of festtageImJahr(1)) {
      const k = f.veranstaltungen.filter((v) => v.disziplin === 'kampf');
      expect(k).toHaveLength(3);
      for (const v of k) {
        expect(v.ringregel).toBe(f.wocheImJahr === 11 ? undefined : f.ringregel);
        expect(v.modus).toBe(f.wocheImJahr === 11 ? 'turnier' : 'liga');
      }
      if (f.wocheImJahr === 11) {
        expect(f.kampf).toBe('turnier');
        expect(f.ringregel).toBeNull();
      } else {
        expect(f.kampf).toBe('spieltag');
        expect(f.ringregel).not.toBeNull();
        regeln.add(f.ringregel!);
      }
    }
    expect(regeln.size).toBe(Object.keys(RINGREGELN).length);
  });

  it('je Gestüt kämpft ein Drache je Spieltag; so kämpft nie ein eigener gegen einen eigenen', () => {
    const { s, ids, v } = kampfstall();
    expect(pruefeStart(s, v.id, ids[0]!)).toBeNull();
    const r = bereiteStartVor(s, v.id, ids[0]!, { fuehrung: 'personal' });
    expect(pruefeStart(r.stand, v.id, ids[1]!)).toBe(EINER_JE_GESTUET_TEXT);
    // Der Gegner laut Spielplan ist einer der Rivalen, nie ein eigener; ein Feld gibt es in der Liga nicht.
    expect(r.vorbereitung.kampfgegner?.gestuet).not.toBe(s.gestuet.name);
    expect(r.vorbereitung.feld).toHaveLength(0);
  });

  it('der Gegner bekommt sein Ergebnis aus dem Kampf; der Ligakampf endet nach Bändern und hat keinen Platz', () => {
    for (const seed of [1, 2, 3, 4]) {
      const { s, ids, v } = kampfstall(seed);
      const r0 = bereiteStartVor(s, v.id, ids[0]!);
      const a = r0.vorbereitung.aufgabe;
      if (a.disziplin !== 'kampf') throw new Error('kein Kampf');
      const r = werteStartAus(r0.stand, r0.vorbereitung.start.id, { zuege: [{ kommando: 'abwehr' }] });
      const e = r.ergebnis;
      expect(e.platz).toBeUndefined();
      expect(e.rangliste).toHaveLength(0);
      expect(e.zweikampf).toBeDefined();
      expect(e.ligakampf?.gegner.gestuet).toBe(r0.vorbereitung.kampfgegner?.gestuet);
      const los = kampfgegnerIndex(s.zufall.seed, v)!;
      const gegner = gegnerImFeld(r.stand, v)[los]!;
      expect(gegner.ergebnis).toBe(e.zweikampf!.gegnerErgebnis);
      // Die Bänder am Ende entscheiden: mehr ist ein Sieg, gleich viele ein Unentschieden.
      const b = e.zweikampf!.baender!;
      expect(b.eigen).toBeGreaterThanOrEqual(0);
      expect(b.gegner).toBeLessThanOrEqual(KAMPF.baender);
      expect(e.ligakampf?.ausgang).toBe(b.eigen > b.gegner ? 'sieg' : b.eigen < b.gegner ? 'niederlage' : 'unentschieden');
      // Siegprämie statt Preisgeld nach Platz; kein Ruf je Kampf.
      expect(e.preisgeld).toBe(Math.round(KAMPFLIGA.siegpraemie.dorf * KAMPFLIGA.praemie[e.ligakampf!.ausgang]));
      expect(e.rufAenderung).toBe(0);
      // Die Tabelle liest das Ergebnis schon in derselben Woche.
      const z = eigeneZeile(ligatabelle(r.stand, 'dorf'));
      expect(z.kaempfe).toBe(1);
      expect(z.punkte).toBe(KAMPFLIGA.punkte[e.ligakampf!.ausgang]);
    }
  });

  it('die Einschätzung im Kampf folgt der Siegquote gegen den Gegner laut Spielplan', () => {
    const gesehen = new Set<string>();
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      for (const art of ['glutdrache', 'funkendrache'] as const) {
        const { s, ids, v } = kampfstall(seed, art);
        const a = startaussicht(s, v.id, ids[0]!);
        const r = bereiteStartVor(s, v.id, ids[0]!);
        const aufgabe = r.vorbereitung.aufgabe;
        if (aufgabe.disziplin !== 'kampf') throw new Error('kein Kampf');
        const q = kampfSiegquote({ ...aufgabe, aufgabe: { ...aufgabe.aufgabe, gegner: { ...aufgabe.aufgabe.gegner } } });
        const k = KAMPF_AUSSICHT;
        const erwartet = q >= k.favorit ? 'favorit' : q >= k.podium ? 'podium' : q >= k.aussenseiter ? 'aussenseiter' : 'chancenlos';
        // Die Aussicht rechnet ohne die verborgene Tagesform des Gegners; höchstens eine Stufe Abstand
        const stufen = ['chancenlos', 'aussenseiter', 'podium', 'favorit'];
        expect(Math.abs(stufen.indexOf(a.einschaetzung) - stufen.indexOf(erwartet))).toBeLessThanOrEqual(1);
        gesehen.add(`${art}:${a.einschaetzung}`);
      }
    }
    // Ein Glutdrache der Dorfliga ist nicht von vornherein chancenlos
    expect([...gesehen].some((x) => x.startsWith('glutdrache:') && !x.endsWith('chancenlos'))).toBe(true);
  });

  it('Personal und Assistenzmodus tragen den Kampf aus; die Startaussicht nennt den Gegner', () => {
    const { s, ids, v } = kampfstall(5);
    const a = startaussicht(s, v.id, ids[0]!);
    expect(a.kampfgegner).not.toBeNull();
    expect(a.teilnehmer).toBe(8);
    const brett = anschlagbrett(s).eintraege.find((x) => x.veranstaltung.id === v.id)!;
    expect(brett.kampf?.ringregel?.name).toBe(RINGREGELN[v.ringregel!].name);
    if (brett.kampf?.modus === 'liga') expect(brett.kampf.gegner?.gestuet).toBe(a.kampfgegner?.gestuet);
    const r0 = bereiteStartVor(s, v.id, ids[0]!, { fuehrung: 'personal' });
    const r = werteStartAus(r0.stand, r0.vorbereitung.start.id, 'coach');
    expect(r.ergebnis.quelleP).toBe('coach');
    expect(r.ergebnis.zweikampf).toBeDefined();
    const assistiert = { ...s, einstellungen: { assistenzmodus: true } };
    const r1 = bereiteStartVor(assistiert, v.id, ids[0]!);
    expect(startvorbereitung(r1.stand, r1.vorbereitung.start.id).kampfgegner).toEqual(r1.vorbereitung.kampfgegner);
    expect(werteStartAus(r1.stand, r1.vorbereitung.start.id, { zuege: [] }).ergebnis.quelleP).toBe('assistenz');
  });

  it('Gegner erreichen fast nie die Höchstwertung', () => {
    let alle = 0, hoechste = 0;
    for (const seed of [1, 2, 3]) {
      for (const f of festtageImJahr(1).concat(festtageImJahr(2))) {
        for (const v of f.veranstaltungen.filter((x) => x.disziplin === 'kampf')) {
          for (const g of gegnerfeld(seed, v, OHNE_GRAD)) {
            alle++;
            if (g.ergebnis >= KAMPF_HOECHSTWERTUNG) hoechste++;
          }
        }
      }
    }
    expect(hoechste / alle).toBeLessThan(0.05);
  });

  it('die Gegner einer Liga sind stärker als die der Liga darunter', () => {
    const mittel = (liga: 'dorf' | 'regional' | 'koeniglich') => {
      const werte = festtageImJahr(1).flatMap((f) => f.veranstaltungen.filter((v) => v.disziplin === 'kampf' && v.liga === liga))
        .flatMap((v) => gegnerfeld(1, v, OHNE_GRAD).map((g) => g.basiswert));
      return werte.reduce((a, b) => a + b, 0) / werte.length;
    };
    expect(mittel('regional')).toBeGreaterThan(mittel('dorf'));
    expect(mittel('koeniglich')).toBeGreaterThan(mittel('regional'));
    expect(NPC_FELD.dorf.kampfArten.lindwurm).toBe(0);
  });
});

describe('Blessur', () => {
  it('nur nach klarer Niederlage, begrenzt, eine geringe Konstitution macht sie wahrscheinlicher', () => {
    expect(blessurChance(BLESSUR.abRueckstand - 1, 30)).toBe(0);
    expect(blessurChance(BLESSUR.abRueckstand, 30)).toBeGreaterThan(blessurChance(BLESSUR.abRueckstand, 70));
    expect(blessurChance(BLESSUR.abRueckstand + 1, 50)).toBeGreaterThan(blessurChance(BLESSUR.abRueckstand, 50));
    for (const r of [2, 3]) for (const k of [0, 50, 100]) expect(blessurChance(r, k)).toBeLessThanOrEqual(BLESSUR.hoechstens);
  });

  it('kommt selten, schont ein paar Wochen (kein Start, kein Training, Pflege geht) und heilt im Wochenlauf', () => {
    let gesehen = 0;
    let starts = 0;
    for (let seed = 1; seed <= 60 && gesehen < 2; seed++) {
      const { s, ids, v } = kampfstall(seed, 'funkendrache');
      // Ein schwacher, ängstlicher Drache gegen die Dorfliga
      const t = aendereDrache(s, ids[0]!, { entwicklung: Object.fromEntries(Object.keys(s.drachen[ids[0]!]!.entwicklung).map((k) => [k, 0.3])) as Spielstand['drachen'][string]['entwicklung'] });
      const r0 = bereiteStartVor(t, v.id, ids[0]!);
      const r = werteStartAus(r0.stand, r0.vorbereitung.start.id, 0);
      starts++;
      if (r.ergebnis.blessurBis === undefined) continue;
      gesehen++;
      const d = r.stand.drachen[ids[0]!]!;
      expect(d.blessur).toEqual({ seit: t.woche, bis: r.ergebnis.blessurBis });
      expect(d.lebensbuch.at(-1)!.art).toBe('blessur');
      expect(r.ergebnis.blessurBis! - t.woche - 1).toBeGreaterThanOrEqual(BLESSUR.wochen[0]);
      expect(r.ergebnis.blessurBis! - t.woche - 1).toBeLessThanOrEqual(BLESSUR.wochen[1]);
      let x = beendeWoche(r.stand).stand;
      expect(schonungsGrund(x, d.id)).toMatch(/geschont/);
      expect(einsatzGrund(x, d.id)).toMatch(/geschont/);
      expect(pruefeSchwerpunktZiel(x, { taetigkeit: 'trainieren', ziel: d.id, disziplin: 'kampf' })).toMatch(/geschont/);
      expect(pruefeSchwerpunktZiel(x, { taetigkeit: 'pflegen', ziel: d.id })).toBeNull();
      while (x.woche < r.ergebnis.blessurBis!) x = beendeWoche(x).stand;
      expect(x.drachen[d.id]!.blessur).toBeUndefined();
      expect(schonungsGrund(x, d.id)).toBeNull();
    }
    expect(gesehen).toBeGreaterThan(0);
    expect(gesehen / starts).toBeLessThan(0.5);
  });
});

describe('Techniken, Kampfring und Übungskampf', () => {
  it('die Übungstechniken senken Kosten nur unter ihrer Ringregel; das Ruhige Auge gilt in jedem Kampf', () => {
    const gelernt = { techniken: { rammstoss: TECHNIK.tage, ruhigesAuge: TECHNIK.tage } };
    for (const f of festtageImJahr(1)) {
      const v = f.veranstaltungen.find((x) => x.disziplin === 'kampf');
      if (!v) continue;
      const h = technikWirkung(gelernt, v).handhabung;
      expect(h.vorstossKosten).toBe(v.ringregel === 'draengen' ? -1 : 0);
      expect(h.ruhigesAuge).toBe(1);
    }
    expect(TECHNIKEN.ruhigesAuge!.lernweg.weg).toBe('lehrauftrag');
    for (const id of ['rammstoss', 'kurzerAtem', 'schweiffinte']) expect(TECHNIKEN[id]!.wirkung.art).toBe('handhabung');
  });

  it('der Übungskampf am Kampfring ändert nichts am Stand und wertet die Kommandos', () => {
    const { s, ids } = kampfstall(2);
    const ziel = { disziplin: 'kampf' as const, ringregel: 'flammengang' as const, gegnerId: ids[1]! };
    expect(pruefeUebungslauf(s, ids[0]!, ziel)).toMatch(/Kampfring/);
    const gebaut = baueAus(s, 'kampfring');
    const lauf = uebungslauf(gebaut, ids[0]!, ziel);
    expect(lauf.aufgabe.disziplin).toBe('kampf');
    const e = uebungsErgebnis(lauf, { zuege: [{ kommando: 'abwehr' }, { kommando: 'odem' }] });
    expect(e.gegner).toBeDefined();
    expect(e.p).toBeGreaterThanOrEqual(0);
    expect(pruefeTechnik(gebaut, ids[0]!, 'kurzerAtem')).toBeNull();
    expect(pruefeTechnik(gebaut, ids[0]!, 'ruhigesAuge')).toMatch(/Coach/);
  });

  it('im Übungskampf kämpfen zwei eigene Drachen (Spieltest 2, Nr. 29); ohne zweiten kampffähigen Drachen ein Grund', () => {
    const { s, ids } = kampfstall(3);
    const gebaut = baueAus(s, 'kampfring');
    const [a, b] = [ids[0]!, ids[1]!];
    const ziel = (gegnerId: string | null) => ({ disziplin: 'kampf' as const, ringregel: 'draengen' as const, gegnerId });
    expect(pruefeUebungslauf(gebaut, a, ziel(null))).toMatch(/Wähle einen Gegner/);
    expect(pruefeUebungslauf(gebaut, a, ziel(a))).toMatch(/gegen sich selbst/);
    expect(uebungsgegner(gebaut, a).map((g) => [g.id, g.grund])).toEqual([[b, null]]);
    const lauf = uebungslauf(gebaut, a, ziel(b));
    if (lauf.aufgabe.disziplin !== 'kampf') throw new Error('kein Kampf');
    expect(lauf.aufgabe.gegner.name).toBe(gebaut.drachen[b]!.rufname);
    expect(lauf.aufgabe.gegner.gestuet).toBe(gebaut.gestuet.name);
    // Der Gegner kämpft mit seinen eigenen Werten: im Spiegel (b gegen a) tauschen die Wucht der Kommandos die Seiten.
    const spiegel = uebungslauf(gebaut, b, ziel(a));
    if (spiegel.aufgabe.disziplin !== 'kampf') throw new Error('kein Kampf');
    expect(spiegel.aufgabe.aufgabe.gegner.werte).toEqual(lauf.aufgabe.aufgabe.eigen.werte);
    expect(spiegel.aufgabe.aufgabe.eigen.werte).toEqual(lauf.aufgabe.aufgabe.gegner.werte);
    // Nur ein kampffähiger Drache: Der zweite ist im Ruhestand.
    const allein = { ...gebaut, drachen: { ...gebaut.drachen, [b]: { ...gebaut.drachen[b]!, status: 'ruhestand' as const } } };
    expect(pruefeUebungslauf(allein, a, ziel(null))).toMatch(/zweiten Drachen/);
    expect(pruefeUebungslauf(allein, a, ziel(b))).toMatch(/Ruhestand/);
    expect(() => uebungslauf(allein, a, ziel(b))).toThrow();
  });

  it('Zweispieler-Übungskampf: beide Kommandos selbst gewählt, ohne Ansage/Auge, normale Kämpfe lehnen gegnerKommando ab', () => {
    const { s, ids } = kampfstall(2);
    const gebaut = baueAus(s, 'kampfring');
    const lauf = uebungslauf(gebaut, ids[0]!, { disziplin: 'kampf', ringregel: 'draengen', gegnerId: ids[1]!, fuehrung: 'selbst' });
    if (lauf.aufgabe.disziplin !== 'kampf') throw new Error('kein Kampf');
    const a = lauf.aufgabe.aufgabe;
    expect(a.zweispieler).toBe(true);
    expect(kampf.kampfVerlauf(a, [])).toMatchObject({ ansage: null, augeUebrig: 0, vorbei: false });
    expect(() => kampf.blickMitAuge(a, [])).toThrow(/Zweispieler/);
    expect(kampf.pruefeZuege(a, [{ kommando: 'vorstoss' }])).toMatch(/Gegners/);
    expect(kampf.pruefeZuege(a, [{ kommando: 'vorstoss', gegnerKommando: 'abwehr', auge: true }])).toMatch(/Ruhiges Auge/);

    const normal = probeKampfaufgabe({ seed: 3, ringregel: 'draengen', eigen: NPC_ARTWERTE.glutdrache, gegnerart: 'wyvern' });
    expect(kampf.pruefeZuege(normal, [{ kommando: 'vorstoss', gegnerKommando: 'abwehr' }])).not.toBeNull();

    const z1 = kampf.kampfVerlauf(a, [{ kommando: 'vorstoss', gegnerKommando: 'abwehr' }]);
    expect(z1.gaenge).toHaveLength(1);
    expect(z1.gaenge[0]).toMatchObject({ kommando: 'vorstoss', gegnerKommando: 'abwehr', finte: false, ausgang: 'gewonnen' });
    expect(z1.ansage).toBeNull();

    const erg = uebungsErgebnis(lauf, { zuege: [{ kommando: 'vorstoss', gegnerKommando: 'abwehr' }, { kommando: 'odem', gegnerKommando: 'vorstoss' }] });
    expect(erg.gegner).toBeDefined();
    expect(erg.p).toBeGreaterThanOrEqual(0);
  });

  it('eine Veranstaltung des Kampfs ist über ihre ID zu finden; der Festtag nennt die Ringregel', () => {
    const f = festtageImJahr(1)[1]!;
    const v = f.veranstaltungen.find((x) => x.disziplin === 'kampf')!;
    expect(veranstaltung(v.id)).toEqual(v);
    expect(festtag(f.id).ringregel).toBe(v.ringregel);
    expect(v.name).toContain(RINGREGELN[v.ringregel!].name);
  });

  it('ein Probekampf (Entwicklerseite) nimmt Ringregel, Gegnerart und Finten-Neigung und ist spielbar', () => {
    const eigen = NPC_ARTWERTE.glutdrache;
    const a = probeKampfaufgabe({ seed: 3, ringregel: 'baenderjagd', eigen, gegnerart: 'wyvern', finte: 0.4, handhabung: { vorstossKosten: 0, odemKosten: 0, ausweichenKosten: 0, ruhigesAuge: 1 } });
    expect(a.ringregel).toBe('baenderjagd');
    expect(a.gegner.neigung.finte).toBe(0.4);
    expect(a.eigen.auge).toBe(1);
    const b = probeKampfaufgabe({ seed: 3, ringregel: 'baenderjagd', eigen, gegnerart: 'wyvern', finte: 0.9 });
    expect(b.gegner.neigung.finte).toBeLessThanOrEqual(0.45);
    expect(b.eigen.auge).toBe(0);
    const z = kampfVerlauf(a, [{ kommando: 'abwehr', auge: true }, { kommando: 'odem' }]);
    expect(z.gaenge).toHaveLength(2);
    expect(z.gaenge[0]!.ansage.sicher).toBe(true);
  });

  it('fehltKraft sagt vor der Wahl, ob ein Kommando nur halb wirkt – wie die Auflösung', () => {
    const a = probeKampfaufgabe({ seed: 8, ringregel: 'draengen', eigen: NPC_ARTWERTE.wyvern, gegnerart: 'glutdrache' });
    let zuege: { kommando: Kommando }[] = [];
    for (let i = 0; i < KAMPF.gaenge; i++) {
      const z = kampfVerlauf(a, zuege);
      if (z.vorbei) break;
      const vorher = z.eigen;
      zuege = [...zuege, { kommando: 'vorstoss' }];
      const g = kampfVerlauf(a, zuege).gaenge.at(-1)!;
      expect(g.matt.eigen).toBe(kampf.fehltKraft(a.eigen, vorher, 'vorstoss'));
    }
    expect(zuege.length).toBeGreaterThan(2);
  });

  it('alte Ranglisten des Kampfs zeigen nur den Sieg, nie die feinen Punkte oder die gespeicherte Summe (ADR 0033)', () => {
    expect(ergebnisZahl('kampf', KAMPF_PUNKTE.sieg + 18)).toBe('Sieg');
    expect(ergebnisZahl('kampf', 7)).toBe('–');
    expect(ergebnisText('kampf', KAMPF_PUNKTE.sieg + 18)).toBe('Sieg');
  });

  describe('Abstimmung nach dem ersten Spielbild (2026-11-16)', () => {
    const schwaecher = (a: Kampfattribute, f: number): Kampfattribute => ({
      ...a, staerke: a.staerke / f, masse: a.masse / f, panzerung: a.panzerung / f, wendigkeit: a.wendigkeit / f, geschwindigkeit: a.geschwindigkeit / f,
      odemKraft: a.odemKraft / f, odemReichweite: a.odemReichweite / f, ausdauer: a.ausdauer / f, konstitution: a.konstitution / f,
    });
    /** Siege (Anteil) und mittlere Gänge eines Piloten gegen einen Gegner derselben Art über Seeds und Ringregeln. */
    function messe(art: SpielArt, pilot: (seed: number) => kampf.Pilot, faktor = 1, seeds = 20): { siege: number; gaenge: number } {
      let siege = 0, gaenge = 0, n = 0;
      for (const ringregel of RINGREGEL_REIHENFOLGE) {
        for (let seed = 1; seed <= seeds; seed++) {
          const a = probeKampfaufgabe({ seed, ringregel, eigen: schwaecher(NPC_ARTWERTE[art], faktor), gegnerart: art, fuehrung: 0.6 });
          const z = simuliereKampf(a, pilot(seed));
          n++;
          gaenge += z.gaenge.length;
          if (z.ergebnis!.sieger === 'eigen') siege++;
        }
      }
      return { siege: siege / n, gaenge: gaenge / n };
    }
    const aufmerksam = () => kampf.aufmerksamerZug;

    it('unter Gleichen gewinnt, wer aufmerksam liest, gut die Hälfte – bei keiner Art unter 35 % oder über 85 %', () => {
      const je = SPIEL_ARTEN.map((art) => [art, messe(art, aufmerksam)] as const);
      const mittel = je.reduce((x, [, m]) => x + m.siege, 0) / je.length;
      expect(mittel).toBeGreaterThan(0.5);
      expect(mittel).toBeLessThan(0.75);
      for (const [, m] of je) {
        expect(m.siege).toBeGreaterThan(0.35);
        expect(m.siege).toBeLessThan(0.85);
      }
    });

    it('bestmöglich liegt klar darüber, Zufall klar darunter', () => {
      for (const art of SPIEL_ARTEN) {
        const a = messe(art, aufmerksam).siege;
        expect(messe(art, (s) => erzeugePilot('ideal', s)).siege).toBeGreaterThan(a + 0.1);
        expect(messe(art, (s) => erzeugePilot('zufall', s)).siege).toBeLessThan(a - 0.2);
      }
    });

    it('Zucht entscheidet: gegen 1,35-fache Werte gewinnt auch der Aufmerksame selten', () => {
      for (const art of SPIEL_ARTEN) expect(messe(art, aufmerksam, 1.35).siege).toBeLessThan(0.15);
    });

    it('ein Kampf unter Gleichen dauert im Mittel fünf bis sechs Gänge', () => {
      const je = SPIEL_ARTEN.map((art) => messe(art, aufmerksam).gaenge);
      const mittel = je.reduce((x, g) => x + g, 0) / je.length;
      expect(mittel).toBeGreaterThanOrEqual(5);
      expect(mittel).toBeLessThanOrEqual(6.5);
    });

    it('die Lage zeigt Stufen beider Seiten und wer überlegen ist; die Ringregel wirkt mit', () => {
      const a = probeKampfaufgabe({ seed: 1, ringregel: 'draengen', eigen: NPC_ARTWERTE.lindwurm, gegnerart: 'wyvern' });
      const l = kampfLage(a);
      expect(Object.keys(l)).toHaveLength(KOMMANDOS.length);
      // Der Lindwurm stößt stärker vor als der Wyvern, der Wyvern weicht besser aus
      expect(l.vorstoss.ueberlegen).toBe('ich');
      expect(l.ausweichen.ueberlegen).toBe('er');
      const ohne = kampfLage({ ...a, ringregel: 'flammengang' });
      expect(['schwach', 'mittel', 'gut', 'stark'].indexOf(l.vorstoss.eigen)).toBeGreaterThanOrEqual(['schwach', 'mittel', 'gut', 'stark'].indexOf(ohne.vorstoss.eigen));
    });
  });

  describe('K.-o.-Kampfmodus mit Lebenspunkten (ADR 0036)', () => {
    it('LP-Formel skaliert mit Konstitution und Panzerung; neutraler Kampf hat keinen Ringregel-Bonus', () => {
      const zaeh = probeKampfaufgabe({
        seed: 1, ringregel: null, art: 'ko', gegnerart: 'wyvern',
        eigen: { ...NPC_ARTWERTE.glutdrache, konstitution: 90, panzerung: 90 },
      });
      const zart = probeKampfaufgabe({
        seed: 1, ringregel: null, art: 'ko', gegnerart: 'wyvern',
        eigen: { ...NPC_ARTWERTE.glutdrache, konstitution: 20, panzerung: 20 },
      });
      expect(zaeh.eigen.werte.lp).toBe(Math.round(KAMPF_KO.lp.grund + KAMPF_KO.lp.jeKonstitution * 90 + KAMPF_KO.lp.jePanzerung * 90));
      expect(zaeh.eigen.werte.lp).toBeGreaterThan(zart.eigen.werte.lp);
      // Ohne Ringregel wirkt jedes Kommando ohne +10 %-Bonus
      const s = { baender: 3, lp: 110, kraft: 8, punkte: 0 };
      const g = loeseGang(aufgabe(1, kaempfer(40), kaempfer(40), null, 0.5, 'ko'), s, s, 'vorstoss', 'vorstoss');
      expect(g.wert.eigen).toBe(40);
      expect(g.wert.gegner).toBe(40);
    });

    it('variabler Schaden steigt mit Überlegenheit und Offensive; Bänder bleiben im K.-o.-Kampf unberührt', () => {
      const s = { baender: 3, lp: 120, kraft: 8, punkte: 0 };
      const knapp = loeseGang(aufgabe(1, kaempfer(38), kaempfer(30), null, 0.5, 'ko'), s, s, 'vorstoss', 'vorstoss');
      const ueberlegen = loeseGang(aufgabe(1, kaempfer(60), kaempfer(30), null, 0.5, 'ko'), s, s, 'vorstoss', 'vorstoss');
      const abwehrKonter = loeseGang(aufgabe(1, kaempfer(60), kaempfer(30), null, 0.5, 'ko'), s, s, 'abwehr', 'odem');
      expect(knapp.ausgang).toBe('gewonnen');
      expect(ueberlegen.ausgang).toBe('gewonnen');
      expect(ueberlegen.schaden.gegner).toBeGreaterThan(knapp.schaden.gegner);
      expect(ueberlegen.schaden.eigen).toBe(0);
      expect(ueberlegen.schaden.gegner).toBeGreaterThan(abwehrKonter.schaden.gegner);
      const z = simuliereKampf(aufgabe(4, kaempfer(45), kaempfer(35), null, 0.5, 'ko'), erzeugePilot('sauber', 4));
      expect(z.eigen.baender).toBe(KAMPF.baender);
      expect(z.gegner.baender).toBe(KAMPF.baender);
      expect(Math.min(z.eigen.lp, z.gegner.lp)).toBe(0);
    });

    it('Streifschaden bei standgehalten skaliert mit Angriffsstärke und Verteidigungswert; Abwehr verursacht keinen Streifschaden', () => {
      const s = { baender: 3, lp: 120, kraft: 8, punkte: 0 };
      const gegenLeicht = loeseGang(aufgabe(1, kaempfer(50), kaempfer(50, { abwehr: 30 }), null, 0.5, 'ko'), s, s, 'vorstoss', 'vorstoss');
      const gegenSchwer = loeseGang(aufgabe(1, kaempfer(50), kaempfer(50, { abwehr: 85 }), null, 0.5, 'ko'), s, s, 'vorstoss', 'vorstoss');
      expect(gegenLeicht.ausgang).toBe('standgehalten');
      expect(gegenSchwer.ausgang).toBe('standgehalten');
      expect(gegenLeicht.schaden.gegner).toBeGreaterThan(gegenSchwer.schaden.gegner);
      expect(gegenSchwer.schaden.gegner).toBeGreaterThanOrEqual(KAMPF_KO.streifschaden.min);
      // Abwehr vs Vorstoß im Patt: Angreifer streift Verteidiger, Abwehr selbst verursacht keinen Streifschaden
      const abwehrPatt = loeseGang(aufgabe(1, kaempfer(50), kaempfer(60), null, 0.5, 'ko'), s, s, 'vorstoss', 'abwehr');
      expect(abwehrPatt.ausgang).toBe('standgehalten');
      expect(abwehrPatt.schaden.gegner).toBeGreaterThan(0);
      expect(abwehrPatt.schaden.eigen).toBe(0);
      // Zwei Abwehren warten ab → 0 Schaden, Satz ohne „Band“
      const ruhe = loeseGang(aufgabe(1, kaempfer(50), kaempfer(50), null, 0.5, 'ko'), s, s, 'abwehr', 'abwehr');
      expect(ruhe.ausgang).toBe('abgewartet');
      expect(ruhe.schaden).toEqual({ eigen: 0, gegner: 0 });
      expect(ruhe.satz).not.toMatch(/Band/i);
    });

    it('Wertung im K.-o.-Kampf bleibt konsistent mit kampfwertung (< 100 ohne Sieg, >= 100 mit Sieg)', () => {
      for (let i = 1; i <= 40; i++) {
        const a = probeKampfaufgabe({ seed: i, ringregel: null, art: 'ko', eigen: NPC_ARTWERTE.glutdrache, gegnerart: SPIEL_ARTEN[i % SPIEL_ARTEN.length]! });
        const z = simuliereKampf(a, erzeugePilot(0.6, i));
        const e = z.ergebnis!;
        expect(kampfwertung(e.wertung.eigen).sieg).toBe(e.sieger === 'eigen');
        expect(kampfwertung(e.wertung.gegner).sieg).toBe(e.sieger === 'gegner');
        if (e.sieger !== 'eigen') expect(e.wertung.eigen).toBeLessThan(KAMPF_PUNKTE.sieg);
        if (e.sieger !== 'gegner') expect(e.wertung.gegner).toBeLessThan(KAMPF_PUNKTE.sieg);
        // Determinismus beim Nachspielen
        const zuege = z.gaenge.map((g) => ({ kommando: g.kommando }));
        expect(kampfVerlauf(a, zuege).ergebnis).toEqual(e);
      }
    });

    it('Piloten-Reihenfolge und Kampfdauer im K.-o.-Modus: Zufall < sauber < aufmerksam < ideal, ~4–7 Gänge', () => {
      let gaenge = 0, n = 0;
      const siege = { zufall: 0, sauber: 0, aufmerksam: 0, ideal: 0 };
      for (const art of SPIEL_ARTEN) {
        for (let seed = 1; seed <= 30; seed++) {
          const a = probeKampfaufgabe({ seed, ringregel: null, art: 'ko', eigen: NPC_ARTWERTE[art], gegnerart: art, fuehrung: 0.6 });
          for (const p of ['zufall', 'sauber', 'aufmerksam', 'ideal'] as const) {
            const z = simuliereKampf(a, p === 'aufmerksam' ? aufmerksamerZug : erzeugePilot(p, seed * 7 + 1));
            if (z.ergebnis!.sieger === 'eigen') siege[p]++;
            if (p === 'aufmerksam') { gaenge += z.gaenge.length; n++; }
          }
        }
      }
      expect(siege.zufall).toBeLessThan(siege.sauber);
      expect(siege.sauber).toBeLessThan(siege.aufmerksam);
      expect(siege.aufmerksam).toBeLessThan(siege.ideal);
      const schnitt = gaenge / n;
      expect(schnitt).toBeGreaterThanOrEqual(3.5);
      expect(schnitt).toBeLessThanOrEqual(7.5);
    });

    it('Übungskampf am Kampfring unterstützt K.-o.-Modus neutral ohne Ringregel', () => {
      const { s, ids } = kampfstall(3);
      const mitRing = baueAus(s, 'kampfring');
      const lauf = uebungslauf(mitRing, ids[0]!, { disziplin: 'kampf', art: 'ko', ringregel: null, gegnerId: ids[1]!, fuehrung: 'ki' });
      expect(lauf.aufgabe.disziplin).toBe('kampf');
      if (lauf.aufgabe.disziplin !== 'kampf') throw new Error('kein Kampf');
      expect(lauf.aufgabe.aufgabe.art).toBe('ko');
      expect(lauf.aufgabe.aufgabe.ringregel).toBeNull();
      const sim = simuliereKampf(lauf.aufgabe.aufgabe, erzeugePilot('sauber', 1));
      const erg = uebungsErgebnis(lauf, { zuege: sim.gaenge.map((g) => ({ kommando: g.kommando })) });
      expect(erg.p).toBeGreaterThanOrEqual(0);
      expect(erg.p).toBeLessThanOrEqual(1);
    });
  });
});
