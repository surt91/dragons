/**
 * Überblick über die Abenteuer, gelesen aus den Spieldaten (ADR 0065):
 *
 * - `wegeAlsMarkdown()`: Diagramm, welche Kette wohin führt (`design/systeme/abenteuer-wege.md`).
 * - `drehbuch()`: alle Szenen mit Bedingungen, Fassungen, Wahlen und Folgen zum Durchlesen.
 *
 * Befehle: README in diesem Ordner. Ein Test der App hält das eingecheckte Diagramm aktuell.
 */
import {
  AUSFLUGSZIELE, AUSFLUG_SZENEN, type AusflugErgebnisDef, type AusflugSzeneDef, type AusflugVoraussetzung, BESONDERE_FUNDSTUECKE,
  EXPEDITIONEN, type ExpeditionId, GEGENSTAENDE, type FundstueckId, type GegenstandId, HORTSTUECKE, REZEPTE, type RezeptId, SZENEN_KETTEN,
  type Verbindung, type Verbindungsart, beinameDef, fuelleText, verbindungen,
} from '../../packages/kern/src/index.ts';

const SZENE = new Map(AUSFLUG_SZENEN.map((x) => [x.id, x]));
const KETTE = new Map(SZENEN_KETTEN.flatMap((k) => k.szenen.map((x) => [x.id, k] as const)));

/** Eine Folgeszene am selben Tag, die zu keiner Kette gehört (Ausklang), zählt zur Szene davor. */
function vorgaenger(szene: string, kanten: readonly Verbindung[]): string | undefined {
  if (KETTE.has(szene)) return undefined;
  return kanten.find((k) => k.art === 'folge' && k.nach === szene)?.von;
}

/** Der Knoten im Überblick: die Kette einer Station, sonst die Szene, das Rezept oder die Expedition selbst. */
function gruppe(knoten: string, kanten: readonly Verbindung[]): string {
  const davor = vorgaenger(knoten, kanten);
  if (davor) return gruppe(davor, kanten);
  const kette = KETTE.get(knoten);
  return kette ? `kette:${kette.id}` : knoten;
}

/** Alle Kanten zwischen verschiedenen Knoten des Überblicks, je Paar und Art einmal. */
function ueberblick(): Verbindung[] {
  const alle = verbindungen();
  const je = new Map<string, Verbindung>();
  for (const k of alle) {
    const [von, nach] = [gruppe(k.von, alle), gruppe(k.nach, alle)];
    if (von !== nach) je.set([von, nach, k.art, k.ueber].join('|'), { ...k, von, nach });
  }
  return [...je.values()];
}

const kennung = (knoten: string): string => knoten.replace(/[^A-Za-z0-9]/g, '_');
/** Ohne Platzhalter: Der Drache heißt hier Funke. */
const sauber = (text: string): string => fuelleText(text, { rufname: 'Funke', geschlecht: 'maennlich' });

function kasten(knoten: string): string {
  const [art, id] = knoten.includes(':') ? knoten.split(':') as [string, string] : ['szene', knoten];
  const name = kennung(knoten);
  switch (art) {
    case 'kette': return `${name}["<b>${sauber(SZENEN_KETTEN.find((k) => k.id === id)!.name)}</b>"]`;
    case 'rezept': return `${name}[["Werkbank: ${sauber(REZEPTE[id as RezeptId].name)}"]]`;
    case 'expedition': return `${name}{{"Expedition: ${sauber(EXPEDITIONEN[id as ExpeditionId].name)}"}}`;
    case 'szene': return `${name}("${sauber(SZENE.get(id)!.titel)}")`;
    default: throw new Error(`Unbekannter Knoten ${knoten}`);
  }
}

function pfeil(k: Verbindung): string {
  const pfeile = {
    geruecht: '-.->|Gerücht|',
    gegenstand: `-->|${k.art === 'gegenstand' ? GEGENSTAENDE[k.ueber as GegenstandId].name : ''}|`,
    geloest: '-->|gelöst|',
    abgeschlossen: '==>',
    folge: '-->',
  } as const satisfies Record<Verbindungsart, string>;
  return `  ${kennung(k.von)} ${pfeile[k.art]} ${kennung(k.nach)}`;
}

/** Zusammenhängende Teile des Überblicks, der größte zuerst. */
function teile(kanten: readonly Verbindung[]): string[][] {
  const nachbarn = new Map<string, Set<string>>();
  for (const { von, nach } of kanten) for (const [a, b] of [[von, nach], [nach, von]] as const) nachbarn.set(a, (nachbarn.get(a) ?? new Set()).add(b));
  const gesehen = new Set<string>();
  const liste: string[][] = [];
  for (const start of nachbarn.keys()) {
    if (gesehen.has(start)) continue;
    const teil = [start];
    gesehen.add(start);
    for (const x of teil) for (const n of nachbarn.get(x)!) if (!gesehen.has(n)) { gesehen.add(n); teil.push(n); }
    liste.push(teil);
  }
  return liste.sort((a, b) => b.length - a.length);
}

function mermaid(knoten: readonly string[], kanten: readonly Verbindung[]): string {
  const drin = new Set(knoten);
  return ['```mermaid', 'flowchart LR', ...knoten.map((x) => `  ${kasten(x)}`), ...kanten.filter((k) => drin.has(k.von)).map(pfeil), '```'].join('\n');
}

/** Das eingecheckte Diagramm (`design/systeme/abenteuer-wege.md`). */
export function wegeAlsMarkdown(): string {
  // Dass jedes Bannstück-Rezept auf Odila wartet, steht im Text; vierzehn gleiche Pfeile verdecken den Rest.
  const kanten = ueberblick().filter((k) => !(k.art === 'abgeschlossen' && k.nach.startsWith('rezept:')));
  const alle = teile(kanten);
  const verbunden = alle.filter((x) => x.length > 2);
  return `# Wege durch die Abenteuer

> Erzeugt aus den Spieldaten mit \`npm run abenteuer:wege\` (\`werkzeuge/abenteuer/\`), nicht von Hand ändern. Regeln dahinter: [ADR 0065](../entscheidungen/0065-erzaehlwissen-und-graph.md).

Fett: Abenteuer und Schatzsuchen (eine Kette von Szenen). Rund: freie Szenen eines Ausflugs. Sechseck: Expeditionen. Doppelter Rand: Werkbank.
Gestrichelt: bringt ein Gerücht. Dicker Pfeil: muss vorher abgeschlossen sein. Dünner Pfeil: bringt, was dort gebraucht wird.
Die Rezepte der Bannstücke warten außerdem alle auf \`odila-stube\`.

## Verbundene Abenteuer

${verbunden.map((x) => mermaid(x, kanten)).join('\n\n')}

## Abenteuer für sich

${mermaid(alle.filter((x) => x.length <= 2).flat(), kanten)}
`;
}

// ---------------------------------------------------------------- Drehbuch

const titel = (szene: string): string => `„${sauber(SZENE.get(szene)!.titel)}“ (\`${szene}\`)`;

function bedingung(v: AusflugVoraussetzung): string {
  switch (v.art) {
    case 'erlebt': return `erlebt: ${titel(v.szene)}`;
    case 'abgeschlossen': return `abgeschlossen: ${titel(v.szene)}`;
    case 'geruecht': return `Gerücht \`${v.geruecht}\``;
    case 'gegenstand': return GEGENSTAENDE[v.gegenstand].name;
    case 'jahreszeit': return `Jahreszeit ${v.jahreszeit}`;
    case 'mindestPhase': return `Drache mindestens ${v.phase}`;
    case 'gegendBekannt': return `in einer früheren Jahreszeit schon hier (${AUSFLUGSZIELE[v.ziel].name})`;
    case 'bannstuecke': return `mindestens ${v.mindestens} Bannstücke gelöst`;
    case 'bannstueckGeloest': return `gelöst: ${BESONDERE_FUNDSTUECKE[v.fundstueck].name}`;
    case 'nicht': return `nicht (${bedingung(v.voraussetzung)})`;
    default: return v satisfies never;
  }
}
const bedingungen = (liste: readonly AusflugVoraussetzung[] | undefined): string => (liste ?? []).map(bedingung).join(' · ');

function folgen(e: AusflugErgebnisDef): string {
  const teile = [
    e.geruecht && `Gerücht \`${e.geruecht}\``,
    e.gegenstand && `Gegenstand: ${GEGENSTAENDE[e.gegenstand].name}`,
    e.besonderesFundstueck && `Fundstück: ${BESONDERE_FUNDSTUECKE[e.besonderesFundstueck as FundstueckId].name}`,
    e.fundstueck && `Hort: ${HORTSTUECKE[e.fundstueck].text}`,
    e.beiname && `Beiname: ${[...new Set(Object.values(beinameDef(e.beiname)))].join('/')}`,
    e.folge && `weiter mit ${titel(e.folge)}`,
  ].filter((x) => x !== undefined);
  return teile.length > 0 ? `\n  *→ ${teile.join(' · ')}*` : '';
}

const zitat = (text: string): string => sauber(text).split('\n').map((z) => `> ${z}`).join('\n');

function szene(sz: AusflugSzeneDef): string {
  const zeilen = [`### ${sauber(sz.titel)}`, `\`${sz.id}\` · ${AUSFLUGSZIELE[sz.ziel].name}${sz.voraussetzungen ? ` · verlangt: ${bedingungen(sz.voraussetzungen)}` : ''}`, zitat(sz.text)];
  for (const f of sz.textJe ?? []) zeilen.push(`Stattdessen, wenn ${bedingungen(f.wenn)}:`, zitat(f.text));
  if (sz.erzaehlt) zeilen.push(`*→ Gerücht \`${sz.erzaehlt}\` mit jeder Wahl*`);
  zeilen.push(sz.wahl.map((w) => {
    const nur = [w.voraussetzungen && bedingungen(w.voraussetzungen), w.oeffnetDurch && 'nur mit passendem Drachen', w.probe && 'Probe'].filter(Boolean).join(' · ');
    return [
      `- **${sauber(w.text)}**${nur ? ` (${nur})` : ''}  \n  ${sauber(w.ergebnis.text)}${folgen(w.ergebnis)}`,
      ...(w.misslungen ? [`  - *Misslungen:* ${sauber(w.misslungen.text)}${folgen(w.misslungen).replace('\n  ', '\n    ')}`] : []),
      ...(w.ergebnis.brief ? [`  - *Brief von ${w.ergebnis.brief.absender}:* ${sauber(w.ergebnis.brief.text).replace(/\n+/g, ' / ')}`] : []),
    ].join('\n');
  }).join('\n'));
  return zeilen.join('\n\n');
}

/** Alle Szenen zum Durchlesen: erst die Ketten mit ihren Ausklängen, dann die freien Szenen. */
export function drehbuch(): string {
  const kanten = verbindungen();
  const ketten = SZENEN_KETTEN.map((k) => {
    const mitAusklang = k.szenen.flatMap((x) => [x, ...AUSFLUG_SZENEN.filter((y) => vorgaenger(y.id, kanten) === x.id)]);
    const drin = new Set(mitAusklang.map((x) => x.id));
    const namen = (liste: readonly string[]): string => [...new Set(liste)].map((x) => (SZENE.has(x) ? titel(x) : `\`${x}\``)).join(', ') || '–';
    const davor = namen(kanten.filter((v) => drin.has(v.nach) && !drin.has(v.von)).map((v) => v.von));
    const danach = namen(kanten.filter((v) => drin.has(v.von) && !drin.has(v.nach)).map((v) => v.nach));
    return `## ${k.name}\n\nGerücht \`${k.geruecht}\` · Davor: ${davor} · Danach: ${danach}\n\n${mitAusklang.map(szene).join('\n\n')}`;
  });
  const frei = AUSFLUG_SZENEN.filter((x) => !KETTE.has(x.id) && !vorgaenger(x.id, kanten));
  return `# Drehbuch der Abenteuer\n\n${ketten.join('\n\n---\n\n')}\n\n---\n\n## Freie Szenen\n\n${frei.map(szene).join('\n\n')}\n`;
}
