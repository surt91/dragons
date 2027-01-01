import { describe, expect, it } from 'vitest';
import {
  CHAMPION_MEISTERSCHAFTEN, DISZIPLINEN, LIGA_REIHENFOLGE, championWeg, championtitel, type Disziplin, type Liga, type Spielstand, type StartErgebnis, ehrentitel, preiseAmFesttag, preiseDerEhrung,
  trophaeen, trophaeenAnlass, trophaeenHerkunft, absoluteWoche, meisterschaftsWoche,
} from '../../src/index.ts';
import { leeresGestuet } from './hilfen.ts';

let nummer = 0;
/** Ein gespeichertes Ergebnis mit dem Nötigsten für Pokale. */
function ergebnis(liga: Liga, disziplin: Disziplin, platz: number, woche: number, drachenId = 'D1', meisterschaft = false): StartErgebnis {
  nummer++;
  return {
    startId: `S${nummer}`, veranstaltungId: `J1-W${woche}-${liga}-${disziplin}-${nummer}`, veranstaltung: `Fest ${nummer}`, liga, disziplin,
    festtag: `J1-W${woche}`, meisterschaft, fuehrung: 'selbst', drachenId, woche, p: 0.5, quelleP: 'spieler', ergebnis: 50, platz,
    teilnehmer: 8, rangliste: [], preisgeld: 0, rufAenderung: 0, erfahrung: 0,
  };
}

function mitErgebnissen(...ergebnisse: StartErgebnis[]): Spielstand {
  const s = leeresGestuet();
  return { ...s, wettbewerb: { ...s.wettbewerb, ergebnisse } };
}

describe('Trophäen: Stapel und Auswahl', () => {
  it('gleiche Liga, Disziplin und Platz bilden einen Stapel mit Anzahl; Platz 4 gibt nichts', () => {
    const s = mitErgebnissen(
      ergebnis('dorf', 'schau', 1, 1, 'D1'), ergebnis('dorf', 'schau', 1, 4, 'D2'), ergebnis('dorf', 'schau', 1, 7, 'D1'),
      ergebnis('dorf', 'schau', 2, 10), ergebnis('dorf', 'rennen', 1, 13), ergebnis('dorf', 'schau', 4, 16),
    );
    const t = trophaeen(s);
    expect(t.map((x) => [x.schluessel, x.anzahl])).toEqual([
      ['stapel:dorf:rennen:1', 1], ['stapel:dorf:schau:1', 3], ['stapel:dorf:schau:2', 1],
    ]);
    const pokal = t.find((x) => x.schluessel === 'stapel:dorf:schau:1')!;
    expect(pokal).toMatchObject({ art: 'pokal', stufe: 'gold', name: 'Dorfschau, Platz 1', woche: 7, einzelstueck: false });
    expect(pokal.drachen).toHaveLength(2);
    expect(t.find((x) => x.platz === 2)).toMatchObject({ art: 'rosette', stufe: 'silber' });
  });

  it('Einzelstücke: Meistertitel, Ehrung der Jahreswertung, Farbschlag; sie stehen vor den Stapeln', () => {
    let s = mitErgebnissen(ergebnis('regional', 'schau', 1, 2), ergebnis('dorf', 'rennen', 1, 10, 'D1', true), ergebnis('dorf', 'rennen', 2, 10, 'D2', true));
    s = {
      ...s,
      wettbewerb: { ...s.wettbewerb, ehrungen: [{ jahr: 1, liga: 'dorf', disziplin: 'schau', rang: 1, punkte: 30, preisgeld: 200, ruf: 1 }] },
      zucht: {
        ...s.zucht,
        farbschlaege: [{ id: 'F1', name: 'Mondweiß', art: 'glutdrache', locus: 'ALB', allel: 'a', auspraegung: 'Albino', woche: 20, tiere: [] }],
      },
    };
    const t = trophaeen(s);
    expect(t.map((x) => x.art)).toEqual(['rennpokal', 'ehrenteller', 'urkunde', 'pokal', 'rosette']);
    expect(t[0]).toMatchObject({ name: 'Dorf-Rennpokal, Jahr 1', einzelstueck: true, anzahl: 1 });
    expect(t[1]!.name).toMatch(/^Gestüt des Jahres/);
    expect(t[2]!.name).toBe('Farbschlag „Mondweiß“');
    // der Meistersieg im Feldrennen liegt als Rennpokal vor und nicht zusätzlich im Stapel
    expect(t.some((x) => x.schluessel === 'stapel:dorf:rennen:1')).toBe(false);
  });

  it('gewinnen mehrere eigene Drachen dieselbe Meisterschaft, ist es ein Stück, das alle nennt', () => {
    for (const disziplin of ['rennen', 'schau', 'zielschiessen'] as const) {
      const a = ergebnis('dorf', disziplin, 1, 10, 'D1', true);
      const t = trophaeen(mitErgebnissen(a, { ...a, startId: `${a.startId}b`, drachenId: 'D2' }));
      expect(new Set(t.map((x) => x.schluessel)).size).toBe(t.length);
      const einzeln = t.filter((x) => x.einzelstueck);
      expect(einzeln, disziplin).toHaveLength(1);
      expect(einzeln[0]!.drachen, disziplin).toHaveLength(2);
    }
  });

  it('die wertvollsten zuerst: Königlich vor Regional vor Dorf, Platz 1 vor 2 vor 3', () => {
    const s = mitErgebnissen(
      ergebnis('dorf', 'schau', 1, 1), ergebnis('dorf', 'schau', 2, 1), ergebnis('dorf', 'schau', 3, 1), ergebnis('dorf', 'rennen', 1, 1),
      ergebnis('dorf', 'rennen', 2, 1), ergebnis('dorf', 'rennen', 3, 1), ergebnis('regional', 'schau', 3, 4), ergebnis('regional', 'rennen', 2, 4),
      ergebnis('koeniglich', 'schau', 3, 7), ergebnis('koeniglich', 'rennen', 3, 7),
    );
    const t = trophaeen(s);
    expect(t.map((x) => x.liga).slice(0, 4)).toEqual(['koeniglich', 'koeniglich', 'regional', 'regional']);
    expect(t[2]!.platz).toBe(2);
    expect(t.slice(4, 8).map((x) => x.platz)).toEqual([1, 1, 2, 2]);
  });

});

describe('Herkunft und Preisverleihung (Spieltest 2, Nr. 24 und 25)', () => {
  it('Herkunft: jeder Gewinn eines Stapels mit Woche, Veranstaltung, Drache und Platz, der jüngste zuerst', () => {
    const zweiter = ergebnis('dorf', 'schau', 1, 4, 'D2');
    const s = mitErgebnissen(ergebnis('dorf', 'schau', 1, 1, 'D1'), zweiter, ergebnis('dorf', 'schau', 2, 7, 'D1'));
    const h = trophaeenHerkunft(s, 'stapel:dorf:schau:1');
    expect(h.map((x) => [x.woche, x.drachenId, x.platz])).toEqual([[4, 'D2', 1], [1, 'D1', 1]]);
    expect(h[0]!.anlass).toBe(zweiter.veranstaltung);
    // Jede Trophäe hat eine Herkunft, so viele Gewinne wie ihre Anzahl.
    for (const t of trophaeen(s)) expect(trophaeenHerkunft(s, t.schluessel)).toHaveLength(t.anzahl);
    expect(trophaeenHerkunft(s, 'gibt:es:nicht')).toEqual([]);
  });

  it('Preise eines Festtags: je Sieg genau die Trophäe aus dem Trophäenzimmer (dasselbe Stück), mit Drache und Veranstaltung', () => {
    const sieg = ergebnis('dorf', 'schau', 1, 5, 'D1');
    const meister = ergebnis('regional', 'rennen', 1, 5, 'D2', true);
    const s = mitErgebnissen(ergebnis('dorf', 'schau', 1, 2, 'D2'), sieg, meister, ergebnis('dorf', 'rennen', 2, 5, 'D3'));
    const p = preiseAmFesttag(s, sieg.festtag);
    expect(p.map((x) => x.trophaee.schluessel).sort()).toEqual([`rennpokal:${meister.veranstaltungId}`, 'stapel:dorf:schau:1']);
    const alle = trophaeen(s);
    for (const x of p) expect(alle).toContainEqual(x.trophaee);
    expect(p.find((x) => x.trophaee.art === 'pokal')!.gewinn).toMatchObject({ woche: 5, drachenId: 'D1', anlass: sieg.veranstaltung, platz: 1 });
    // Ohne Sieg keine Preisverleihung (Platz 2 bringt eine Rosette, aber keinen Preis auf der Bühne).
    expect(preiseAmFesttag(s, 'J1-W2')).toHaveLength(1);
    expect(preiseAmFesttag(mitErgebnissen(ergebnis('dorf', 'rennen', 2, 9)), 'J1-W9')).toEqual([]);
  });

  it('der Sieg, der einen Championtitel vollendet, bringt auch den Championpokal', () => {
    const siege = Array.from({ length: CHAMPION_MEISTERSCHAFTEN }, (_, i) => ergebnis(LIGA_REIHENFOLGE[i]!, DISZIPLINEN[i]!, 1, 2 + 3 * i, 'D1', true));
    const s = mitErgebnissen(...siege);
    const letzter = siege.at(-1)!;
    expect(preiseAmFesttag(s, letzter.festtag).map((x) => x.trophaee.art)).toEqual(['schuetzenpokal', 'championpokal']);
    expect(preiseAmFesttag(s, siege[0]!.festtag).map((x) => x.trophaee.art)).toEqual(['ehrenrosette']);
    // Der Preis sagt, wofür es ihn gibt, und der Fortschritt zählt dieselben Meisterschaften
    expect(preiseAmFesttag(s, letzter.festtag)[1]!.meisterschaften!.map((m) => m.veranstaltungId)).toEqual(siege.map((e) => e.veranstaltungId));
    expect(championWeg(s, 'D1').siege).toHaveLength(CHAMPION_MEISTERSCHAFTEN);
    expect(championWeg(mitErgebnissen(...siege.slice(0, 2)), 'D1').siege).toHaveLength(2);
    // Gewöhnliche Siege zählen nicht, weitere Meisterschaften bringen keinen zweiten Titel
    expect(championtitel(mitErgebnissen(...siege.map((e) => ({ ...e, meisterschaft: false }))))).toEqual([]);
    expect(championtitel(mitErgebnissen(...siege, ergebnis('dorf', 'schau', 1, 28, 'D1', true)))).toHaveLength(1);
  });

  it('Preise der Jahreswertung: Ehrenteller bzw. Ligapokal des Jahres', () => {
    const s0 = mitErgebnissen();
    const s: Spielstand = { ...s0, wettbewerb: { ...s0.wettbewerb, ehrungen: [
      { jahr: 1, liga: 'dorf', disziplin: 'schau', rang: 1, punkte: 30, preisgeld: 200, ruf: 1 },
      { jahr: 1, liga: 'dorf', disziplin: 'kampf', rang: 1, punkte: 12, preisgeld: 200, ruf: 1 },
      { jahr: 2, liga: 'dorf', disziplin: 'schau', rang: 2, punkte: 20, preisgeld: 100, ruf: 0 },
    ] } };
    expect(preiseDerEhrung(s, 1).map((x) => x.trophaee.art).sort()).toEqual(['ehrenteller', 'ligapokal']);
    expect(preiseDerEhrung(s, 2).map((x) => [x.trophaee.art, x.gewinn.platz])).toEqual([['ehrenteller', 2]]);
    expect(preiseDerEhrung(s, 3)).toEqual([]);
  });
});

describe('Ehrentitel eines Drachen (Spieltest 2, Nr. 20)', () => {
  it('Meistertitel gilt bis zur nächsten Meisterschaft derselben Disziplin und Liga; Championtitel bleibt; ohne Jahreszahl', () => {
    // Meisterschaften (ADR 0041): Schau in Woche 5 (absolut 4, 28, 52), Rennen in Woche 11 (absolut 10, 34, 58).
    const schau = absoluteWoche(1, meisterschaftsWoche('schau'));
    const rennen = absoluteWoche(1, meisterschaftsWoche('rennen'));
    expect([schau, rennen]).toEqual([4, 10]);
    // Mit Schau und Rennen unten die dritte Meisterschaft; ihr Meistertitel ist schon wieder vergeben
    const siege = [ergebnis('dorf', 'zielschiessen', 1, 1, 'D1', true), ergebnis('dorf', 'zielschiessen', 2, 3, 'D3', true)];
    const s = { ...mitErgebnissen(...siege, ergebnis('dorf', 'schau', 1, schau, 'D1', true), ergebnis('regional', 'rennen', 1, rennen, 'D1', true),
      ergebnis('dorf', 'schau', 1, schau, 'D2', true)), woche: 12 };
    expect(ehrentitel(s, 'D1')).toEqual(['Regionalmeister im Rennen', 'Dorfmeister in der Schau', 'Champion']);
    expect(ehrentitel(s, 'D2')).toEqual(['Dorfmeister in der Schau']);
    expect(ehrentitel(s, 'D3')).toEqual([]);
    for (const t of ehrentitel(s, 'D1')) expect(t).not.toMatch(/Jahr/);

    // Jede Disziplin hat ihren eigenen Termin: Der Schautitel läuft nach Woche 28 ab, der Renntitel erst nach Woche 34.
    expect(ehrentitel({ ...s, woche: 28 }, 'D1')).toEqual(['Regionalmeister im Rennen', 'Dorfmeister in der Schau', 'Champion']);
    expect(ehrentitel({ ...s, woche: 29 }, 'D1')).toEqual(['Regionalmeister im Rennen', 'Champion']);
    expect(ehrentitel({ ...s, woche: 34 }, 'D1')).toEqual(['Regionalmeister im Rennen', 'Champion']);

    // Läuft in Woche 28 dieselbe Disziplin und Liga wieder (selbst nur Platz 2 eines anderen Drachen), endet genau dieser Titel sofort; andere bleiben.
    const mitNeuerDorfschau: Spielstand = {
      ...s,
      woche: 28,
      wettbewerb: { ...s.wettbewerb, ergebnisse: [...s.wettbewerb.ergebnisse, ergebnis('dorf', 'schau', 2, 28, 'D3', true)] },
    };
    expect(ehrentitel(mitNeuerDorfschau, 'D1')).toEqual(['Regionalmeister im Rennen', 'Champion']);
    expect(ehrentitel(mitNeuerDorfschau, 'D2')).toEqual([]);

    // Gewinnt D1 erneut im Regionalrennen der Woche 34, trägt er den Titel bis zur Rennmeisterschaft Jahr 3 (Woche 58).
    const wiedergewonnen: Spielstand = {
      ...mitNeuerDorfschau,
      woche: 35,
      wettbewerb: { ...mitNeuerDorfschau.wettbewerb, ergebnisse: [...mitNeuerDorfschau.wettbewerb.ergebnisse, ergebnis('regional', 'rennen', 1, 34, 'D1', true)] },
    };
    expect(ehrentitel(wiedergewonnen, 'D1')).toEqual(['Regionalmeister im Rennen', 'Champion']);
    expect(ehrentitel({ ...wiedergewonnen, woche: 58 }, 'D1')).toEqual(['Regionalmeister im Rennen', 'Champion']);
    expect(ehrentitel({ ...wiedergewonnen, woche: 59 }, 'D1')).toEqual(['Champion']);

    // Ohne neues Ergebnis läuft der Renntitel nach Woche 34 ab; der Championtitel bleibt.
    expect(ehrentitel({ ...s, woche: 35 }, 'D1')).toEqual(['Champion']);
  });
});

describe('Trophäen: Anlass für Statuszeile und Listen (Spieltest 10, Punkt 13)', () => {
  it('Stapel nennt den jüngsten Gewinn mit Jahr und Drache; Meisterpokal ohne doppeltes Jahr', () => {
    const a = ergebnis('dorf', 'schau', 1, 2, 'D1');
    const b = ergebnis('dorf', 'schau', 1, 30, 'D2');
    const m = ergebnis('dorf', 'rennen', 1, 10, 'D1', true);
    const s = mitErgebnissen(a, b, m);
    const t = trophaeen(s);
    const stapel = t.find((x) => x.schluessel === 'stapel:dorf:schau:1')!;
    expect(trophaeenAnlass(s, stapel)).toBe(`zuletzt ${b.veranstaltung}, Jahr 2 · D2`);
    const rennpokal = t.find((x) => x.art === 'rennpokal')!;
    expect(trophaeenAnlass(s, rennpokal)).toBe(`${m.veranstaltung} · D1`);
    const ms = ergebnis('regional', 'schau', 1, 4, 'D1', true);
    const s2 = mitErgebnissen(ms);
    const rosette = trophaeen(s2).find((x) => x.art === 'ehrenrosette')!;
    expect(rosette.liga).toBe('regional');
    expect(trophaeenAnlass(s2, rosette)).toBe(`${ms.veranstaltung} · D1`);
    const mz = ergebnis('koeniglich', 'zielschiessen', 1, 16, 'D1', true);
    const s3 = mitErgebnissen(mz);
    const schuetze = trophaeen(s3).find((x) => x.art === 'schuetzenpokal')!;
    expect(schuetze.liga).toBe('koeniglich');
    expect(trophaeenAnlass(s3, schuetze)).toBe(`${mz.veranstaltung} · D1`);
  });

  it('Championpokal nennt die Veranstaltung des entscheidenden Siegs und ihr Jahr', () => {
    const siege = Array.from({ length: CHAMPION_MEISTERSCHAFTEN }, (_, i) => ergebnis('regional', 'schau', 1, 2 + i * 3, 'D1', true));
    const s = mitErgebnissen(...siege);
    const champion = trophaeen(s).find((x) => x.art === 'championpokal')!;
    const letzter = siege.at(-1)!;
    expect(trophaeenAnlass(s, champion)).toBe(`${CHAMPION_MEISTERSCHAFTEN}. Meisterschaft: ${letzter.veranstaltung}, Jahr 1`);
    // Die Herkunft nennt alle Siege, die den Titel gebracht haben, jüngster zuerst
    expect(trophaeenHerkunft(s, champion.schluessel).map((g) => g.anlass)).toEqual(
      [...siege].reverse().map((e, i) => `${e.veranstaltung} · ${CHAMPION_MEISTERSCHAFTEN - i}. Meisterschaft`),
    );
  });
});
