import { describe, expect, it } from 'vitest';
import {
  ALBUM, AUSFLUG_SZENEN, FOTO_ORTE, type FotoEinstellung, type FotoOrtDef, type FotoOrtId, type Spielstand, album, aussehenVon, deserialisiere, entferneFoto,
  FOTO_POSEN, fotoAnsicht, fotoOrte, fotoPosen, macheFoto, pruefeFoto, serialisiere, verkaufeDrache,
} from '../../src/index.ts';
import { archiviereDrachen } from '../../src/spiel/archiv.ts';
import { fuegeTierHinzu, leeresGestuet } from './hilfen.ts';

const ORTE = Object.entries(FOTO_ORTE) as [FotoOrtId, FotoOrtDef][];
const EINSTELLUNG: FotoEinstellung = {
  pose: 'jubel', t: 1.2, regler: { hals: 0.5, kopf: 0 }, augen: 'pose', format: 'quer',
  platz: { x: 0.5, hoehe: 0, groesse: 0.8, gespiegelt: false }, kamera: { zoom: 1, x: 0.5, y: 0.5 },
};

function gestuet(): { s: Spielstand; a: string } {
  const a = fuegeTierHinzu(leeresGestuet(1), { geschlecht: 'weiblich', aenderung: { rufname: 'Asche' } });
  const b = fuegeTierHinzu(a.stand, { geschlecht: 'maennlich' });
  return { s: b.stand, a: a.id };
}
const mitSzene = (s: Spielstand, szene: string, abgeschlossen?: number): Spielstand => ({
  ...s,
  ausfluege: { ...s.ausfluege, erlebt: { ...s.ausfluege.erlebt, [szene]: { anzahl: 1, ersteWoche: 0, ersterDrache: 'D1', gewaehlt: [0], ...(abgeschlossen === undefined ? {} : { abgeschlossen }) } } },
});
const offen = (s: Spielstand, id: FotoOrtId): boolean => fotoOrte(s).offen.some((o) => o.id === id);

describe('Orte', () => {
  it('jede Szene eines Orts gibt es, und am Anfang ist nur offen, was keine braucht', () => {
    const { s } = gestuet();
    for (const [id, o] of ORTE) {
      if (o.szene !== null) expect(AUSFLUG_SZENEN.some((x) => x.id === o.szene), id).toBe(true);
      expect(offen(s, id), id).toBe(o.szene === null);
    }
    expect(fotoOrte(s).offen.length + fotoOrte(s).unentdeckt).toBe(ORTE.length);
  });

  it('besucht genügt nur, wo es nichts abzuschließen gibt; die Gruft öffnet sich erst mit dem Sieg', () => {
    const { s, a } = gestuet();
    for (const [id, o] of ORTE) {
      if (o.szene === null) continue;
      const abschliessbar = AUSFLUG_SZENEN.find((x) => x.id === o.szene)!.wahl.some((w) => w.ergebnis.schliesstAb);
      expect(offen(mitSzene(s, o.szene), id), id).toBe(!abschliessbar);
      expect(offen(mitSzene(s, o.szene, 3), id), id).toBe(true);
    }
    expect(offen(mitSzene(s, FOTO_ORTE.gruft.szene), 'gruft')).toBe(false);
    expect(() => macheFoto(s, a, 'gruft', EINSTELLUNG)).toThrow();
  });
});

it('wer nicht fliegen kann, bekommt keine Flugpose', () => {
  const lindwurm = fuegeTierHinzu(leeresGestuet(1), { geschlecht: 'weiblich', art: 'lindwurm' });
  const { s, a } = gestuet();
  expect(fotoPosen(s.drachen[a]!)).toEqual(FOTO_POSEN);
  expect(fotoPosen(lindwurm.stand.drachen[lindwurm.id]!)).not.toContain('fliegen');
  expect(() => macheFoto(lindwurm.stand, lindwurm.id, 'box', { ...EINSTELLUNG, pose: 'fliegen' })).toThrow();
});

describe('Album', () => {
  it('klebt ein, ordnet die Zahlen und nimmt heraus, ohne sonst etwas zu ändern', () => {
    const { s, a } = gestuet();
    const r = macheFoto(s, a, 'box', { ...EINSTELLUNG, regler: { hals: 7, kopf: 0 }, platz: { ...EINSTELLUNG.platz, x: -4, groesse: Number.NaN } });
    expect(r.foto.einstellung.regler).toEqual({ hals: 1 });
    expect(r.foto.einstellung.platz.x).toBe(0);
    expect(Number.isFinite(r.foto.einstellung.platz.groesse)).toBe(true);
    const { fotos: _f, ...rest } = r.stand;
    expect(rest).toEqual(s);
    expect(album(entferneFoto(r.stand, r.foto.id))).toEqual([]);
    expect(() => entferneFoto(s, 'F9')).toThrow();
  });

  it('hat Platz für ALBUM.plaetze, mit eindeutigen Kennungen auch nach dem Herausnehmen', () => {
    const { s, a } = gestuet();
    let x = s;
    for (let i = 0; i < ALBUM.plaetze; i++) x = macheFoto(x, a, 'box', EINSTELLUNG).stand;
    expect(pruefeFoto(x, a, 'box')).not.toBeNull();
    x = macheFoto(entferneFoto(x, 'F2'), a, 'box', EINSTELLUNG).stand;
    expect(new Set(album(x).map((f) => f.id)).size).toBe(ALBUM.plaetze);
  });

  it('zeigt den Drachen wie in der Woche des Fotos und behält ihn nach dem Verkauf', () => {
    const { s, a } = gestuet();
    const r = macheFoto(s, a, 'box', EINSTELLUNG);
    const spaeter = archiviereDrachen({ ...verkaufeDrache(r.stand, a).stand, woche: 200 });
    expect(fotoAnsicht(spaeter, r.foto)).toMatchObject({ name: 'Asche', aussehen: aussehenVon(s.drachen[a]!, s.woche) });
    expect(pruefeFoto(spaeter, a, 'box')).not.toBeNull();
  });

  it('übersteht Speichern und Laden; unbekannte Orte und Posen fallen still weg', () => {
    const { s, a } = gestuet();
    const r = macheFoto(s, a, 'box', EINSTELLUNG);
    expect(deserialisiere(serialisiere(r.stand)).fotos).toEqual(r.stand.fotos);
    expect(deserialisiere(serialisiere(s)).fotos).toBeUndefined();
    const fremd = { ...r.stand, fotos: [r.foto, { ...r.foto, id: 'F2', ort: 'mond' as FotoOrtId }, { ...r.foto, id: 'F3', einstellung: { ...EINSTELLUNG, pose: 'handstand' as 'jubel' } }] };
    expect(deserialisiere(serialisiere(fremd)).fotos).toEqual([r.foto]);
  });
});
