import { describe, expect, it } from 'vitest';
import {
  ELEMENT_LOCI, FACHGEBIETE, GERAETE, WESEN_LOCI, aendereWappen, baueAus, belegteStellplaetze, codex, hortInfo, kapazitaet, kaufeGeraet, neuesSpiel,
  BESONDERE_FUNDSTUECKE, GLUECKSBRINGER, HORTSTUECKE, HORTSTUECK_IDS, pruefeWappenAenderung, sichtbareInfo, stellePersonalEin, wappenAendernPreis,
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

describe('Hort (sichtbare Andenken in drei Größen)', () => {
  it('leitet Größe 0–3 aus Fundstücken im Lebensbuch und persönlichen Glücksbringern ab', () => {
    const leer = hortInfo({ lebensbuch: [] });
    expect(leer).toEqual({ anzahl: 0, groesse: 0, stuecke: [], eintraege: [] });

    // Der Text des Eintrags zählt nicht, nur die Kennung (Kern-Regel 8).
    const klein = hortInfo({ lebensbuch: [{ woche: 2, art: 'fundstueck', text: 'beliebig', hort: { art: 'andenken', id: 'bergkristall' } }] });
    expect(klein.groesse).toBe(1);
    expect(klein.stuecke).toEqual([HORTSTUECKE.bergkristall.text]);

    const mittel = hortInfo({
      lebensbuch: [
        { woche: 2, art: 'fundstueck', text: '…', hort: { art: 'andenken', id: 'uhufeder' } },
        { woche: 3, art: 'ausflug', text: 'Fand nichts.' },
        { woche: 4, art: 'fundstueck', text: '…', hort: { art: 'andenken', id: 'uhufeder' } },
        { woche: 5, art: 'fundstueck', text: '…', hort: { art: 'gluecksbringer', id: 'kleeblatt' } },
        { woche: 6, art: 'fundstueck', text: '…', hort: { art: 'fundstueck', id: 'granatring' } },
      ],
      gluecksbringer: ['kleeblatt'],
    });
    expect(mittel.groesse).toBe(2);
    expect(mittel.stuecke).toEqual([HORTSTUECKE.uhufeder.text, GLUECKSBRINGER.kleeblatt.name, BESONDERE_FUNDSTUECKE.granatring.name]);

    const gross = hortInfo({
      lebensbuch: HORTSTUECK_IDS.slice(0, 6).map((id, i) => ({ woche: i + 1, art: 'fundstueck' as const, text: '…', hort: { art: 'andenken' as const, id } })),
    });
    expect(gross.groesse).toBe(3);
    expect(gross.anzahl).toBe(6);
  });
});

describe('Atelier der Malerin (Wappen ändern)', () => {
  it('prüft Farben/Symbol/Geld und ändert das Gestütswappen gegen Gold', () => {
    const s = neuesSpiel(42);
    expect(pruefeWappenAenderung(s, { feld: 'rot', figur: 'rot', symbol: 'stern' })).toContain('verschiedene');
    const neu = { feld: 'nachtblau' as const, figur: 'gold' as const, symbol: 'krone' as const };
    expect(pruefeWappenAenderung(s, neu)).toBeNull();
    const preis = wappenAendernPreis(s);
    const nach = aendereWappen(s, neu);
    expect(nach.gestuet.wappen).toEqual(neu);
    expect(nach.gestuet.geld).toBe(s.gestuet.geld - preis);
    expect(pruefeWappenAenderung(nach, neu)).toContain('bereits');
  });
});
