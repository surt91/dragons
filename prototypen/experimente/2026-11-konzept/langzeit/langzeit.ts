/**
 * Langzeit-Experiment (2026-11): 15 Spieljahre nach den heutigen Regeln des Kerns, simuliert mit einem
 * „aufmerksamen, bindungsorientierten“ Spieler. Abgeleitet aus packages/kern/werkzeuge/balancing-probe.ts,
 * erweitert um eine Spätspiel-Strategie (Ruhestand, Steinstall, Geräte, Coaches, Blutauffrischung) und um
 * Messpunkte für Generationen, Wartezeiten, Leistungskurven, Wochenklassen und Mutationen.
 *
 * Aufruf (Node 26 führt TypeScript direkt aus):
 *   node langzeit.ts [--seeds 16] [--jahre 15] [--p 0.55] [--variante basis|A|B|C] [--aus daten-basis.json] [--chronik 1]
 *
 * Varianten (Laufzeit-Overrides, die Originaldateien bleiben unverändert):
 *   A  Lebensspannen der Erwachsenen halbiert (Plateau, Veteran, Alt, Abschied; Abbau je Jahr verdoppelt)
 *   B  Start mit 5 Boxen (Fachwerkstall von Beginn an)
 *   C  Spieler gibt erwachsene Drachen bereitwillig ab, sobald besserer Nachwuchs da ist (kein Ruhestand)
 */
import { writeFileSync } from 'node:fs';
import type { Drache, Spielstand, Tagewerk, Veranstaltung } from '../../../../packages/kern/src/index.ts';
declare const process: { readonly argv: readonly string[] };
function zahl(name: string, standard: number): number {
  const i = process.argv.indexOf(`--${name}`);
  const w = i >= 0 ? Number(process.argv[i + 1]) : standard;
  return Number.isFinite(w) ? w : standard;
}
function text(name: string, standard: string): string {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? (process.argv[i + 1] ?? standard) : standard;
}
const VARIANTE = text('variante', 'basis');
/** Variante D (D, DC, DCZ): Kernkopie d/kern mit Idealstandard und Liga-Leiter (d/overrides.ts). */
const D = VARIANTE.startsWith('D');
/** Strategie C: gibt bereitwillig ab (C, DC, DCZ). */
const C_STRAT = ['C', 'DC', 'DCZ'].includes(VARIANTE);
const DO = D ? await import('./d/overrides.ts') : null;
DO?.wendeAn();
const {
  GERAETE, LEBEN, PERSONAL_KANDIDATEN, VERERBUNGS_PARAMETER, allelDef, alterInWochen, altersfaktor, ausbauPreis,
  basiswert, baueAus, beendeWoche, belegteBoxen, benenneDrache, bereiteStartVor, bindungsstufeDef, bruteAus,
  eigeneDrachen, entlassePersonal, erwarteteInzucht, erzeugeZufall, freieBoxen, freieNester, freieTagewerke,
  freieWiesenplaetze, gebaeudeStufe, gibEiAb, glanzAuspraegung, hauptart, istZuchtreif, kapazitaet, kaufeDrache,
  kaufeGeraet, korridor, lebensendeAlter, lebensphase, neuesSpiel, phaenotypVon, planeTagewerk, pruefeGeraetekauf,
  pruefeKauf, pruefeRuhestand, pruefeStart, pruefeTagewerk, pruefeVerpaarung, rennwert, ruhestaendler, schickeInRuhestand,
  stallDrachen, standardtreue, startaussicht, stellePersonalEin, verkaufeDrache, veranstaltungenInWoche, verpaareDrachen,
  weisePlanZu, werteStartAus, wieLetzteWoche,
} = await import(D ? './d/kern/index.ts' : '../../../../packages/kern/src/index.ts') as typeof import('../../../../packages/kern/src/index.ts');

const SEEDS = zahl('seeds', 16);
const JAHRE = zahl('jahre', 15);
const P_MITTEL = zahl('p', 0.55);
const AUS = text('aus', `daten-${VARIANTE}.json`);
const CHRONIK_SEED = zahl('chronik', 1);
const W = 24;

/** Reserve, die der Spieler nach einem Kauf mindestens behalten will (wie die Probe). */
const RESERVE = 400;
const GELDNOT = 150;
/** Bezugswerte für die Wahl der Hauptdisziplin (typische NPC-Basiswerte), wie in der Probe. */
const BEZUG = { schau: 85, rennen: 45 } as const;
/** Zulässige Inzucht für eine Verpaarung (wie die Probe: keine Geschwister, keine Eltern-Kind-Paare). */
const INZUCHT_MAX = 0.1;
/** Grobe Jahreskosten eines erwachsenen Drachen im Stall (Unterhalt 3 + Futter Schautraining ≈ 10,5 je Woche, Verbandsgebühr). */
const KOSTEN_JE_DRACHE = 340;
/** Messalter der Leistungskurve (Wochen): 0,5 / 1 / 2 / 3 / 5 / 8 / 12 Jahre. */
const MESSALTER = [12, 24, 48, 72, 120, 192, 288];

// ---------------------------------------------------------------- Varianten (Laufzeit-Overrides)

if (VARIANTE === 'A') {
  const L = LEBEN as unknown as Record<string, number>;
  L.plateauBisJahre = 3.5;
  L.veteranAbJahre = 4;
  L.altMinJahre = 5;
  L.altMaxJahre = 8;
  L.endeNachAltJahre = 2;
  L.endeStreuungWochen = 6;
  L.ruhestandAbJahre = 4;
  L.abbauJeJahr = 0.03;
  L.abbauAltJeJahr = 0.1;
}

// ---------------------------------------------------------------- Hilfen

const probe = (s: Spielstand, d: 'schau' | 'rennen'): Veranstaltung => ({
  id: 'probe', woche: s.woche, name: 'Probe', disziplin: d, liga: 'dorf', klasse: 'offen', strecke: 'sprint',
  startgebuehr: 0, preisgeld: [], rufMindestens: 0,
});

function hauptdisziplin(s: Spielstand, d: Drache): 'schau' | 'rennen' {
  const bs = basiswert(d, probe(s, 'schau'), s.woche).basiswert;
  const br = basiswert(d, probe(s, 'rennen'), s.woche).basiswert;
  return bs / BEZUG.schau >= br / BEZUG.rennen ? 'schau' : 'rennen';
}

interface Pot { schau: number; rennen: number; leistung: number }
const potCache = new Map<string, Pot>();
/** Genetisches Leistungspotenzial (voll trainiert, gut gehalten, ohne Erfahrung, ohne Alter). */
function potenzial(d: Drache): Pot {
  const key = `${d.id}:${d.musterSeed}`;
  const c = potCache.get(key);
  if (c) return c;
  const ph = phaenotypVon(d);
  const p = ph.potenzial as Record<string, number>;
  const st = standardtreue(ph.aussehen, 'offen');
  const schau = (0.45 * st + 0.15 * p.glanz! + 0.2 * p.symmetrie! + 0.05 * p.seltenheit! + 0.15 * p.gelassenheit!) * 1.08;
  const rennen = rennwert({ geschwindigkeit: p.geschwindigkeit!, wendigkeit: p.wendigkeit!, ausdauer: p.ausdauer!, masse: p.masse! * 0.7 }, 'sprint');
  const r = { schau: Math.round(schau * 10) / 10, rennen: Math.round(rennen * 10) / 10, leistung: DO ? (schau + 15 * DO.idealAnteil(d.genom)) / BEZUG.schau : Math.max(schau / BEZUG.schau, rennen / BEZUG.rennen) };
  potCache.set(key, r);
  return r;
}

/** Wert, nach dem Variante C Drachen vergleicht: Potenzial, im Rennen mit Altersabbau (die Schau altert nach den Regeln nicht). */
function zuchtWert(s: Spielstand, d: Drache): number {
  const p = potenzial(d);
  if (D) return p.leistung * altersfaktor(d, s.woche);
  return Math.max(p.schau / BEZUG.schau, (p.rennen * altersfaktor(d, s.woche)) / BEZUG.rennen);
}

const med = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)]! : 0; };
const istJung = (s: Spielstand, d: Drache) => ['schluepfling', 'jungdrache', 'halbstarker'].includes(lebensphase(d, s.woche));

/**
 * „Stammstarter“: unter den drei stärksten Drachen im Stall (aktueller Basiswert) in Schau oder Rennen. Weil je
 * Veranstaltung höchstens drei eigene Drachen starten, gibt der Spieler nur Drachen außerhalb dieser Gruppe ab
 * bzw. in den Ruhestand.
 */
function stammstarter(s: Spielstand): Set<string> {
  const kandidaten = stallDrachen(s).filter((d) => ['halbstarker', 'adult', 'alt'].includes(lebensphase(d, s.woche)));
  const top = (disz: 'schau' | 'rennen') => kandidaten
    .map((d) => [d.id, basiswert(d, probe(s, disz), s.woche).basiswert] as const)
    .sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => id);
  return new Set([...top('schau'), ...top('rennen')]);
}

// ---------------------------------------------------------------- Messdaten

interface Jahr {
  jahr: number;
  stall: number; boxen: number; schluepflinge: number; wiese: number; geld: number; ruf: number;
  stallStufe: number; bruthausStufe: number; wiesenStufe: number; laborStufe: number; kontorStufe: number;
  geraete: number; coaches: number; maxGeneration: number; generationen: number[];
  gelegt: number; gelege: number; verpaarungsversuche: number; gebruetet: number; abgegeben: number; verfallen: number;
  geschluepft: number; taub: number; verkauft: number; zugekauft: number; ruhestand: number; abschiede: number;
  starts: number; siege: number; podium: number; startsRegional: number; siegeRegional: number; podiumRegional: number;
  startsDorf: number; siegeDorf: number; podiumDorf: number; favorit: number; chancenlosAusgelassen: number;
  preisgeld: number; startgebuehren: number; laufend: number; personal: number; ausbau: number; drachenKauf: number;
  eiErloes: number; verkaufErloes: number; goenner: number; notWochen: number;
  wochen: { a: number; b: number; c: number; d: number; routine: number; tagewerkGleich: number; anlass: number; ruhestandOderAbschied: number };
  laengsteRoutine: number;
  /** Bester aktueller Basiswert (Schau offen, Rennen Sprint) unter den Erwachsenen im Stall am Jahresende. */
  besterSchau: number; besterRennen: number;
  /** Median-Potenzial (Schau) der Drachen im Stall. */
  potSchauMedian: number;
  ligen: Record<string, { starts: number; siege: number; podium: number }>;
  stMedian: number; stMax: number; idealMedian: number; idealMax: number;
}

interface Messpunkt {
  alter: number; status: string; phase: string; haupt: 'schau' | 'rennen';
  bSchau: number; bRennen: number; tagesform: number; schauOhneForm: number; rennenOhneForm: number;
  erfS: number; erfR: number; praes: number; schauAttr: number; rennAttr: number; glanz: number;
  altersf: number; entwRenn: number; bindung: number; korridorO: number; erwartungSchau: number; erwartungRennen: number;
}

interface DracheInfo {
  id: string; herkunft: string; generation: number; geschluepft: number; geschlecht: string;
  potSchau: number; potRennen: number; mutter: string | null; vater: string | null;
  lebensende: number; verkauft: number | null; verkaufGrund: string | null; geldBeiVerkauf: number | null; ruhestand: number | null; abschied: number | null;
  kurve: Messpunkt[];
}

interface Mutation { woche: number; ei: string; locus: string; von: string; zu: string; typ: string; gebruetet: boolean; geschluepft: boolean }

interface Lauf {
  seed: number;
  jahre: Jahr[];
  drachen: DracheInfo[];
  ereignisse: {
    fachwerk: number | null; stein: number | null; bruthaus: number | null; wiese: number | null; ersterNachkomme: number | null;
    ersterF2: number | null; ersterF3: number | null; ersterRegionalSieg: number | null; ersterRegionalPodium: number | null; ersterKoenigPodium: number | null; ersterKoenigSieg: number | null; allesGekauft: number | null; nuetzlichesGekauft: number | null;
  };
  kaeufe: { woche: number; was: string; preis: number }[];
  entlassungen: { woche: number; wer: string }[];
  schlupfWochen: number[];
  eier: number;
  mutationen: Mutation[];
  laengsteRoutine: number;
  wochenKlassen: string[];
  chronik: string[];
}

const neuesJahr = (jahr: number): Jahr => ({
  jahr, stall: 0, boxen: 0, schluepflinge: 0, wiese: 0, geld: 0, ruf: 0, stallStufe: 0, bruthausStufe: 0, wiesenStufe: 0, laborStufe: 0,
  kontorStufe: 0, geraete: 0, coaches: 0, maxGeneration: 0, generationen: [], gelegt: 0, gelege: 0, verpaarungsversuche: 0, gebruetet: 0,
  abgegeben: 0, verfallen: 0, geschluepft: 0, taub: 0, verkauft: 0, zugekauft: 0, ruhestand: 0, abschiede: 0, starts: 0, siege: 0,
  podium: 0, startsRegional: 0, siegeRegional: 0, podiumRegional: 0, startsDorf: 0, siegeDorf: 0, podiumDorf: 0, favorit: 0,
  chancenlosAusgelassen: 0, preisgeld: 0, startgebuehren: 0, laufend: 0, personal: 0, ausbau: 0, drachenKauf: 0, eiErloes: 0,
  verkaufErloes: 0, goenner: 0, notWochen: 0,
  wochen: { a: 0, b: 0, c: 0, d: 0, routine: 0, tagewerkGleich: 0, anlass: 0, ruhestandOderAbschied: 0 },
  laengsteRoutine: 0, besterSchau: 0, besterRennen: 0, potSchauMedian: 0, ligen: {}, stMedian: 0, stMax: 0, idealMedian: 0, idealMax: 0,
});

// ---------------------------------------------------------------- Lauf

function lauf(seed: number): Lauf {
  let s = neuesSpiel(seed);
  if (VARIANTE === 'B') s = { ...s, gebaeude: { ...s.gebaeude, stall: 2 } };
  const zufall = erzeugeZufall(seed * 7919 + 1);
  const chronik = seed === CHRONIK_SEED;
  const generation = new Map<string, number>();
  const infos = new Map<string, DracheInfo>();
  const jahre: Jahr[] = [];
  let j = neuesJahr(1);
  const ergebnis: Lauf = {
    seed, jahre, drachen: [],
    ereignisse: { fachwerk: VARIANTE === 'B' ? 0 : null, stein: null, bruthaus: null, wiese: null, ersterNachkomme: null, ersterF2: null, ersterF3: null, ersterRegionalSieg: null, ersterRegionalPodium: null, ersterKoenigPodium: null, ersterKoenigSieg: null, allesGekauft: null, nuetzlichesGekauft: null },
    kaeufe: [], entlassungen: [], schlupfWochen: [], eier: 0, mutationen: [], laengsteRoutine: 0, wochenKlassen: [], chronik: [],
  };
  let nestEngpass = false;
  const entlassen = new Set<string>();
  const jahresZukauf = new Set<number>();
  let routineSerie = 0;
  /** Laufende Bilanz je Woche (Preisgeld + Ei-Erlös − laufende Kosten − Startgebühren) für die Budgetbremse. */
  const saldo: number[] = [];
  let saldoWoche = 0;
  /** „Tragfähig“: Die letzten 24 Wochen (hochgerechnet) tragen einen weiteren Drachen (~340 Gold im Jahr), oder es ist reichlich Geld da. */
  const tragfaehig = (zusatz = 0) => {
    const fenster = saldo.slice(-W);
    const jahresSaldo = fenster.length ? (fenster.reduce((a, b) => a + b, 0) * W) / fenster.length : 0;
    return s.gestuet.geld >= 300 + zusatz && (jahresSaldo >= KOSTEN_JE_DRACHE || s.gestuet.geld >= 2000 + zusatz);
  };
  let routineSerieJahr = 0;
  let vorwocheSchluessel = '';
  const eiStatus = new Map<string, { gebruetet: boolean }>();

  const registriere = (d: Drache) => {
    if (infos.has(d.id)) return;
    const gen = d.herkunft === 'zucht' ? Math.max(generation.get(d.mutter ?? '') ?? 0, generation.get(d.vater ?? '') ?? 0) + 1 : 0;
    generation.set(d.id, gen);
    const p = potenzial(d);
    infos.set(d.id, {
      id: d.id, herkunft: d.herkunft, generation: gen, geschluepft: d.geschluepft, geschlecht: d.geschlecht,
      potSchau: p.schau, potRennen: p.rennen, mutter: d.mutter, vater: d.vater, lebensende: d.geschluepft + lebensendeAlter(d),
      verkauft: null, verkaufGrund: null, geldBeiVerkauf: null, ruhestand: null, abschied: null, kurve: [],
    });
  };
  const zaehleMutationen = (eier: readonly { id: string; genom: Drache['genom'] }[]) => {
    for (const e of eier) {
      ergebnis.eier++;
      const herkunft = `mutation:${e.id}`;
      const straenge = [...e.genom.autosomen.flatMap((p) => [p[0], p[1]]), ...e.genom.gonosomen.filter((x) => x !== 'W')];
      for (const strang of straenge) {
        for (const [locus, allel] of Object.entries(strang as Record<string, { id: string; herkunft: string }>)) {
          if (allel.herkunft !== herkunft) continue;
          let typ = 'klein';
          try {
            const def = allelDef(locus, allel.id);
            typ = def.entstehung === 'hybrid' ? 'hybrid' : def.defekt ? 'defekt' : def.entstehung === 'mutation' ? 'mutationsallel' : 'klein';
          } catch { typ = 'unbekannt'; }
          ergebnis.mutationen.push({ woche: s.woche, ei: e.id, locus, von: '?', zu: allel.id, typ, gebruetet: false, geschluepft: false });
        }
      }
    }
  };
  for (const d of eigeneDrachen(s)) registriere(d);
  const startEi = Object.keys(s.eier)[0];
  zaehleMutationen(Object.values(s.eier));
  for (const e of Object.values(s.eier)) eiStatus.set(e.id, { gebruetet: true });

  const kaufe = (was: string, preis: number, aktion: () => Spielstand, kategorie: 'ausbau' | 'drachenKauf' = 'ausbau') => {
    s = aktion();
    j[kategorie] += preis;
    ergebnis.kaeufe.push({ woche: s.woche, was, preis });
    woche.c = true;
    notiz.push(`kauft ${was} (${preis} G)`);
  };
  let woche = { a: false, b: false, c: false, d: false, ruhestandOderAbschied: false };
  let notiz: string[] = [];

  /** Schickt den ältesten zulässigen Drachen auf die Sonnenwiese (baut sie notfalls aus). */
  const ruhestandFuerBox = (): boolean => {
    if (C_STRAT) return false;
    const stamm = stammstarter(s);
    const kandidaten = stallDrachen(s).filter((d) => {
      const g = pruefeRuhestand(s, d.id);
      return (g === null || g.startsWith('Auf der Sonnenwiese')) && !stamm.has(d.id);
    }).sort((a, b) => a.geschluepft - b.geschluepft);
    const d = kandidaten[0];
    if (!d) return false;
    if (freieWiesenplaetze(s) <= 0) {
      const preis = ausbauPreis(s, 'sonnenwiese');
      if (preis === null || s.gestuet.geld < preis + RESERVE) return false;
      kaufe('Große Sonnenwiese', preis, () => baueAus(s, 'sonnenwiese'));
      ergebnis.ereignisse.wiese ??= s.woche;
    }
    if (pruefeRuhestand(s, d.id) !== null) return false;
    s = weisePlanZu(schickeInRuhestand(s, d.id), null, [d.id]);
    infos.get(d.id)!.ruhestand = s.woche;
    j.ruhestand++;
    woche.ruhestandOderAbschied = true;
    notiz.push(`${d.rufname} geht in den Ruhestand`);
    return true;
  };

  /** Variante C: den schwächsten Drachen (nicht Schlüpfling, nicht genannt) abgeben. */
  const gibSchwaechstenAb = (ausser?: string): boolean => {
    const kandidaten = stallDrachen(s).filter((d) => lebensphase(d, s.woche) !== 'schluepfling' && d.id !== ausser
      && !s.wettbewerb.offeneStarts.some((o) => o.drachenId === d.id))
      .sort((a, b) => zuchtWert(s, a) - zuchtWert(s, b));
    const d = kandidaten[0];
    if (!d) return false;
    verkaufe(d, 'C: schwächster Drache');
    return true;
  };
  const verkaufe = (d: Drache, grund: string) => {
    const info = infos.get(d.id)!;
    info.verkaufGrund = grund;
    info.geldBeiVerkauf = Math.round(s.gestuet.geld);
    const r = verkaufeDrache(s, d.id);
    s = r.stand;
    j.verkauft++;
    j.verkaufErloes += r.erloes;
    infos.get(d.id)!.verkauft = s.woche;
    woche.d = true;
    notiz.push(`verkauft ${d.rufname} (${lebensphase(d, s.woche)}, ${r.erloes} G)`);
  };

  for (let w = 0; w < JAHRE * W; w++) {
    woche = { a: false, b: false, c: false, d: false, ruhestandOderAbschied: false };
    notiz = [];
    const geldVorher = s.gestuet.geld;

    // Anlass zur Änderung der Tagewerke (regelbedingt): Die Verteilung der Vorwoche ist nicht mehr vollständig
    // möglich, oder es liegt ein Ei im Nest bzw. ein Schlüpfling ohne Brutpflege in der Vorwoche.
    const uebernommen = wieLetzteWoche(s).tagewerke.geplant.length;
    const brutZiele = new Set(s.tagewerke.vorwoche.filter((t) => t.taetigkeit === 'brutpflege').map((t) => t.ziel));
    const neueBrut = [...Object.values(s.eier).filter((e) => e.zustand === 'nest').map((e) => e.id),
      ...stallDrachen(s).filter((d) => lebensphase(d, s.woche) === 'schluepfling').map((d) => d.id)].some((id) => !brutZiele.has(id));
    const anlass = s.woche > 0 && (uebernommen < s.tagewerke.vorwoche.length || neueBrut);

    // 1. Namensgebung
    for (const d of stallDrachen(s)) {
      if (!d.benannt) s = benenneDrache(s, d.id, `Jung${d.id}`.replace(/\d/g, (c) => 'abcdefghij'[Number(c)]!));
    }

    // 2. Ruhestand: „Alt“ gewordene Drachen ziehen auf die Sonnenwiese, wenn dort Platz ist und sie keine
    //    Stammstarter mehr sind (nicht in Variante C).
    if (!C_STRAT) {
      const stamm = stammstarter(s);
      for (const d of stallDrachen(s).filter((x) => lebensphase(x, s.woche) === 'alt' && !stamm.has(x.id))) {
        if (pruefeRuhestand(s, d.id) === null) {
          s = weisePlanZu(schickeInRuhestand(s, d.id), null, [d.id]);
          infos.get(d.id)!.ruhestand = s.woche;
          j.ruhestand++;
          woche.ruhestandOderAbschied = true;
          notiz.push(`${d.rufname} (alt) geht in den Ruhestand`);
        }
      }
    }

    // 3. Pläne: Halbstarke, Erwachsene und Alte trainieren ihre stärkere Disziplin, Pause ab Erschöpfung 0,5.
    for (const d of stallDrachen(s)) {
      const phase = lebensphase(d, s.woche);
      if (phase === 'adult' || phase === 'halbstarker' || phase === 'alt') {
        const plan = d.erschoepfung >= 0.5 ? null : hauptdisziplin(s, d) === 'schau' ? 'plan-schau' : 'plan-rennen';
        if (d.planId !== plan) s = weisePlanZu(s, plan, [d.id]);
      }
    }

    // 4. Blutauffrischung: Hat der beste junge Nachwuchs (ab 18 Wochen) keinen zulässigen Partner, kauft der Spieler
    //    beim Händler einen Funkendrachen des passenden Geschlechts (der teuerste, den er sich leisten kann).
    {
      const jungeZucht = stallDrachen(s).filter((d) => d.herkunft === 'zucht' && alterInWochen(d, s.woche) >= 18
        && alterInWochen(d, s.woche) < LEBEN.ruhestandAbJahre * W).sort((a, b) => potenzial(b).leistung - potenzial(a).leistung);
      // Gibt es im ganzen Stall kein zulässiges Paar mehr (z. B. nach Todesfällen), sucht der Spieler einen Partner für den
      // jüngsten erwachsenen Drachen; ist der Stall leer, kauft er zuerst ein Weibchen.
      const reif = stallDrachen(s).filter((d) => alterInWochen(d, s.woche) >= 18);
      const inz = (a: Drache, b: Drache) => erwarteteInzucht(s.stammbaum, a.geschlecht === 'weiblich' ? a.id : b.id, a.geschlecht === 'weiblich' ? b.id : a.id);
      const paarMoeglich = reif.some((a) => a.geschlecht === 'weiblich' && reif.some((b) => b.geschlecht === 'maennlich' && inz(a, b) < INZUCHT_MAX));
      const bester: Drache | { geschlecht: 'maennlich'; id: '' } | undefined = jungeZucht[0]
        ?? (!paarMoeglich ? (reif.sort((a, b) => b.geschluepft - a.geschluepft)[0] ?? (stallDrachen(s).length === 0 ? { geschlecht: 'maennlich' as const, id: '' as const } : undefined)) : undefined);
      if (bester) {
        const partner = 'genom' in bester ? stallDrachen(s).filter((m) => m.geschlecht !== bester.geschlecht && alterInWochen(m, s.woche) >= 12 && inz(bester, m) < INZUCHT_MAX) : [];
        const unterwegs = () => Object.values(s.eier).filter((x) => x.zustand === 'nest').length + stallDrachen(s).filter((d) => lebensphase(d, s.woche) === 'schluepfling').length;
        if (partner.length === 0) {
          const gesucht = bester.geschlecht === 'weiblich' ? 'maennlich' : 'weiblich';
          const passend = () => s.markt.angebot
            .filter((a) => hauptart(a.drache.artanteile) === 'funkendrache' && a.drache.geschlecht === gesucht
              && s.woche - a.drache.geschluepft >= 12 && a.preis + RESERVE <= s.gestuet.geld)
            .sort((a, b) => b.preis - a.preis)[0];
          // Ersatz für ein fehlendes Zuchtpaar ist keine Erweiterung: dafür gilt die Budgetbremse nicht.
          const darf = !jungeZucht[0] || tragfaehig();
          if (passend() && darf && freieBoxen(s) - unterwegs() <= 0) ruhestandFuerBox();
          const angebot = freieBoxen(s) - unterwegs() > 0 && darf ? passend() : undefined;
          if (angebot && pruefeKauf(s, angebot.id) === null) {
            kaufe(`Zuchtpartner ${angebot.drache.rufname} (${angebot.quelle})`, angebot.preis, () => kaufeDrache(s, angebot.id), 'drachenKauf');
            j.zugekauft++;
            registriere(s.drachen[angebot.id]!);
          }
        }
      }
    }

    // 4b. Variante DCZ: einmal im Jahr (in den ersten sechs Wochen) ein guter fremder Partner – der Funkendrache mit der
    //     besten sichtbaren Standardtreue, Geschlecht passend zum besten eigenen Zuchttier. Platz macht der schwächste Drache.
    if (VARIANTE === 'DCZ' && s.woche % W < 6 && !jahresZukauf.has(Math.floor(s.woche / W))) {
      const bestes = stallDrachen(s).filter((d) => !istJung(s, d)).sort((a, b) => potenzial(b).leistung - potenzial(a).leistung)[0];
      const gesucht = bestes?.geschlecht === 'weiblich' ? 'maennlich' : 'weiblich';
      const angebot = s.markt.angebot
        .filter((a) => hauptart(a.drache.artanteile) === 'funkendrache' && a.drache.geschlecht === gesucht
          && s.woche - a.drache.geschluepft >= 12 && a.preis + RESERVE <= s.gestuet.geld)
        .sort((a, b) => standardtreue(phaenotypVon(b.drache).aussehen, 'funkendrache') - standardtreue(phaenotypVon(a.drache).aussehen, 'funkendrache'))[0];
      if (angebot) {
        if (freieBoxen(s) <= 0) gibSchwaechstenAb();
        if (pruefeKauf(s, angebot.id) === null) {
          kaufe(`Jahres-Zukauf ${angebot.drache.rufname}`, angebot.preis, () => kaufeDrache(s, angebot.id), 'drachenKauf');
          j.zugekauft++;
          registriere(s.drachen[angebot.id]!);
          jahresZukauf.add(Math.floor(s.woche / W));
        }
      }
    }

    // 5. Zucht: jedes zuchtreife Weibchen mit dem besten zulässigen Männchen (Inzucht < 0,1).
    for (const m of stallDrachen(s).filter((d) => d.geschlecht === 'weiblich' && istZuchtreif(d, s.woche))) {
      const vater = stallDrachen(s).filter((v) => v.geschlecht === 'maennlich' && pruefeVerpaarung(s, m.id, v.id) === null
        && erwarteteInzucht(s.stammbaum, m.id, v.id) < INZUCHT_MAX).sort((a, b) => potenzial(b).leistung - potenzial(a).leistung)[0];
      if (!vater) continue;
      const r = verpaareDrachen(s, m.id, vater.id);
      s = r.stand;
      j.verpaarungsversuche++;
      if (r.ergebnis.erfolg) {
        j.gelege++;
        j.gelegt += r.ergebnis.eier.length;
        woche.b = true;
        notiz.push(`Gelege: ${r.ergebnis.eier.length} Ei(er) von ${m.rufname} × ${vater.rufname}`);
        zaehleMutationen(r.ergebnis.eier);
      } else {
        notiz.push(`Verpaarung ${m.rufname} × ${vater.rufname} ohne Gelege`);
      }
    }

    // 6. Eier: die vielversprechendsten zuerst (Potenzial der Eltern, dann Vitalität). Ins Nest, wenn Nest und
    //    (absehbar) eine Box frei sind – notfalls geht ein Veteran in den Ruhestand. Sonst an den Verband.
    //    Variante C brütet, sobald ein Nest frei ist, und macht später Platz durch Verkauf.
    {
      const eltern = (e: { mutter: string; vater: string }) => {
        const a = s.drachen[e.mutter];
        const b = s.drachen[e.vater];
        return (a ? potenzial(a).leistung : 0) + (b ? potenzial(b).leistung : 0);
      };
      const gelagert = Object.values(s.eier).filter((x) => x.zustand === 'gelagert').sort((a, b) => eltern(b) - eltern(a) || b.vitalitaet - a.vitalitaet);
      for (const e of gelagert) {
        const unterwegs = Object.values(s.eier).filter((x) => x.zustand === 'nest').length
          + stallDrachen(s).filter((d) => lebensphase(d, s.woche) === 'schluepfling').length;
        // Budgetbremse: Ein weiterer Drache wird nur aufgezogen, wenn die Bilanz der letzten 24 Wochen ihn trägt
        // (oder mindestens 2000 Gold in der Truhe liegen), und nie unter 300 Gold.
        const bremse = !tragfaehig();
        let boxFrei = !bremse && freieBoxen(s) - unterwegs > 0;
        if (!bremse && !boxFrei && freieNester(s) > 0 && !C_STRAT) boxFrei = ruhestandFuerBox();
        if (C_STRAT && !bremse) boxFrei = true;
        if (freieNester(s) > 0 && boxFrei) {
          s = bruteAus(s, e.id);
          j.gebruetet++;
          woche.b = true;
          eiStatus.set(e.id, { gebruetet: true });
          for (const mu of ergebnis.mutationen) if (mu.ei === e.id) mu.gebruetet = true;
          notiz.push(`brütet Ei ${e.id} aus`);
        } else if (s.woche - e.gelegt >= 1 || !boxFrei) {
          if (boxFrei && freieNester(s) <= 0) nestEngpass = true;
          const r = gibEiAb(s, e.id);
          s = r.stand;
          j.eiErloes += r.erloes;
          saldoWoche += r.erloes;
          j.abgegeben++;
          woche.b = true;
          notiz.push(`gibt Ei ${e.id} ab (${r.erloes} G)`);
        } else {
          nestEngpass = true;
          notiz.push(`Ei ${e.id} wartet auf ein Nest`);
        }
      }
    }

    // 7. Tagewerke: Brutpflege (Eier im Nest, Schlüpflinge), Spielen mit Jung- und Halbstarken, dann die Erwachsenen
    //    nach Bindung (die bedürftigsten zuerst): unter „Verbunden“ spielen, sonst pflegen (Schau) bzw. trainieren (Rennen).
    const plane = (t: Tagewerk) => {
      if (freieTagewerke(s) > 0 && pruefeTagewerk(s, t) === null) s = planeTagewerk(s, t);
    };
    for (const e of Object.values(s.eier).filter((x) => x.zustand === 'nest')) plane({ taetigkeit: 'brutpflege', ziel: e.id });
    const nachAlter = stallDrachen(s).sort((a, b) => b.geschluepft - a.geschluepft);
    for (const d of nachAlter.filter((x) => lebensphase(x, s.woche) === 'schluepfling')) plane({ taetigkeit: 'brutpflege', ziel: d.id });
    for (const d of nachAlter.filter((x) => ['jungdrache', 'halbstarker'].includes(lebensphase(x, s.woche)))) plane({ taetigkeit: 'spielen', ziel: d.id });
    const erwachsene = stallDrachen(s).filter((x) => ['adult', 'alt'].includes(lebensphase(x, s.woche)))
      .sort((a, b) => a.bindung - b.bindung || a.geschluepft - b.geschluepft);
    for (let runde = 0; runde < 3 && freieTagewerke(s) > 0; runde++) {
      for (const d of erwachsene) {
        const t: Tagewerk = runde === 1 || (runde === 0 && d.bindung < 50) ? { taetigkeit: 'spielen', ziel: d.id }
          : hauptdisziplin(s, d) === 'schau' ? { taetigkeit: 'pflegen', ziel: d.id } : { taetigkeit: 'trainieren', ziel: d.id, disziplin: 'rennen' };
        plane(t);
      }
    }
    const schluessel = s.tagewerke.geplant.map((t) => `${t.taetigkeit}:${t.ziel}:${t.disziplin ?? ''}`).sort().join('|');
    const tagewerkGleich = s.woche > 0 && schluessel === vorwocheSchluessel;
    vorwocheSchluessel = schluessel;

    // 8. Wettbewerbe: bis zu drei aussichtsreiche Drachen, nie „chancenlos“ (wie die Probe).
    for (const v of veranstaltungenInWoche(s.woche)) {
      const alle = stallDrachen(s).filter((d) => pruefeStart(s, v.id, d.id) === null).map((d) => startaussicht(s, v.id, d.id));
      j.chancenlosAusgelassen += alle.filter((a) => a.einschaetzung === 'chancenlos').length;
      const kandidaten = alle.filter((a) => a.einschaetzung !== 'chancenlos')
        .sort((a, b) => a.stufen[1]!.platz - b.stufen[1]!.platz || b.basiswert - a.basiswert).slice(0, 3);
      for (const k of kandidaten) {
        const aussicht = startaussicht(s, v.id, k.drachenId);
        if (aussicht.grund !== null || aussicht.einschaetzung === 'chancenlos') continue;
        const a = bereiteStartVor(s, v.id, k.drachenId);
        j.startgebuehren += a.vorbereitung.start.gestundet ? 0 : v.startgebuehr;
        saldoWoche -= v.startgebuehr;
        const p = Math.min(1, Math.max(0, P_MITTEL + 0.15 * zufall.gauss()));
        const r = werteStartAus(a.stand, a.vorbereitung.start.id, p);
        s = r.stand;
        const platz = r.ergebnis.platz;
        j.starts++;
        j.preisgeld += r.ergebnis.preisgeld;
        saldoWoche += r.ergebnis.preisgeld;
        if (platz === 1) j.siege++;
        if (platz <= 3) j.podium++;
        if (aussicht.einschaetzung === 'favorit') j.favorit++;
        const lg = (j.ligen[v.liga] ??= { starts: 0, siege: 0, podium: 0 });
        lg.starts++; if (platz === 1) lg.siege++; if (platz <= 3) lg.podium++;
        const ev = ergebnis.ereignisse;
        if (v.liga === 'regional' && platz === 1) ev.ersterRegionalSieg ??= s.woche;
        if (v.liga === 'regional' && platz <= 3) ev.ersterRegionalPodium ??= s.woche;
        if (v.liga === 'koeniglich' && platz <= 3) ev.ersterKoenigPodium ??= s.woche;
        if (v.liga === 'koeniglich' && platz === 1) ev.ersterKoenigSieg ??= s.woche;
        if (v.liga === 'regional') {
          j.startsRegional++; if (platz === 1) j.siegeRegional++; if (platz <= 3) j.podiumRegional++;
        } else {
          j.startsDorf++; if (platz === 1) j.siegeDorf++; if (platz <= 3) j.podiumDorf++;
        }
        woche.a = true;
        notiz.push(`${v.name}: ${s.drachen[k.drachenId]!.rufname} (${aussicht.einschaetzung}) Platz ${platz}${r.ergebnis.preisgeld ? `, ${r.ergebnis.preisgeld} G` : ''}`);
      }
    }

    // 9. Ausbau und Käufe. Pflicht: Schierlampe, Fachwerkstall und Steinstall bei vollem Stall, Bruthaus bei Nest-Engpass.
    //    Danach („Luxus“, nur wenn kein Stallausbau ansteht bzw. das Geld auch dafür reicht): Coach, Geräte, Kontor, Labor.
    {
      const geld = () => s.gestuet.geld;
      if (!s.geraete.includes('schierlampe') && geld() >= GERAETE.schierlampe.preis + RESERVE) {
        kaufe('Schierlampe', GERAETE.schierlampe.preis, () => kaufeGeraet(s, 'schierlampe'));
      }
      const stallVoll = belegteBoxen(s) >= kapazitaet(s, 'stall');
      const stallPreis = ausbauPreis(s, 'stall');
      if (stallVoll && stallPreis !== null && geld() >= stallPreis + RESERVE) {
        const stufe = gebaeudeStufe(s, 'stall');
        kaufe(stufe === 1 ? 'Fachwerkstall' : 'Steinstall', stallPreis, () => baueAus(s, 'stall'));
        if (stufe === 1) ergebnis.ereignisse.fachwerk = s.woche; else ergebnis.ereignisse.stein = s.woche;
      }
      if (nestEngpass && gebaeudeStufe(s, 'bruthaus') === 1 && geld() >= 700 + RESERVE) {
        kaufe('Bruthaus', 700, () => baueAus(s, 'bruthaus'));
        ergebnis.ereignisse.bruthaus = s.woche;
      }
      // Sparziel: Solange der Stall ausbaubar ist, kauft der Spieler nur Luxus, wenn danach noch der Stallausbau bezahlbar bliebe.
      const sparziel = ausbauPreis(s, 'stall') ?? 0;
      const rennDrachen = stallDrachen(s).some((d) => !istJung(s, d) && hauptdisziplin(s, d) === 'rennen');
      const coach = (id: string) => PERSONAL_KANDIDATEN.find((k) => k.id === id)!;
      const hat = (id: string) => s.personal.some((p) => p.id === id) || entlassen.has(id);
      // Wird das Geld knapp, entlässt der Spieler den teuersten Coach (und stellt ihn nicht wieder ein).
      const teuerster = s.personal.filter((p) => p.id !== 'stallbursche').sort((a, b) => b.gehalt - a.gehalt)[0];
      if (teuerster && geld() < 300) {
        s = entlassePersonal(s, teuerster.id);
        entlassen.add(teuerster.id);
        notiz.push(`entlässt ${teuerster.name}`);
        ergebnis.entlassungen.push({ woche: s.woche, wer: teuerster.name });
      }
      type Posten = { was: string; noetig: boolean; preis: number; puffer: number; aktion: () => Spielstand; nuetzlich: boolean };
      const liste: Posten[] = [
        { was: 'Coach Schau-Handlerin Ammerland', noetig: !hat('handlerin-ammerland'), preis: 100, puffer: 18 * W, aktion: () => stellePersonalEin(s, 'handlerin-ammerland'), nuetzlich: true },
        { was: 'Messstand', noetig: !s.geraete.includes('messstand'), preis: 300, puffer: 0, aktion: () => kaufeGeraet(s, 'messstand'), nuetzlich: true },
        { was: 'Kontor Arbeitszimmer', noetig: gebaeudeStufe(s, 'kontor') === 1, preis: 800, puffer: 0, aktion: () => baueAus(s, 'kontor'), nuetzlich: true },
        { was: 'Blutprobenkasten', noetig: !s.geraete.includes('blutprobenkasten'), preis: 350, puffer: 0, aktion: () => kaufeGeraet(s, 'blutprobenkasten'), nuetzlich: true },
        { was: 'Pigmentprisma', noetig: !s.geraete.includes('pigmentprisma'), preis: 400, puffer: 0, aktion: () => kaufeGeraet(s, 'pigmentprisma'), nuetzlich: true },
        { was: 'Labor Werkstatt', noetig: gebaeudeStufe(s, 'labor') === 1, preis: 900, puffer: 0, aktion: () => baueAus(s, 'labor'), nuetzlich: true },
        { was: 'Erbfolge-Abakus', noetig: !s.geraete.includes('erbfolgeAbakus'), preis: 600, puffer: 0, aktion: () => kaufeGeraet(s, 'erbfolgeAbakus'), nuetzlich: true },
        { was: 'Bruthaus', noetig: gebaeudeStufe(s, 'bruthaus') === 1, preis: 700, puffer: 0, aktion: () => baueAus(s, 'bruthaus'), nuetzlich: true },
        { was: 'Große Sonnenwiese', noetig: gebaeudeStufe(s, 'sonnenwiese') === 1, preis: 500, puffer: 0, aktion: () => baueAus(s, 'sonnenwiese'), nuetzlich: true },
        { was: 'Coach Flugjockey Wendel', noetig: rennDrachen && !hat('flugjockey-wendel') && !hat('flugjockey-ilka'), preis: 100, puffer: 18 * W, aktion: () => stellePersonalEin(s, 'flugjockey-wendel'), nuetzlich: true },
        { was: 'Coach Flugjockey Ilka', noetig: rennDrachen && !hat('flugjockey-ilka'), preis: 300, puffer: 40 * W, aktion: () => { const x = stellePersonalEin(s, 'flugjockey-ilka'); return x.personal.some((p) => p.id === 'flugjockey-wendel') ? entlassePersonal(x, 'flugjockey-wendel') : x; }, nuetzlich: true },
        { was: 'Kontor Bibliothek', noetig: gebaeudeStufe(s, 'kontor') === 2, preis: 2000, puffer: 0, aktion: () => baueAus(s, 'kontor'), nuetzlich: true },
        { was: 'Brutgewölbe', noetig: gebaeudeStufe(s, 'bruthaus') === 2, preis: 1800, puffer: 0, aktion: () => baueAus(s, 'bruthaus'), nuetzlich: false },
        { was: 'Turmlabor', noetig: gebaeudeStufe(s, 'labor') === 2, preis: 2400, puffer: 0, aktion: () => baueAus(s, 'labor'), nuetzlich: false },
      ];
      // Nur kaufen, solange nichts Teureres davor in der Liste fehlt (kein Überspringen), höchstens ein Posten je Woche.
      for (const posten of liste) {
        if (!posten.noetig) continue;
        if (posten.was.startsWith('Coach') && coach(posten.was.includes('Ilka') ? 'flugjockey-ilka' : posten.was.includes('Wendel') ? 'flugjockey-wendel' : 'handlerin-ammerland') === undefined) continue;
        if (posten.was.includes('Abakus') && pruefeGeraetekauf(s, 'erbfolgeAbakus')?.startsWith('Im Labor')) continue;
        if (geld() >= sparziel + posten.preis + posten.puffer + RESERVE) {
          kaufe(posten.was, posten.preis, posten.aktion);
          if (posten.was === 'Bruthaus') ergebnis.ereignisse.bruthaus ??= s.woche;
          if (posten.was === 'Große Sonnenwiese') ergebnis.ereignisse.wiese ??= s.woche;
        }
        break;
      }
      // Restliche Posten neu prüfen (für „nichts mehr zu kaufen“).
      const offen = liste.filter((x) => {
        if (x.was.startsWith('Coach')) return x.noetig;
        if (x.was === 'Messstand') return !s.geraete.includes('messstand');
        if (x.was === 'Blutprobenkasten') return !s.geraete.includes('blutprobenkasten');
        if (x.was === 'Pigmentprisma') return !s.geraete.includes('pigmentprisma');
        if (x.was === 'Erbfolge-Abakus') return !s.geraete.includes('erbfolgeAbakus');
        if (x.was.startsWith('Kontor')) return gebaeudeStufe(s, 'kontor') < 3;
        if (x.was === 'Labor Werkstatt' || x.was === 'Turmlabor') return gebaeudeStufe(s, 'labor') < (x.was === 'Turmlabor' ? 3 : 2);
        if (x.was === 'Bruthaus' || x.was === 'Brutgewölbe') return gebaeudeStufe(s, 'bruthaus') < (x.was === 'Brutgewölbe' ? 3 : 2);
        if (x.was === 'Große Sonnenwiese') return gebaeudeStufe(s, 'sonnenwiese') < 2;
        return x.noetig;
      });
      const stallFertig = ausbauPreis(s, 'stall') === null;
      if (stallFertig && offen.filter((x) => x.nuetzlich).length === 0) ergebnis.ereignisse.nuetzlichesGekauft ??= s.woche;
      if (stallFertig && offen.length === 0) ergebnis.ereignisse.allesGekauft ??= s.woche;
    }

    // 10. Platz- oder Geldnot. Basis/A/B: zuerst Ruhestand, sonst den schwächsten nicht erwachsenen Nachwuchs verkaufen
    //     (bei Geldnot auch Erwachsene, nie die Gründer). Variante C: den schwächsten Drachen überhaupt.
    {
      // Geldnot: zuerst ein Nicht-Stammstarter in den Ruhestand (billiger), sonst der schwächste Nachwuchs, der noch
      // nicht erwachsen ist, sonst der schwächste erwachsene Nicht-Stammstarter aus eigener Zucht. Gründer und
      // zugekaufte Zuchtpartner bleiben; findet sich niemand, springt der Gönner ein.
      const geldnot = s.gestuet.geld < GELDNOT && eigeneDrachen(s).length > 3;
      let schleife = 0;
      while ((belegteBoxen(s) > kapazitaet(s, 'stall') || geldnot) && schleife++ < 3) {
        if (C_STRAT) {
          if (!gibSchwaechstenAb()) break;
          if (!geldnot) continue;
          break;
        }
        if (ruhestandFuerBox()) {
          if (geldnot) break;
          continue;
        }
        const stamm = stammstarter(s);
        const frei = (d: Drache) => d.herkunft === 'zucht' && lebensphase(d, s.woche) !== 'schluepfling'
          && !s.wettbewerb.offeneStarts.some((o) => o.drachenId === d.id);
        const schwach = (a: Drache, b: Drache) => potenzial(a).leistung - potenzial(b).leistung;
        const jung = stallDrachen(s).filter((d) => frei(d) && istJung(s, d)).sort(schwach)[0]
          ?? (geldnot ? stallDrachen(s).filter((d) => frei(d) && !istJung(s, d) && !stamm.has(d.id)).sort(schwach)[0] : undefined);
        if (!jung) break;
        verkaufe(jung, geldnot ? 'Geldnot' : 'Platznot');
        if (geldnot) break;
      }
      // Variante C: sobald ein Halbstarker besser ist als der schwächste Erwachsene und der Stall voll ist, Platz machen.
      if (C_STRAT && freieBoxen(s) === 0) {
        const jungeBeste = stallDrachen(s).filter((d) => lebensphase(d, s.woche) === 'halbstarker').sort((a, b) => zuchtWert(s, b) - zuchtWert(s, a))[0];
        const schwachErw = stallDrachen(s).filter((d) => ['adult', 'alt'].includes(lebensphase(d, s.woche))
          && !s.wettbewerb.offeneStarts.some((o) => o.drachenId === d.id)).sort((a, b) => zuchtWert(s, a) - zuchtWert(s, b))[0];
        if (jungeBeste && schwachErw && zuchtWert(s, jungeBeste) > zuchtWert(s, schwachErw)) verkaufe(schwachErw, 'C: besserer Nachwuchs');
      }
    }

    // 11. Wochenende
    const geldVorEnde = s.gestuet.geld;
    const r = beendeWoche(s);
    s = r.stand;
    const ev = r.bericht.ereignisse;
    j.laufend += r.bericht.finanzen.ausgaben;
    saldo.push(saldoWoche - r.bericht.finanzen.ausgaben);
    saldoWoche = 0;
    j.personal += r.bericht.finanzen.personal;
    j.verfallen += ev.filter((e) => e.art === 'eiVerfallen').length;
    const schluepfe = ev.filter((e) => e.art === 'schlupf');
    j.geschluepft += schluepfe.length;
    j.taub += ev.filter((e) => e.art === 'taubesEi').length;
    if (r.bericht.finanzen.notunterbringung > 0) j.notWochen++;
    if (ev.some((e) => e.art === 'insolvenz')) j.goenner++;
    const abschiede = ev.filter((e) => e.art === 'abschied');
    j.abschiede += abschiede.length;
    for (const e of abschiede) if (e.drachenId) infos.get(e.drachenId)!.abschied = s.woche;
    if (abschiede.length > 0) woche.ruhestandOderAbschied = true;
    for (const e of schluepfe) {
      const d = s.drachen[e.drachenId!]!;
      registriere(d);
      for (const mu of ergebnis.mutationen) if (mu.ei === d.id) mu.geschluepft = true;
      ergebnis.schlupfWochen.push(s.woche);
      const gen = generation.get(d.id)!;
      if (d.id !== startEi) ergebnis.ereignisse.ersterNachkomme ??= s.woche;
      if (gen >= 2) ergebnis.ereignisse.ersterF2 ??= s.woche;
      if (gen >= 3) ergebnis.ereignisse.ersterF3 ??= s.woche;
      woche.b = true;
      notiz.push(`Schlupf ${d.id} (${d.geschlecht === 'weiblich' ? 'w' : 'm'}, F${gen})`);
    }
    if (ev.some((e) => e.art === 'taubesEi' || e.art === 'eiVerfallen')) woche.b = true;
    for (const e of ev.filter((x) => x.art === 'phasenwechsel' && x.drachenId)) {
      const d = s.drachen[e.drachenId!];
      if (d && alterInWochen(d, s.woche) <= 24) {
        woche.b = true;
        notiz.push(e.text.replace(/ vom Aschenhorst/g, ''));
      }
    }
    for (const e of ev.filter((x) => x.art === 'abschied')) notiz.push(e.text.replace(/ vom Aschenhorst/g, ''));

    // Wochenklasse
    const routine = !woche.a && !woche.b && !woche.c && !woche.d && tagewerkGleich;
    const wk = j.wochen;
    if (woche.a) wk.a++;
    if (woche.b) wk.b++;
    if (woche.c) wk.c++;
    if (woche.d) wk.d++;
    if (routine) wk.routine++;
    if (tagewerkGleich) wk.tagewerkGleich++;
    if (anlass) wk.anlass++;
    if (woche.ruhestandOderAbschied) wk.ruhestandOderAbschied++;
    ergebnis.wochenKlassen.push(`${woche.a ? 'a' : ''}${woche.b ? 'b' : ''}${woche.c ? 'c' : ''}${woche.d ? 'd' : ''}${routine ? 'R' : ''}${tagewerkGleich ? '=' : ''}`);
    routineSerie = routine ? routineSerie + 1 : 0;
    routineSerieJahr = routine ? routineSerieJahr + 1 : 0;
    ergebnis.laengsteRoutine = Math.max(ergebnis.laengsteRoutine, routineSerie);
    j.laengsteRoutine = Math.max(j.laengsteRoutine, routineSerieJahr);

    if (chronik && w < 48) {
      const tw = s.tagewerke.vorwoche.map((t) => `${t.taetigkeit[0]!.toUpperCase()}${t.taetigkeit === 'trainieren' ? 'r' : ''}:${t.ziel}`).join(' ');
      ergebnis.chronik.push(`| ${w + 1} | ${notiz.join('; ') || '–'} | ${tw} | ${Math.round(geldVorher)} → ${Math.round(s.gestuet.geld)} |`);
    }
    void geldVorEnde;

    // Leistungskurve: Messpunkte je Drache
    for (const d of eigeneDrachen(s)) {
      registriere(d);
      const alter = alterInWochen(d, s.woche);
      if (!MESSALTER.includes(alter)) continue;
      const ph = phaenotypVon(d);
      const bS = basiswert(d, probe(s, 'schau'), s.woche, ph);
      const bR = basiswert(d, probe(s, 'rennen'), s.woche, ph);
      const kS = korridor('schau', bS.basiswert, d.bindung);
      const kR = korridor('rennen', bR.basiswert, d.bindung);
      const praes = 1 + 0.08 * d.praesentation;
      infos.get(d.id)!.kurve.push({
        alter, status: d.status, phase: lebensphase(d, s.woche, ph), haupt: hauptdisziplin(s, d),
        bSchau: bS.basiswert, bRennen: bR.basiswert, tagesform: bS.tagesform,
        schauOhneForm: bS.basiswert / bS.tagesform, rennenOhneForm: bR.basiswert / bR.tagesform,
        erfS: bS.erfahrung, erfR: bR.erfahrung, praes, schauAttr: bS.basiswert / bS.tagesform / bS.erfahrung / praes,
        rennAttr: bR.basiswert / bR.tagesform / bR.erfahrung, glanz: glanzAuspraegung(d, ph), altersf: altersfaktor(d, s.woche, ph),
        entwRenn: (d.entwicklung.geschwindigkeit + d.entwicklung.wendigkeit + d.entwicklung.ausdauer) / 3,
        bindung: d.bindung, korridorO: bindungsstufeDef(d.bindung).korridorO,
        erwartungSchau: kS.min + P_MITTEL * (kS.max - kS.min), erwartungRennen: kR.min + P_MITTEL * (kR.max - kR.min),
      });
    }

    // Jahresabschluss
    if (s.woche % W === 0) {
      const stall = stallDrachen(s);
      const erw = stall.filter((d) => ['adult', 'alt'].includes(lebensphase(d, s.woche)));
      const gens = eigeneDrachen(s).map((d) => generation.get(d.id) ?? 0);
      const pots = stall.map((d) => potenzial(d).schau).sort((a, b) => a - b);
      Object.assign(j, {
        stall: stall.length, boxen: belegteBoxen(s), schluepflinge: stall.filter((d) => lebensphase(d, s.woche) === 'schluepfling').length,
        wiese: ruhestaendler(s).length, geld: Math.round(s.gestuet.geld), ruf: s.gestuet.ruf,
        stallStufe: gebaeudeStufe(s, 'stall'), bruthausStufe: gebaeudeStufe(s, 'bruthaus'), wiesenStufe: gebaeudeStufe(s, 'sonnenwiese'),
        laborStufe: gebaeudeStufe(s, 'labor'), kontorStufe: gebaeudeStufe(s, 'kontor'), geraete: s.geraete.length,
        coaches: s.personal.length - 1, maxGeneration: Math.max(0, ...gens), generationen: gens,
        besterSchau: Math.max(0, ...erw.map((d) => basiswert(d, probe(s, 'schau'), s.woche).basiswert)),
        besterRennen: Math.max(0, ...erw.map((d) => basiswert(d, probe(s, 'rennen'), s.woche).basiswert)),
        potSchauMedian: pots.length ? pots[Math.floor(pots.length / 2)]! : 0,
        stMedian: med(stall.map((d) => standardtreue(phaenotypVon(d).aussehen, 'funkendrache'))),
        stMax: Math.max(0, ...stall.map((d) => standardtreue(phaenotypVon(d).aussehen, 'funkendrache'))),
        idealMedian: DO ? med(stall.map((d) => DO.idealAnteil(d.genom))) : 0,
        idealMax: DO ? Math.max(0, ...stall.map((d) => DO.idealAnteil(d.genom))) : 0,
      });
      jahre.push(j);
      j = neuesJahr(jahre.length + 1);
      routineSerieJahr = 0;
    }
  }
  ergebnis.drachen = [...infos.values()];
  void eiStatus;
  return ergebnis;
}

const laeufe = Array.from({ length: SEEDS }, (_, i) => lauf(i + 1));
writeFileSync(AUS, JSON.stringify({ variante: VARIANTE, seeds: SEEDS, jahre: JAHRE, p: P_MITTEL, mutationsrate: VERERBUNGS_PARAMETER.mutationsrate, laeufe }));
console.log(`geschrieben: ${AUS} (${SEEDS} Seeds, ${JAHRE} Jahre, Variante ${VARIANTE})`);
