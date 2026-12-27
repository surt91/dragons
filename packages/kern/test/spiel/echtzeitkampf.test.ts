import { describe, expect, it } from 'vitest';
import { AUFLOESUNG, KAMPF_ECHTZEIT, NPC_ARTWERTE, SPIEL_ARTEN, type Kommando, type SpielArt, echtzeitkampf as ek, probeEchtzeitaufgabe } from '../../src/index.ts';

const aufgabe = (eigen: SpielArt = 'glutdrache', gegner: SpielArt = eigen, seed = 1, fuehrung = 0.5) =>
  probeEchtzeitaufgabe({ seed, eigen: NPC_ARTWERTE[eigen], gegnerart: gegner, niveau: 1, fuehrung });

/** Spielt feste Kommandos beider Seiten bis zu einem Schritt; liefert alle Zustände. */
function ablauf(a: ek.Echtzeitaufgabe, eigen: Record<number, Kommando>, gegner: Record<number, Kommando>, bis: number): ek.Echtzeitzustand[] {
  const alle = [ek.beginneEchtzeit(a)];
  for (let i = 0; i < bis; i++) alle.push(ek.echtzeitSchritt(a, alle.at(-1)!, { eigen: eigen[i] ?? null, gegner: gegner[i] ?? null }));
  return alle;
}
const treffer = (alle: readonly ek.Echtzeitzustand[]) => alle.flatMap((z) => z.treffer);

describe('Echtzeit-Kampf', () => {
  it('kontert mit denselben Vorteilen wie der rundenweise Kampf', () => {
    for (const k of ['vorstoss', 'odem'] as const) {
      const p = AUFLOESUNG[KAMPF_ECHTZEIT.konter[k]][k];
      expect(p).toMatchObject({ art: 'vergleich', vorteil: 'ich' });
    }
  });

  it('trifft beide, wenn sich zwei Anläufe überschneiden', () => {
    const a = aufgabe();
    const t = treffer(ablauf(a, { 0: 'vorstoss' }, { 10: 'odem' }, 120));
    expect(t.map((x) => [x.angreifer, x.antwort])).toEqual([['eigen', 'offen'], ['gegner', 'offen']]);
  });

  it('gleichzeitige Treffer zählen für beide, auch beim K. o.', () => {
    const a = aufgabe();
    const start = ek.beginneEchtzeit(a);
    let z: ek.Echtzeitzustand = { ...start, eigen: { ...start.eigen, lp: 1 }, gegner: { ...start.gegner, lp: 1 } };
    for (let i = 0; i < 120; i++) z = ek.echtzeitSchritt(a, z, i === 0 ? { eigen: 'vorstoss', gegner: 'vorstoss' } : ek.KEINE_EINGABE);
    expect(z.sieger).toBe('keiner');
  });

  it('passende Abwehr senkt den Schaden deutlich, falsche und verfrühte kaum oder gar nicht', () => {
    for (const art of SPIEL_ARTEN) {
      for (const k of ['vorstoss', 'odem'] as const) {
        const a = aufgabe(art);
        const ende = ek.anlaufDauer(k, a.gegner, a.eigen);
        const passend = KAMPF_ECHTZEIT.konter[k];
        const falsch = passend === 'abwehr' ? 'ausweichen' : 'abwehr';
        const mit = (eigen: Record<number, Kommando>) => treffer(ablauf(a, eigen, { 0: k }, ende + 2))[0]!;
        const offen = mit({}), gut = mit({ [ende - 10]: passend }), schlecht = mit({ [ende - 10]: falsch }), frueh = mit({ 0: 'ausweichen' });
        expect([offen.antwort, gut.antwort, schlecht.antwort, frueh.antwort]).toEqual(['offen', 'gekontert', 'falsch', 'offen']);
        expect(gut.schaden).toBeLessThan(offen.schaden * 0.5);
        expect(schlecht.schaden).toBeLessThanOrEqual(offen.schaden);
        expect(schlecht.schaden).toBeGreaterThan(gut.schaden);
      }
    }
  });

  it('nach einem Konter sitzt ein schneller Vorstoß bei gleichen Reflexen, ein Odem nicht sicher', () => {
    const offen = KAMPF_ECHTZEIT.nachlauf.gekontert;
    expect(KAMPF_ECHTZEIT.anlauf.vorstoss + 0.2).toBeLessThan(offen);
    expect(KAMPF_ECHTZEIT.anlauf.odem + 0.2).toBeGreaterThan(offen);
  });

  it('Abwehr wirkt schon im Schritt des Kommandos', () => {
    const a = aufgabe();
    const ende = ek.anlaufDauer('vorstoss', a.gegner, a.eigen);
    expect(treffer(ablauf(a, { [ende - 1]: 'ausweichen' }, { 0: 'vorstoss' }, ende + 1))[0]!.antwort).toBe('gekontert');
  });

  it('der bessere Reflex verkürzt den eigenen und verlängert den fremden Anlauf', () => {
    const a = aufgabe('wyvern', 'glutdrache');
    expect(ek.anlaufDauer('vorstoss', a.eigen, a.gegner)).toBeLessThan(ek.anlaufDauer('vorstoss', a.gegner, a.eigen));
  });

  it('ohne Kraft kein Angriff, Abwehr geht immer; Kraft füllt sich laufend und nie über den Vorrat', () => {
    const a = aufgabe();
    const z = ek.beginneEchtzeit(a);
    const leer: ek.Echtzeitzustand = { ...z, eigen: { ...z.eigen, kraft: 0 } };
    expect(ek.pruefeKommando(leer, 'eigen', 'vorstoss')).toBe('kraft');
    expect(ek.pruefeKommando(leer, 'eigen', 'abwehr')).toBeNull();
    let x = leer;
    let vorher = 0;
    for (let i = 0; i < 1200; i++) {
      x = ek.echtzeitSchritt(a, x, ek.KEINE_EINGABE);
      expect(x.eigen.kraft).toBeGreaterThanOrEqual(vorher);
      vorher = x.eigen.kraft;
    }
    expect(vorher).toBeCloseTo(a.eigen.werte.kraft);
  });

  it('gleiche Kommandos ergeben beim Nachspielen denselben Kampf', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const a = aufgabe('lindwurm', 'wyvern', seed);
      const zuege: ek.Echtzeitzug[] = [];
      const pilot = ek.erzeugeEchtzeitpilot(a, 'eigen', 0.6, seed);
      const z = ek.spieleEchtzeit(a, (s) => {
        const k = pilot(s);
        if (k) zuege.push({ schritt: s.schritt, kommando: k });
        return k;
      }, ek.gegnerPilot(a));
      expect(ek.spieleNach(a, zuege)).toEqual(z);
    }
  });

  it('Führung lohnt sich, blindes Angreifen nicht, und Kämpfe enden vor der Höchstdauer', () => {
    let besser = 0, blind = 0, n = 0, zeit = 0;
    for (const art of SPIEL_ARTEN) {
      for (let seed = 1; seed <= 60; seed++) {
        const a = aufgabe(art, art, seed);
        const z = ek.spieleEchtzeit(a, ek.erzeugeEchtzeitpilot(a, 'eigen', 0.85, seed), ek.gegnerPilot(a));
        besser += z.sieger === 'eigen' ? 1 : 0;
        blind += ek.spieleEchtzeit(a, (s) => (s.schritt % 2 ? 'vorstoss' : 'odem'), ek.gegnerPilot(a)).sieger === 'eigen' ? 1 : 0;
        zeit += z.schritt / KAMPF_ECHTZEIT.schritteJeSekunde;
        n++;
      }
    }
    expect(besser / n).toBeGreaterThan(0.6);
    expect(blind / n).toBeLessThan(0.25);
    expect(zeit / n).toBeGreaterThan(20);
    expect(zeit / n).toBeLessThan(75);
  });
});
