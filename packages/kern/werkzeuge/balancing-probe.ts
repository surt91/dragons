/**
 * Balancing-Probe (Roadmap Phase 4): simuliert mit typischen Spielerentscheidungen einige Spieljahre
 * und druckt Kennzahlen je Halbjahr (Boxen, Geld, Eier, Bindung, Erfahrung, Siege) sowie eine
 * Wettbewerbsstatistik je Liga und Disziplin.
 *
 * Aufruf (Node 26 führt TypeScript direkt aus):
 *   node packages/kern/werkzeuge/balancing-probe.ts [--seeds 6] [--jahre 3] [--p 0.55] [--profile] [--ausfuehrlich] [--detail 2] [--ohne-tage]
 *
 * `--ohne-tage` lässt die besonderen Tage weg (Vergleich: Schwerpunkte allein wirken wie früher fünf Tagewerke).
 *
 * Zeit im Fluss (ADR 0013): Der Spieler handelt nur an Halten und drückt dann „Weiter“. Gezählt werden die Halte je
 * Spieljahr nach Art (Jahre 1–2 und ab Jahr 5, bei `--jahre 8` also 5–8), wie viele Wochen ein Halt im Mittel
 * auseinanderliegt, an wie vielen Halten der Spieler etwas tut, die besonderen Tage und die Briefe je Jahr.
 *
 * Am Ende stehen die Zucht je Spieljahr (Eier, Schlupfbriefe, zu Hause aufgezogene Tiere) und die Startaussicht der
 * Gründer beim ersten Festtag in der Dorfliga.
 *
 * `--profile` vergleicht zusätzlich die Spielerprofile p ≈ 0,3 / 0,55 / 0,85 (gleiche Seeds).
 * `--detail n` zeigt für Seed n jede Woche (Geld, Ruf, Drachen) und jeden Start (Basiswert, Aussicht, Platz, Gegner).
 *
 * Typischer Spieler:
 * - Zuwendung: Zu Beginn jeder Jahreszeit (und wenn ein Platz frei wird, ein Tier schlüpft oder die Phase wechselt)
 *   verteilt er die fünf Schwerpunkte: Spielen mit den Jüngsten, dann Pflegen bzw. selbst Trainieren und Spielen der
 *   Wettbewerbsdrachen. Besondere Tage: Brutpflege für Eier im Nest und Schlüpflinge, Schauvorbereitung am Festtag
 *   für den stärksten Schaudrachen, sonst gegen Ende der Jahreszeit abwechselnd Technik üben (Wettbewerbsdrachen) und
 *   Ausflüge (der Drache mit der geringsten Bindung, reitend, wenn es geht).
 * - Pläne: Erwachsene trainieren ihre stärkere Disziplin, ab Erschöpfung 0,5 eine Woche Pause.
 * - Wettbewerbe (Festtage, ADR 0013/0014): Je Drache sucht er die Veranstaltung des Festtags mit der besten
 *   Startaussicht (höchste Liga, in der er bei durchschnittlichem Spiel aufs Podest kommt, sonst die mit dem besten
 *   Platz) und nennt die bis zu drei aussichtsreichsten Drachen, sofern ein Podestplatz möglich ist (nicht
 *   „chancenlos“). Den Start, bei dem das Spiel am meisten Plätze ausmacht, führt er selbst (Minispiel mit
 *   p ≈ 0,55 ± 0,15), die übrigen das Personal. Für die Auswahl sieht die Probe die Zahlen der Startaussicht, als
 *   hätte der Spieler einen Messstand (optimistisch).
 * - Personal: Ab zwei regelmäßigen Startern einer Disziplin stellt er nach dem ersten Jahr den Coach der Stufe 3 ein.
 * - Zucht (ADR 0012): Jedes zuchtreife Weibchen, sobald die Legepause vorbei ist – mit einem eigenen Männchen
 *   (Inzucht unter 0,1), sonst mit einem eingetragenen Halter-Männchen (Rückdeckung), sonst mit einem Deckrüden des
 *   Katalogs (gleiche Art bevorzugt, sofern das Geld reicht). Ein Ei je freiem Kinderstuben-Platz ins Nest (das mit
 *   den meisten bekannten Ideal-Allelen), die übrigen an Halter. Wird ein Jungtier in der Kinderstube erwachsen,
 *   behält er es bei freier Box, sonst vermittelt er es. Schlüpflinge bei Haltern trägt er ins Zuchtbuch ein, solange
 *   Platz ist und ihre Anlagen mindestens 55 betragen.
 * - Ausbau: Schierlampe, Fachwerkstall und Bruthaus, sobald genug Reserve da ist; bei Platz- oder Geldnot
 *   verkauft er den schwächsten Nachwuchs.
 */
import {
  type HaltArt, type Schwerpunkt, type Spielstand, type Startaussicht, type Veranstaltung, type Wochenbericht, HALTE, TECHNIKEN,
  anlagen, artBezeichnung, ausbauPreis, ausflugsziele, baueAus, basiswert, beginneAusflug, behalteJungtier, belegteBoxen,
  benenneDrache, bereiteSchauVor, bereiteStartVor, besondereTage, bindungsstufe, bruteAus, deckkatalog, eiInfo, eigeneDrachen,
  erwarteteInzucht, erzeugeZufall, festtagInWoche, freieBoxen, freieKinderstubenPlaetze, freieNester, freieZuchtbuchPlaetze,
  gegnerfeld, stellwerte, gibEiAb, istZuchtreif, kalender, kapazitaet, kaufeGeraet, kinderstubenTiere, lebensphase, mitPartner, neuesSpiel,
  pflegeBrut, pruefeAusflug, pruefeBrutpflege, pruefeEintragung, pruefeSchauvorbereitung, pruefeSchwerpunktZiel, pruefeStart,
  pruefeTechnik, pruefeVerpaarung, pruefeVermittlung, qualitaet, setzeZuwendung, stallDrachen, startaussicht, stellePersonalEin,
  trageInZuchtbuchEin, uebeTechnik, veranstaltungenInWoche, verkaufeDrache, wertetAlsLiga, vermittleDrache, verpaareDrachen, waehleImAusflug,
  weisePlanZu, weiter, werteStartAus, zuwendungsplan,
} from '../src/index.ts';

declare const process: { readonly argv: readonly string[] };
declare const console: { log(...werte: unknown[]): void };

function zahl(name: string, standard: number): number {
  const i = process.argv.indexOf(`--${name}`);
  const w = i >= 0 ? Number(process.argv[i + 1]) : standard;
  return Number.isFinite(w) ? w : standard;
}
const SEEDS = zahl('seeds', 6);
const JAHRE = zahl('jahre', 3);
const P_MITTEL = zahl('p', 0.55);
const PROFILE = process.argv.includes('--profile');
const AUSFUEHRLICH = process.argv.includes('--ausfuehrlich');
const DETAIL = zahl('detail', 0);
/** Ohne besondere Tage (zum Vergleich: Wirkung der Schwerpunkte allein, wie früher fünf Tagewerke). */
const OHNE_TAGE = process.argv.includes('--ohne-tage');
const RESERVE = 400;
/** Unter diesem Kontostand verkauft der Spieler Nachwuchs. */
const GELDNOT = 150;
/** Bezugswerte für die Wahl der Trainingsdisziplin: typische NPC-Basiswerte der Dorfliga in Schau und Rennen. */
const BEZUG = { schau: 62, rennen: 43 } as const;
const LIGA_RANG = { dorf: 0, regional: 1, koeniglich: 2 } as const;

interface Zaehler {
  preisgeld: number; startgebuehren: number; verkaeufe: number; eierErloes: number; ausbau: number; laufend: number;
  gelegt: number; gebruetet: number; abgegeben: number; verfallen: number; geschluepft: number; taub: number;
  schlupfbriefe: number; halterTaub: number; aufgezogen: number; behalten: number; vermittelt: number;
  deckrued: number; rueckdeckung: number; eingetragen: number; mutationen: number; deckgebuehren: number;
  starts: number; siege: number; podium: number; verkaufteDrachen: number; notWochen: number; goenner: number; gestundet: number;
  selbst: number; ehrungGeld: number;
  /** Halte (Stopps) und Halt-Anlässe nach Art; Stopps, an denen der Spieler etwas tut; besondere Tage nach Art; Briefe. */
  stopps: number; handelt: number; halte: Partial<Record<HaltArt, number>>; tage: Record<string, number>; briefe: number;
}

const neu = (): Zaehler => ({
  preisgeld: 0, startgebuehren: 0, verkaeufe: 0, eierErloes: 0, ausbau: 0, laufend: 0, gelegt: 0, gebruetet: 0,
  abgegeben: 0, verfallen: 0, geschluepft: 0, taub: 0, schlupfbriefe: 0, halterTaub: 0, aufgezogen: 0, behalten: 0,
  vermittelt: 0, deckrued: 0, rueckdeckung: 0, eingetragen: 0, mutationen: 0, deckgebuehren: 0,
  starts: 0, siege: 0, podium: 0, verkaufteDrachen: 0, notWochen: 0, goenner: 0, gestundet: 0, selbst: 0, ehrungGeld: 0,
  stopps: 0, handelt: 0, halte: {}, tage: {}, briefe: 0,
});

/** Wettbewerbsstatistik je Liga und Disziplin (über das ganze Spiel). */
interface Wertung {
  starts: number; siege: number; podium: number; platz: number; teilnehmer: number;
  /** Summe der Plätze laut Startaussicht bei p = 0,3 / 0,5 / 0,8. */
  aussicht: [number, number, number];
}
type Statistik = Record<string, Wertung>;

function wertung(st: Statistik, schluessel: string): Wertung {
  return (st[schluessel] ??= { starts: 0, siege: 0, podium: 0, platz: 0, teilnehmer: 0, aussicht: [0, 0, 0] });
}

/** Basiswert eines Drachen für eine Veranstaltung (für die Auswahl). */
function staerke(s: Spielstand, id: string, v: Veranstaltung): number {
  return basiswert(s.drachen[id]!, v, s.woche).basiswert;
}

function bessereDisziplin(s: Spielstand, id: string): 'schau' | 'rennen' {
  const probe = (d: 'schau' | 'rennen'): Veranstaltung => ({
    id: 'probe', woche: s.woche, name: 'Probe', disziplin: d, modus: 'feld', liga: 'dorf', klasse: 'offen', strecke: 'sprint',
    startgebuehr: 0, preisgeld: [], rufMindestens: 0, festtag: 'probe', meisterschaft: false,
  });
  // Rennwerte liegen absolut niedriger als Schauwerte; verglichen wird gegen typische NPC-Werte.
  return staerke(s, id, probe('schau')) / BEZUG.schau >= staerke(s, id, probe('rennen')) / BEZUG.rennen ? 'schau' : 'rennen';
}

/** Plan der Zuwendung: Spielen mit den Jüngsten, dann Pflegen bzw. Training und Spielen der Erwachsenen (fünf Plätze). */
function planeZuwendung(s: Spielstand): Spielstand {
  const plan: Schwerpunkt[] = [];
  const dazu = (sp: Schwerpunkt) => {
    if (plan.length < 5 && pruefeSchwerpunktZiel(s, sp) === null) plan.push(sp);
  };
  const nachAlter = eigeneDrachen(s).filter((d) => d.status === 'stall').sort((a, b) => b.geschluepft - a.geschluepft);
  for (const d of nachAlter.filter((x) => ['schluepfling', 'jungdrache', 'halbstarker'].includes(lebensphase(x, s.woche)))) dazu({ taetigkeit: 'spielen', ziel: d.id });
  const erwachsene = nachAlter.filter((x) => lebensphase(x, s.woche) === 'adult');
  for (let runde = 0; runde < 3 && plan.length < 5; runde++) {
    for (const d of erwachsene) {
      dazu(runde === 1 ? { taetigkeit: 'spielen', ziel: d.id } : bessereDisziplin(s, d.id) === 'schau'
        ? { taetigkeit: 'pflegen', ziel: d.id } : { taetigkeit: 'trainieren', ziel: d.id, disziplin: 'rennen' });
    }
  }
  return setzeZuwendung(s, plan);
}

/** Besondere Tage: Brutpflege, Schauvorbereitung am Festtag, gegen Ende der Jahreszeit Technik und Ausflüge. */
function besondereTageNutzen(s0: Spielstand, z: Zaehler, zufall: ReturnType<typeof erzeugeZufall>): Spielstand {
  let s = s0;
  const zaehle = (art: string) => (z.tage[art] = (z.tage[art] ?? 0) + 1);
  const ziele = [
    ...Object.values(s.eier).filter((e) => e.zustand === 'nest').map((e) => e.id),
    ...stallDrachen(s).filter((d) => lebensphase(d, s.woche) === 'schluepfling').map((d) => d.id),
  ];
  for (const id of ziele) {
    if (pruefeBrutpflege(s, id) === null) {
      s = pflegeBrut(s, id).stand;
      zaehle('brutpflege');
    }
  }
  const fest = festtagInWoche(s.woche);
  if (fest) {
    const schau = stallDrachen(s).filter((d) => lebensphase(d, s.woche) === 'adult' && bessereDisziplin(s, d.id) === 'schau')
      .sort((a, b) => b.erfahrung.schau - a.erfahrung.schau)[0];
    if (schau && pruefeSchauvorbereitung(s, schau.id) === null) {
      s = bereiteSchauVor(s, schau.id).stand;
      zaehle('schauvorbereitung');
    }
  }
  // Gegen Ende der Jahreszeit (die nächsten Halte reichen nicht mehr) die übrigen Tage nutzen.
  const tage = besondereTage(s);
  let runde = 0;
  while (besondereTage(s).uebrig > 0 && tage.letzteWoche - s.woche < 3 && runde++ < 5) {
    const erwachsene = stallDrachen(s).filter((d) => lebensphase(d, s.woche) === 'adult');
    const technik = runde % 2 === 1
      ? erwachsene.flatMap((d) => Object.keys(TECHNIKEN).filter((t) => TECHNIKEN[t]!.anwendung.disziplin === bessereDisziplin(s, d.id))
        .map((t) => ({ d: d.id, t }))).find((x) => pruefeTechnik(s, x.d, x.t) === null)
      : undefined;
    if (technik) {
      s = uebeTechnik(s, technik.d, technik.t).stand;
      zaehle('technik');
      continue;
    }
    const gast = eigeneDrachen(s).filter((d) => ausflugsziele(s, d.id).some((x) => x.grund === null)).sort((a, b) => a.bindung - b.bindung)[0];
    if (!gast) break;
    const moeglich = ausflugsziele(s, gast.id).filter((x) => x.grund === null);
    const ziel = moeglich.find((x) => x.reiten) ?? moeglich[zufall.ganzzahl(0, moeglich.length - 1)]!;
    if (pruefeAusflug(s, gast.id, ziel.id) !== null) break;
    s = beginneAusflug(s, gast.id, ziel.id).stand;
    s = waehleImAusflug(s, zufall.chance(0.5) ? 0 : 1).stand;
    zaehle(ziel.reiten ? 'ausflug (geritten)' : 'ausflug');
  }
  return s;
}

/** Was der Spieler an einem Halt tut (alles, was gerade ansteht). Liefert den Stand und ob er etwas getan hat. */
function zug(s0: Spielstand, z: Zaehler, st: Statistik, zufall: ReturnType<typeof erzeugeZufall>, pMittel: number, detail: boolean, neuPlanen: boolean): Spielstand {
  let s = s0;
  // Namensgebung
  for (const d of stallDrachen(s)) if (!d.benannt) s = benenneDrache(s, d.id, `Jung${d.id}`.replace(/\d/g, (c) => 'abcdefghij'[Number(c)]!));

  // Pläne: Erwachsene trainieren ihre stärkere Disziplin, Pause bei Erschöpfung.
  for (const d of stallDrachen(s)) {
    const phase = lebensphase(d, s.woche);
    if (phase === 'adult' || phase === 'halbstarker') {
      const plan = d.erschoepfung >= 0.5 ? null : bessereDisziplin(s, d.id) === 'schau' ? 'plan-schau' : 'plan-rennen';
      if (d.planId !== plan) s = weisePlanZu(s, plan, [d.id]);
    }
  }

  // Kinderstube: Erwachsene behalten (freie Box) oder an einen Halter vermitteln.
  for (const d of kinderstubenTiere(s).filter((x) => s.woche - x.geschluepft >= 12)) {
    if (freieBoxen(s) > 0) {
      s = behalteJungtier(s, d.id);
      z.behalten++;
    } else if (pruefeVermittlung(s, d.id) === null) {
      const r = vermittleDrache(s, d.id);
      s = r.stand;
      z.verkaeufe += r.erloes;
      z.vermittelt++;
    }
  }

  // Zucht: jedes zuchtreife Weibchen – eigenes Männchen, sonst Rückdeckung, sonst Deckrüde des Katalogs.
  const inzuchtArm = (w: string, v: string) => erwarteteInzucht(mitPartner(s, v).stammbaum, w, v) < 0.1;
  for (const w of stallDrachen(s).filter((d) => d.geschlecht === 'weiblich' && istZuchtreif(d, s.woche))) {
    const kandidaten = [
      ...stallDrachen(s).filter((m) => m.geschlecht === 'maennlich').map((m) => m.id),
      ...s.zucht.zuchtbuch,
      ...deckkatalog(s).filter((r) => r.gebuehr <= s.gestuet.geld - RESERVE)
        .sort((a, b) => Number(b.art === artBezeichnung(w.artanteile)) - Number(a.art === artBezeichnung(w.artanteile)) || b.gebuehr - a.gebuehr)
        .map((r) => r.id),
    ];
    const art = (v: string) => (s.drachen[v] && s.drachen[v]!.status !== 'fremd' ? (s.drachen[v]!.status === 'halter' ? 1 : 0) : 2);
    const vater = kandidaten.sort((a, b) => art(a) - art(b)).find((v) => pruefeVerpaarung(s, w.id, v) === null && inzuchtArm(w.id, v));
    if (!vater) continue;
    const partner = art(vater);
    const r = verpaareDrachen(s, w.id, vater);
    s = r.stand;
    z.gelegt += r.ergebnis.eier.length;
    z.deckgebuehren += r.ergebnis.gebuehr;
    if (r.ergebnis.erfolg && partner === 2) z.deckrued++;
    if (r.ergebnis.erfolg && partner === 1) z.rueckdeckung++;
  }

  // Eier: das Ei mit den meisten bekannten Ideal-Allelen ins Nest, wenn die Kinderstube (oder eine Box) frei wird;
  // die übrigen an Halter.
  const gelagert = Object.values(s.eier).filter((x) => x.zustand === 'gelagert')
    .map((e) => ({ e, wert: eiInfo(s, e.id).zuchtziele.reduce((x, y) => x + (y.kopien ?? 0), 0) }))
    .sort((a, b) => b.wert - a.wert);
  for (const { e } of gelagert) {
    const unterwegs = Object.values(s.eier).filter((x) => x.zustand === 'nest').length
      + stallDrachen(s).filter((d) => lebensphase(d, s.woche) === 'schluepfling').length;
    const platz = freieKinderstubenPlaetze(s) + Math.max(0, freieBoxen(s) - 1) - unterwegs > 0;
    if (freieNester(s) > 0 && platz) {
      s = bruteAus(s, e.id);
      z.gebruetet++;
    } else {
      const r = gibEiAb(s, e.id);
      s = r.stand;
      z.eierErloes += r.erloes;
      z.abgegeben++;
    }
  }

  // Zuchtbuch: neue Halter-Tiere mit guten Anlagen eintragen, solange Platz ist.
  for (const d of Object.values(s.drachen).filter((x) => x.status === 'halter' && x.herkunft === 'zucht' && x.beiHalter?.seit === s.woche)) {
    if (freieZuchtbuchPlaetze(s) > 0 && anlagen(d) >= 55 && s.gestuet.geld > RESERVE && pruefeEintragung(s, d.id) === null) {
      s = trageInZuchtbuchEin(s, d.id);
      z.eingetragen++;
    }
  }

  // Zuwendung und besondere Tage.
  if (neuPlanen || zuwendungsplan(s).hinweise.length > 0) s = planeZuwendung(s);
  if (!OHNE_TAGE) s = besondereTageNutzen(s, z, zufall);

  // Wettbewerbe (Festtag): je Drache die Veranstaltung mit der besten Aussicht, dann die bis zu drei besten Drachen.
  // Die Probe sieht die Zahlen der Startaussicht, als hätte der Spieler einen Messstand.
  const gemessen = (x: Spielstand): Spielstand => (x.geraete.includes('messstand') ? x : { ...x, geraete: [...x.geraete, 'messstand'] });
  const veranstaltungen = veranstaltungenInWoche(s.woche);
  if (veranstaltungen.length > 0) {
    const wahl = (x: Spielstand, id: string): Startaussicht | null => {
      const moeglich = veranstaltungen.filter((v) => !wertetAlsLiga(v.disziplin) && pruefeStart(x, v.id, id) === null)
        .map((v) => startaussicht(gemessen(x), v.id, id)).filter((a) => a.einschaetzung !== 'chancenlos');
      return moeglich.sort((a, b) => {
        const podestA = a.zahlen!.stufen[1]!.platz <= 3 ? 1 : 0;
        const podestB = b.zahlen!.stufen[1]!.platz <= 3 ? 1 : 0;
        return podestB - podestA || (podestA ? LIGA_RANG[b.veranstaltung.liga] - LIGA_RANG[a.veranstaltung.liga] : 0)
          || a.zahlen!.stufen[1]!.platz - b.zahlen!.stufen[1]!.platz || b.zahlen!.stufen[1]!.preisgeld - a.zahlen!.stufen[1]!.preisgeld;
      })[0] ?? null;
    };
    const kandidaten = stallDrachen(s).map((d) => wahl(s, d.id)).filter((a): a is Startaussicht => a !== null)
      .sort((a, b) => b.zahlen!.stufen[1]!.preisgeld - a.zahlen!.stufen[1]!.preisgeld || a.zahlen!.stufen[1]!.platz - b.zahlen!.stufen[1]!.platz)
      .slice(0, 3);
    // Selbst führen: wo gutes Spiel die meisten Plätze ausmacht.
    const selbst = [...kandidaten].sort((a, b) => (b.zahlen!.stufen[0]!.platz - b.zahlen!.stufen[2]!.platz) - (a.zahlen!.stufen[0]!.platz - a.zahlen!.stufen[2]!.platz))[0];
    for (const k of kandidaten) {
      // Eigene, schon gewertete Starts zählen mit: die Aussicht vor jeder Nennung neu ansehen.
      const v = k.veranstaltung;
      const aussicht = startaussicht(gemessen(s), v.id, k.drachenId);
      if (aussicht.grund !== null || aussicht.einschaetzung === 'chancenlos') continue;
      const fuehrung = k === selbst ? 'selbst' as const : 'personal' as const;
      const a = bereiteStartVor(s, v.id, k.drachenId, { fuehrung });
      z.startgebuehren += v.startgebuehr;
      if (a.vorbereitung.start.gestundet) z.gestundet++;
      const p = Math.min(1, Math.max(0, pMittel + 0.15 * zufall.gauss()));
      const r = werteStartAus(a.stand, a.vorbereitung.start.id, fuehrung === 'selbst' ? p : 'coach');
      if (detail) {
        console.log('  Start', v.name, s.drachen[k.drachenId]!.rufname, fuehrung, 'B', a.vorbereitung.basiswert, `Aussicht ${aussicht.einschaetzung} ${aussicht.zahlen!.stufen.map((x) => x.platz).join('/')}`,
          'Platz', r.ergebnis.platz, 'Preis', r.ergebnis.preisgeld, 'Gebühr', v.startgebuehr,
          'Gegner', gegnerfeld(s.zufall.seed, v, stellwerte(s)).map((g) => `${g.art.slice(0, 2)}${g.basiswert}`).sort((x, y) => Number(y.slice(2)) - Number(x.slice(2))).join(' '));
      }
      s = r.stand;
      z.starts++;
      if (fuehrung === 'selbst') z.selbst++;
      z.preisgeld += r.ergebnis.preisgeld;
      if (r.ergebnis.platz === 1) z.siege++;
      if (r.ergebnis.platz! <= 3) z.podium++;
      for (const w of [wertung(st, `${v.liga}-${v.disziplin}`), wertung(st, `einschaetzung-${aussicht.einschaetzung}`)]) {
        w.starts++;
        w.siege += r.ergebnis.platz === 1 ? 1 : 0;
        w.podium += r.ergebnis.platz! <= 3 ? 1 : 0;
        w.platz += r.ergebnis.platz!;
        w.teilnehmer += r.ergebnis.teilnehmer;
        aussicht.zahlen!.stufen.forEach((x, i) => (w.aussicht[i] = (w.aussicht[i] ?? 0) + x.platz));
      }
    }
  }

  // Personal: nach dem ersten Jahr ein Coach der Stufe 3 für die Disziplin mit mindestens zwei Startern.
  if (s.woche >= 24 && !s.personal.some((x) => x.stufe === 3)) {
    for (const disziplin of ['schau', 'rennen'] as const) {
      const starter = stallDrachen(s).filter((d) => lebensphase(d, s.woche) === 'adult' && bessereDisziplin(s, d.id) === disziplin).length;
      const id = disziplin === 'schau' ? 'handlerin-ammerland' : 'flugjockey-wendel';
      if (starter >= 2 && s.gestuet.geld >= 100 + RESERVE && !s.personal.some((x) => x.rolle === 'coach' && x.stufe === 3)) s = stellePersonalEin(s, id);
    }
  }

  // Ausbau: Schierlampe, dann Fachwerkstall, dann Bruthaus.
  const kaufe = (preis: number, aktion: () => Spielstand) => {
    if (s.gestuet.geld >= preis + RESERVE) {
      s = aktion();
      z.ausbau += preis;
    }
  };
  if (!s.geraete.includes('schierlampe')) kaufe(250, () => kaufeGeraet(s, 'schierlampe'));
  if (s.gebaeude.stall === 1 && belegteBoxen(s) >= 3) kaufe(ausbauPreis(s, 'stall')!, () => baueAus(s, 'stall'));
  else if (s.gebaeude.bruthaus === 1 && s.gebaeude.stall >= 2) kaufe(ausbauPreis(s, 'bruthaus')!, () => baueAus(s, 'bruthaus'));

  // Platz- oder Geldnot: den schwächsten Nachwuchs verkaufen (die Gründer bleiben).
  const geldnot = s.gestuet.geld < GELDNOT && eigeneDrachen(s).length > 3;
  if (belegteBoxen(s) > kapazitaet(s, 'stall') || geldnot) {
    const jung = stallDrachen(s).filter((d) => d.herkunft === 'zucht' && lebensphase(d, s.woche) !== 'schluepfling'
      && (geldnot || lebensphase(d, s.woche) !== 'adult') && !s.wettbewerb.offeneStarts.some((o) => o.drachenId === d.id))
      .sort((a, b) => qualitaet(a, s.woche) - qualitaet(b, s.woche))[0];
    if (jung) {
      const r = verkaufeDrache(s, jung.id);
      s = r.stand;
      z.verkaeufe += r.erloes;
      z.verkaufteDrachen++;
    }
  }

  return s;
}

/** Wertet die Wochenberichte eines „Weiter“ aus. */
function zaehleWochen(z: Zaehler, berichte: readonly Wochenbericht[]): void {
  for (const b of berichte) {
    z.laufend += b.finanzen.ausgaben;
    z.verfallen += b.ereignisse.filter((e) => e.art === 'eiAbgegeben').length;
    z.geschluepft += b.ereignisse.filter((e) => e.art === 'schlupf').length;
    z.taub += b.ereignisse.filter((e) => e.art === 'taubesEi' && !e.text.startsWith('Bei ')).length;
    z.halterTaub += b.ereignisse.filter((e) => e.art === 'taubesEi' && e.text.startsWith('Bei ')).length;
    z.schlupfbriefe += b.ereignisse.filter((e) => e.art === 'schlupfbrief').length;
    z.aufgezogen += b.ereignisse.filter((e) => e.art === 'kinderstube' && /erwachsen/.test(e.text)).length;
    z.mutationen += b.ereignisse.filter((e) => e.art === 'mutation').length;
    if (b.finanzen.notunterbringung > 0) z.notWochen++;
    if (b.ereignisse.some((e) => e.art === 'insolvenz')) z.goenner++;
  }
}

interface Zeile {
  woche: number; geld: number; ruf: number; drachen: number; boxen: string; bindung: number; stufen: string; erfahrung: number;
  z: Zaehler;
}

function lauf(seed: number, pMittel: number): { zeilen: Zeile[]; statistik: Statistik } {
  let s = neuesSpiel(seed);
  const zufall = erzeugeZufall(seed * 7919 + 1);
  const zeilen: Zeile[] = [];
  const statistik: Statistik = {};
  let z = neu();
  const detail = seed === DETAIL && pMittel === P_MITTEL;
  let neuPlanen = true;
  while (s.woche < JAHRE * 24) {
    const vorZug = JSON.stringify(s);
    s = zug(s, z, statistik, zufall, pMittel, detail, neuPlanen);
    if (JSON.stringify(s) !== vorZug) z.handelt++;
    const briefe = s.post.length > 0 ? s.post[s.post.length - 1]!.id : '';
    const ehrungenVorher = s.wettbewerb.ehrungen.length;
    const r = weiter(s);
    s = r.stand;
    z.ehrungGeld += s.wettbewerb.ehrungen.slice(ehrungenVorher).reduce((a, e) => a + e.preisgeld, 0);
    zaehleWochen(z, r.bericht.wochenberichte);
    const ab = s.post.findIndex((b) => b.id === briefe);
    z.briefe += s.post.length - 1 - ab;
    z.stopps++;
    for (const h of r.halte) z.halte[h.art] = (z.halte[h.art] ?? 0) + 1;
    neuPlanen = r.halte.some((h) => ['jahreszeit', 'schlupf', 'phasenwechsel', 'erwachsen', 'abschied'].includes(h.art));
    if (detail) {
      console.log(s.woche, Math.round(s.gestuet.geld), s.gestuet.ruf, eigeneDrachen(s).map((d) => `${d.rufname}:${lebensphase(d, s.woche)[0]}`).join(','),
        Object.keys(s.eier).length, '| Halt:', r.halte.map((h) => h.art).join(', '));
    }
    if (s.woche % 12 === 0) {
      const eigene = eigeneDrachen(s);
      const erwachsen = eigene.filter((d) => lebensphase(d, s.woche) === 'adult');
      const stufen = { scheu: 0, vertraut: 0, verbunden: 0, seelenband: 0 };
      for (const d of eigene) stufen[bindungsstufe(d.bindung)]++;
      zeilen.push({
        woche: s.woche, geld: Math.round(s.gestuet.geld), ruf: s.gestuet.ruf, drachen: eigene.length,
        boxen: `${belegteBoxen(s)}/${kapazitaet(s, 'stall')}`,
        bindung: Math.round(eigene.reduce((x, d) => x + d.bindung, 0) / Math.max(1, eigene.length)),
        stufen: `${stufen.scheu}/${stufen.vertraut}/${stufen.verbunden}/${stufen.seelenband}`,
        erfahrung: Math.round(erwachsen.reduce((x, d) => x + Math.max(d.erfahrung.schau, d.erfahrung.rennen), 0) / Math.max(1, erwachsen.length)),
        z,
      });
      z = neu();
    }
  }
  return { zeilen, statistik };
}

const mittel = (werte: number[]) => Math.round((werte.reduce((a, b) => a + b, 0) / Math.max(1, werte.length)) * 10) / 10;
const komma = (x: number) => String(x).replace('.', ',');
const prozent = (teil: number, ganz: number) => (ganz > 0 ? `${Math.round((100 * teil) / ganz)} %` : '–');

function summiere(laeufe: { statistik: Statistik }[]): Statistik {
  const summe: Statistik = {};
  for (const l of laeufe) {
    for (const [k, w] of Object.entries(l.statistik)) {
      const x = (summe[k] ??= { starts: 0, siege: 0, podium: 0, platz: 0, teilnehmer: 0, aussicht: [0, 0, 0] });
      x.starts += w.starts; x.siege += w.siege; x.podium += w.podium; x.platz += w.platz; x.teilnehmer += w.teilnehmer;
      w.aussicht.forEach((a, i) => (x.aussicht[i] = (x.aussicht[i] ?? 0) + a));
    }
  }
  return summe;
}

const laeufe = Array.from({ length: SEEDS }, (_, i) => lauf(i + 1, P_MITTEL));
const alle = laeufe.map((l) => l.zeilen);

console.log(`Balancing-Probe: ${SEEDS} Seeds, ${JAHRE} Jahre, Spieler-p ≈ ${komma(P_MITTEL)}\n`);
console.log('| Woche | Geld | Ruf | Drachen | Boxen | Bindung Ø | Stufen S/V/Vb/Sb | Erfahrung Ø (Adulte, beste Disz.) | Preisgeld | Ehrung | Startgeb. | Laufend | Ausbau | Eier-Erlös | Verkäufe/Vermittlungen | gelegt/gebrütet/abgegeben/von selbst an Halter | Schlupf zu Hause/taub | Schlupfbriefe/taub beim Halter | Kinderstube erwachsen (behalten/vermittelt) | Deckrüde/Rückdeckung (Gebühren) | eingetragen | Mutationen | Starts (selbst)/Siege/Podium | Notunterbr.-Wochen | Gönner | angeschrieben |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (let i = 0; i < alle[0]!.length; i++) {
  const z = alle.map((l) => l[i]!);
  const m = (f: (x: Zeile) => number) => mittel(z.map(f));
  const zz = (f: (x: Zaehler) => number) => m((x) => f(x.z));
  console.log(`| ${z[0]!.woche} | ${m((x) => x.geld)} | ${m((x) => x.ruf)} | ${m((x) => x.drachen)} | ${z.map((x) => x.boxen).join(' ')} | ${m((x) => x.bindung)} | ${z.map((x) => x.stufen).join(' ')} | ${m((x) => x.erfahrung)} `
    + `| ${zz((x) => x.preisgeld)} | ${zz((x) => x.ehrungGeld)} | ${zz((x) => x.startgebuehren)} | ${zz((x) => x.laufend)} | ${zz((x) => x.ausbau)} | ${zz((x) => x.eierErloes)} | ${zz((x) => x.verkaeufe)} `
    + `| ${zz((x) => x.gelegt)}/${zz((x) => x.gebruetet)}/${zz((x) => x.abgegeben)}/${zz((x) => x.verfallen)} | ${zz((x) => x.geschluepft)}/${zz((x) => x.taub)} `
    + `| ${zz((x) => x.schlupfbriefe)}/${zz((x) => x.halterTaub)} | ${zz((x) => x.aufgezogen)} (${zz((x) => x.behalten)}/${zz((x) => x.vermittelt)}) `
    + `| ${zz((x) => x.deckrued)}/${zz((x) => x.rueckdeckung)} (${zz((x) => x.deckgebuehren)}) | ${zz((x) => x.eingetragen)} | ${zz((x) => x.mutationen)} `
    + `| ${zz((x) => x.starts)} (${zz((x) => x.selbst)})/${zz((x) => x.siege)}/${zz((x) => x.podium)} | ${zz((x) => x.notWochen)} | ${zz((x) => x.goenner)} | ${zz((x) => x.gestundet)} |`);
}

console.log(`\nZucht je Spieljahr (Mittel über ${SEEDS} Seeds):\n`);
console.log('| Jahr | Eier gelegt | zu Hause gebrütet | an Halter | Schlupfbriefe | zu Hause geschlüpft | zu Hause aufgezogen (Kinderstube erwachsen) | Mutationen |');
console.log('|---|---|---|---|---|---|---|---|');
for (let j = 0; j < JAHRE; j++) {
  const summe = (f: (z: Zaehler) => number) => komma(mittel(alle.map((l) => l.slice(2 * j, 2 * j + 2).reduce((a, x) => a + f(x.z), 0))));
  console.log(`| ${j + 1} | ${summe((z) => z.gelegt)} | ${summe((z) => z.gebruetet)} | ${summe((z) => z.abgegeben + z.verfallen)} | ${summe((z) => z.schlupfbriefe)} `
    + `| ${summe((z) => z.geschluepft)} | ${summe((z) => z.aufgezogen)} | ${summe((z) => z.mutationen)} |`);
}

// Halte je Spieljahr (ADR 0013): Jahre 1–2 und ab Jahr 5.
{
  const jahre = (von: number, bis: number) => Array.from({ length: Math.max(0, Math.min(JAHRE, bis) - von + 1) }, (_, i) => von + i);
  const gruppen = [['Jahre 1–2', jahre(1, 2)], [`Jahre 5–${Math.max(5, JAHRE)}`, jahre(5, JAHRE)]] as const;
  const jeJahr = (js: readonly number[], f: (z: Zaehler) => number) => (js.length === 0 ? '–'
    : komma(mittel([mittel(alle.map((l) => js.reduce((a, j) => a + l.slice(2 * j - 2, 2 * j).reduce((x, y) => x + f(y.z), 0), 0))) / js.length])));
  console.log(`\nHalte je Spieljahr (Mittel über ${SEEDS} Seeds; ein Halt kann mehrere Anlässe haben):\n`);
  console.log(`| Kennzahl | ${gruppen.map((g) => g[0]).join(' | ')} |`);
  console.log(`|---|${gruppen.map(() => '---').join('|')}|`);
  console.log(`| **Halte (Stopps)** | ${gruppen.map((g) => jeJahr(g[1], (z) => z.stopps)).join(' | ')} |`);
  console.log(`| davon mit Handlung des Spielers | ${gruppen.map((g) => jeJahr(g[1], (z) => z.handelt)).join(' | ')} |`);
  for (const art of Object.keys(HALTE.rang) as HaltArt[]) {
    console.log(`| Anlass ${art} | ${gruppen.map((g) => jeJahr(g[1], (z) => z.halte[art] ?? 0)).join(' | ')} |`);
  }
  for (const t of ['brutpflege', 'schauvorbereitung', 'technik', 'ausflug', 'ausflug (geritten)']) {
    console.log(`| besonderer Tag ${t} | ${gruppen.map((g) => jeJahr(g[1], (z) => z.tage[t] ?? 0)).join(' | ')} |`);
  }
  console.log(`| Briefe | ${gruppen.map((g) => jeJahr(g[1], (z) => z.briefe)).join(' | ')} |`);
}

// Gründer beim ersten Festtag (Woche 2 im Jahr 1, Dorfliga): Einschätzung der Startaussicht (mit Messstand-Zahlen).
const gruender: Record<string, number> = {};
let gruenderStarts = 0;
for (let seed = 1; seed <= Math.max(SEEDS, 20); seed++) {
  const s0 = neuesSpiel(seed);
  const s = { ...s0, woche: 1, geraete: [...s0.geraete, 'messstand' as const] };
  for (const d of stallDrachen(s).filter((x) => x.herkunft === 'start')) {
    for (const v of veranstaltungenInWoche(1).filter((x) => x.liga === 'dorf')) {
      const a = startaussicht(s, v.id, d.id);
      const k = `${v.disziplin} ${a.einschaetzung}`;
      gruender[k] = (gruender[k] ?? 0) + 1;
      if (v.disziplin === 'schau') gruenderStarts++;
    }
  }
}
console.log(`\nGründer beim ersten Festtag in der Dorfliga (${Math.max(SEEDS, 20)} Seeds, je Gründer und Disziplin):\n`);
for (const [k, n] of Object.entries(gruender).sort()) console.log(`- ${k}: ${prozent(n, gruenderStarts)}`);

console.log('\nWettbewerbe (alle Seeds; Platz laut Startaussicht vor der Nennung, ohne Rauschen):\n');
console.log('| Liga · Disziplin | Starts je Spiel | Siege | Podium | Ø Platz (Ø Teilnehmer) | Ø Platz bei p = 0,3 / 0,5 / 0,8 | Δ Plätze 0,3 → 0,8 |');
console.log('|---|---|---|---|---|---|---|');
for (const [k, w] of Object.entries(summiere(laeufe)).sort((a, b) => (a[0].startsWith('einschaetzung') ? 1 : 0) - (b[0].startsWith('einschaetzung') ? 1 : 0) || a[0].localeCompare(b[0]))) {
  const a = w.aussicht.map((x) => komma(mittel([x / w.starts])));
  console.log(`| ${k.replace('-', ' · ')} | ${komma(mittel([w.starts / SEEDS]))} | ${prozent(w.siege, w.starts)} | ${prozent(w.podium, w.starts)} `
    + `| ${komma(mittel([w.platz / w.starts]))} (${komma(mittel([w.teilnehmer / w.starts]))}) | ${a.join(' / ')} | ${komma(mittel([(w.aussicht[0] - w.aussicht[2]) / w.starts]))} |`);
}

if (PROFILE) {
  console.log(`\nSpielerprofile nach ${JAHRE} Jahren (je ${SEEDS} Seeds):\n`);
  console.log('| Spieler-p | Geld | Ruf | Drachen | Preisgeld je Jahr | Starts je Jahr | Siege | Podium | Gönner (Wochen) | angeschrieben |');
  console.log('|---|---|---|---|---|---|---|---|---|---|');
  for (const p of [0.3, 0.55, 0.85]) {
    const l = p === P_MITTEL ? laeufe : Array.from({ length: SEEDS }, (_, i) => lauf(i + 1, p));
    const ende = l.map((x) => x.zeilen.at(-1)!);
    const summe = (f: (z: Zaehler) => number) => mittel(l.map((x) => x.zeilen.reduce((a, z) => a + f(z.z), 0)));
    const starts = summe((z) => z.starts);
    console.log(`| ${komma(p)} | ${mittel(ende.map((x) => x.geld))} | ${mittel(ende.map((x) => x.ruf))} | ${mittel(ende.map((x) => x.drachen))} `
      + `| ${Math.round(summe((z) => z.preisgeld) / JAHRE)} | ${komma(mittel([starts / JAHRE]))} | ${prozent(summe((z) => z.siege), starts)} | ${prozent(summe((z) => z.podium), starts)} `
      + `| ${komma(summe((z) => z.goenner))} | ${komma(summe((z) => z.gestundet))} |`);
  }
}

if (AUSFUEHRLICH) for (const [i, l] of alle.entries()) console.log(`Seed ${i + 1}:`, l.map((x) => `${x.woche}: ${x.geld} G, ${x.boxen}`).join(' · '));
