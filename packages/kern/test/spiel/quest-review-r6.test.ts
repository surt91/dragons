import { describe, expect, it } from 'vitest';
import {
  AUSFLUG_SZENEN, BRIEF_TON, ERINNERUNGSWUERDIGER_BRIEF, GERUECHTE, REZEPTE,
  type Spielstand, Spielfehler,
  beinameVon, beinamenIdsVon, baueAus, erinnerungen, fertige, haengeAuf,
  neuesSpiel, pruefeAufhaengen, pruefeBeinameWahl, pruefeFertigen,
  sichtbareInfo, waehleBeiname, waehleImAusflug, werkbank,
} from '../../src/index.ts';
import { aendereDrache, fuegeTierHinzu, mitLabor, reich } from './hilfen.ts';

function inSzene(stand: Spielstand, drachenId: string, szeneId: string): Spielstand {
  const def = AUSFLUG_SZENEN.find((s) => s.id === szeneId)!;
  return {
    ...stand,
    zuwendung: {
      ...stand.zuwendung,
      ausflug: { drachenId, ziel: def.ziel, szene: def.id, woche: stand.woche },
    },
  };
}

function gestuetMitWerkbank(seed = 1): { stand: Spielstand; dracheId: string } {
  const s0 = baueAus(baueAus(mitLabor(reich(neuesSpiel(seed))), 'labor'), 'werkbank');
  const { stand, id } = fuegeTierHinzu(s0, {
    art: 'glutdrache', geschlecht: 'maennlich', entwicklung: 1,
    aenderung: { rufname: 'Fackel', bindung: 50 },
  });
  return { stand, dracheId: id };
}

describe('Quest-Review Block R6', () => {
  it('geroellEi: in geroell-spuren wird das verwaiste zweite Ei in jedem Abschluss gerettet', () => {
    const spuren = AUSFLUG_SZENEN.find((s) => s.id === 'geroell-spuren')!;
    expect(spuren).toBeDefined();
    expect(spuren.wahl).toHaveLength(3);
    // Jede Wahl schließt ab, gibt Eischale + Handschuh-Gerücht und rettet das verwaiste Ei
    for (const w of spuren.wahl) {
      expect(w.ergebnis.schliesstAb).toBe(true);
      expect(w.ergebnis.fundstueck).toBe('eischale');
      expect(w.ergebnis.geruecht).toBe('handschuh');
    }
    // Wahl 0 und 1 vermitteln es in gute Hände; Wahl 2 birgt es fürs Bruthaus
    expect(spuren.wahl[0]!.ergebnis.text).toMatch(/Gebirgshüter/);
    expect(spuren.wahl[1]!.ergebnis.text).toMatch(/Talzüchterin/);
    expect(spuren.wahl[2]!.ergebnis.wildesEi).toBe('lindwurm');
  });

  it('BriefArt abenteuerbrief: Alltagston, erinnerungswürdig, Odilas Aufbruchs-Brief & Fritz’ Drachenpost-Brief rahmbar', () => {
    expect(BRIEF_TON.abenteuerbrief.ton).toBe('alltag');
    expect(ERINNERUNGSWUERDIGER_BRIEF.abenteuerbrief).toBe(true);

    // 1) Fritz’ Drachenpost-Brief über post-poststube
    const { stand: s0, dracheId } = gestuetMitWerkbank(2);
    const nachPost = waehleImAusflug(inSzene(s0, dracheId, 'post-poststube'), 0).stand;
    const fritzBrief = nachPost.post.find((b) => b.betreff === 'Die erste Drachenpost');
    expect(fritzBrief).toBeDefined();
    expect(fritzBrief!.art).toBe('abenteuerbrief');
    expect(fritzBrief!.ton).toBe('alltag');
    expect(erinnerungen(nachPost).some((e) => e.erinnerung.art === 'brief' && e.erinnerung.briefId === fritzBrief!.id)).toBe(true);
    expect(pruefeAufhaengen(nachPost, { art: 'brief', briefId: fritzBrief!.id }, 0)).toBeNull();
    const gerahmt = haengeAuf(nachPost, { art: 'brief', briefId: fritzBrief!.id }, 0);
    expect(gerahmt.trophaeenzimmer.rahmen[0]).toEqual({ erinnerung: { art: 'brief', briefId: fritzBrief!.id }, platz: 0 });

    // 2) Odilas Aufbruchs-Brief beim Lösen des 6. Bannstücks an der Werkbank
    const vorSechstem: Spielstand = {
      ...s0,
      werkbank: {
        gefertigt: {
          glockenKloeppel: { woche: 1 },
          laterneEntzuenden: { woche: 1 },
          windharfeStimmen: { woche: 1 },
          handschuhWaermen: { woche: 1 },
          namensbandPolieren: { woche: 1 },
        },
      },
      ausfluege: {
        ...s0.ausfluege,
        gegenstaende: [...s0.ausfluege.gegenstaende, 'glutasche'],
        erlebt: {
          ...s0.ausfluege.erlebt,
          'odila-stube': { anzahl: 1, ersteWoche: 1, ersterDrache: dracheId, gewaehlt: [0], abgeschlossen: 1 },
        },
      },
    };
    const nachSechstem = fertige(vorSechstem, 'steineiWaermen', dracheId).stand;
    const odilaBrief = nachSechstem.post.find((b) => b.absender === 'Odila vom Bergsee');
    expect(odilaBrief).toBeDefined();
    expect(odilaBrief!.art).toBe('abenteuerbrief');
    expect(erinnerungen(nachSechstem).some((e) => e.erinnerung.art === 'brief' && e.erinnerung.briefId === odilaBrief!.id)).toBe(true);
    expect(pruefeAufhaengen(nachSechstem, { art: 'brief', briefId: odilaBrief!.id }, 0)).toBeNull();
  });

  it('Beinamen: mehrere verdiente Beinamen sammeln, frei wechseln und Altstände mit nur beiname bleiben kompatibel', () => {
    const { stand: s0, dracheId } = gestuetMitWerkbank(3);
    // Altstand-Kompatibilität: nur `beiname`, kein `beinamen`
    const altStand = aendereDrache(s0, dracheId, { beiname: 'sturmgaenger' });
    expect(beinamenIdsVon(altStand.drachen[dracheId]!)).toEqual(['sturmgaenger']);
    expect(sichtbareInfo(altStand, dracheId)!.beinamen).toEqual([{ id: 'sturmgaenger', name: 'Sturmgänger' }]);

    // Zweiter Beiname (`waechterfreund`) über gruft-epilog / gruft-kampf-Wahl oder direkt im Abenteuer
    const mitZweitem = aendereDrache(altStand, dracheId, { beinamen: ['sturmgaenger', 'waechterfreund'] });
    expect(beinameVon(mitZweitem.drachen[dracheId]!)).toBe('Sturmgänger');
    expect(pruefeBeinameWahl(mitZweitem, dracheId, 'waechterfreund')).toBeNull();
    expect(pruefeBeinameWahl(mitZweitem, dracheId, 'eilbote')).not.toBeNull();
    expect(() => waehleBeiname(mitZweitem, dracheId, 'eilbote')).toThrow(Spielfehler);

    const gewechselt = waehleBeiname(mitZweitem, dracheId, 'waechterfreund');
    expect(gewechselt.drachen[dracheId]!.beiname).toBe('waechterfreund');
    expect(gewechselt.drachen[dracheId]!.beinamen).toEqual(['sturmgaenger', 'waechterfreund']);
    const info = sichtbareInfo(gewechselt, dracheId)!;
    expect(info.beiname).toBe('der Wächterfreund');
    expect(info.beinameId).toBe('waechterfreund');
    expect(info.beinamen).toEqual([
      { id: 'sturmgaenger', name: 'Sturmgänger' },
      { id: 'waechterfreund', name: 'der Wächterfreund' },
    ]);

    // Verkaufter Drache darf nicht gewechselt werden
    const verkauft = aendereDrache(gewechselt, dracheId, { status: 'verkauft' });
    expect(pruefeBeinameWahl(verkauft, dracheId, 'sturmgaenger')).not.toBeNull();
  });

  it('mitAusklang: horn-windscharte hängt horn-scharte-heimweg auch an abschließende Öffner-Wahl', () => {
    const scharte = AUSFLUG_SZENEN.find((s) => s.id === 'horn-windscharte')!;
    const oeffnerWahl = scharte.wahl[2]!;
    expect(oeffnerWahl.probe).toBeUndefined();
    expect(oeffnerWahl.oeffnetDurch).toBeDefined();
    expect(oeffnerWahl.ergebnis.schliesstAb).toBe(true);
    expect(oeffnerWahl.ergebnis.folge).toBe('horn-scharte-heimweg');
  });

  it('REZEPTE.magnetangel prüft seil als Voraussetzung, ohne das Gestüts-Seil zu verbrauchen', () => {
    expect(REZEPTE.magnetangel.braucht).toEqual(['seil']);
    const { stand: s0 } = gestuetMitWerkbank(4);
    const nurSplitter: Spielstand = {
      ...s0,
      ausfluege: { ...s0.ausfluege, gegenstaende: ['sternsplitter'] },
    };
    expect(pruefeFertigen(nurSplitter, 'magnetangel')).toContain('Seil');

    const mitSeil: Spielstand = {
      ...s0,
      ausfluege: { ...s0.ausfluege, gegenstaende: ['sternsplitter', 'seil'] },
    };
    expect(pruefeFertigen(mitSeil, 'magnetangel')).toBeNull();
    const info = werkbank(mitSeil).rezepte.find((r) => r.id === 'magnetangel')!;
    expect(info.zutaten.find((z) => z.id === 'seil')).toMatchObject({ vorhanden: true, bleibt: true });

    const nach = fertige(mitSeil, 'magnetangel').stand;
    expect(nach.ausfluege.gegenstaende).toContain('magnetangel');
    expect(nach.ausfluege.gegenstaende).toContain('seil');
    expect(nach.ausfluege.gegenstaende).not.toContain('sternsplitter');
  });

  it('bruch-karren verlangt seil nur an den Zieh-Wahlen und schreibt wie brunnen-schreihals und drachenpost futter gut', () => {
    const karren = AUSFLUG_SZENEN.find((s) => s.id === 'bruch-karren')!;
    // Station selbst verlangt kein seil
    expect(karren.voraussetzungen?.some((v) => v.art === 'gegenstand' && v.gegenstand === 'seil')).toBeFalsy();
    // Zieh-Wahlen (0 und 2) verlangen seil, Wahl 1 (Schild abnehmen) nicht
    expect(karren.wahl[0]!.voraussetzungen).toContainEqual({ art: 'gegenstand', gegenstand: 'seil' });
    expect(karren.wahl[1]!.voraussetzungen).toBeUndefined();
    expect(karren.wahl[2]!.voraussetzungen).toContainEqual({ art: 'gegenstand', gegenstand: 'seil' });

    const { stand: s0, dracheId } = gestuetMitWerkbank(5);
    const geldVorher = s0.gestuet.geld;

    const rKarren = waehleImAusflug(inSzene(s0, dracheId, 'bruch-karren'), 1);
    expect(rKarren.stand.gestuet.geld).toBeGreaterThan(geldVorher);
    expect(rKarren.ergebnis.wirkungen.some((w) => w.startsWith('Futter im Wert von'))).toBe(true);

    const rBrunnen = waehleImAusflug(inSzene(s0, dracheId, 'brunnen-schreihals'), 0);
    expect(rBrunnen.stand.gestuet.geld).toBeGreaterThan(geldVorher);

    const rForsthaus = waehleImAusflug(inSzene(s0, dracheId, 'post-forsthaus'), 0);
    expect(rForsthaus.stand.gestuet.geld).toBeGreaterThan(geldVorher);

    const rSennhuette0 = waehleImAusflug(inSzene(s0, dracheId, 'post-sennhuette'), 0);
    expect(rSennhuette0.stand.gestuet.geld).toBeGreaterThan(geldVorher);

    const sennhuette = AUSFLUG_SZENEN.find((s) => s.id === 'post-sennhuette')!;
    expect(sennhuette.wahl[2]!.ergebnis.futter).toBeGreaterThan(0);
  });

  it('Textdetails: Nordklippen-Hinweis in wrack-ebbe, Posttasche in post-hohlweg, keine Jahreszeiten-Signale in nicht-saisonalen Gerüchten', () => {
    const wrack = AUSFLUG_SZENEN.find((s) => s.id === 'wrack-ebbe')!;
    expect(wrack.wahl[0]!.ergebnis.text).toMatch(/Nordklippen/);

    const hohlweg = AUSFLUG_SZENEN.find((s) => s.id === 'post-hohlweg')!;
    for (const w of hohlweg.wahl) {
      expect(w.ergebnis.text).toMatch(/Posttasche/);
    }

    const nichtSaisonal = [
      GERUECHTE.gefallenerStern.text,
      GERUECHTE.meeresleuchten.text,
      GERUECHTE.geroellEi.text,
      ...['stern-geruecht', 'leuchten-geruecht', 'geroell-geruecht', 'geroell-rutsch'].flatMap((id) => {
        const sz = AUSFLUG_SZENEN.find((s) => s.id === id)!;
        return [sz.text, ...sz.wahl.map((w) => w.ergebnis.text)];
      }),
    ].join('\n');
    expect(nichtSaisonal).not.toMatch(/Ernte|Schneeschmelze|Frühlingsweide|warmen Nächten|warmen Abend|Schnee taut/i);
  });
});
