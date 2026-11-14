/**
 * Spielstände für die Aufnahmen (werkzeuge/aufnehmen.mjs), zur Laufzeit aus den Vorführständen und dem Kern gebaut –
 * nie als Datei in public/spielstaende/. Ausgabe auf stdout: JSON `{ name: { stand, drachen } }` mit dem serialisierten
 * Stand und den Drachen, die die Aufnahme zeigt (Kennung, Art, Alter).
 *
 * - `stall-<n>-fressen`, `stall-<n>-doesen` (n = 1…3): Stall der Stufe n, jede Box belegt, alle Arten, ein Mischling und
 *   Jungtiere. Fressen: Die Kennungen sind so gewählt, dass jeder Drache in dieser Woche am Trog frisst (Pose aus
 *   Kennung und Woche, `raeume/posen.ts`); dösen: alle erschöpft. `stall-3-doesen` dient auch der Box mit schlafendem
 *   Drachen je Art.
 * - `nest`: der Schlüpfling des Vorführstands `schlupf` schläft im Nest. `wiese`: ein Ruheständler schläft auf der Wiese.
 * - `markt`: Händlerhof mit Lindwurm, Himmelsdrache, Wyvern und Mischling im Angebot (der Markt bietet sie selbst nicht).
 * - `ehrung`: der Stand `ausgebaut` mit dem Brief einer Ehrung (goldenes Siegel).
 *
 * Aufruf: node packages/app/werkzeuge/staende.mts [<wurzel>]   (Wurzel des Repositorys bzw. der Arbeitskopie)
 */
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const wurzel = resolve(process.argv[2] ?? join(import.meta.dirname, '..', '..', '..'));
const laden = (pfad: string) => import(pathToFileURL(join(wurzel, pfad)).href);
const K = await laden('packages/kern/src/index.ts');
const { DEMOS } = await laden('packages/app/src/lib/demo.ts');

/**
 * Wie `stabilerWert` in packages/app/src/raeume/geometrie.ts (FNV-1a mit Nachmischen). Abgeschrieben, weil die Datei
 * das Bildmanifest importiert, das Node ohne Import-Attribut nicht lädt. Ändert sich das Original, hier nachziehen.
 */
function stabilerWert(schluessel: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < schluessel.length; i++) {
    h ^= schluessel.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d) >>> 0;
  h ^= h >>> 12;
  return (h >>> 0) / 4294967296;
}
/** Schwelle für „frisst am Trog“ bei zufriedener Stimmung (`waehlePose` in raeume/posen.ts). */
const FRESSEN_UNTER = 0.25;
/** Ab dieser Erschöpfung schläft ein Drache (`ERSCHOEPFT_AB` in raeume/posen.ts). */
const ERSCHOEPFT = 0.7;

type Stand = Record<string, any>;
interface Gezeigt { id: string; art: string; alter: number }

/** Reihenfolge der Boxen von links: alle Arten, ein Mischling, zwei Jungtiere (Alter in Wochen; erwachsen ab 12). */
const BESETZUNG: readonly [string, number][] = [
  ['funkendrache', 40], ['glutdrache', 40], ['wyvern', 40], ['lindwurm', 40], ['himmelsdrache', 40], ['mischling', 40],
  ['glutdrache', 4], ['himmelsdrache', 8],
];
const NAMEN = ['Ascher', 'Brand', 'Cora', 'Dorn', 'Esche', 'Fenna', 'Glut', 'Hagen', 'Ilse', 'Jasper'];

/** Erbgut einer Art (Gründer) bzw. eines Mischlings aus Glut- und Funkendrache. */
function erbgut(art: string, i: number): { genom: unknown; musterSeed: number; artanteile: Record<string, number> } {
  if (art === 'mischling') {
    const a = K.erzeugeGruender('glutdrache', K.erzeugeZufall(101), { id: 'm-a', geschlecht: 'weiblich' });
    const b = K.erzeugeGruender('funkendrache', K.erzeugeZufall(202), { id: 'm-b', geschlecht: 'maennlich' });
    const kind = K.erzeugeNachkomme(a, b, K.erzeugeZufall(606));
    return { genom: kind.genom, musterSeed: kind.musterSeed, artanteile: { glutdrache: 0.5, funkendrache: 0.5 } };
  }
  const g = K.erzeugeGruender(art, K.erzeugeZufall(500 + i), { id: `g-${art}-${i}`, geschlecht: i % 2 ? 'maennlich' : 'weiblich' });
  return { genom: g.genom, musterSeed: g.musterSeed, artanteile: { [art]: 1 } };
}

/**
 * Stall der Stufe `stufe`, jede Box mit einem neuen Drachen belegt (die bisherigen gehen auf die Sonnenwiese).
 * `fressen`: Kennungen so gewählt, dass jeder in dieser Woche frisst; sonst sind alle erschöpft und dösen.
 */
function stallStand(basis: Stand, stufe: number, fressen: boolean, versatz = 0): { stand: Stand; drachen: Gezeigt[] } {
  let s: Stand = { ...basis, gebaeude: { ...basis.gebaeude, stall: stufe } };
  const plaetze = K.kapazitaet(s, 'stall') as number;
  const vorlage = K.boxDrachen(s)[0];
  const drachen = { ...s.drachen };
  for (const d of K.boxDrachen(s)) drachen[d.id] = { ...d, status: 'ruhestand' };
  const stammbaum = { ...s.stammbaum };
  const gezeigt: Gezeigt[] = [];
  let nummer = 900;
  for (let i = 0; i < plaetze; i++) {
    const [art, alter] = BESETZUNG[(i + versatz) % BESETZUNG.length]!;
    while (fressen && stabilerWert(`D${nummer}|${s.woche}`) >= FRESSEN_UNTER) nummer++;
    const id = `D${nummer++}`;
    drachen[id] = {
      ...vorlage, ...erbgut(art, i), id, name: NAMEN[i % NAMEN.length], rufname: NAMEN[i % NAMEN.length], benannt: true,
      mutter: null, vater: null, status: 'stall', geschluepft: s.woche - alter, stimmung: 'zufrieden',
      erschoepfung: fressen ? 0 : ERSCHOEPFT, lebensbuch: [], titel: [], kinderstube: undefined,
    };
    stammbaum[id] = { mutter: null, vater: null };
    gezeigt.push({ id, art, alter });
  }
  s = { ...s, drachen, stammbaum, naechsteNummer: Math.max(s.naechsteNummer, nummer) };
  return { stand: s, drachen: gezeigt };
}

function mitDrache(s: Stand, id: string, aenderung: Record<string, unknown>): Stand {
  return { ...s, drachen: { ...s.drachen, [id]: { ...s.drachen[id], ...aenderung } } };
}

/** Händlerhof: vier Angebote in den Arten, die der Markt nicht anbietet, dazu ein Mischling. */
function marktStand(basis: Stand): { stand: Stand; drachen: Gezeigt[] } {
  const arten = ['lindwurm', 'himmelsdrache', 'wyvern', 'mischling'];
  const vorlage = basis.markt.angebot[0];
  const angebot = arten.map((art, i) => ({
    ...vorlage, id: `M${i + 1}`,
    drache: { ...vorlage.drache, ...erbgut(art, i), id: `M${i + 1}`, geschluepft: basis.woche - 40 },
  }));
  return { stand: { ...basis, markt: { ...basis.markt, angebot, aufgefrischt: basis.woche } }, drachen: arten.map((art, i) => ({ id: `M${i + 1}`, art, alter: 40 })) };
}

const ausgebaut = DEMOS.ausgebaut().stand as Stand;
const ergebnis: Record<string, { stand: string; drachen: Gezeigt[] }> = {};
const ablegen = (name: string, r: { stand: Stand; drachen: Gezeigt[] }) => {
  ergebnis[name] = { stand: K.serialisiere(r.stand), drachen: r.drachen };
};

for (const stufe of [1, 2, 3]) {
  // kleinere Ställe zeigen andere Arten vorn, damit über alle Stufen jede Art einmal an der Tür steht
  const versatz = stufe === 1 ? 3 : stufe === 2 ? 1 : 0;
  ablegen(`stall-${stufe}-fressen`, stallStand(ausgebaut, stufe, true, versatz));
  ablegen(`stall-${stufe}-doesen`, stallStand(ausgebaut, stufe, false, versatz));
}

const schlupf = DEMOS.schlupf().stand as Stand;
const jung = K.schluepflinge(schlupf)[0];
ablegen('nest', { stand: mitDrache(schlupf, jung.id, { erschoepfung: ERSCHOEPFT }), drachen: [{ id: jung.id, art: Object.keys(jung.artanteile)[0]!, alter: 0 }] });

const rentner = K.boxDrachen(ausgebaut).at(-1);
ablegen('wiese', {
  stand: mitDrache(ausgebaut, rentner.id, { status: 'ruhestand', erschoepfung: ERSCHOEPFT }),
  drachen: [{ id: rentner.id, art: Object.keys(rentner.artanteile)[0]!, alter: ausgebaut.woche - rentner.geschluepft }],
});

ablegen('markt', marktStand(ausgebaut));

const geehrt = K.ehreGestuete(ausgebaut).stand as Stand;
if (!geehrt.post.some((b: { art: string }) => b.art === 'ehrung')) throw new Error('Stand „ehrung“: Der Kern schrieb keinen Brief der Ehrung.');
ablegen('ehrung', { stand: geehrt, drachen: [] });

process.stdout.write(JSON.stringify(ergebnis));
