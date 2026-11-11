/**
 * Vorbereitete Spielstände für den Spieltest: Der simulierte Spieler (bindungsorientiert, p ≈ 0,55, fester Seed,
 * Gestüt „Aschenhorst“) spielt eine Partie, und das Werkzeug speichert den Stand an ausgewählten Halten – jeweils
 * bevor der Spieler dort handelt – im Format von `serialisiere` nach `packages/app/public/spielstaende/`:
 *
 * - `jahr-3-fruehling.json`: Beginn des dritten Jahres (Halt „Jahreszeit“)
 * - `jahr-8-fruehling.json`: Beginn des achten Jahres (Halt „Jahreszeit“), ein Tier im oder kurz vor dem Ruhestand
 * - `vor-dem-abschied.json`: der letzte Halt wenige Wochen vor dem Abschied eines alten eigenen Drachen
 *
 * Dazu `index.json` mit Titel und Beschreibung je Stand (für ein Menü in der App). Jeder Stand wird nach dem Schreiben
 * mit `deserialisiere` geladen und muss ein „Weiter“ überstehen.
 *
 * Mit `--neu-schreiben` spielt das Werkzeug nicht neu, sondern lädt die vorhandenen Stände (samt Migration, z. B. auf
 * die kompakte Speicherform der Version 5) und schreibt sie in der heutigen Form zurück; `index.json` bleibt. So
 * bleiben die Stände dieselben, auch wenn sich Gen- oder Spieldaten geändert haben und ein neuer Lauf anders ausfiele.
 *
 * Aufruf (Node 26 führt TypeScript direkt aus):
 *   node packages/kern/werkzeuge/spielstaende.ts [--seed 3] [--ziel packages/app/public/spielstaende] [--nur-pruefen | --neu-schreiben]
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import {
  type Spielstand, JAHRESZEIT_NAMEN, deserialisiere, eigeneDrachen, haltInfo, kalender, lebensendeAlter, lebensphase, pokale,
  ruhestaendler, serialisiere, stallDrachen, alterInWochen, weiter, pruefeWeiter, GERAETE, alterInJahren,
} from '../src/index.ts';
import { spiele, type Spielerprofil } from './spieler.ts';

declare const process: { readonly argv: readonly string[]; exitCode?: number };
declare const console: { log(...werte: unknown[]): void; error(...werte: unknown[]): void };

function text(name: string, standard: string): string {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? (process.argv[i + 1] ?? standard) : standard;
}

/** Fester Seed: in diesem Lauf nimmt ein Gründer nach gut zwölf Jahren Abschied, und alle Stände sind „bewohnt“. */
const SEED = Number(text('seed', '3'));
const WURZEL = (process.argv[1] ?? '').replace(/packages\/kern\/werkzeuge\/[^/]+$/, '');
const ZIEL = text('ziel', `${WURZEL}packages/app/public/spielstaende`);
const NUR_PRUEFEN = process.argv.includes('--nur-pruefen');
const NEU_SCHREIBEN = process.argv.includes('--neu-schreiben');
const PROFIL: Spielerprofil = { haltung: 'bindung', p: 0.55 };
const GESTUET = 'Aschenhorst';
const W = 24;
/** So viele Jahre spielt das Werkzeug höchstens, um einen Abschied zu finden. */
const HOECHSTENS_JAHRE = 24;

interface Eintrag {
  readonly datei: string;
  readonly titel: string;
  readonly beschreibung: string;
  readonly jahr: number;
  readonly jahreszeit: string;
  readonly woche: number;
}

// ---------------------------------------------------------------- Abschied finden

/** Erster Abschied eines eigenen Drachen (Woche des Berichts) im Lauf, oder `null`. */
function ersterAbschied(): { woche: number; drachenId: string } | null {
  let gefunden: { woche: number; drachenId: string } | null = null;
  spiele(SEED, PROFIL, {
    jahre: HOECHSTENS_JAHRE, gestuetName: GESTUET,
    schritt: (x) => {
      for (const b of x.weiter.bericht.wochenberichte) {
        for (const e of b.ereignisse) {
          const d = e.art === 'abschied' && e.drachenId ? x.weiter.stand.drachen[e.drachenId] : undefined;
          if (d && !d.beiHalter) gefunden = { woche: b.woche, drachenId: d.id };
        }
      }
      return gefunden !== null;
    },
  });
  return gefunden;
}

// ---------------------------------------------------------------- Stände sammeln

function sammle(abschied: { woche: number; drachenId: string } | null): Map<string, Spielstand> {
  const staende = new Map<string, Spielstand>();
  const ziele = [2 * W, 7 * W];
  spiele(SEED, PROFIL, {
    jahre: HOECHSTENS_JAHRE, gestuetName: GESTUET,
    schritt: (x) => {
      const s = x.weiter.stand;
      if (ziele.includes(s.woche) && x.weiter.halte.some((h) => h.art === 'jahreszeit')) staende.set(s.woche === 2 * W ? 'jahr-3' : 'jahr-8', s);
      // Vor dem Abschied: der letzte Halt, nach dem noch mindestens eine Woche bis zum Abschied bleibt.
      if (abschied && s.woche <= abschied.woche - 1 && s.woche >= abschied.woche - 8) {
        const d = s.drachen[abschied.drachenId];
        if (d && (d.status === 'stall' || d.status === 'ruhestand')) staende.set('abschied', s);
      }
      const fertig = staende.has('jahr-3') && staende.has('jahr-8') && (!abschied || s.woche >= abschied.woche - 1);
      return fertig && s.woche >= 7 * W;
    },
  });
  return staende;
}

// ---------------------------------------------------------------- Beschreibungen

function namenListe(namen: readonly string[]): string {
  if (namen.length <= 1) return namen.join('');
  return `${namen.slice(0, -1).join(', ')} und ${namen[namen.length - 1]}`;
}

function bestand(s: Spielstand): string {
  const stall = stallDrachen(s);
  const wiese = ruhestaendler(s);
  const jung = stall.filter((d) => ['schluepfling', 'jungdrache', 'halbstarker'].includes(lebensphase(d, s.woche)));
  const teile = [
    `${stall.length} Drachen im Stall${jung.length > 0 ? ` (davon ${jung.length} ${jung.length === 1 ? 'Jungtier' : 'Jungtiere'})` : ''}`,
    wiese.length > 0 ? `${wiese.length} auf der Sonnenwiese` : '',
    `${s.zucht.zuchtbuch.length} ${s.zucht.zuchtbuch.length === 1 ? 'Eintrag' : 'Einträge'} im Zuchtbuch`,
    `${pokale(s).length} Pokale und Rosetten`,
    `${s.geraete.length} Geräte (${s.geraete.map((g) => GERAETE[g].name).join(', ')})`,
    `Ruf ${s.gestuet.ruf}, ${Math.round(s.gestuet.geld)} Gold`,
  ].filter((x) => x !== '');
  return `${teile.join(', ')}.`;
}

function eintrag(datei: string, s: Spielstand, titel: string, anfang: string): Eintrag {
  const k = kalender(s.woche);
  return { datei, titel, beschreibung: `${anfang} ${bestand(s)}`, jahr: k.jahr, jahreszeit: JAHRESZEIT_NAMEN[k.jahreszeit], woche: k.wocheImJahr };
}

function beschreibeJahr8(s: Spielstand): string {
  const wiese = ruhestaendler(s).map((d) => d.rufname);
  const veteranen = stallDrachen(s).filter((d) => alterInWochen(d, s.woche) >= 8 * W).map((d) => `${d.rufname} (${alterInJahren(d, s.woche)} Jahre)`);
  const teile: string[] = [];
  if (wiese.length > 0) teile.push(`Auf der Sonnenwiese: ${namenListe(wiese)}.`);
  if (veteranen.length > 0) teile.push(`Alt genug für den Ruhestand: ${namenListe(veteranen)}.`);
  return `Beginn des achten Jahres. ${teile.join(' ')}`;
}

function beschreibeAbschied(s: Spielstand, id: string, woche: number): string {
  const d = s.drachen[id]!;
  const wochen = woche + 1 - s.woche;
  return `${d.rufname} ist ${alterInJahren(d, s.woche)} Jahre alt und wird in den nächsten ${wochen <= 1 ? 'Tagen' : `${wochen} Wochen`} Abschied nehmen `
    + `(Lebensende nach etwa ${Math.round(lebensendeAlter(d) / W)} Jahren). Zeit für einen letzten Ausflug.`;
}

// ---------------------------------------------------------------- Prüfen

/** Lädt einen geschriebenen Stand und drückt einmal „Weiter“; liefert einen Fehlertext oder `null`. */
function pruefe(text: string): string | null {
  try {
    const s = deserialisiere(text);
    const grund = pruefeWeiter(s);
    if (grund) return grund;
    haltInfo(s);
    weiter(s);
    return null;
  } catch (e) {
    return (e as Error).message;
  }
}

/** Ob ein Stand „bewohnt“ wirkt: benannte Drachen, Zuchtbuch, Pokale, Geräte. */
function bewohnt(s: Spielstand): string[] {
  const fehlt: string[] = [];
  if (eigeneDrachen(s).some((d) => !d.benannt && lebensphase(d, s.woche) !== 'schluepfling')) fehlt.push('unbenannte Drachen');
  if (s.zucht.zuchtbuch.length === 0) fehlt.push('kein Zuchtbuch-Eintrag');
  if (pokale(s).length === 0) fehlt.push('keine Pokale');
  if (s.geraete.length < 2) fehlt.push('kaum Geräte');
  return fehlt;
}

// ---------------------------------------------------------------- Ablauf

if (NUR_PRUEFEN) {
  const index = JSON.parse(readFileSync(`${ZIEL}/index.json`, 'utf8')) as Eintrag[];
  let fehler = 0;
  for (const e of index) {
    const grund = pruefe(readFileSync(`${ZIEL}/${e.datei}`, 'utf8'));
    console.log(`${e.datei}: ${grund ?? 'lädt, „Weiter“ geht'}`);
    if (grund) fehler++;
  }
  if (fehler > 0) process.exitCode = 1;
} else if (NEU_SCHREIBEN) {
  const index = JSON.parse(readFileSync(`${ZIEL}/index.json`, 'utf8')) as Eintrag[];
  let fehler = 0;
  for (const e of index) {
    const vorher = readFileSync(`${ZIEL}/${e.datei}`, 'utf8');
    let inhalt: string;
    try {
      inhalt = serialisiere(deserialisiere(vorher));
    } catch (x) {
      console.log(`${e.datei}: FEHLER beim Laden – ${(x as Error).message}`);
      fehler++;
      continue;
    }
    // Erst prüfen, dann schreiben: Ein Stand, der nicht lädt oder kein „Weiter“ übersteht, bleibt unverändert liegen.
    const grund = pruefe(inhalt) ?? (JSON.stringify(deserialisiere(inhalt)) === JSON.stringify(deserialisiere(vorher)) ? null : 'neu geschrieben nicht derselbe Stand');
    if (!grund) writeFileSync(`${ZIEL}/${e.datei}`, inhalt);
    console.log(`${e.datei}: ${Math.round(vorher.length / 1024)} kB → ${Math.round(inhalt.length / 1024)} kB, ${grund ? `FEHLER – ${grund} (nicht geschrieben)` : 'lädt, „Weiter“ geht'}`);
    if (grund) fehler++;
  }
  if (fehler > 0) process.exitCode = 1;
} else {
  const abschied = ersterAbschied();
  const staende = sammle(abschied);
  const index: Eintrag[] = [];
  const j3 = staende.get('jahr-3');
  const j8 = staende.get('jahr-8');
  const vor = staende.get('abschied');
  if (j3) index.push(eintrag('jahr-3-fruehling.json', j3, 'Jahr 3, Frühling', 'Das dritte Jahr beginnt: Die ersten eigenen Jungtiere sind erwachsen, Briefe von Haltern kommen.'));
  if (j8) index.push(eintrag('jahr-8-fruehling.json', j8, 'Jahr 8, Frühling', beschreibeJahr8(j8)));
  if (vor && abschied) {
    const k = kalender(vor.woche);
    index.push(eintrag('vor-dem-abschied.json', vor, `Vor dem Abschied (Jahr ${k.jahr})`, beschreibeAbschied(vor, abschied.drachenId, abschied.woche)));
  }
  mkdirSync(ZIEL, { recursive: true });
  let fehler = 0;
  for (const e of index) {
    const s = e.datei.startsWith('jahr-3') ? j3! : e.datei.startsWith('jahr-8') ? j8! : vor!;
    const inhalt = serialisiere(s);
    writeFileSync(`${ZIEL}/${e.datei}`, inhalt);
    const grund = pruefe(inhalt);
    const luecken = bewohnt(s);
    console.log(`${e.datei} (${Math.round(inhalt.length / 1024)} kB): ${grund ? `FEHLER – ${grund}` : 'lädt, „Weiter“ geht'}${luecken.length ? ` – Hinweis: ${luecken.join(', ')}` : ''}`);
    console.log(`  ${e.titel}: ${e.beschreibung}`);
    if (grund) fehler++;
  }
  if (!abschied) console.log(`Kein Abschied in ${HOECHSTENS_JAHRE} Jahren (Seed ${SEED}) – einen anderen Seed wählen.`);
  if (j8 && ruhestaendler(j8).length === 0 && !stallDrachen(j8).some((d) => alterInWochen(d, j8.woche) >= 8 * W)) console.log('Hinweis: Im Jahr-8-Stand ist kein Tier im oder kurz vor dem Ruhestand.');
  writeFileSync(`${ZIEL}/index.json`, `${JSON.stringify(index, null, 2)}\n`);
  console.log(`geschrieben: ${ZIEL}/index.json (${index.length} Stände, Seed ${SEED})`);
  if (fehler > 0) process.exitCode = 1;
}
