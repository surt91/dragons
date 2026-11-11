/**
 * Auswertung des Langzeit-Experiments: liest daten-<variante>.json (aus langzeit.ts) und druckt Markdown-Tabellen.
 *
 *   node auswertung.ts daten-basis.json            # alle Tabellen einer Variante
 *   node auswertung.ts --vergleich daten-basis.json daten-A.json daten-B.json daten-C.json
 */
import { readFileSync } from 'node:fs';

declare const process: { readonly argv: readonly string[] };
const W = 24;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const lade = (datei: string): Any => JSON.parse(readFileSync(datei, 'utf8'));
const komma = (x: number, n = 1) => (Number.isFinite(x) ? String(Math.round(x * 10 ** n) / 10 ** n).replace('.', ',') : '–');
const sortiert = (xs: number[]) => [...xs].sort((a, b) => a - b);
function quantil(xs: number[], q: number): number {
  const s = sortiert(xs);
  if (s.length === 0) return NaN;
  const i = (s.length - 1) * q;
  const lo = Math.floor(i);
  const hi = Math.ceil(i);
  return s[lo]! + (s[hi]! - s[lo]!) * (i - lo);
}
const median = (xs: number[]) => quantil(xs, 0.5);
const summe = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const mittel = (xs: number[]) => (xs.length ? summe(xs) / xs.length : NaN);
/** „Median [Min–Max]“ */
function mm(xs: number[], n = 0): string {
  if (xs.length === 0) return '–';
  const s = sortiert(xs);
  return `${komma(median(s), n)} [${komma(s[0]!, n)}–${komma(s[s.length - 1]!, n)}]`;
}
const prozent = (a: number, b: number) => (b > 0 ? `${Math.round((100 * a) / b)} %` : '–');
const wocheText = (w: number | null) => (w === null ? '–' : `J${Math.floor(w / W) + 1}/W${(w % W) + 1}`);

function tabelle(kopf: string[], zeilen: (string | number)[][]): string {
  return [`| ${kopf.join(' | ')} |`, `|${kopf.map(() => '---').join('|')}|`, ...zeilen.map((z) => `| ${z.join(' | ')} |`)].join('\n');
}

function jahresTabellen(d: Any): string {
  const L = d.laeufe as Any[];
  const jahre = L[0].jahre.length;
  const aus: string[] = [];
  const spalte = (j: number, f: (x: Any) => number, n = 0) => mm(L.map((l) => f(l.jahre[j])), n);

  aus.push(`### 1a. Bestand und Zucht je Spieljahr (Median [Min–Max] über ${L.length} Seeds)\n`);
  aus.push(tabelle(
    ['Jahr', 'Stall (inkl. Schlüpfl.)', 'Sonnenwiese', 'Eier gelegt', 'ausgebrütet', 'abgegeben', 'verfallen', 'geschlüpft (= neu behalten)', 'verkauft', 'zugekauft', 'Ruhestand', 'Abschiede', 'höchste Generation'],
    Array.from({ length: jahre }, (_, j) => [j + 1, spalte(j, (x) => x.stall), spalte(j, (x) => x.wiese), spalte(j, (x) => x.gelegt),
      spalte(j, (x) => x.gebruetet), spalte(j, (x) => x.abgegeben), spalte(j, (x) => x.verfallen), spalte(j, (x) => x.geschluepft),
      spalte(j, (x) => x.verkauft), spalte(j, (x) => x.zugekauft), spalte(j, (x) => x.ruhestand), spalte(j, (x) => x.abschiede),
      spalte(j, (x) => x.maxGeneration)]),
  ));
  aus.push('\nSummen über 15 Jahre je Seed: ' + [
    ['gelegt', (x: Any) => x.gelegt], ['ausgebrütet', (x: Any) => x.gebruetet], ['abgegeben', (x: Any) => x.abgegeben],
    ['verfallen', (x: Any) => x.verfallen], ['geschlüpft', (x: Any) => x.geschluepft], ['taub', (x: Any) => x.taub],
    ['verkauft', (x: Any) => x.verkauft], ['zugekauft', (x: Any) => x.zugekauft], ['Ruhestand', (x: Any) => x.ruhestand], ['Abschiede', (x: Any) => x.abschiede],
  ].map(([n, f]) => `${n} ${mm(L.map((l) => summe(l.jahre.map(f as (x: Any) => number))))}`).join(' · ') + '\n');

  aus.push(`### 1b. Wirtschaft je Spieljahr (Gold; Median [Min–Max])\n`);
  aus.push(tabelle(
    ['Jahr', 'Geld (Jahresende)', 'Ruf', 'Preisgeld', 'laufende Kosten', 'davon Personal', 'Startgebühren', 'Ei-Erlös', 'Drachenverkauf', 'Ausbau/Geräte/Coach-Handgeld', 'Drachenkauf', 'Gönner-Wochen', 'Stall/Bruthaus/Wiese/Labor/Kontor (Median)'],
    Array.from({ length: jahre }, (_, j) => [j + 1, spalte(j, (x) => x.geld), spalte(j, (x) => x.ruf), spalte(j, (x) => x.preisgeld),
      spalte(j, (x) => x.laufend), spalte(j, (x) => x.personal), spalte(j, (x) => x.startgebuehren), spalte(j, (x) => x.eiErloes),
      spalte(j, (x) => x.verkaufErloes), spalte(j, (x) => x.ausbau), spalte(j, (x) => x.drachenKauf), spalte(j, (x) => x.goenner),
      ['stallStufe', 'bruthausStufe', 'wiesenStufe', 'laborStufe', 'kontorStufe'].map((k) => komma(median(L.map((l) => l.jahre[j][k])), 1)).join('/')]),
  ));

  aus.push(`\n### 1c. Wettbewerbe je Spieljahr (Summen über alle Seeds für die Quoten; Starts = selbst gespielte Minispiele)\n`);
  aus.push(tabelle(
    ['Jahr', 'Starts je Seed', 'Siege je Seed', 'Podium je Seed', 'Siegquote', 'Podestquote', 'Dorf: Sieg/Podest', 'Regional: Starts je Seed, Sieg/Podest', 'als Favorit genannt', 'bester Schau-B (Adulte)', 'bester Renn-B'],
    Array.from({ length: jahre }, (_, j) => {
      const s = (k: string) => summe(L.map((l) => l.jahre[j][k]));
      return [j + 1, spalte(j, (x) => x.starts), spalte(j, (x) => x.siege), spalte(j, (x) => x.podium), prozent(s('siege'), s('starts')),
        prozent(s('podium'), s('starts')), `${prozent(s('siegeDorf'), s('startsDorf'))} / ${prozent(s('podiumDorf'), s('startsDorf'))}`,
        `${komma(s('startsRegional') / L.length)}, ${prozent(s('siegeRegional'), s('startsRegional'))} / ${prozent(s('podiumRegional'), s('startsRegional'))}`,
        prozent(s('favorit'), s('starts')), spalte(j, (x) => x.besterSchau, 1), spalte(j, (x) => x.besterRennen, 1)];
    }),
  ));

  // Gebäude und Kaufliste
  aus.push(`\n### Gebäude und Kaufliste (Woche als Jahr/Woche; Median [früheste–späteste], n = Seeds, in denen es eintrat)\n`);
  const ereignis = (k: string) => {
    const xs = L.map((l) => l.ereignisse[k]).filter((x: number | null) => x !== null) as number[];
    return xs.length ? `${wocheText(median(xs))} [${wocheText(Math.min(...xs))}–${wocheText(Math.max(...xs))}], n = ${xs.length}/${L.length}` : `nie (0/${L.length})`;
  };
  aus.push(tabelle(['Ereignis', 'Zeitpunkt'], [
    ['Fachwerkstall (5 Boxen)', ereignis('fachwerk')], ['Steinstall (8 Boxen)', ereignis('stein')], ['Bruthaus (4 Nester)', ereignis('bruthaus')],
    ['Große Sonnenwiese', ereignis('wiese')], ['alles Nützliche gekauft (Stall voll ausgebaut, Geräte, Kontor, Coaches)', ereignis('nuetzlichesGekauft')],
    ['wirklich alles gekauft (inkl. Brutgewölbe, Turmlabor)', ereignis('allesGekauft')],
  ]));
  const entl = L.map((l) => l.entlassungen.length);
  aus.push(`\nEntlassene Coaches wegen Geldnot: ${mm(entl)} je Seed.`);
  return aus.join('\n');
}

function generationen(d: Any): string {
  const L = d.laeufe as Any[];
  const aus: string[] = ['### 2. Generationen\n'];
  const e = (k: string) => {
    const xs = L.map((l) => l.ereignisse[k]).filter((x: number | null) => x !== null) as number[];
    return xs.length ? `Woche ${komma(median(xs), 0)} (${wocheText(median(xs))}), Spanne ${Math.min(...xs)}–${Math.max(...xs)}, n = ${xs.length}/${L.length}` : `nie (0/${L.length})`;
  };
  aus.push(tabelle(['Ereignis', 'Woche (Median, Spanne)'], [
    ['Start-Ei schlüpft', 'Woche 2 (fest)'],
    ['erster weiterer behaltener Nachkomme', e('ersterNachkomme')], ['erster Enkel (F2)', e('ersterF2')], ['erste F3', e('ersterF3')],
  ]));
  aus.push('\nHöchste Generation unter den eigenen Drachen am Jahresende (Median [Min–Max]): '
    + L[0].jahre.map((_: Any, j: number) => `J${j + 1} ${mm(L.map((l) => l.jahre[j].maxGeneration))}`).join(' · '));
  // Herkunft der Zuchtpartner
  const zukauf = L.map((l) => l.drachen.filter((x: Any) => x.herkunft === 'markt').length);
  aus.push(`\nZugekaufte Zuchtpartner (Blutauffrischung) je Seed: ${mm(zukauf)}.`);
  return aus.join('\n');
}

function wartezeiten(d: Any): string {
  const L = d.laeufe as Any[];
  const intervalle: number[] = [];
  const laengste: number[] = [];
  const laengsteMitEnde: number[] = [];
  const intervalleBehalten: number[] = [];
  const laengsteBehalten: number[] = [];
  for (const l of L) {
    const w = sortiert(l.schlupfWochen);
    const iv = w.slice(1).map((x: number, i: number) => x - w[i]!);
    intervalle.push(...iv);
    laengste.push(iv.length ? Math.max(...iv) : NaN);
    laengsteMitEnde.push(Math.max(...iv, d.jahre * W - w[w.length - 1]!));
    // behalten: geschlüpft und mindestens 24 Wochen im Gestüt (nicht vorher verkauft)
    const b = sortiert(l.drachen.filter((x: Any) => x.herkunft === 'zucht' && (x.verkauft === null || x.verkauft - x.geschluepft >= 24)).map((x: Any) => x.geschluepft));
    const ivb = b.slice(1).map((x: number, i: number) => x - b[i]!);
    intervalleBehalten.push(...ivb);
    laengsteBehalten.push(Math.max(...ivb, d.jahre * W - (b[b.length - 1] ?? 0)));
  }
  const aus = ['### 3. Wartezeiten zwischen zwei Schlüpfen\n'];
  const z = (n: string, xs: number[]) => [n, xs.length, komma(quantil(xs, 0.25), 0), komma(median(xs), 0), komma(quantil(xs, 0.75), 0), komma(quantil(xs, 0.9), 0), komma(Math.max(...xs), 0)];
  aus.push(tabelle(['Abstand (Wochen)', 'n (alle Seeds)', '25 %', 'Median', '75 %', '90 %', 'Max'], [
    z('alle Schlüpfe (jeder Schlüpfling wird zunächst behalten)', intervalle),
    z('nur Drachen, die ≥ 24 Wochen im Gestüt blieben', intervalleBehalten),
  ]));
  aus.push(`\nLängste Durststrecke je Seed (Wochen ohne Schlupf): ${mm(laengste.filter(Number.isFinite))}; einschließlich der Zeit bis zum Ende von Jahr 15: ${mm(laengsteMitEnde)}; nur dauerhaft behaltene: ${mm(laengsteBehalten)}.`);
  aus.push(`Schlüpfe je Seed in 15 Jahren: ${mm(L.map((l) => l.schlupfWochen.length))} (inkl. Start-Ei).`);
  return aus.join('\n');
}

function leistungskurve(d: Any): string {
  const L = d.laeufe as Any[];
  const alter = [12, 24, 48, 72, 120, 192, 288];
  const name: Record<number, string> = { 12: '0,5', 24: '1', 48: '2', 72: '3', 120: '5', 192: '8', 288: '12' };
  const drachen = L.flatMap((l) => l.drachen);
  const aus = ['### 4. Leistungskurve einzelner Drachen\n'];
  aus.push('Gemessen an jedem eigenen Drachen genau im jeweiligen Alter (Schau: offene Klasse; Rennen: Sprint). B = Basiswert laut Kern (mit Tagesform); „ohne Form“ = B / Tagesform. Erwartung = Ergebnis bei p = 0,55 im Korridor (mit Bindungs-Obergrenze, ohne Eigenheiten).\n');
  const zeilen: (string | number)[][] = [];
  for (const a of alter) {
    const pkt = drachen.flatMap((x: Any) => x.kurve.filter((k: Any) => k.alter === a).map((k: Any) => ({ ...k, herkunft: x.herkunft })));
    const stall = pkt.filter((k: Any) => k.status === 'stall');
    const m = (f: (k: Any) => number, n = 1) => komma(median(stall.map(f)), n);
    zeilen.push([name[a]!, `${stall.length} (+${pkt.length - stall.length} Ruhestand)`, m((k) => k.bSchau), m((k) => k.schauOhneForm), m((k) => k.schauAttr), m((k) => k.erfS, 3),
      m((k) => k.praes, 3), m((k) => k.glanz, 0), m((k) => k.erwartungSchau), m((k) => k.bRennen), m((k) => k.rennAttr), m((k) => k.erfR, 3),
      m((k) => k.entwRenn, 3), m((k) => k.altersf, 3), m((k) => k.tagesform, 3), m((k) => k.bindung, 0), m((k) => 100 * k.korridorO, 0)]);
  }
  aus.push(tabelle(['Alter (Jahre)', 'n im Stall', 'Schau-B', 'Schau ohne Form', 'Schau-Attributteil', 'Erfahrungsfaktor Schau', 'Präsentationsfaktor', 'Glanz', 'Erwartung Schau (p 0,55)', 'Renn-B', 'Renn-Attributteil', 'Erfahrungsfaktor Rennen', 'Entwicklung Rennattr.', 'Altersfaktor', 'Tagesform', 'Bindung', 'Korridor-O + (Pp.)'], zeilen));

  // Veränderung gegenüber dem 2. Lebensjahr, je Drache gepaart.
  aus.push('\nVeränderung gegenüber dem eigenen Wert mit 2 Jahren (Median der Quotienten je Drache, nur Drachen im Stall):\n');
  const z2: (string | number)[][] = [];
  for (const a of [12, 24, 72, 120, 192, 288]) {
    const paare = drachen.map((x: Any) => [x.kurve.find((k: Any) => k.alter === 48), x.kurve.find((k: Any) => k.alter === a)])
      .filter(([p, q]: Any) => p && q && p.status === 'stall' && q.status === 'stall');
    const r = (f: (k: Any) => number) => komma(median(paare.map(([p, q]: Any) => f(q) / f(p))), 3);
    z2.push([name[a]!, paare.length, r((k) => k.bSchau), r((k) => k.schauOhneForm), r((k) => k.schauAttr), r((k) => k.erfS), r((k) => k.praes), r((k) => k.tagesform),
      r((k) => k.erwartungSchau), r((k) => k.bRennen), r((k) => k.rennAttr), r((k) => k.erfR), r((k) => k.altersf)]);
  }
  aus.push(tabelle(['Alter (Jahre)', 'n', 'Schau-B', 'Schau ohne Form', 'davon Attribute', 'davon Erfahrung', 'davon Präsentation', 'Tagesform', 'Erwartung Schau', 'Renn-B', 'Renn-Attribute (inkl. Alter)', 'Renn-Erfahrung', 'Altersfaktor'], z2));
  return aus.join('\n');
}

function zuchtfortschritt(d: Any): string {
  const L = d.laeufe as Any[];
  const drachen = L.flatMap((l) => l.drachen.map((x: Any) => ({ ...x, seed: l.seed })));
  const aus = ['### 5. Zuchtfortschritt\n'];
  aus.push('Potenzial = genetische Obergrenze (Schau: voll gepflegt und präsentiert, ohne Erfahrung; Rennen: Sprint, voll trainiert). B mit 2 Jahren = gemessener Basiswert im Stall.\n');
  const gruppe = (n: string, xs: Any[]) => {
    const b2 = xs.map((x) => x.kurve.find((k: Any) => k.alter === 48 && k.status === 'stall')).filter(Boolean);
    return [n, xs.length, mm(xs.map((x) => x.potSchau), 1), mm(xs.map((x) => x.potRennen), 1), b2.length ? komma(median(b2.map((k: Any) => k.bSchau))) : '–', b2.length ? komma(median(b2.map((k: Any) => k.bRennen))) : '–'];
  };
  aus.push(tabelle(['Gruppe', 'n', 'Potenzial Schau', 'Potenzial Rennen', 'Schau-B mit 2 J.', 'Renn-B mit 2 J.'], [
    gruppe('Gründer (F0)', drachen.filter((x: Any) => x.herkunft === 'start')),
    gruppe('Zukauf (Händler)', drachen.filter((x: Any) => x.herkunft === 'markt')),
    gruppe('F1', drachen.filter((x: Any) => x.herkunft === 'zucht' && x.generation === 1)),
    gruppe('F2', drachen.filter((x: Any) => x.herkunft === 'zucht' && x.generation === 2)),
    gruppe('F3+', drachen.filter((x: Any) => x.herkunft === 'zucht' && x.generation >= 3)),
    gruppe('geschlüpft Jahr 1–5', drachen.filter((x: Any) => x.herkunft === 'zucht' && x.geschluepft < 5 * W)),
    gruppe('geschlüpft Jahr 6–10', drachen.filter((x: Any) => x.herkunft === 'zucht' && x.geschluepft >= 5 * W && x.geschluepft < 10 * W)),
    gruppe('geschlüpft Jahr 11–15', drachen.filter((x: Any) => x.herkunft === 'zucht' && x.geschluepft >= 10 * W)),
  ]));
  // Bester Nachkomme je Seed gegen beste Gründer.
  const diffs = L.map((l) => {
    const g = Math.max(...l.drachen.filter((x: Any) => x.herkunft === 'start').map((x: Any) => x.potSchau));
    const n = l.drachen.filter((x: Any) => x.herkunft === 'zucht').map((x: Any) => x.potSchau);
    return n.length ? Math.max(...n) - g : NaN;
  }).filter(Number.isFinite);
  aus.push(`\nBester eigener Nachkomme gegen den besseren Gründer (Schau-Potenzial, Differenz je Seed): ${mm(diffs, 1)}.`);
  return aus.join('\n');
}

function wochenklassen(d: Any): string {
  const L = d.laeufe as Any[];
  const jahre = L[0].jahre.length;
  const aus = ['### 6. Entscheidungsdichte je Woche\n'];
  aus.push('Anteile über alle Seeds (je Jahr 24 Wochen). a = eigener Start, b = Zucht-Ereignis (Gelege, Ei-Entscheidung, Schlupf/taubes Ei, Phasenwechsel bis 24 Wochen), c = Kauf/Ausbau, d = Verkauf eines Drachen, Routine = nichts davon und Tagewerk-Verteilung wie in der Vorwoche. „Anlass“ = die Verteilung der Vorwoche ist regelbedingt nicht mehr vollständig möglich oder ein Ei/Schlüpfling braucht neu Brutpflege.\n');
  const zeilen = Array.from({ length: jahre }, (_, j) => {
    const s = (k: string) => summe(L.map((l) => l.jahre[j].wochen[k]));
    const n = L.length * W;
    return [j + 1, prozent(s('a'), n), prozent(s('b'), n), prozent(s('c'), n), prozent(s('d'), n), prozent(s('routine'), n),
      prozent(n - summe(L.map((l) => l.wochenKlassen.slice(j * W, (j + 1) * W).filter((x: string) => /[abcd]/.test(x)).length)), n),
      prozent(s('tagewerkGleich'), n), prozent(s('anlass'), n), mm(L.map((l) => l.jahre[j].laengsteRoutine))];
  });
  aus.push(tabelle(['Jahr', 'a Start', 'b Zucht', 'c Kauf', 'd Verkauf', 'Routine', 'ohne a–d', 'Tagewerke = Vorwoche', 'Anlass zur Änderung', 'längste Routineserie'], zeilen));
  const alle = L.flatMap((l) => l.wochenKlassen);
  const ohne = alle.filter((x: string) => !/[abcd]/.test(x)).length;
  aus.push(`\nGesamt: Routine ${prozent(alle.filter((x: string) => x.includes('R')).length, alle.length)}, Wochen ohne a–d ${prozent(ohne, alle.length)}, Tagewerke wie Vorwoche ${prozent(alle.filter((x: string) => x.includes('=')).length, alle.length)}; längste Routineserie je Seed ${mm(L.map((l) => l.laengsteRoutine))}.`);
  // Längste Serie von Wochen ohne a–d (unabhängig von Tagewerken)
  const serien = L.map((l) => {
    let m = 0; let c = 0;
    for (const x of l.wochenKlassen) { c = /[abcd]/.test(x) ? 0 : c + 1; m = Math.max(m, c); }
    return m;
  });
  aus.push(`Längste Serie von Wochen ohne a–d (Tagewerke egal) je Seed: ${mm(serien)}.`);
  // Wochen ohne Start: Kalender
  return aus.join('\n');
}

function mutationen(d: Any): string {
  const L = d.laeufe as Any[];
  const eier = summe(L.map((l) => l.eier));
  const mut = L.flatMap((l) => l.mutationen);
  const typen: Record<string, number> = {};
  for (const m of mut) typen[m.typ] = (typen[m.typ] ?? 0) + 1;
  const erwartet = eier * 2 * 60 * d.mutationsrate;
  return ['### 8. Seltene Ereignisse (Mutationen)\n',
    `Eier gelegt über alle ${L.length} Läufe: ${eier} (je Seed ${mm(L.map((l) => l.eier))}). Neue Mutationen (Allele mit Herkunft „mutation:<Ei>“): ${mut.length} = ${komma(mut.length / eier, 4)} je Ei`
    + ` (erwartet nach Parameter 2 · 60 Loci · ${d.mutationsrate}: ${komma(erwartet, 1)}, also ${komma(erwartet / eier, 4)} je Ei).`,
    `Nach Art: ${Object.entries(typen).map(([k, v]) => `${k} ${v}`).join(', ') || '–'}. Davon in ausgebrüteten Eiern: ${mut.filter((m: Any) => m.gebruetet).length}, geschlüpft: ${mut.filter((m: Any) => m.geschluepft).length}.`,
    `Läufe mit mindestens einer Mutation in einem geschlüpften Drachen: ${L.filter((l) => l.mutationen.some((m: Any) => m.geschluepft)).length} von ${L.length}.`,
    mut.length ? `Einzelfälle: ${mut.map((m: Any) => `${m.locus}→${m.zu} (${m.typ}${m.geschluepft ? ', geschlüpft' : m.gebruetet ? ', gebrütet' : ', abgegeben'})`).join('; ')}.` : '',
  ].join('\n');
}

function chronik(d: Any): string {
  const l = d.laeufe.find((x: Any) => x.chronik.length > 0);
  if (!l) return '';
  return [`### 7. Die ersten 24 Wochen (Seed ${l.seed})\n`, 'Tagewerke: B = Brutpflege, S = Spielen, P = Pflegen, Tr = Trainieren (Rennen); Ziel = Drachen- bzw. Ei-ID. D1 = Gründerin, D2 = Gründer, D3 = Start-Ei.\n',
    '| Woche | Ereignisse und Entscheidungen | Tagewerke | Geld |', '|---|---|---|---|', ...l.chronik.slice(0, 24)].join('\n');
}

function vergleich(dateien: string[]): string {
  const ds = dateien.map(lade);
  const aus = ['## Vergleich der Varianten (Median [Min–Max])\n'];
  const jahre = [1, 2, 3, 5, 8, 10, 12, 15];
  for (const [titel, f, n] of [
    ['Drachen im Stall (inkl. Schlüpflinge)', (x: Any) => x.stall, 0], ['Sonnenwiese', (x: Any) => x.wiese, 0],
    ['geschlüpft im Jahr', (x: Any) => x.geschluepft, 0], ['verkauft im Jahr', (x: Any) => x.verkauft, 0],
    ['höchste Generation', (x: Any) => x.maxGeneration, 0], ['Geld am Jahresende', (x: Any) => x.geld, 0],
    ['Starts im Jahr', (x: Any) => x.starts, 0], ['Gönner-Wochen', (x: Any) => x.goenner, 0], ['Abschiede', (x: Any) => x.abschiede, 0],
  ] as [string, (x: Any) => number, number][]) {
    aus.push(`\n**${titel}**\n`);
    aus.push(tabelle(['Variante', ...jahre.map((j) => `J${j}`), 'Summe 15 J.'], ds.map((d) => [d.variante,
      ...jahre.map((j) => mm(d.laeufe.map((l: Any) => f(l.jahre[j - 1])), n)), mm(d.laeufe.map((l: Any) => summe(l.jahre.map(f))), n)])));
  }
  aus.push('\n**Generationen und Wartezeiten**\n');
  aus.push(tabelle(['Variante', 'erster weiterer Nachkomme (Woche)', 'erster F2 (Woche)', 'F2 erreicht', 'Schlupf-Abstand Median (Wochen)', '90 %', 'längste Durststrecke inkl. Ende', 'Fachwerkstall', 'Steinstall'], ds.map((d) => {
    const L = d.laeufe as Any[];
    const e = (k: string) => { const xs = L.map((l) => l.ereignisse[k]).filter((x: Any) => x !== null); return xs.length ? `${komma(median(xs), 0)} [${Math.min(...xs)}–${Math.max(...xs)}]` : '–'; };
    const iv: number[] = [];
    const lang: number[] = [];
    for (const l of L) { const w = sortiert(l.schlupfWochen); const x = w.slice(1).map((v: number, i: number) => v - w[i]!); iv.push(...x); lang.push(Math.max(...x, d.jahre * W - w[w.length - 1]!)); }
    return [d.variante, e('ersterNachkomme'), e('ersterF2'), `${L.filter((l) => l.ereignisse.ersterF2 !== null).length}/${L.length}`, komma(median(iv), 0), komma(quantil(iv, 0.9), 0), mm(lang), e('fachwerk'), e('stein')];
  })));
  aus.push('\n**Wochenklassen (Anteile über alle Jahre und Seeds)**\n');
  aus.push(tabelle(['Variante', 'a Start', 'b Zucht', 'c Kauf', 'd Verkauf', 'Routine', 'ohne a–d', 'Tagewerke = Vorwoche', 'Anlass', 'längste Routineserie'], ds.map((d) => {
    const L = d.laeufe as Any[];
    const alle = L.flatMap((l) => l.wochenKlassen) as string[];
    const n = alle.length;
    const c = (r: RegExp) => prozent(alle.filter((x) => r.test(x)).length, n);
    return [d.variante, c(/a/), c(/b/), c(/c/), c(/d/), c(/R/), prozent(alle.filter((x) => !/[abcd]/.test(x)).length, n), c(/=/),
      prozent(summe(L.flatMap((l) => l.jahre.map((j: Any) => j.wochen.anlass))), n), mm(L.map((l) => l.laengsteRoutine))];
  })));
  return aus.join('\n');
}

const args = process.argv.slice(2);
if (args[0] === '--vergleich') {
  console.log(vergleich(args.slice(1)));
} else {
  const d = lade(args[0] ?? 'daten-basis.json');
  console.log(`# Langzeit-Experiment: Variante ${d.variante} (${d.seeds} Seeds, ${d.jahre} Jahre, Spieler-p ≈ ${komma(d.p, 2)})\n`);
  console.log([jahresTabellen(d), generationen(d), wartezeiten(d), leistungskurve(d), zuchtfortschritt(d), wochenklassen(d), chronik(d), mutationen(d)].join('\n\n'));
}
void mittel;
