import { describe, expect, it } from 'vitest';
import {
  EINLADUNG_AUFBEWAHREN_WOCHEN, ERGEBNIS_ARCHIV, type Genom, type Spielstand, Spielfehler, archivierteRangliste, bereiteStartVor,
  deserialisiere, genschema, jahreswertung, kalender, kompaktesGenom, leseKompaktesGenom, letzteBegegnung, neuesSpiel, pokale,
  ranglistenZeilen, serialisiere, setzeGenotyp, veranstaltungenInWoche, verpaareDrachen, werteStartAus,
} from '../../src/index.ts';
import { fuegeTierHinzu, leeresGestuet, wochen } from './hilfen.ts';

const FORMAT = 'drachengestuet-spielstand';

/** Ein Stand mit Weibchen (ZW), Männchen (ZZ), Eiern, Händlertieren und einem Allel aus einer Mutation. */
function gemischterStand(): Spielstand {
  let s = wochen(neuesSpiel(21), 14);
  s = verpaareDrachen(s, 'D1', 'D2').stand;
  const d = s.drachen.D1!;
  const genom = setzeGenotyp(d.genom, 'ELEM', ['feuer', 'erde'], 'mutation:D1');
  return { ...s, drachen: { ...s.drachen, D1: { ...d, genom } } };
}

describe('Kompakte Speicherform der Genome (Version 5)', () => {
  it('schreibt Genome als Zeile nach dem Genschema der Hülle und liest sie verlustfrei zurück', () => {
    const s = gemischterStand();
    const text = serialisiere(s);
    const huelle = JSON.parse(text);
    expect(huelle).toMatchObject({ format: FORMAT, version: 5, genschema: genschema() });
    for (const d of Object.values(huelle.stand.drachen) as { genom: unknown }[]) expect(typeof d.genom).toBe('string');
    for (const a of huelle.stand.markt.angebot as { drache: { genom: unknown } }[]) expect(typeof a.drache.genom).toBe('string');
    expect(deserialisiere(text)).toEqual(s);
    // Weibchen tragen das W, die Mutation behält ihre Herkunft.
    const weibchen = Object.values(s.drachen).find((d) => d.genom.gonosomen[0] === 'W')!;
    expect(huelle.stand.drachen[weibchen.id].genom).toContain('|#W|');
    expect(huelle.stand.drachen.D1.genom).toContain('mutation:D1');
  });

  it('spart bei den Genomen gut drei Viertel', () => {
    const s = gemischterStand();
    const ausfuehrlich = Object.values(s.drachen).reduce((n, d) => n + JSON.stringify(d.genom).length, 0);
    const kompakt = Object.values(s.drachen).reduce((n, d) => n + JSON.stringify(kompaktesGenom(d.genom, genschema())).length, 0);
    expect(kompakt).toBeLessThan(ausfuehrlich * 0.25);
  });

  it('liest nach dem Schema der Hülle, nicht nach der heutigen Reihenfolge der Loci', () => {
    const s = gemischterStand();
    // Ein Stand, geschrieben mit umgekehrter Locus-Reihenfolge (z. B. ein älterer Katalog mit anderen Positionen).
    const schema = { autosomen: genschema().autosomen.map((l) => [...l].reverse()), z: [...genschema().z].reverse() };
    const stand = {
      ...s,
      drachen: Object.fromEntries(Object.entries(s.drachen).map(([id, d]) => [id, { ...d, genom: kompaktesGenom(d.genom, schema) }])),
      markt: { ...s.markt, angebot: s.markt.angebot.map((a) => ({ ...a, drache: { ...a.drache, genom: kompaktesGenom(a.drache.genom, schema) } })) },
      eier: Object.fromEntries(Object.entries(s.eier).map(([id, e]) => [id, { ...e, genom: kompaktesGenom(e.genom, schema) }])),
    };
    expect(deserialisiere(JSON.stringify({ format: FORMAT, version: 5, genschema: schema, stand }))).toEqual(s);
  });

  it('lässt Genome, die nicht zum Schema passen, ausführlich stehen', () => {
    const g = neuesSpiel(2).drachen.D1!.genom;
    const schema = genschema();
    const fremd: Genom = { ...g, autosomen: g.autosomen.slice(1) };
    expect(kompaktesGenom(fremd, schema)).toBeNull();
    const mitTrenner = setzeGenotyp(g, 'ELEM', ['feuer', 'feuer'], 'Zucht|alt');
    expect(kompaktesGenom(mitTrenner, schema)).toBeNull();
    expect(leseKompaktesGenom(kompaktesGenom(g, schema)!, schema)).toEqual(g);
  });

  it('lädt Spielstände der Version 4 mit ausführlichen Genomen', () => {
    const s = gemischterStand();
    const alt = JSON.stringify({ format: FORMAT, version: 4, stand: { ...s, version: 4 } });
    expect(deserialisiere(alt)).toEqual(s);
  });

  it('meldet beschädigte kompakte Genome als ungültigen Spielstand', () => {
    const s = neuesSpiel(3);
    const huelle = JSON.parse(serialisiere(s));
    const zeile: string = huelle.stand.drachen.D1.genom;
    for (const kaputt of [zeile.split('|').slice(0, -1).join('|'), zeile.replace(/ [^ |]+\|/, '|'), zeile.replace(/^[^|]*/, '')]) {
      const h = { ...huelle, stand: { ...huelle.stand, drachen: { ...huelle.stand.drachen, D1: { ...huelle.stand.drachen.D1, genom: kaputt } } } };
      expect(() => deserialisiere(JSON.stringify(h))).toThrow(Spielfehler);
    }
    const ohneSchema = { ...huelle, genschema: undefined };
    expect(() => deserialisiere(JSON.stringify(ohneSchema))).toThrow(/Genschema/);
  });
});

// ---------------------------------------------------------------- Archiv

/** Gestüt mit drei Wyvern in einer Festtagswoche mit Dorfrennen; zwei starten (selbst und Personal). */
function festtagMitZweiStarts(seed: number): { stand: Spielstand; festtagWoche: number } {
  let woche = 0;
  while (!veranstaltungenInWoche(woche).some((v) => v.disziplin === 'rennen' && v.liga === 'dorf')) woche++;
  const v = veranstaltungenInWoche(woche).find((x) => x.disziplin === 'rennen' && x.liga === 'dorf')!;
  let s: Spielstand = { ...leeresGestuet(seed), woche };
  const ids: string[] = [];
  for (let i = 0; i < 3; i++) {
    const r = fuegeTierHinzu(s, { art: 'wyvern', geschlecht: 'maennlich' });
    s = r.stand;
    ids.push(r.id);
  }
  const a = bereiteStartVor(s, v.id, ids[0]!);
  s = werteStartAus(a.stand, a.vorbereitung.start.id, 0.5).stand;
  const b = bereiteStartVor(s, v.id, ids[1]!, { fuehrung: 'personal' });
  s = werteStartAus(b.stand, b.vorbereitung.start.id, 'coach').stand;
  return { stand: s, festtagWoche: woche };
}

describe('Archiv der Ergebnisse und alter Einladungen', () => {
  it('kürzt Ranglisten nach einem Spieljahr auf Podest und eigene Drachen; Platz, Pokale, Wertung und Begegnungen bleiben', () => {
    const { stand, festtagWoche } = festtagMitZweiStarts(4);
    const vorher = stand.wettbewerb.ergebnisse;
    expect(vorher).toHaveLength(2);
    expect(vorher[1]!.rangliste).toHaveLength(vorher[1]!.teilnehmer);

    const fastEinJahr = wochen(stand, ERGEBNIS_ARCHIV.nachWochen - 1);
    expect(fastEinJahr.wettbewerb.ergebnisse.map((e) => e.rangliste)).toEqual(vorher.map((e) => e.rangliste));
    const spaeter = wochen(fastEinJahr, 1);
    expect(spaeter.woche - festtagWoche).toBe(ERGEBNIS_ARCHIV.nachWochen);
    const nachher = spaeter.wettbewerb.ergebnisse;

    nachher.forEach((e, i) => {
      const v = vorher[i]!;
      // Alles außer der Rangliste bleibt, wie es war.
      expect({ ...e, rangliste: [] }).toEqual({ ...v, rangliste: [] });
      const erwartet = v.rangliste.map((x, k) => ({ ...x, platz: k + 1 })).filter((x) => x.platz <= ERGEBNIS_ARCHIV.podest || x.eigen);
      expect(e.rangliste).toEqual(erwartet);
      expect(e.rangliste.length).toBeLessThan(v.rangliste.length);
      // Anzeige: die Plätze aus der vollständigen Liste, Lücken wo Plätze fehlen.
      const anzeige = ranglistenZeilen(e);
      expect(anzeige.gekuerzt).toBe(true);
      expect(anzeige.zeilen.map((z) => z.platz)).toEqual(erwartet.map((x) => x.platz));
      const eigen = anzeige.zeilen.find((z) => z.eintrag.drachenId === e.drachenId)!;
      expect(eigen.platz).toBe(e.platz);
      expect(anzeige.lueckeDanach).toBe(erwartet.at(-1)!.platz < e.teilnehmer);
    });
    // Nicht archivierte Ranglisten: Platz = Stelle in der Liste, keine Lücken.
    expect(ranglistenZeilen(vorher[1]!)).toMatchObject({ gekuerzt: false, lueckeDanach: false });
    expect(ranglistenZeilen(vorher[1]!).zeilen.map((z) => z.platz)).toEqual(vorher[1]!.rangliste.map((_, k) => k + 1));

    const jahr = kalender(festtagWoche).jahr;
    expect(pokale(spaeter)).toEqual(pokale({ ...spaeter, wettbewerb: { ...spaeter.wettbewerb, ergebnisse: vorher } }));
    expect(jahreswertung(spaeter, jahr)).toEqual(jahreswertung({ ...spaeter, wettbewerb: { ...spaeter.wettbewerb, ergebnisse: vorher } }, jahr));
    expect(spaeter.wettbewerb.begegnungen).toEqual(stand.wettbewerb.begegnungen);
    const rivale = Object.values(stand.wettbewerb.begegnungen)[0]!;
    expect(letzteBegegnung(spaeter, rivale.gestuet, rivale.liga, rivale.disziplin)).toEqual(rivale);

    // Wiederholt archivieren ändert nichts mehr; Speichern und Laden ebenso nicht.
    expect(wochen(spaeter, 1).wettbewerb.ergebnisse).toEqual(nachher);
    expect(archivierteRangliste(nachher[0]!.rangliste)).toBe(nachher[0]!.rangliste);
    expect(deserialisiere(serialisiere(spaeter))).toEqual(spaeter);
  });

  it('archiviert beim Laden eines Version-4-Stands und entfernt alte Einladungen', () => {
    const { stand } = festtagMitZweiStarts(5);
    const spaeter = wochen(stand, ERGEBNIS_ARCHIV.nachWochen + 2);
    // So hätte der Stand in Version 4 ausgesehen: vollständige Ranglisten, alte Einladung noch im Stapel.
    const alteEinladung = { id: 'B1-1', woche: 1, gelesen: false, art: 'einladung' as const, absender: 'Festkomitee', betreff: 'Einladung', text: '…' };
    const v4 = { ...spaeter, version: 4, post: [alteEinladung, ...spaeter.post], wettbewerb: { ...spaeter.wettbewerb, ergebnisse: stand.wettbewerb.ergebnisse } };
    const geladen = deserialisiere(JSON.stringify({ format: FORMAT, version: 4, stand: v4 }));
    expect(geladen).toEqual(spaeter);
  });

  it('entfernt Einladungen, die ein Spieljahr alt sind, im Wochenablauf; andere Briefe bleiben', () => {
    const s = wochen(neuesSpiel(6), 40);
    const einladungen = s.post.filter((b) => b.art === 'einladung');
    expect(einladungen.length).toBeGreaterThan(0);
    for (const b of einladungen) expect(s.woche - b.woche).toBeLessThan(EINLADUNG_AUFBEWAHREN_WOCHEN);
    expect(s.post.some((b) => b.art !== 'einladung' && s.woche - b.woche >= EINLADUNG_AUFBEWAHREN_WOCHEN)).toBe(true);
  });
});
