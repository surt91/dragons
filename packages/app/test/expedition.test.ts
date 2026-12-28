/**
 * Werkbank und Expeditionen in der App (ADR 0025): Vorführstand, Labor als Panorama mit Werkecke, die Werkbank im Raum,
 * der abwesende Drache in Stall, Box und auf dem Hof, Fenster-Kurztexte.
 */
import { describe, expect, it } from 'vitest';
import {
  abenteuerbuch, baueAus, eigeneDrachen, expeditionsPlanung, expeditionen, festtagInWoche, gebaeudeStufe, istUnterwegs, karte, naechsteWoche, pruefeExpedition, unterwegs, werkbank,
} from '@drachen/kern';
import { DEMOS } from '../src/lib/demo.ts';
import { fensterAusText } from '../src/lib/fenster.ts';
import { kartenAnsicht } from '../src/lib/karte.ts';
import { LABOR_BREITE, LABOR_VARIANTEN } from '../src/raeume/daten/labor.ts';
import { szeneFuer } from '../src/raeume/index.ts';
import { gibtBild, kachelLagen } from '../src/raeume/bilder.ts';
import { pruefeBildteil } from './herkunft.ts';

const demo = DEMOS.expedition();
const s = demo.stand;

describe('Vorführstand „expedition“', () => {
  it('Werkbank gebaut, ein Rezept fertigbar, eins gefertigt, eine Expedition planbar, ein Drache unterwegs vor der Halbzeit', () => {
    expect(gebaeudeStufe(s, 'werkbank')).toBe(1);
    const w = werkbank(s);
    expect(w.rezepte.filter((r) => r.zustand === 'gefertigt').map((r) => r.id)).toEqual(['schluessel']);
    const ring = w.rezepte.find((r) => r.id === 'ring')!;
    expect(ring.grund).toBeNull();
    expect(ring.esseDrachen.some((d) => d.grund === null)).toBe(true);
    const weg = unterwegs(s);
    expect(weg).toHaveLength(1);
    expect(weg[0]).toMatchObject({ expedition: 'kristallhoehlen', halbzeit: false });
    expect(expeditionen(s).map((x) => x.id)).toEqual(['nordklippen', 'kristallhoehlen', 'himmelsgletscher']);
    expect(expeditionen(s).find((x) => x.id === 'himmelsgletscher')!.grund).toMatch(/Fernrohr/);
    // Das Buch nennt das Fernrohr als Werk der Werkbank; am Bergsee ist die Expedition unterwegs, also steht dort kein Fähnchen.
    const gletscher = abenteuerbuch(s).seiten.find((p) => p.ziel === 'wolkenkamm')!.eintraege[0]!;
    expect(gletscher).toMatchObject({ art: 'expedition', ausWerkbank: ['Fernrohr'] });
    expect(karte(s).bergsee.expeditionen[0]).toMatchObject({ id: 'kristallhoehlen', unterwegs: true, offen: false });
    expect(kartenAnsicht(karte(s).wolkenkamm)).not.toBe('verborgen');
    // Nächste Woche ist Festtag (der Abwesende steht am Anschlagbrett), und mit dem Fernrohr kann ein anderer zum Gletscher.
    expect(festtagInWoche(s.woche + 1)).not.toBeNull();
    // Das Kleeblatt: ein Drache trägt es als Hort-Andenken (keine Expeditions-Bonusformel, ADR 0037).
    const mitKlee = eigeneDrachen(s).filter((d) => d.gluecksbringer?.includes('kleeblatt'));
    expect(mitKlee).toHaveLength(1);
    const plan = expeditionsPlanung(s, 'himmelsgletscher', 3);
    expect(plan.begleitung).toBe('Kundschafterin Merle');
    const mitFernrohr = { ...s, ausfluege: { ...s.ausfluege, gegenstaende: [...s.ausfluege.gegenstaende, 'fernrohr' as const] } };
    expect(eigeneDrachen(s).some((d) => pruefeExpedition(mitFernrohr, 'himmelsgletscher', d.id, 3) === null)).toBe(true);
    // Der Vorführstand ist so gewählt, dass die Kristallhöhlen gelingen (der Durchspieltest fertigt danach das Fernrohr).
    let x = s;
    for (let i = 0; i < 2; i++) x = naechsteWoche(x).stand;
    expect(x.expeditionen.erlebt.kristallhoehlen?.gelungen).toBeDefined();
  });
});

describe('Vorführstand „wildfang“ (ADR 0051)', () => {
  it('ein Wildfang im Stall, seine Region ruht, die anderen Reisen gehen', () => {
    const { stand: s } = DEMOS.wildfang();
    expect(eigeneDrachen(s).some((d) => d.hoechsterloes !== undefined)).toBe(true);
    const reisen = expeditionen(s).filter((x) => x.wiederholbar);
    expect(reisen.find((x) => x.id === 'glutkluefte')!.grund).toMatch(/ruht noch/);
    expect(reisen.filter((x) => x.id !== 'glutkluefte').map((x) => x.grund)).toEqual([null, null, null, null]);
  });
});

describe('Labor als Panorama mit Werkecke', () => {
  it('jede Stufe: alter Raum links, Werkecke rechts, lückenlos bis zur Breite; Anker und Fläche der Werkbank in der Werkecke', () => {
    for (const v of LABOR_VARIANTEN) {
      expect(v.breite).toBe(LABOR_BREITE);
      const lagen = kachelLagen(v.hintergrund.standard);
      expect(lagen).toHaveLength(2);
      // Bild beginnt bei Welt-x −344 (Seitenreserve), endet bei der Breite
      expect(Math.round(lagen.at(-1)!.x + lagen.at(-1)!.breite)).toBe(LABOR_BREITE + 344);
      for (const k of lagen) expect(gibtBild(k.bild), k.bild).toBe(true);
      const a = v.anker['werkbank']!;
      expect(a.x - (a.b ?? 0) / 2).toBeGreaterThanOrEqual(1600);
      expect(a.x + (a.b ?? 0) / 2).toBeLessThanOrEqual(LABOR_BREITE);
      expect(v.flaechen['werkbank']).toBeDefined();
    }
    // Das Bildteil deckt die leere Wand genau dort, wo es herausgelöst wurde: Schornstein am Balken, Esse auf den Dielen
    LABOR_VARIANTEN.forEach((v, i) => pruefeBildteil(`labor/werkbank-${i + 1}`, v.anker['werkbank']!, 344));
  });

  it('gebaut steht die Werkbank im Raum und öffnet ihr Fenster; sonst führt ihr Platz zum Bau', () => {
    const mit = szeneFuer('labor', s);
    const bank = mit.objekte.find((o) => o.id === 'werkbank');
    expect(bank?.hotspot?.aktion).toEqual({ art: 'fenster', fenster: { art: 'werkbank' } });
    const ohne = szeneFuer('labor', { ...s, gebaeude: { ...s.gebaeude, werkbank: 0 } });
    expect(ohne.objekte.some((o) => o.id === 'werkbank')).toBe(false);
    expect(ohne.flaechen.find((f) => f.id === 'werkbank')?.hotspot.aktion).toEqual({ art: 'fenster', fenster: { art: 'ausbau', gebaeude: 'werkbank' } });
    // Mit Werkbank bleibt es dabei, wenn das Labor ausgebaut wird (dieselbe Werkecke je Stufe).
    expect(szeneFuer('labor', baueAus({ ...s, gestuet: { ...s.gestuet, geld: 100000 } }, 'labor')).objekte.some((o) => o.id === 'werkbank')).toBe(true);
  });
});

describe('Der Drache auf Expedition', () => {
  const weg = unterwegs(s)[0]!.drachenId;

  it('Stall: Box leer, Hängeschild „unterwegs“, Klick öffnet den Steckbrief; Box und Hof zeigen ihn nicht', () => {
    expect(istUnterwegs(s, weg)).toBe(true);
    const stall = szeneFuer('stall', s);
    expect(stall.objekte.some((o) => o.art === 'drache' && o.drachenId === weg)).toBe(false);
    const tuer = stall.flaechen.find((f) => f.hotspot.aktion.art === 'fenster' && 'drachenId' in f.hotspot.aktion.fenster && f.hotspot.aktion.fenster.drachenId === weg);
    expect(tuer?.hotspot.text).toMatch(/unterwegs/);
    // „unterwegs“ geht dem Ehrentitel vor; auf dem Schild steht nur der Name
    expect(stall.schilder.filter((x) => x.art === 'haengeschild' && x.hotspot === tuer?.hotspot)).toMatchObject([{ zeichen: 'karte', text: 'unterwegs' }]);
    const schild = stall.objekte.find((o) => o.art === 'bild' && o.id.startsWith('schild-') && o.hotspot === tuer?.hotspot);
    expect(schild?.art === 'bild' && schild.beschriftung?.zeilen.map((z) => z.text)).toEqual([s.drachen[weg]!.rufname]);
    const box = szeneFuer('box', s, weg);
    expect(box.objekte.some((o) => o.art === 'drache')).toBe(false);
    const hof = szeneFuer('hof', s);
    expect(hof.objekte.some((o) => o.art === 'drache' && o.drachenId === weg)).toBe(false);
  });

  it('Fenster lassen sich aus der Adresse öffnen: Werkbank und Planung', () => {
    expect(fensterAusText('werkbank', s)).toEqual({ art: 'werkbank' });
    expect(fensterAusText('expedition:himmelsgletscher', s)).toEqual({ art: 'expedition', expedition: 'himmelsgletscher' });
    expect(fensterAusText('expedition', s)).toBeNull();
  });
});
