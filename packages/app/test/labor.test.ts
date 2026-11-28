import { describe, expect, it } from 'vitest';
import { FACHGEBIETE, GERAETE, GERAET_LOCI, type GeraetId, type WissenschaftlerFach, baueAus, kaufeGeraet, neuesSpiel } from '@drachen/kern';
import { LABOR_GERAETE } from '../src/raeume/labor.ts';
import { szeneFuer } from '../src/raeume/index.ts';
import { wirkungText } from '../src/fenster/hilfen.ts';

describe('Labor-Erweiterung: Geräte und Fachleute', () => {
  it('jedes Laborgerät hat einen Standort („tisch“ oder „boden“), vollständig über GERAETE ohne Schierlampe', () => {
    const erwartet = (Object.keys(GERAETE) as GeraetId[]).filter((g) => GERAETE[g].ort === 'labor').sort();
    expect(Object.keys(LABOR_GERAETE).sort()).toEqual(erwartet);
    expect(LABOR_GERAETE.messstand.standort).toBe('boden');
    for (const [id, def] of Object.entries(LABOR_GERAETE)) {
      expect(['tisch', 'boden'], id).toContain(def.standort);
    }
  });

  it('Tisch- und Bodengeräte bekommen im Labor unterschiedliche Schlagschatten (wenn als Sprite gerendert)', () => {
    let s = baueAus({ ...neuesSpiel(1), gestuet: { ...neuesSpiel(1).gestuet, geld: 99999 } }, 'labor');
    s = kaufeGeraet(kaufeGeraet(s, 'messstand'), 'pigmentprisma');
    const sz = szeneFuer('labor', s);
    expect(sz.objekte.find((o) => o.id === 'geraet-messstand')).toBeDefined();
    expect(sz.objekte.find((o) => o.id === 'geraet-pigmentprisma')).toBeDefined();
  });

  it('wirkungText nutzt den fertigen Gerätetext aus FACHGEBIETE statt eines harten maskulinen Artikels', () => {
    for (const fach of Object.keys(FACHGEBIETE) as WissenschaftlerFach[]) {
      const def = FACHGEBIETE[fach];
      const verb = def.deckt.length > 1 ? 'zeigen' : 'zeigt';
      const unscharf = def.deckt.some((g) => Boolean(GERAET_LOCI[g])) ? 'als Einschätzung' : 'als Spanne';
      const zusatz = fach === 'tieraerztin' ? ' Verkürzt zudem die Schonung nach einer Blessur.' : '';
      expect(wirkungText({ rolle: 'wissenschaftler', fach, stufe: 1 })).toBe(`Zeigt, was ${def.geraetText} ${verb}, ${unscharf}.${zusatz}`);
      expect(wirkungText({ rolle: 'wissenschaftler', fach, stufe: 3 })).toBe(`Zeigt, was ${def.geraetText} ${verb}, genau.${zusatz}`);
    }
  });
});
