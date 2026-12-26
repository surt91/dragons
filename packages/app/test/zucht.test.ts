import { describe, expect, it } from 'vitest';
import {
  type Artanteile, type Halt, type LinienEintrag, ZUCHTBUCH, bruthausInfo, deckkatalog, eigeneDrachen, eiInfo, festtagInWoche,
  freieBoxen, freieZuchtbuchPlaetze, genotyp, haltInfo, kinderstubeInfo, lebensphase, merkmalsspur, neuesSpiel, pruefeVerpaarung, schlupfbriefInfo, stallDrachen, standardArtVon,
  veranstaltung, verpaarungsvorschau, zuchtbuch,
} from '@drachen/kern';
import { DEMOS, istDemo } from '../src/lib/demo.ts';
import { fensterAusText } from '../src/lib/fenster.ts';
import { haltZiel } from '../src/lib/halte.ts';
import { ladeIndex, ladeVorbereitetenStand, leseIndex } from '../src/lib/spielstaende.ts';
import {
  anlagenText, aussichtZeilen, beziehung, ersatzVorschlag, gelegeVon, inzuchtStufe, nachGeneration, ortText, partnerListe, schaleText, spurEndeText,
} from '../src/lib/zucht.ts';
import { szeneFuer } from '../src/raeume/index.ts';

// Die Vorführstände sind teuer (bis zu zwei Spieljahre) – einmal bauen.
const zucht = DEMOS.zucht().stand;
const erwachsen = DEMOS.erwachsen().stand;

/** Spielstand für die Kurzformen der Fenster-Adressen. */
const stand0 = neuesSpiel(1);

describe('Vorführstände der Zucht', () => {
  it('„zucht“: Zuchtbuch mit Einträgen und Rückdeckern, Halter-Tiere, frischer Schlupfbrief, Gelege in der Eierkiste', () => {
    expect(istDemo('zucht') && istDemo('erwachsen')).toBe(true);
    const linie = zuchtbuch(zucht);
    expect(linie.filter((e) => e.eingetragen).length).toBeGreaterThanOrEqual(3);
    expect(linie.some((e) => e.rueckdecker)).toBe(true);
    expect(linie.filter((e) => e.ort === 'halter').length).toBeGreaterThanOrEqual(4);
    expect(Math.max(...linie.map((e) => e.generation))).toBeGreaterThanOrEqual(2);
    const brief = zucht.post.find((b) => b.art === 'schlupfbrief' && !b.gelesen && b.drachenId);
    expect(brief).toBeDefined();
    const info = schlupfbriefInfo(zucht, brief!.id);
    expect(info.drache?.lebt && !info.drache.eingetragen).toBe(true);
    const gelagert = bruthausInfo(zucht).eier.filter((e) => e.zustand === 'gelagert');
    expect(gelagert.length).toBeGreaterThanOrEqual(2);
    expect(gelegeVon(zucht, gelagert[0]!.id).length).toBeGreaterThanOrEqual(2);
    expect(deckkatalog(zucht).length).toBeGreaterThanOrEqual(3);
    // alle acht Geräte: das Ei zeigt Gene, Potenzial und Erbkrankheiten
    const ei = eiInfo(zucht, gelagert[0]!.id);
    expect(ei.schierlampe).not.toBeNull();
    expect(ei.potenzial).not.toBeNull();
    expect(ei.erbkrankheiten).not.toBeNull();
    expect(new Set(ei.gene.map((g) => g.geraet))).toEqual(
      new Set(['pigmentprisma', 'musterlinse', 'skelettspiegel', 'elementarResonator', 'gemuetspendel']),
    );
  });

  it('„erwachsen“: das Jungtier der Kinderstube ist erwachsen, die Entscheidung steht an', () => {
    const t = kinderstubeInfo(erwachsen).tiere;
    expect(t.length).toBe(1);
    expect(t[0]!.entscheidungFaellig).toBe(true);
    const h = haltInfo(erwachsen).halte.find((x) => x.art === 'kinderstube');
    if (h) expect(haltZiel(erwachsen, h).fenster).toEqual({ art: 'kinderstube', drachenId: t[0]!.drachenId });
  });
});

describe('Merkmalsspur', () => {
  it('im Vorführstand: jede Station ist Elternteil der vorigen, jede Spur hat ein Ende in Worten', () => {
    const enden = new Set<string>();
    let schritte = 0;
    for (const e of zuchtbuch(zucht)) {
      for (const [locus, g] of Object.entries(e.gene)) {
        const spuren = merkmalsspur(zucht, e.id, locus);
        if (g.sicherheit < 1) {
          expect(spuren).toBeNull();
          continue;
        }
        expect(spuren!.map((x) => x.allel).sort()).toEqual([...g.allele].sort());
        for (const x of spuren!) {
          expect(x.stationen[0]!.id).toBe(e.id);
          x.stationen.slice(1).forEach((st, i) => {
            const kind = zucht.drachen[x.stationen[i]!.id]!;
            expect([kind.mutter, kind.vater]).toContain(st.id);
            schritte++;
          });
          enden.add(spurEndeText(zucht, x));
        }
      }
    }
    expect(schritte).toBeGreaterThan(0);
    expect(enden).toContain('Gründer');
  });
});

describe('Prognose in Worten', () => {
  it('nennt nur, was vorkommt, und bei Z-gebundenen Genen Söhne und Töchter getrennt', () => {
    expect(aussichtZeilen({ art: 'alle', doppelt: 0.25, einfach: 0.5, ohne: 0.25 })).toEqual(['doppelt 25 % · einfach 50 % · gar nicht 25 %']);
    expect(aussichtZeilen({ art: 'alle', doppelt: 0, einfach: 0, ohne: 1 })).toEqual(['gar nicht 100 %']);
    expect(aussichtZeilen({ art: 'nachGeschlecht', soehne: { doppelt: 0.5, einfach: 0.5, ohne: 0 }, toechter: { voll: 0.5, ohne: 0.5 } }))
      .toEqual(['Söhne: doppelt 50 % · einfach 50 %', 'Töchter: einfach 50 %, wirkt voll · gar nicht 50 %']);
  });

  it('fasst Mengengene nach Eltern zusammen', () => {
    expect(anlagenText({ mutter: ['scheu', 'mutig'], vater: ['vorsichtig'], mutterNurSoehne: false })).toBe('von der Mutter scheu oder mutig · vom Vater vorsichtig');
    expect(anlagenText({ mutter: ['träge'], vater: ['bequem'], mutterNurSoehne: true })).toBe('von der Mutter träge, nur an Söhne · vom Vater bequem');
  });
});

describe('Gelege und Schale', () => {
  it('ein Gelege: gleiche Eltern, gleiche Legewoche; fremde Eier gehören nicht dazu', () => {
    const eier = bruthausInfo(zucht).eier;
    const g = gelegeVon(zucht, eier[0]!.id);
    expect(g.every((e) => e.mutter.id === g[0]!.mutter.id && e.vater.id === g[0]!.vater.id && e.gelegt === g[0]!.gelegt)).toBe(true);
    expect(gelegeVon(zucht, 'D999999')).toEqual([]);
  });

  it('die Schale in Worten (ohne Gerät lesbar)', () => {
    const s = neuesSpiel(4711);
    const ei = Object.values(s.eier)[0]!;
    const text = schaleText(eiInfo(s, ei.id).aussehen);
    expect(text.split(', ').length).toBeGreaterThanOrEqual(3);
    expect(schaleText({ schale: { h: 40, s: 0.05, l: 0.95 }, zeichnung: { h: 0, s: 0, l: 0 }, muster: 'glatt', kontrast: 0, groesse: 40, form: 0.7, glanz: 0, seed: 1 }))
      .toBe('fast weiß, glatt, ohne Zeichnung, eiförmig');
  });
});

describe('Partner und Linie', () => {
  it('Partner: eigene Männchen, Rückdecker und Deckrüden – je mit Aussehen und Gebühr', () => {
    const p = partnerListe(zucht);
    expect(new Set(p.map((x) => x.art))).toEqual(new Set(['eigen', 'rueckdeckung', 'deckrued']));
    expect(p.every((x) => x.aussehen && x.name.length > 0)).toBe(true);
    expect(p.filter((x) => x.art === 'deckrued').every((x) => x.gebuehr >= 80)).toBe(true);
    const stute = stallDrachen(zucht).find((d) => d.geschlecht === 'weiblich')!;
    for (const x of p) expect(() => verpaarungsvorschau(zucht, stute.id, x.id)).not.toThrow();
    // mit einem Deckrüden geht eine Verpaarung (Gründerin ohne Legepause), Grund sonst in Worten
    for (const x of p.filter((y) => y.art === 'deckrued')) {
      const g = pruefeVerpaarung(zucht, stute.id, x.id);
      expect(g === null || g.length > 5).toBe(true);
    }
  });

  it('Verwandtschaft in Worten', () => {
    const e = (id: string, g: 'weiblich' | 'maennlich', m: string | null, v: string | null) =>
      ({ id, geschlecht: g, eltern: { mutter: m ? { id: m, name: m } : null, vater: v ? { id: v, name: v } : null } }) as Pick<LinienEintrag, 'id' | 'eltern' | 'geschlecht'>;
    const linie = [
      e('M', 'weiblich', null, null), e('V', 'maennlich', null, null), e('X', 'maennlich', null, null),
      e('A', 'weiblich', 'M', 'V'), e('B', 'maennlich', 'M', 'V'), e('C', 'weiblich', 'M', 'X'), e('K', 'maennlich', 'A', 'X'),
    ];
    expect(beziehung(linie, 'A', 'M')).toBe('Mutter');
    expect(beziehung(linie, 'M', 'B')).toBe('Sohn');
    expect(beziehung(linie, 'A', 'B')).toBe('Vollbruder');
    expect(beziehung(linie, 'A', 'C')).toBe('Halbschwester');
    expect(beziehung(linie, 'K', 'M')).toBe('Großmutter');
    expect(beziehung(linie, 'V', 'K')).toBe('Enkel');
    expect(beziehung(linie, 'K', 'B')).toBe('Onkel');
    expect(beziehung(linie, 'M', 'X')).toBeNull();
  });

  it('Inzucht in Worten, Orte mit Zeichen, Generationen geordnet', () => {
    expect(inzuchtStufe(0).stufe).toBe('keine');
    expect(inzuchtStufe(0.03).stufe).toBe('gering');
    expect(inzuchtStufe(0.125).stufe).toBe('hoch');
    expect(inzuchtStufe(0.25).text).toBe('sehr hoch');
    const linie = zuchtbuch(zucht);
    const halter = linie.find((x) => x.ort === 'halter')!;
    expect(ortText(halter).text).toContain(halter.halter!.name);
    const gen = nachGeneration(linie).map(([g]) => g);
    expect(gen).toEqual([...gen].sort((a, b) => a - b));
  });

  it('volles Zuchtbuch: der Vorschlag ist ein eingetragenes Tier, lieber kein Rückdecker', () => {
    const linie = zuchtbuch(zucht);
    const kandidaten = linie.filter((x) => x.ort === 'halter' && !x.eingetragen).map((x) => x.id);
    const fuellung = [...zucht.zucht.zuchtbuch, ...kandidaten].slice(0, ZUCHTBUCH.plaetze);
    const voll = { ...zucht, zucht: { ...zucht.zucht, zuchtbuch: fuellung } };
    if (freieZuchtbuchPlaetze(voll) > 0) return; // zu wenige Halter-Tiere im Vorführstand
    const v = ersatzVorschlag(voll);
    expect(voll.zucht.zuchtbuch).toContain(v);
    const l = zuchtbuch(voll);
    if (l.some((x) => x.eingetragen && !x.rueckdecker)) expect(l.find((x) => x.id === v)!.rueckdecker).toBe(false);
  });
});

describe('Räume der Zucht', () => {
  it('Bruthaus: das Jungtier der Kinderstube steht im Raum und öffnet die Entscheidung', () => {
    const sz = szeneFuer('bruthaus', erwachsen);
    const t = kinderstubeInfo(erwachsen).tiere[0]!;
    const o = sz.objekte.find((x) => x.art === 'drache' && x.drachenId === t.drachenId);
    expect(o?.anker).toBe('kinderstube-1');
    expect(o?.hotspot?.aktion).toEqual({ art: 'fenster', fenster: { art: 'kinderstube', drachenId: t.drachenId } });
    expect(o?.hotspot?.text).toContain('Entscheidung');
  });

  it('„jungtiere“: Brutgewölbe mit zwei Jungtieren in der Kinderstube – zwei Anker, beide anklickbar', () => {
    expect(istDemo('jungtiere')).toBe(true);
    const s = DEMOS.jungtiere().stand;
    expect(s.gebaeude.bruthaus).toBe(3);
    const tiere = kinderstubeInfo(s).tiere;
    expect(tiere).toHaveLength(2);
    const sz = szeneFuer('bruthaus', s);
    const objekte = tiere.map((t) => sz.objekte.find((x) => x.art === 'drache' && x.drachenId === t.drachenId));
    expect(objekte.map((o) => o?.anker)).toEqual(['kinderstube-1', 'kinderstube-2']);
    const [a, b] = objekte;
    expect(Math.hypot(a!.x - b!.x, a!.y - b!.y)).toBeGreaterThan(60);
    tiere.forEach((t, i) => {
      expect(objekte[i]?.hotspot?.aktion).toEqual({ art: 'fenster', fenster: { art: 'kinderstube', drachenId: t.drachenId } });
      expect(objekte[i]?.hotspot?.text).toContain('Kinderstube');
    });
    const schild = sz.schilder.find((x) => x.id === 'kinderstube');
    expect(schild?.hotspot?.text).toMatch(/2 von 2 Plätzen/);
  });

  it('„lindwurm“: Lindwurm im Stall und beim Händler, Kriechwyvern in der Kinderstube, Lindwurm-Ei, Festtag mit Bodenrennen', () => {
    expect(istDemo('lindwurm')).toBe(true);
    const s = DEMOS.lindwurm().stand;
    const art = (a: Artanteile) => standardArtVon(a);
    expect(stallDrachen(s).some((d) => art(d.artanteile) === 'lindwurm')).toBe(true);
    expect(s.markt.angebot.some((a) => art(a.drache.artanteile) === 'lindwurm')).toBe(true);
    const kriech = eigeneDrachen(s).filter((d) => d.artanteile.wyvern && d.artanteile.lindwurm);
    expect(kriech.length).toBeGreaterThan(0);
    expect(kriech.every((d) => genotyp(d.genom, 'WING').slice().sort().join('') === 'Ww')).toBe(true);
    expect(Object.values(s.eier).some((e) => art(e.artanteile) === 'lindwurm')).toBe(true);
    expect(festtagInWoche(s.woche)).not.toBeNull();
    // Bodenrennen: am letzten Festtag am Boden gelaufen, heute selbst geführt genannt (Minispiel wartet)
    const lw = stallDrachen(s).find((d) => art(d.artanteile) === 'lindwurm')!;
    const gelaufen = s.wettbewerb.ergebnisse.filter((e) => e.drachenId === lw.id);
    expect(gelaufen.some((e) => veranstaltung(e.veranstaltungId).rennklasse === 'boden')).toBe(true);
    const offen = s.wettbewerb.offeneStarts.find((x) => x.drachenId === lw.id);
    expect(offen?.fuehrung).toBe('selbst');
    expect(veranstaltung(offen!.veranstaltungId).rennklasse).toBe('boden');
    // Händlerhof: Der Lindwurm steht vorn auf dem ersten Platz
    const hof = szeneFuer('haendlerhof', s);
    const vorn = hof.objekte.find((o) => o.anker === 'platz-1');
    expect(art(s.markt.angebot.find((a) => vorn?.id === `angebot-${a.id}`)!.drache.artanteile)).toBe('lindwurm');
  });

  it('„himmelsdrache“: erwachsene Stute im Stall, Jungtier, Ei, Himmelsdrache beim Händler, genannt fürs Flugrennen', () => {
    expect(istDemo('himmelsdrache')).toBe(true);
    const s = DEMOS.himmelsdrache().stand;
    const art = (a: Artanteile) => standardArtVon(a);
    const hd = eigeneDrachen(s).filter((d) => art(d.artanteile) === 'himmelsdrache');
    expect(hd.some((d) => lebensphase(d, s.woche) === 'adult' && d.geschlecht === 'weiblich')).toBe(true);
    expect(hd.some((d) => lebensphase(d, s.woche) !== 'adult')).toBe(true);
    expect(Object.values(s.eier).some((e) => art(e.artanteile) === 'himmelsdrache')).toBe(true);
    expect(s.markt.angebot.some((a) => art(a.drache.artanteile) === 'himmelsdrache')).toBe(true);
    expect(freieBoxen(s)).toBeGreaterThan(0);
    const offen = s.wettbewerb.offeneStarts.find((x) => hd.some((d) => d.id === x.drachenId));
    expect(offen?.fuehrung).toBe('selbst');
    expect(veranstaltung(offen!.veranstaltungId).rennklasse).toBe('flug');
  });

  it('Kontor: das Zuchtbuch liegt auf dem Schreibtisch; Stadt: das Verbandshaus öffnet das Gespräch', () => {
    const k = szeneFuer('kontor', zucht);
    expect(k.objekte.find((o) => o.id === 'zuchtbuch')?.hotspot?.aktion).toEqual({ art: 'fenster', fenster: { art: 'zuchtbuch' } });
    const st = szeneFuer('stadt', zucht);
    expect(st.flaechen.find((f) => f.id === 'verbandshaus')?.hotspot?.aktion).toEqual({ art: 'fenster', fenster: { art: 'verbandshaus' } });
    const l = szeneFuer('labor', zucht);
    expect(l.flaechen.find((f) => f.id === 'regal')?.hotspot?.aktion).toEqual({ art: 'fenster', fenster: { art: 'zuchtbuch' } });
  });

  it('Halte: Farbschlag führt zur Anmeldung, Schlupfbrief zum Brief', () => {
    const basis: Omit<Halt, 'art' | 'ort'> = { text: '', schluessel: 'x', entscheidung: true, dringend: false };
    expect(haltZiel(zucht, { ...basis, art: 'farbschlag', ort: 'verbandshaus' }).fenster).toEqual({ art: 'farbschlag' });
    expect(haltZiel(zucht, { ...basis, art: 'brief', ort: 'post', briefId: 'B1-1' }).fenster).toEqual({ art: 'brief', briefId: 'B1-1' });
  });
});

describe('Fenster-Kurztexte der Zucht', () => {
  it('Zuchtbuch (auch unter dem alten Namen „stammbaum“), Deckkatalog, Farbschlag, Verbandshaus, Spielstände', () => {
    expect(fensterAusText('zuchtbuch', stand0)).toEqual({ art: 'zuchtbuch' });
    expect(fensterAusText('zuchtbuch:D7', stand0)).toEqual({ art: 'zuchtbuch', drachenId: 'D7' });
    expect(fensterAusText('zuchtbuch:eingetragen', stand0)).toEqual({ art: 'zuchtbuch', reiter: 'eingetragen' });
    expect(fensterAusText('zuchtbuch:D7:eingetragen', stand0)).toEqual({ art: 'zuchtbuch', drachenId: 'D7', reiter: 'eingetragen' });
    expect(fensterAusText('zuchtbuch:D7:HUE', stand0)).toEqual({ art: 'zuchtbuch', drachenId: 'D7', merkmal: 'HUE' });
    expect(fensterAusText('stammbaum:D3', stand0)).toEqual({ art: 'zuchtbuch', drachenId: 'D3' });
    expect(fensterAusText('deckkatalog:D1', stand0)).toEqual({ art: 'deckkatalog', mutter: 'D1' });
    expect(fensterAusText('farbschlag:wyvern', stand0)).toEqual({ art: 'farbschlag', artId: 'wyvern' });
    expect(fensterAusText('verbandshaus', stand0)).toEqual({ art: 'verbandshaus' });
    expect(fensterAusText('spielstaende', stand0)).toEqual({ art: 'spielstaende' });
    expect(fensterAusText('kinderstube:D5', stand0)).toEqual({ art: 'kinderstube', drachenId: 'D5' });
  });
});

describe('Vorbereitete Spielstände', () => {
  const antwort = (status: number, text: string) => Promise.resolve({ ok: status < 400, status, text: () => Promise.resolve(text), headers: new Headers() });

  it('Index: Liste oder Objekt, unbrauchbare und gefährliche Einträge fallen heraus', () => {
    expect(leseIndex([{ datei: 'jahr-3.json', titel: 'Jahr 3', beschreibung: 'Erste Briefe.', jahr: 3, jahreszeit: 'Frühling', woche: 1 }]))
      .toEqual([{ datei: 'jahr-3.json', titel: 'Jahr 3', beschreibung: 'Erste Briefe.', jahr: 3, jahreszeit: 'Frühling', woche: 1 }]);
    expect(leseIndex({ staende: [{ datei: 'a.json' }] })[0]).toMatchObject({ datei: 'a.json', titel: 'a', beschreibung: '', jahr: null });
    expect(leseIndex([{ datei: '../geheim.json', titel: 'x' }, { datei: 'index.json' }, { titel: 'ohne Datei' }, 7, null, { datei: 'a.json' }, { datei: 'a.json' }]))
      .toHaveLength(1);
    expect(leseIndex('kaputt')).toEqual([]);
    expect(leseIndex(null)).toEqual([]);
  });

  it('fehlendes Verzeichnis, HTML statt JSON und leerer Index ergeben „keine Stände“', async () => {
    expect((await ladeIndex(() => antwort(404, ''))).art).toBe('keine');
    expect((await ladeIndex(() => antwort(200, '<!doctype html><html></html>'))).art).toBe('keine');
    expect((await ladeIndex(() => antwort(200, '[]'))).art).toBe('keine');
    expect((await ladeIndex(() => Promise.reject(new Error('offline')))).art).toBe('keine');
    const r = await ladeIndex(() => antwort(200, JSON.stringify([{ datei: 'x.json', titel: 'X' }])));
    expect(r.art === 'liste' && r.staende[0]!.titel).toBe('X');
  });

  it('einen Stand laden: nur einfache Dateinamen, Fehler in Worten', async () => {
    await expect(ladeVorbereitetenStand('../x.json', () => antwort(200, '{}'))).rejects.toThrow('Ungültiger Dateiname');
    await expect(ladeVorbereitetenStand('x.json', () => antwort(404, ''))).rejects.toThrow('fehlt');
    expect(await ladeVorbereitetenStand('x.json', () => antwort(200, '{"version":4}'))).toBe('{"version":4}');
  });
});
