/**
 * Führt eine Kombination aus Ziel und Variante für viele Seeds aus und schreibt die Rohdaten als JSON.
 *
 *   node lauf.ts --ziel Z4 --variante V1-M2-N12 [--seeds 300] [--start 1]
 *   node lauf.ts --liste      # alle Ziele und Varianten
 *
 * Ausgabe: ergebnisse/<Ziel>__<Variante>.json
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { type Regeln, STATUS_QUO, Sim } from './modell.ts';
import { VARIANTEN, ZIELE } from './varianten.ts';

function argument(name: string, standard: string): string {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1]! : standard;
}

if (process.argv.includes('--liste')) {
  console.log(Object.keys(ZIELE).join(' '));
  console.log(Object.keys(VARIANTEN).join(' '));
} else {
  const zielId = argument('ziel', 'Z1');
  const variante = argument('variante', 'V0');
  const seeds = Number(argument('seeds', '300'));
  const start = Number(argument('start', '1'));
  const ziel = ZIELE[zielId];
  const abweichung = VARIANTEN[variante];
  if (!ziel || !abweichung) throw new Error(`Unbekanntes Ziel ${zielId} oder Variante ${variante}`);
  const regeln: Regeln = { ...STATUS_QUO, ...abweichung, name: variante };
  const t0 = performance.now();
  const laeufe = [];
  for (let s = start; s < start + seeds; s++) laeufe.push(new Sim(regeln, ziel(), s * 7919 + 13).lauf());
  const verzeichnis = new URL('./ergebnisse/', import.meta.url);
  mkdirSync(verzeichnis, { recursive: true });
  writeFileSync(new URL(`${zielId}__${variante}.json`, verzeichnis), JSON.stringify({ ziel: zielId, variante, regeln, laeufe }));
  console.log(`${zielId} ${variante}: ${seeds} Läufe in ${((performance.now() - t0) / 1000).toFixed(1)} s`);
}
