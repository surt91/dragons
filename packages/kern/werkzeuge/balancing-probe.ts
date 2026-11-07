/**
 * Balancing-Probe (Roadmap Phase 4): simuliert mit typischen Spielerentscheidungen einige Spieljahre
 * und druckt Kennzahlen je Halbjahr (Boxen, Geld, Eier, Bindung, Erfahrung, Siege).
 *
 * Aufruf (Node 26 führt TypeScript direkt aus):
 *   node packages/kern/werkzeuge/balancing-probe.ts [--seeds 6] [--jahre 3] [--p 0.55] [--ausfuehrlich] [--detail 2]
 *
 * `--detail n` zeigt für Seed n jede Woche (Geld, Ruf, Drachen) und jeden Start (Basiswert, Platz, Gegner).
 *
 * Typischer Spieler:
 * - Tagewerke: Brutpflege für Eier im Nest und Schlüpflinge, dann Spielen mit den Jüngsten und Pflegen bzw.
 *   selbst Trainieren der Wettbewerbsdrachen (5 je Woche).
 * - Pläne: Erwachsene trainieren ihre stärkere Disziplin, ab Erschöpfung 0,5 eine Woche Pause.
 * - Wettbewerbe: die bis zu drei stärksten startberechtigten Drachen, Minispiel mit p ≈ 0,55 (± 0,15).
 * - Zucht: das Gründerpaar, sobald die Legepause vorbei ist; später auch eigener Nachwuchs (kein Inzest).
 *   Eier ins Nest, wenn Nest und (absehbar) Box frei sind, sonst an den Verband.
 * - Ausbau: Schierlampe, Fachwerkstall und Bruthaus, sobald genug Reserve da ist; bei Platznot verkauft er
 *   den schwächsten Jungdrachen.
 */
import {
  type Spielstand, type Veranstaltung, ausbauPreis, baueAus, basiswert, beendeWoche, belegteBoxen, benenneDrache,
  bereiteStartVor, bindungsstufe, bruteAus, eigeneDrachen, erwarteteInzucht, erzeugeZufall, freieBoxen, freieNester,
  freieTagewerke, gegnerfeld, gibEiAb, korridorFuer, istZuchtreif, kapazitaet, kaufeGeraet, lebensphase, neuesSpiel, planeTagewerk, pruefeStart,
  pruefeTagewerk, pruefeVerpaarung, qualitaet, stallDrachen, veranstaltungenInWoche, verkaufeDrache, verpaareDrachen,
  weisePlanZu, werteStartAus,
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
const AUSFUEHRLICH = process.argv.includes('--ausfuehrlich');
const DETAIL = zahl('detail', 0);
const RESERVE = 400;
/** Unter diesem Kontostand verkauft der Spieler Nachwuchs. */
const GELDNOT = 150;

interface Zaehler {
  preisgeld: number; startgebuehren: number; verkaeufe: number; eierErloes: number; ausbau: number; laufend: number;
  gelegt: number; gebruetet: number; abgegeben: number; verfallen: number; geschluepft: number; taub: number;
  starts: number; siege: number; podium: number; verkaufteDrachen: number; notWochen: number; goenner: number;
}

const neu = (): Zaehler => ({
  preisgeld: 0, startgebuehren: 0, verkaeufe: 0, eierErloes: 0, ausbau: 0, laufend: 0, gelegt: 0, gebruetet: 0,
  abgegeben: 0, verfallen: 0, geschluepft: 0, taub: 0, starts: 0, siege: 0, podium: 0, verkaufteDrachen: 0, notWochen: 0, goenner: 0,
});

/** Basiswert eines Drachen für eine Veranstaltung (für die Auswahl). */
function staerke(s: Spielstand, id: string, v: Veranstaltung): number {
  return basiswert(s.drachen[id]!, v, s.woche).basiswert;
}

function bessereDisziplin(s: Spielstand, id: string): 'schau' | 'rennen' {
  const probe = (d: 'schau' | 'rennen'): Veranstaltung => ({
    id: 'probe', woche: s.woche, name: 'Probe', disziplin: d, liga: 'dorf', klasse: 'offen', strecke: 'sprint',
    startgebuehr: 0, preisgeld: [], rufMindestens: 0,
  });
  // Rennwerte liegen absolut niedriger als Schauwerte; verglichen wird gegen die NPC-Mittel der Dorfliga.
  return staerke(s, id, probe('schau')) / 58 >= staerke(s, id, probe('rennen')) / 36 ? 'schau' : 'rennen';
}

function woche(s0: Spielstand, z: Zaehler, zufall: ReturnType<typeof erzeugeZufall>, detail: boolean): Spielstand {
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

  // Zucht: alle zuchtreifen Paare ohne Inzucht, die Mutter mit der längsten Pause zuerst.
  for (const w of stallDrachen(s).filter((d) => d.geschlecht === 'weiblich' && istZuchtreif(d, s.woche))) {
    const vater = stallDrachen(s).find((m) => m.geschlecht === 'maennlich' && pruefeVerpaarung(s, w.id, m.id) === null
      && erwarteteInzucht(s.stammbaum, w.id, m.id) < 0.1);
    if (!vater) continue;
    const r = verpaareDrachen(s, w.id, vater.id);
    s = r.stand;
    z.gelegt += r.ergebnis.eier.length;
  }

  // Eier: ins Nest, wenn Nest und eine Box (für den späteren Jungdrachen) frei sind, sonst abgeben.
  for (const e of Object.values(s.eier).filter((x) => x.zustand === 'gelagert')) {
    const unterwegs = Object.values(s.eier).filter((x) => x.zustand === 'nest').length
      + stallDrachen(s).filter((d) => lebensphase(d, s.woche) === 'schluepfling').length;
    const boxFrei = freieBoxen(s) - unterwegs > 0;
    if (freieNester(s) > 0 && boxFrei) {
      s = bruteAus(s, e.id);
      z.gebruetet++;
    } else if (s.woche - e.gelegt >= 1 || !boxFrei) {
      const r = gibEiAb(s, e.id);
      s = r.stand;
      z.eierErloes += r.erloes;
      z.abgegeben++;
    }
  }

  // Tagewerke: Brutpflege, dann Spielen mit Jungtieren, dann Pflegen/Trainieren der Wettbewerbsdrachen.
  const plane = (t: Parameters<typeof planeTagewerk>[1]) => {
    if (freieTagewerke(s) > 0 && pruefeTagewerk(s, t) === null) s = planeTagewerk(s, t);
  };
  for (const e of Object.values(s.eier).filter((x) => x.zustand === 'nest')) plane({ taetigkeit: 'brutpflege', ziel: e.id });
  const nachAlter = eigeneDrachen(s).sort((a, b) => b.geschluepft - a.geschluepft);
  for (const d of nachAlter.filter((x) => lebensphase(x, s.woche) === 'schluepfling')) plane({ taetigkeit: 'brutpflege', ziel: d.id });
  for (const d of nachAlter.filter((x) => ['jungdrache', 'halbstarker'].includes(lebensphase(x, s.woche)))) plane({ taetigkeit: 'spielen', ziel: d.id });
  const erwachsene = nachAlter.filter((x) => lebensphase(x, s.woche) === 'adult');
  for (let runde = 0; runde < 3 && freieTagewerke(s) > 0; runde++) {
    for (const d of erwachsene) {
      const t = runde === 1 ? { taetigkeit: 'spielen' as const, ziel: d.id } : bessereDisziplin(s, d.id) === 'schau'
        ? { taetigkeit: 'pflegen' as const, ziel: d.id }
        : { taetigkeit: 'trainieren' as const, ziel: d.id, disziplin: 'rennen' as const };
      plane(t);
    }
  }

  // Wettbewerbe: die bis zu drei stärksten startberechtigten Drachen je Veranstaltung – aber nur, wenn die
  // Obergrenze des Korridors einen Platz unter den ersten drei möglich macht (das Gegnerfeld ist vorher sichtbar).
  for (const v of veranstaltungenInWoche(s.woche)) {
    const dritter = gegnerfeld(s.zufall.seed, v).map((g) => g.ergebnis).sort((a, b) => b - a)[2] ?? 0;
    const kandidaten = stallDrachen(s).filter((d) => pruefeStart(s, v.id, d.id) === null)
      .filter((d) => korridorFuer(s, d, v, staerke(s, d.id, v)).max >= dritter)
      .sort((a, b) => staerke(s, b.id, v) - staerke(s, a.id, v)).slice(0, 3);
    for (const d of kandidaten) {
      if (pruefeStart(s, v.id, d.id) !== null) continue;
      const a = bereiteStartVor(s, v.id, d.id);
      z.startgebuehren += v.startgebuehr;
      const p = Math.min(1, Math.max(0, P_MITTEL + 0.15 * zufall.gauss()));
      const r = werteStartAus(a.stand, a.vorbereitung.start.id, p);
      if (detail) console.log('  Start', v.name, d.rufname, 'B', a.vorbereitung.basiswert, 'Platz', r.ergebnis.platz, 'Preis', r.ergebnis.preisgeld, 'Gebühr', v.startgebuehr, 'Gegner', a.vorbereitung.gegner.map((g) => g.basiswert).sort((x, y) => y - x).join(' '));
      s = r.stand;
      z.starts++;
      z.preisgeld += r.ergebnis.preisgeld;
      if (r.ergebnis.platz === 1) z.siege++;
      if (r.ergebnis.platz <= 3) z.podium++;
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

  const r = beendeWoche(s);
  z.laufend += r.bericht.finanzen.ausgaben;
  z.verfallen += r.bericht.ereignisse.filter((e) => e.art === 'eiVerfallen').length;
  z.geschluepft += r.bericht.ereignisse.filter((e) => e.art === 'schlupf').length;
  z.taub += r.bericht.ereignisse.filter((e) => e.art === 'taubesEi').length;
  if (r.bericht.finanzen.notunterbringung > 0) z.notWochen++;
  if (r.bericht.ereignisse.some((e) => e.art === 'insolvenz')) z.goenner++;
  return r.stand;
}

interface Zeile {
  woche: number; geld: number; ruf: number; drachen: number; boxen: string; bindung: number; stufen: string; erfahrung: number;
  z: Zaehler;
}

function lauf(seed: number): Zeile[] {
  let s = neuesSpiel(seed);
  const zufall = erzeugeZufall(seed * 7919 + 1);
  const zeilen: Zeile[] = [];
  let z = neu();
  for (let w = 0; w < JAHRE * 24; w++) {
    s = woche(s, z, zufall, seed === DETAIL);
    if (seed === DETAIL) console.log(s.woche, Math.round(s.gestuet.geld), s.gestuet.ruf, eigeneDrachen(s).map((d) => `${d.rufname}:${lebensphase(d, s.woche)[0]}`).join(','), Object.keys(s.eier).length);
    if (s.woche % 12 === 0) {
      const eigene = eigeneDrachen(s);
      const erwachsen = eigene.filter((d) => lebensphase(d, s.woche) === 'adult');
      const st = { scheu: 0, vertraut: 0, verbunden: 0, seelenband: 0 };
      for (const d of eigene) st[bindungsstufe(d.bindung)]++;
      zeilen.push({
        woche: s.woche, geld: Math.round(s.gestuet.geld), ruf: s.gestuet.ruf, drachen: eigene.length,
        boxen: `${belegteBoxen(s)}/${kapazitaet(s, 'stall')}`,
        bindung: Math.round(eigene.reduce((x, d) => x + d.bindung, 0) / Math.max(1, eigene.length)),
        stufen: `${st.scheu}/${st.vertraut}/${st.verbunden}/${st.seelenband}`,
        erfahrung: Math.round(erwachsen.reduce((x, d) => x + Math.max(d.erfahrung.schau, d.erfahrung.rennen), 0) / Math.max(1, erwachsen.length)),
        z,
      });
      z = neu();
    }
  }
  return zeilen;
}

const alle = Array.from({ length: SEEDS }, (_, i) => lauf(i + 1));
const mittel = (werte: number[]) => Math.round((werte.reduce((a, b) => a + b, 0) / werte.length) * 10) / 10;

console.log(`Balancing-Probe: ${SEEDS} Seeds, ${JAHRE} Jahre, Spieler-p ≈ ${P_MITTEL}\n`);
console.log('| Woche | Geld | Ruf | Drachen | Boxen | Bindung Ø | Stufen S/V/Vb/Sb | Erfahrung Ø (Adulte, beste Disz.) | Preisgeld | Startgeb. | Laufend | Ausbau | Eier-Erlös | Verkäufe | gelegt/gebrütet/abgegeben/verfallen | Schlupf/taub | Starts/Siege/Podium | Notunterbr.-Wochen | Gönner |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (let i = 0; i < alle[0]!.length; i++) {
  const z = alle.map((l) => l[i]!);
  const m = (f: (x: Zeile) => number) => mittel(z.map(f));
  const zz = (f: (x: Zaehler) => number) => m((x) => f(x.z));
  console.log(`| ${z[0]!.woche} | ${m((x) => x.geld)} | ${m((x) => x.ruf)} | ${m((x) => x.drachen)} | ${z.map((x) => x.boxen).join(' ')} | ${m((x) => x.bindung)} | ${z.map((x) => x.stufen).join(' ')} | ${m((x) => x.erfahrung)} `
    + `| ${zz((x) => x.preisgeld)} | ${zz((x) => x.startgebuehren)} | ${zz((x) => x.laufend)} | ${zz((x) => x.ausbau)} | ${zz((x) => x.eierErloes)} | ${zz((x) => x.verkaeufe)} `
    + `| ${zz((x) => x.gelegt)}/${zz((x) => x.gebruetet)}/${zz((x) => x.abgegeben)}/${zz((x) => x.verfallen)} | ${zz((x) => x.geschluepft)}/${zz((x) => x.taub)} `
    + `| ${zz((x) => x.starts)}/${zz((x) => x.siege)}/${zz((x) => x.podium)} | ${zz((x) => x.notWochen)} | ${zz((x) => x.goenner)} |`);
}
if (AUSFUEHRLICH) for (const [i, l] of alle.entries()) console.log(`Seed ${i + 1}:`, l.map((x) => `${x.woche}: ${x.geld} G, ${x.boxen}`).join(' · '));
