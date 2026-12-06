import { describe, expect, it } from 'vitest';
import { alterInWochen, laufenderAusflug, lebensphase, pokale, ungelesenePost, unterbringung } from '@drachen/kern';
import { DEMOS, istDemo, mitAdresse } from '../src/lib/demo.ts';
import { RAUM_IDS } from '../src/lib/fenster.ts';
import { szeneFuer } from '../src/raeume/index.ts';
import { varianteAlsJson, varianteAlsTs } from '../src/raeume/editorausgabe.ts';
import { STALL_1 } from '../src/raeume/daten/stall.ts';
import { requisite } from '../src/raeume/hilfen.ts';

describe('Vorführstände', () => {
  it('sind deterministisch und kennen ihre Namen', () => {
    expect(istDemo('ausgebaut')).toBe(true);
    expect(istDemo('quatsch')).toBe(false);
    expect(JSON.stringify(DEMOS.ausgebaut().stand)).toBe(JSON.stringify(DEMOS.ausgebaut().stand));
  });

  it('„ausgebaut“ zeigt, was die Räume können: Ei im Nest und in der Kiste, Pokale, Post, offener Start', () => {
    const { stand, bericht } = DEMOS.ausgebaut();
    const u = unterbringung(stand);
    expect(u.nester.some((n) => n?.art === 'ei')).toBe(true);
    expect(u.gelagerteEier.length).toBeGreaterThan(0);
    expect(pokale(stand).length).toBeGreaterThan(0);
    expect(ungelesenePost(stand)).toBeGreaterThan(0);
    expect(stand.wettbewerb.offeneStarts.length).toBeGreaterThan(0);
    expect(stand.gebaeude.stall).toBe(3);
    expect(bericht).not.toBeNull();
  });

  it('„zielschiessen“: Schießmeister angestellt, ein gewertetes Zielschießen, heute ein selbst geführter Start im Zielschießen', () => {
    const { stand } = DEMOS.zielschiessen();
    expect(stand.personal.some((p) => p.disziplin === 'zielschiessen')).toBe(true);
    expect(stand.wettbewerb.ergebnisse.some((e) => e.disziplin === 'zielschiessen' && e.fuehrung === 'selbst')).toBe(true);
    const offen = stand.wettbewerb.offeneStarts.find((x) => x.fuehrung === 'selbst');
    expect(offen?.veranstaltungId).toMatch(/-zielschiessen$/);
    expect(offen?.woche).toBe(stand.woche);
  });

  it('„schlupf“ hat einen unbenannten Schlüpfling im Nest', () => {
    const { stand } = DEMOS.schlupf();
    expect(unterbringung(stand).nester.some((n) => n?.art === 'schluepfling')).toBe(true);
    expect(Object.values(stand.drachen).some((d) => !d.benannt)).toBe(true);
  });

  it('jeder Raum lässt sich für jeden Vorführstand aufbauen', () => {
    for (const name of ['start', 'schlupf', 'ausgebaut'] as const) {
      const { stand } = DEMOS[name]();
      for (const raum of RAUM_IDS) {
        const parameter = raum === 'box' ? Object.keys(stand.drachen)[0] : undefined;
        expect(() => szeneFuer(raum, stand, parameter), `${name}/${raum}`).not.toThrow();
      }
    }
  });

  it('mitAdresse wendet Adressschalter auf einen Vorführstand an', () => {
    const basis = DEMOS.ausgebaut().stand;
    const erster = Object.keys(basis.drachen)[0]!;
    const geaendert = mitAdresse(basis, new URLSearchParams(`woche=30&stufen=labor:1,stall:2&gold=0&ruhestand=${erster}&geraete=schierlampe,pigmentprisma&trophaeen=viele`));
    expect(geaendert.woche).toBe(30);
    expect(geaendert.gebaeude.labor).toBe(1);
    expect(geaendert.gebaeude.stall).toBe(2);
    expect(geaendert.gestuet.geld).toBe(0);
    expect(geaendert.drachen[erster]?.status).toBe('ruhestand');
    expect(geaendert.geraete).toEqual(['schierlampe', 'pigmentprisma']);
    expect(pokale(geaendert).length).toBeGreaterThan(pokale(basis).length);

    expect(mitAdresse(basis, new URLSearchParams('geraete=keine')).geraete).toEqual([]);
    const mitAusflug = mitAdresse(DEMOS.proben().stand, new URLSearchParams('ausflug=D1:ruinen'));
    expect(laufenderAusflug(mitAusflug)?.ziel.id).toBe('ruinen');
  });

  it('mitAdresse(?woche=) wechselt die Jahreszeit, ohne Drachen im Stall oder am Markt zu verjüngen (H1)', () => {
    const basis = DEMOS.himmelsdrache().stand;
    const sommer = mitAdresse(basis, new URLSearchParams('woche=7'));
    expect(sommer.woche).toBe(7);
    for (const [id, d] of Object.entries(basis.drachen)) {
      const neu = sommer.drachen[id]!;
      expect(alterInWochen(neu, sommer.woche), `Stall ${id}`).toBe(alterInWochen(d, basis.woche));
      expect(lebensphase(neu, sommer.woche), `Phase ${id}`).toBe(lebensphase(d, basis.woche));
    }
    for (let i = 0; i < basis.markt.angebot.length; i++) {
      const alt = basis.markt.angebot[i]!.drache;
      const neu = sommer.markt.angebot[i]!.drache;
      expect(alterInWochen(neu, sommer.woche), `Markt ${i}`).toBe(alterInWochen(alt, basis.woche));
      expect(lebensphase(neu, sommer.woche), `Markt-Phase ${i}`).toBe(lebensphase(alt, basis.woche));
    }
    for (const [id, e] of Object.entries(basis.eier)) {
      const neu = sommer.eier[id]!;
      expect(sommer.woche - neu.gelegt, `Ei ${id}`).toBe(basis.woche - e.gelegt);
    }
  });
});

describe('Editor-Ausgabe', () => {
  it('TS-Ausschnitt enthält Anker, Masken und Flächen zum Einfügen', () => {
    const ts = varianteAlsTs(STALL_1);
    expect(ts).toContain("'tuer-1': { x: 469, y: 515, b: 283 },");
    expect(ts).toContain("'trog-1': { x: 535, y: 557, b: 146 },");
    expect(ts).toContain('masken: [');
    expect(ts).toContain('ausgang: [[0, 872], [1598, 872], [1598, 900], [0, 900]],');
    expect(ts).toContain('weltmassstab: 1.36,');
  });

  it('JSON-Ausgabe ist gültig und rundet auf ganze Pixel', () => {
    const v = { ...STALL_1, anker: { ...STALL_1.anker, neu: { x: 10.6, y: 20.2, tiefe: 0.95 } } };
    const j = JSON.parse(varianteAlsJson(v));
    expect(j.anker.neu).toEqual({ x: 11, y: 20, tiefe: 0.95 });
    expect(j.masken).toHaveLength(STALL_1.masken.length);
    expect(Object.keys(j.flaechen)).toEqual(['tuer-1', 'tuer-2', 'tuer-3', 'ausgang']);
  });
});

describe('austauschbare Requisiten', () => {
  it('zeichnet einen Platzhalter, bis das Bild im Manifest liegt', () => {
    const basis = { id: 'x', x: 100, y: 200 };
    const gezeichnet = requisite(basis, { typ: 'ball' }, 80, 80, 'requisiten/gibt-es-noch-nicht');
    expect(gezeichnet).toMatchObject({ art: 'requisit', platzhalter: true, b: 80, h: 80 });
    const gemalt = requisite(basis, { typ: 'ball' }, 80, 80, 'stall/trog-leer');
    expect(gemalt).toMatchObject({ art: 'bild', bild: 'stall/trog-leer', h: 80 });
  });
});
