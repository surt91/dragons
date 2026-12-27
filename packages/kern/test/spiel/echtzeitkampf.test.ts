import { describe, expect, it } from 'vitest';
import {
  AUFLOESUNG, KAMPF_ECHTZEIT, KAMPF_PUNKTE, NPC_ARTWERTE, SPIEL_ARTEN, kampfwertung,  type Kommando, type SpielArt, echtzeitkampf as ek, probeEchtzeitaufgabe,
} from '../../src/index.ts';

const aufgabe = (eigen: SpielArt = 'glutdrache', gegner: SpielArt = eigen, seed = 1, fuehrung = 0.5) =>
  probeEchtzeitaufgabe({ seed, eigen: NPC_ARTWERTE[eigen], gegnerart: gegner, niveau: 1, fuehrung });

/** Spielt feste Kommandos beider Seiten bis zu einem Schritt; liefert alle Zustände. */
function ablauf(a: ek.Echtzeitaufgabe, eigen: Record<number, ek.Eingabe>, gegner: Record<number, ek.Eingabe>, bis: number): ek.Echtzeitzustand[] {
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
    expect(ek.pruefeEingabe(a, leer, 'eigen', 'vorstoss')).toBe('kraft');
    expect(ek.pruefeEingabe(a, leer, 'eigen', 'abwehr')).toBeNull();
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
      const a = { ...aufgabe('lindwurm', 'wyvern', seed, 0.8), eigen: { ...aufgabe('lindwurm').eigen, auge: 1 } };
      expect(ek.spieleNach(a, ek.echtzeitEingaben(a, 0.6, seed))).toEqual(ek.echtzeitBeiP(a, 0.6, seed));
    }
  });

  it('fremde oder ungeordnete Eingaben sind ein Spielfehler; der Gegner nimmt nur im Zweispieler-Kampf welche an', () => {
    const a = aufgabe();
    for (const falsch of [
      null, [{ schritt: 0, eingabe: 'tanzen' }], [{ schritt: 5, eingabe: 'abwehr' }, { schritt: 4, eingabe: 'abwehr' }],
      [{ schritt: 0.5, eingabe: 'abwehr' }], [{ schritt: 1e6, eingabe: 'abwehr' }],
    ]) expect(() => ek.spieleNach(a, falsch as never)).toThrow();
    const vomZweiten: ek.Echtzeitzug[] = [{ schritt: 0, eingabe: 'vorstoss', gegner: true }];
    expect(ek.pruefeEingaben(a, vomZweiten)).toMatch(/selbst/);
    expect(ek.spieleNach({ ...a, zweispieler: true }, vomZweiten).eigen.lp).toBeLessThan(a.eigen.werte.lp);
  });

  it('Techniken senken die Kraft je Kommando, nie unter null', () => {
    const mit = (vorstossKosten: number) => probeEchtzeitaufgabe({
      seed: 1, eigen: NPC_ARTWERTE.glutdrache, gegnerart: 'wyvern', handhabung: { vorstossKosten, odemKosten: 0, ausweichenKosten: 0, ruhigesAuge: 1 },
    }).eigen;
    expect(mit(-0.5)).toMatchObject({ auge: 1, kosten: { ...KAMPF_ECHTZEIT.kosten, vorstoss: KAMPF_ECHTZEIT.kosten.vorstoss - 0.5 } });
    expect(mit(-9).kosten.vorstoss).toBe(0);
  });

  it('mehr Konstitution und Panzerung geben mehr Lebenspunkte', () => {
    const lp = (w: number) => probeEchtzeitaufgabe({ seed: 1, gegnerart: 'wyvern', eigen: { ...NPC_ARTWERTE.glutdrache, konstitution: w, panzerung: w } }).eigen.werte.lp;
    expect(lp(90)).toBe(KAMPF_ECHTZEIT.lp.grund + 90 * (KAMPF_ECHTZEIT.lp.jeKonstitution + KAMPF_ECHTZEIT.lp.jePanzerung));
    expect(lp(20)).toBeLessThan(lp(90));
  });

  it('die Wertung passt zu kampfwertung: Nur der Sieger steht über dem Aufschlag; bessere Führung gibt einen höheren Bezug', () => {
    for (const [i, art] of SPIEL_ARTEN.entries()) {
      const a = aufgabe(art, art, i + 1, 0.6);
      for (const p of [0, 0.6, 1]) {
        const z = ek.echtzeitBeiP(a, p);
        const w = ek.echtzeitWertung(a, z);
        for (const seite of ek.KAMPFSEITEN) {
          expect(kampfwertung(w[seite]).sieg).toBe(z.sieger === seite);
          if (z.sieger !== seite) expect(w[seite]).toBeLessThan(KAMPF_PUNKTE.sieg);
        }
      }
      const b = ek.echtzeitBezug(a);
      expect(b.null).toBeLessThanOrEqual(b.sauber);
      expect(b.sauber).toBeLessThan(b.ideal);
    }
  });

  describe('Finte (Abbruch)', () => {
    it('trifft nie, kostet weniger Kraft als ein Angriff und lässt den Angreifer kurz offen', () => {
      for (const art of SPIEL_ARTEN) for (const gegen of SPIEL_ARTEN) for (const gezeigt of ['vorstoss', 'odem'] as const) {
        const a = aufgabe(art, gegen);
        const alle = ablauf(a, {}, { 0: { finte: gezeigt } }, 240);
        expect(treffer(alle)).toHaveLength(0);
        const offen = alle.filter((z) => z.gegner.haltung.art === 'abbruch');
        expect(offen).toHaveLength(KAMPF_ECHTZEIT.finte.offen * KAMPF_ECHTZEIT.schritteJeSekunde);
        expect(alle.at(-1)!.gegner.haltung.art).toBe('frei');
      }
      expect(KAMPF_ECHTZEIT.finte.kosten).toBeLessThan(Math.min(KAMPF_ECHTZEIT.kosten.vorstoss, KAMPF_ECHTZEIT.kosten.odem));
    });

    it('nach dem Abbruch folgt der echte Angriff sofort und mit vollem Anlauf', () => {
      let finten = 0;
      for (let seed = 1; seed <= 20; seed++) {
        const a = aufgabe('glutdrache', 'glutdrache', seed, 0.85);
        const alle: ek.Echtzeitzustand[] = [];
        ek.spieleEchtzeit(a, () => null, ek.gegnerPilot(a), (z) => alle.push(z));
        alle.forEach((z, i) => {
          if (z.gegner.haltung.art !== 'frei' || alle[i - 1]?.gegner.haltung.art !== 'abbruch' || z.sieger !== null) return;
          finten++;
          const danach = alle[i + 1]!.gegner.haltung;
          expect(danach).toMatchObject({ art: 'anlauf', abbruch: null });
          if (danach.art === 'anlauf') expect(danach.ende - danach.beginn).toBe(ek.anlaufDauer(danach.kommando, a.gegner, a.eigen));
        });
      }
      expect(finten).toBeGreaterThan(5);
    });

    it('schwache Gegner finten nicht, starke manchmal', () => {
      const finten = (fuehrung: number): number => {
        let n = 0;
        for (let seed = 1; seed <= 30; seed++) {
          const a = aufgabe('glutdrache', 'glutdrache', seed, fuehrung);
          const g = ek.gegnerPilot(a);
          ek.spieleEchtzeit(a, () => null, (z) => { const k = g(z); if (k !== null && typeof k !== 'string') n++; return k; });
        }
        return n;
      };
      expect(finten(0.15)).toBe(0);
      expect(finten(0.85)).toBeGreaterThan(10);
    });
  });

  describe('eigene Finte', () => {
    const a = aufgabe();
    const S = KAMPF_ECHTZEIT.schritteJeSekunde;
    const kraftVoll = a.eigen.werte.kraft;

    it('eine Abwehrtaste bricht den Anlauf in der ersten Hälfte ab und gibt Kraft zurück', () => {
      for (const taste of ['ausweichen', 'abwehr'] as const) {
        const alle = ablauf(a, { 0: 'vorstoss', 15: taste }, {}, 16);
        expect(alle.at(-1)!.eigen.haltung.art).toBe('abbruch');
        expect(kraftVoll - alle.at(-1)!.eigen.kraft).toBeCloseTo(KAMPF_ECHTZEIT.finte.kosten, 0);
        expect(treffer(ablauf(a, { 0: 'vorstoss', 15: taste }, {}, 120))).toHaveLength(0);
      }
    });

    it('danach ist es zu spät: Der Angriff läuft weiter', () => {
      const dauer = ek.anlaufDauer('vorstoss', a.eigen, a.gegner);
      const spaet = Math.ceil(KAMPF_ECHTZEIT.finte.ab * dauer) + 1;
      expect(treffer(ablauf(a, { 0: 'vorstoss', [spaet]: 'abwehr' }, {}, 120))).toHaveLength(1);
    });

    it('wer darauf abwehrt, kann lange keine neue Abwehr heben; ohne Finte gilt die normale Sperre', () => {
      const frei = (eigen: Record<number, ek.Eingabe>, seite: ek.Kampfseite, gegner: Record<number, ek.Eingabe>): number => {
        const alle = ablauf(a, eigen, gegner, 90);
        const ende = alle.findIndex((z, i) => i > 0 && z[seite].haltung.art === 'frei' && alle[i - 1]![seite].haltung.art === 'schutz');
        return alle[ende]![seite].sperreBis - ende;
      };
      expect(frei({ 0: 'vorstoss', 20: 'abwehr' }, 'gegner', { 15: 'ausweichen' })).toBe(KAMPF_ECHTZEIT.sperre.getaeuscht * S);
      expect(frei({}, 'gegner', { 15: 'ausweichen' })).toBe(KAMPF_ECHTZEIT.sperre.normal * S);
    });

    it('der Gegner fällt manchmal herein, ein starker seltener; wer ständig täuscht, täuscht ihn seltener', () => {
      const quote = (fuehrung: number, immer: boolean): number => {
        let finten = 0, herein = 0;
        for (let seed = 1; seed <= 60; seed++) {
          const b = aufgabe('glutdrache', 'glutdrache', seed, fuehrung);
          let n = 0, vorher = false;
          ek.spieleEchtzeit(b, (z) => {
            const h = z.eigen.haltung;
            if (h.art === 'frei') return ek.pruefeEingabe(b, z, 'eigen', 'vorstoss') === null ? 'vorstoss' : null;
            if (h.art === 'anlauf' && z.schritt - h.beginn === 20 && (immer || n === 0)) { n++; finten++; return 'abwehr'; }
            return null;
          }, ek.gegnerPilot(b), (z) => {
            const h = z.gegner.haltung;
            const jetzt = h.art === 'schutz' && h.getaeuscht;
            if (jetzt && !vorher) herein++;
            vorher = jetzt;
          });
        }
        return herein / finten;
      };
      const mittel = quote(0.5, false);
      expect(mittel).toBeGreaterThan(0.25);
      expect(quote(0.95, false)).toBeLessThan(mittel);
      expect(quote(0.5, true)).toBeLessThan(mittel);
    });
  });

  describe('Ruhiges Auge', () => {
    const mitAuge = { ...aufgabe(), eigen: { ...aufgabe().eigen, auge: 1 } };
    const trefferNach = (eigen: Record<number, ek.Eingabe>) => treffer(ablauf(mitAuge, eigen, { 10: 'vorstoss' }, 240))[0]!.schritt - 10;

    it('streckt spätere und laufende Anläufe des Gegners, aber nicht die eigenen', () => {
      const normal = trefferNach({});
      expect(trefferNach({ 0: 'ruhigesAuge' })).toBeCloseTo(normal * KAMPF_ECHTZEIT.auge.faktor, -1);
      const mitten = trefferNach({ 30: 'ruhigesAuge' });
      expect(mitten).toBeGreaterThan(normal);
      expect(mitten).toBeLessThan(normal * KAMPF_ECHTZEIT.auge.faktor);
      expect(treffer(ablauf(mitAuge, { 0: 'ruhigesAuge', 1: 'vorstoss' }, {}, 120))[0]!.schritt - 1).toBe(ek.anlaufDauer('vorstoss', mitAuge.eigen, mitAuge.gegner));
    });

    it('geht nur so oft, wie der Drache es hat, und auch im eigenen Anlauf', () => {
      const alle = ablauf(mitAuge, { 0: 'vorstoss', 5: 'ruhigesAuge' }, {}, 10);
      expect(alle.at(-1)!.eigen).toMatchObject({ augeUebrig: 0, haltung: { art: 'anlauf' } });
      expect(ek.pruefeEingabe(mitAuge, alle.at(-1)!, 'eigen', 'ruhigesAuge')).toBe('verbraucht');
    });
  });

  it('Mut wirkt erst bei wenig Lebenspunkten und höchstens um ein Viertel', () => {
    const k = aufgabe().eigen;
    const mit = (mut: number) => ({ ...k, werte: { ...k.werte, mut } });
    const wenig = k.werte.lp * KAMPF_ECHTZEIT.aufbaeumen.unter - 1;
    expect(ek.aufbaeumen(mit(100), k.werte.lp)).toBe(1);
    expect(ek.aufbaeumen(mit(100), wenig)).toBe(1.25);
    expect(ek.aufbaeumen(mit(50), wenig)).toBe(1);
    expect(ek.aufbaeumen(mit(0), wenig)).toBe(0.75);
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
