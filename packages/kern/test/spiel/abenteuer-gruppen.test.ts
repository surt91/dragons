/**
 * Ungeordnete Stationen (C1) und Schlussstationen nach Proben (C3): Eine Gruppe von Stationen steht gleichzeitig offen,
 * die Station danach verlangt alle der Gruppe; keine Kette endet mit einer Probe.
 */
import { describe, expect, it } from 'vitest';
import {
  ABENTEUER_IDS, SCHATZSUCHEN, SCHATZSUCHE_IDS, type SchatzsucheDef, type Spielstand, abenteuerAbschnitte, abenteuerDef, abenteuerbuchSeite, besitztFundstueck,
  geheGeruechtNach, geruechtSpuren, laufenderAusflug, pruefeGeruechtNachgehen, waehleImAusflug, ABENTEUER_TEXTE,
} from '../../src/index.ts';
import { fuegeTierHinzu, leeresGestuet, reich } from './hilfen.ts';

/** Gestüt mit einem erwachsenen, reitbaren Drachen (Bindung „Verbunden“). */
function gestuet(seed: number) {
  const s0 = reich(leeresGestuet(seed));
  const a = fuegeTierHinzu(s0, { art: 'funkendrache', geschlecht: 'weiblich', aenderung: { bindung: 60, rufname: 'Asche' } });
  return { s: a.stand, a: a.id };
}

/** Alle Reihenfolgen einer Liste. */
function reihenfolgen<T>(liste: readonly T[]): T[][] {
  if (liste.length <= 1) return [[...liste]];
  return liste.flatMap((x, i) => reihenfolgen([...liste.slice(0, i), ...liste.slice(i + 1)]).map((r) => [x, ...r]));
}

/**
 * Ketten, deren letzte Station eine Probe bleiben darf: Die stumme Glocke und die Ruhe des Fahlen baut eine spätere
 * Runde um (C4, C12).
 */
const AUSNAHMEN_C3: ReadonlySet<string> = new Set(['stummeGlocke', 'ruheDesFahlen']);

describe('C1: ungeordnete Stationen', () => {
  it('Gruppen: verschiedene Ziele, keine am selben Tag beginnende erste Station, keine Gruppe am Ende', () => {
    for (const id of ABENTEUER_IDS) {
      const abschnitte = abenteuerAbschnitte(abenteuerDef(id));
      expect(abschnitte.at(-1), id).toHaveLength(1);
      for (const gruppe of abschnitte.filter((x) => x.length > 1)) {
        expect(new Set(gruppe.map((st) => st.ziel)).size, id).toBe(gruppe.length);
        expect(gruppe[0]!.amSelbenTag, id).toBeUndefined();
      }
    }
  });

  it('Drachenpost: drei Briefe in jeder Reihenfolge, der Abschluss erst nach dem dritten (über Seeds)', () => {
    const briefe = [
      { geruecht: 'drachenpost', ziel: 'wald', szene: 'post-forsthaus' },
      { geruecht: 'drachenpost', ziel: 'bergsee', szene: 'post-sennhuette' },
      { geruecht: 'drachenpost', ziel: 'kueste', szene: 'post-hafen' },
    ] as const;
    let seed = 1;
    for (const folge of reihenfolgen(briefe)) {
      const { s: s0, a } = gestuet(seed++);
      let s: Spielstand = { ...s0, ausfluege: { ...s0.ausfluege, geruechte: ['drachenpost'] } };
      // Alle drei Ziele stehen gleichzeitig offen, im Buch nebeneinander.
      expect(geruechtSpuren(s, a).filter((x) => x.geruecht === 'drachenpost').map((x) => x.ziel).sort()).toEqual(['bergsee', 'kueste', 'wald']);
      const eintrag = abenteuerbuchSeite(s, 'wald')!.eintraege.find((e) => e.art === 'abenteuer' && e.id === 'drachenpost');
      expect(eintrag?.art === 'abenteuer' && eintrag.naechste.map((n) => n.ziel)).toEqual(['wald', 'bergsee', 'kueste']);
      expect(eintrag?.art === 'abenteuer' && eintrag.naechsteText).toMatch(/mehrere Orte zugleich: Wald, Bergsee und Küste/);
      folge.forEach((brief, i) => {
        const b = geheGeruechtNach({ ...s, woche: s.woche + 6 * (i + 1) }, a, brief.geruecht, brief.ziel);
        expect(b.szene.szeneId).toBe(brief.szene);
        // Am selben Tag nicht noch einmal (der Tag ist verbraucht) – und an einem anderen Ziel keine fremde Szene.
        const r = waehleImAusflug(b.stand, 0);
        s = r.stand;
        if (i < 2) {
          expect(r.ergebnis.folge, brief.szene).toBeNull();
          expect(besitztFundstueck(s, 'posttasche')).toBe(false);
          expect(s.ausfluege.geruechte).not.toContain('netzdieb');
          expect(geruechtSpuren(s, a).filter((x) => x.geruecht === 'drachenpost')).toHaveLength(2 - i);
          expect(pruefeGeruechtNachgehen(s, a, 'drachenpost', brief.ziel)).not.toBeNull();
        } else {
          // Nach dem dritten Brief: die Schlussstation am selben Tag, an ihrem eigenen Ort (Wegscheid am Wald).
          expect(r.ergebnis.folge).toMatchObject({ szeneId: 'post-poststube', ziel: { id: 'wald' } });
          expect(laufenderAusflug(s)?.ziel.id).toBe('wald');
          const schluss = waehleImAusflug(s, 0);
          s = schluss.stand;
          expect(besitztFundstueck(s, 'posttasche')).toBe(true);
          expect(s.ausfluege.geruechte).not.toContain('netzdieb');
          expect(schluss.ergebnis.wirkungen.some((w) => w.startsWith('Neuer Brief'))).toBe(true);
          expect(pruefeGeruechtNachgehen(s, a, 'drachenpost', 'wald')).toBe(ABENTEUER_TEXTE.geruechtErledigt);
        }
      });
    }
  });
});

describe('C3: nach jeder Probe am Ende eine Schlussstation', () => {
  it('kein Abenteuer endet mit einer Probe; die Schlussstation folgt am selben Tag', () => {
    for (const id of ABENTEUER_IDS.filter((x) => !AUSNAHMEN_C3.has(x))) {
      const stationen = abenteuerDef(id).stationen;
      const letzte = stationen.at(-1)!;
      expect(letzte.wahl.some((w) => w.probe !== undefined), id).toBe(false);
      if (stationen.at(-2)?.wahl.some((w) => w.probe !== undefined)) expect(letzte.amSelbenTag, id).toBe(true);
    }
  });

  it('keine Schatzsuche endet mit der Grabung; der Schatz kommt in der Schlussstation am selben Tag', () => {
    for (const id of SCHATZSUCHE_IDS) {
      const schritte: SchatzsucheDef['schritte'] = SCHATZSUCHEN[id].schritte;
      const letzter = schritte.at(-1)!;
      expect(letzter.wahl.some((w) => w.probe !== undefined), id).toBe(false);
      expect(letzter.amSelbenTag, id).toBe(true);
      expect(schritte.at(-2)!.wahl.some((w) => w.probe?.art === 'karte'), id).toBe(true);
    }
  });
});
