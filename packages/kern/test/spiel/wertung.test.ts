/**
 * Anschauliche Wertung (ADR 0021): Einheiten je Disziplin, Ranglisten, und dass die Modelle für Gegner und Personal zum
 * echten Minispiel passen. Regeln über viele Fälle, keine Einzelergebnisse.
 */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  DISZIPLINEN, P_SAUBER, wertetAlsLiga, WERTUNG, abstandText, alsLeistung, ergebnisBeiP, ergebnisText, ordnung, pAusErgebnis, platzUnter,
  ranglistenZeilen, rennlauf, rennstrecke, rundeErgebnis, schiessaufgabe, schiessbezug, schiessstand, veranstaltungenInWoche,
  type Disziplin, type Platzierung, type Spielstand, type Zielwerte, bereiteStartVor, ergebnisWorte, schauErgebnis, startvorbereitung,
  werteStartAus,
} from '../../src/index.ts';
import { fuegeTierHinzu, leeresGestuet } from './hilfen.ts';

const dorf = (disziplin: Disziplin, woche: number) =>
  veranstaltungenInWoche(woche).find((v) => v.disziplin === disziplin && v.liga === 'dorf' && (v.rennklasse ?? 'flug') === 'flug')!;

describe('Einheiten und Ranglisten', () => {
  it('Texte in der Einheit der Disziplin', () => {
    expect(ergebnisText('rennen', 48.2)).toBe('48,20 s');
    expect(ergebnisText('rennen', 83.456)).toBe('1:23,46');
    expect(ergebnisText('rennen', 61.04)).toBe('1:01,04');
    expect(ergebnisText('zielschiessen', 37)).toBe('37 Punkte');
    expect(ergebnisText('zielschiessen', 1)).toBe('1 Punkt');
    expect(ergebnisText('schau', 78.44)).toBe('78,4 Punkte');
    expect(abstandText('rennen', 50.5, 48.2)).toBe('+2,30 s');
    expect(abstandText('zielschiessen', 30, 37)).toBe('−7');
    expect(abstandText('rennen', 48.2, 50.5)).toBeNull();
  });

  it('was gleich aussieht, ist gleich platziert; was besser aussieht, steht weiter vorn', () => {
    // Die Kampfliga hat keine Rangliste (ADR 0033); alte Kampf-Ranglisten zeigen nur noch „Sieg“.
    for (const disziplin of DISZIPLINEN.filter((d) => !wertetAlsLiga(d))) {
      fc.assert(fc.property(fc.array(fc.double({ min: 1, max: 200, noNaN: true }), { minLength: 2, maxLength: 9 }), (roh) => {
        const rangliste: Platzierung[] = roh.map((x, i) => ({ name: `D${i}`, gestuetName: 'G', ergebnis: rundeErgebnis(disziplin, x), eigen: false }))
          .sort(ordnung(disziplin));
        const zeilen = ranglistenZeilen({ rangliste, teilnehmer: rangliste.length, disziplin }).zeilen;
        for (const a of zeilen) {
          for (const b of zeilen) {
            const ta = ergebnisText(disziplin, a.eintrag.ergebnis), tb = ergebnisText(disziplin, b.eintrag.ergebnis);
            if (ta === tb) expect(a.platz).toBe(b.platz);
            else expect(a.platz === b.platz).toBe(false);
            const besser = WERTUNG[disziplin].richtung * (a.eintrag.ergebnis - b.eintrag.ergebnis) > 0;
            if (besser) expect(a.platz).toBeLessThan(b.platz);
          }
          expect(a.platz).toBe(platzUnter(disziplin, a.eintrag.ergebnis, rangliste.filter((x) => x !== a.eintrag).map((x) => x.ergebnis)));
        }
      }), { numRuns: 80 });
    }
  });

});

describe('Modelle für Gegner und Personal passen zum Minispiel', () => {
  it('Rennen: Ein mittlerer simulierter Spieler trifft die typische Zeit seines Drachen (Güte um 0,5)', () => {
    const p: number[] = [];
    for (const woche of [1, 4, 7]) {
      const v = dorf('rennen', woche);
      const s = rennstrecke(3, v);
      for (const rennwert of [20, 35, 50, 70]) {
        for (const ausdauer of [20, 50, 80]) {
          const fw = rennlauf.fahrwerte({ wendigkeit: 50, ausdauer }, rennwert, 'flug');
          const bezug = alsLeistung('rennen', rennlauf.bezugszeiten(s, fw));
          for (const seed of [1, 2]) {
            const zeit = rennlauf.rennzeit(rennlauf.simuliere(s, fw, rennlauf.erzeugePilot('mittel', s, fw, seed)));
            p.push(pAusErgebnis('rennen', bezug, zeit));
          }
        }
      }
    }
    const mittel = p.reduce((a, x) => a + x, 0) / p.length;
    expect(mittel).toBeGreaterThan(0.35);
    expect(mittel).toBeLessThan(0.7);
  });

  it('Rennen: Spielstärken ordnen sich: gut schneller als mittel schneller als schwach (im Mittel)', () => {
    const v = dorf('rennen', 1);
    const s = rennstrecke(5, v);
    const fw = rennlauf.fahrwerte({ wendigkeit: 50, ausdauer: 50 }, 40, 'flug');
    const zeit = (art: 'gut' | 'mittel' | 'schwach') => [1, 2, 3].map((seed) => rennlauf.rennzeit(rennlauf.simuliere(s, fw, rennlauf.erzeugePilot(art, s, fw, seed)))).reduce((a, x) => a + x, 0);
    expect(zeit('gut')).toBeLessThan(zeit('mittel'));
    expect(zeit('mittel')).toBeLessThan(zeit('schwach'));
  });

  it('Zielschießen: Die Punkte des Personals liegen zwischen den Bezugsschützen; ein mittlerer Schütze landet dazwischen', () => {
    const werte = (x: number): Zielwerte => ({ praezision: x, odemReichweite: x, odemKraft: x, wendigkeit: x, ausdauer: x, gelassenheit: x });
    for (const woche of [1, 4, 7]) {
      const v = dorf('zielschiessen', woche);
      for (const x of [25, 50, 80]) {
        const aufgabe = schiessaufgabe(2, v, werte(x));
        const bezug = schiessbezug(aufgabe, 11);
        const l = alsLeistung('zielschiessen', bezug);
        expect(ergebnisBeiP('zielschiessen', l, 0)).toBe(0);
        expect(ergebnisBeiP('zielschiessen', l, P_SAUBER)).toBe(Math.round(bezug.sauber));
        expect(ergebnisBeiP('zielschiessen', l, 1)).toBe(bezug.ideal);
        const stand = schiessstand.erzeugeStand(aufgabe, 11);
        const mittel = schiessstand.punkte(schiessstand.simuliere(stand, schiessstand.erzeugeSchuetze('mittel', stand, 4)));
        expect(mittel).toBeGreaterThanOrEqual(0);
        expect(mittel).toBeLessThanOrEqual(schiessstand.hoechstpunkte(aufgabe));
      }
    }
  });

  it('Zielschießen: Ein ruhiger, kräftiger Drache macht es leichter – der beste Schütze holt mit ihm mehr', () => {
    const v = dorf('zielschiessen', 1);
    const werte = (x: number): Zielwerte => ({ praezision: x, odemReichweite: x, odemKraft: x, wendigkeit: x, ausdauer: x, gelassenheit: x });
    const ideal = (x: number) => [1, 2, 3].map((seed) => schiessbezug(schiessaufgabe(seed, v, werte(x)), seed).ideal).reduce((a, b) => a + b, 0);
    expect(ideal(80)).toBeGreaterThan(ideal(20));
  });
});

describe('Zwischenstände ergeben den Endwert', () => {
  it('Schau: Erscheinung plus Rundenpunkte aus `schauErgebnis` ergeben genau das Ergebnis der Auswertung', () => {
    const woche = [0, 1, 2, 3, 4, 5].find((w) => veranstaltungenInWoche(w).some((v) => v.disziplin === 'schau'))!;
    for (const seed of [1, 2, 3, 4]) {
      let s: Spielstand = { ...leeresGestuet(seed), woche };
      const r = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'weiblich' });
      s = r.stand;
      const v = veranstaltungenInWoche(woche).find((x) => x.disziplin === 'schau' && x.liga === 'dorf')!;
      const n = bereiteStartVor(s, v.id, r.id);
      const vb = startvorbereitung(n.stand, n.vorbereitung.start.id);
      fc.assert(fc.property(fc.array(fc.double({ min: 0, max: 1, noNaN: true }), { minLength: 4, maxLength: 4 }), (roh) => {
        // p steigt über die Runden (wie im Minispiel, wenn nichts schiefgeht); die letzte Runde ist das p der Auswertung
        const ps = [...roh].sort((a, b) => a - b);
        const stande = [0, ...ps].map((p) => schauErgebnis(vb.schau!.korridor, vb.schau!.basiswert, vb.schau!.rauschen, p));
        const runden = stande.slice(1).map((x, i) => x - stande[i]!);
        const summe = stande[0]! + runden.reduce((a, x) => a + x, 0);
        const e = werteStartAus(n.stand, n.vorbereitung.start.id, ps.at(-1)!).ergebnis;
        expect(rundeErgebnis('schau', summe)).toBe(e.ergebnis);
        expect(ergebnisText('schau', stande.at(-1)!)).toBe(ergebnisText('schau', e.ergebnis));
      }), { numRuns: 25 });
    }
  });

  it('Schau: Das Rauschen steht mit der Nennung fest, auch wenn der Zufall bis zur Auswertung weiterläuft', () => {
    const woche = [0, 1, 2, 3, 4, 5].find((w) => veranstaltungenInWoche(w).some((v) => v.disziplin === 'schau'))!;
    for (const seed of [1, 2, 3, 4]) {
      let s: Spielstand = { ...leeresGestuet(seed), woche };
      const r = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'weiblich' });
      s = r.stand;
      const v = veranstaltungenInWoche(woche).find((x) => x.disziplin === 'schau' && x.liga === 'dorf')!;
      const n = bereiteStartVor(s, v.id, r.id);
      const schau = n.vorbereitung.schau!;
      const spaeter: Spielstand = { ...n.stand, zufall: { ...n.stand.zufall, zaehler: n.stand.zufall.zaehler + 7 } };
      const e = werteStartAus(spaeter, n.vorbereitung.start.id, 0.6).ergebnis;
      expect(e.ergebnis).toBe(rundeErgebnis('schau', schauErgebnis(schau.korridor, schau.basiswert, schau.rauschen, 0.6)));
    }
  });

  it('Worte zum Ergebnis: Drache im Feld und Führung', () => {
    expect(ergebnisWorte({ p: 0.9, quelleP: 'spieler', platzMittel: 1, teilnehmer: 8 }).text).toBe('Drache stark im Feld, Führung hervorragend.');
    expect(ergebnisWorte({ p: 0.4, quelleP: 'coach', platzMittel: 4, teilnehmer: 8 }).text).toBe('Drache ebenbürtig im Feld, Führung ordentlich.');
    expect(ergebnisWorte({ p: 0.1, quelleP: 'spieler', platzMittel: 8, teilnehmer: 8 }).text).toBe('Drache unterlegen im Feld, Führung schwach.');
    expect(ergebnisWorte({ p: 0.5, quelleP: 'assistenz', teilnehmer: 8 }).text).toBe('Assistenzmodus.');
  });
});
