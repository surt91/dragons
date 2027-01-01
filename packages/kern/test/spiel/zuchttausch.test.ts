import { describe, expect, it } from 'vitest';
import {
  type Drache, RIVALEN_MIT_GESICHT, type RivaleId, type Spielstand, TAUSCH, VERHAELTNIS_STUFE, type Verhaeltnisstufe, aushaengeschild, beendeWoche, brutdauer, deserialisiere,
  eiErloes, eiPreis, erwarteteInzucht, gegengaben, gibEiAb, eiInfo, pruefeGegengabe, pruefeZuchttausch, rivalenVerhaeltnis, serialisiere, sichtbareInfo,
  tauschGrund, tauschangebot, tauscheEi,
} from '../../src/index.ts';
import { ausdruecken } from '../../src/genetik/phaenotyp.ts';
import { verpaare } from '../../src/genetik/vererbung.ts';
import type { Genom } from '../../src/genetik/typen.ts';
import { erzeugeBelohnungsEi } from '../../src/spiel/auftraege.ts';
import { festerZufall } from '../../src/spiel/grundlagen.ts';
import { deckruedenDerSaison } from '../../src/spiel/deckdienst.ts';
import { erzeugeWildDrache } from '../../src/spiel/erzeugung.ts';
import { marktwert } from '../../src/spiel/markt.ts';
import { legeEier } from '../../src/spiel/zucht.ts';
import { brueteAlle, fuegeTierHinzu, leeresGestuet, tiefFrieren } from './hilfen.ts';

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];

/** Ein Gestüt, das alle Züchter in dieser Verhältnisstufe kennt, mit `anzahl` eigenen Eiern betitelter Himmelsdrachen (als Gegengabe überall genug). */
function zuechterei(seed: number, stufe: Verhaeltnisstufe = 'geschaetzt', anzahl = 3, ruf = 70): { s: Spielstand; eier: string[] } {
  let s: Spielstand = { ...leeresGestuet(seed), woche: 2 };
  const m = fuegeTierHinzu(s, { art: 'himmelsdrache', geschlecht: 'weiblich' });
  const v = fuegeTierHinzu(m.stand, { art: 'himmelsdrache', geschlecht: 'maennlich' });
  const gelege = legeEier(v.stand, m.id, v.id, anzahl, festerZufall(seed, 'test'));
  s = gelege.stand;
  const begegnet = Object.fromEntries(RIVALEN_MIT_GESICHT.map((rivale) => [rivale, { rivale, anlass: 'podest' as const, woche: 0 }]));
  const verhaeltnis = Object.fromEntries(RIVALEN_MIT_GESICHT.map((id) => [id, VERHAELTNIS_STUFE[stufe].ab]));
  return { s: { ...s, gestuet: { ...s.gestuet, geld: 1000, ruf }, rivalen: { begegnet, verhaeltnis } }, eier: gelege.eier.map((e) => e.id) };
}

describe('Zuchttausch mit Rivalen (ADR 0053)', () => {
  it('hängt am Verhältnis: je Stufe so viele Eier zur Wahl wie festgelegt, ohne Bekanntschaft keines', () => {
    for (const seed of SEEDS) for (const stufe of ['bekannt', 'geschaetzt', 'befreundet'] as const) {
      const { s, eier } = zuechterei(seed, stufe);
      for (const id of RIVALEN_MIT_GESICHT) {
        const angebot = tauschangebot(s, id);
        expect(angebot?.eier.length ?? 0).toBe(TAUSCH.eier[stufe]);
        expect(tauschGrund(s, id) === null).toBe(angebot !== null);
        expect(pruefeZuchttausch(s, id, TAUSCH.eier[stufe], eier[0]!)).not.toBeNull();
      }
      const fremd = { ...s, rivalen: { ...s.rivalen, begegnet: {} } };
      expect(tauschangebot(fremd, 'silberquell')).toBeNull();
      expect(() => tauscheEi(fremd, 'silberquell', 0, eier[0]!)).toThrow();
    }
  });

  it('seltene Arten gibt es erst ab ihrem Ruf', () => {
    expect(tauschangebot(zuechterei(1, 'befreundet', 1, 39).s, 'kaltfurt')).toBeNull();
    expect(tauschangebot(zuechterei(1, 'befreundet', 1, 40).s, 'kaltfurt')!.art).toBe('himmelsdrache');
    expect(tauschangebot(zuechterei(1, 'befreundet', 1, 0).s, 'silberquell')).not.toBeNull();
  });

  it('bleibt das ganze Jahr gleich, auch nach dem Laden, und wechselt im nächsten', () => {
    for (const seed of SEEDS) for (const id of RIVALEN_MIT_GESICHT) {
      const { s } = zuechterei(seed);
      const a = tauschangebot(s, id)!;
      expect(tauschangebot(deserialisiere(serialisiere(s)), id)).toEqual(a);
      expect(tauschangebot({ ...s, woche: 23, zufall: { ...s.zufall, zaehler: s.zufall.zaehler + 99 } }, id)).toEqual(a);
      expect(tauschangebot({ ...s, woche: 24 }, id)!.eier).not.toEqual(a.eier);
      // Ein besseres Verhältnis fügt ein Ei hinzu und ändert das erste nicht.
      expect(tauschangebot(zuechterei(seed, 'befreundet').s, id)!.eier[0]).toEqual(a.eier[0]);
    }
  });

  it('bringt genau das gezeigte Ei aus der Linie des Züchters; Verhältnis und Brief folgen', () => {
    for (const seed of SEEDS) for (const id of RIVALEN_MIT_GESICHT) {
      const { s, eier } = zuechterei(seed, 'befreundet');
      tiefFrieren(s);
      const angebot = tauschangebot(s, id)!;
      const r = tauscheEi(s, id, 1, eier[0]!);
      const info = eiInfo(r.stand, r.ei.id);
      expect(info.aussehen).toEqual(angebot.eier[1]!.aussehen);
      expect([info.mutter.rufname, info.vater.rufname]).toEqual([angebot.mutter, angebot.vater]);
      const schild = aushaengeschild(seed, id, 1)!.schild;
      expect([r.ei.mutter, r.ei.vater]).toContain(schild.drache.id);
      expect(ausdruecken(r.ei.genom).erkrankungen).toEqual([]);
      // Die Eierkiste wird nie voller, und Gold fließt keines.
      expect(Object.keys(r.stand.eier)).toHaveLength(eier.length);
      expect(r.stand.eier[eier[0]!]).toBeUndefined();
      expect(r.stand.gestuet.geld).toBe(s.gestuet.geld);
      expect(rivalenVerhaeltnis(r.stand, id)!.punkte).toBe(rivalenVerhaeltnis(s, id)!.punkte + TAUSCH.verhaeltnis);
      const brief = r.stand.post.at(-1)!;
      expect(brief.rivale).toMatchObject({ id, anlass: 'tausch' });
      expect(brief.text).toContain(schild.name);
      expect(brief.text).not.toMatch(/[{}]/);
    }
  });

  it('ist je Züchter einmal und im Gestüt höchstens so oft im Jahr möglich wie festgelegt', () => {
    const { s, eier } = zuechterei(3);
    let x = tauscheEi(s, 'silberquell', 0, eier[0]!).stand;
    expect(pruefeZuchttausch(x, 'silberquell', 0, eier[1]!)).not.toBeNull();
    x = tauscheEi(x, 'glutgrund', 0, eier[1]!).stand;
    expect(TAUSCH.jeJahr).toBe(2);
    for (const id of RIVALEN_MIT_GESICHT) expect(tauschGrund(x, id)).not.toBeNull();
    for (const id of RIVALEN_MIT_GESICHT) expect(tauschGrund({ ...x, woche: 24 }, id)).toBeNull();
  });

  it('nimmt nur ungebrütete Eier aus eigener Zucht, die genug wert sind', () => {
    for (const seed of SEEDS) {
      const { s, eier } = zuechterei(seed);
      const angebot = tauschangebot(s, 'silberquell')!;
      expect(gegengaben(s, angebot)).toEqual(eier.map((eiId) => ({ eiId, grund: null })));
      const nest = { ...s, eier: { ...s.eier, [eier[0]!]: { ...s.eier[eier[0]!]!, zustand: 'nest' as const } } };
      expect(pruefeGegengabe(nest, angebot, eier[0]!)).not.toBeNull();
      expect(pruefeGegengabe(s, angebot, 'D9999')).not.toBeNull();
      const geschenkt = erzeugeBelohnungsEi(s, 'himmelsdrache', festerZufall(seed, 'lohn'));
      expect(pruefeGegengabe(geschenkt.stand, angebot, geschenkt.ei.id)).not.toBeNull();
      // Ein eingetauschtes Ei wandert nicht weiter.
      const r = tauscheEi(s, 'kaltfurt', 0, eier[0]!);
      expect(pruefeZuchttausch(r.stand, 'silberquell', 0, r.ei.id)).not.toBeNull();
      const mischling = { ...s, eier: { ...s.eier, [eier[0]!]: { ...s.eier[eier[0]!]!, artanteile: { glutdrache: 0.4, wyvern: 0.3, lindwurm: 0.3 } } } };
      expect(pruefeGegengabe(mischling, angebot, eier[0]!)).not.toBeNull();
    }
  });

  it('die Gegengabe hängt nicht an den Genen', () => {
    const { s, eier } = zuechterei(2);
    const [a, b] = [s.eier[eier[0]!]!, s.eier[eier[1]!]!];
    const vertauscht = { ...s, eier: { ...s.eier, [a.id]: { ...a, genom: b.genom }, [b.id]: { ...b, genom: a.genom } } };
    for (const id of RIVALEN_MIT_GESICHT) {
      expect(tauschangebot(vertauscht, id)).toEqual(tauschangebot(s, id));
      expect(gegengaben(vertauscht, tauschangebot(s, id)!)).toEqual(gegengaben(s, tauschangebot(s, id)!));
    }
  });

  it('eintauschen und abgeben bringt nie Gold', () => {
    for (const seed of SEEDS) for (const ruf of [40, 70, 100]) for (const id of RIVALEN_MIT_GESICHT) {
      const { s, eier } = zuechterei(seed, 'geschaetzt', 1, ruf);
      const r = tauscheEi(s, id, 0, eier[0]!);
      expect(eiErloes(r.stand, r.ei)).toBe(tauschangebot(s, id)!.mindestwert);
      expect(gibEiAb(r.stand, r.ei.id).erloes).toBeLessThanOrEqual(eiPreis(s, eier[0]!));
    }
  });

  it('ein ausgewachsener Drache aus dem Tausch ist im Mittel nur wenig mehr wert als einer nach einem Deckrüden', () => {
    for (const id of RIVALEN_MIT_GESICHT) {
      const werte = { tausch: [] as number[], deckruede: [] as number[], gewoehnlich: [] as number[] };
      const mittel = (x: readonly number[]) => x.reduce((a, b) => a + b, 0) / x.length;
      for (let seed = 1; seed <= 60; seed++) {
        const z = festerZufall(seed, 'vergleich');
        const { s, eier } = zuechterei(seed, 'geschaetzt', 1);
        const spaet = { ...s, woche: 218 };
        const { art } = tauschangebot(spaet, id)!;
        const tier = (geschlecht: 'weiblich' | 'maennlich') => erzeugeWildDrache(art, z, {
          id: `V-${geschlecht}`, name: 'Vergleich', woche: spaet.woche, alter: 40, herkunft: 'markt', geschlecht, bindung: 50, trainiert: 1,
        });
        const mutter = tier('weiblich');
        const wert = (genom: Genom) => marktwert({ ...mutter, genom }, spaet.woche);
        const nachwuchs = (vater: Drache) => wert(verpaare(mutter.genom, vater.genom, z, { kindId: 'V' }).genom);
        werte.tausch.push(wert(tauscheEi(spaet, id, 0, eier[0]!).ei.genom));
        werte.gewoehnlich.push(nachwuchs(tier('maennlich')));
        for (const r of deckruedenDerSaison(seed, spaet.woche)) if (r.artanteile[art]) werte.deckruede.push(nachwuchs(r));
      }
      expect(mittel(werte.tausch) / mittel(werte.deckruede), id).toBeLessThan(1.1);
      expect(mittel(werte.tausch) / mittel(werte.gewoehnlich), id).toBeLessThan(1.15);
    }
  });

  it('Eier desselben Züchters sind verwandt, auch über Generationen; die verschiedener Züchter nicht', () => {
    for (const seed of SEEDS) for (const id of RIVALEN_MIT_GESICHT) {
      const { s, eier } = zuechterei(seed, 'geschaetzt', 3);
      const ids: string[] = [];
      let x = s;
      const partner: Record<RivaleId, RivaleId> = {
        ammerland: 'glutgrund', silberquell: 'kaltfurt', kaltfurt: 'ammerland', glutgrund: 'wolkenweid', wolkenweid: 'silberquell',
        nebelmoor: 'ammerland', rabenstein: 'ammerland', dornenhag: 'ammerland',
      };
      // Jahr 1, dann neun Jahre später (zwei Generationen weiter), dazu ein anderer Züchter.
      for (const [rivale, woche, i] of [[id, 2, 0], [id, 218, 1], [partner[id], 218, 2]] as const) {
        const r = tauscheEi({ ...x, woche }, rivale, 0, eier[i]!);
        x = r.stand;
        ids.push(r.ei.id);
      }
      for (const eiId of ids) x = { ...x, stammbaum: { ...x.stammbaum, [eiId]: { mutter: x.eier[eiId]!.mutter, vater: x.eier[eiId]!.vater } } };
      expect(erwarteteInzucht(x.stammbaum, ids[0]!, ids[1]!)).toBeGreaterThan(0);
      expect(erwarteteInzucht(x.stammbaum, ids[1]!, ids[2]!)).toBe(0);
    }
  });

  it('schlüpft wie jedes Ei, mit Eltern und Großeltern beim Namen; Laden erhält den Stand', () => {
    for (const seed of SEEDS) {
      const { s, eier } = zuechterei(seed, 'geschaetzt', 1);
      // Spät genug, dass das Aushängeschild einen Vorgänger hat.
      const r = tauscheEi({ ...s, woche: 240 }, 'silberquell', 0, eier[0]!);
      expect(deserialisiere(serialisiere(r.stand))).toEqual(r.stand);
      let x: Spielstand = { ...r.stand, eier: { [r.ei.id]: { ...r.stand.eier[r.ei.id]!, schlupfSicher: true } } };
      x = brueteAlle(x);
      for (let i = 0; i < brutdauer('normal') && !x.drachen[r.ei.id]; i++) x = beendeWoche(x).stand;
      const info = sichtbareInfo(x, r.ei.id);
      expect([info.eltern.mutter!.name, info.eltern.vater!.name].every((n) => n.endsWith(', Gestüt Silberquell'))).toBe(true);
      expect(info.grosseltern.filter((g) => g?.name.endsWith(', Gestüt Silberquell'))).toHaveLength(1);
      expect(info.inzucht).toBe(0);
    }
  });

  it('ohne freies Nest wartet das Ei in der Eierkiste und geht nach der Frist an einen Halter', () => {
    const { s, eier } = zuechterei(4, 'geschaetzt', 1);
    const r = tauscheEi(s, 'glutgrund', 0, eier[0]!);
    let x = r.stand;
    for (let i = 0; i < 2; i++) x = beendeWoche(x).stand;
    expect(x.eier[r.ei.id]).toBeUndefined();
    expect(x.zucht.halterEier.map((h) => h.ei.id)).toContain(r.ei.id);
  });

  it('ein Stand ohne das neue Feld lädt und gilt als nie getauscht', () => {
    const alt = deserialisiere(serialisiere(zuechterei(1).s));
    expect(alt.rivalen.tausch).toBeUndefined();
    expect(tauschGrund(alt, 'ammerland')).toBeNull();
  });
});
