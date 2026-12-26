/**
 * Nächstes Ziel (G8, ADR 0030): höchstens ein Zettel, gewählt aus vorhandenen Fortschritten. Er nennt nur Begonnenes,
 * springt an der Liga-Schwelle um, ist durch bloßen Fortschritt nicht wieder neu und verdrängt nichts mit Frist.
 */
import { describe, expect, it } from 'vitest';
import {
  FARBSCHLAG, LIGA_REIHENFOLGE, LIGEN, PINNWAND, type Spielstand, farbschlagFortschritt, meldeFarbschlagAn, naechstesZiel, neuesSpiel,
  pinnwand, sehePinnwandAn,
} from '../../src/index.ts';
import { spiele } from '../../werkzeuge/spieler.ts';
import { ehrengastKandidat, fuegeTierHinzu } from './hilfen.ts';

const mitRuf = (s: Spielstand, ruf: number): Spielstand => ({ ...s, gestuet: { ...s.gestuet, ruf } });
const zettel = (s: Spielstand) => pinnwand(s).eintraege.filter((e) => e.art === 'ziel');
/** Ein Drache mit Starts, dem alles Übrige zum Ehrengast fehlt: nur das Liga-Ziel ist begonnen. */
const nurLiga = (ruf: number): Spielstand => {
  const { s, id } = ehrengastKandidat();
  const { bindungsmomente: _b, ...ohne } = s.drachen[id]!;
  return mitRuf({ ...s, drachen: { ...s.drachen, [id]: { ...ohne, lebensbuch: [] } }, wettbewerb: { ...s.wettbewerb, ergebnisse: s.wettbewerb.ergebnisse.slice(0, 1) } }, ruf);
};
/** Albinos aus eigener Zucht: bis zu zwei Geschwister, das dritte Tier ist aus der nächsten Generation. */
const albinos = (kinder: 1 | 2 | 3): Spielstand => {
  const g = { ALB: ['a', 'a'] as [string, string] };
  const tier = (s: Spielstand, geschlecht: 'weiblich' | 'maennlich', eltern?: { mutter: string; vater: string }) =>
    fuegeTierHinzu(s, { art: 'funkendrache', geschlecht, alter: 60, genotypen: g, ...eltern, ...(eltern ? {} : { aenderung: { herkunft: 'start' as const } }) });
  const a = tier(neuesSpiel(1), 'weiblich'), b = tier(a.stand, 'maennlich'), c = tier(b.stand, 'maennlich');
  const k1 = tier(c.stand, 'weiblich', { mutter: a.id, vater: b.id });
  const k2 = tier(k1.stand, 'weiblich', { mutter: a.id, vater: b.id });
  if (kinder === 1) return k1.stand;
  return kinder === 3 ? tier(k2.stand, 'weiblich', { mutter: k1.id, vater: c.id }).stand : k2.stand;
};

describe('Nächstes Ziel', () => {
  it('ein neues Spiel hat noch keins; das Liga-Ziel beginnt mit dem ersten Start', () => {
    expect(zettel(neuesSpiel(1))).toEqual([]);
    expect(naechstesZiel(nurLiga(neuesSpiel(1).gestuet.ruf))).toMatchObject({ art: 'liga' });
  });

  it('springt genau an der Schwelle zur nächsten Liga; über der letzten hängt nichts', () => {
    LIGA_REIHENFOLGE.slice(1).forEach((liga, i) => {
      const schwelle = LIGEN[liga].rufMindestens;
      expect(naechstesZiel(nurLiga(schwelle - 1))).toMatchObject({ art: 'liga', liga, ist: schwelle - 1, soll: schwelle });
      expect(zettel(nurLiga(schwelle - 1))[0]!.titel).toContain('Noch 1 Ruf');
      const weiter = LIGA_REIHENFOLGE[i + 2];
      if (weiter) expect(naechstesZiel(nurLiga(schwelle))).toMatchObject({ art: 'liga', liga: weiter });
      else expect(zettel(nurLiga(schwelle))).toEqual([]);
      // erreichbar: Der Ruf-Deckel der Liga darunter reicht bis zur Schwelle
      expect(LIGEN[LIGA_REIHENFOLGE[i]!].rufBis).toBeGreaterThanOrEqual(schwelle);
    });
  });

  it('Fortschritt allein macht den Zettel nicht wieder neu, ein anderes Ziel schon', () => {
    const schwelle = LIGEN[LIGA_REIHENFOLGE[1]!].rufMindestens;
    const gesehen = sehePinnwandAn(nurLiga(schwelle - 3));
    expect(zettel(mitRuf(gesehen, schwelle - 1))[0]).toMatchObject({ neu: false });
    expect(zettel(mitRuf(gesehen, schwelle))[0]).toMatchObject({ neu: true });
  });

  it('Farbschlag: erst mit einem echten Anfang, bis zur Anerkennung, und führt zu seiner Art', () => {
    expect(naechstesZiel(albinos(1))).toBeNull();
    const zwei = mitRuf(albinos(2), 0);
    expect(naechstesZiel(zwei)).toMatchObject({ art: 'farbschlag', farbschlag: { locus: 'ALB', bereit: false } });
    expect(zettel(zwei)[0]!.ziel).toEqual({ art: 'farbschlag', artId: 'funkendrache' });
    const drei = mitRuf(albinos(3), 0);
    expect(naechstesZiel(drei)).toMatchObject({ art: 'farbschlag', anteil: 1, farbschlag: { bereit: true } });
    const reich = { ...drei, gestuet: { ...drei.gestuet, geld: FARBSCHLAG.gebuehr } };
    const anerkannt = meldeFarbschlagAn(reich, { art: 'funkendrache', locus: 'ALB', allel: 'a', name: 'Schneegold' });
    expect(anerkannt.farbschlag).not.toBeNull();
    const z = naechstesZiel(anerkannt.stand);
    expect(z?.art === 'farbschlag' && z.farbschlag.locus === 'ALB').toBe(false);
  });

  it('ein anmeldbarer Farbschlag steht hinter einer offenen Liga zurück, einer in Arbeit nicht', () => {
    const { ergebnisse } = nurLiga(0).wettbewerb;
    const gestartet = (s: Spielstand, ruf: number) => mitRuf({ ...s, wettbewerb: { ...s.wettbewerb, ergebnisse } }, ruf);
    const hoechste = LIGEN[LIGA_REIHENFOLGE.at(-1)!].rufMindestens;
    expect(naechstesZiel(gestartet(albinos(2), 1))).toMatchObject({ art: 'farbschlag', farbschlag: { bereit: false } });
    expect(naechstesZiel(gestartet(albinos(3), 1))).toMatchObject({ art: 'liga' });
    expect(naechstesZiel(gestartet(albinos(3), hoechste))).toMatchObject({ art: 'farbschlag', farbschlag: { bereit: true } });
  });

  it('Ehrengast: der Drache auf dem Weg, solange die Königliche Liga zu ist und er keine Einladung hat', () => {
    const { s, id } = ehrengastKandidat('hort');
    const vorher = mitRuf(s, LIGEN.regional.rufMindestens);
    expect(naechstesZiel(vorher)).toMatchObject({ art: 'ehrengast', drache: { id }, ist: 3, soll: 4 });
    expect(zettel(vorher)[0]!.ziel).toEqual({ art: 'ehrengast', drachenId: id });
    expect(naechstesZiel(mitRuf(s, LIGEN.koeniglich.rufMindestens))).toBeNull();
    const eingeladen = { ...vorher, drachen: { ...s.drachen, [id]: { ...s.drachen[id]!, ehrengast: 0 } } };
    expect(naechstesZiel(eingeladen)).toMatchObject({ art: 'liga' });
  });

  it('über ganze Partien: höchstens ein Zettel, der hinter allem anderen hängt und selten wechselt', () => {
    let halte = 0, wechsel = 0, mit = 0;
    let letzte: string | undefined;
    spiele(1, { haltung: 'bindung', p: 0.55 }, {
      jahre: 4, schritt: ({ amHalt }) => {
        const p = pinnwand(amHalt);
        const z = p.eintraege.filter((e) => e.art === 'ziel');
        expect(z.length).toBeLessThanOrEqual(1);
        if (z[0]) {
          mit++;
          expect(p.eintraege.at(-1)).toBe(z[0]);
          expect(p.imRaum.includes(z[0])).toBe(p.eintraege.length <= PINNWAND.imRaum);
          for (const t of [z[0].titel, ...z[0].zeilen]) expect(t).not.toMatch(/[{}]|undefined|null|NaN/);
        }
        // nur bekannte Fortschritte
        const n = naechstesZiel(amHalt);
        if (n?.art === 'farbschlag') expect(farbschlagFortschritt(amHalt)).toContainEqual(n.farbschlag);
        halte++;
        if (z[0]?.signatur !== letzte) wechsel++;
        letzte = z[0]?.signatur;
        return false;
      },
    });
    expect(mit).toBeGreaterThan(0);
    expect(wechsel).toBeLessThan(halte / 5);
    // vier Spieljahre: allein etwa 5 s, auf einem ausgelasteten Rechner ein Vielfaches
  }, 120_000);
});
