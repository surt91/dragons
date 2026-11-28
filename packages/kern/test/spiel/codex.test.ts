import { describe, expect, it } from 'vitest';
import {
  ELEMENT_LOCI, FACHGEBIETE, GERAETE, WESEN_LOCI, baueAus, belegteStellplaetze, codex, kapazitaet, kaufeGeraet, neuesSpiel,
  sichtbareInfo, stellePersonalEin,
} from '../../src/index.ts';

function mitTurmlabor(seed: number) {
  let s = neuesSpiel(seed);
  s = { ...s, gestuet: { ...s.gestuet, geld: 20_000 } };
  s = baueAus(s, 'labor'); // Stufe 1 (6)
  s = baueAus(s, 'labor'); // Stufe 2 (10)
  s = baueAus(s, 'labor'); // Stufe 3 (14)
  return s;
}

describe('Labor-Ausbau 1.0 (Elementar-Resonator, Gemütspendel, Farbkundler, Anatomin)', () => {
  it('alle neun Laborgeräte passen genau in die 14 Stellplätze des Turmlabors', () => {
    let s = mitTurmlabor(1);
    const laborGeraete = Object.values(GERAETE).filter((g) => g.ort === 'labor');
    expect(laborGeraete).toHaveLength(9);
    for (const g of laborGeraete) s = kaufeGeraet(s, g.id);
    expect(belegteStellplaetze(s)).toBe(kapazitaet(s, 'labor'));
    expect(belegteStellplaetze(s)).toBe(14);
  });

  it('Elementar-Resonator zeigt Element- und Drüsengene, Gemütspendel zeigt Wesensgene', () => {
    let s = mitTurmlabor(2);
    const id = Object.keys(s.drachen).find((k) => s.drachen[k]!.status === 'stall')!;
    expect(sichtbareInfo(s, id).genotyp.ELEM).toBeUndefined();
    expect(sichtbareInfo(s, id).genotyp.CALM).toBeUndefined();

    s = kaufeGeraet(s, 'elementarResonator');
    const infoElem = sichtbareInfo(s, id);
    for (const l of ELEMENT_LOCI) expect(infoElem.genotyp[l]?.sicherheit).toBe(1);
    expect(infoElem.genotyp.CALM).toBeUndefined();

    s = kaufeGeraet(s, 'gemuetspendel');
    const infoWesen = sichtbareInfo(s, id);
    for (const l of WESEN_LOCI) expect(infoWesen.genotyp[l]?.sicherheit).toBe(1);
  });

  it('Farbkundler deckt Pigmentprisma und Musterlinse ab; Anatomin deckt Skelettspiegel und Knochenleuchte ab', () => {
    let s = mitTurmlabor(3);
    const id = Object.keys(s.drachen).find((k) => s.drachen[k]!.status === 'stall')!;

    expect(FACHGEBIETE.farbkundler.deckt).toEqual(['pigmentprisma', 'musterlinse']);
    expect(FACHGEBIETE.anatomin.deckt).toEqual(['skelettspiegel', 'knochenleuchte']);

    const mitFarb = stellePersonalEin(s, 'farbkundler-lorenz');
    const infoFarb = sichtbareInfo(mitFarb, id);
    expect(infoFarb.genotyp.HUE?.sicherheit).toBeGreaterThan(0);
    expect(infoFarb.genotyp.PAT?.sicherheit).toBeGreaterThan(0);

    const mitAnat = stellePersonalEin(s, 'anatomin-verena');
    const infoAnat = sichtbareInfo(mitAnat, id);
    expect(infoAnat.genotyp.WING?.sicherheit).toBeGreaterThan(0);
    expect(infoAnat.potenzial?.staerke).toBeTypeOf('number');
  });
});

describe('Codex', () => {
  it('leitet Arten und entdeckte Allele rein aus dem Spielstand ab und wächst mit Geräten', () => {
    let s = mitTurmlabor(7);
    const vorher = codex(s);
    expect(vorher.zaehler.artenGesamt).toBe(5);
    expect(vorher.zaehler.artenEntdeckt).toBeGreaterThanOrEqual(1);
    expect(vorher.gengruppen.length).toBeGreaterThanOrEqual(6);
    expect(vorher.besonderheiten.length).toBeGreaterThan(0);

    s = kaufeGeraet(s, 'pigmentprisma');
    s = kaufeGeraet(s, 'elementarResonator');
    s = kaufeGeraet(s, 'gemuetspendel');
    const nachher = codex(s);
    expect(nachher.zaehler.alleleEntdeckt).toBeGreaterThan(vorher.zaehler.alleleEntdeckt);

    const elemGruppe = nachher.gengruppen.find((g) => g.gruppe === 'element');
    expect(elemGruppe?.entdeckt).toBeGreaterThan(0);
    const wesenGruppe = nachher.gengruppen.find((g) => g.gruppe === 'wesen');
    expect(wesenGruppe?.entdeckt).toBeGreaterThan(0);
  });
});
