import { describe, expect, it } from 'vitest';
import { KAMPF_ECHTZEIT, NPC_ARTWERTE, echtzeitkampf as ek, probeEchtzeitaufgabe } from '@drachen/kern';
import { ECHTZEIT_BILD, type EchtzeitAblauf, anlaufRing, beginne, druecke, figurBild, getaeuscht, weiter } from '../src/minispiele/kampf/echtzeit/ablauf.ts';

const aufgabe = probeEchtzeitaufgabe({ seed: 5, eigen: NPC_ARTWERTE.glutdrache, gegnerart: 'lindwurm', niveau: 1, fuehrung: 0.5 });

/** Spielt mit einem Piloten statt des Spielers bei einer Bildrate zu Ende. */
function spiele(bildrate: number): EchtzeitAblauf {
  let ab = beginne(aufgabe);
  const gegner = ek.gegnerPilot(aufgabe), selbst = ek.erzeugeEchtzeitpilot(aufgabe, 'eigen', 0.6, 9);
  for (let i = 1; ab.zustand.sieger === null; i++) ab = weiter(aufgabe, ab, i / bildrate, 1, gegner, selbst);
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
      for (let i = 1; i <= 40; i++) x = weiter(aufgabe, x, i / 60, 1, still);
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
      ab = weiter(aufgabe, ab, i / 60, 1, wehrtAb);
    }
    expect(ab.zaehler).toMatchObject({ eigeneAngriffe: 0, eigeneFinten: 1, gelungen: 1 });
    expect(getaeuscht(ab)).toBe(true);
    expect(ek.spieleNach(aufgabe, ab.zuege).sieger).not.toBeNull();
  });

  it('meldet eine Finte erst beim Abbruch, mit dem Ruhigen Auge schon vorher', () => {
    const mitAuge = probeEchtzeitaufgabe({ seed: 5, eigen: NPC_ARTWERTE.glutdrache, gegnerart: 'lindwurm', niveau: 1, fuehrung: 0.5, auge: 1 });
    const lauf = (auge: boolean): (string | null)[] => {
      let ab = auge ? druecke(beginne(mitAuge), 'ruhigesAuge') : beginne(mitAuge);
      const folge: (string | null)[] = [];
      for (let i = 1; i < 75; i++) {
        ab = weiter(mitAuge, ab, i / 60, 1, (z) => (z.schritt === 2 ? { finte: 'vorstoss' } : null));
        const r = anlaufRing(ab, 'gegner');
        if (r && (folge.length === 0 || folge.at(-1) !== r.finte)) folge.push(r.finte);
      }
      return folge;
    };
    expect(lauf(false)).toEqual([null, 'zersprungen']);
    expect(lauf(true)).toEqual(['erkannt', 'zersprungen']);
  });

  it('zeigt im Anlauf erst die Haltung, dann den Schlag; der Ring läuft ab', () => {
    let ab = druecke(beginne(aufgabe), 'vorstoss');
    const arten: string[] = [];
    let ring = 1;
    for (let i = 1; i < 60; i++) {
      ab = weiter(aufgabe, ab, i / 60, 1, () => null);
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
