import { describe, expect, it } from 'vitest';
import {
  FARBSCHLAG, LIGEN, RUF, type Spielstand, type StartErgebnis, VERMITTLUNG, ZUCHTBUCH, bereiteStartVor, festtageImJahr, ligaRuf,
  RUF_JE_FESTTAG_TEXT, rufDeckelText, setzeGenotyp, veranstaltungFuer, vermittleDrache, werteStartAus, zuchtRuf, zuchtRufDeckel, zuchtRufText,
} from '../../src/index.ts';
import { fuegeTierHinzu, leeresGestuet } from './hilfen.ts';

/** Gestüt mit einem überlegenen Renn-Wyvern in der Woche des ersten Festtags; Ruf nach Wahl. */
function sieger(ruf: number): { s: Spielstand; id: string } {
  let s: Spielstand = { ...leeresGestuet(5), woche: festtageImJahr(1)[0]!.woche };
  const r = fuegeTierHinzu(s, { art: 'wyvern', geschlecht: 'maennlich', entwicklung: 1 });
  s = r.stand;
  let d = s.drachen[r.id]!;
  for (const l of ['SPD', 'AGI', 'END']) d = { ...d, genom: setzeGenotyp(d.genom, l, ['h5', 'h5']) };
  return { s: { ...s, drachen: { ...s.drachen, [d.id]: d }, gestuet: { ...s.gestuet, ruf } }, id: d.id };
}

function siegImRennen(ruf: number, liga: 'dorf' | 'regional' = 'dorf') {
  const { s, id } = sieger(ruf);
  const v = festtageImJahr(1)[0]!.veranstaltungen.find((x) => x.liga === liga && x.disziplin === 'rennen')!;
  const a = bereiteStartVor(s, v.id, id);
  return werteStartAus(a.stand, a.vorbereitung.start.id, 1);
}

/** Ein erfundenes eigenes Podest in einer Liga (für den Deckel aus Zucht und Handel). */
function podest(s: Spielstand, liga: StartErgebnis['liga']): Spielstand {
  const e: StartErgebnis = {
    startId: 'S-probe', veranstaltungId: `J1-W5-${liga}-schau`, veranstaltung: 'Probe', liga, disziplin: 'schau', festtag: 'J1-W5',
    meisterschaft: false, fuehrung: 'personal', drachenId: 'T1', woche: 4, p: 0.5, quelleP: 'coach', ergebnis: 80, platz: 3,
    teilnehmer: 8, rangliste: [], preisgeld: 0, rufAenderung: 0, erfahrung: 0,
  };
  return { ...s, wettbewerb: { ...s.wettbewerb, ergebnisse: [...s.wettbewerb.ergebnisse, e] } };
}

describe('Ruf-Deckel der Ligen', () => {
  it('Platzierungen bringen Ruf nur unter dem Deckel ihrer Liga (Dorf 25, Regional 60, Königlich 100) und höchstens bis dahin', () => {
    expect([LIGEN.dorf.rufBis, LIGEN.regional.rufBis, LIGEN.koeniglich.rufBis]).toEqual([25, 60, 100]);
    expect(ligaRuf(10, 'dorf', 1)).toEqual({ ruf: 1, gedeckelt: false });
    expect(ligaRuf(24, 'dorf', 2)).toEqual({ ruf: 1, gedeckelt: true });
    expect(ligaRuf(25, 'dorf', 1)).toEqual({ ruf: 0, gedeckelt: true });
    expect(ligaRuf(25, 'regional', 1)).toEqual({ ruf: 1, gedeckelt: false });
    expect(ligaRuf(60, 'regional', 1)).toEqual({ ruf: 0, gedeckelt: true });
    expect(ligaRuf(99, 'koeniglich', 2)).toEqual({ ruf: 1, gedeckelt: true });
    expect(ligaRuf(30, 'dorf', 0)).toEqual({ ruf: 0, gedeckelt: false });
    expect(rufDeckelText(24, 'dorf')).toBeNull();
    expect(rufDeckelText(25, 'dorf')).toBe('Die Dorfliga macht ein Gestüt nur bis Ruf 25 bekannter – mehr Ruf bringt erst die Regionalliga.');
    expect(rufDeckelText(60, 'regional')).toMatch(/bis Ruf 60 bekannter – mehr Ruf bringt erst die Königliche Liga\.$/);
    expect(rufDeckelText(100, 'koeniglich')).toBe('Die Königliche Liga macht ein Gestüt nur bis Ruf 100 bekannter.');
  });

  it('ein Sieg in der Dorfliga ab Ruf 25: kein Ruf, das Ergebnis merkt es, die Urkunde sagt es', () => {
    const unten = siegImRennen(10);
    expect(unten.ergebnis).toMatchObject({ platz: 1, rufAenderung: LIGEN.dorf.ruf[0] });
    expect(unten.ergebnis.rufGedeckelt).toBeUndefined();
    expect(unten.stand.post.at(-1)!.text).toMatch(/Ihr Ruf steigt um 1\./);

    const oben = siegImRennen(25);
    expect(oben.ergebnis).toMatchObject({ platz: 1, rufAenderung: 0, rufGedeckelt: true });
    expect(oben.stand.gestuet.ruf).toBe(25);
    const urkunde = oben.stand.post.at(-1)!;
    expect(urkunde.art).toBe('urkunde');
    expect(urkunde.text).toMatch(/Ruf bringt der Sieg nicht mehr: Die Dorfliga macht ein Gestüt nur bis Ruf 25 bekannter/);
    // In der Regionalliga zählt derselbe Sieg.
    expect(siegImRennen(25, 'regional').ergebnis.rufAenderung).toBe(LIGEN.regional.ruf[0]);
  });

  it('je Festtag gibt es Ruf nur einmal, für den besten eigenen Platz', () => {
    const { s, id } = sieger(10);
    const f = festtageImJahr(1)[0]!;
    // Ein anderer eigener Drache hat an diesem Festtag schon gesiegt und Ruf bekommen.
    const frueher: StartErgebnis = {
      ...podest(s, 'dorf').wettbewerb.ergebnisse[0]!, veranstaltungId: veranstaltungFuer(s, f.id, 'dorf', 'schau', id)!.id, festtag: f.id,
      woche: f.woche, platz: 1, rufAenderung: 1,
    };
    const mit: Spielstand = { ...s, wettbewerb: { ...s.wettbewerb, ergebnisse: [frueher] } };
    const v = f.veranstaltungen.find((x) => x.liga === 'dorf' && x.disziplin === 'rennen')!;
    const a = bereiteStartVor(mit, v.id, id);
    const r = werteStartAus(a.stand, a.vorbereitung.start.id, 1);
    expect(r.ergebnis).toMatchObject({ platz: 1, rufAenderung: 0, rufAmFesttagVergeben: true });
    expect(r.ergebnis.rufGedeckelt).toBeUndefined();
    expect(r.stand.gestuet.ruf).toBe(10);
    expect(r.stand.post.at(-1)!.text).toContain(RUF_JE_FESTTAG_TEXT);
    // An einem anderen Festtag zählt der Sieg wieder.
    expect(siegImRennen(10).ergebnis.rufAenderung).toBe(1);
  });

  it('Ruf aus Zucht und Handel reicht bis zum Deckel der höchsten Liga mit einem Podest (ohne Podest: 25)', () => {
    const s = leeresGestuet(3);
    expect(zuchtRufDeckel(s)).toBe(25);
    expect(zuchtRufDeckel(podest(s, 'dorf'))).toBe(25);
    expect(zuchtRufDeckel(podest(s, 'regional'))).toBe(60);
    // Über 60 zählt nur die Königliche Liga.
    expect(zuchtRufDeckel(podest(podest(s, 'regional'), 'koeniglich'))).toBe(RUF.zuchtHoechstens);
    expect(zuchtRufText({ ...podest(s, 'koeniglich'), gestuet: { ...s.gestuet, ruf: 60 } })).toMatch(/nur bis Ruf 60 bekannter – darüber zählen nur Erfolge in der Königlichen Liga/);
    const bei = (ruf: number, x: Spielstand = s) => ({ ...x, gestuet: { ...x.gestuet, ruf } });
    expect(zuchtRuf(bei(10), FARBSCHLAG.ruf)).toEqual({ ruf: FARBSCHLAG.ruf, gedeckelt: false });
    expect(zuchtRuf(bei(20), FARBSCHLAG.ruf)).toEqual({ ruf: 5, gedeckelt: true });
    expect(zuchtRuf(bei(25), ZUCHTBUCH.erfolgRuf)).toEqual({ ruf: 0, gedeckelt: true });
    expect(zuchtRuf(bei(25, podest(s, 'regional')), ZUCHTBUCH.erfolgRuf).ruf).toBe(ZUCHTBUCH.erfolgRuf);
    // Rufverlust gilt immer.
    expect(zuchtRuf(bei(30), -1)).toEqual({ ruf: -1, gedeckelt: false });
    expect(zuchtRufText(bei(25))).toMatch(/nur bis Ruf 25 bekannter – erst ein Podestplatz in der Regionalliga öffnet mehr/);
  });

  it('Vermittlung über dem Deckel: Erlös ja, Ruf nein', () => {
    let s: Spielstand = leeresGestuet(4);
    const r = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'weiblich' });
    s = { ...r.stand, gestuet: { ...r.stand.gestuet, ruf: 25 } };
    const v = vermittleDrache(s, r.id);
    expect(v).toMatchObject({ rufAenderung: 0, rufGedeckelt: true });
    expect(v.erloes).toBeGreaterThan(0);
    expect(v.stand.gestuet.ruf).toBe(25);
    const mitPodest = vermittleDrache(podest(s, 'regional'), r.id);
    expect(mitPodest).toMatchObject({ rufAenderung: VERMITTLUNG.ruf, rufGedeckelt: false });
  });
});
