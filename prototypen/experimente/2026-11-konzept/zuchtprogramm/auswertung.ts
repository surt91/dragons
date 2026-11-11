/**
 * Fasst die Rohdaten aus ergebnisse/*.json zu Markdown-Tabellen zusammen.
 *
 *   node auswertung.ts            # schreibt ergebnisse/tabellen.md und gibt sie aus
 *
 * Zeiten: Spieljahre bis zur ersten Erreichung (Woche / 24). Nicht erreichte Läufe zählen als
 * „> Obergrenze“ (zensiert); Quartile, die darauf fallen, erscheinen als „> 20“.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import type { Jahreswerte, Laufergebnis } from './modell.ts';
import { VARIANTEN } from './varianten.ts';

interface Datei {
  readonly ziel: string;
  readonly variante: string;
  readonly regeln: { readonly jahre: number; readonly wochenJeJahr: number };
  readonly laeufe: readonly Laufergebnis[];
}

const verzeichnis = new URL('./ergebnisse/', import.meta.url);
const dateien: Datei[] = readdirSync(verzeichnis).filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(readFileSync(new URL(f, verzeichnis), 'utf8')) as Datei);
const finde = (ziel: string, variante: string) => dateien.find((d) => d.ziel === ziel && d.variante === variante);
const reihenfolge = Object.keys(VARIANTEN);
const varianten = reihenfolge.filter((v) => dateien.some((d) => d.variante === v));

const zahl = (x: number, stellen = 1) => (Number.isFinite(x) ? x.toFixed(stellen).replace('.', ',') : '–');
const prozent = (x: number) => `${Math.round(100 * x)} %`;

function quantil(sortiert: readonly number[], q: number): number {
  return sortiert[Math.min(sortiert.length - 1, Math.floor(q * sortiert.length))]!;
}
function jahreText(x: number, grenze: number): string {
  return Number.isFinite(x) ? zahl(x) : `> ${grenze}`;
}

function zeiten(d: Datei, teilziel: string) {
  const wj = d.regeln.wochenJeJahr;
  const werte = d.laeufe.map((l) => (l.erreicht[teilziel] === null || l.erreicht[teilziel] === undefined ? Infinity : l.erreicht[teilziel]! / wj))
    .sort((a, b) => a - b);
  return {
    q1: quantil(werte, 0.25), median: quantil(werte, 0.5), q3: quantil(werte, 0.75),
    nie: werte.filter((x) => !Number.isFinite(x)).length / werte.length, n: werte.length,
  };
}

const zeilen: string[] = [];
const aus = (s = '') => zeilen.push(s);

// ---------------------------------------------------------------- Ziele

const TEILZIELE: readonly [ziel: string, teilziel: string, titel: string, kurz: string][] = [
  ['Z1', 'Z1a', 'Z1a Albino als eigenes Tier geschlüpft', 'Z1a'],
  ['Z1', 'Z1b', 'Z1b Albino irgendwo beobachtet', 'Z1b'],
  ['Z2', 'Z2', 'Z2 Albino-Zuchtpaar (♀ + ♂, zuchtreif)', 'Z2'],
  ['Z3', 'Z3+10', 'Z3 Leistung +10 (frisches Blut: Funkendrache)', 'Z3 +10'],
  ['Z3', 'Z3+20', 'Z3 Leistung +20 (frisches Blut: Funkendrache)', 'Z3 +20'],
  ['Z3-wyvern', 'Z3+10', 'Z3 Leistung +10 (frisches Blut: Wyvern)', 'Z3W +10'],
  ['Z3-wyvern', 'Z3+20', 'Z3 Leistung +20 (frisches Blut: Wyvern)', 'Z3W +20'],
  ['Z4', 'Z4-erstes', 'Z4-erstes: erstes Tier a/a zwei/zwei', 'Z4 erstes a/a zw/zw'],
  ['Z4', 'Z4', 'Z4 Rasse anerkannt', 'Z4 Rasse'],
  ['Z5', 'Z5', 'Z5 Farbschlag (≥ 3 Tiere a/a, ≥ 2 Generationen, F < 0,25)', 'Z5'],
];

aus('## Zeit bis zum Ziel');
aus();
aus('Spieljahre bis zur ersten Erreichung: Median [Quartile], Anteil der Läufe ohne Erreichung in 20 Jahren, echte Stunden beim Median (45 / 75 min je Spieljahr).');
for (const [ziel, teilziel, titel] of TEILZIELE) {
  const mit = varianten.filter((v) => finde(ziel, v));
  if (mit.length === 0) continue;
  aus();
  aus(`### ${titel}`);
  aus();
  aus('| Variante | Median | Quartile | nicht erreicht | Stunden (45 / 75 min) | n |');
  aus('|---|---|---|---|---|---|');
  for (const v of mit) {
    const d = finde(ziel, v)!;
    const g = d.regeln.jahre;
    const z = zeiten(d, teilziel);
    const stunden = Number.isFinite(z.median) ? `${zahl(z.median * 0.75)} / ${zahl(z.median * 1.25)}` : '–';
    aus(`| ${v} | ${jahreText(z.median, g)} | ${jahreText(z.q1, g)} – ${jahreText(z.q3, g)} | ${prozent(z.nie)} | ${stunden} | ${z.n} |`);
  }
}

// Kompakte Matrix: Median-Jahre (Anteil nicht erreicht)
aus();
aus('## Übersicht: Median-Spieljahre (Anteil nicht erreicht)');
aus();
aus(`| Variante | ${TEILZIELE.map(([, , , k]) => k).join(' | ')} |`);
aus(`|---|${TEILZIELE.map(() => '---').join('|')}|`);
for (const v of varianten) {
  const zellen = TEILZIELE.map(([ziel, teilziel]) => {
    const d = finde(ziel, v);
    if (!d) return '';
    const z = zeiten(d, teilziel);
    return `${jahreText(z.median, d.regeln.jahre)} (${prozent(z.nie)})`;
  });
  aus(`| ${v} | ${zellen.join(' | ')} |`);
}

// ---------------------------------------------------------------- Durchsatz

function durchsatz(ziel: string, titel: string, vonJahr: number, bisJahr: number) {
  const mit = varianten.filter((v) => finde(ziel, v));
  if (mit.length === 0) return;
  aus();
  aus(`### ${titel}, Spieljahre ${vonJahr}–${bisJahr}`);
  aus();
  aus('Mittelwerte je Spieljahr über alle Läufe. „beobachtet“ = Phänotyp bekannt (Schlupf zu Hause, bei Partnern, in V2 jedes Ei); „behalten“ = zu Hause geschlüpft; „Versuche“ = Verpaarungsentscheidungen; „Abgaben“ = Drachen aus dem Stall abgegeben (Bindung!); „Austragungen“ = Partnertiere aus dem Zuchtbuch genommen; „zu Hause“ = Stall + Zuchtwiese (Ø und Maximum); Zuchtbuch = lebende registrierte Tiere eigener Zucht am Ende des Zeitraums; F = mittlerer Inzuchtkoeffizient der geschlüpften Tiere.');
  aus();
  aus('| Variante | Eier | Eier gesamt | beobachtet | behalten | bei Partnern | Versuche | Gelege | Abgaben | Austragungen | zu Hause Ø | zu Hause max | Ruhestand Ø | Zuchtbuch | davon Partner | F |');
  aus('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const v of mit) {
    const d = finde(ziel, v)!;
    const wj = d.regeln.wochenJeJahr;
    const sum = (f: (j: Jahreswerte) => number) => {
      let s = 0;
      let n = 0;
      for (const l of d.laeufe) for (let i = vonJahr - 1; i < bisJahr && i < l.jahre.length; i++) { s += f(l.jahre[i]!); n++; }
      return n ? s / n : NaN;
    };
    let maxSumme = 0;
    let inzS = 0;
    let inzN = 0;
    for (const l of d.laeufe) {
      let m = 0;
      for (let i = vonJahr - 1; i < bisJahr && i < l.jahre.length; i++) {
        m = Math.max(m, l.jahre[i]!.heimMax);
        inzS += l.jahre[i]!.inzuchtSumme;
        inzN += l.jahre[i]!.inzuchtAnzahl;
      }
      maxSumme += m;
    }
    const ende = (f: (j: Jahreswerte) => number) => d.laeufe.reduce((s, l) => s + f(l.jahre[Math.min(bisJahr, l.jahre.length) - 1]!), 0) / d.laeufe.length;
    aus(`| ${v} | ${zahl(sum((j) => j.eier))} | ${zahl(sum((j) => j.eier) * (bisJahr - vonJahr + 1), 0)} | ${zahl(sum((j) => j.beobachtet))} | ${zahl(sum((j) => j.geschluepftStall))} | ${zahl(sum((j) => j.geschluepftPartner))} | `
      + `${zahl(sum((j) => j.versuche))} | ${zahl(sum((j) => j.gelege))} | ${zahl(sum((j) => j.abgaben))} | ${zahl(sum((j) => j.austragungen))} | ${zahl(sum((j) => j.heimSumme / wj))} | ${zahl(maxSumme / d.laeufe.length)} | `
      + `${zahl(sum((j) => j.ruhestandSumme / wj))} | ${zahl(ende((j) => j.zuchtbuchEnde), 0)} | ${zahl(ende((j) => j.partnerEnde), 0)} | ${zahl(inzS / Math.max(1, inzN), 3)} |`);
  }
}

aus();
aus('## Durchsatz und Verwaltungsaufwand');
durchsatz('Z4', 'Strategie Z4 (Rasse)', 1, 20);
durchsatz('Z4', 'Strategie Z4 (Rasse)', 1, 5);
durchsatz('Z3', 'Strategie Z3 (Leistung, Funkendrache)', 1, 20);

// ---------------------------------------------------------------- Zusatzkennzahlen

aus();
aus('## Zusatzkennzahlen');
aus();
aus('| Variante | Z2: Verwandtschaft des ersten Albino-Paars (Ø) | Z3: höchster Abstand bestes Tier – Gründermittel in 20 J. (Median) | Z3-Wyvern: dito | Z4: größte gültige Gruppe nach 20 J. (Median) | Z4: reinerbige Tiere nach 20 J. (Median) |');
aus('|---|---|---|---|---|---|');
const median = (a: number[]) => (a.length ? [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)]! : NaN);
for (const v of varianten) {
  const extra = (ziel: string, k: string) => (finde(ziel, v)?.laeufe ?? []).map((l) => l.extra[k]).filter((x): x is number => typeof x === 'number');
  const z2 = extra('Z2', 'z2Verwandtschaft');
  aus(`| ${v} | ${z2.length ? zahl(z2.reduce((a, b) => a + b, 0) / z2.length, 3) : ''} | ${zahl(median(extra('Z3', 'z3BesterUeberGruender')))} | `
    + `${zahl(median(extra('Z3-wyvern', 'z3BesterUeberGruender')))} | ${zahl(median(extra('Z4', 'z4BesteGruppe')), 0)} | ${zahl(median(extra('Z4', 'z4Reinerbige')), 0)} |`);
}

// ---------------------------------------------------------------- Schlanke Varianten (V5–V7) gegen V0 und V1

const SCHLANK = ['V0', 'V1-M2-N12', 'V5', 'V5-L8', 'V6-D2', 'V6-D4', 'V7', 'V8', 'V8-ohne-a', 'V8-ohne-b'].filter((v) => varianten.includes(v));
if (SCHLANK.some((v) => v.startsWith('V5'))) {
  aus();
  aus('## Schlanke Varianten');
  aus();
  aus('### Ziele: Median-Spieljahre [Quartile] (Anteil nicht erreicht)');
  aus();
  const ziele: readonly [string, string, string][] = [
    ['Z2', 'Z2', 'Z2'], ['Z3', 'Z3+20', 'Z3 +20'], ['Z4', 'Z4-erstes', 'Z4 erstes a/a zw/zw'], ['Z4', 'Z4', 'Z4 Rasse'], ['Z5', 'Z5', 'Z5 Farbschlag'],
  ];
  aus(`| Variante | ${ziele.map(([, , t]) => t).join(' | ')} |`);
  aus(`|---|${ziele.map(() => '---').join('|')}|`);
  for (const v of SCHLANK) {
    aus(`| ${v} | ${ziele.map(([ziel, tz]) => {
      const d = finde(ziel, v);
      if (!d) return '';
      const z = zeiten(d, tz);
      const g = d.regeln.jahre;
      return `${jahreText(z.median, g)} [${jahreText(z.q1, g)} – ${jahreText(z.q3, g)}] (${prozent(z.nie)})`;
    }).join(' | ')} |`);
  }
  for (const [ziel, titel] of [['Z4', 'Strategie Z4'], ['Z3', 'Strategie Z3']] as const) {
    aus();
    aus(`### Durchsatz, ${titel}, Mittel je Spieljahr über 20 Jahre`);
    aus();
    aus('„bei Haltern“ = per Schlupfbrief bzw. bei Partnern geschlüpft; „Mutter zu Hause“ = Anteil der Gelege, deren Mutter im eigenen Stall (oder auf der Zuchtwiese) steht; „registriert fremd“ = lebende registrierte Tiere eigener Zucht bei anderen Haltern nach 20 Jahren (Partner, Schlupfbrief-Halter, abgegeben).');
    aus();
    aus('| Variante | Eier | beobachtet | behalten | bei Haltern | Versuche | Gelege | Mutter zu Hause | Rückdeckungen | Abgaben | Austragungen | Kinderstube → Halter | zu Hause Ø / max | registriert fremd | F |');
    aus('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
    for (const v of SCHLANK) {
      const d = finde(ziel, v);
      if (!d) continue;
      const wj = d.regeln.wochenJeJahr;
      const alle = d.laeufe.flatMap((l) => l.jahre);
      const m = (f: (j: Jahreswerte) => number) => alle.reduce((s, j) => s + f(j), 0) / alle.length;
      const gel = alle.reduce((s, j) => s + j.gelege, 0);
      const heim = alle.reduce((s, j) => s + (j.gelegeMutterHeim ?? 0), 0);
      const max = d.laeufe.reduce((s, l) => s + Math.max(...l.jahre.map((j) => j.heimMax)), 0) / d.laeufe.length;
      const fremd = d.laeufe.reduce((s, l) => s + (l.jahre[l.jahre.length - 1]!.fremdEnde ?? 0), 0) / d.laeufe.length;
      const inz = alle.reduce((s, j) => s + j.inzuchtSumme, 0) / Math.max(1, alle.reduce((s, j) => s + j.inzuchtAnzahl, 0));
      aus(`| ${v} | ${zahl(m((j) => j.eier))} | ${zahl(m((j) => j.beobachtet))} | ${zahl(m((j) => j.geschluepftStall))} | `
        + `${zahl(m((j) => j.geschluepftPartner + (j.geschluepftHalter ?? 0)))} | ${zahl(m((j) => j.versuche))} | ${zahl(m((j) => j.gelege))} | `
        + `${prozent(gel ? heim / gel : NaN)} | ${zahl(m((j) => j.rueckdeckungen ?? 0))} | ${zahl(m((j) => j.abgaben))} | ${zahl(m((j) => j.austragungen))} | `
        + `${zahl(m((j) => j.kinderstubeVermittelt ?? 0))} | ${zahl(m((j) => j.heimSumme / wj))} / ${zahl(max)} | ${zahl(fremd, 0)} | ${zahl(inz, 3)} |`);
    }
  }
}

const text = zeilen.join('\n') + '\n';
writeFileSync(new URL('tabellen.md', verzeichnis), text);
console.log(text);
