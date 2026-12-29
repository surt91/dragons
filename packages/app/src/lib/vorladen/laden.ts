/**
 * Vorladen im Browser: Stufe 1 hinter dem Ladebildschirm, Stufe 2 danach im Hintergrund (Plan: plan.ts, Quellen:
 * quellen.ts). Prüfwerkzeuge lesen den Stand am Haken `data-vorladen` von <html>:
 * `laeuft` → `fehler` (Stufe 1 gescheitert, Meldung steht) → `bereit` (App eingehängt) → `fertig` (Stufe 2 durch).
 *
 * - Teile lädt der Renderer der Darstellung gleich als Textur (`laden`); zeichnet ein Drache, bevor Stufe 2 seine
 *   Teile hatte, wartet er auf dieselbe Ladung statt eine zweite anzustoßen.
 * - Bilder lädt ein `Image` mit derselben CORS-Art wie später die Bühne,
 *   damit der Speicher-Cache des Browsers greift und nichts doppelt kommt; Vites Dateinamen mit Hash und der HTTP-Cache
 *   tun das Übrige. Bilder der ersten Szene und der nächsten Räume werden dekodiert und gehalten.
 * - Schriften lädt `FontFace.load()` – auch die, die nur die Leinwand der Minispiele braucht.
 * - Die Bytes je Datei schreibt der Build in index.html (vite.config.ts, `dateigroessen`); in der Entwicklung zählt
 *   jede Datei gleich.
 */
import { standardRenderer } from '@drachen/darstellung';
import type { Spielstand } from '@drachen/kern';
import { scharfeBildUrl } from '../../raeume/bildquellen.ts';
import type { BildId } from '../../raeume/typen.ts';
import type { Route } from '../routen.ts';
import { raumDerRoute } from '../routen.ts';
import { uebernimmNeueFassung } from '../offline/dienst.ts';
import { type Fehlerwahl, beendeLadebildschirm, zeigeFehler, zeigeFortschritt } from './ladebildschirm.ts';
import { type Ladeart, type Ladefehler, type Posten, type Vorladeplan, fortschritt, ladeStufe, planeVorladen, schriftGebraucht } from './plan.ts';
import { bedarfsPosten, bildPosten, vorladeEingabe } from './quellen.ts';

type Haken = 'laeuft' | 'fehler' | 'bereit' | 'fertig';
const melde = (stand: Haken): void => {
  document.documentElement.dataset['vorladen'] = stand;
};

/** Gleichzeitige Ladevorgänge: genug für eine volle Leitung, wenig genug für einen stetigen Balken. */
const GLEICHZEITIG_STUFE1 = 6;
/** Stufe 2 bleibt dem Spieler aus dem Weg. */
const GLEICHZEITIG_STUFE2 = 2;

// ------------------------------------------------------------------ Größen und Schriften

const dateiname = (url: string): string => url.split(/[?#]/)[0]!.split('/').pop() ?? url;

function dateigroessen(): Map<string, number> {
  try {
    const roh = document.getElementById('dateigroessen')?.textContent;
    return new Map(Object.entries(roh ? (JSON.parse(roh) as Record<string, number>) : {}));
  } catch {
    return new Map();
  }
}

/** Schriften des Dokuments (`@font-face` der Stilblätter), die Text oder Ziffern decken; Teilmengen anderer Schriftsysteme lädt der Browser bei Bedarf. */
const schriften = new Map<string, FontFace>();
function schriftenDesDokuments(): string[] {
  for (const f of document.fonts) {
    if (!schriftGebraucht(f.unicodeRange)) continue;
    schriften.set(`${f.style} ${f.weight.split(' ')[0]} 16px "${f.family.replace(/^["']|["']$/g, '')}" ${f.unicodeRange}`, f);
  }
  return [...schriften.keys()];
}

/** Bytes, die schon vor dem Vorladen kamen (Skript und Stilblatt der App), für einen ehrlichen Beginn des Balkens. */
function schonGeladen(groessen: Map<string, number>): number {
  const namen = new Set(performance.getEntriesByType('resource').map((e) => dateiname(e.name)));
  let summe = 0;
  for (const [name, bytes] of groessen) if (/\.(js|css)$/.test(name) && namen.has(name)) summe += bytes;
  return summe;
}

// ------------------------------------------------------------------ Laden

/** Was auf dieser Seite schon geladen ist, über alle Wege hinweg. */
const geladen = new Set<string>();

/** Geladene und dekodierte Bilder bleiben gehalten, damit der Browser sie nicht wieder verwirft. */
const gehalten: HTMLImageElement[] = [];

function bildLaden(url: string, o: { dekodieren: boolean; cors: boolean; leise: boolean }): Promise<void> {
  return new Promise((ok, fehler) => {
    const b = new Image();
    if (o.cors) b.crossOrigin = 'anonymous';
    b.decoding = 'async';
    if (o.leise) b.fetchPriority = 'low';
    b.onload = () => {
      if (!o.dekodieren) return ok();
      gehalten.push(b);
      // Scheitert nur das Dekodieren (sehr großes Bild), ist die Datei trotzdem da
      b.decode().then(ok, ok);
    };
    b.onerror = () => fehler(new Error(`Nicht geladen: ${url}`));
    b.src = url;
  });
}

/** Ein Lader je Ladeart; eine neue Art ohne Lader meldet der Compiler. */
const LADER: Readonly<Record<Ladeart, (p: Posten, leise: boolean) => Promise<void>>> = {
  schrift: async (p) => {
    await schriften.get(p.schluessel)?.load();
  },
  // Ohne WebGL2 zeichnet die App keine Drachen; das ist kein Ladefehler und hält den Start nicht auf (die App zeigt
  // dann den Grafikhinweis, lib/grafik.ts). Ist der Kontext gerade verloren, wartet der Posten höchstens die Frist der
  // Darstellung ab (`KONTEXT_FRIST_MS`)
  renderer: async () => {
    await standardRenderer().catch((fehler: unknown) => console.error('Renderer der Drachen nicht verfügbar:', fehler));
  },
  // Teile lädt der Renderer selbst als Textur (jede Datei nur einmal, auch wenn ein Drache sie zugleich braucht); ohne
  // WebGL2 nur in den Cache des Browsers
  teil: (p, leise) => standardRenderer().then(
    (r) => r.laden([p.schluessel], { leise }),
    () => bildLaden(p.schluessel, { dekodieren: false, cors: true, leise }),
  ),
  oberflaeche: (p, leise) => bildLaden(p.schluessel, { dekodieren: p.dekodieren, cors: false, leise }),
  bild: (p, leise) => bildLaden(p.schluessel, { dekodieren: p.dekodieren, cors: false, leise }),
};
const ladePosten = (p: Posten, leise: boolean): Promise<void> => LADER[p.art](p, leise);

// ------------------------------------------------------------------ Ablauf

export function vorladeplan(stand: Spielstand, route: Route): Vorladeplan {
  const groessen = dateigroessen();
  return planeVorladen(vorladeEingabe(stand, raumDerRoute(route), route.parameter, schriftenDesDokuments(), (s) => groessen.get(dateiname(s))));
}

/**
 * Stufe 1 mit Ladebalken; endet erst, wenn alles da ist. Scheitert etwas, bleibt die Meldung mit „Erneut versuchen“
 * stehen (Fehler zusätzlich in der Konsole), und der nächste Versuch lädt nur, was fehlte. „Trotzdem spielen“ geht ohne den Rest weiter.
 */
export async function ladeErsteStufe(posten: readonly Posten[]): Promise<void> {
  melde('laeuft');
  const vorab = schonGeladen(dateigroessen());
  const zeigen = (): void => zeigeFortschritt(fortschritt(posten, geladen, vorab));
  zeigen();
  // Der Posten des Renderers zuletzt: Er meldet, ob es Drachen gibt, und hält den Start bei fehlendem WebGL2 nicht auf
  const dateien = posten.filter((p) => p.art !== 'renderer');
  const ablauf = { gleichzeitig: GLEICHZEITIG_STUFE1, erledigt: geladen, beiFortschritt: zeigen };
  for (;;) {
    const fehler = await ladeStufe(dateien, (p) => ladePosten(p, false), ablauf);
    if (fehler.length === 0) break;
    for (const f of fehler) console.error(`Vorladen: ${f.posten.art} ${f.posten.schluessel}`, f.grund);
    melde('fehler');
    const wahl = await new Promise<Fehlerwahl>((ok) => zeigeFehler(ok));
    // Nach einer Veröffentlichung gibt es geänderte Bilder der alten Fassung auf dem Server nicht mehr
    await uebernimmNeueFassung();
    melde('laeuft');
    if (wahl === 'trotzdem') break;
  }
  await ladeStufe(posten.filter((p) => p.art === 'renderer'), (p) => ladePosten(p, false), ablauf);
}

/** Nach dem Einhängen der App: Ladebildschirm weg, dann Stufe 2 in Ruhe. Fehler dort meldet nur die Konsole – der Raum lädt dann bei Bedarf. */
export async function nachDemStart(posten: readonly Posten[]): Promise<void> {
  melde('bereit');
  await beendeLadebildschirm();
  await new Promise<void>((ok) => ('requestIdleCallback' in window ? requestIdleCallback(() => ok(), { timeout: 2000 }) : setTimeout(ok, 500)));
  const fehler = await ladeStufe(posten, (p) => ladePosten(p, true), { gleichzeitig: GLEICHZEITIG_STUFE2, erledigt: geladen });
  for (const f of fehler) console.warn(`Vorladen im Hintergrund: ${f.posten.schluessel}`, f.grund);
  melde('fertig');
}

const warteschlange = new Set<string>();
let laedtNach = false;

/**
 * Lädt Bilder nach dem Start still nach, die der Spielstand bald zeigt (bildvorrat.svelte.ts, Ausbau). Läuft schon eine
 * Ladung, reihen sie sich ein. Was scheitert, meldet die Konsole; der Raum lädt es dann beim Betreten.
 */
export async function ladeImHintergrund(
  urls: readonly string[],
  lader: (p: Posten) => Promise<void> = (p) => ladePosten(p, true),
): Promise<void> {
  for (const u of urls) if (!u.startsWith('data:') && !geladen.has(u)) warteschlange.add(u);
  if (laedtNach) return;
  laedtNach = true;
  try {
    while (warteschlange.size > 0) {
      const posten = [...warteschlange].map((u) => bildPosten(u, false));
      warteschlange.clear();
      const fehler = await ladeStufe(posten, lader, { gleichzeitig: GLEICHZEITIG_STUFE2, erledigt: geladen });
      for (const f of fehler) console.warn(`Nachladen im Hintergrund: ${f.posten.schluessel}`, f.grund);
    }
  } finally {
    laedtNach = false;
  }
}

/**
 * Lädt gezielt Bedarfsbilder nach (Manifest-Schlüssel mit `vorladen: 'bedarf'`, die aus Stufe 2 herausbleiben).
 * Schon geladene URLs werden übersprungen; Fehler brechen nichts ab und kommen als Liste zurück.
 */
export async function ladeBedarfsbilder(
  schluessel: readonly BildId[],
  optionen?: {
    readonly dekodieren?: boolean;
    readonly zuUrl?: (id: BildId) => string;
    readonly lader?: (p: Posten) => Promise<void>;
    readonly erledigt?: Set<string>;
  },
): Promise<Ladefehler[]> {
  const posten = bedarfsPosten(schluessel, optionen?.zuUrl ?? scharfeBildUrl, optionen?.dekodieren ?? true);
  if (posten.length === 0) return [];
  const lader = optionen?.lader ?? ((p: Posten) => ladePosten(p, false));
  const erledigt = optionen?.erledigt ?? geladen;
  const fehler = await ladeStufe(posten, lader, { gleichzeitig: GLEICHZEITIG_STUFE2, erledigt });
  for (const f of fehler) console.warn(`Bedarfsbild nicht geladen: ${f.posten.schluessel}`, f.grund);
  return fehler;
}
