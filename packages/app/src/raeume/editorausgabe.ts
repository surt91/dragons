/**
 * Ausgabe des Editors (rein, testbar): die bearbeiteten Teile einer Variante als TS-Ausschnitt zum Einfügen in
 * src/raeume/daten/<raum>.ts bzw. als JSON.
 */
import type { Anker, Polygon, Variante } from './typen.ts';

const zahl = (x: number): string => String(Math.round(x));
const schluessel = (k: string): string => (/^[a-zA-Z_$][\w$]*$/.test(k) ? k : `'${k}'`);
const punkt = ([x, y]: readonly [number, number]): string => `[${zahl(x)}, ${zahl(y)}]`;
const polygon = (p: Polygon): string => `[${p.map(punkt).join(', ')}]`;

function anker(a: Anker): string {
  const teile = [`x: ${zahl(a.x)}`, `y: ${zahl(a.y)}`];
  if (a.b !== undefined) teile.push(`b: ${zahl(a.b)}`);
  if (a.h !== undefined) teile.push(`h: ${zahl(a.h)}`);
  if (a.tiefe !== undefined) teile.push(`tiefe: ${Math.round(a.tiefe * 100) / 100}`);
  if (a.z !== undefined) teile.push(`z: ${zahl(a.z)}`);
  return `{ ${teile.join(', ')} }`;
}

/** `anker`, `masken` und `flaechen` als TypeScript-Ausschnitt (Einrückung zwei Leerzeichen). */
export function varianteAlsTs(v: Pick<Variante, 'id' | 'anker' | 'masken' | 'flaechen' | 'weltmassstab'>): string {
  const zeilen = [`  // Variante ${v.id} – im Editor bearbeitet`, `  weltmassstab: ${v.weltmassstab},`, '  anker: {'];
  for (const [k, a] of Object.entries(v.anker)) zeilen.push(`    ${schluessel(k)}: ${anker(a)},`);
  zeilen.push('  },', '  masken: [');
  for (const m of v.masken) zeilen.push(`    ${polygon(m)},`);
  zeilen.push('  ],', '  flaechen: {');
  for (const [k, f] of Object.entries(v.flaechen)) zeilen.push(`    ${schluessel(k)}: ${polygon(f)},`);
  zeilen.push('  },');
  return zeilen.join('\n');
}

/** Dieselben Teile als JSON (gerundet), z. B. für Werkzeuge des Asset-Agenten. */
export function varianteAlsJson(v: Pick<Variante, 'id' | 'anker' | 'masken' | 'flaechen' | 'weltmassstab'>): string {
  const runde = (p: Polygon) => p.map(([x, y]) => [Math.round(x), Math.round(y)]);
  return JSON.stringify({
    id: v.id,
    weltmassstab: v.weltmassstab,
    anker: Object.fromEntries(Object.entries(v.anker).map(([k, a]) => [k, Object.fromEntries(Object.entries(a).map(([f, w]) => [f, f === 'tiefe' ? w : Math.round(w as number)]))])),
    masken: v.masken.map(runde),
    flaechen: Object.fromEntries(Object.entries(v.flaechen).map(([k, f]) => [k, runde(f)])),
  }, null, 2);
}
