import { describe, expect, it } from 'vitest';
import {
  LEBENSBUCH_ARCHIV, archiviereDrachen, deserialisiere, neuesSpiel, serialisiere, verdichteLebensbuch,
  type Drache, type LebensbuchEintrag, type Spielstand,
} from '../../src/index.ts';

describe('Spielstand-Archiv (Lebensbuch und verabschiedete Drachen)', () => {
  it('lässt kurze Lebensbücher unverändert (identische Referenz)', () => {
    const eintraege: LebensbuchEintrag[] = [
      { woche: 0, art: 'ankunft', text: 'Ankunft.' },
      { woche: 5, art: 'sieg', text: 'Sieg 1.' },
      { woche: 10, art: 'ausflug', text: 'Ausflug.' },
    ];
    expect(verdichteLebensbuch(eintraege)).toBe(eintraege);
  });

  it('kappt nur Routine-Arten und behält alle Meilensteine sowie älteste und neueste Routine-Einträge', () => {
    const grenze = LEBENSBUCH_ARCHIV.anfang + LEBENSBUCH_ARCHIV.ende;
    const eintraege: LebensbuchEintrag[] = [
      { woche: 0, art: 'schlupf', text: 'Geschlüpft.' },
      ...Array.from({ length: grenze + 20 }, (_, i) => ({ woche: i + 1, art: 'nachkommen' as const, text: `Kind ${i}` })),
      { woche: 50, art: 'ausflug', text: 'Ausflug 1.' },
      { woche: 51, art: 'expedition', text: 'Expedition 1.' },
      { woche: 52, art: 'titel', text: 'Dorfmeister.' },
      ...Array.from({ length: grenze + 10 }, (_, i) => ({ woche: 60 + i, art: 'sieg' as const, text: `Sieg ${i}` })),
      { woche: 200, art: 'abschied', text: 'Abschied.' },
    ];
    const gekuerzt = verdichteLebensbuch(eintraege);
    const nachkommen = gekuerzt.filter((e) => e.art === 'nachkommen');
    const siege = gekuerzt.filter((e) => e.art === 'sieg');

    expect(nachkommen).toHaveLength(grenze);
    expect(nachkommen[0]!.text).toBe('Kind 0');
    expect(nachkommen[LEBENSBUCH_ARCHIV.anfang - 1]!.text).toBe(`Kind ${LEBENSBUCH_ARCHIV.anfang - 1}`);
    expect(nachkommen.at(-1)!.text).toBe(`Kind ${grenze + 19}`);

    expect(siege).toHaveLength(grenze);
    expect(siege[0]!.text).toBe('Sieg 0');
    expect(siege.at(-1)!.text).toBe(`Sieg ${grenze + 9}`);

    expect(gekuerzt.map((e) => e.art).filter((a) => a !== 'nachkommen' && a !== 'sieg')).toEqual([
      'schlupf', 'ausflug', 'expedition', 'titel', 'abschied',
    ]);
  });

  it('entfernt nur unreferenzierte verabschiedete oder verkaufte Drachen und behält Vorfahren und Referenzen', () => {
    const basis = neuesSpiel(42);
    const vorlage = Object.values(basis.drachen)[0]!;
    const klon = (id: string, status: Drache['status'], mutter: string | null = null, vater: string | null = null): Drache => ({
      ...vorlage, id, rufname: id, name: id, status, mutter, vater,
    });

    // D_ALT_WEG: verabschiedet vor > Schonfrist, nirgends referenziert → darf weg
    // D_FRISCH: gerade erst verabschiedet (innerhalb Schonfrist) → bleibt noch
    // D_VERK_WEG: verkauft vor > Schonfrist, nirgends referenziert → darf weg
    // D_OMA: verabschiedet, aber Mutter von D_MAMA (Mutter eines Stalldrachen) → transitive Ahnen-Hülle behält beide
    // D_POST: verabschiedet, aber in einem Brief referenziert → bleibt
    // D_GEDENK: verabschiedet, aber in Gedenktafeln → bleibt
    // D_HALTER: lebt beim Halter → bleibt
    const ersterStallId = vorlage.id;
    const altWoche = LEBENSBUCH_ARCHIV.drachenNachWochen + 10;
    const stand: Spielstand = {
      ...basis,
      woche: altWoche,
      drachen: {
        ...basis.drachen,
        [ersterStallId]: { ...vorlage, mutter: 'D_MAMA' },
        D_ALT_WEG: { ...klon('D_ALT_WEG', 'verabschiedet'), geschluepft: 0, lebensbuch: [{ woche: 5, art: 'abschied', text: 'Abschied.' }] },
        D_FRISCH: { ...klon('D_FRISCH', 'verabschiedet'), geschluepft: 0, lebensbuch: [{ woche: altWoche - 1, art: 'abschied', text: 'Gerade erst.' }] },
        D_VERK_WEG: { ...klon('D_VERK_WEG', 'verkauft'), geschluepft: 0, lebensbuch: [{ woche: 5, art: 'abgabe', text: 'Verkauft.' }] },
        D_OMA: klon('D_OMA', 'verabschiedet'),
        D_MAMA: klon('D_MAMA', 'verabschiedet', 'D_OMA', null),
        D_POST: { ...klon('D_POST', 'verabschiedet'), geschluepft: 0, lebensbuch: [{ woche: 5, art: 'abschied', text: 'Abschied.' }] },
        D_GEDENK: { ...klon('D_GEDENK', 'verabschiedet'), geschluepft: 0, lebensbuch: [{ woche: 5, art: 'abschied', text: 'Abschied.' }] },
        D_HALTER: klon('D_HALTER', 'halter'),
      },
      stammbaum: {
        ...basis.stammbaum,
        [ersterStallId]: { mutter: 'D_MAMA', vater: null },
        D_MAMA: { mutter: 'D_OMA', vater: null },
        D_OMA: { mutter: null, vater: null },
        D_ALT_WEG: { mutter: null, vater: null },
        D_FRISCH: { mutter: null, vater: null },
        D_VERK_WEG: { mutter: null, vater: null },
      },
      post: [
        ...basis.post,
        { id: 'B_TEST', woche: 1, ton: 'alltag', absender: 'Halter', betreff: 'Gruß', text: 'Hallo.', art: 'halterbrief', gelesen: true, drachenId: 'D_POST' },
      ],
      trophaeenzimmer: {
        fundstuecke: [], pokalschrank: null, vitrine: [], ehrenplaetze: [], wandplaetze: [],
        rahmen: [], gedenktafeln: ['D_GEDENK'], briefe: [], gemalt: [],
      },
    };

    const bereinigt = archiviereDrachen(stand);
    expect(bereinigt.drachen.D_ALT_WEG).toBeUndefined();
    expect(bereinigt.drachen.D_VERK_WEG).toBeUndefined();
    expect(bereinigt.stammbaum.D_ALT_WEG).toBeUndefined();
    expect(bereinigt.stammbaum.D_VERK_WEG).toBeUndefined();

    expect(bereinigt.drachen.D_FRISCH).toBeDefined();
    expect(bereinigt.drachen.D_OMA).toBeDefined();
    expect(bereinigt.drachen.D_MAMA).toBeDefined();
    expect(bereinigt.drachen.D_POST).toBeDefined();
    expect(bereinigt.drachen.D_GEDENK).toBeDefined();
    expect(bereinigt.drachen.D_HALTER).toBeDefined();

    // Zweiter Lauf ändert nichts mehr (Idempotenz + gleiche Referenz)
    expect(archiviereDrachen(bereinigt)).toBe(bereinigt);
    // Serialisieren & Laden bleibt sauber
    expect(() => deserialisiere(serialisiere(bereinigt))).not.toThrow();
  });
});
