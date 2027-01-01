/**
 * Rivalen mit Gesichtern (ADR 0027): Aushängeschilder sind abgeleitet und stabil, folgen ohne Lücke aufeinander, stehen
 * im Gegnerfeld, ohne es zu ändern; die Bilanz folgt aus den Ergebnissen; Briefe bleiben in ihren Grenzen.
 */
import { describe, expect, it } from 'vitest';
import {
  archiviereErgebnisse,
  gestuetVerweis,
  AUSHAENGESCHILD, BEGEGNUNGS_ANLAESSE, LAUFBAHN, LIGA_REIHENFOLGE, POST_MAX, RIVALEN, RIVALEN_ANLASS, RIVALEN_BRIEFE, RIVALEN_IDS,
  RIVALEN_MIT_GESICHT, RIVALEN_POST, RIVALEN_VORSTELLUNG, type Brief, type RivaleDef, type RivaleId, type Spielstand, type StartErgebnis, ZUECHTER, aushaengeschild, aushaengeschildFuer,
  aushaengeschildGeneration, aushaengeschilderImFeld, bereiteStartVor, deckkatalog, eigeneDrachen, ersteBegegnung,
  feldBesetzung, festtagInWoche, festtageImJahr, fruehereAushaengeschilder, gegnerfeld, kalender, merkeRivalenBegegnungen,
  mitAushaengeschildern, naechsteWoche, neuesSpiel, pruefeStart, pruefeVerpaarung, rivaleBegegnet, rivalenBilanz,
  rivalenKarte, rivalenPost, rivalenUebersicht, rivalenVorstellung, stallDrachen, verpaareDrachen, weiter, werteStartAus, ausdruecken,
} from '../../src/index.ts';
import { fuelleText } from '../../src/spiel/grundlagen.ts';
import { schreibeBrief } from '../../src/spiel/post.ts';
import { rivalenKandidaten } from '../../src/spiel/wettbewerb.ts';
import { spiele } from '../../werkzeuge/spieler.ts';
import { mitVorhaben, OHNE_GRAD } from './hilfen.ts';

const SEEDS = [1, 2, 3, 7, 42];

/** Kennung eines Rivalen-Gestüts im Feld (`null` bei Gastgestüten). */
const kennung = (def: RivaleDef): RivaleId | null => RIVALEN.find((r) => r === def)?.id ?? null;
/** Die Kennung, wenn der Rivale einen Züchter hat, sonst `null`. */
const mitGesicht = (id: RivaleId | null | undefined): RivaleId | null => (id && ZUECHTER[id] ? id : null);
const JAHRE = 24;

describe('Züchter und Tabellen', () => {
  it('fünf der acht Rivalen-Gestüte haben einen Züchter, jeder mit eigenem Charakterzug und allen Briefen', () => {
    expect(RIVALEN.map((r) => r.id)).toEqual([...RIVALEN_IDS]);
    expect(RIVALEN_MIT_GESICHT).toHaveLength(5);
    const zuege = RIVALEN_MIT_GESICHT.map((id) => ZUECHTER[id]!.zug);
    expect(new Set(zuege).size).toBe(5);
    expect(Object.keys(RIVALEN_BRIEFE).sort()).toEqual([...zuege].sort());
    for (const id of RIVALEN_MIT_GESICHT) {
      const z = ZUECHTER[id]!;
      expect(z.namen.length).toBeGreaterThanOrEqual(AUSHAENGESCHILD.jahre);
      expect(new Set(z.namen).size).toBe(z.namen.length);
      expect(z.beschreibung.split(/(?<=\.)\s/).length).toBeGreaterThanOrEqual(2);
    }
  });

  it('alle Briefvorlagen und Vorstellungs-Szenen lassen sich füllen: keine offenen Platzhalter, kurz', () => {
    const werte = {
      vorgaenger: 'Altstern', unser: 'Funke', gestuet: 'Aschenhorst', dieVeranstaltung: 'die Dorfschau',
      imWettbewerb: 'in der Dorfschau', beimFest: 'beim Frühlingsfest', liga: 'Dorfliga', gegner: 'Rotwind',
      drache: 'Wolkenkind', partner: 'Windsang',
    };
    for (const vorlagen of Object.values(RIVALEN_BRIEFE)) {
      for (const v of Object.values(vorlagen).flat()) {
        for (const geschlecht of ['weiblich', 'maennlich'] as const) {
          const t = fuelleText(`${v.betreff} ${v.text}`, { rufname: 'Morgenglanz', geschlecht }, werte);
          expect(t, t).not.toMatch(/[{}()]/);
          expect(t.split(/\s+/).length, t).toBeLessThanOrEqual(55);
        }
      }
    }
    for (const anlaesse of Object.values(RIVALEN_VORSTELLUNG)) {
      for (const anlass of BEGEGNUNGS_ANLAESSE) {
        const v = anlaesse[anlass];
        const t = fuelleText(`${v.titel} ${v.text}`, null, werte);
        expect(t, t).not.toMatch(/[{}]/);
        expect(v.text.split('\n\n').length).toBeGreaterThanOrEqual(2);
      }
    }
  });
});

describe('Aushängeschilder (abgeleitet aus Weltsamen, Gestüt und Jahr)', () => {
  it('sind stabil und deterministisch, je Weltsamen verschieden', () => {
    for (const id of RIVALEN_MIT_GESICHT) {
      const a = aushaengeschild(5, id, 3)!;
      const b = aushaengeschild(5, id, 3)!;
      expect(JSON.stringify(b)).toBe(JSON.stringify(a));
      // auch eine neu berechnete Generation (ohne Zwischenspeicher-Treffer) ist dieselbe
      expect(JSON.stringify(aushaengeschildGeneration(5, id, a.schild.generation)!.drache.genom))
        .toBe(JSON.stringify(a.schild.drache.genom));
    }
    const genome = new Set(SEEDS.map((s) => JSON.stringify(aushaengeschild(s, 'ammerland', 2)!.schild.drache.genom)));
    expect(genome.size).toBe(SEEDS.length);
    expect(aushaengeschild(1, 'nebelmoor', 1)).toBeNull();
  });

  it('jedes Jahr genau eines; Nachfolge ohne Lücke und ohne Doppelung, Laufbahn jung – Höhe – Abschied', () => {
    for (const seed of SEEDS) {
      for (const id of RIVALEN_MIT_GESICHT) {
        const z = ZUECHTER[id]!;
        let vorher = aushaengeschild(seed, id, 1)!;
        const namen = new Set<string>([vorher.schild.name]);
        for (let jahr = 2; jahr <= JAHRE; jahr++) {
          const a = aushaengeschild(seed, id, jahr)!;
          expect(a.jahr).toBe(jahr);
          expect(a.schild.vonJahr).toBeLessThanOrEqual(jahr);
          expect(a.schild.bisJahr).toBeGreaterThanOrEqual(jahr);
          if (a.schild.generation === vorher.schild.generation) {
            expect(a.laufbahnJahr).toBe(vorher.laufbahnJahr + 1);
          } else {
            // der Nachfolger beginnt im Jahr nach dem Abschied, ist ein Nachkomme des Vorgängers
            expect(a.schild.generation).toBe(vorher.schild.generation + 1);
            expect(vorher.phase).toBe('abschied');
            expect(a.phase).toBe('jung');
            expect(a.schild.vonJahr).toBe(vorher.schild.bisJahr + 1);
            expect(a.schild.eltern?.vorgaenger).toBe(vorher.schild.name);
            expect(namen.has(a.schild.name)).toBe(false);
            namen.add(a.schild.name);
          }
          const tiefer = LAUFBAHN[a.phase].ligenTiefer;
          expect(a.liga).toBe(LIGA_REIHENFOLGE[Math.max(0, LIGA_REIHENFOLGE.indexOf(z.heimatliga) - tiefer)]);
          expect(a.schild.art).toBe(RIVALEN.find((r) => r.id === id)!.schwerpunkt);
          expect(a.schild.disziplin).toBe(z.disziplin);
          expect(ausdruecken(a.schild.drache.genom).erkrankungen).toEqual([]);
          vorher = a;
        }
      }
    }
  });

  it('frühere Aushängeschilder: alle vorigen der Linie, neuestes zuerst, ab Jahr 1 im Ring', () => {
    for (const id of RIVALEN_MIT_GESICHT) {
      const jetzt = aushaengeschild(3, id, 12)!;
      const frueher = fruehereAushaengeschilder(3, id, 12);
      expect(frueher.map((x) => x.schild.generation)).toEqual(Array.from({ length: frueher.length }, (_, i) => jetzt.schild.generation - 1 - i));
      for (const f of frueher) expect(f.schild.bisJahr).toBeGreaterThanOrEqual(1);
      expect(frueher.at(-1)!.schild.generation === 0 || aushaengeschildGeneration(3, id, frueher.at(-1)!.schild.generation - 1)!.bisJahr < 1).toBe(true);
    }
  });

  it('die Linie bleibt verwandt: ein Nachfolger teilt an den meisten Loci ein Allel mit dem Vorgänger', () => {
    for (const seed of SEEDS) {
      for (const id of RIVALEN_MIT_GESICHT) {
        const vor = aushaengeschildGeneration(seed, id, 2)!.drache;
        const nach = aushaengeschildGeneration(seed, id, 3)!.drache;
        // Je autosomales Chromosomenpaar stammt ein Strang vom Vorgänger: Er steckt (rekombiniert) in einem Strang des Kindes.
        let geteilt = 0, alle = 0;
        nach.genom.autosomen.forEach((paar, c) => {
          const v = vor.genom.autosomen[c]!;
          for (const locus of Object.keys(paar[0])) {
            alle++;
            // Allele samt Herkunft: Ein geteiltes Allel stammt wirklich vom Vorgänger, nicht zufällig aus der Art.
            const kind = [paar[0][locus], paar[1][locus]].map((x) => JSON.stringify(x));
            if ([v[0][locus], v[1][locus]].some((x) => kind.includes(JSON.stringify(x)))) geteilt++;
          }
        });
        expect(geteilt / alle).toBeGreaterThan(0.95);
      }
    }
  });
});

describe('Im Gegnerfeld: Name und Aussehen, kein anderes Ergebnis', () => {
  it('feldBesetzung zieht dieselben Starter wie gegnerfeld (Gestüt, Art, Name)', () => {
    for (const seed of SEEDS.slice(0, 3)) {
      for (const f of festtageImJahr(2).slice(0, 4)) {
        for (const v of f.veranstaltungen) {
          expect(feldBesetzung(seed, v).map((x) => [x.rivale.name, x.art, x.name]))
            .toEqual(gegnerfeld(seed, v, OHNE_GRAD).map((g) => [g.gestuet, g.art, g.name]));
        }
      }
    }
  });

  it('ein Aushängeschild steht nur in Liga und Disziplin seiner Laufbahn, mit seiner Art, höchstens einmal je Festtag', () => {
    let auftritte = 0;
    for (const seed of SEEDS) {
      for (let jahr = 1; jahr <= 6; jahr++) {
        for (const f of festtageImJahr(jahr)) {
          const proRivale = new Map<string, number>();
          for (const v of f.veranstaltungen) {
            for (const a of aushaengeschilderImFeld(seed, v)) {
              auftritte++;
              expect(a.imJahr.liga).toBe(v.liga);
              expect(a.imJahr.schild.disziplin).toBe(v.disziplin);
              expect(a.art).toBe(a.imJahr.schild.art);
              expect(kalender(v.woche).jahr).toBe(a.imJahr.jahr);
              proRivale.set(a.rivale, (proRivale.get(a.rivale) ?? 0) + 1);
            }
          }
          for (const n of proRivale.values()) expect(n).toBe(1);
        }
      }
    }
    // Sie begegnen dem Spieler immer wieder: im Mittel einige Male je Rivale und Jahr.
    expect(auftritte / (SEEDS.length * 6 * RIVALEN_MIT_GESICHT.length)).toBeGreaterThan(3);
  });

  it('mitAushaengeschildern ändert nur Namen; Ergebnisse, Reihenfolge und übrige Felder bleiben', () => {
    let umbenannt = 0;
    for (const seed of SEEDS) {
      for (const f of festtageImJahr(2)) {
        for (const v of f.veranstaltungen) {
          const feld = gegnerfeld(seed, v, OHNE_GRAD).map((g) => ({ name: g.name, ...gestuetVerweis(g), ergebnis: g.ergebnis, eigen: false, art: g.art }));
          const angezeigt = mitAushaengeschildern(seed, v, feld);
          expect(angezeigt.map(({ name: _, ...rest }) => rest)).toEqual(feld.map(({ name: _, ...rest }) => rest));
          angezeigt.forEach((p, i) => {
            const a = aushaengeschildFuer(seed, v.id, p);
            expect(p.name).toBe(a ? a.imJahr.schild.name : feld[i]!.name);
            if (a) umbenannt++;
          });
        }
      }
    }
    expect(umbenannt).toBeGreaterThan(0);
  });
});

describe('Bilanz und Briefe im Spiel', () => {
  // Ein Lauf über drei Jahre mit dem simulierten Spieler, Briefe gesammelt; teuer, daher einmal.
  const laeufe: { stand: Spielstand; briefe: Map<string, Brief> }[] = [];
  const lauf = () => {
    if (laeufe.length > 0) return laeufe;
    for (const [seed, haltung] of [[2, 'bindung'], [5, 'zucht']] as const) {
      const briefe = new Map<string, Brief>();
      const stand = spiele(seed, { haltung, p: 0.55 }, {
        jahre: 3, schritt: (x) => { for (const b of x.weiter.stand.post) if (b.art === 'rivale') briefe.set(b.id, b); },
      });
      laeufe.push({ stand, briefe });
    }
    return laeufe;
  };

  it('Bilanz: Begegnungen = Siege + Niederlagen + Gleichstände, neueste zuerst, nur aus Ergebnissen; Archivieren ändert sie nicht', () => {
    for (const { stand } of lauf()) {
      let summe = 0;
      const archiviert: Spielstand = {
        ...stand, wettbewerb: { ...stand.wettbewerb, ergebnisse: archiviereErgebnisse(stand.wettbewerb.ergebnisse, stand.woche + 1000) },
      };
      expect(archiviert.wettbewerb.ergebnisse).not.toBe(stand.wettbewerb.ergebnisse);
      for (const id of RIVALEN_IDS) {
        const b = rivalenBilanz(stand, id);
        expect(b.liste).toHaveLength(b.begegnungen);
        expect(b.siege + b.niederlagen + b.liste.filter((x) => x.ausgang === 'gleichauf').length).toBe(b.begegnungen);
        expect(rivalenBilanz(archiviert, id)).toEqual(b);
        expect(b.siege).toBe(b.liste.filter((x) => x.ausgang === 'sieg').length);
        for (let i = 1; i < b.liste.length; i++) expect(b.liste[i]!.woche).toBeLessThanOrEqual(b.liste[i - 1]!.woche);
        for (const x of b.liste) {
          expect(stand.wettbewerb.ergebnisse.some((e) => e.veranstaltungId === x.veranstaltungId)).toBe(true);
          expect(x.seinPlatz === null).toBe(x.unserPlatz === null);
          if (x.seinPlatz !== null && x.unserPlatz !== null) expect(x.ausgang).toBe(x.unserPlatz < x.seinPlatz ? 'sieg' : x.unserPlatz > x.seinPlatz ? 'niederlage' : 'gleichauf');
        }
        summe += b.begegnungen;
      }
      // je eigener Veranstaltung stehen sieben Rivalen im Feld (außer in Gastfeldern)
      const veranstaltungen = new Set(stand.wettbewerb.ergebnisse.map((e) => e.veranstaltungId)).size;
      expect(summe).toBeLessThanOrEqual(7 * veranstaltungen);
      expect(summe).toBeGreaterThan(0);
    }
  }, 120000);

  it('Karte und Übersicht: fünf Rivalen mit aktuellem Aushängeschild, Bilanz und früheren', () => {
    const { stand } = lauf()[0]!;
    const u = rivalenUebersicht(stand);
    expect(u.map((k) => k.id)).toEqual([...RIVALEN_MIT_GESICHT]);
    for (const k of u) {
      expect(k.aktuell.jahr).toBe(kalender(stand.woche).jahr);
      expect(k.nachfolger === null).toBe(k.aktuell.phase !== 'abschied');
    }
    expect(rivalenKarte(stand, 'dornenhag')).toBeNull();
  }, 120000);

  it('Briefe: nur von Rivalen mit Züchter, ausgefüllt, je Rivale und Jahr in der Grenze; der Stapel bleibt begrenzt', () => {
    let alle = 0;
    for (const { briefe } of lauf()) {
      const jeJahr = new Map<string, number>();
      for (const b of briefe.values()) {
        alle++;
        expect(b.rivale).toBeDefined();
        expect(ZUECHTER[b.rivale!.id]).not.toBeNull();
        expect(b.text).not.toMatch(/[{}]/);
        expect(b.betreff).not.toMatch(/[{}]/);
        expect(b.id).toMatch(/^B\d+-R\d+$/);
        if (b.rivale!.anlass === 'glueckwunsch' || b.rivale!.anlass === 'stichelei') {
          const k = `${b.rivale!.id}:${kalender(b.woche).jahr}`;
          jeJahr.set(k, (jeJahr.get(k) ?? 0) + 1);
        }
      }
      for (const n of jeJahr.values()) expect(n).toBeLessThanOrEqual(RIVALEN_POST.jeRivaleUndJahr);
    }
    expect(alle).toBeGreaterThan(0);
  }, 120000);

  it('Briefe nach Festtagen sind gedämpft und abwechslungsreich (Spieltest 2, Nr. 19)', () => {
    for (const { briefe } of lauf()) {
      const gezaehlt = [...briefe.values()].filter((b) => RIVALEN_ANLASS[b.rivale!.anlass].zaehltZurGrenze).sort((a, b) => a.woche - b.woche);
      // höchstens `jeFesttag` je Woche, von allen Rivalen zusammen
      const jeWoche = new Map<number, number>();
      for (const b of gezaehlt) jeWoche.set(b.woche, (jeWoche.get(b.woche) ?? 0) + 1);
      for (const n of jeWoche.values()) expect(n).toBeLessThanOrEqual(RIVALEN_POST.jeFesttag);
      for (const id of RIVALEN_MIT_GESICHT) {
        const eigene = gezaehlt.filter((b) => b.rivale!.id === id);
        // Abstand zwischen zwei Briefen desselben Rivalen
        for (let i = 1; i < eigene.length; i++) expect(eigene[i]!.woche - eigene[i - 1]!.woche).toBeGreaterThanOrEqual(RIVALEN_POST.abstandWochen);
        // zwei Briefe desselben Anlasses nacheinander sind verschiedene Fassungen
        for (const anlass of new Set(eigene.map((b) => b.rivale!.anlass))) {
          const folge = eigene.filter((b) => b.rivale!.anlass === anlass);
          for (let i = 1; i < folge.length; i++) expect(folge[i]!.text).not.toBe(folge[i - 1]!.text);
        }
      }
    }
  }, 120000);

  it('jeder Rivale hat mehrere Glückwünsche und Sticheleien', () => {
    for (const vorlagen of Object.values(RIVALEN_BRIEFE)) {
      expect(vorlagen.glueckwunsch.length).toBeGreaterThanOrEqual(3);
      expect(vorlagen.stichelei.length).toBeGreaterThanOrEqual(2);
      expect(new Set(vorlagen.glueckwunsch.map((v) => v.betreff)).size).toBe(vorlagen.glueckwunsch.length);
    }
  });

  it('Briefe der Rivalen verdrängen keine andere Post und haben eine eigene Grenze', () => {
    let s = neuesSpiel(1);
    const rivale = { id: 'ammerland', anlass: 'glueckwunsch', fassung: 0 } as const;
    for (let i = 0; i < POST_MAX + 5; i++) s = schreibeBrief({ ...s, woche: i }, { art: 'mitteilung', absender: 'A', betreff: 'B', text: 'C' });
    const vorher = s.post.filter((b) => b.art !== 'rivale').map((b) => b.id);
    for (let i = 0; i < RIVALEN_POST.aufbewahren + 4; i++) s = schreibeBrief(s, { art: 'rivale', absender: 'R', betreff: 'B', text: 'T', rivale });
    expect(s.post.filter((b) => b.art !== 'rivale').map((b) => b.id)).toEqual(vorher);
    expect(s.post.filter((b) => b.art === 'rivale')).toHaveLength(RIVALEN_POST.aufbewahren);
    // die Kennungen der übrigen Briefe zählen ohne die Briefe der Rivalen weiter
    s = schreibeBrief(s, { art: 'mitteilung', absender: 'A', betreff: 'B', text: 'C' });
    expect(s.post.at(-1)!.id).toBe(`B${s.woche}-2`);
  });
});

describe('Persönliche Begegnung (Zweikampf, Podest, Deckdienst)', () => {
  const starteBisFesttag = (seed: number): Spielstand => {
    let s = mitVorhaben(neuesSpiel(seed), 'wanderzeit');
    for (let i = 0; i < 10 && !festtagInWoche(s.woche); i++) {
      s = mitVorhaben(weiter(s).stand, 'wanderzeit');
    }
    return s;
  };

  it('Auf Festtagen stellt sich je Woche nur ein Rivale vor; der Deckdienst zählt nicht mit, die übrigen kommen später', () => {
    const [a, b, c] = RIVALEN_MIT_GESICHT as readonly [RivaleId, RivaleId, RivaleId];
    const podest = (rivale: RivaleId, woche: number) => ({ rivale, anlass: 'podest' as const, woche });
    const s = neuesSpiel(7);
    const erster = merkeRivalenBegegnungen(s, [podest(a, 1), podest(b, 1), podest(c, 1)]);
    expect(erster.neu.map((x) => x.rivale)).toEqual([a]);
    expect(rivaleBegegnet(erster.stand, b)).toBe(false);
    // ein zweiter Start am selben Festtag
    expect(merkeRivalenBegegnungen(erster.stand, [podest(b, 1)]).neu).toEqual([]);
    expect(merkeRivalenBegegnungen(erster.stand, [{ rivale: c, anlass: 'deckdienst', woche: 1 }]).neu).toHaveLength(1);
    expect(merkeRivalenBegegnungen(erster.stand, [podest(a, 4), podest(b, 4), podest(c, 4)]).neu.map((x) => x.rivale)).toEqual([b]);
  });

  it('Zweikampf: Ligakampf gegen einen Rivalen mit Züchter löst einmalig die Erstbegegnung aus', () => {
    // Suche einen Seed/Spieltag, an dem ein Rivale mit Züchter in der Dorfliga antritt
    let s = starteBisFesttag(7);
    let kampfV = festtagInWoche(s.woche)?.veranstaltungen.find((v) => v.disziplin === 'kampf' && v.liga === 'dorf');
    for (let i = 0; i < 6 && (!kampfV || !mitGesicht(kennung(feldBesetzung(s.zufall.seed, kampfV)[0]!.rivale))); i++) {
      if (festtagInWoche(s.woche)) s = mitVorhaben(weiter(s).stand, 'wanderzeit');
      kampfV = festtagInWoche(s.woche)?.veranstaltungen.find((v) => v.disziplin === 'kampf' && v.liga === 'dorf');
    }
    let gefunden = false;
    for (let w = 0; w < 20 && !gefunden; w++) {
      const f = festtagInWoche(s.woche);
      const kv = f?.veranstaltungen.find((v) => v.disziplin === 'kampf' && v.liga === 'dorf');
      const d = eigeneDrachen(s).find((x) => kv && pruefeStart(s, kv.id, x.id) === null);
      if (kv && d) {
        const vor = bereiteStartVor(s, kv.id, d.id, { fuehrung: 'selbst' });
        const gegnerId = mitGesicht(vor.vorbereitung.kampfgegner!.rivale);
        if (gegnerId && !rivaleBegegnet(vor.stand, gegnerId)) {
          const aus = werteStartAus(vor.stand, vor.vorbereitung.start.id, 0.8);
          expect(aus.neueRivalen.map((x) => x.rivale)).toContain(gegnerId);
          expect(rivaleBegegnet(aus.stand, gegnerId)).toBe(true);
          expect(ersteBegegnung(aus.stand, gegnerId)?.anlass).toBe('zweikampf');
          const szene = rivalenVorstellung(aus.stand, gegnerId);
          expect(szene).not.toBeNull();
          expect(szene!.absaetze.join(' ')).not.toMatch(/[{}]/);
          // Ein zweiter Kampf gegen denselben Rivalen löst keine neue Vorstellung aus
          expect(merkeRivalenBegegnungen(aus.stand, aus.neueRivalen).neu).toEqual([]);
          gefunden = true;
          break;
        }
      }
      s = mitVorhaben(weiter(s).stand, 'wanderzeit');
    }
    expect(gefunden).toBe(true);
  });

  it('Podest: gemeinsame Plätze 1–3 lösen aus; Platz 4 oder Rivale hinter Platz 3 nicht', () => {
    const s0 = starteBisFesttag(3);
    const f = festtagInWoche(s0.woche)!;
    const schau = f.veranstaltungen.find((v) => v.disziplin === 'schau' && v.liga === 'dorf')!;
    const gegner = feldBesetzung(s0.zufall.seed, schau).filter((g) => mitGesicht(kennung(g.rivale)) !== null);
    expect(gegner.length).toBeGreaterThan(0);
    const feldMit = gegner.slice(0, 7);
    const kandidaten = (e: StartErgebnis) => rivalenKandidaten(s0.zufall.seed, schau, s0.drachen.D1!, s0.woche, e);
    const mitPlatz4Ergebnis: StartErgebnis = {
          startId: 'S99', veranstaltungId: schau.id, veranstaltung: schau.name, liga: schau.liga, disziplin: 'schau',
          festtag: f.id, meisterschaft: false, fuehrung: 'personal', drachenId: 'D1', woche: s0.woche, p: 0.5, quelleP: 'coach',
          ergebnis: 50, platz: 4, teilnehmer: 8, preisgeld: 0, rufAenderung: 0, erfahrung: 0,
          rangliste: [
            ...feldMit.slice(0, 3).map((g, i) => ({ name: g.name, rivale: kennung(g.rivale)!, ergebnis: 90 - i, eigen: false, art: g.art })),
            { name: s0.drachen.D1!.name, gestuetName: s0.gestuet.name, ergebnis: 50, eigen: true, drachenId: 'D1' },
          ],
    };
    expect(kandidaten(mitPlatz4Ergebnis)).toEqual([]);

    // Bei eigenem Podestplatz zählt nur ein Rivale, der ebenfalls auf Platz 1–3 steht (nicht Platz 4)
    const oben = mitGesicht(kennung(feldMit[0]!.rivale))!;
    const unten = feldMit.slice(1).find((g) => {
      const id = mitGesicht(kennung(g.rivale));
      return id !== null && id !== oben;
    });
    expect(unten).toBeDefined();
    const untenId = mitGesicht(kennung(unten!.rivale))!;
    const mitPodest: StartErgebnis = {
          startId: 'S100', veranstaltungId: schau.id, veranstaltung: schau.name, liga: schau.liga, disziplin: 'schau',
          festtag: f.id, meisterschaft: false, fuehrung: 'personal', drachenId: 'D1', woche: s0.woche, p: 0.9, quelleP: 'coach',
          ergebnis: 95, platz: 1, teilnehmer: 8, preisgeld: 100, rufAenderung: 2, erfahrung: 5,
          rangliste: [
            { name: s0.drachen.D1!.name, gestuetName: s0.gestuet.name, ergebnis: 95, eigen: true, drachenId: 'D1' },
            { name: feldMit[0]!.name, rivale: kennung(feldMit[0]!.rivale)!, ergebnis: 90, eigen: false, art: feldMit[0]!.art },
            { name: 'Gast', gestuetName: 'Nebelmoor', ergebnis: 85, eigen: false },
            { name: unten!.name, rivale: kennung(unten!.rivale)!, ergebnis: 80, eigen: false, art: unten!.art },
          ],
    };
    const k = kandidaten(mitPodest);
    expect(k.find((x) => x.rivale === oben)?.anlass).toBe('podest');
    expect(k.some((x) => x.rivale === untenId)).toBe(false);
  });

  it('Deckdienst: Verpaarung mit Deckrüden eines Rivalen löst bei Gelege „deckdienst“ aus', () => {
    let s = mitVorhaben(neuesSpiel(1), 'wanderzeit');
    let fund: { s: Spielstand; weibchenId: string; ruedeId: string; ruedeName: string } | null = null;
    for (let i = 0; i < 20 && !fund; i++) {
      const st = { ...s, gestuet: { ...s.gestuet, geld: 1000 } };
      for (const w of stallDrachen(st).filter((d) => d.geschlecht === 'weiblich')) {
        const k = deckkatalog(st).find((r) =>
          RIVALEN_MIT_GESICHT.some((id) => r.name.endsWith(RIVALEN.find((x) => x.id === id)!.name))
          && pruefeVerpaarung(st, w.id, r.id) === null,
        );
        if (k) {
          fund = { s: st, weibchenId: w.id, ruedeId: k.id, ruedeName: k.name };
          break;
        }
      }
      if (!fund) s = mitVorhaben(weiter(s).stand, 'wanderzeit');
    }
    expect(fund).not.toBeNull();
    const { s: basis, weibchenId, ruedeId, ruedeName } = fund!;
    const rivale = RIVALEN.find((r) => ruedeName.endsWith(r.name))!.id;
    // Solange probieren bis Gelege fällt (deterministisch über Zufallszähler)
    let r = verpaareDrachen(basis, weibchenId, ruedeId);
    for (let z = 1; z < 20 && !r.ergebnis.erfolg; z++) {
      r = verpaareDrachen({ ...basis, zufall: { ...basis.zufall, zaehler: basis.zufall.zaehler + z } }, weibchenId, ruedeId);
    }
    expect(r.ergebnis.erfolg).toBe(true);
    expect(r.neuerRivale?.rivale).toBe(rivale);
    expect(r.neuerRivale?.anlass).toBe('deckdienst');
    expect(rivaleBegegnet(r.stand, rivale)).toBe(true);
    expect(rivalenVorstellung(r.stand, rivale)?.anlassLabel).toBe('Über den Deckdienst');

  });

  it('Briefe der Rivalen kommen erst nach persönlicher Begegnung und Personal-Starts lösen den Halt aus', () => {
    const s0 = starteBisFesttag(5);
    const f = festtagInWoche(s0.woche)!;
    const schau = f.veranstaltungen.find((v) => v.disziplin === 'schau' && v.liga === 'dorf')!;
    const feld = feldBesetzung(s0.zufall.seed, schau);
    const fueller = feld.filter((g) => mitGesicht(kennung(g.rivale)) === null);
    const ziel = feld.find((g) => mitGesicht(kennung(g.rivale)) !== null)!;
    const rivaleId = mitGesicht(kennung(ziel.rivale))!;
    // Ein Sieg ohne Podest für den Rivalen (Feldfüller auf Platz 2 und 3, Rivale auf Platz 4+): noch keine Begegnung → kein Glückwunschbrief
    const nachOhneBegegnung: Spielstand = {
      ...s0,
      woche: s0.woche + 1,
      wettbewerb: {
        ...s0.wettbewerb,
        ergebnisse: [{
          startId: 'S200', veranstaltungId: schau.id, veranstaltung: schau.name, liga: schau.liga, disziplin: 'schau',
          festtag: f.id, meisterschaft: false, fuehrung: 'personal', drachenId: 'D1', woche: s0.woche, p: 0.9, quelleP: 'coach',
          ergebnis: 99, platz: 1, teilnehmer: 8, preisgeld: 100, rufAenderung: 2, erfahrung: 5,
          rangliste: [
            { name: s0.drachen.D1!.name, gestuetName: s0.gestuet.name, ergebnis: 99, eigen: true, drachenId: 'D1' },
            ...fueller.map((x, idx) => ({ name: x.name, rivale: kennung(x.rivale)!, ergebnis: 90 - idx, eigen: false, art: x.art })),
            { name: ziel.name, rivale: kennung(ziel.rivale)!, ergebnis: 70, eigen: false, art: ziel.art },
          ],
        }],
      },
    };
    expect(rivaleBegegnet(nachOhneBegegnung, rivaleId)).toBe(false);
    // Glückwunsch/Stichelei nur nach Begegnung (über mehrere Seeds geprüft: niemals ein Brief für nicht begegnete Rivalen)
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const p = rivalenPost({ ...nachOhneBegegnung, zufall: { ...nachOhneBegegnung.zufall, seed } }, s0.woche);
      expect(p.post.some((b) => b.art === 'rivale' && b.rivale?.id === rivaleId)).toBe(false);
    }

    // Halt bei Erstbegegnung über Personal-Start in `naechsteWoche` (garantiert durch einen Ligakampf gegen einen Rivalen mit Züchter)
    let mitLigaHalt: Spielstand | null = null;
    for (const seed of [1, 2, 3, 4, 5, 7, 11]) {
      const st = starteBisFesttag(seed);
      const fl = festtagInWoche(st.woche)!;
      const kv = fl.veranstaltungen.find((v) => v.disziplin === 'kampf' && v.liga === 'dorf');
      const kaempfer = eigeneDrachen(st).find((d) => kv && pruefeStart(st, kv.id, d.id) === null);
      if (!kv || !kaempfer) continue;
      const vor = bereiteStartVor(st, kv.id, kaempfer.id, { fuehrung: 'personal' });
      const gegnerId = mitGesicht(vor.vorbereitung.kampfgegner!.rivale);
      if (gegnerId && !rivaleBegegnet(vor.stand, gegnerId)) {
        const nachWoche = naechsteWoche(vor.stand);
        expect(rivaleBegegnet(nachWoche.stand, gegnerId)).toBe(true);
        expect(nachWoche.halte.some((h) => h.art === 'rivalenBegegnung' && h.ort === 'rivale' && h.rivaleId === gegnerId)).toBe(true);
        mitLigaHalt = nachWoche.stand;
        break;
      }
    }
    expect(mitLigaHalt).not.toBeNull();
  });
});
