/**
 * Schreibt den Auftrag für alle Aufnahmen, die dem Spiel noch fehlen (oder mit --alle für sämtliche):
 *
 *   node werkzeuge/stimmen/auftrag.ts <auftrag.json> [--alle]
 *
 * Die Texte kommen aus den Spieldaten (`alleSprechtexte` im Kern, `alleSprueche` in der App). Ein Text mit wörtlicher
 * Rede, die eine Figur spricht (`rollen.json`), ergibt zwei Aufnahmen: `<id>` ganz vom Erzähler, `<id>-rede` nur die
 * Zitate von der Figur. `ausliefern.py` schneidet sie zusammen.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { alleSprechtexte, aufnahmeId, sprechfassung } from '../../packages/kern/src/index.ts';
import { alleSprueche } from '../../packages/app/src/lib/sprueche.ts';

const ordner = new URL('../../packages/app/src/stimmen/', import.meta.url);
const rollen = JSON.parse(readFileSync(new URL('rollen.json', import.meta.url), 'utf8')) as Record<string, string>;
const [ziel, alle] = [process.argv[2], process.argv.includes('--alle')];
if (!ziel || ziel.startsWith('--')) throw new Error('Aufruf: node werkzeuge/stimmen/auftrag.ts <auftrag.json> [--alle]');

/** Absätze als Pause im Satzfluss; die Unterschrift nach einem Zeilenumbruch gehört noch zum Gruß. Abkürzungen ausgeschrieben, „Wyvern“ so, dass die Stimme es deutsch ausspricht. */
const zumSprechen = (text: string): string => sprechfassung(text).replace(/\n\n/g, ' ').replace(/([.!?])\n/g, '$1 ').replace(/\n/g, ', ').replaceAll('Dr. ', 'Doktor ').replaceAll('K.-o.-', 'Ka-O-').replace(/Wyvern/g, 'Wiwern');

/** Die Zitate eines Texts am Stück, so verbunden, dass die Figur durchspricht. */
function rede(text: string): string {
  const ganz = [...text.matchAll(/„([^“]*)“/g)].map((m) => m[1]!).reduce((a, b) => (/[.!?…,–]$/.test(a) ? `${a} ${b}` : /^\p{Lu}/u.test(b) ? `${a}. ${b}` : `${a}, ${b}`));
  return /[.!?…]$/.test(ganz) ? ganz : `${ganz}.`;
}

const liste = [...alleSprechtexte(), ...alleSprueche().map((s) => ({ ...s, id: aufnahmeId(s) }))];
const orte = new Set(liste.map((e) => e.ort));
for (const ort of Object.keys(rollen)) if (!orte.has(ort)) throw new Error(`rollen.json: ${ort} gibt es nicht`);

const aufnahmen = liste.filter((e) => alle || !existsSync(new URL(`${e.id}.opus`, ordner))).flatMap((e) => {
  const text = zumSprechen(e.text);
  const sprecher = rollen[e.ort];
  if (text.includes('„') && sprecher === undefined) throw new Error(`rollen.json: Wer spricht in ${e.ort}?`);
  const erste = { name: e.id, stimme: e.stimme, text, ort: e.ort };
  return sprecher && sprecher !== e.stimme ? [erste, { name: `${e.id}-rede`, stimme: sprecher, text: rede(text), ort: e.ort }] : [erste];
});
writeFileSync(ziel, `${JSON.stringify({ aufnahmen }, null, 1)}\n`);
console.log(`${ziel}: ${aufnahmen.length} Aufnahmen, ${aufnahmen.reduce((n, a) => n + a.text.length, 0)} Zeichen`);
