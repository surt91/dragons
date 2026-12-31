import { describe, expect, it } from 'vitest';
import {
  type Besuch, BESUCH_GAESTE, BESUCH_GAESTE_IDS, BESUCH_REGELN, type Brief, type RivaleId, type Spielstand, beendeWoche, besuchBis, besuchInfo, besuchsWunschText,
  deserialisiere, eigeneDrachen, erfuelltBesuchswunsch, festtagInWoche, kalender, offenerBesuch, pinnwand, pruefeBesuchAbsagen, pruefeBesuchZeigen, rivaleBegegnet,
  rivalenVerhaeltnis, sageBesuchAb, serialisiere, verkaufeDrache, weiter, zeigeBesuch,
} from '../../src/index.ts';
import { besuchImWochenwechsel } from '../../src/spiel/besuch.ts';
import { BESUCH_BRIEFE_MAX } from '../../src/spiel/daten/post.ts';
import { spiele } from '../../werkzeuge/spieler.ts';
import { fuegeTierHinzu, leeresGestuet } from './hilfen.ts';

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];

/** Ein Gestüt mit einem erwachsenen Glutdrachen und einem Jungtier. */
function gestuet(seed = 1): { stand: Spielstand; alt: string; jung: string } {
  const a = fuegeTierHinzu({ ...leeresGestuet(seed), woche: 40 }, { geschlecht: 'weiblich' });
  const j = fuegeTierHinzu(a.stand, { geschlecht: 'maennlich', alter: 4 });
  return { stand: j.stand, alt: a.id, jung: j.id };
}

const mitBesuch = (s: Spielstand, b: Partial<Besuch> = {}): Spielstand => ({
  ...s, besuch: { gast: 'dorfkinder', wunsch: { art: 'jungtier' }, woche: s.woche, ausgang: { art: 'offen' }, ...b },
});
const kennt = (s: Spielstand, ...ids: RivaleId[]): Spielstand => ({
  ...s, rivalen: { ...s.rivalen, begegnet: Object.fromEntries(ids.map((id) => [id, { woche: 1, art: 'zweikampf' as const }])) },
});

/** Lässt nur die Wochen vergehen (ohne Wochenlauf) und sammelt alle Ankündigungen; das Gestüt altert dabei nicht. */
function ankuendigungen(s0: Spielstand, wochen: number): { besuch: Besuch; stand: Spielstand }[] {
  const liste: { besuch: Besuch; stand: Spielstand }[] = [];
  let s = s0;
  for (let w = 0; w < wochen; w++) {
    s = {
      ...s, woche: s.woche + 1,
      drachen: Object.fromEntries(Object.values(s.drachen).map((d) => [d.id, { ...d, geschluepft: d.geschluepft + 1 }])),
    };
    const n = besuchImWochenwechsel(s);
    if (n !== s) liste.push({ besuch: n.besuch!, stand: n });
    s = n;
  }
  return liste;
}

describe('Besuch: Häufigkeit und Auswahl', () => {
  it('kommt ein- bis zweimal im Spieljahr, nie vor der ersten Woche, nie zu dicht und nie in einer Festwoche', () => {
    const jahre = 20;
    let summe = 0;
    for (const seed of SEEDS) {
      const { stand } = gestuet(seed);
      const liste = ankuendigungen({ ...stand, woche: 0 }, jahre * 24);
      summe += liste.length;
      for (const [i, { besuch }] of liste.entries()) {
        expect(besuch.woche).toBeGreaterThanOrEqual(BESUCH_REGELN.abWoche);
        expect(festtagInWoche(besuch.woche)).toBeNull();
        if (i > 0) expect(besuch.woche - liste[i - 1]!.besuch.woche).toBeGreaterThanOrEqual(BESUCH_REGELN.abstand);
      }
    }
    const jeJahr = summe / (SEEDS.length * jahre);
    expect(jeJahr).toBeGreaterThan(0.9);
    expect(jeJahr).toBeLessThan(1.7);
  });

  it('wünscht nur, was ein anwesender Drache jetzt und am Ende der Frist erfüllt', () => {
    for (const seed of SEEDS) {
      const { stand } = gestuet(seed);
      const alle = ankuendigungen(kennt(stand, 'ammerland', 'kaltfurt', 'silberquell', 'wolkenweid', 'glutgrund'), 480);
      expect(alle.length).toBeGreaterThan(5);
      for (const { besuch, stand: s } of alle) {
        const passt = eigeneDrachen(s).filter((d) => erfuelltBesuchswunsch(d, s.woche, besuch.wunsch) && erfuelltBesuchswunsch(d, besuchBis(besuch), besuch.wunsch));
        expect(passt.length).toBeGreaterThan(0);
        expect(besuchInfo(s)!.kandidaten.some((k) => k.grund === null)).toBe(true);
        expect(BESUCH_GAESTE[besuch.gast].wuensche).toContainEqual(besuch.wunsch);
        // Jakob setzt sich ins Gras: Er kommt nie im Winter, auch nicht am Ende der Frist
        if (besuch.gast === 'wolkenweid') {
          for (const w of [besuch.woche, besuchBis(besuch)]) expect(kalender(w).jahreszeit).not.toBe('winter');
        }
      }
    }
  });

  it('ohne Drachen oder mit lauter abwesenden kündigt sich niemand an', () => {
    expect(ankuendigungen({ ...leeresGestuet(3), woche: 40 }, 200)).toEqual([]);
    const a = fuegeTierHinzu({ ...leeresGestuet(3), woche: 40 }, { geschlecht: 'weiblich' });
    const weg: Spielstand = { ...a.stand, expeditionen: { ...a.stand.expeditionen, unterwegs: [{ drachenId: a.id } as never] } };
    expect(ankuendigungen(weg, 200)).toEqual([]);
  });

  it('Rivalen kommen erst nach der ersten Begegnung; derselbe Gast nie zweimal hintereinander, wenn andere können', () => {
    let rivalen = 0;
    for (const seed of SEEDS) {
      const { stand } = gestuet(seed);
      expect(ankuendigungen(stand, 480).every((x) => x.besuch.gast === 'dorfkinder')).toBe(true);
      // Meister Glutgrund kann sich immer einen Glutdrachen wünschen, die Dorfkinder immer ein Jungtier
      const mit = ankuendigungen(kennt(stand, 'glutgrund'), 480);
      rivalen += mit.filter((x) => x.besuch.gast === 'glutgrund').length;
      for (const [i, x] of mit.entries()) if (i > 0) expect(x.besuch.gast).not.toBe(mit[i - 1]!.besuch.gast);
    }
    expect(rivalen).toBeGreaterThan(20);
  });

  it('der Brief nennt den Wunsch, liegt im eigenen Stapel und füllt alle Platzhalter', () => {
    for (const seed of SEEDS) {
      const { stand } = gestuet(seed);
      const alle = ankuendigungen(kennt(stand, 'ammerland', 'kaltfurt', 'silberquell', 'wolkenweid', 'glutgrund'), 480);
      for (const { besuch, stand: s } of alle) {
        const b = s.post.at(-1)!;
        expect(b.art).toBe('besuch');
        expect(b.text).toContain(besuchsWunschText(besuch.wunsch));
        expect(b.text).not.toMatch(/[{}]/);
      }
      expect(alle.at(-1)!.stand.post.filter((b: Brief) => b.art === 'besuch').length).toBeLessThanOrEqual(BESUCH_BRIEFE_MAX);
    }
  });
});

describe('Besuch: zeigen, absagen, verstreichen lassen', () => {
  it('jeder Gast: Bindung und Lebensbuch; Verhältnis nur bei Züchtern; kein Gold, kein Ruf', () => {
    for (const gast of BESUCH_GAESTE_IDS) {
      const g = gestuet();
      const rivale = gast === 'dorfkinder' ? null : gast;
      const s = mitBesuch(rivale ? kennt(g.stand, rivale) : g.stand, { gast });
      const n = zeigeBesuch(s, g.jung);
      expect(n.drachen[g.jung]!.bindung).toBeGreaterThan(s.drachen[g.jung]!.bindung);
      const eintraege = n.drachen[g.jung]!.lebensbuch.filter((e) => e.art === 'besuch');
      expect(eintraege).toHaveLength(1);
      expect(eintraege[0]!.text).not.toMatch(/[{}]/);
      expect(n.gestuet).toEqual(s.gestuet);
      if (rivale) expect(rivalenVerhaeltnis(n, rivale)!.punkte).toBe(rivalenVerhaeltnis(s, rivale)!.punkte + 1);
      else expect(n.rivalen).toEqual(s.rivalen);
      const info = besuchInfo(n)!;
      expect(info.status).toBe('gezeigt');
      expect(info.moment!.text).not.toMatch(/[{}]/);
    }
  });

  it('Anlass und Moment gehören zum Brief: Schreibt Till, kommt auch Till', () => {
    const g = gestuet();
    BESUCH_GAESTE.dorfkinder.briefe.forEach((brief, i) => {
      const s = mitBesuch(g.stand, { gast: 'dorfkinder', brief: i });
      expect(besuchInfo(s)!.anlass.text).toBe(brief.anlass);
      expect(besuchInfo(zeigeBesuch(s, g.jung))!.moment!.text.includes('Till')).toBe(brief.text.includes('Till'));
    });
    // Ältere Stände kennen den Brief nicht: Es gilt der erste.
    expect(besuchInfo(mitBesuch(g.stand, { gast: 'dorfkinder' }))!.anlass.text).toBe(BESUCH_GAESTE.dorfkinder.briefe[0]!.anlass);
  });

  it('zeigt sich je Besuch nur einmal, auch kein zweiter Drache', () => {
    const g = gestuet();
    const zweit = fuegeTierHinzu(g.stand, { geschlecht: 'weiblich', alter: 5 });
    const n = zeigeBesuch(mitBesuch(zweit.stand), g.jung);
    for (const id of [g.jung, zweit.id]) {
      expect(pruefeBesuchZeigen(n, id)).not.toBeNull();
      expect(() => zeigeBesuch(n, id)).toThrow();
    }
    expect(() => sageBesuchAb(n)).toThrow();
  });

  it('nur passende, eigene, anwesende Drachen; geschonte dürfen', () => {
    const g = gestuet();
    const s = mitBesuch(g.stand);
    expect(pruefeBesuchZeigen(g.stand, g.jung)).not.toBeNull();
    expect(pruefeBesuchZeigen(s, 'gibtsnicht')).not.toBeNull();
    expect(pruefeBesuchZeigen(s, g.alt)).toContain('ein Jungtier');
    expect(pruefeBesuchZeigen(s, g.jung)).toBeNull();
    const d = s.drachen[g.jung]!;
    const geschont: Spielstand = { ...s, drachen: { ...s.drachen, [g.jung]: { ...d, blessur: { bis: s.woche + 3 } as never } } };
    expect(pruefeBesuchZeigen(geschont, g.jung)).toBeNull();
    const weg: Spielstand = { ...s, expeditionen: { ...s.expeditionen, unterwegs: [{ drachenId: g.jung } as never] } };
    expect(pruefeBesuchZeigen(weg, g.jung)).not.toBeNull();
    expect(besuchInfo(weg)!.kandidaten.map((k) => k.drachenId)).toEqual([g.jung]);
  });

  it('Absagen und Verstreichen ändern nichts als den Besuch selbst', () => {
    const g = gestuet();
    const s = mitBesuch(g.stand);
    const ab = sageBesuchAb(s);
    expect({ ...ab, besuch: undefined }).toEqual({ ...s, besuch: undefined });
    expect(besuchInfo(ab)!.status).toBe('abgesagt');
    expect(pruefeBesuchAbsagen(ab)).not.toBeNull();
    expect(pruefeBesuchZeigen(ab, g.jung)).not.toBeNull();

    const letzte = { ...s, woche: besuchBis(s.besuch!) };
    expect(offenerBesuch(letzte)).not.toBeNull();
    const danach = { ...s, woche: besuchBis(s.besuch!) + 1 };
    expect(besuchInfo(danach)!.status).toBe('verstrichen');
    expect(pruefeBesuchZeigen(danach, g.jung)).not.toBeNull();

    // Der Wochenlauf verläuft mit und ohne (verpassten) Besuch gleich.
    let a = s;
    let b = g.stand;
    for (let i = 0; i < 6; i++) [a, b] = [beendeWoche(a).stand, beendeWoche(b).stand];
    expect({ ...a, besuch: undefined, post: a.post.filter((x) => x.art !== 'besuch') }).toEqual({ ...b, besuch: undefined, post: b.post.filter((x) => x.art !== 'besuch') });
  });

  it('ein Besuch hält „Weiter“ nicht an und hängt bis zum Ende der Frist an der Pinnwand', () => {
    const g = gestuet();
    const s = mitBesuch(g.stand);
    expect(weiter(s).stand.woche).toBeGreaterThan(s.woche);
    const zettel = (x: Spielstand) => pinnwand(x).eintraege.filter((e) => e.art === 'besuch');
    expect(zettel(s)).toHaveLength(1);
    expect(zettel({ ...s, woche: besuchBis(s.besuch!) })).toHaveLength(1);
    expect(zettel({ ...s, woche: besuchBis(s.besuch!) + 1 })).toHaveLength(0);
    expect(zettel(zeigeBesuch(s, g.jung))).toHaveLength(0);
    expect(zettel(sageBesuchAb(s))).toHaveLength(0);
  });

  it('ist der einzige passende Drache fort, bleibt der Besuch ohne Kandidaten offen', () => {
    const g = gestuet();
    const t = verkaufeDrache(mitBesuch(g.stand), g.jung).stand;
    expect(besuchInfo(t)!.kandidaten).toEqual([]);
    expect(besuchInfo(t)!.status).toBe('offen');
  });
});

describe('Besuch: Spielstand und langer Lauf', () => {
  it('ein Stand ohne das Feld lädt, einer mit Besuch bleibt erhalten', () => {
    const g = gestuet();
    expect('besuch' in g.stand).toBe(false);
    const ohne = deserialisiere(serialisiere(g.stand));
    expect(besuchInfo(ohne)).toBeNull();
    const mit = zeigeBesuch(mitBesuch(g.stand), g.jung);
    expect(deserialisiere(serialisiere(mit)).besuch).toEqual(mit.besuch);
  });

  it('der simulierte Spieler zeigt über Jahre Drachen, ohne dass ein Rivale unbekannt zu Besuch kommt', () => {
    for (const seed of [11, 12]) {
      const s = spiele(seed, { haltung: 'bindung', p: 0.6, besuche: true }, { jahre: 3 });
      const besuche = Object.values(s.drachen).flatMap((d) => d.lebensbuch.filter((e) => e.art === 'besuch'));
      expect(besuche.length).toBeGreaterThan(0);
      if (s.besuch && s.besuch.gast !== 'dorfkinder') expect(rivaleBegegnet(s, s.besuch.gast)).toBe(true);
    }
  }, 60_000);
});
