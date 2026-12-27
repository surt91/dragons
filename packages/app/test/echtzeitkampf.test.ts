import { describe, expect, it } from 'vitest';
import { KAMPF_ECHTZEIT, NPC_ARTWERTE, echtzeitkampf as ek, probeEchtzeitaufgabe } from '@drachen/kern';
import { ECHTZEIT_BILD, type EchtzeitAblauf, anlaufRing, beginne, druecke, figurBild, getaeuscht, klaenge, weiter } from '../src/minispiele/kampf/echtzeit/ablauf.ts';

const aufgabe = probeEchtzeitaufgabe({ seed: 5, eigen: NPC_ARTWERTE.glutdrache, gegnerart: 'lindwurm', niveau: 1, fuehrung: 0.5 });

/** Der Spieler drückt selbst, den Gegner führt `gegner`. */
const gegen = (gegner: ek.Echtzeitpilot) => ({ eigen: null, gegner });

/** Spielt mit einem Piloten statt des Spielers bei einer Bildrate zu Ende. */
function spiele(bildrate: number): EchtzeitAblauf {
  let ab = beginne(aufgabe);
  const fuehrung = { gegner: ek.gegnerPilot(aufgabe), eigen: ek.erzeugeEchtzeitpilot(aufgabe, 'eigen', 0.6, 9) };
  for (let i = 1; ab.zustand.sieger === null; i++) ab = weiter(aufgabe, ab, i / bildrate, 1, fuehrung);
  return ab;
}

describe('Ablauf des Echtzeit-Kampfs', () => {
  it('hängt nicht an der Bildrate, und der Kern spielt die gemeldeten Kommandos genauso nach', () => {
    const a = spiele(144), b = spiele(30);
    expect(a.zuege).toEqual(b.zuege);
    expect(a.zustand).toEqual(b.zustand);
    expect(ek.spieleNach(aufgabe, a.zuege)).toEqual(a.zustand);
  });

  it('merkt sich ein zu frühes Kommando kurz und verwirft es danach', () => {
    const still: ek.Echtzeitpilot = () => null;
    const sperre = (schritte: number): EchtzeitAblauf => {
      const ab = beginne(aufgabe);
      return { ...ab, zustand: { ...ab.zustand, eigen: { ...ab.zustand.eigen, sperreBis: schritte } } };
    };
    const puffer = Math.round(ECHTZEIT_BILD.puffer * KAMPF_ECHTZEIT.schritteJeSekunde);
    const nach = (ab: EchtzeitAblauf): EchtzeitAblauf => {
      let x = druecke(ab, 'abwehr');
      for (let i = 1; i <= 40; i++) x = weiter(aufgabe, x, i / 60, 1, gegen(still));
      return x;
    };
    expect(nach(sperre(puffer - 2)).zuege).toEqual([{ schritt: puffer - 2, eingabe: 'abwehr' }]);
    expect(nach(sperre(puffer + 5)).zuege).toEqual([]);
  });

  it('macht aus Angriff und Abwehrtaste eine eigene Finte und meldet, wenn der Gegner hereinfällt', () => {
    const wehrtAb: ek.Echtzeitpilot = (z) => (z.schritt === 20 ? 'ausweichen' : null);
    let ab = druecke(beginne(aufgabe), 'vorstoss');
    for (let i = 1; i <= 40; i++) {
      if (i === 15) ab = druecke(ab, 'abwehr');
      ab = weiter(aufgabe, ab, i / 60, 1, gegen(wehrtAb));
    }
    expect(ab.zaehler).toMatchObject({ eigeneAngriffe: 0, eigeneFinten: 1, gelungen: 1 });
    expect(getaeuscht(ab, 'gegner')).toBe(true);
    expect(ek.spieleNach(aufgabe, ab.zuege).sieger).not.toBeNull();
  });

  it('meldet eine Finte erst beim Abbruch, mit dem Ruhigen Auge schon vorher', () => {
    const mitAuge = probeEchtzeitaufgabe({ seed: 5, eigen: NPC_ARTWERTE.glutdrache, gegnerart: 'lindwurm', niveau: 1, fuehrung: 0.5, handhabung: { vorstossKosten: 0, odemKosten: 0, ausweichenKosten: 0, ruhigesAuge: 1 } });
    const lauf = (auge: boolean): (string | null)[] => {
      let ab = auge ? druecke(beginne(mitAuge), 'ruhigesAuge') : beginne(mitAuge);
      const folge: (string | null)[] = [];
      for (let i = 1; i < 75; i++) {
        ab = weiter(mitAuge, ab, i / 60, 1, gegen((z) => (z.schritt === 2 ? { finte: 'vorstoss' } : null)));
        const r = anlaufRing(ab, 'gegner');
        if (r && (folge.length === 0 || folge.at(-1) !== r.finte)) folge.push(r.finte);
      }
      return folge;
    };
    expect(lauf(false)).toEqual([null, 'zersprungen']);
    expect(lauf(true)).toEqual(['erkannt', 'zersprungen']);
  });

  it('zu zweit führen beide ihre Drachen; auch der linke büßt für eine Finte, und der Kern spielt beide nach', () => {
    const zwei: ek.Echtzeitaufgabe = { ...aufgabe, zweispieler: true, eigen: { ...aufgabe.eigen, buesst: true } };
    let ab = druecke(beginne(zwei), 'vorstoss', 'gegner');
    let eigenGetaeuscht = false;
    for (let i = 1; ab.zustand.sieger === null; i++) {
      if (i === 5) ab = druecke(ab, 'ausweichen');
      if (i === 15) ab = druecke(ab, 'abwehr', 'gegner');
      if (i > 90 && i % 30 === 0) ab = druecke(ab, 'vorstoss', 'gegner');
      ab = weiter(zwei, ab, i / 60, 1, { eigen: null, gegner: null });
      eigenGetaeuscht ||= getaeuscht(ab, 'eigen');
    }
    expect(eigenGetaeuscht).toBe(true);
    expect(ab.zustand.sieger).toBe('gegner');
    expect(ek.spieleNach(zwei, ab.zuege)).toEqual(ab.zustand);
  });

  it('lässt fremde Angriffe schon im Anlauf hören, Vorstoß und Odem verschieden, den eigenen nicht', () => {
    const hoere = (eigen: ek.Spielereingabe | null, gegner: ek.Eingabe): string[] => {
      let ab = eigen ? druecke(beginne(aufgabe), eigen) : beginne(aufgabe);
      const liste: string[] = [];
      for (let i = 1; i < 90; i++) {
        const neu = weiter(aufgabe, ab, i / 60, 1, gegen((z) => (z.schritt === 0 ? gegner : null)));
        liste.push(...klaenge(ab, neu, false));
        ab = neu;
      }
      return liste;
    };
    expect(hoere(null, 'vorstoss')).toEqual(['anlaufVorstoss', 'treffer']);
    expect(hoere(null, 'odem')).toEqual(['anlaufOdem', 'treffer']);
    expect(hoere(null, { finte: 'odem' })).toEqual(['anlaufOdem', 'finte']);
    expect(hoere('vorstoss', 'ausweichen').filter((x) => x.startsWith('anlauf'))).toEqual([]);
  });

  it('zeigt im Anlauf erst die Haltung, dann den Schlag; der Ring läuft ab', () => {
    let ab = druecke(beginne(aufgabe), 'vorstoss');
    const arten: string[] = [];
    let ring = 1;
    for (let i = 1; i < 60; i++) {
      ab = weiter(aufgabe, ab, i / 60, 1, gegen(() => null));
      const r = anlaufRing(ab, 'eigen');
      if (!r) break;
      expect(r.rest).toBeLessThanOrEqual(ring);
      ring = r.rest;
      const w = figurBild(ab, 'eigen', 0, 0).wunsch.art;
      if (arten.at(-1) !== w) arten.push(w);
    }
    expect(arten).toEqual(['ansage', 'ausfuehrung']);
    expect(ring).toBeLessThan(0.1);
  });
});
