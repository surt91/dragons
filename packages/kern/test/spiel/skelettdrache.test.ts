import { describe, expect, it } from 'vitest';
import {
  ABENTEUER, BESONDERE_FUNDSTUECKE, GRAUSCHWINGE_KAMPF, KAMPF_PUNKTE, type FundstueckDef, ausflugsProbe, beendeWoche, fertige,
  geheGeruechtNach, geloesteBannstuecke, grauschwingeZurRuhe, kampf, neuesSpiel,
  trophaeenzimmer, waehleImAusflug, type Spielstand,
} from '../../src/index.ts';
import { fuegeTierHinzu, reich } from './hilfen.ts';

function loeseAlleSechs(stand: Spielstand, dracheId: string): Spielstand {
  let s = stand;
  for (const rezept of ['glockenKloeppel', 'laterneEntzuenden', 'windharfeStimmen', 'handschuhWaermen', 'namensbandPolieren', 'steineiWaermen'] as const) {
    s = fertige(s, rezept, dracheId).stand;
    if (s.werkbank.inArbeit) s = beendeWoche(s).stand;
  }
  return s;
}

function mitAllenBannstueckenUndWerkbank(seed = 21): { stand: Spielstand; dracheId: string } {
  const { stand: s, id: dracheId } = fuegeTierHinzu(reich(neuesSpiel(seed)), {
    art: 'glutdrache', geschlecht: 'weiblich', alter: 45, entwicklung: 1,
  });
  return {
    dracheId,
    stand: {
      ...s,
      gebaeude: { ...s.gebaeude, labor: 2, werkbank: 1 },
      ausfluege: {
        ...s.ausfluege,
        geruechte: ['glocke', 'laterne', 'odila', 'windharfe', 'handschuh', 'namensband', 'steinei', 'gruft'],
        gegenstaende: ['glockenbronze', 'laternenkappe', 'harfensaiten', 'sattelfett', 'polierkreide', 'glutasche'],
      },
      trophaeenzimmer: {
        fundstuecke: [
          { id: 'bannstueckGlocke', woche: 1, drachenId: dracheId },
          { id: 'bannstueckLaterne', woche: 1, drachenId: dracheId },
          { id: 'bannstueckWindharfe', woche: 1, drachenId: dracheId },
          { id: 'bannstueckHandschuh', woche: 1, drachenId: dracheId },
          { id: 'bannstueckNamensband', woche: 1, drachenId: dracheId },
          { id: 'bannstueckSteinei', woche: 1, drachenId: dracheId },
        ],
        pokalschrank: null, vitrine: [], ehrenplaetze: [], wandplaetze: [], rahmen: [], gedenktafeln: [], briefe: [], gemalt: [],
      },
    },
  };
}

describe('Skelettdrachen-Quest (Grauschwinge, ADR 0032)', () => {
  it('enthält alle sieben Bannstücke (1–6 lösbar an der Werkbank, Nr. 7 direkt gelöst)', () => {
    const bann = Object.entries(BESONDERE_FUNDSTUECKE)
      .filter(([, def]) => (def as FundstueckDef).bannstueck !== undefined)
      .map(([id, def]) => ({ id, ...((def as FundstueckDef).bannstueck!) }))
      .sort((a, b) => a.nr - b.nr);
    expect(bann.map((b) => b.nr)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    for (const b of bann.slice(0, 6)) expect(b.loesungRezept).toBeDefined();
    expect(bann[6]!.id).toBe('bannstueckHolzkugel');
    expect(bann[6]!.immerGeloest).toBe(true);
  });

  it('skaliert Grauschwinges Kampfstärke im Finale mit der Zahl gelöster Bannstücke (0 bis 6)', () => {
    const { stand: basis, dracheId } = mitAllenBannstueckenUndWerkbank(22);
    expect(geloesteBannstuecke(basis)).toBe(0);
    expect(grauschwingeZurRuhe(basis)).toBe(false);

    // 0 gelöste Bannstücke → Abstieg in die Gruft (Station 1 → Folgeszene gruft-begegnung)
    const ab0 = geheGeruechtNach(basis, dracheId, 'gruft', 'ruinen');
    const s0 = waehleImAusflug(ab0.stand, 0).stand;
    expect(s0.zuwendung.ausflug?.szene).toBe('gruft-begegnung');

    const probe0 = ausflugsProbe(s0, 0);
    expect(probe0?.art).toBe('disziplin');
    if (probe0?.art !== 'disziplin' || probe0.disziplin !== 'kampf') throw new Error('Kampfprobe erwartet');
    expect(probe0.schwierigkeit).toBe(GRAUSCHWINGE_KAMPF.basisSchwierigkeit);
    expect(probe0.aufgabe.art).toBe('ko');
    expect(probe0.aufgabe.gegner.fuehrung).toBeCloseTo(GRAUSCHWINGE_KAMPF.basisFuehrung, 5);

    // Alle sechs Bannstücke 1–6 an der Werkbank lösen, danach Abstieg in die Gruft
    const geloestStand = loeseAlleSechs(basis, dracheId);
    expect(geloesteBannstuecke(geloestStand)).toBe(6);
    const ab6 = geheGeruechtNach(geloestStand, dracheId, 'gruft', 'ruinen');
    const s6 = waehleImAusflug(ab6.stand, 0).stand;

    const probe6 = ausflugsProbe(s6, 0);
    if (probe6?.art !== 'disziplin' || probe6.disziplin !== 'kampf') throw new Error('Kampfprobe erwartet');
    expect(probe6.schwierigkeit).toBe(GRAUSCHWINGE_KAMPF.basisSchwierigkeit - 6 * GRAUSCHWINGE_KAMPF.erleichterungJeBannstueck);
    expect(probe6.aufgabe.gegner.fuehrung).toBeCloseTo(GRAUSCHWINGE_KAMPF.minFuehrung, 5);
    expect(probe6.schwierigkeit).toBeLessThan(probe0.schwierigkeit);

    // Auch nach mehreren Fehlversuchen in der Gruft gibt es keinen Fehlversuchs-Nachlass: nur gelöste Bannstücke schwächen Grauschwinge.
    const mitFehlversuchen0 = {
      ...s0,
      ausfluege: {
        ...s0.ausfluege,
        erlebt: { ...s0.ausfluege.erlebt, 'gruft-begegnung': { anzahl: 5, ersteWoche: 1, ersterDrache: dracheId, gewaehlt: [0] } },
      },
    };
    const probe0Nach5 = ausflugsProbe(mitFehlversuchen0, 0);
    if (probe0Nach5?.art !== 'disziplin' || probe0Nach5.disziplin !== 'kampf') throw new Error('Kampfprobe erwartet');
    expect(probe0Nach5.schwierigkeit).toBe(GRAUSCHWINGE_KAMPF.basisSchwierigkeit);
  });

  it('vergibt bei bestandenem Finale Holzkugel (gelöst), Beiname, Odilas Brief und aktiviert grauschwingeZurRuhe', () => {
    const start = mitAllenBannstueckenUndWerkbank(23);
    let s = start.stand;
    const { dracheId } = start;
    s = loeseAlleSechs(s, dracheId);
    const ab = geheGeruechtNach(s, dracheId, 'gruft', 'ruinen');
    s = waehleImAusflug(ab.stand, 0).stand;
    const probe = ausflugsProbe(s, 0);
    if (probe?.art !== 'disziplin' || probe.disziplin !== 'kampf') throw new Error('Kampfprobe erwartet');

    // Bestmöglicher Pilot spielt gegen geschwächten Grauschwinge im K.-o.-Modus
    const verlauf = kampf.spieleKampf(probe.aufgabe, kampf.erzeugePilot('ideal', probe.seed));
    expect(verlauf.ergebnis?.wertung.eigen ?? 0).toBeGreaterThanOrEqual(KAMPF_PUNKTE.sieg);
    expect(verlauf.gegner.lp).toBe(0);
    expect(verlauf.eigen.lp).toBeGreaterThan(0);
    const zuege = verlauf.gaenge.map((g) => ({ kommando: g.kommando, ...(g.auge ? { auge: true as const } : {}) }));

    const ende = waehleImAusflug(s, 0, { zuege });
    expect(ende.ergebnis.probe?.gelungen).toBe(true);
    expect(grauschwingeZurRuhe(ende.stand)).toBe(true);
    expect(ende.stand.drachen[dracheId]?.beiname).toBe('waechterfreund');
    expect(ende.stand.post.some((b) => b.absender === 'Odila vom Bergsee' && b.betreff.includes('Vögel'))).toBe(true);

    // Alle 7 Bannstücke im Trophäenzimmer als gelöst markiert
    const tz = trophaeenzimmer(ende.stand);
    const bannStuecke = tz.truhe.filter((x) => x.art === 'fundstueck' && x.fundstueck.id.startsWith('bannstueck'));
    expect(bannStuecke).toHaveLength(7);
    expect(bannStuecke.every((x) => x.art === 'fundstueck' && x.fundstueck.geloest === true)).toBe(true);
  });

  it('enthält alle vier neuen Abenteuer E–H mit gültiger Kettenstruktur', () => {
    expect(ABENTEUER.erstarrterHandschuh.stationen).toHaveLength(3);
    expect(ABENTEUER.nameImMoos.stationen).toHaveLength(3);
    expect(ABENTEUER.steinernesEi.stationen).toHaveLength(3);
    expect(ABENTEUER.ruheDesFahlen.stationen).toHaveLength(2);
  });
});
