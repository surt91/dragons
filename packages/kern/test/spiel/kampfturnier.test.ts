/**
 * Kampfturnier in Woche 11 (ADR 0034): Setzliste aus der Halbjahrestabelle, K.-o.-Baum (Viertelfinale → Halbfinale →
 * Finale), volle Kraft je Runde, Verlängerungsgang nach sieben Gängen, Blessur nur bei Ausscheiden ab 2 Bändern
 * Rückstand, eigene Nennungs-/Selbstführungsregeln, Turnierpokal (mit Altstand-Verträglichkeit), Rivalen und Ausschnitt.
 */
import { describe, expect, it } from 'vitest';
import {
  AUFLOESUNG, CHAMPION_SIEGE, KAMPF, KAMPFLIGA, KOMMANDO, KOMMANDOS, type Kampfaufgabe, type Kommando, LIGEN, NENNUNGSLIMIT,
  RIVALEN_MIT_GESICHT, SELBST_GEFUEHRT_JE_FESTTAG, SPIELTAG_WOCHEN, TURNIER_PAARUNGEN, TURNIERRUNDE, TURNIERRUNDEN,
  type Spielstand, type TurnierErgebnis, WETTBEWERBSMODUS, anschlagbrett, belegtNennung, bereiteStartVor, deserialisiere,
  ehrentitel, einerJeGestuet, festtageImJahr, kampf, kampfVerlauf, koSieger, ligatabelle, ligatabelleBisWoche, nennungen,
  offeneSelbstStarts, pokale, preiseAmFesttag, pruefeSelbstFuehren, pruefeStart, rivaleBegegnet, schonungsGrund,
  selbstGruppe, serialisiere, spielplan, startvorbereitung, trophaeen, trophaeenGroesse, turnierSetzliste,
  turnierStatusImJahr, turnierViertelfinalGegner, werteStartAus, werteTurnierRundeAus, zeitungsausschnitte, zuchtRufDeckel,
  type Veranstaltung,
} from '../../src/index.ts';
import { fuegeTierHinzu, leeresGestuet, reich } from './hilfen.ts';

declare const process: {
  getBuiltinModule(id: 'node:fs'): { readFileSync(pfad: string, kodierung: 'utf8'): string };
  getBuiltinModule(id: 'node:url'): { fileURLToPath(url: string): string };
};
const ORDNER = process.getBuiltinModule('node:url').fileURLToPath(import.meta.url).replace(/[^/\\]+$/, 'staende/');

const { erzeugePilot, spieleKampf } = kampf;

function turnierTag(jahr = 1) {
  return festtageImJahr(jahr).find((f) => f.veranstaltungen.some((v) => v.modus === 'turnier'))!;
}

function turnierVeranstaltung(liga: Veranstaltung['liga'], jahr = 1): Veranstaltung {
  return turnierTag(jahr).veranstaltungen.find((v) => v.modus === 'turnier' && v.liga === liga)!;
}

function spieltagVeranstaltung(liga: Veranstaltung['liga'], n: number, jahr = 1): Veranstaltung {
  const f = festtageImJahr(jahr).find((x) => x.wocheImJahr === SPIELTAG_WOCHEN[n])!;
  return f.veranstaltungen.find((v) => v.liga === liga && v.disziplin === 'kampf')!;
}

function mitKaempfern(seed = 10, anzahl = 5): { s: Spielstand; ids: string[] } {
  const tag = turnierTag(1);
  let s: Spielstand = { ...reich(leeresGestuet(seed)), woche: tag.woche };
  const ids: string[] = [];
  for (let i = 0; i < anzahl; i++) {
    const r = fuegeTierHinzu(s, { art: 'glutdrache', geschlecht: 'maennlich', alter: 70 });
    s = r.stand;
    ids.push(r.id);
  }
  return { s, ids };
}

function kaempfer(w: number): kampf.Kaempfer {
  return {
    werte: { vorstoss: w, abwehr: w, ausweichen: w, odem: w, kraft: 100, erholung: 10, mut: 50 },
    kosten: { vorstoss: KOMMANDO.vorstoss.kosten, abwehr: KOMMANDO.abwehr.kosten, ausweichen: KOMMANDO.ausweichen.kosten, odem: KOMMANDO.odem.kosten },
    auge: 0,
  };
}

function koAufgabe(seed: number, eigen: kampf.Kaempfer, gegner: kampf.Kaempfer, gewichte?: Partial<Record<Kommando, number>>): Kampfaufgabe {
  return {
    ringregel: 'draengen',
    seed,
    ko: true,
    eigen,
    gegner: {
      ...gegner,
      neigung: {
        gewichte: { vorstoss: 0, abwehr: 1, ausweichen: 0, odem: 0, ...gewichte },
        finte: 0,
        verrat: 1,
      },
      fuehrung: 0.5,
    },
  };
}

describe('Wettbewerbsmodus und Woche 11', () => {
  it('Woche 11 trägt das Kampfturnier als Meisterschaft (1,5× Preisgeld); Spieltage lassen Woche 11 frei', () => {
    const f = turnierTag(1);
    expect(f.wocheImJahr).toBe(11);
    expect(f.meisterschaft).toBe(true);
    expect(SPIELTAG_WOCHEN).not.toContain(11);
    const v = turnierVeranstaltung('dorf');
    expect(v.modus).toBe('turnier');
    expect(v.meisterschaft).toBe(true);
    expect(v.preisgeld.map((x) => Math.round(x))).toEqual(
      LIGEN.dorf.preisgeld.map((x) => Math.round(x * 1.5)),
    );
    expect(WETTBEWERBSMODUS.turnier).toMatchObject({ inLigatabelle: false, belegtNennung: false, einerJeGestuet: true, selbstGruppe: 'kampf' });
  });

  it('Nennung belegt keinen Festtagsplatz, erlaubt maximal 1 je Gestüt und Selbstführung zusätzlich zum Feldstart', () => {
    const { s, ids } = mitKaempfern(12, 5);
    const f = turnierTag(1);
    expect(belegtNennung('turnier')).toBe(false);
    expect(einerJeGestuet('turnier')).toBe(true);
    expect(selbstGruppe('turnier')).toBe('kampf');
    expect(SELBST_GEFUEHRT_JE_FESTTAG).toEqual({ feld: 1, kampf: 1 });

    // Alle 3 Feldnennungen füllen (davon eine selbst geführt)
    const feld = f.veranstaltungen.filter((v) => v.liga === 'dorf' && v.modus === 'feld');
    let t = s;
    let i = 0;
    for (const v of feld) {
      if (i >= NENNUNGSLIMIT) break;
      if (pruefeStart(t, v.id, ids[i]!) !== null) continue;
      t = bereiteStartVor(t, v.id, ids[i]!, { fuehrung: i === 0 ? 'selbst' : 'personal' }).stand;
      i++;
    }
    expect(nennungen(t, f.id).frei).toBe(0);

    // Turniernennung mit 4. Drache geht trotzdem selbst geführt
    const tv = turnierVeranstaltung('dorf');
    expect(pruefeStart(t, tv.id, ids[3]!)).toBeNull();
    expect(pruefeSelbstFuehren(t, tv.id)).toBeNull();
    const r = bereiteStartVor(t, tv.id, ids[3]!);
    expect(r.vorbereitung.fuehrung).toBe('selbst');
    expect(nennungen(r.stand, f.id).frei).toBe(0);
    expect(offeneSelbstStarts(r.stand, f.id)).toHaveLength(2);

    // Ein weiterer eigener Starter im selben Turnier ist gesperrt; ein schon gestarteter Drache darf auch in anderer Liga nicht
    expect(pruefeStart(r.stand, tv.id, ids[4]!)).toMatch(/je Gestüt/i);
    expect(pruefeStart(r.stand, turnierVeranstaltung('regional').id, ids[0]!)).not.toBeNull();
  });
});

describe('Setzliste und Paarungen', () => {
  it('Setzliste kommt aus ligatabelleBisWoche (ohne Woche 11+) und paart 1-8, 4-5, 2-7, 3-6', () => {
    expect(TURNIER_PAARUNGEN).toEqual([[0, 7], [3, 4], [1, 6], [2, 5]]);
    const { s } = mitKaempfern(4, 2);
    const v = turnierVeranstaltung('dorf', 1);
    const vorW11 = ligatabelleBisWoche(s, 'dorf', 1, v.woche);
    const liste = turnierSetzliste(s, 'dorf', v.woche);
    expect(liste).toHaveLength(KAMPFLIGA.gestuete);
    expect(liste.map((e) => e.team)).toEqual(vorW11.zeilen.map((z) => z.team));

    // Spätere Ligakämpfe nach Woche 11 verändern die Setzliste von Woche 11 nicht
    const spaeter = spieltagVeranstaltung('dorf', 6, 1);
    const mitSpaet: Spielstand = {
      ...s,
      woche: spaeter.woche,
      wettbewerb: {
        ...s.wettbewerb,
        ergebnisse: [{
          startId: 'SP1', veranstaltungId: spaeter.id, veranstaltung: spaeter.name, liga: 'dorf', disziplin: 'kampf',
          festtag: spaeter.festtag, meisterschaft: false, fuehrung: 'selbst', drachenId: 'D-X', woche: spaeter.woche,
          p: 0.9, quelleP: 'spieler', ergebnis: 120, direkt: true, teilnehmer: 2, rangliste: [], preisgeld: 0, rufAenderung: 0, erfahrung: 0,
          zweikampf: { gegnerErgebnis: 10, baender: { eigen: 3, gegner: 0 } },
          ligakampf: { gegner: { name: 'G', gestuet: 'R', art: 'glutdrache' }, ausgang: 'sieg' },
        }],
      },
    };
    expect(turnierSetzliste(mitSpaet, 'dorf', v.woche)).toEqual(liste);
    const voll = ligatabelle(mitSpaet, 'dorf', 1);
    expect(voll.zeilen.find((z) => z.eigen)!.siege).toBe(1);
    expect(vorW11.zeilen.find((z) => z.eigen)!.siege).toBe(0);
    const qf = turnierViertelfinalGegner(s, v);
    expect(qf.teilnehmer).toHaveLength(8);
  });
});

describe('Verlängerungsgang und K.-o.-Tiebreak', () => {
  it('nach 7 unentschiedenen Gängen folgt im K.-o.-Modus ein Verlängerungsgang bis zum nächsten Band; bei Cap entscheidet Wertung, dann Setzplatz', () => {
    // 7x Unentschieden (abwehr vs abwehr bei exakt gleichen Werten), danach Cap nach 5 Verlängerungsgängen
    const aCap = koAufgabe(1, kaempfer(60), kaempfer(60), { abwehr: 1 });
    const zCap = kampfVerlauf(aCap, Array.from({ length: KAMPF.gaenge + KAMPF.verlaengerungMax }, () => ({ kommando: 'abwehr' as const })));
    expect(zCap.vorbei).toBe(true);
    expect(zCap.gaenge).toHaveLength(KAMPF.gaenge + KAMPF.verlaengerungMax);
    expect(zCap.eigen.baender).toBe(KAMPF.baender);
    expect(zCap.gegner.baender).toBe(KAMPF.baender);
    expect(koSieger(zCap, true)).toBe('eigen');
    expect(koSieger(zCap, false)).toBe('gegner');

    // Reißt in Verlängerungsgang 1 ein Band ab (Sieger-Kommando gegen Abwehr), endet der Kampf sofort
    const siegGegenAbwehr = KOMMANDOS.find((k) => {
      const p = AUFLOESUNG[k].abwehr;
      return p.art === 'vergleich' && p.vorteil === 'ich';
    })!;
    const zSudden = kampfVerlauf(
      aCap,
      [
        ...Array.from({ length: KAMPF.gaenge }, () => ({ kommando: 'abwehr' as const })),
        { kommando: siegGegenAbwehr },
      ],
    );
    expect(zSudden.vorbei).toBe(true);
    expect(zSudden.gaenge).toHaveLength(KAMPF.gaenge + 1);
    expect(zSudden.eigen.baender).toBe(KAMPF.baender);
    expect(zSudden.gegner.baender).toBe(KAMPF.baender - 1);
    expect(koSieger(zSudden, false)).toBe('eigen');

    // Bei Bandgleichstand zählt vor dem Setzplatz die höhere Wertung
    const sim = spieleKampf(koAufgabe(3, kaempfer(60), kaempfer(60), { abwehr: 1 }), () => 'abwehr');
    expect(sim.vorbei).toBe(true);
    expect(sim.gaenge.length).toBeLessThanOrEqual(KAMPF.gaenge + KAMPF.verlaengerungMax);
    const zEigenWertung = { ...zCap, ergebnis: { ...zCap.ergebnis!, wertung: { eigen: 50, gegner: 40 } } };
    expect(koSieger(zEigenWertung, false)).toBe('eigen');
  });
});

describe('Rundenfortschritt, Zwischenspeichern und Ergebnis', () => {
  it('spielt Viertelfinale → Halbfinale → Finale mit gespeicherten Zwischenrunden und voller Kraft je Runde; Sieger holt Turnierpokal & Meistertitel ohne Blessur', () => {
    const tag = turnierTag(1);
    const stark = fuegeTierHinzu(
      { ...reich(leeresGestuet(20)), woche: tag.woche },
      {
        art: 'glutdrache',
        geschlecht: 'maennlich',
        alter: 70,
        entwicklung: 100,
        aenderung: { erfahrung: { schau: 0, rennen: 0, zielschiessen: 0, kampf: 150 } },
      },
    );
    let s = stark.stand;
    const id = stark.id;
    const tv = turnierVeranstaltung('dorf');
    const vor = bereiteStartVor(s, tv.id, id);
    s = vor.stand;
    const startId = vor.vorbereitung.start.id;

    // Zu Beginn steht Runde 'viertelfinale' mit 4 Spielen im offenen Start
    const offen0 = s.wettbewerb.offeneStarts.find((x) => x.id === startId)!;
    expect(offen0.turnier?.runde).toBe('viertelfinale');
    expect(offen0.turnier?.spiele).toHaveLength(4);

    // Drei Runden spielen und Zwischenstand über serialisiere/deserialisiere sichern
    for (const erwarteteRunde of TURNIERRUNDEN) {
      s = deserialisiere(serialisiere(s));
      const vb = startvorbereitung(s, startId);
      expect(vb.aufgabe.disziplin).toBe('kampf');
      if (vb.aufgabe.disziplin !== 'kampf') throw new Error('kein Kampf');
      // Jede Runde startet mit voller Ausgangs-Kraft und Bändern, Turnier-K.O.-Flag ist gesetzt
      expect(vb.aufgabe.aufgabe.ko).toBe(true);
      expect(vb.start.turnier?.runde).toBe(erwarteteRunde);
      const kampfSim = spieleKampf(vb.aufgabe.aufgabe, erzeugePilot('ideal', 77));
      expect(koSieger(kampfSim, true)).toBe('eigen');
      const zuege = kampfSim.gaenge.map((g) => ({ kommando: g.kommando, ...(g.auge ? { auge: true as const } : {}) }));
      const erg = werteTurnierRundeAus(s, startId, { zuege });
      if (erwarteteRunde !== 'finale') {
        expect(erg.weiter).toBe(true);
        if (!erg.weiter) throw new Error('sollte weitergehen');
        s = erg.stand;
        expect(s.wettbewerb.offeneStarts.some((x) => x.id === startId)).toBe(true);
        expect(s.wettbewerb.ergebnisse.some((e) => e.startId === startId)).toBe(false);
      } else {
        expect(erg.weiter).toBe(false);
        if (erg.weiter) throw new Error('Finale muss enden');
        s = erg.stand;
        expect(erg.ergebnis.platz).toBe(1);
        expect(erg.ergebnis.turnier?.ausgeschiedenIn).toBeUndefined();
        expect(erg.ergebnis.turnier?.spiele).toHaveLength(7);
        expect(schonungsGrund(s, id)).toBeNull();
      }
    }

    // werteStartAus wertet auch ein Kampfturnier per Personal vollständig über alle Runden aus
    const { s: s2, ids: ids2 } = mitKaempfern(21, 2);
    const v2 = bereiteStartVor(s2, tv.id, ids2[0]!);
    const perPersonal = werteStartAus(v2.stand, v2.vorbereitung.start.id, 'coach');
    expect(perPersonal.ergebnis.turnier?.spiele).toHaveLength(7);
    expect(perPersonal.ergebnis.platz).toBeOneOf([1, 2, 3, 5]);

    // Trophäe: Turnierpokal (nicht alter Meisterpokal), Meistertitel, Preis am Festtag
    const tp = trophaeen(s).find((t) => t.art === 'turnierpokal');
    expect(tp).toBeDefined();
    expect(tp!.schluessel).toBe(`turnier:${tv.id}`);
    expect(trophaeen(s).some((t) => t.art === 'meisterpokal' && t.schluessel.includes(tv.id))).toBe(false);
    expect(ehrentitel({ ...s, woche: s.woche + 1 }, id)).toEqual(['Dorfmeister im Kampf']);
    expect(preiseAmFesttag(s, tv.festtag).some((p) => p.trophaee.art === 'turnierpokal')).toBe(true);

    // Rivalenbegegnungen über gekämpfte Turnier-Runden + Turnierstatus im Jahr
    const sNaechste = { ...s, woche: s.woche + 1 };
    const status = turnierStatusImJahr(sNaechste, 'dorf', 1)!;
    expect(status.eigen).toBe(true);
    expect(status.sieger.eigen).toBe(true);
    const gegnerIds = status.ergebnis.spiele
      .filter((m) => m.sieger !== undefined)
      .flatMap((m) => [status.ergebnis.teilnehmer[m.teilnehmer[0]]!, status.ergebnis.teilnehmer[m.teilnehmer[1]]!])
      .filter((t) => t.rivale)
      .map((t) => t.rivale!);
    expect(gegnerIds.some((r) => rivaleBegegnet(sNaechste, r))).toBe(true);

    // Gewinnt ein bekannter Rivale mit Gesicht das Turnier, erscheint in Woche 12 der Zeitungsausschnitt 'turnier'
    let gefundenerAusschnitt = false;
    for (let seed = 1; seed <= 30 && !gefundenerAusschnitt; seed++) {
      const fW11 = turnierVeranstaltung('dorf');
      const basis = fuegeTierHinzu({ ...reich(leeresGestuet(seed)), woche: fW11.woche + 1 }, { art: 'glutdrache', geschlecht: 'maennlich', alter: 70 });
      const st = turnierStatusImJahr(basis.stand, 'dorf', 1);
      const gewinner = st?.sieger.rivale;
      if (!gewinner || !RIVALEN_MIT_GESICHT.includes(gewinner)) continue;
      const spieltagGegenSieger = spielplan(basis.stand, 'dorf', 1).find((x) => x.gegner.rivale === gewinner && x.woche > fW11.woche);
      if (!spieltagGegenSieger) continue;
      const amTag = { ...basis.stand, woche: spieltagGegenSieger.woche };
      const vorLiga = bereiteStartVor(amTag, spieltagGegenSieger.veranstaltungId, basis.id);
      const nachLiga = werteStartAus(vorLiga.stand, vorLiga.vorbereitung.start.id, 'coach').stand;
      const sNachW11 = { ...nachLiga, woche: fW11.woche + 1 };
      expect(rivaleBegegnet(sNachW11, gewinner)).toBe(true);
      gefundenerAusschnitt = zeitungsausschnitte(sNachW11).some((a) => a.anlass === 'turnier' && a.rivale === gewinner);
    }
    expect(gefundenerAusschnitt).toBe(true);
  });

  it('Ausscheiden im Viertelfinale beendet das Turnier (Platz 5), simuliert Restbaum und schont nur bei Rückstand >= 2 Bändern', () => {
    // Mehrere Seeds, sodass schwache Kämpfer mit >=2 bzw. <=1 Band Rückstand ausscheiden
    let klarVerlorenBlessuren = 0;
    let knappVerlorenBlessuren = 0;
    let ersterAus: TurnierErgebnis | null = null;
    const tag = turnierTag(1);
    for (let seed = 30; seed < 70; seed++) {
      const { stand: schwach, id } = fuegeTierHinzu(
        { ...reich(leeresGestuet(seed)), woche: tag.woche },
        { art: 'funkendrache', geschlecht: 'weiblich', alter: 20, entwicklung: 1 },
      );
      const tv = turnierVeranstaltung('dorf');
      const vor = bereiteStartVor(schwach, tv.id, id);
      const vb = startvorbereitung(vor.stand, vor.vorbereitung.start.id);
      if (vb.aufgabe.disziplin !== 'kampf') throw new Error('kein Kampf');
      const a = vb.aufgabe.aufgabe;
      const simSchwach = spieleKampf(a, erzeugePilot('zufall', seed));
      const zuege = simSchwach.gaenge.map((g) => ({ kommando: g.kommando, ...(g.auge ? { auge: true as const } : {}) }));
      const aus = werteTurnierRundeAus(vor.stand, vor.vorbereitung.start.id, { zuege });
      if (aus.weiter) continue;
      ersterAus ??= aus.ergebnis.turnier ?? null;
      const diff = simSchwach.gegner.baender - simSchwach.eigen.baender;
      const geschont = schonungsGrund(aus.stand, id) !== null;
      if (diff >= 2 && geschont) klarVerlorenBlessuren++;
      if (diff <= 1 && geschont) knappVerlorenBlessuren++;
      if (aus.ergebnis.turnier?.ausgeschiedenIn === 'viertelfinale') {
        expect(aus.ergebnis.platz).toBe(5);
        expect(aus.ergebnis.turnier.spiele).toHaveLength(7);
      }
    }
    expect(ersterAus).not.toBeNull();
    expect(knappVerlorenBlessuren).toBe(0);
    expect(klarVerlorenBlessuren).toBeGreaterThan(0);
  });

  it('Trophäengröße, Rosette für Platz 2/3, Legacy-Stand (version-6-kampfrangliste.json) und ohne-uns-Simulation in Woche > 11', () => {
    expect(trophaeenGroesse({ art: 'turnierpokal', liga: 'dorf' }).nurOben).toBe(false);
    expect(trophaeenGroesse({ art: 'turnierpokal', liga: 'regional' }).nurOben).toBe(true);
    expect(trophaeenGroesse({ art: 'turnierpokal', liga: 'koeniglich' }).nurOben).toBe(true);
    expect(TURNIERRUNDE.finale.name).toBe('Finale');

    const alt = deserialisiere(process.getBuiltinModule('node:fs').readFileSync(`${ORDNER}version-6-kampfrangliste.json`, 'utf8'));
    const altMeister = trophaeen(alt).filter((t) => t.art === 'meisterpokal');
    expect(altMeister.length).toBeGreaterThanOrEqual(0);
    // Alter Stand hat turnier=undefined → niemals turnierpokal
    expect(trophaeen(alt).some((t) => t.art === 'turnierpokal')).toBe(false);

    // Ohne eigenen Turnierstart simuliert turnierStatusImJahr ab Woche > 11 deterministisch
    const { s } = mitKaempfern(5, 1);
    const tv = turnierVeranstaltung('dorf');
    expect(turnierStatusImJahr(s, 'dorf', 1)).toBeNull();
    const danach = turnierStatusImJahr({ ...s, woche: tv.woche + 1 }, 'dorf', 1);
    expect(danach).not.toBeNull();
    expect(danach!.eigen).toBe(false);
    expect(danach!.ergebnis.spiele).toHaveLength(7);

    // Rivalenbilanz und zuchtRufDeckel lesen Platz 1..3 eines Turnierergebnisses wie erwartet
    const { s: s1, ids } = mitKaempfern(15, 1);
    const vReg = turnierVeranstaltung('regional');
    const basis: Spielstand = {
      ...s1,
      woche: vReg.woche,
      gestuet: { ...s1.gestuet, ruf: LIGEN.dorf.rufBis },
      wettbewerb: {
        ...s1.wettbewerb,
        ergebnisse: [{
          startId: 'T-ZWEITER',
          veranstaltungId: vReg.id,
          veranstaltung: vReg.name,
          liga: 'regional',
          disziplin: 'kampf',
          festtag: vReg.festtag,
          meisterschaft: true,
          fuehrung: 'selbst',
          drachenId: ids[0]!,
          woche: vReg.woche,
          p: 0.8,
          quelleP: 'spieler',
          ergebnis: 90,
          platz: 2,
          teilnehmer: 8,
          rangliste: [],
          preisgeld: 100,
          rufAenderung: 1,
          erfahrung: 5,
          turnier: turnierStatusImJahr({ ...s1, woche: tv.woche + 1 }, 'regional', 1)!.ergebnis,
        }],
      },
    };
    const ros = trophaeen(basis).find((t) => t.schluessel === 'stapel:regional:kampf:2');
    expect(ros?.art).toBe('rosette');
    expect(zuchtRufDeckel(basis)).toBe(Math.min(60, LIGEN.regional.rufBis));
    expect(pokale(basis)).toHaveLength(1);
    expect(anschlagbrett(basis).heute).toBe(true);
    expect(zeitungsausschnitte(basis)).toBeDefined();
  });
});
