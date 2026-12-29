import { describe, expect, it } from 'vitest';
import {
  type ProbenAusfuehrung, type Spielstand, anschlagbrett, beendeWoche, beginneProbe, bereiteStartVor, deserialisiere, eigeneDrachen, laufenderAusflug, neuesSpiel,
  pruefeAntreten, pruefeAusflugswahl, pruefeFuehrung, serialisiere, startvorbereitung, treteAn, waehleImAusflug, weiter, werteStartAus,
} from '../../src/index.ts';
import { aendereDrache } from './hilfen.ts';

/** Ein selbst geführter Start am ersten Festtag. */
function mitStart(seed: number): { s: Spielstand; startId: string } {
  let s = neuesSpiel(seed);
  while (anschlagbrett(s).festtag.woche !== s.woche) s = weiter(s).stand;
  for (const v of anschlagbrett(s).festtag.veranstaltungen) {
    for (const d of eigeneDrachen(s)) {
      try {
        const r = bereiteStartVor(s, v.id, d.id, { fuehrung: 'selbst' });
        return { s: r.stand, startId: r.vorbereitung.start.id };
      } catch { /* nicht startberechtigt */ }
    }
  }
  throw new Error('kein Start möglich');
}

describe('Ein angetretenes Minispiel lässt sich nicht wiederholen', () => {
  it('nach dem Antreten gibt es keinen zweiten Antritt und keine Übergabe ans Personal, auch nicht nach dem Laden', () => {
    const { s, startId } = mitStart(1);
    expect(pruefeAntreten(s, startId)).toBeNull();
    expect(() => werteStartAus(s, startId, 'aufgegeben')).toThrow(/noch nicht angetreten/);
    const t = deserialisiere(serialisiere(treteAn(s, startId)));
    expect(startvorbereitung(t, startId).start.angetreten).toBe(true);
    expect(pruefeAntreten(t, startId)).toMatch(/schon angetreten/);
    expect(pruefeFuehrung(t, startId, 'personal')).toMatch(/schon angetreten/);
    expect(() => treteAn(t, startId)).toThrow(/schon angetreten/);
    expect(() => werteStartAus(t, startId, 'coach')).toThrow(/schon angetreten/);
    // Zu Ende gespielt zählt der Lauf wie immer
    expect(werteStartAus(t, startId, 0.8).ergebnis).toMatchObject({ quelleP: 'spieler', p: 0.8 });
  });

  it('aufgegeben zählt wie schwaches Spiel und stärkt die Bindung nicht; „Weiter“ wertet einen liegen gelassenen Lauf ebenso', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const { s, startId } = mitStart(seed);
      const t = treteAn(s, startId);
      const drache = startvorbereitung(t, startId).start.drachenId;
      const r = werteStartAus(t, startId, 'aufgegeben');
      expect(r.ergebnis).toMatchObject({ quelleP: 'aufgegeben', fuehrung: 'selbst' });
      // Ein simulierter Lauf dieser Güte (ADR 0067), nicht genau 0,3
      expect(Math.abs(r.ergebnis.p - 0.3)).toBeLessThan(0.15);
      expect(r.stand.drachen[drache]!.bindung).toBe(t.drachen[drache]!.bindung);
      expect(r.stand.wettbewerb.offeneStarts).toHaveLength(0);
      const w = beendeWoche(t).stand;
      expect(w.wettbewerb.ergebnisse.find((e) => e.startId === startId)!.quelleP).toBe('aufgegeben');
    }
  });

  it('eine begonnene Probe gilt: keine andere Wahl, nicht allein; aufgegeben ist misslungen', () => {
    const n = neuesSpiel(7);
    const d = eigeneDrachen(n)[0]!;
    const reif = aendereDrache(n, d.id, { bindung: 90, geschluepft: n.woche - 60 });
    // Alle Szenen mit einer Probe durchgehen, die dieser Drache spielen kann
    let geprueft = 0;
    for (const [ziel, szene] of [['ruinen', 'ruinen-truhe'], ['nebelinseln', 'steinkreis-waechter'], ['ruinen', 'ruinen-ranken'], ['kueste', 'laterne-licht']] as const) {
      const s: Spielstand = { ...reif, zuwendung: { ...reif.zuwendung, ausflug: { drachenId: d.id, ziel, szene, woche: reif.woche } } };
      const w = laufenderAusflug(s)?.wahl.find((x) => x.probe && pruefeAusflugswahl(s, x.index) === null);
      if (!w) continue;
      geprueft++;
      const andere = laufenderAusflug(s)!.wahl.find((x) => x.index !== w.index);
      expect(pruefeAusflugswahl(s, w.index, 'aufgegeben')).toMatch(/nicht begonnen/);
      const t = deserialisiere(serialisiere(beginneProbe(s, w.index)));
      expect(() => beginneProbe(t, w.index)).toThrow(/schon begonnen/);
      for (const a of [undefined, 'allein'] as (ProbenAusfuehrung | undefined)[]) expect(pruefeAusflugswahl(t, w.index, a)).toMatch(/schon begonnen/);
      if (andere) expect(pruefeAusflugswahl(t, andere.index)).not.toBeNull();
      const r = waehleImAusflug(t, w.index, 'aufgegeben');
      expect(r.ergebnis.probe).toMatchObject({ art: 'aufgegeben', gelungen: false });
      expect(r.stand.zuwendung.ausflug?.probeBegonnen).toBeUndefined();
    }
    expect(geprueft).toBeGreaterThan(0);
  });

  it('Aufgeben im K.-o.-Kampf schützt nicht vor der Blessur: Der Drache schlägt sich allein durch (über Seeds)', () => {
    let blessuren = 0;
    for (let seed = 1; seed <= 25; seed++) {
      const n = neuesSpiel(seed);
      const d = eigeneDrachen(n)[0]!;
      const reif = aendereDrache(n, d.id, { bindung: 20, geschluepft: n.woche - 60 });
      const s: Spielstand = { ...reif, zuwendung: { ...reif.zuwendung, ausflug: { drachenId: d.id, ziel: 'nebelinseln', szene: 'steinkreis-waechter', woche: reif.woche } } };
      const allein = waehleImAusflug(s, 0, 'allein');
      const auf = waehleImAusflug(beginneProbe(s, 0), 0, 'aufgegeben');
      const blessur = (w: readonly string[]) => w.filter((x) => x.startsWith('Blessur:'));
      expect(auf.ergebnis.probe?.gelungen).toBe(false);
      expect(blessur(auf.ergebnis.wirkungen)).toEqual(blessur(allein.ergebnis.wirkungen));
      blessuren += blessur(auf.ergebnis.wirkungen).length;
    }
    expect(blessuren).toBeGreaterThan(0);
  });
});
