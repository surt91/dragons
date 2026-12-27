import { describe, expect, it } from 'vitest';
import {
  BESONDERE_TAGE, JAHRESZEIT_NAMEN, type Jahreszeit, type Spielstand, VORHABEN, type VorhabenDef, type VorhabenId, WOCHEN_JE_JAHR, aktivesVorhaben, beendeWoche,
  besondereTage, chronikJahre, deserialisiere, jahreszeitplan, lebensendeAlter, moeglicheTage, neuesSpiel, pruefeVorhaben, schickeInRuhestand, serialisiere,
  sichtbareInfo, verborgenes, verkaufeDrache, vermittleDrache, waehleTraining, waehleVorhaben, AUSFLUG_SZENEN, erzeugeZufall,
} from '../../src/index.ts';
import { waehleSzene } from '../../src/spiel/ausflug.ts';
import { hebeGlanz } from '../../src/spiel/grundlagen.ts';
import { aendereDrache, fuegeTierHinzu, leeresGestuet, mitAnlage, mitVorhaben, wochen } from './hilfen.ts';

const IDS = Object.keys(VORHABEN) as VorhabenId[];
const ERSTE_WOCHE: Readonly<Record<Jahreszeit, number>> = { fruehling: 0, sommer: 6, herbst: 12, winter: 18 };

function gestuet(seed = 1, woche = 0) {
  let s: Spielstand = { ...leeresGestuet(seed), woche };
  const a = fuegeTierHinzu(s, { geschlecht: 'weiblich', aenderung: { bindung: 30, eigenheiten: [], rufname: 'Asche' } });
  const b = fuegeTierHinzu(a.stand, { geschlecht: 'maennlich', aenderung: { bindung: 30, eigenheiten: [], rufname: 'Glut' } });
  const klein = fuegeTierHinzu(b.stand, { geschlecht: 'maennlich', alter: 0, aenderung: { bindung: 22 } });
  s = klein.stand;
  return { s, a: a.id, b: b.id, klein: klein.id };
}

describe('Vorhaben wählen', () => {
  it('jede Jahreszeit bietet zwei feste und zwei eigene Vorhaben, und eines davon geht immer', () => {
    for (const [jahreszeit, woche] of Object.entries(ERSTE_WOCHE)) {
      const plan = jahreszeitplan(gestuet(1, woche).s);
      expect(plan.jahreszeit).toBe(jahreszeit);
      expect(plan.angebot.map((x) => x.derJahreszeit)).toEqual([false, false, true, true]);
      expect(plan.angebot.some((x) => x.grund === null)).toBe(true);
    }
  });

  it('prüft Jahreszeit, Drachen und Eignung', () => {
    const { s, a, b, klein } = gestuet();
    expect(pruefeVorhaben(s, 'badetage', a)).toBe(`Das geht nur im ${JAHRESZEIT_NAMEN.sommer}.`);
    expect(pruefeVorhaben(s, 'kennenlernen')).toMatch(/Wähle einen Drachen/);
    expect(pruefeVorhaben(s, 'kennenlernen', 'D999')).toMatch(/gehört nicht/);
    expect(pruefeVorhaben(s, 'wanderzeit', a)).toMatch(/keinem einzelnen/);
    expect(pruefeVorhaben(s, 'jungenzeit')).toBeNull();
    const ohneJunge = verkaufeDrache(s, klein).stand;
    expect(pruefeVorhaben(ohneJunge, 'jungenzeit')).toMatch(/keine Jungtiere/);
    const herbst = { ...s, woche: ERSTE_WOCHE.herbst };
    const kind = aendereDrache(herbst, klein, { geschluepft: herbst.woche });
    expect(pruefeVorhaben(kind, 'grosseSchau', klein)).toMatch(/zu jung/);
    const winter = { ...s, woche: ERSTE_WOCHE.winter };
    expect(pruefeVorhaben(winter, 'winterbesuch', b)).toMatch(/noch keinen Drachen/);
    expect(pruefeVorhaben(vermittleDrache(winter, b).stand, 'winterbesuch', b)).toBeNull();
    expect(() => waehleVorhaben(s, 'badetage', a)).toThrow();
  });

  it('lässt sich in der Woche der Wahl noch ändern, danach nicht mehr', () => {
    const { s, a, b } = gestuet();
    const gewaehlt = waehleVorhaben(waehleVorhaben(s, 'kennenlernen', a), 'kennenlernen', b);
    expect(aktivesVorhaben(gewaehlt)).toMatchObject({ id: 'kennenlernen', ziel: b });
    expect(sichtbareInfo(gewaehlt, b).vorhaben).toBe('Kennenlernen');
    expect(pruefeVorhaben(beendeWoche(gewaehlt).stand, 'wanderzeit')).toMatch(/schon etwas vorgenommen/);
    expect(deserialisiere(serialisiere(gewaehlt))).toEqual(gewaehlt);
  });

  it('fällt der Drache weg, endet das Vorhaben mit Hinweis, und eine neue Wahl ist möglich; im Ruhestand bleibt es', () => {
    const { s: s0, a, b } = gestuet(9);
    const s = beendeWoche(waehleVorhaben(s0, 'kennenlernen', a)).stand;
    for (const weg of [verkaufeDrache(s, a).stand, vermittleDrache(s, a).stand]) {
      expect(aktivesVorhaben(weg)).toBeNull();
      expect(jahreszeitplan(weg).entfallen).toMatchObject({ id: 'kennenlernen', ziel: a });
      expect(jahreszeitplan(waehleVorhaben(weg, 'kennenlernen', b)).entfallen).toBeNull();
    }
    const alt = aendereDrache(s, a, { geschluepft: s.woche - 17 * WOCHEN_JE_JAHR });
    expect(aktivesVorhaben(schickeInRuhestand(alt, a))?.ziel).toBe(a);
    const greis = beendeWoche(aendereDrache(s, a, { geschluepft: s.woche - lebensendeAlter(s.drachen[a]!) + 1 })).stand;
    expect(greis.drachen[a]!.status).toBe('verabschiedet');
    expect(jahreszeitplan(greis).entfallen?.grund).toBe('Asche hat Abschied genommen.');
  });
});

describe('Vorhaben wirken', () => {
  it('jedes läuft bis zum Ende der Jahreszeit und schließt genau einmal mit einem Brief ohne offene Platzhalter', () => {
    for (const id of IDS) {
      const start = ERSTE_WOCHE[VORHABEN[id].jahreszeit ?? 'fruehling'];
      const { s: s0, a, b } = gestuet(4, start);
      const s = id === 'winterbesuch' ? vermittleDrache(s0, b).stand : s0;
      const ziel = [null, a, b].find((z) => pruefeVorhaben(s, id, z) === null);
      expect(ziel, id).not.toBeUndefined();
      const ende = wochen(waehleVorhaben(s, id, ziel), 6);
      const briefe = ende.post.filter((x) => x.art === 'vorhaben');
      expect(briefe, id).toHaveLength(1);
      expect(`${briefe[0]!.betreff} ${briefe[0]!.text} ${(briefe[0]!.folgen ?? []).join(' ')}`).not.toMatch(/[{}]|undefined/);
      expect(aktivesVorhaben(ende)).toBeNull();
      expect(jahreszeitplan(ende).rueckblick?.id).toBe(briefe[0]!.id);
      expect(wochen(ende, 6).post.filter((x) => x.art === 'vorhaben')).toHaveLength(1);
      expect(() => chronikJahre(ende)).not.toThrow();
    }
  });

  it('Kennenlernen deckt am Ende sicher etwas auf', () => {
    for (const seed of [1, 2, 3]) {
      const { s, a } = gestuet(seed);
      const ende = wochen(waehleVorhaben(s, 'kennenlernen', a), 6);
      const d = ende.drachen[a]!;
      const quellen = [...Object.values(d.vorlieben.aufgedeckt), ...d.eigenheiten.map((e) => e.aufgedeckt)].map((x) => x?.quelle);
      expect(quellen.includes('vorhaben') || verborgenes(d).length === 0).toBe(true);
    }
  });

  it('Wanderzeit gibt einen besonderen Tag mehr', () => {
    const { s } = gestuet();
    expect(besondereTage(s).gesamt).toBe(BESONDERE_TAGE.jeJahreszeit);
    expect(besondereTage(waehleVorhaben(s, 'wanderzeit')).gesamt).toBe(BESONDERE_TAGE.jeJahreszeit + 1);
  });

  it('die Lieblingsbeschäftigung verstärkt Badetage und kommt dabei heraus', () => {
    const { s: s0, a } = gestuet(3, ERSTE_WOCHE.sommer);
    const mit = (beschaeftigung: 'schwimmen' | 'graben') => {
      const s = aendereDrache(s0, a, { vorlieben: { ...s0.drachen[a]!.vorlieben, beschaeftigung } });
      return wochen(waehleVorhaben(s, 'badetage', a), 6).drachen[a]!;
    };
    expect(mit('schwimmen').bindung).toBeGreaterThan(mit('graben').bindung);
    expect(mit('schwimmen').vorlieben.aufgedeckt.beschaeftigung).not.toBeNull();
  });

  it('Zeit für die Jungen prägt sie stärker; ohne Vorhaben prägt sie das Personal', () => {
    const { s, klein, a } = gestuet();
    const ohne = beendeWoche(s).stand;
    const mit = beendeWoche(waehleVorhaben(s, 'jungenzeit')).stand;
    expect(ohne.drachen[klein]!.praegung.zuwendung).toBeGreaterThan(0);
    expect(mit.drachen[klein]!.praegung.zuwendung).toBeGreaterThan(ohne.drachen[klein]!.praegung.zuwendung);
    expect(mit.drachen[klein]!.bindung).toBeGreaterThan(ohne.drachen[klein]!.bindung);
    expect(mit.drachen[a]!.bindung).toBe(ohne.drachen[a]!.bindung);
  });

  it('Große Schau hebt die Präsentation, Flugsommer das Training', () => {
    const { s, a } = gestuet();
    const plus = (id: VorhabenId) => beendeWoche(mitVorhaben(s, id, a)).stand.drachen[a]!;
    expect(plus('grosseSchau').praesentation).toBeGreaterThan(plus('kennenlernen').praesentation);
    const t = waehleTraining(mitAnlage(s, 'flugparcours'), a, 'rennen');
    const tempo = (x: Spielstand) => wochen(x, 3).drachen[a]!.entwicklung.geschwindigkeit;
    expect(tempo(mitVorhaben(t, 'flugsommer', a))).toBeGreaterThan(tempo(mitVorhaben(t, 'kennenlernen', a)));
  });

  it('nur Vorhaben heben den Glanz über 1, höchstens bis zu ihrer Grenze, und danach klingt er ab', () => {
    const { s, a } = gestuet();
    const glanz = (x: Spielstand): number => x.drachen[a]!.glanz;
    const poliert = aendereDrache(s, a, { glanz: 1 });
    expect(glanz(beendeWoche(poliert).stand)).toBeLessThanOrEqual(1);
    for (const [id, def] of Object.entries(VORHABEN) as [VorhabenId, VorhabenDef][]) {
      const g = def.jeWoche.glanz;
      if (!g) continue;
      let x = mitVorhaben(poliert, id, def.fuer === 'startbereiter' ? a : null);
      let hoechster = 0;
      for (let i = 0; i < 4; i++) { x = beendeWoche(x).stand; hoechster = Math.max(hoechster, glanz(x)); }
      expect(hoechster, id).toBeLessThanOrEqual(g.bis);
      expect(hebeGlanz(1, g.zuwachs, g.bis), id).toBeGreaterThan(1);
    }
    const danach = glanz(beendeWoche(aendereDrache(s, a, { glanz: 1.15 })).stand);
    expect(danach).toBeLessThan(1.15);
    expect(danach).toBeGreaterThan(1);
  });

  it('auf Spurensuche führt der Drache zu einer neuen Szene, solange es am Ziel eine gibt', () => {
    const { s, a, b } = gestuet();
    const frei = AUSFLUG_SZENEN.filter((x) => x.ziel === 'wald' && !x.vorrang && !x.nurUeberSpur && !x.voraussetzungen);
    const neu = frei[0]!;
    const erlebt = Object.fromEntries(frei.slice(1).map((x) => [x.id, { woche: 0, anzahl: 1, ersterDrache: a, wahlen: [] }]));
    const t = mitVorhaben({ ...s, ausfluege: { ...s.ausfluege, erlebt: erlebt as unknown as Spielstand['ausfluege']['erlebt'] } }, 'spurensuche', a);
    const gewaehlt = (id: string) => new Set(Array.from({ length: 30 }, (_, i) => waehleSzene(t, t.drachen[id]!, 'wald', erzeugeZufall(i), frei).id));
    expect([...gewaehlt(a)]).toEqual([neu.id]);
    expect(gewaehlt(b).size).toBeGreaterThan(1);
  });
});

describe('Alltag', () => {
  it('das Personal pflegt alle; Eitle glänzen mehr', () => {
    const { s: s0, a } = gestuet();
    const s = aendereDrache(s0, a, { glanz: 0.2, praesentation: 0.1 });
    const normal = beendeWoche(s).stand.drachen[a]!;
    expect(normal.praesentation).toBeGreaterThan(0);
    const eitel = beendeWoche(aendereDrache(s, a, { eigenheiten: [{ id: 'eitel', aufgedeckt: null }] })).stand.drachen[a]!;
    expect(eitel.glanz).toBeGreaterThan(normal.glanz);
  });

  it('nennt die besonderen Tage je Drache mit Grund, am Ei keine', () => {
    const { s, a } = gestuet();
    expect(moeglicheTage(s, a).map((t) => t.name)).toEqual(['Ausflug', 'Technik üben']);
    const start = neuesSpiel(1);
    expect(moeglicheTage(start, Object.keys(start.eier)[0]!)).toEqual([]);
    expect(start.zuwendung.vorhaben).toBeNull();
  });
});
