/** Abfragen, die die App für Knöpfe und das spätere Spielen eines Starts braucht. */
import { describe, expect, it } from 'vitest';
import {
  type Spielstand, baueAus, bereiteStartVor, deserialisiere, kaufeDrache, neuesSpiel, pruefeKauf, serialisiere,
  setzeAssistenzmodus, startvorbereitung, veranstaltungenInWoche,
} from '../../src/index.ts';
import { fuegeTierHinzu, reich } from './hilfen.ts';

function schauWoche(): number {
  for (let w = 0; w < 24; w++) if (veranstaltungenInWoche(w).some((v) => v.disziplin === 'schau')) return w;
  throw new Error('keine Schau');
}

describe('startvorbereitung', () => {
  it('liefert dieselbe Vorbereitung wie die Nennung – auch nach Speichern und Laden', () => {
    const woche = schauWoche();
    const s: Spielstand = { ...neuesSpiel(5), woche };
    const v = veranstaltungenInWoche(woche).find((x) => x.disziplin === 'schau' && (x.klasse === 'offen' || x.klasse === 'funkendrache'))!;
    const r = bereiteStartVor(s, v.id, 'D1');
    expect(startvorbereitung(r.stand, r.vorbereitung.start.id)).toEqual(r.vorbereitung);
    const geladen = deserialisiere(serialisiere(r.stand));
    expect(startvorbereitung(geladen, r.vorbereitung.start.id)).toEqual(r.vorbereitung);
  });

  it('übernimmt den aktuellen Assistenzmodus und kennt nur offene Starts', () => {
    const woche = schauWoche();
    const s: Spielstand = { ...neuesSpiel(5), woche };
    const v = veranstaltungenInWoche(woche).find((x) => x.disziplin === 'schau' && (x.klasse === 'offen' || x.klasse === 'funkendrache'))!;
    const r = bereiteStartVor(s, v.id, 'D1');
    expect(startvorbereitung(setzeAssistenzmodus(r.stand, true), r.vorbereitung.start.id).assistenzmodus).toBe(true);
    expect(() => startvorbereitung(r.stand, 'S999')).toThrow(/nicht offen/);
  });
});

describe('pruefeKauf', () => {
  it('nennt Geldmangel, vollen Stall und fehlende Angebote – sonst null wie kaufeDrache', () => {
    const s = neuesSpiel(9);
    const a = s.markt.angebot[0]!;
    expect(pruefeKauf(s, a.id)).toBeNull();
    expect(() => kaufeDrache(s, a.id)).not.toThrow();
    expect(pruefeKauf({ ...s, gestuet: { ...s.gestuet, geld: a.preis - 10 } }, a.id)).toMatch(/fehlen 10 Gold/);
    const voll: Spielstand = fuegeTierHinzu(s, { geschlecht: 'weiblich' }).stand;
    expect(pruefeKauf(voll, a.id)).toMatch(/Keine freie Box/);
    expect(() => kaufeDrache(voll, a.id)).toThrow();
    expect(pruefeKauf(baueAus(reich(voll), 'stall'), a.id)).toBeNull();
    expect(pruefeKauf(s, 'gibtsnicht')).toMatch(/nicht mehr/);
  });
});
