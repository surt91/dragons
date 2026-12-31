/**
 * Abenteuer, Teil 2 (design/systeme/abenteuer.md): Schatzsuchen als Daten, Erreichbarkeit ohne Sackgasse, Proben,
 * „Karte lesen“, Abenteuerbuch, Karte im Kontor und Händlerware.
 */
import { describe, expect, it } from 'vitest';
import {
  ABENTEUER, ALLTAGSSZENEN, AUSFLUG_SZENEN, BEINAMEN, ausflugsziele, auspraegung, erzeugeZufall, BESONDERE_FUNDSTUECKE, GEGENSTAENDE, GEGENSTAND_IDS, GERUECHTE, GERUECHT_IDS, KARTE_LESEN, PROBE,
  SCHATZSUCHEN, SCHATZSUCHE_IDS, SELTENHEITEN, type Ausflugsstand, type GegenstandId, type GeruechtId, type SchatzsucheDef,
  EXPEDITIONEN, EXPEDITION_IDS, REZEPTE, REZEPT_IDS, WERKBANK_SZENEN, gefertigterGegenstand, type ExpeditionErfolgDef,
  type Spielstand, abenteuerbuch, abenteuerbuchSeite, ausflugsProbe, ausruestung, beginneAusflug, besitztFundstueck, deserialisiere,
  gegenstandsAngebot, geheGeruechtNach, kartelesen, karte, kaufeGegenstand, laufenderAusflug, liesAbenteuerbuchSeite, pruefeAbenteuerbuchSeite,
  pruefeAusflugswahl, pruefeGegenstandkauf, pruefeGeruechtNachgehen, probenSchwierigkeit, quelleAlsVoraussetzung, schatzkarte, serialisiere, sichereHinweise, sichtbareInfo, szeneMoeglich,
  trophaeenzimmer, waehleImAusflug, wahlAn, wesenZuege, ABENTEUER_IDS, type AbenteuerDef, abenteuerAbschnitte, abenteuerDef, geruechtBezuege, kettenSzenen,
} from '../../src/index.ts';
import type { AusflugErgebnisDef, AusflugSzeneDef } from '../../src/spiel/daten/ausfluege.ts';
import { vermerkeSzene } from '../../src/spiel/ausflug.ts';
import { kurzeStrecke } from '../../src/spiel/abenteuer-probe.ts';
import { ASSISTENZ_P, PROBEN_KULISSEN, P_SAUBER, RENNKLASSEN, STRECKENHILFEN, type Rennwerte, alsLeistung, pAusErgebnis, rennlauf, rennwert } from '../../src/index.ts';
import { alleErfuellt } from '../../src/spiel/voraussetzungen.ts';
import { WARTET_AUF } from '../../src/spiel/daten/abenteuerketten.ts';
import { SZENEN_KETTEN } from '../../src/spiel/daten/schatzsuchen.ts';
import { offeneSzenenDesGeruechts } from '../../src/spiel/geruecht-folge.ts';
import { fuelleText, kannFliegen, phaenotypVon } from '../../src/spiel/grundlagen.ts';
import { aendereDrache, fuegeTierHinzu, leeresGestuet, reich } from './hilfen.ts';

const { erzeugeSchatzkarte, kandidaten, kartenAufgabe, moeglicheStellen, trifft, grabeAllein, starteGrabung, bewegeZeiger, zeigeAuf, notiere, grabe, pruefeGrabung, hinweisText } = kartelesen;

/** Gestüt mit einem erwachsenen, reitbaren Drachen (Bindung „Verbunden“). */
function gestuet(seed = 1, entwicklung?: number) {
  const s0 = reich(leeresGestuet(seed));
  const a = fuegeTierHinzu(s0, { art: 'funkendrache', geschlecht: 'weiblich', entwicklung, aenderung: { bindung: 60, rufname: 'Asche' } });
  return { s: a.stand, a: a.id };
}

/** Setzt einen laufenden Ausflug in eine bestimmte Szene (ohne Tag und Zufall der Auswahl). */
function inSzene(s: Spielstand, drachenId: string, szeneId: string): Spielstand {
  const def = AUSFLUG_SZENEN.find((x) => x.id === szeneId)!;
  return { ...s, zuwendung: { ...s.zuwendung, ausflug: { drachenId, ziel: def.ziel, szene: szeneId, woche: s.woche } } };
}

/** Eine neue Jahreszeit (besondere Tage wieder frei). */
function naechsteSaison(s: Spielstand): Spielstand {
  return { ...s, woche: s.woche + 6 };
}

const SZENE = (id: string): AusflugSzeneDef => AUSFLUG_SZENEN.find((x) => x.id === id)!;

// ---------------------------------------------------------------- Daten

describe('Schatzsuchen als Daten', () => {
  it('jede Schatzsuche: Schritte mit genau einer abschließenden Wahl, Grabung mit „Karte lesen“, Schluss bringt den Schatz, Scheitern schließt nie ab', () => {
    const funde = new Set<string>();
    for (const id of SCHATZSUCHE_IDS) {
      const def: SchatzsucheDef = SCHATZSUCHEN[id];
      expect(def.schritte.length).toBeGreaterThanOrEqual(2);
      for (const schritt of def.schritte.slice(0, -1)) {
        expect(schritt.wahl.filter((w) => w.ergebnis.schliesstAb)).toHaveLength(1);
      }
      for (const schritt of def.schritte) {
        for (const w of schritt.wahl) {
          expect(w.misslungen?.schliesstAb).toBeUndefined();
          expect(w.probe === undefined).toBe(w.misslungen === undefined);
        }
      }
      const grabung = def.schritte.at(-2)!.wahl.find((w) => w.ergebnis.schliesstAb)!;
      expect(grabung.probe).toEqual({ art: 'karte' });
      // Der Schlussschritt folgt am selben Tag (C3): Beide Wahlen schließen ab und bringen den Schatz.
      expect(SZENE(def.schritte.at(-2)!.id).wahl.find((w) => w.probe?.art === 'karte')!.ergebnis.folge).toBe(def.schritte.at(-1)!.id);
      // Karte lesen nur bei der Grabung; höchstens eine Probe in einer Disziplin je Schatzsuche.
      const proben = def.schritte.flatMap((s) => s.wahl.flatMap((w) => (w.probe ? [w.probe] : [])));
      expect(proben.filter((p) => p.art === 'karte')).toHaveLength(1);
      expect(proben.filter((p) => p.art === 'disziplin').length).toBeLessThanOrEqual(1);
      expect(funde.has(def.fund)).toBe(false);
      funde.add(def.fund);
      // Der Schlussschritt bringt das Fundstück (aus `fund`), sonst keine Szene.
      expect(SZENE(def.schritte.at(-1)!.id).wahl.map((w) => w.ergebnis.besonderesFundstueck)).toEqual([def.fund, def.fund]);
      expect(def.schritte.slice(0, -1).flatMap((x) => SZENE(x.id).wahl).some((w) => w.ergebnis.besonderesFundstueck !== undefined)).toBe(false);
    }
    // Die Vitrine kann alle Größen zeigen.
    expect(new Set([...funde].map((f) => BESONDERE_FUNDSTUECKE[f as keyof typeof BESONDERE_FUNDSTUECKE].seltenheit))).toEqual(new Set(SELTENHEITEN));
    const szenenMitFund = AUSFLUG_SZENEN.filter((x) => x.wahl.some((w) => w.ergebnis.besonderesFundstueck));
    expect(szenenMitFund.length).toBeGreaterThanOrEqual(SCHATZSUCHE_IDS.length);
    for (const id of SCHATZSUCHE_IDS) {
      expect(szenenMitFund.filter((x) => x.wahl.some((w) => w.ergebnis.besonderesFundstueck === SCHATZSUCHEN[id].fund))).toHaveLength(1);
    }
  });

  it('Szenen-IDs sind eindeutig, Titel ohne Platzhalter, alle Texte lassen sich füllen', () => {
    expect(new Set(AUSFLUG_SZENEN.map((x) => x.id)).size).toBe(AUSFLUG_SZENEN.length);
    for (const sz of AUSFLUG_SZENEN) {
      expect(sz.titel).not.toMatch(/[{}]/);
      const texte = [sz.text, ...sz.wahl.flatMap((w) => [w.text, w.ergebnis.text, w.misslungen?.text ?? ''])];
      for (const t of texte) expect(fuelleText(t, { rufname: 'Funkel', geschlecht: 'weiblich' })).not.toMatch(/[{}]/);
    }
  });

  it('jedes Gerücht gehört zu genau einer Schatzsuche, Expedition oder einem Abenteuer und kommt aus einer Szene oder Expedition; jeder Fund ebenso', () => {
    const zugehoerig = geruechtBezuege;
    const ergebnisse: AusflugErgebnisDef[] = AUSFLUG_SZENEN.flatMap((x) => x.wahl.flatMap((w) => [w.ergebnis, ...(w.misslungen ? [w.misslungen] : [])]));
    const vonExpeditionen = EXPEDITION_IDS.map((id): ExpeditionErfolgDef => EXPEDITIONEN[id].erfolg);
    for (const g of GERUECHT_IDS) {
      expect(zugehoerig(g), g).toHaveLength(1);
      expect(ergebnisse.some((e) => e.geruecht === g) || AUSFLUG_SZENEN.some((x) => x.erzaehlt === g) || vonExpeditionen.some((e) => e.geruecht === g), g).toBe(true);
      expect(GERUECHTE[g].text.length).toBeGreaterThan(10);
    }
    for (const g of GEGENSTAND_IDS) {
      const h = GEGENSTAENDE[g].herkunft;
      if (h.art === 'haendler') expect(h.preis).toBeGreaterThan(0);
      else if (h.art === 'werkbank') expect(REZEPT_IDS.filter((r) => gefertigterGegenstand(REZEPTE[r].ergebnis) === g), g).toHaveLength(1);
      else expect(ergebnisse.some((e) => e.gegenstand === g) || vonExpeditionen.some((e) => e.gegenstaende?.includes(g)), g).toBe(true);
      // Gegenstände sind Schlüssel: nur Name, Beschreibung, Herkunft – kein Feld, das Werte ändert.
      expect(Object.keys(GEGENSTAENDE[g]).sort()).toEqual(['beschreibung', 'herkunft', 'name']);
    }
    // Ein Fund liegt nie beim Händler und wird nie gekauft (Besonderes findet man nur).
    for (const sz of AUSFLUG_SZENEN) {
      for (const w of sz.wahl) if (w.ergebnis.gegenstand) expect(GEGENSTAENDE[w.ergebnis.gegenstand].herkunft.art).toBe('fund');
    }
  });

  /** Prüft die Regeln des Abenteuer-Katalogs (ADR 0032) an einer Definition; liefert gefundene Verstöße. */
  function abenteuerDatenFehler(def: AbenteuerDef): string[] {
    const fehler: string[] = [];
    if (def.stationen.length < 1) return ['mindestens eine Station nötig'];
    if (def.stationen[0]!.amSelbenTag !== undefined) fehler.push('erste Station darf nicht amSelbenTag sein');
    const alleProben = def.stationen.flatMap((st) => st.wahl.flatMap((w) => (w.probe ? [w.probe] : [])));
    if (alleProben.length > 1) fehler.push(`höchstens eine Probe je Abenteuer (${alleProben.length})`);
    if (alleProben.some((p) => p.art === 'karte')) fehler.push('Karte lesen nur in Schatzsuchen');
    for (let i = 0; i < def.stationen.length; i++) {
      const st = def.stationen[i]!;
      if (st.amSelbenTag) {
        // Nach einer ungeordneten Gruppe (C1) folgt die Station an jedem Ziel der Gruppe, sonst am Ziel der vorigen.
        const davor = abenteuerAbschnitte(def).find((_, k, alle) => alle[k + 1]?.[0]?.id === st.id);
        if (davor?.length === 1 && st.ziel !== davor[0]!.ziel) fehler.push(`${st.id}: amSelbenTag verlangt dasselbe Ziel`);
        if ((st.braucht?.length ?? 0) > 0) fehler.push(`${st.id}: amSelbenTag darf keine eigene Ausrüstung verlangen`);
      }
      if (!st.wahl.some((w) => w.ergebnis.schliesstAb && w.oeffnetDurch === undefined && !w.voraussetzungen)) {
        fehler.push(`${st.id}: braucht eine immer offene, abschließende Wahl ohne Voraussetzungen`);
      }
      if (st.wahl.some((w) => w.ergebnis.folge !== undefined || w.misslungen?.folge !== undefined)) {
        fehler.push(`${st.id}: Folge entsteht über amSelbenTag, nicht direkt`);
      }
      const proben = st.wahl.filter((w) => w.probe !== undefined);
      if (proben.length > 1) fehler.push(`${st.id}: höchstens eine Probe je Station`);
      if (proben.length > 0 && !st.wahl.some((w) => w.probe === undefined && w.oeffnetDurch === undefined && !w.voraussetzungen)) {
        fehler.push(`${st.id}: neben einer Probe braucht es eine freie Wahl ohne Probe`);
      }
      for (const w of st.wahl) {
        if ((w.probe === undefined) !== (w.misslungen === undefined)) fehler.push(`${st.id}: probe und misslungen nur gemeinsam`);
        if (w.misslungen?.schliesstAb !== undefined) fehler.push(`${st.id}: Scheitern schließt nie ab`);
        if ((w.ergebnis.beiname !== undefined || w.misslungen?.beiname !== undefined) && w.oeffnetDurch === undefined && w.probe === undefined) {
          fehler.push(`${st.id}: Beiname nur an geöffneter Wahl oder bestandener Probe`);
        }
      }
    }
    const letzte = def.stationen.at(-1)!;
    const bringtEtwas = (e: AusflugErgebnisDef): boolean => (e.bindung ?? 0) > 0 || (e.stimmung ?? 0) > 0 || (e.gold ?? 0) > 0 || (e.futter ?? 0) > 0
      || e.fundstueck !== undefined || e.besonderesFundstueck !== undefined || e.geruecht !== undefined || e.gegenstand !== undefined
      || e.gluecksbringer !== undefined || e.beiname !== undefined || e.erfahrung !== undefined || (e.aufdecken ?? 0) > 0;
    for (const w of letzte.wahl) {
      if (w.ergebnis.schliesstAb && !bringtEtwas(w.ergebnis)) fehler.push(`${letzte.id}: Abschluss muss etwas bringen`);
    }
    return fehler;
  }

  it('Abenteuer (ADR 0032): eindeutige Stationen und alle Katalogregeln (Ziel am selben Tag, höchstens eine Probe, Beiname nur geöffnet, Abschluss bringt etwas)', () => {
    const ids = ABENTEUER_IDS.flatMap((id) => abenteuerDef(id).stationen.map((st) => st.id));
    expect(new Set([...ids, ...AUSFLUG_SZENEN.map((x) => x.id)]).size).toBe(AUSFLUG_SZENEN.length);
    for (const id of ABENTEUER_IDS) {
      expect(abenteuerDatenFehler(abenteuerDef(id)), id).toEqual([]);
    }
    // Regelprüfung selbst bleibt scharf, solange der Katalog leer ist.
    const gueltig: AbenteuerDef = {
      name: 'Probe', ziel: 'wald', geruecht: 'koehlerin',
      stationen: [
        {
          id: 'p-1', ziel: 'wald', titel: 'Start', text: '{name} startet.',
          wahl: [
            { text: 'Weiter', ergebnis: { text: 'Weiter.', bindung: 1, schliesstAb: true } },
            { text: 'Rasten', ergebnis: { text: 'Rast.', stimmung: 1 } },
          ],
        },
        {
          id: 'p-2', ziel: 'wald', titel: 'Ziel', text: '{name} endet.', amSelbenTag: true,
          wahl: [
            {
              text: 'Probe', probe: { art: 'disziplin', kulisse: 'ranken', schwierigkeit: 40 },
              ergebnis: { text: 'Geschafft.', bindung: 1, schliesstAb: true },
              misslungen: { text: 'Daneben.', bindung: 0.5 },
            },
            { text: 'Umgehen', ergebnis: { text: 'Umgegangen.', stimmung: 1, schliesstAb: true } },
            { text: 'Mutig', oeffnetDurch: { art: 'wesen', zug: 'mutig' }, ergebnis: { text: 'Mutig.', bindung: 2, beiname: 'x' as never, schliesstAb: true } },
          ],
        },
      ],
    };
    expect(abenteuerDatenFehler(gueltig)).toEqual([]);
    const anderesZiel: AbenteuerDef = { ...gueltig, stationen: [gueltig.stationen[0]!, { ...gueltig.stationen[1]!, ziel: 'kueste' }] };
    expect(abenteuerDatenFehler(anderesZiel).join(';')).toMatch(/dasselbe Ziel/);
    const zweiProben: AbenteuerDef = {
      ...gueltig,
      stationen: [
        {
          ...gueltig.stationen[0]!,
          wahl: [
            gueltig.stationen[0]!.wahl[0],
            { text: 'Zweite Probe', probe: { art: 'disziplin', kulisse: 'ranken', schwierigkeit: 40 }, ergebnis: { text: 'Ok.', bindung: 1 }, misslungen: { text: 'Nein.', bindung: 0.5 } },
          ],
        },
        gueltig.stationen[1]!,
      ],
    };
    expect(abenteuerDatenFehler(zweiProben).join(';')).toMatch(/höchstens eine Probe/);
    const offenerBeiname: AbenteuerDef = {
      ...gueltig,
      stationen: [gueltig.stationen[0]!, { ...gueltig.stationen[1]!, wahl: [gueltig.stationen[1]!.wahl[0], { text: 'Ohne Öffner', ergebnis: { text: 'Ok.', bindung: 1, beiname: 'x' as never, schliesstAb: true } }] }],
    };
    expect(abenteuerDatenFehler(offenerBeiname).join(';')).toMatch(/Beiname nur an geöffneter Wahl/);
    const leererAbschluss: AbenteuerDef = {
      ...gueltig,
      stationen: [gueltig.stationen[0]!, { ...gueltig.stationen[1]!, wahl: [{ text: 'Leer', ergebnis: { text: 'Nichts.', schliesstAb: true } }, { text: 'Rast', ergebnis: { text: 'Rast.', stimmung: 1 } }] }],
    };
    expect(abenteuerDatenFehler(leererAbschluss).join(';')).toMatch(/Abschluss muss etwas bringen/);
  });

  it('Hinweise der Karte: die sicheren vorn, mindestens einer zusätzlich aus einem Gerücht', () => {
    for (const id of SCHATZSUCHE_IDS) {
      const def: SchatzsucheDef = SCHATZSUCHEN[id];
      const sicher = sichereHinweise(def);
      expect(sicher).toBeGreaterThanOrEqual(1);
      expect(sicher).toBeLessThan(def.karte.hinweise.length);
      // Nach den sicheren Hinweisen kommen nur noch zusätzliche (keine weiteren sicheren weiter hinten).
      const rest = def.karte.hinweise.slice(sicher);
      expect(rest.every((h) => h.quelle.art === 'geruecht')).toBe(true);
      expect(def.karte.gelaende.length).toBeGreaterThanOrEqual(2);
      expect(new Set(def.karte.landmarken).size).toBe(def.karte.landmarken.length);
    }
  });
});

// ---------------------------------------------------------------- Erreichbarkeit

/** Abstrakter Stand: nur, was Voraussetzungen lesen (Gerüchte, Gegenstände, abgeschlossene Szenen). */
function normiert(a: Ausflugsstand): Ausflugsstand {
  const erlebt = Object.fromEntries(Object.entries(a.erlebt).filter(([, e]) => e.abgeschlossen !== undefined)
    .map(([id]) => [id, { anzahl: 1, ersteWoche: 0, ersterDrache: 'D', gewaehlt: [], abgeschlossen: 0 }]));
  return { erlebt, geruechte: [...a.geruechte].sort(), gegenstaende: [...a.gegenstaende].sort() };
}

function schluessel(a: Ausflugsstand): string {
  return JSON.stringify([Object.keys(a.erlebt).sort(), a.geruechte, a.gegenstaende]);
}

function mitErgebnis(a: Ausflugsstand, def: AusflugSzeneDef, wahl: 0 | 1, e: AusflugErgebnisDef): Ausflugsstand {
  const neuGeruechte = [def.erzaehlt, e.geruecht].filter((g): g is GeruechtId => g !== undefined && !a.geruechte.includes(g));
  const b = {
    ...a,
    geruechte: neuGeruechte.length > 0 ? [...a.geruechte, ...neuGeruechte] : a.geruechte,
    gegenstaende: e.gegenstand && !a.gegenstaende.includes(e.gegenstand) ? [...a.gegenstaende, e.gegenstand] : a.gegenstaende,
  };
  return normiert(vermerkeSzene(b, def, wahl, 'D', 0, e.schliesstAb === true));
}

/**
 * Alle Folgestände: jede mögliche Szene mit jeder möglichen Wahl (bei Proben beide Ausgänge), jeder Kauf beim Händler;
 * mit `teil3` auch jede gelungene Expedition und jedes Rezept der Werkbank (Zutaten weg, Ergebnis da).
 */
function folgen(a: Ausflugsstand, szenen: readonly AusflugSzeneDef[], teil3 = false): Ausflugsstand[] {
  const neu: Ausflugsstand[] = [];
  for (const sz of szenen) {
    if (!szeneMoeglich(sz, a)) continue;
    sz.wahl.forEach((w, i) => {
      if (!alleErfuellt(w.voraussetzungen, a)) return;
      neu.push(mitErgebnis(a, sz, i as 0 | 1, w.ergebnis));
      if (w.misslungen) neu.push(mitErgebnis(a, sz, i as 0 | 1, w.misslungen));
    });
  }
  for (const g of GEGENSTAND_IDS) {
    if (GEGENSTAENDE[g].herkunft.art === 'haendler' && !a.gegenstaende.includes(g)) neu.push(normiert({ ...a, gegenstaende: [...a.gegenstaende, g] }));
  }
  if (!teil3) return neu;
  for (const id of EXPEDITION_IDS) {
    const def = EXPEDITIONEN[id];
    if (!alleErfuellt(def.bekannt, a) || !def.braucht.every((g) => a.gegenstaende.includes(g))) continue;
    const e: ExpeditionErfolgDef = def.erfolg;
    neu.push(normiert({
      ...a, gegenstaende: [...new Set([...a.gegenstaende, ...(e.gegenstaende ?? [])])], geruechte: [...new Set([...a.geruechte, ...(e.geruecht ? [e.geruecht] : [])])],
    }));
  }
  for (const id of REZEPT_IDS) {
    const r = REZEPTE[id];
    if (!r.zutaten.every((g) => a.gegenstaende.includes(g))) continue;
    const ergebnis = gefertigterGegenstand(r.ergebnis);
    const ohne = a.gegenstaende.filter((g) => !(r.zutaten as readonly GegenstandId[]).includes(g));
    neu.push(normiert({ ...a, gegenstaende: ergebnis ? [...ohne, ergebnis] : ohne }));
  }
  return neu;
}

describe('Erreichbarkeit: keine Sackgasse, keine unerfüllbare Voraussetzung, kein Kreis', () => {
  it('jede Voraussetzung ist erfüllbar: vom Spielbeginn aus entsteht jede Tatsache, die eine Szene verlangt', () => {
    // Fixpunkt: Was eine mögliche Szene oder der Händler bringt, kommt hinzu. Ein Kreis bliebe unerreichbar.
    let a: Ausflugsstand = { erlebt: {}, geruechte: [], gegenstaende: [] };
    for (let runde = 0; runde < 50; runde++) {
      const vorher = schluessel(a);
      for (const f of folgen(a, AUSFLUG_SZENEN, true)) {
        a = normiert({
          erlebt: { ...a.erlebt, ...f.erlebt },
          geruechte: [...new Set([...a.geruechte, ...f.geruechte])], gegenstaende: [...new Set([...a.gegenstaende, ...f.gegenstaende])],
        });
      }
      if (schluessel(a) === vorher) break;
    }
    expect([...a.geruechte].sort()).toEqual([...GERUECHT_IDS].sort());
    expect([...a.gegenstaende].sort()).toEqual([...GEGENSTAND_IDS].sort());
    for (const id of SCHATZSUCHE_IDS) for (const s of SCHATZSUCHEN[id].schritte) expect(a.erlebt[s.id], s.id).toBeDefined();
    for (const id of ABENTEUER_IDS) for (const st of abenteuerDef(id).stationen) expect(a.erlebt[st.id], st.id).toBeDefined();
    // Teil 3: Die Szenen hinter gefertigten Schlüsseln werden erreicht, und jede Expedition ist irgendwann bekannt und ausgerüstet.
    for (const sz of WERKBANK_SZENEN) expect(a.erlebt[sz.id], sz.id).toBeDefined();
    for (const id of EXPEDITION_IDS) expect(alleErfuellt(EXPEDITIONEN[id].bekannt, a), id).toBe(true);
  });

  it('jede Schatzsuche lässt sich aus jedem erreichbaren Stand noch abschließen (auch nach misslungenen Proben)', () => {
    for (const id of SCHATZSUCHE_IDS) {
      const def: SchatzsucheDef = SCHATZSUCHEN[id];
      // Nur, was diese Schatzsuche betrifft: ihre Schritte und die Szenen, die ihre Gerüchte bringen.
      const eigene = new Set<string>([def.geruecht, ...def.karte.hinweise.flatMap((h) => (h.quelle.art === 'geruecht' ? [h.quelle.geruecht] : []))]);
      const szenen = AUSFLUG_SZENEN.filter((x) => def.schritte.some((s) => s.id === x.id)
        || x.wahl.some((w) => w.ergebnis.geruecht !== undefined && eigene.has(w.ergebnis.geruecht)));
      // Die Schritte verlangen nur Eigenes: ihr Gerücht, ihre Schritte, Gegenstände.
      for (const s of def.schritte) {
        for (const v of SZENE(s.id).voraussetzungen ?? []) {
          if (v.art === 'geruecht') expect(v.geruecht).toBe(def.geruecht);
          if (v.art === 'abgeschlossen' || v.art === 'erlebt') expect(def.schritte.some((x) => x.id === v.szene)).toBe(true);
        }
      }
      const start = normiert({ erlebt: {}, geruechte: [], gegenstaende: [] });
      const ziel = def.schritte.at(-1)!.id;
      const kanten = new Map<string, string[]>();
      const staende = new Map<string, Ausflugsstand>([[schluessel(start), start]]);
      const offen = [start];
      while (offen.length > 0) {
        const a = offen.pop()!;
        const k = schluessel(a);
        // Fremde Gerüchte, die eine Schlussstation für andere Ketten ausgibt (z. B. `handschuh`, `windharfe`), berühren diese Schatzsuche nicht.
        const nach = folgen(a, szenen).map((x) => normiert({ ...x, geruechte: x.geruechte.filter((g) => eigene.has(g)) }));
        kanten.set(k, nach.map(schluessel));
        for (const b of nach) {
          if (staende.has(schluessel(b))) continue;
          staende.set(schluessel(b), b);
          offen.push(b);
        }
      }
      // Rückwärts vom Ziel: von welchen Ständen aus ist der Schatz noch zu heben?
      const fertig = new Set([...staende].filter(([, a]) => a.erlebt[ziel] !== undefined).map(([k]) => k));
      expect(fertig.size, id).toBeGreaterThan(0);
      let gewachsen = true;
      while (gewachsen) {
        gewachsen = false;
        for (const [k, nach] of kanten) {
          if (!fertig.has(k) && nach.some((n) => fertig.has(n))) {
            fertig.add(k);
            gewachsen = true;
          }
        }
      }
      expect([...staende.keys()].filter((k) => !fertig.has(k)), id).toEqual([]);
    }
    for (const id of ABENTEUER_IDS) {
      const def = abenteuerDef(id);
      const ketten = kettenSzenen({ art: 'abenteuer', id });
      const eigeneIds = new Set(ketten.map((s) => s.id));
      // Externe Einstiegsbedingungen (Gerücht & fremde `nachStationen`) sind durch Test 1 vom Spielbeginn aus erreichbar;
      // hier wird die interne Sackgassenfreiheit jeder Kette (inkl. misslungener Proben & ungeordneter Gruppen) geprüft.
      const externeStationen = ketten.flatMap((s) => (s.voraussetzungen ?? [])
        .filter((v): v is Extract<typeof v, { art: 'abgeschlossen' }> => v.art === 'abgeschlossen' && !eigeneIds.has(v.szene))
        .map((v) => v.szene));
      const noetigeGegenstaende = new Set<string>(ketten.flatMap((s) => [
        ...(s.voraussetzungen ?? []), ...s.wahl.flatMap((w) => w.voraussetzungen ?? []),
      ].filter((v): v is Extract<typeof v, { art: 'gegenstand' }> => v.art === 'gegenstand').map((v) => v.gegenstand)));
      const erlebtStart = Object.fromEntries(externeStationen.map((szId) => [
        szId, { anzahl: 1, ersteWoche: 0, ersterDrache: 'D', gewaehlt: [], abgeschlossen: 0 },
      ]));
      const start = normiert({ erlebt: erlebtStart, geruechte: [def.geruecht], gegenstaende: [] });
      const ziel = def.stationen.at(-1)!.id;
      const kanten = new Map<string, string[]>();
      const staende = new Map<string, Ausflugsstand>([[schluessel(start), start]]);
      const offen = [start];
      while (offen.length > 0) {
        const a = offen.pop()!;
        const k = schluessel(a);
        const nach = folgen(a, ketten).map((x) => normiert({
          ...x,
          geruechte: x.geruechte.filter((g) => g === def.geruecht),
          gegenstaende: x.gegenstaende.filter((g) => noetigeGegenstaende.has(g)),
        }));
        kanten.set(k, nach.map(schluessel));
        for (const b of nach) {
          if (staende.has(schluessel(b))) continue;
          staende.set(schluessel(b), b);
          offen.push(b);
        }
      }
      const fertig = new Set([...staende].filter(([, a]) => a.erlebt[ziel] !== undefined).map(([k]) => k));
      expect(fertig.size, id).toBeGreaterThan(0);
      let gewachsen = true;
      while (gewachsen) {
        gewachsen = false;
        for (const [k, nach] of kanten) {
          if (!fertig.has(k) && nach.some((n) => fertig.has(n))) {
            fertig.add(k);
            gewachsen = true;
          }
        }
      }
      expect([...staende.keys()].filter((k) => !fertig.has(k)), id).toEqual([]);
    }
  }, 120_000); // durchsucht alle erreichbaren Stände (allein etwa 13 s); unter voller Testlast reichen die 30 s nicht
});

// ---------------------------------------------------------------- Karte lesen

const KARTEN_DEF = { gelaende: ['sand', 'fels', 'wiese'], landmarken: ['wrack', 'pfahl', 'felsnadel', 'kiefer'], hinweise: ['richtung', 'gelaende', 'nahe'] } as const;

describe('Karte lesen (Logik im Kern)', () => {
  it('erzeugt je Seed dieselbe Karte; mit allen Hinweisen eindeutig, mit den sicheren zwei bis wenige Stellen', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const k = erzeugeSchatzkarte(seed, KARTEN_DEF, 2);
      expect(erzeugeSchatzkarte(seed, KARTEN_DEF, 2)).toEqual(k);
      expect(k.gelaende).toHaveLength(KARTE_LESEN.breite * KARTE_LESEN.hoehe);
      expect(kandidaten(k, k.hinweise)).toEqual([k.schatz]);
      const ohne = kandidaten(k, k.hinweise.slice(0, 2)).length;
      expect(ohne).toBeGreaterThanOrEqual(2);
      expect(ohne).toBeLessThanOrEqual(KARTE_LESEN.ohneZusatzHoechstens);
      for (const h of k.hinweise) expect(hinweisText(k, h)).toMatch(/^Der Schatz liegt .+\.$/);
    }
  });

  it('jede Schatzsuche hat in jedem Spiel eine Karte', () => {
    for (let seed = 1; seed <= 100; seed++) for (const id of SCHATZSUCHE_IDS) expect(() => schatzkarte(seed, id)).not.toThrow();
  });

  it('die Aufgabe verrät den Schatz nicht; Ausschlüsse lassen ihn immer übrig; allein gelingt es nach wenigen Versuchen', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const k = erzeugeSchatzkarte(seed, KARTEN_DEF, 2);
      const a = kartenAufgabe(k, [0, 1], 0);
      expect(JSON.stringify(a)).not.toContain('schatz');
      expect(a.hinweise.map((h) => h.nummer)).toEqual([0, 1]);
      let versuche = 0;
      let gefunden = false;
      for (let ausschluss = 0; ausschluss <= 30 && !gefunden; ausschluss++) {
        const b = kartenAufgabe(k, [0, 1], ausschluss);
        expect(moeglicheStellen(b).some((l) => trifft(k, l))).toBe(true);
        expect(b.ausgeschlossen.some((l) => trifft(k, l))).toBe(false);
        versuche++;
        gefunden = trifft(k, grabeAllein(b, seed * 31 + ausschluss));
      }
      expect(gefunden).toBe(true);
      expect(versuche).toBeLessThanOrEqual(KARTE_LESEN.ohneZusatzHoechstens);
      // Mit allen Hinweisen bleibt genau die richtige Stelle.
      expect(moeglicheStellen(kartenAufgabe(k, [0, 1, 2], 0))).toEqual([k.schatz]);
    }
  });

  it('Zeiger, Notizen und Grabung mit Maus und Tastatur; Gründe beim Graben', () => {
    const k = erzeugeSchatzkarte(7, KARTEN_DEF, 2);
    const a = kartenAufgabe(k, [0, 1], 1);
    let g = starteGrabung(a);
    g = bewegeZeiger(a, g, 'links');
    for (let i = 0; i < 10; i++) g = bewegeZeiger(a, g, 'hoch');
    expect(g.zeiger.zeile).toBe(0);
    g = notiere(a, g);
    expect(g.notizen).toEqual([g.zeiger]);
    expect(notiere(a, g).notizen).toEqual([]);
    expect(pruefeGrabung(a, g, { spalte: 99, zeile: 0 })).toMatch(/nicht auf der Karte/);
    expect(pruefeGrabung(a, g, k.landmarken[0]!.lage)).toMatch(/Wahrzeichen/);
    expect(pruefeGrabung(a, g, a.ausgeschlossen[0]!)).toMatch(/Spürnase/);
    expect(grabe(a, g, k.landmarken[0]!.lage)).toEqual(g);
    const ziel = moeglicheStellen(a)[0]!;
    const fertig = grabe(a, zeigeAuf(a, g, ziel));
    expect(fertig.gegraben).toEqual(ziel);
    expect(bewegeZeiger(a, fertig, 'runter')).toEqual(fertig);
    expect(pruefeGrabung(a, fertig, ziel)).toMatch(/schon gegraben/);
  });
});

// ---------------------------------------------------------------- Proben

describe('Proben in Szenen', () => {
  /** Stand mit laufendem Ausflug in der Szene und `versuch` früheren Versuchen; dazu die Aufgabe der Probe. */
  function probe(s: Spielstand, a: string, szene: string, versuch = 0) {
    const t = { ...inSzene(s, a, szene), ausfluege: { ...s.ausfluege, erlebt: versuch > 0 ? { [szene]: { anzahl: versuch, ersteWoche: 0, ersterDrache: a, gewaehlt: [0] } } : {} } };
    return { stand: t, aufgabe: ausflugsProbe(t, 0)! };
  }

  it('Schwelle aus einem Bezugsdrachen: starke Drachen schaffen sie allein öfter als schwache; die Einschätzung sagt es vorher', () => {
    for (const szene of ['reiter-keller', 'krone-klamm']) {
      const quote = (entwicklung: number) => {
        let n = 0;
        for (let seed = 1; seed <= 12; seed++) {
          const g = gestuet(seed, entwicklung);
          const p = probe(g.s, g.a, szene);
          const gelungen = waehleImAusflug(p.stand, 0, 'allein').ergebnis.probe!.gelungen;
          // Die Einschätzung sagt den Lauf allein voraus.
          expect(p.aufgabe.art === 'disziplin' && p.aufgabe.einschaetzung === 'schwer').toBe(!gelungen);
          if (gelungen) n++;
        }
        return n;
      };
      const schwach = quote(0.25);
      const stark = quote(1);
      expect(stark, szene).toBeGreaterThan(schwach);
      // Ranken (ADR 0045): allein fallen alle drei nur mit genug starken Treffern; auch ein starker Drache verfehlt mal.
      expect(stark, szene).toBeGreaterThanOrEqual(8);
    }
  });

  it('dieselbe Aufgabe je Versuch; ohne Probe keine Aufgabe; misslungen schließt nicht ab und bringt nichts', () => {
    const { s, a } = gestuet(3, 0.25);
    const p = probe(s, a, 'krone-klamm');
    expect(ausflugsProbe(p.stand, 0)).toEqual(p.aufgabe);
    expect(ausflugsProbe(p.stand, 1)).toBeNull();
    expect(ausflugsProbe(s, 0)).toBeNull();
    expect(probe(s, a, 'krone-klamm', 1).aufgabe).not.toEqual(p.aufgabe);
    const r = waehleImAusflug(p.stand, 0);
    expect(r.ergebnis.probe).toMatchObject({ gelungen: false, allein: true });
    expect(r.ergebnis.text).toMatch(/Ein andermal/);
    expect(r.stand.ausfluege.erlebt['krone-klamm']!.abgeschlossen).toBeUndefined();
    expect(r.stand.ausfluege.gegenstaende).toEqual([]);
  });

  it('Ausklang nach der Probe (K9): folgt gelungen wie misslungen am selben Tag, Text je Ausgang, danach endet der Tag', () => {
    for (const [szene, ausklang] of [['reiter-keller', 'reiter-burghof'], ['krone-klamm', 'krone-horst']] as const) {
      const texte = new Map<boolean, Set<string>>([[true, new Set()], [false, new Set()]]);
      for (let seed = 1; seed <= 8; seed++) {
        for (const entwicklung of [0.25, 1]) {
          const g = gestuet(seed, entwicklung);
          const r = waehleImAusflug(probe(g.s, g.a, szene).stand, 0, 'allein');
          expect(r.ergebnis.folge?.szeneId, szene).toBe(ausklang);
          texte.get(r.ergebnis.probe!.gelungen)!.add(r.ergebnis.folge!.text);
          const weiter = waehleImAusflug(r.stand, 0);
          expect(weiter.ergebnis.folge).toBeNull();
          expect(laufenderAusflug(weiter.stand)).toBeNull();
        }
      }
      const [gelungen, misslungen] = [[...texte.get(true)!], [...texte.get(false)!]];
      expect(gelungen.length, szene).toBeGreaterThan(0);
      expect(misslungen.length, szene).toBeGreaterThan(0);
      expect(gelungen.some((t) => misslungen.includes(t)), szene).toBe(false);
    }
  });

  it('Ausklänge (K9): Auf jede misslungene Probe einer Kette folgt einer; gelungen folgt derselbe oder die nächste Station; keine seiner Wahlen schließt ab oder hat eine Probe', () => {
    const ausklaenge = new Set<string>();
    for (const szene of AUSFLUG_SZENEN) {
      for (const w of szene.wahl) {
        if (!w.misslungen) continue;
        // Alltag und Werkbank haben keine Kette, in der der Tag weitergeht
        if (!SZENEN_KETTEN.some((k) => k.szenen.includes(szene))) continue;
        expect(w.misslungen.folge, szene.id).toBeDefined();
        expect(w.ergebnis.folge, szene.id).toBeDefined();
        if (!w.misslungen.folge) continue;
        ausklaenge.add(w.misslungen.folge);
      }
    }
    expect([...ausklaenge]).toEqual(expect.arrayContaining(['horn-scharte-heimweg', 'krone-horst', 'reiter-burghof', 'gruft-begegnung-ausklang']));
    for (const id of ausklaenge) {
      const def = AUSFLUG_SZENEN.find((x) => x.id === id)!;
      expect(def.nurUeberSpur, id).toBe(true);
      for (const w of def.wahl) {
        expect(w.ergebnis.schliesstAb, id).toBeUndefined();
        expect(w.probe, id).toBeUndefined();
      }
    }
  });

  it('Fehlversuchs-Erleichterung ist gedeckelt (maxErleichterung) und greift nicht im Grauschwinge-Finale', () => {
    for (const szene of ['reiter-keller', 'krone-klamm']) {
      const { s, a } = gestuet(1, 0.25);
      const v0 = probe(s, a, szene, 0).aufgabe;
      const v1 = probe(s, a, szene, 1).aufgabe;
      const v100 = probe(s, a, szene, 100).aufgabe;
      if (v0.art !== 'disziplin' || v1.art !== 'disziplin' || v100.art !== 'disziplin') throw new Error('Disziplinprobe erwartet');
      expect(v0.schwierigkeit - v1.schwierigkeit).toBe(PROBE.erleichterungJeVersuch);
      expect(v0.schwierigkeit - v100.schwierigkeit).toBe(PROBE.maxErleichterung);
      expect(v100.schwierigkeit).toBeGreaterThan(PROBE.mindestSchwierigkeit);
    }
    // Bodenwert bleibt für sehr leichte Proben gewahrt; mit erlaubt=false gibt es keinen Nachlass.
    expect(probenSchwierigkeit(12, 1)).toBe(PROBE.mindestSchwierigkeit);
    expect(probenSchwierigkeit(40, 10, false)).toBe(40);
  });

  it('gespielt: das Ergebnis des Minispiels zählt und wird geprüft; ein bester Lauf gelingt auch dem schwachen Drachen beim ersten Mal nicht immer', () => {
    const { s, a } = gestuet(4, 0.6);
    const t = inSzene(s, a, 'krone-klamm');
    const p = ausflugsProbe(t, 0)!;
    if (p.art !== 'disziplin' || p.disziplin !== 'rennen') throw new Error('Rennprobe erwartet');
    // Die Probe ist kurz: höchstens etwa zwanzig Sekunden.
    expect(p.bezug.sauber).toBeLessThan(25);
    expect(waehleImAusflug(t, 0, { zeit: p.schwelle }).ergebnis.probe).toMatchObject({ gelungen: true, allein: false, ergebnis: p.schwelle });
    expect(waehleImAusflug(t, 0, { zeit: p.schwelle + 5 }).ergebnis.probe).toMatchObject({ gelungen: false });
    expect(() => waehleImAusflug(t, 0, { zeit: 0.5 })).toThrow(/zu schnell/);
    expect(() => waehleImAusflug(t, 0, { punkte: 3 })).toThrow(/Zeit/);
    expect(() => waehleImAusflug(t, 0, { grabung: { spalte: 0, zeile: 0 } })).toThrow(/Karte lesen/);
    expect(pruefeAusflugswahl(t, 1, { zeit: 10 })).toMatch(/keine Probe/);
    expect(pruefeAusflugswahl(t, 1, 'allein')).toBeNull();
    const z = inSzene(s, a, 'reiter-keller');
    const q = ausflugsProbe(z, 0)!;
    if (q.art !== 'disziplin' || q.disziplin !== 'zielschiessen') throw new Error('Schießprobe erwartet');
    expect(q.aufgabe.ziele).toHaveLength(3);
    // Ranken (ADR 0045): Alle drei müssen fallen, 4 Schüsse, ein Mindest-Ring; keine Punktzahl als Ziel.
    expect(q).toMatchObject({ mass: 'ziele', schwelle: 3, aufgabe: { schuesse: 4 } });
    expect(q.aufgabe.mindestRing).toBeGreaterThanOrEqual(5);
    expect(waehleImAusflug(z, 0, { gefallen: 3 }).ergebnis.probe).toMatchObject({ gelungen: true, mass: 'ziele', ergebnis: 3, schwelle: 3 });
    expect(waehleImAusflug(z, 0, { gefallen: 2 }).ergebnis.probe).toMatchObject({ gelungen: false, ergebnis: 2 });
    expect(() => waehleImAusflug(z, 0, { punkte: 30 })).toThrow(/Ziele/);
    expect(() => waehleImAusflug(z, 0, { gefallen: 4 })).toThrow(/Ziele/);
    // Firn (ADR 0045, Auftraggeber 2026-12-07): drei Eisstücke auf dem Boden des Kraters, windstill, wie die Ranken.
    const f = ausflugsProbe(inSzene(s, a, 'stern-krater'), 1)!;
    if (f.art !== 'disziplin' || f.disziplin !== 'zielschiessen') throw new Error('Schießprobe erwartet');
    expect(f).toMatchObject({ kulisse: 'firn', mass: 'ziele', schwelle: 3, aufgabe: { aufstellung: 'stehend', schuesse: 4, wind: { staerke: 0 } } });
    expect(f.aufgabe.mindestRing).toBe(q.aufgabe.mindestRing);
    expect(waehleImAusflug(inSzene(s, a, 'stern-krater'), 1, { gefallen: 2 }).ergebnis.probe).toMatchObject({ gelungen: false, ergebnis: 2 });
  });

  it('die Glocke trägt jeder Drache zu Fuß: Bodenrennen ohne Tore, auch für Flieger (P1)', () => {
    for (const art of ['wyvern', 'himmelsdrache', 'glutdrache'] as const) {
      const g = fuegeTierHinzu(reich(leeresGestuet(2)), { art, geschlecht: 'weiblich', entwicklung: 1, aenderung: { bindung: 60, rufname: 'Hall' } });
      const p = ausflugsProbe(inSzene(g.stand, g.id, 'glocke-schlucht'), 0)!;
      if (p.art !== 'disziplin' || p.disziplin !== 'rennen') throw new Error('Rennprobe erwartet');
      expect(p).toMatchObject({ kulisse: 'nebelschlucht', strecke: { rennklasse: 'boden', tore: [], schrittmacher: 'ohne' } });
      expect(p.strecke.brocken.length).toBeGreaterThan(0);
    }
    // Die Schlucht-Probe geht im Flug (Q1).
    const w = fuegeTierHinzu(reich(leeresGestuet(2)), { art: 'wyvern', geschlecht: 'weiblich', entwicklung: 1 });
    const q = ausflugsProbe(inSzene(w.stand, w.id, 'krone-klamm'), 0)!;
    expect(q).toMatchObject({ kulisse: 'schlucht', strecke: { rennklasse: 'flug', tore: [] } });
  });

  it('Flugproben nur mit einem Drachen, der fliegt (Q1): gesperrt mit Grund, jede Szene hat eine Wahl ohne Flug', () => {
    const imFlug = (w: AusflugSzeneDef['wahl'][number]): boolean => {
      if (w.probe?.art !== 'disziplin') return false;
      const a = PROBEN_KULISSEN[w.probe.kulisse].aufgabe;
      return a.disziplin === 'rennen' && RENNKLASSEN[a.rennklasse].flugfaehig;
    };
    // Alle Abenteuerketten und Schatzsuchen: Klamm, Kristallspalte, Windscharte, Brandung, Hafenausfahrt.
    const szenen = AUSFLUG_SZENEN.filter((x) => x.wahl.some(imFlug));
    expect(new Set(szenen.flatMap((x) => x.wahl.filter(imFlug).map((w) => w.probe?.art === 'disziplin' && w.probe.kulisse))))
      .toEqual(new Set(['schlucht', 'kristallspalte', 'windscharte', 'brandung', 'hafenausfahrt']));
    const laeufer = fuegeTierHinzu(reich(leeresGestuet(3)), { art: 'lindwurm', geschlecht: 'weiblich', entwicklung: 1, aenderung: { bindung: 60, rufname: 'Kiesel' } });
    const flieger = fuegeTierHinzu(laeufer.stand, { art: 'wyvern', geschlecht: 'weiblich', entwicklung: 1, aenderung: { bindung: 60, rufname: 'Böe' } });
    expect(kannFliegen(phaenotypVon(flieger.stand.drachen[laeufer.id]!).aussehen)).toBe(false);
    expect(kannFliegen(phaenotypVon(flieger.stand.drachen[flieger.id]!).aussehen)).toBe(true);
    for (const sz of szenen) {
      // Die Kette wartet ohne Flieger: Eine andere Wahl ohne Flug steht jedem Drachen offen (ohne Wesen, Wert, Gegenstand).
      const andere = sz.wahl.findIndex((w) => !imFlug(w) && !w.oeffnetDurch && !w.voraussetzungen);
      expect(andere, sz.id).toBeGreaterThanOrEqual(0);
      const s = inSzene(flieger.stand, laeufer.id, sz.id);
      const szene = laufenderAusflug(s)!;
      expect(pruefeAusflugswahl(s, andere), sz.id).toBeNull();
      const f = inSzene(flieger.stand, flieger.id, sz.id);
      sz.wahl.forEach((w, i) => {
        if (!imFlug(w)) return;
        const gesperrt = szene.wahl.find((x) => x.index === i)!;
        expect(gesperrt, sz.id).toMatchObject({ moeglich: false, gesperrt: 'Kiesel kann nicht fliegen, und diese Probe geht nur im Flug.' });
        expect(pruefeAusflugswahl(s, i)).toBe(gesperrt.gesperrt);
        expect(() => waehleImAusflug(s, i, 'allein'), sz.id).toThrow(/kann nicht fliegen/);
        // Mit einem Flieger bleibt das Abenteuer lösbar: Die Flugwahl ist offen und die Probe geht im Flug.
        expect(laufenderAusflug(f)!.wahl.find((x) => x.index === i)!.gesperrt, sz.id).toBeNull();
        expect(ausflugsProbe(f, i), sz.id).toMatchObject({ strecke: { rennklasse: 'flug' } });
      });
    }
    // Am Boden läuft jeder, auch ein Flieger (Nebelschlucht, P1).
    expect(laufenderAusflug(inSzene(flieger.stand, flieger.id, 'glocke-schlucht'))!.wahl[0]!.gesperrt).toBeNull();
    expect(laufenderAusflug(inSzene(flieger.stand, laeufer.id, 'glocke-schlucht'))!.wahl[0]!.gesperrt).toBeNull();
  });

  it('Renn-Proben ohne Hilfen (Q2): In der Nebelschlucht liegen keine Sonnensteine, sonst Thermik bzw. Sonnensteine', () => {
    expect(PROBEN_KULISSEN.nebelschlucht.aufgabe.hilfen).toBe('ohne');
    for (const [kulisse, k] of Object.entries(PROBEN_KULISSEN)) {
      const def = k.aufgabe;
      if (def.disziplin !== 'rennen') continue;
      for (const seed of [1, 2, 3, 4, 5]) {
        const s = kurzeStrecke(seed * 7919, def, def.rennklasse);
        expect(s.hilfen, kulisse).toBe(def.hilfen);
        expect(s.thermiken.length > 0, `${kulisse} ${seed}`).toBe(STRECKENHILFEN[def.hilfen].hilfen);
      }
    }
  });

  it('Renn-Proben mit Schwellen-Zuschlag (P7): „mittel“ besteht meist, ein gleich starker Drache allein noch', () => {
    // Drache gleich stark wie die Schwierigkeit, simulierter Pilot „mittel“ auf der kurzen Strecke der Probe, 40 Seeds.
    const N = 40;
    for (const [kulisse, k] of Object.entries(PROBEN_KULISSEN)) {
      const def = k.aufgabe;
      if (def.disziplin !== 'rennen') continue;
      expect(P_SAUBER + def.schwellenZuschlag, kulisse).toBeLessThan(ASSISTENZ_P);
      const rennklasse = def.rennklasse;
      for (const sw of [36, 40]) {
        const ref: Rennwerte = { geschwindigkeit: sw, wendigkeit: sw, ausdauer: sw, staerke: sw, panzerung: sw, masse: RENNKLASSEN[rennklasse].masseSchwelle };
        const fw = rennlauf.fahrwerte(ref, rennwert(ref, def.strecke, rennklasse), rennklasse);
        let bestanden = 0;
        for (let seed = 1; seed <= N; seed++) {
          const s = kurzeStrecke(seed * 7919, def, rennklasse);
          const z = rennlauf.simuliere(s, fw, rennlauf.erzeugePilot('mittel', s, fw, seed));
          if (pAusErgebnis('rennen', alsLeistung('rennen', rennlauf.bezugszeiten(s, fw)), rennlauf.rennzeit(z)) >= P_SAUBER + def.schwellenZuschlag) bestanden++;
        }
        expect(bestanden / N, `${kulisse} ${rennklasse} ${sw}`).toBeGreaterThanOrEqual(0.8);
        expect(bestanden / N, `${kulisse} ${rennklasse} ${sw}`).toBeLessThanOrEqual(0.98);
      }
    }
  });
});

// ---------------------------------------------------------------- Ablauf einer Schatzsuche

describe('Eine Schatzsuche Schritt für Schritt (Wrack in der Bucht)', () => {
  it('Gerücht → Seil → Wrack → Spaten → Grabung (erst daneben, dann richtig) → Kompass in der Vitrine', () => {
    let { s, a } = gestuet(5);
    expect(abenteuerbuch(s).seiten).toEqual([]);
    // 1. Der Fischer erzählt vom Wrack.
    s = waehleImAusflug(inSzene(s, a, 'kueste-fischer'), 1).stand;
    expect(s.ausfluege.geruechte).toEqual(['wrack']);
    const seite = abenteuerbuchSeite(s, 'kueste')!;
    const eintrag = seite.eintraege.find((e) => e.art === 'schatzsuche')!;
    expect(eintrag).toMatchObject({ zustand: 'geruecht', neu: true, naechste: [{ ziel: 'kueste', titel: null, fehlt: ['Seil'], fehltIds: ['seil'] }], schritte: [] });
    // Ohne Seil kommt das Wrack nicht: am Ziel nur Alltägliches.
    expect(szeneMoeglich(SZENE('wrack-ebbe'), s.ausfluege)).toBe(false);
    // 2. Seil und Spaten beim Händler.
    expect(pruefeGegenstandkauf(s, 'seekarte')).toMatch(/nicht zu kaufen/);
    const geld = s.gestuet.geld;
    s = kaufeGegenstand(kaufeGegenstand(s, 'seil'), 'spaten');
    expect(s.gestuet.geld).toBe(geld - 65);
    expect(ausruestung(s).map((g) => g.id)).toEqual(['seil', 'spaten']);
    expect(pruefeGegenstandkauf(s, 'seil')).toMatch(/schon/);
    // 3. Am Ziel kommt der Schritt vor allem anderen.
    s = naechsteSaison(s);
    const b = beginneAusflug(s, a, 'kueste');
    expect(b.szene.szeneId).toBe('wrack-ebbe');
    s = waehleImAusflug(b.stand, 0).stand;
    expect(s.ausfluege.gegenstaende).toContain('seekarte');
    expect(s.ausfluege.erlebt['wrack-ebbe']!.abgeschlossen).toBe(s.woche);
    // 4. Grabung: Karte lesen.
    s = naechsteSaison(s);
    const g = beginneAusflug(s, a, 'kueste');
    expect(g.szene.szeneId).toBe('wrack-sandbank');
    expect(g.szene.wahl[0]!.probe).toEqual({ name: 'Karte lesen', art: 'karte' });
    const p = ausflugsProbe(g.stand, 0)!;
    if (p.art !== 'karte') throw new Error('Karte erwartet');
    expect(p.karte.hinweise.map((h) => h.nummer)).toEqual([0, 1]);
    expect(p.quellen).toEqual(['Seekarte des Kapitäns', 'Seekarte des Kapitäns', 'Gerücht']);
    const k = schatzkarte(g.stand.zufall.seed, 'wrack');
    const falsch = kartelesen.moeglicheStellen(p.karte).find((l) => !trifft(k, l))!;
    const daneben = waehleImAusflug(g.stand, 0, { grabung: falsch });
    expect(daneben.ergebnis.probe).toMatchObject({ gelungen: false, gegraben: falsch });
    expect(daneben.stand.ausfluege.erlebt['wrack-sandbank']!.abgeschlossen).toBeUndefined();
    expect(besitztFundstueck(daneben.stand, 'kompass')).toBe(false);
    // Nächster Versuch: dieselbe Karte, eine falsche Stelle weniger.
    expect(daneben.ergebnis.folge?.szeneId).toBe('wrack-sandbank-ausklang');
    s = naechsteSaison(waehleImAusflug(daneben.stand, 0).stand);
    const g2 = beginneAusflug(s, a, 'kueste');
    const p2 = ausflugsProbe(g2.stand, 0)!;
    if (p2.art !== 'karte') throw new Error('Karte erwartet');
    expect(p2.versuch).toBe(1);
    expect(p2.karte.ausgeschlossen.length).toBe(p.karte.ausgeschlossen.length + 1);
    const richtig = waehleImAusflug(g2.stand, 0, { grabung: k.schatz });
    expect(richtig.ergebnis.probe).toMatchObject({ gelungen: true });
    // Am selben Tag der Schlussschritt (C3): Er bringt den Kompass.
    expect(richtig.ergebnis.folge?.szeneId).toBe('wrack-kompass');
    expect(besitztFundstueck(richtig.stand, 'kompass')).toBe(false);
    const schluss = waehleImAusflug(richtig.stand, 1);
    s = schluss.stand;
    expect(schluss.ergebnis.wirkungen.join(' ')).toMatch(/Messingkompass/);
    expect(trophaeenzimmer(s).vitrine.stuecke.some((x) => x.stueck.art === 'fundstueck' && x.stueck.id === 'kompass')).toBe(true);
    // 5. Buch und Karte: abgeschlossen, mit Schatz und Finder.
    const fertig = abenteuerbuchSeite(s, 'kueste')!.eintraege.find((e) => e.art === 'schatzsuche')!;
    expect(fertig).toMatchObject({
      zustand: 'abgeschlossen', naechste: [], funde: ['Seekarte des Kapitäns'],
      schatz: { id: 'kompass', seltenheit: 'selten', drachenId: a, drache: 'Asche' },
    });
    // Mit dem Wrack kennt das Gestüt die Expedition zu den Nordklippen (Teil 3); sie steht auf der Karte an der Küste.
    expect(karte(s).kueste).toEqual({
      zustand: 'abgeschlossen', angeboten: true, gehoben: ['wrack'], offen: false,
      expeditionen: [{ id: 'nordklippen', name: 'Die Nordklippen', zustand: 'geruecht', unterwegs: false, offen: true }],
    });
    // Danach kommt der Schritt nicht wieder; die Küste bietet wieder Alltägliches.
    expect(SCHATZSUCHEN.wrack.schritte.every((x) => !szeneMoeglich(SZENE(x.id), s.ausfluege))).toBe(true);
    expect(beginneAusflug(naechsteSaison(s), a, 'kueste').szene.szeneId).not.toMatch(/^wrack/);
  });

  it('ohne Spiel: ein trainierter Drache sucht allein und findet den Schatz nach wenigen Versuchen', () => {
    for (const id of SCHATZSUCHE_IDS) {
      let { s, a } = gestuet(6, 0.8);
      const def: SchatzsucheDef = SCHATZSUCHEN[id];
      const gegenstaende = [...new Set(def.schritte.flatMap((x) => x.braucht ?? []))] as GegenstandId[];
      for (const g of gegenstaende) s = kaufeGegenstand(s, g);
      s = { ...s, ausfluege: { ...s.ausfluege, geruechte: [def.geruecht] } };
      let versuche = 0;
      while (!besitztFundstueck(s, def.fund) && versuche < 25) {
        const ziel = def.schritte.find((x) => s.ausfluege.erlebt[x.id]?.abgeschlossen === undefined)!.ziel;
        s = naechsteSaison(s);
        const b = beginneAusflug(s, a, ziel);
        expect(def.schritte.some((x) => x.id === b.szene.szeneId)).toBe(true);
        let r = waehleImAusflug(b.stand, 0, 'allein');
        while (r.ergebnis.folge) r = waehleImAusflug(r.stand, 0, 'allein');
        s = r.stand;
        versuche++;
      }
      expect(besitztFundstueck(s, def.fund), id).toBe(true);
      expect(versuche).toBeLessThan(15);
      expect(karte(s)[def.ziel].zustand).toBe('abgeschlossen');
    }
  });
});

describe('Ein neugieriger Spieler', () => {
  it('findet mit drei Ausflügen je Jahreszeit alle vier Schätze in wenigen Jahren, nur mit dem, was das Buch zeigt', () => {
    const jahreszeiten: number[] = [];
    for (let seed = 1; seed <= 6; seed++) {
      let { s, a } = gestuet(seed, 0.8);
      const zufall = erzeugeZufall(seed);
      let n = 0;
      while (SCHATZSUCHE_IDS.some((id) => !besitztFundstueck(s, SCHATZSUCHEN[id].fund)) && n < 60) {
        s = naechsteSaison(s);
        n++;
        for (let tag = 0; tag < 3; tag++) {
          const eintraege = abenteuerbuch(s).seiten.flatMap((x) => x.eintraege);
          // Was das Buch als fehlend nennt, kauft er beim Händler.
          for (const e of eintraege) {
            if (e.art !== 'schatzsuche') continue;
            for (const name of e.naechste.flatMap((x) => x.fehlt)) {
              const g = gegenstandsAngebot(s).find((x) => x.name === name && x.grund === null);
              if (g) s = kaufeGegenstand(s, g.id);
            }
          }
          const weiter = eintraege.flatMap((e) => (e.art === 'schatzsuche' ? e.naechste.filter((x) => x.fehlt.length === 0).map((x) => x.ziel) : []));
          const offen = ausflugsziele(s, a).filter((z) => z.grund === null && (abenteuerbuchSeite(s, z.id)?.mehrZuEntdecken ?? true));
          const ziel = weiter[0] ?? zufall.auswahl(offen.length > 0 ? offen : ausflugsziele(s, a).filter((z) => z.grund === null)).id;
          const b = beginneAusflug(s, a, ziel);
          let aktuell: typeof b.szene | null = b.szene;
          s = b.stand;
          while (aktuell) {
            const moeglich = aktuell.wahl.filter((w) => w.moeglich);
            const wahl = moeglich.find((w) => w.probe !== null)?.index
              ?? moeglich.find((w) => wahlAn(SZENE(aktuell!.szeneId), w.index)?.ergebnis.schliesstAb)?.index
              ?? zufall.auswahl(moeglich).index;
            const r = waehleImAusflug(s, wahl, 'allein');
            s = r.stand;
            aktuell = r.ergebnis.folge;
          }
        }
      }
      jahreszeiten.push(n);
    }
    // Vier Jahreszeiten sind ein Spieljahr; mit den zusätzlichen L5-Gerücht-Szenen (27–32 Alltagsszenen) gemessen 22–29.
    expect(Math.max(...jahreszeiten), JSON.stringify(jahreszeiten)).toBeLessThanOrEqual(34);
  });
});

// ---------------------------------------------------------------- Abenteuerbuch

describe('Abenteuerbuch', () => {
  it('Unbekanntes bleibt unsichtbar; erlebte Szenen mit dem ersten Mal; „mehr zu entdecken“; neu bis gelesen', () => {
    let { s, a } = gestuet(8);
    expect(pruefeAbenteuerbuchSeite(s, 'wald')).toMatch(/leer/);
    expect(pruefeAbenteuerbuchSeite(s, 'mond')).toMatch(/gibt es nicht/);
    s = waehleImAusflug(inSzene(s, a, 'wald-pilze'), 0).stand;
    const buch = abenteuerbuch(s);
    expect(buch.seiten.map((x) => x.ziel)).toEqual(['wald']);
    const wald = buch.seiten[0]!;
    expect(wald).toMatchObject({ besucht: true, mehrZuEntdecken: true, neu: true });
    expect(wald.eintraege).toEqual([expect.objectContaining({
      art: 'szene', szeneId: 'wald-pilze', zustand: 'erlebt', anzahl: 1, erstesMal: { woche: s.woche, drachenId: a, drache: 'Asche' }, neu: true,
    })]);
    // Keine Szene, keine Schatzsuche, die noch niemand kennt.
    expect(JSON.stringify(buch)).not.toMatch(/koehlerin|Köhlerin|eichhoernchen/);
    expect(buch.neu).toBe(1);
    const gelesen = liesAbenteuerbuchSeite(s, 'wald');
    expect(abenteuerbuch(gelesen).neu).toBe(0);
    expect(liesAbenteuerbuchSeite(gelesen, 'wald')).toBe(gelesen);
    // Das Gerücht der Köhlerin macht die Schatzsuche sichtbar und den Eintrag neu.
    s = waehleImAusflug(inSzene(gelesen, a, 'wald-baumstamm'), 0).stand;
    const mitGeruecht = abenteuerbuchSeite(s, 'wald')!;
    expect(mitGeruecht.eintraege[0]).toMatchObject({
      art: 'schatzsuche', id: 'koehlerin', zustand: 'geruecht', neu: true, geruechte: [GERUECHTE.koehlerin.text],
      naechste: [{ ziel: 'wald', fehlt: [] }],
    });
    expect(mitGeruecht.eintraege.find((e) => e.art === 'szene' && e.szeneId === 'wald-pilze')!.neu).toBe(false);
    // Ein Hinweis-Gerücht von anderswo erscheint auf der Seite der Schatzsuche.
    s = waehleImAusflug(inSzene(s, a, 'bergsee-bad'), 1).stand;
    const mitHinweis = abenteuerbuchSeite(s, 'wald')!.eintraege[0]!;
    expect(mitHinweis.art === 'schatzsuche' && mitHinweis.geruechte).toEqual([GERUECHTE.koehlerin.text, GERUECHTE.meilerquelle.text]);
    // Ein Ziel, von dem man nur gehört hat, hat schon eine Seite (Schatzsuche), ist aber nicht besucht.
    s = waehleImAusflug(inSzene(s, a, 'nebelinseln-landung'), 1).stand;
    expect(abenteuerbuchSeite(s, 'nebelinseln')).toMatchObject({ besucht: true });
    expect(karte(s).nebelinseln).toMatchObject({ zustand: 'besucht', offen: true });
    expect(karte(s).ruinen).toEqual({ zustand: 'unbekannt', angeboten: true, gehoben: [], offen: false, expeditionen: [] });
  });

  it('Speichern und Laden: Gerüchte, Gegenstände und Gelesenes bleiben; fehlt das Gelesene, ist alles neu', () => {
    let { s, a } = gestuet(9);
    s = waehleImAusflug(inSzene(s, a, 'kueste-fischer'), 1).stand;
    s = liesAbenteuerbuchSeite(kaufeGegenstand(s, 'laterne'), 'kueste');
    const geladen = deserialisiere(serialisiere(s));
    expect(geladen.ausfluege).toEqual(s.ausfluege);
    expect(abenteuerbuch(geladen).neu).toBe(0);
    const { gelesen: _, ...ohne } = s.ausfluege;
    expect(abenteuerbuch({ ...s, ausfluege: ohne }).neu).toBeGreaterThan(0);
  });
});

describe('Händler', () => {
  it('verkauft Alltägliches mit Preis; Funde nie; ohne Geld kein Kauf', () => {
    const { s } = gestuet(10);
    const angebot = gegenstandsAngebot(s);
    expect(angebot.map((g) => g.id)).toEqual(GEGENSTAND_IDS.filter((g) => GEGENSTAENDE[g].herkunft.art === 'haendler'));
    expect(angebot.every((g) => g.preis! > 0 && g.grund === null && !g.besessen)).toBe(true);
    const arm = { ...s, gestuet: { ...s.gestuet, geld: 10 } };
    expect(pruefeGegenstandkauf(arm, 'laterne')).toMatch(/Geld/);
    expect(() => kaufeGegenstand(arm, 'laterne')).toThrow(/Geld/);
    expect(pruefeGegenstandkauf(s, 'zauberstab')).toMatch(/gibt es nicht/);
  });
});

describe('Alltägliche Szenen bleiben, wie sie waren', () => {
  it('Szenen mit Gerücht wirken wie vorher und geben das Gerücht nur einmal', () => {
    const { s, a } = gestuet(11);
    const einmal = waehleImAusflug(inSzene(s, a, 'kueste-fischer'), 1);
    const geruechtZeile = (z: string) => z.startsWith('Neues Gerücht im Abenteuerbuch');
    expect(einmal.ergebnis.wirkungen.filter(geruechtZeile)).toHaveLength(1);
    const zweimal = waehleImAusflug(inSzene(naechsteSaison(einmal.stand), a, 'kueste-fischer'), 1);
    expect(zweimal.ergebnis.wirkungen.filter(geruechtZeile)).toHaveLength(0);
    expect(zweimal.stand.ausfluege.geruechte).toEqual(['wrack']);
    expect(ALLTAGSSZENEN.every((x) => (x.voraussetzungen ?? []).every((v) => v.art === 'mindestPhase' || v.art === 'gegendBekannt' || v.art === 'jahreszeit' || (v.art === 'nicht' && v.voraussetzung.art === 'jahreszeit')))).toBe(true);
    expect(laufenderAusflug(zweimal.stand)).toBeNull();
  });

  it('halbwüchsige Jungtiere dürfen mit: Proben gelingen auch ihnen allein irgendwann', () => {
    // Auftraggeber 2026-12-07 (ADR 0045, alle Ziele statt Punktzahl): Ein halbwüchsiger Drache (Entwicklung 0,3) brennt
    // die Ranken allein nach einigen Versuchen weg (4 Schüsse, Mindest-Ring aus der Schwierigkeit).
    const { s: s0 } = gestuet(12);
    const jung = fuegeTierHinzu(s0, { geschlecht: 'maennlich', alter: 8, entwicklung: 0.3, aenderung: { bindung: 30 } });
    const s = aendereDrache(jung.stand, jung.id, { rufname: 'Funke' });
    let versuch = 0;
    for (; versuch < 30; versuch++) {
      const t: Spielstand = { ...inSzene(s, jung.id, 'reiter-keller'), ausfluege: { ...s.ausfluege, erlebt: versuch > 0 ? { 'reiter-keller': { anzahl: versuch, ersteWoche: 0, ersterDrache: jung.id, gewaehlt: [0] } } : {} } };
      if (waehleImAusflug(t, 0, 'allein').ergebnis.probe!.gelungen) break;
    }
    expect(versuch).toBeLessThan(30);
    expect(quelleAlsVoraussetzung({ art: 'gegenstand', gegenstand: 'laterne' })).toEqual({ art: 'gegenstand', gegenstand: 'laterne' });
  });
});

// ---------------------------------------------------------------- Horn-Abenteuer & L3

describe('Das Horn-Abenteuer (ADR 0032)', () => {
  it('Einstieg über den verlassenen Horst, sicherer Start mit „Gerücht nachgehen“, zwei Ausflugstage bis zum Horn', () => {
    const { s: s0, a } = gestuet(7);
    const schwach = fuegeTierHinzu(s0, { art: 'glutdrache', geschlecht: 'maennlich', entwicklung: 0.2, aenderung: { bindung: 60, rufname: 'Glut' } });
    // Einstieg über wolkenkamm-horst Wahl 0 bringt das Gerücht im Ergebnis und öffnet die Abenteuer-Seite.
    const horst = waehleImAusflug(inSzene(schwach.stand, a, 'wolkenkamm-horst'), 0);
    expect(horst.ergebnis.geruechte).toEqual([GERUECHTE.wilddrache.text]);
    let s = horst.stand;
    expect(abenteuerbuchSeite(s, 'wolkenkamm')?.eintraege[0]).toMatchObject({
      art: 'abenteuer', id: 'wilddrachenhorn', zustand: 'geruecht', fund: null,
    });
    expect(karte(s).wolkenkamm).toMatchObject({ zustand: 'besucht', offen: true });

    // Tag 1: sicherer Aufbruch zu Station 1 (Wolkenwand) -> Folgeszene Station 2 (Windscharte), gescheiterte Probe.
    const t1 = geheGeruechtNach(s, schwach.id, 'wilddrache', 'wolkenkamm');
    expect(t1.szene.szeneId).toBe('horn-wolkenwand');
    const r1 = waehleImAusflug(t1.stand, 0);
    expect(r1.ergebnis.folge?.szeneId).toBe('horn-windscharte');
    const p = ausflugsProbe(r1.stand, 0);
    expect(p).toMatchObject({ art: 'disziplin', kulisse: 'windscharte', disziplin: 'rennen' });
    if (!p || p.art !== 'disziplin' || p.disziplin !== 'rennen') throw new Error('Rennprobe erwartet');
    expect(p.strecke.schrittmacher).toBe('ohne'); // Renn-Proben ohne Schrittmacher und Windschatten (C2)
    expect(p.strecke.tore).toEqual([]); // und ohne Tore (P1): Es zählt nur das Durchkommen in der Zeit
    const gescheitert = waehleImAusflug(r1.stand, 0, { zeit: Math.max(p.schwelle, p.bezug.sauber) + 5 });
    expect(gescheitert.ergebnis.probe?.gelungen).toBe(false);
    // Ausklang am selben Tag (K9): Text des Misslingens, keine Wahl schließt ab, danach endet der Tag.
    expect(gescheitert.ergebnis.folge).toMatchObject({ szeneId: 'horn-scharte-heimweg' });
    expect(gescheitert.ergebnis.folge!.text).toContain('Windschatten');
    const ausklang = waehleImAusflug(gescheitert.stand, 1);
    expect(ausklang.ergebnis.folge).toBeNull();
    expect(laufenderAusflug(ausklang.stand)).toBeNull();
    expect(ausklang.stand.ausfluege.erlebt['horn-scharte-heimweg']!.abgeschlossen).toBeUndefined();

    // Wiederholung am nächsten Tag mit einem wendigen Drachen (>= 55): Windspalt ohne Probe schließt Station 2 ab.
    s = naechsteSaison(ausklang.stand);
    const wendig = fuegeTierHinzu(s, { art: 'wyvern', geschlecht: 'weiblich', entwicklung: 1, aenderung: { bindung: 60, rufname: 'Flink' } });
    s = wendig.stand;
    const t2 = geheGeruechtNach(s, wendig.id, 'wilddrache', 'wolkenkamm');
    expect(t2.szene.szeneId).toBe('horn-windscharte');
    const windspalt = t2.szene.wahl.find((w) => w.index === 2);
    expect(windspalt).toMatchObject({ text: 'Durch den Windspalt gleiten', geoeffnet: 'Weil Flink wendig genug ist.' });
    const r2 = waehleImAusflug(t2.stand, 2);
    // R6: Abschließende Öffner-Wahl führt ebenfalls in den Ausklang (gelungen).
    expect(r2.ergebnis.folge).toMatchObject({ szeneId: 'horn-scharte-heimweg' });
    expect(r2.ergebnis.folge!.text).toContain('Rand des Kessels');
    const r2Ausklang = waehleImAusflug(r2.stand, 0);
    expect(r2Ausklang.ergebnis.folge).toBeNull(); // Tag 1 endet hier; Station 3 beginnt erst am nächsten Tag.
    expect(laufenderAusflug(r2Ausklang.stand)).toBeNull();

    // Tag 2: Kessel des Alten -> Prüfung -> Geschenk (Proviant noch nicht da: Wahl 1 nennt fehlende Ausrüstung).
    s = naechsteSaison(r2Ausklang.stand);
    const t3 = geheGeruechtNach(s, wendig.id, 'wilddrache', 'wolkenkamm');
    expect(t3.szene.szeneId).toBe('horn-kessel');
    const r3 = waehleImAusflug(t3.stand, 0);
    expect(r3.ergebnis.folge?.szeneId).toBe('horn-pruefung');
    const r4 = waehleImAusflug(r3.stand, 0);
    expect(r4.ergebnis.folge?.szeneId).toBe('horn-geschenk');
    expect(r4.ergebnis.folge!.wahl.find((w) => w.index === 1)).toMatchObject({ moeglich: false, fehlt: ['Proviantbeutel'] });
    expect(pruefeAusflugswahl(r4.stand, 1)).toBe('Dafür fehlt euch: Proviantbeutel.');

    // Mit Wahl 0 wird das Horn verliehen und Buch & Wandkarte schließen das Abenteuer ab.
    const r5 = waehleImAusflug(r4.stand, 0);
    s = r5.stand;
    expect(r5.ergebnis.folge).toBeNull();
    expect(besitztFundstueck(s, 'wilddrachenhorn')).toBe(true);
    expect(trophaeenzimmer(s).vitrine.stuecke.some((x) => x.stueck.art === 'fundstueck' && x.stueck.id === 'wilddrachenhorn')).toBe(true);
    const seite = abenteuerbuchSeite(s, 'wolkenkamm')!;
    expect(seite.eintraege.find((e) => e.schluessel === 'abenteuer:wilddrachenhorn')).toMatchObject({
      art: 'abenteuer', zustand: 'abgeschlossen', naechste: [],
      fund: { id: 'wilddrachenhorn', name: BESONDERE_FUNDSTUECKE.wilddrachenhorn.name, drache: 'Flink' },
      geoeffnet: expect.stringMatching(/wendig genug war/),
      andererWeg: expect.stringMatching(/^Ich nehme an, dass /),
    });
    expect(karte(s).wolkenkamm).toMatchObject({ zustand: 'abgeschlossen', offen: false });
    expect(pruefeGeruechtNachgehen(s, wendig.id, 'wilddrache', 'wolkenkamm')).toMatch(/Ende/);
  });

  it('Station 5 mit Proviantbeutel ist möglich und stärkt die Bindung noch mehr', () => {
    const { s: s0, a } = gestuet(9);
    const s = kaufeGegenstand(s0, 'proviant');
    const ohne = waehleImAusflug(inSzene(s0, a, 'horn-geschenk'), 0).stand.drachen[a]!.bindung;
    const mit = waehleImAusflug(inSzene(s, a, 'horn-geschenk'), 1);
    expect(mit.stand.drachen[a]!.bindung).toBeGreaterThan(ohne);
    expect(besitztFundstueck(mit.stand, 'wilddrachenhorn')).toBe(true);
  });

  it('vergibt alle vier Beinamen nach Geschlecht, behält den ersten und speichert/lädt ihn', () => {
    // Passende Drachen für mutig, gelassen, neugierig und zäh (konstitution >= 42) suchen.
    let s = leeresGestuet(14);
    const finde = (pruefe: (d: Spielstand['drachen'][string]) => boolean, geschlecht: 'weiblich' | 'maennlich', art: 'funkendrache' | 'glutdrache') => {
      for (let i = 0; i < 60; i++) {
        const k = fuegeTierHinzu(s, { art, geschlecht, entwicklung: 1, aenderung: { bindung: 60 } });
        s = k.stand;
        if (pruefe(s.drachen[k.id]!)) return k.id;
      }
      throw new Error('Kein passender Drache gefunden');
    };
    const mutigNeugierigW = finde((d) => wesenZuege(d).includes('mutig') && wesenZuege(d).includes('neugierig'), 'weiblich', 'funkendrache');
    const gelassenM = finde((d) => wesenZuege(d).includes('gelassen'), 'maennlich', 'glutdrache');
    const neugierigW = finde((d) => wesenZuege(d).includes('neugierig'), 'weiblich', 'funkendrache');
    const zaehM = finde((d) => auspraegung(d, s.woche).konstitution >= 42, 'maennlich', 'glutdrache');

    const rSturm = waehleImAusflug(inSzene(s, mutigNeugierigW, 'horn-wolkenwand'), 2);
    expect(sichtbareInfo(rSturm.stand, mutigNeugierigW).beiname).toBe(BEINAMEN.sturmgaenger.weiblich);
    // Zweiter Beiname ändert nichts: der erste bleibt.
    const zweiter = waehleImAusflug(inSzene(rSturm.stand, mutigNeugierigW, 'horn-pruefung'), 3);
    expect(sichtbareInfo(zweiter.stand, mutigNeugierigW).beiname).toBe('Sturmgängerin');

    const rRuh = waehleImAusflug(inSzene(s, gelassenM, 'horn-kessel'), 2);
    expect(sichtbareInfo(rRuh.stand, gelassenM).beiname).toBe(BEINAMEN.wolkenruh.maennlich);

    const rRaetsel = waehleImAusflug(inSzene(s, neugierigW, 'horn-pruefung'), 3);
    expect(sichtbareInfo(rRaetsel.stand, neugierigW).beiname).toBe(BEINAMEN.raetselfreund.weiblich);

    const rUnbeirrt = waehleImAusflug(inSzene(s, zaehM, 'horn-pruefung'), 2);
    expect(sichtbareInfo(rUnbeirrt.stand, zaehM).beiname).toBe(BEINAMEN.unbeirrt.maennlich);
    expect(deserialisiere(serialisiere(rUnbeirrt.stand)).drachen[zaehM]!.beiname).toBe('unbeirrt');
  });

  it('Freischaltung des alten Gewölbes: erst über die eigene Questreihe „Das vergessene Gewölbe“, nicht beiläufig beim ersten Bannstück', () => {
    const { s, a } = gestuet(12);
    const r1 = waehleImAusflug(inSzene(s, a, 'glocke-heimweg'), 0);
    expect(besitztFundstueck(r1.stand, 'bannstueckGlocke')).toBe(true);
    expect(r1.stand.ausfluege.geruechte).toContain('glockenklang');
    expect(r1.stand.post.some((b) => b.betreff === 'Das alte Gewölbe unter deinem Haus')).toBe(false);

    // Erst mit dem Abschluss von `gewoelbe-halle` kommt Odilas Brief und das Gewölbe ist offen.
    const r2 = waehleImAusflug(inSzene(r1.stand, a, 'gewoelbe-halle'), 0);
    expect(r2.stand.ausfluege.erlebt['gewoelbe-halle']?.abgeschlossen).toBeDefined();
    const briefe = r2.stand.post.filter((b) => b.betreff === 'Das alte Gewölbe unter deinem Haus');
    expect(briefe).toHaveLength(1);
  });
});

describe('Prüfung 2026-12-24: Wahlen, Spuren und Boxen', () => {
  it('jede Szene bietet jedem Drachen zwei Wahlen ohne Eigenschaft, Flug oder Kettenlage', () => {
    for (const sz of AUSFLUG_SZENEN) {
      const frei = sz.wahl.filter((w) => !w.oeffnetDurch && !w.brauchtFlug);
      expect(frei.length, sz.id).toBeGreaterThanOrEqual(2);
    }
  });

  it('eine Kette, die auf Odila wartet, sagt das (ohne sie zu nennen, solange man sie nicht kennt) beim Gerücht und im Abenteuerbuch', () => {
    const { s: s0 } = gestuet(3);
    for (const g of ['harzoel', 'odilaHarfe', 'bienenwachs', 'kreideklippe', 'meilerasche'] as const) {
      const s: Spielstand = { ...s0, ausfluege: { ...s0.ausfluege, geruechte: [g] } };
      expect(offeneSzenenDesGeruechts(s.ausfluege, g), g).toBe(WARTET_AUF['odila-stube'].at(-1)!.text);
      const texte = abenteuerbuch(s).seiten.flatMap((x) => x.eintraege).flatMap((e) => (e.art === 'abenteuer' ? [e.naechsteText] : []));
      expect(texte, g).toContain(WARTET_AUF['odila-stube'].at(-1)!.text);
    }
  });
});
