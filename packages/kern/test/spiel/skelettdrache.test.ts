import { describe, expect, it } from 'vitest';
import {
  ABENTEUER, BESONDERE_FUNDSTUECKE, GRAUSCHWINGE_ART_MASS, GRAUSCHWINGE_STAERKE, LOESBARE_BANNSTUECKE,
  SPIEL_ARTEN, type FundstueckDef, type SpielArt, type Spielstand, ausflugsProbe, beendeWoche,
  besitztFundstueck, fertige, geheGeruechtNach, geloesteBannstuecke, grauschwingeStaerke, grauschwingeZurRuhe,
  echtzeitkampf, laufenderAusflug, neuesSpiel, pruefeFertigen, pruefeGeruechtNachgehen, trophaeenzimmer, waechterhalleOffen, waehleImAusflug, werkbank,
  AUSFLUG_SZENEN, erinnerungen, szenenBild, szenenText,
} from '../../src/index.ts';
import { WARTET_AUF } from '../../src/spiel/daten/abenteuerketten.ts';
import { fuegeTierHinzu, reich } from './hilfen.ts';

function loeseBannstuecke(stand: Spielstand, dracheId: string, anzahl: number): Spielstand {
  const rezepte = ['glockenKloeppel', 'laterneEntzuenden', 'windharfeStimmen', 'handschuhWaermen', 'namensbandPolieren', 'steineiWaermen'] as const;
  let s = stand;
  for (const rezept of rezepte.slice(0, anzahl)) {
    s = fertige(s, rezept, dracheId).stand;
  }
  return s;
}

function mitAllenBannstueckenUndWerkbank(seed = 21, art: SpielArt = 'glutdrache'): { stand: Spielstand; dracheId: string } {
  const { stand: s, id: dracheId } = fuegeTierHinzu(reich(neuesSpiel(seed)), {
    art, geschlecht: 'weiblich', alter: 45, entwicklung: 1,
  });
  return {
    dracheId,
    stand: {
      ...s,
      gebaeude: { ...s.gebaeude, labor: 2, werkbank: 1 },
      ausfluege: {
        ...s.ausfluege,
        geruechte: ['glocke', 'laterne', 'odila', 'windharfe', 'handschuh', 'namensband', 'steinei', 'gruft'],
        gegenstaende: ['glockenbronze', 'bernsteinoel', 'harfensaiten', 'sattelfett', 'polierkreide', 'glutasche'],
        erlebt: {
          ...s.ausfluege.erlebt,
          'odila-stube': { anzahl: 1, ersteWoche: 1, ersterDrache: dracheId, gewaehlt: [0], abgeschlossen: 1 },
          'gewoelbe-halle': { anzahl: 1, ersteWoche: 1, ersterDrache: dracheId, gewaehlt: [0], abgeschlossen: 1 },
        },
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

/** Erfahrener Kampfdrache für die Stärkekurven-Probe (voll entwickelt, Kampferfahrung und Bindung). */
function trainierterDrache(stand: Spielstand, dracheId: string): Spielstand {
  const d = stand.drachen[dracheId]!;
  return {
    ...stand,
    drachen: {
      ...stand.drachen,
      [dracheId]: {
        ...d,
        bindung: 85,
        erfahrung: { ...d.erfahrung, kampf: 80 },
      },
    },
  };
}

/** Eingaben eines bestmöglichen Kampfs, der gewonnen wird; `null`, wenn keiner von zehn gelingt. */
function siegreicheEingaben(a: echtzeitkampf.Echtzeitaufgabe): echtzeitkampf.Echtzeitzug[] | null {
  for (let i = 0; i < 10; i++) if (echtzeitkampf.echtzeitBeiP(a, 1, i).sieger === 'eigen') return echtzeitkampf.echtzeitEingaben(a, 1, i);
  return null;
}

describe('Skelettdrachen-Quest (Grauschwinge, ADR 0032, C4 & C12)', () => {
  it('enthält alle sieben Bannstücke (1–6 lösbar an der Werkbank, Nr. 7 direkt gelöst)', () => {
    const bann = Object.entries(BESONDERE_FUNDSTUECKE)
      .filter(([, def]) => (def as FundstueckDef).bannstueck !== undefined)
      .map(([id, def]) => ({ id, ...((def as FundstueckDef).bannstueck!) }))
      .sort((a, b) => a.nr - b.nr);
    expect(bann.map((b) => b.nr)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    for (const b of bann.slice(0, 6)) expect(b.loesungRezept).toBeDefined();
    expect(bann[6]!.id).toBe('bannstueckHolzkugel');
    expect(bann[6]!.immerGeloest).toBe(true);
    expect(GRAUSCHWINGE_STAERKE).toHaveLength(LOESBARE_BANNSTUECKE + 1);
  });

  it('C4: Glocke erst sehen, ohne sie fliehen (Gerücht Odila), erst nach Odila bergen und Gewölbe entdecken', () => {
    const { stand: s0, id: dracheId } = fuegeTierHinzu(reich(neuesSpiel(31)), {
      art: 'glutdrache', geschlecht: 'weiblich', alter: 45, entwicklung: 1,
    });
    let s: Spielstand = { ...s0, ausfluege: { ...s0.ausfluege, geruechte: ['glocke'] } };

    // 1. Besuch: Kapelle → Sichtung → Flucht ohne Glocke, kein Gewölbe-Brief, aber Gerücht Odila
    s = geheGeruechtNach(s, dracheId, 'glocke', 'ruinen').stand;
    expect(s.zuwendung.ausflug?.szene).toBe('glocke-kapelle');
    s = waehleImAusflug(s, 0).stand;
    expect(s.zuwendung.ausflug?.szene).toBe('glocke-sichtung');
    s = waehleImAusflug(s, 0).stand;
    expect(besitztFundstueck(s, 'bannstueckGlocke')).toBe(false);
    expect(s.post.some((b) => b.betreff === 'Hinter der Vertäfelung: das alte Gewölbe')).toBe(false);
    expect(s.ausfluege.geruechte).toContain('odila');

    // Vor Odila ist die Rückkehr (`glocke-mittag`) noch nicht offen
    s = beendeWoche(s).stand;
    expect(pruefeGeruechtNachgehen(s, dracheId, 'glocke', 'ruinen')).not.toBeNull();

    // Odila besuchen (`odila-pfad` → `odila-stube` → `odila-chronik`) – schaltet `gewoelbe`, `gruft` und `windharfe` frei
    s = geheGeruechtNach(s, dracheId, 'odila', 'bergsee').stand;
    expect(s.zuwendung.ausflug?.szene).toBe('odila-pfad');
    s = waehleImAusflug(s, 0).stand;
    expect(s.zuwendung.ausflug?.szene).toBe('odila-stube');
    expect(laufenderAusflug(s)?.text).toContain('dem bleichen Drachen auf der Mauer');
    expect(s.ausfluege.geruechte).not.toContain('gruft');
    s = waehleImAusflug(s, 0).stand;
    expect(s.zuwendung.ausflug?.szene).toBe('odila-chronik');
    s = waehleImAusflug(s, 0).stand;
    expect(s.ausfluege.geruechte).toContain('gruft');
    expect(s.ausfluege.geruechte).toContain('gewoelbe');

    // Nach Odila ist die Rückkehr zur Glocke offen (`glocke-mittag` → `glocke-schlucht` → `glocke-heimweg`)
    s = beendeWoche(s).stand;
    expect(pruefeGeruechtNachgehen(s, dracheId, 'glocke', 'ruinen')).toBeNull();
    s = geheGeruechtNach(s, dracheId, 'glocke', 'ruinen').stand;
    expect(s.zuwendung.ausflug?.szene).toBe('glocke-mittag');
    s = waehleImAusflug(s, 0).stand;
    expect(s.zuwendung.ausflug?.szene).toBe('glocke-schlucht');
    s = waehleImAusflug(s, 1).stand; // sicherer Randpfad
    expect(s.zuwendung.ausflug?.szene).toBe('glocke-heimweg');
    const ende = waehleImAusflug(s, 0);
    expect(besitztFundstueck(ende.stand, 'bannstueckGlocke')).toBe(true);
    expect(ende.stand.ausfluege.geruechte).toContain('glockenklang');
    expect(waechterhalleOffen(ende.stand)).toBe(false);
    // R1: Solange `gewoelbe-halle` nicht abgeschlossen ist, bleibt die Gruft noch gesperrt; danach ist sie auch bei 0 Bannstücken offen.
    const naechsteSaison: Spielstand = { ...ende.stand, woche: ende.stand.woche + 6 };
    expect(pruefeGeruechtNachgehen(naechsteSaison, dracheId, 'gruft', 'ruinen')).toBe(WARTET_AUF['gewoelbe-halle']);
    const mitGewoelbe: Spielstand = {
      ...naechsteSaison,
      ausfluege: {
        ...naechsteSaison.ausfluege,
        erlebt: { ...naechsteSaison.ausfluege.erlebt, 'gewoelbe-halle': { anzahl: 1, ersteWoche: 1, ersterDrache: dracheId, gewaehlt: [0], abgeschlossen: 1 } },
      },
    };
    expect(pruefeGeruechtNachgehen(mitGewoelbe, dracheId, 'gruft', 'ruinen')).toBeNull();
  });

  it('skaliert Grauschwinges Kampfstärke über die Tabelle (0 bis 6 Bannstücke) ohne Fehlversuchs-Nachlass', () => {
    const { stand: basis, dracheId } = mitAllenBannstueckenUndWerkbank(22);
    expect(geloesteBannstuecke(basis)).toBe(0);
    expect(grauschwingeZurRuhe(basis)).toBe(false);

    // 0 gelöste Bannstücke → Abstieg in die Gruft (Warnung + Fluchtwahl vorhanden)
    const ab0 = geheGeruechtNach(basis, dracheId, 'gruft', 'ruinen');
    expect(laufenderAusflug(ab0.stand)?.text).toContain('Odilas Worte');
    const s0 = waehleImAusflug(ab0.stand, 0).stand;
    expect(s0.zuwendung.ausflug?.szene).toBe('gruft-begegnung');
    expect(laufenderAusflug(s0)?.text).toContain('kein Kampf, den man heute gewinnt');

    // Flucht vor dem Kampf schließt die Gruft nicht ab
    const flucht = waehleImAusflug(s0, 1);
    expect(grauschwingeZurRuhe(flucht.stand)).toBe(false);
    expect(flucht.stand.ausfluege.erlebt['gruft-begegnung']?.abgeschlossen).toBeFalsy();

    const probe0 = ausflugsProbe(s0, 0);
    expect(probe0?.art).toBe('disziplin');
    if (probe0?.art !== 'disziplin' || probe0.disziplin !== 'kampf') throw new Error('Kampfprobe erwartet');
    const soll0 = grauschwingeStaerke(s0, s0.drachen[dracheId]!);
    expect(probe0.schwierigkeit).toBe(soll0.schwierigkeit);
    expect(probe0.aufgabe.art).toBe('ko');
    expect(probe0.aufgabe.gegner.fuehrung).toBeCloseTo(soll0.fuehrung, 5);

    // Alle sechs Bannstücke 1–6 an der Werkbank lösen, danach Abstieg in die Gruft
    const geloestStand = loeseBannstuecke(basis, dracheId, 6);
    expect(geloesteBannstuecke(geloestStand)).toBe(6);
    const ab6 = geheGeruechtNach(geloestStand, dracheId, 'gruft', 'ruinen');
    const s6 = waehleImAusflug(ab6.stand, 0).stand;

    const probe6 = ausflugsProbe(s6, 0);
    if (probe6?.art !== 'disziplin' || probe6.disziplin !== 'kampf') throw new Error('Kampfprobe erwartet');
    const soll6 = grauschwingeStaerke(s6, s6.drachen[dracheId]!);
    expect(probe6.schwierigkeit).toBe(soll6.schwierigkeit);
    expect(probe6.aufgabe.gegner.fuehrung).toBeCloseTo(soll6.fuehrung, 5);
    expect(probe6.schwierigkeit).toBeLessThan(probe0.schwierigkeit);

    // Auch nach mehreren Fehlversuchen in der Gruft gibt es keinen Fehlversuchs-Nachlass
    const mitFehlversuchen0 = {
      ...s0,
      ausfluege: {
        ...s0.ausfluege,
        erlebt: { ...s0.ausfluege.erlebt, 'gruft-begegnung': { anzahl: 5, ersteWoche: 1, ersterDrache: dracheId, gewaehlt: [0] } },
      },
    };
    const probe0Nach5 = ausflugsProbe(mitFehlversuchen0, 0);
    if (probe0Nach5?.art !== 'disziplin' || probe0Nach5.disziplin !== 'kampf') throw new Error('Kampfprobe erwartet');
    expect(probe0Nach5.schwierigkeit).toBe(soll0.schwierigkeit);
  });

  it('C12: bestanden → Schlussstation gruft-ruhe (Holzkugel) → Epilog gruft-epilog (Odilas Brief)', () => {
    const start = mitAllenBannstueckenUndWerkbank(101);
    let s = trainierterDrache(loeseBannstuecke(start.stand, start.dracheId, 6), start.dracheId);
    const { dracheId } = start;
    const ab = geheGeruechtNach(s, dracheId, 'gruft', 'ruinen');
    s = waehleImAusflug(ab.stand, 0).stand;
    const probe = ausflugsProbe(s, 0);
    if (probe?.art !== 'disziplin' || probe.disziplin !== 'kampf') throw new Error('Kampfprobe erwartet');

    const eingaben = siegreicheEingaben(probe.aufgabe)!;
    expect(eingaben).not.toBeNull();

    const nachKampf = waehleImAusflug(s, 0, { eingaben });
    expect(nachKampf.ergebnis.probe?.gelungen).toBe(true);
    expect(nachKampf.stand.drachen[dracheId]?.beiname).toBe('waechterfreund');
    expect(nachKampf.stand.zuwendung.ausflug?.szene).toBe('gruft-ruhe');

    const nachRuhe = waehleImAusflug(nachKampf.stand, 0);
    expect(grauschwingeZurRuhe(nachRuhe.stand)).toBe(true);
    expect(besitztFundstueck(nachRuhe.stand, 'bannstueckHolzkugel')).toBe(true);
    expect(nachRuhe.stand.zuwendung.ausflug?.szene).toBe('gruft-epilog');

    const nachEpilog = waehleImAusflug(nachRuhe.stand, 0);
    expect(nachEpilog.stand.post.some((b) => b.absender === 'Odila vom Bergsee' && b.betreff.includes('Vögel'))).toBe(true);

    // Alle 7 Bannstücke im Trophäenzimmer als gelöst markiert
    const tz = trophaeenzimmer(nachEpilog.stand);
    const bannStuecke = tz.truhe.filter((x) => x.art === 'fundstueck' && x.fundstueck.id.startsWith('bannstueck'));
    expect(bannStuecke).toHaveLength(7);
    expect(bannStuecke.every((x) => x.art === 'fundstueck' && x.fundstueck.geloest === true)).toBe(true);
  });

  it('C12: beliebige Reihenfolge – Epilog-Text und offene Bannstück-Abenteuer bleiben stimmig nach frühem Sieg', () => {
    // 5 von 6 Bannstücken gelöst, Sieg in der Gruft → Epilog zeigt Text & Wahl für unvollständige Sockel
    let gewonnen: Spielstand | null = null;
    for (let seed = 100; seed < 140 && !gewonnen; seed++) {
      const { stand: basis, dracheId } = mitAllenBannstueckenUndWerkbank(seed);
      const s = trainierterDrache(loeseBannstuecke(basis, dracheId, 5), dracheId);
      const g = waehleImAusflug(geheGeruechtNach(s, dracheId, 'gruft', 'ruinen').stand, 0).stand;
      const p = ausflugsProbe(g, 0);
      if (p?.art !== 'disziplin' || p.disziplin !== 'kampf') continue;
      const eingaben = siegreicheEingaben(p.aufgabe);
      if (eingaben) {
        const nachKampf = waehleImAusflug(g, 0, { eingaben }).stand;
        gewonnen = waehleImAusflug(nachKampf, 0).stand; // gruft-ruhe → gruft-epilog
      }
    }
    expect(gewonnen).not.toBeNull();
    expect(gewonnen!.zuwendung.ausflug?.szene).toBe('gruft-epilog');
    const epilog = laufenderAusflug(gewonnen!);
    expect(epilog?.text).toContain('Noch trägt nicht jeder der sieben Sockel');
    // Wahl 1 ("Die Holzkugel auf ihren Sockel legen") ist offen, Wahl 0 ("Die Bannstücke auf ihre Sockel legen") gesperrt
    expect(epilog?.wahl.some((w) => w.text.includes('Holzkugel auf den Sockel') && w.moeglich)).toBe(true);
    const ende = waehleImAusflug(gewonnen!, 1).stand;
    expect(grauschwingeZurRuhe(ende)).toBe(true);
  });

  it('K10: Die Sichtung zeigt nach Grauschwinges Ruhe Text und Bild ohne den Fahlen', () => {
    const def = AUSFLUG_SZENEN.find((x) => x.id === 'glocke-sichtung')!;
    const a = neuesSpiel(1).ausfluege;
    expect(szenenBild(def, a)).toBe('glocke-sichtung');
    expect(szenenText(def, a)).toContain('Skelettdrache');
    const ruht = { ...a, erlebt: { ...a.erlebt, 'gruft-ruhe': { anzahl: 1, ersteWoche: 1, ersterDrache: 'D1', gewaehlt: [0], abgeschlossen: 1 } } };
    expect(szenenBild(def, ruht)).toBe('glocke-sichtung-ruhe');
    expect(szenenText(def, ruht)).toContain('Amseln');
  });

  it('L6: Die Erinnerung an eine Szene zeigt das Bild der gesehenen Fassung, alte Einträge das Grundbild', () => {
    const { stand: s0, id } = fuegeTierHinzu(reich(neuesSpiel(5)), { art: 'glutdrache', geschlecht: 'weiblich', alter: 45, entwicklung: 1 });
    const imHof = (s: Spielstand): Spielstand => ({ ...s, zuwendung: { ...s.zuwendung, ausflug: { drachenId: id, ziel: 'ruinen', szene: 'glocke-sichtung', woche: s.woche } } });
    const ausflugsMoment = (s: Spielstand) => erinnerungen(s).map((x) => x.erinnerung).find((e) => e.art === 'moment' && e.herkunft === 'ausflug');
    // Vor der Ruhe: Grundbild, kein eigener Bildvermerk
    const vorher = waehleImAusflug(imHof(s0), 0).stand;
    expect(vorher.drachen[id]!.lebensbuch.find((l) => l.art === 'ausflug')?.bild).toBeUndefined();
    expect(ausflugsMoment(vorher)).toMatchObject({ szene: 'glocke-sichtung' });
    expect(ausflugsMoment(vorher)).not.toHaveProperty('bild');
    // Nach der Ruhe: die Fassung ohne den Fahlen bleibt in Erinnerung
    const ruht = { ...s0, ausfluege: { ...s0.ausfluege, erlebt: { ...s0.ausfluege.erlebt, 'gruft-ruhe': { anzahl: 1, ersteWoche: 1, ersterDrache: id, gewaehlt: [0], abgeschlossen: 1 } } } };
    const nachher = waehleImAusflug(imHof(ruht), 0).stand;
    expect(nachher.drachen[id]!.lebensbuch.find((l) => l.art === 'ausflug')?.bild).toBe('glocke-sichtung-ruhe');
    expect(ausflugsMoment(nachher)).toMatchObject({ szene: 'glocke-sichtung', bild: 'glocke-sichtung-ruhe' });
  });

  it('L6: Auch die Mittagsszene hat nach der Ruhe ein Bild ohne den Fahlen', () => {
    const def = AUSFLUG_SZENEN.find((x) => x.id === 'glocke-mittag')!;
    const a = neuesSpiel(1).ausfluege;
    expect(szenenBild(def, a)).toBe('glocke-mittag');
    const ruht = { ...a, erlebt: { ...a.erlebt, 'gruft-ruhe': { anzahl: 1, ersteWoche: 1, ersterDrache: 'D1', gewaehlt: [0], abgeschlossen: 1 } } };
    expect(szenenBild(def, ruht)).toBe('glocke-mittag-ruhe');
  });

  it('C12: Stärkekurve über Seeds und alle fünf Arten (inkl. Himmelsdrache): 0 gelöst kaum schaffbar, 6 gelöst gut schaffbar', () => {
    const seeds = [101, 102, 103, 104, 105, 106, 107, 108, 109, 110];
    for (const art of SPIEL_ARTEN) {
      expect(GRAUSCHWINGE_ART_MASS[art]).toBeGreaterThan(0);
      let siege0 = 0;
      let siege6 = 0;
      for (const seed of seeds) {
        const { stand: basis, dracheId } = mitAllenBannstueckenUndWerkbank(seed, art);
        const s0 = trainierterDrache(basis, dracheId);
        const g0 = waehleImAusflug(geheGeruechtNach(s0, dracheId, 'gruft', 'ruinen').stand, 0).stand;
        const p0 = ausflugsProbe(g0, 0);
        if (p0?.art === 'disziplin' && p0.disziplin === 'kampf') {
          if (echtzeitkampf.echtzeitBeiP(p0.aufgabe, 1).sieger === 'eigen') siege0++;
        }

        const s6 = trainierterDrache(loeseBannstuecke(basis, dracheId, 6), dracheId);
        const g6 = waehleImAusflug(geheGeruechtNach(s6, dracheId, 'gruft', 'ruinen').stand, 0).stand;
        const p6 = ausflugsProbe(g6, 0);
        if (p6?.art === 'disziplin' && p6.disziplin === 'kampf') {
          if (echtzeitkampf.echtzeitBeiP(p6.aufgabe, 1).sieger === 'eigen') siege6++;
        }
      }
      expect(siege0, `${art} bei 0 Bannstücken`).toBeLessThanOrEqual(1);
      expect(siege6, `${art} bei 6 Bannstücken`).toBeGreaterThanOrEqual(5);
    }
  });

  it('R3: Bannstück-Rezepte & Materialketten erst ab odila-stube, odila-name erst nach poliertem Namensband, Aufbruchs-Brief beim 6. Stück', () => {
    const { stand: basis, dracheId } = mitAllenBannstueckenUndWerkbank(77);
    const vorOdila: Spielstand = { ...basis, ausfluege: { ...basis.ausfluege, erlebt: {} } };
    expect(werkbank(vorOdila).rezepte.some((r) => r.id === 'laterneEntzuenden')).toBe(false);
    expect(pruefeFertigen(vorOdila, 'laterneEntzuenden', dracheId)).not.toBeNull();

    // Nach `odila-stube`: Rezepte sichtbar; `odila-name` bleibt gesperrt, bis `namensbandPolieren` gefertigt ist.
    const erledigt = { anzahl: 1, ersteWoche: 1, ersterDrache: dracheId, gewaehlt: [0], abgeschlossen: 1 };
    const vorPolieren: Spielstand = {
      ...basis,
      ausfluege: {
        ...basis.ausfluege,
        geruechte: ['kreideklippe'],
        erlebt: { ...basis.ausfluege.erlebt, 'namensband-kreide': erledigt },
      },
    };
    expect(pruefeGeruechtNachgehen(vorPolieren, dracheId, 'kreideklippe', 'bergsee')).toContain('Werkbank lösen');
    const nachPolieren = fertige(vorPolieren, 'namensbandPolieren', dracheId).stand;
    expect(pruefeGeruechtNachgehen(nachPolieren, dracheId, 'kreideklippe', 'bergsee')).toBeNull();

    // Beim Lösen des 6. Bannstücks schickt Odila ihren kurzen Aufbruchs-Brief zur Gruft.
    const nach5 = loeseBannstuecke(basis, dracheId, 5);
    expect(nach5.post.some((b) => b.betreff === 'Alle sechs Bannstücke sind gelöst')).toBe(false);
    const nach6 = loeseBannstuecke(basis, dracheId, 6);
    expect(nach6.post.some((b) => b.absender === 'Odila vom Bergsee' && b.betreff === 'Alle sechs Bannstücke sind gelöst')).toBe(true);
  });

  it('enthält alle vier neuen Abenteuer E–H mit gültiger Kettenstruktur (inkl. Schlussstation & Epilog)', () => {
    expect(ABENTEUER.stummeGlocke.stationen).toHaveLength(5);
    expect(ABENTEUER.erstarrterHandschuh.stationen).toHaveLength(3);
    expect(ABENTEUER.nameImMoos.stationen).toHaveLength(3);
    expect(ABENTEUER.steinernesEi.stationen).toHaveLength(3);
    expect(ABENTEUER.ruheDesFahlen.stationen).toHaveLength(4);
  });
});
