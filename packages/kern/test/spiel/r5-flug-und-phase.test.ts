/**
 * R5: Flugfähigkeit bei Nicht-Proben-Wahlen an Fuß-Zielen (`brauchtFlug`), flügellose Anatomie (Lindwurm &
 * Himmelsdrache) sowie Mindest-Lebensphasen (`mindestPhase`) für körperlich schwere Abenteuer und Stationen.
 */
import { describe, expect, it } from 'vitest';
import {
  AUSFLUG_SZENEN, type AusflugSzeneDef, type Spielstand,
  kannFliegen, lageVon, laufenderAusflug, lebensphase, phaenotypVon,
  pruefeAusflugswahl, pruefeGeruechtNachgehen, szeneFehlt, szeneMoeglich,
  voraussetzungErfuellt, wahlOffen,
} from '../../src/index.ts';
import { waehleSzene } from '../../src/spiel/ausflug.ts';
import { erzeugeZufall } from '../../src/zufall.ts';
import { fuegeTierHinzu, leeresGestuet, reich } from './hilfen.ts';

function szeneNachId(id: string): AusflugSzeneDef {
  const s = AUSFLUG_SZENEN.find((x) => x.id === id);
  if (!s) throw new Error(`Szene ${id} fehlt.`);
  return s;
}

describe('R5: Flugfähigkeit bei Nicht-Proben-Wahlen (`brauchtFlug`)', () => {
  const FLUG_WAHLEN = [
    { szene: 'post-hafen', wahlText: 'Im Sturmflug einholen' },
    { szene: 'post-poststube', wahlText: 'Mit der Antwort vorausfliegen' },
    { szene: 'kueste-duenen', wahlText: 'Auf dem Aufwind kreisen' },
    { szene: 'handschuh-spalte', wahlText: 'An der Wand entlanggleiten' },
  ] as const;

  it('alle vier Flug-Wahlen an Fuß-Zielen tragen `brauchtFlug: true`', () => {
    for (const { szene, wahlText } of FLUG_WAHLEN) {
      const def = szeneNachId(szene);
      const w = def.wahl.find((x) => x.text === wahlText);
      expect(w, `${szene}: ${wahlText}`).toBeDefined();
      expect(w?.brauchtFlug).toBe(true);
    }
  });

  it('Lindwurm (flugunfähig) sieht diese Wahlen nicht und kann sie nicht wählen; Himmelsdrache & Funkendrache schon', () => {
    let s = reich(leeresGestuet(11));
    const lindwurm = fuegeTierHinzu(s, {
      art: 'lindwurm', geschlecht: 'weiblich',
      aenderung: {
        bindung: 60, rufname: 'Wurmi',
        entwicklung: { staerke: 1, masse: 1, panzerung: 1, ausdauer: 1, geschwindigkeit: 1, wendigkeit: 1, odemKraft: 1, odemReichweite: 1, praezision: 1, konstitution: 1 },
      },
    });
    s = lindwurm.stand;
    const himmel = fuegeTierHinzu(s, {
      art: 'himmelsdrache', geschlecht: 'maennlich',
      aenderung: {
        bindung: 60, rufname: 'Wolke',
        entwicklung: { staerke: 1, masse: 1, panzerung: 1, ausdauer: 1, geschwindigkeit: 1, wendigkeit: 1, odemKraft: 1, odemReichweite: 1, praezision: 1, konstitution: 1 },
      },
    });
    s = himmel.stand;
    const funken = fuegeTierHinzu(s, {
      art: 'funkendrache', geschlecht: 'weiblich',
      aenderung: {
        bindung: 60, rufname: 'Funke',
        entwicklung: { staerke: 1, masse: 1, panzerung: 1, ausdauer: 1, geschwindigkeit: 1, wendigkeit: 1, odemKraft: 1, odemReichweite: 1, praezision: 1, konstitution: 1 },
      },
    });
    s = funken.stand;

    const dLind = s.drachen[lindwurm.id]!;
    const dHimmel = s.drachen[himmel.id]!;
    const dFunken = s.drachen[funken.id]!;
    expect(kannFliegen(phaenotypVon(dLind).aussehen)).toBe(false);
    expect(kannFliegen(phaenotypVon(dHimmel).aussehen)).toBe(true);
    expect(kannFliegen(phaenotypVon(dFunken).aussehen)).toBe(true);

    for (const { szene, wahlText } of FLUG_WAHLEN) {
      const def = szeneNachId(szene);
      const idx = def.wahl.findIndex((x) => x.text === wahlText);
      const w = def.wahl[idx]!;
      expect(wahlOffen(s, dLind, w).offen, `Lindwurm in ${szene}`).toBe(false);
      // Im laufenden Ausflug taucht die Wahl für den Lindwurm nicht auf und ist nicht wählbar.
      const imAusflug: Spielstand = {
        ...s,
        zuwendung: { ...s.zuwendung, ausflug: { drachenId: dLind.id, ziel: def.ziel, szene: def.id, woche: s.woche } },
      };
      const anzeige = laufenderAusflug(imAusflug)!;
      expect(anzeige.wahl.some((x) => x.index === idx)).toBe(false);
      expect(pruefeAusflugswahl(imAusflug, idx)).not.toBeNull();
    }

    // Für Himmelsdrache (flügellos, aber flugfähig) und Funkendrache bleibt `brauchtFlug: true` offen, für Lindwurm nicht.
    const flugWahl = { text: 'Auf dem Aufwind kreisen', brauchtFlug: true as const, ergebnis: { text: 'Ok.' } };
    expect(wahlOffen(s, dLind, flugWahl).offen).toBe(false);
    expect(wahlOffen(s, dHimmel, flugWahl).offen).toBe(true);
    expect(wahlOffen(s, dFunken, flugWahl).offen).toBe(true);
  });
});

describe('R5: Flügel-Annahmen in Szenentexten (Lindwurm & Himmelsdrache)', () => {
  // Szenen, in denen Flügel/Schwingen ausdrücklich zu einem NPC, Mosaik oder Gegenstand gehören, nie zu `{name}`.
  const FREMD_FLUEGEL = new Set([
    'ruinen-mosaik',       // Mosaik eines Drachen mit ausgebreiteten Flügeln
    'steinkreis-nebel',    // Wilder Wyvern
    'steinkreis-waechter', // Wilder Wyvern
    'gruft-begegnung',     // Der Fahle / Grauschwinge
    'reiter-helm',         // Helm mit Flügelkamm
    'reiter-graben',       // Helm mit Flügelkamm
  ]);

  it('keine Szene unterstellt dem eigenen Drachen `{name}` unbedingte Flügel oder Schwingen', () => {
    const flügelMuster = /flügel|schwinge/i;
    for (const def of AUSFLUG_SZENEN) {
      if (FREMD_FLUEGEL.has(def.id)) continue;
      const texte = [
        def.titel,
        def.text,
        ...(def.textJe ?? []).map((t) => t.text),
        ...def.wahl.flatMap((w) => [w.text, w.ergebnis.text, ...(w.misslungen ? [w.misslungen.text] : [])]),
      ];
      for (const t of texte) {
        const bereinigt = t.replaceAll('Grauschwinge', '');
        expect(bereinigt, `${def.id}: "${t}"`).not.toMatch(flügelMuster);
      }
    }
  });
});

describe('R5: Mindest-Lebensphase (`mindestPhase`) für körperlich schwere Abenteuer', () => {
  function gestuetMitPhasen() {
    let s = reich(leeresGestuet(21));
    // Woche 19 = Winter (damit auch schlittenbahn prüfbar ist).
    s = { ...s, woche: 19 };
    const jung = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'weiblich', aenderung: { geschluepft: 16, rufname: 'Klein' } });
    s = jung.stand;
    const halb = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'maennlich', aenderung: { geschluepft: 11, rufname: 'Halb' } });
    s = halb.stand;
    const adult = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'weiblich', aenderung: { geschluepft: 0, rufname: 'Gross' } });
    s = adult.stand;
    expect(lebensphase(s.drachen[jung.id]!, s.woche)).toBe('jungdrache');
    expect(lebensphase(s.drachen[halb.id]!, s.woche)).toBe('halbstarker');
    expect(lebensphase(s.drachen[adult.id]!, s.woche)).toBe('adult');
    return { s, jung: jung.id, halb: halb.id, adult: adult.id };
  }

  it('`voraussetzungErfuellt` und `szeneFehlt` werten `mindestPhase` je Lebensphase und ohne Drachen sauber aus', () => {
    const { s, jung, halb, adult } = gestuetMitPhasen();
    const def = szeneNachId('gruft-abstieg');
    const a = {
      ...s.ausfluege,
      geruechte: ['gruft' as const],
      erlebt: { 'gewoelbe-halle': { anzahl: 1, ersteWoche: 1, ersterDrache: adult, gewaehlt: [0], abgeschlossen: 1 } },
    };

    // Ohne Drachen (Gestüt-weite Buchabfrage) gilt `mindestPhase` als erfüllt.
    expect(voraussetzungErfuellt({ art: 'mindestPhase', phase: 'adult' }, a, lageVon(s))).toBe(true);
    expect(szeneMoeglich(def, a, lageVon(s))).toBe(true);

    // Jungdrache und Halbstarker sind für die Gruft (`adult`) gesperrt.
    expect(szeneFehlt(def, a, lageVon(s, s.drachen[jung]!))).toMatch(/ausgewachsene/i);
    expect(szeneFehlt(def, a, lageVon(s, s.drachen[halb]!))).toMatch(/ausgewachsene/i);
    expect(szeneFehlt(def, a, lageVon(s, s.drachen[adult]!))).toBeNull();
  });

  it('sperrt körperlich schwere Abenteuer-Stationen für Jungdrachen mit klarem Sperrgrund und gibt sie ab Halbstarker/Adult frei', () => {
    const { s: s0, jung, halb, adult } = gestuetMitPhasen();
    const abgeschlossen = (id: string) => [id, { anzahl: 1, ersteWoche: 1, ersterDrache: adult, gewaehlt: [0], abgeschlossen: 1 }] as const;
    const s: Spielstand = {
      ...s0,
      ausfluege: {
        ...s0.ausfluege,
        geruechte: ['gruft', 'glocke', 'bienenwachs', 'erlenbruch', 'schlittenbahn'],
        gegenstaende: ['seil', 'laterne'],
        erlebt: Object.fromEntries([
          abgeschlossen('gewoelbe-halle'),
          abgeschlossen('odila-stube'),
          abgeschlossen('glocke-kapelle'),
          abgeschlossen('glocke-sichtung'),
          abgeschlossen('bruch-rand'),
          abgeschlossen('bruch-mitte'),
        ]),
      },
    };

    // Halbstarker-Stationen: für Jungdrache gesperrt, für Halbstarker und Adult offen.
    const abHalbstarker = [
      { geruecht: 'glocke' as const, ziel: 'ruinen' },
      { geruecht: 'schlittenbahn' as const, ziel: 'wald' },
    ];
    for (const { geruecht, ziel } of abHalbstarker) {
      expect(pruefeGeruechtNachgehen(s, jung, geruecht, ziel), `jung: ${geruecht}`).toMatch(/Halbstarker/);
      expect(pruefeGeruechtNachgehen(s, halb, geruecht, ziel), `halb: ${geruecht}`).toBeNull();
      expect(pruefeGeruechtNachgehen(s, adult, geruecht, ziel), `adult: ${geruecht}`).toBeNull();
    }

    // Bienenschwarm und Erlenbruch: ebenso, aber nicht im Winter (die Schlittenbahn oben gibt es nur dann).
    const imHerbst = { ...s, woche: s.woche - 6 };
    for (const geruecht of ['bienenwachs', 'erlenbruch'] as const) {
      expect(pruefeGeruechtNachgehen(s, jung, geruecht, 'wald'), geruecht).toMatch(/Halbstarker/);
      expect(pruefeGeruechtNachgehen(s, halb, geruecht, 'wald'), geruecht).toBe('Nicht im Winter.');
      expect(pruefeGeruechtNachgehen(imHerbst, adult, geruecht, 'wald'), geruecht).toBeNull();
    }

    // Finale (`gruft-abstieg`): für Jungdrache und Halbstarker gesperrt, für Adult offen.
    expect(pruefeGeruechtNachgehen(s, jung, 'gruft', 'ruinen')).toMatch(/ausgewachsene/i);
    expect(pruefeGeruechtNachgehen(s, halb, 'gruft', 'ruinen')).toMatch(/ausgewachsene/i);
    expect(pruefeGeruechtNachgehen(s, adult, 'gruft', 'ruinen')).toBeNull();
  });

  it('`post-hohlweg` (Karrenziehen im Wald) kommt nicht für Jungdrachen, aber ab Halbstarker', () => {
    const { s, jung, halb } = gestuetMitPhasen();
    const hohlweg = szeneNachId('post-hohlweg');
    expect(szeneMoeglich(hohlweg, s.ausfluege, lageVon(s, s.drachen[jung]!))).toBe(false);
    expect(szeneMoeglich(hohlweg, s.ausfluege, lageVon(s, s.drachen[halb]!))).toBe(true);

    // Über viele Seeds wählt `waehleSzene` im Wald für einen Jungdrachen nie `post-hohlweg`.
    for (let seed = 1; seed <= 30; seed++) {
      const gewaehlt = waehleSzene(s, s.drachen[jung]!, 'wald', erzeugeZufall(seed));
      expect(gewaehlt.id).not.toBe('post-hohlweg');
    }
  });
});
