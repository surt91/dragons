import { describe, expect, it } from 'vitest';
import {
  type Disziplin, type Liga, type Spielstand, type StartErgebnis, TROPHAEEN, ausgestellteTrophaeen, deserialisiere, pruefeTrophaeenAuswahl,
  serialisiere, stelleTrophaeenAus, trophaeen, trophaeenGewaehlt,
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
    expect(t.map((x) => x.art)).toEqual(['meisterpokal', 'ehrenteller', 'urkunde', 'pokal', 'rosette']);
    expect(t[0]).toMatchObject({ name: 'Dorfmeister Rennen, Jahr 1', einzelstueck: true, anzahl: 1 });
    expect(t[1]!.name).toMatch(/^Gestüt des Jahres/);
    expect(t[2]!.name).toBe('Farbschlag „Mondweiß“');
    // der Meistersieg liegt nicht zusätzlich im Stapel
    expect(t.some((x) => x.schluessel === 'stapel:dorf:rennen:1')).toBe(false);
  });

  it('ohne Wahl stehen die wertvollsten aus: Königlich vor Regional vor Dorf, Platz 1 vor 2 vor 3', () => {
    const s = mitErgebnissen(
      ergebnis('dorf', 'schau', 1, 1), ergebnis('dorf', 'schau', 2, 1), ergebnis('dorf', 'schau', 3, 1), ergebnis('dorf', 'rennen', 1, 1),
      ergebnis('dorf', 'rennen', 2, 1), ergebnis('dorf', 'rennen', 3, 1), ergebnis('regional', 'schau', 3, 4), ergebnis('regional', 'rennen', 2, 4),
      ergebnis('koeniglich', 'schau', 3, 7), ergebnis('koeniglich', 'rennen', 3, 7),
    );
    expect(trophaeenGewaehlt(s)).toBe(false);
    const aus = ausgestellteTrophaeen(s);
    expect(aus).toHaveLength(TROPHAEEN.regalPlaetze);
    expect(aus.map((x) => x.liga).slice(0, 4)).toEqual(['koeniglich', 'koeniglich', 'regional', 'regional']);
    expect(aus[2]!.platz).toBe(2);
    expect(aus.slice(4).map((x) => x.platz)).toEqual([1, 1, 2, 2]);
  });

  it('der Spieler wählt aus; die Wahl wird geprüft, gespeichert und mit null zurückgesetzt', () => {
    const s = mitErgebnissen(ergebnis('dorf', 'schau', 1, 1), ergebnis('dorf', 'schau', 3, 1), ergebnis('regional', 'rennen', 1, 4));
    const gewaehlt = stelleTrophaeenAus(s, ['stapel:dorf:schau:3']);
    expect(trophaeenGewaehlt(gewaehlt)).toBe(true);
    expect(ausgestellteTrophaeen(gewaehlt).map((x) => x.schluessel)).toEqual(['stapel:dorf:schau:3']);
    expect(ausgestellteTrophaeen(stelleTrophaeenAus(s, []))).toEqual([]);

    expect(pruefeTrophaeenAuswahl(s, ['gibt:es:nicht'])).toMatch(/gibt es nicht/);
    expect(pruefeTrophaeenAuswahl(s, ['stapel:dorf:schau:1', 'stapel:dorf:schau:1'])).toMatch(/nur einmal/);
    expect(pruefeTrophaeenAuswahl(s, Array.from({ length: TROPHAEEN.regalPlaetze + 1 }, (_, i) => `x${i}`))).toMatch(/nur 8 Plätze/);
    expect(() => stelleTrophaeenAus(s, ['gibt:es:nicht'])).toThrow(expect.objectContaining({ code: 'trophaeenAuswahl' }));

    const geladen = deserialisiere(serialisiere(gewaehlt));
    expect(geladen.wettbewerb.ausgestellt).toEqual(['stapel:dorf:schau:3']);
    const zurueck = stelleTrophaeenAus(geladen, null);
    expect(trophaeenGewaehlt(zurueck)).toBe(false);
    expect('ausgestellt' in zurueck.wettbewerb).toBe(false);
    expect(ausgestellteTrophaeen(zurueck).map((x) => x.schluessel)).toEqual(['stapel:regional:rennen:1', 'stapel:dorf:schau:1', 'stapel:dorf:schau:3']);
  });

  it('ältere Stände ohne Wahl laden und zeigen automatisch die wertvollsten', () => {
    const s = mitErgebnissen(ergebnis('dorf', 'schau', 1, 1));
    const geladen = deserialisiere(serialisiere(s));
    expect(geladen.wettbewerb.ausgestellt).toBeUndefined();
    expect(ausgestellteTrophaeen(geladen)).toHaveLength(1);
  });
});
