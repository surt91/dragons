/**
 * Vorladen in zwei Stufen – rein, ohne DOM: was zu welcher Stufe gehört, wie schwer es für den Ladebalken wiegt, wie
 * weit er ist, und der Ablauf mit begrenzter Gleichzeitigkeit und Fehlerliste. Die URLs stellt quellen.ts aus den
 * Katalogen zusammen (Raumbilder, Szenen, Teile der Darstellung), das Laden im Browser übernimmt laden.ts.
 *
 * - Stufe 1, vor dem ersten Bild: Schriften, Oberflächen-Texturen, die Bilder der ersten Szene, die Dateien der
 *   Drachenteile, die die Figuren der ersten Szene brauchen, und zuletzt der Renderer selbst.
 * - Stufe 2, im Hintergrund: zuerst die Texturen, die der erste Bildschirm nicht zeigt (Siegel der Briefe), dann die
 *   Teile der übrigen Drachen und Eier des Spielstands, dann alle übrigen Raumbilder, die wahrscheinlichsten zuerst; nach
 *   den Räumen des jetzigen Stands die übrigen Teile (ein neuer Drache einer anderen Art erscheint dann ohne Warten).
 *
 * Auf sparsamer Leitung (`Save-Data` oder langsame Verbindung, `Leitung`) holt Stufe 2 nur die erste Gruppe der Räume
 * und die Teile; die übrigen Raumbilder kommen erst beim Betreten.
 * Jede URL steht in genau einer Stufe; Daten-URLs (von Vite eingebettete kleine Dateien) brauchen kein Laden.
 */

export type Ladeart = 'schrift' | 'oberflaeche' | 'bild' | 'teil' | 'renderer';

export interface Posten {
  /** URL (Texturen, Bilder, Teile), Beschreibung der Schrift oder `RENDERER`. */
  readonly schluessel: string;
  readonly art: Ladeart;
  /** Gewicht im Ladebalken: Bytes der Datei, soweit bekannt, sonst ein Ersatzwert. */
  readonly gewicht: number;
  /** Nach dem Laden dekodieren, damit das erste Zeigen nicht ruckelt. */
  readonly dekodieren: boolean;
}

export const RENDERER = 'renderer';

export interface PlanEingabe {
  /** Schriften als CSS-Kurzform (`document.fonts`); leer, wo es kein DOM gibt. */
  readonly schriften: readonly string[];
  /** Texturen und Zeiger der Oberfläche, die der erste Bildschirm braucht. */
  readonly oberflaeche: readonly string[];
  /** Texturen, die erst später erscheinen (Briefe, Urkunden): zu Beginn von Stufe 2, dekodiert. */
  readonly spaeteOberflaeche: readonly string[];
  /** Bilder der Szene, die als erste erscheint. */
  readonly ersteSzene: readonly string[];
  /** Dateien der Drachenteile, die der Start braucht (Figuren der ersten Szene). */
  readonly teile: readonly string[];
  /** Teile der Drachen und Eier des Spielstands, die die erste Szene nicht zeigt: Stufe 2 gleich nach `spaeteOberflaeche`. */
  readonly standTeile: readonly string[];
  /** Die übrigen Dateien der Drachenteile (Stufe 2, nach der ersten Gruppe von `danach`); was schon in Stufe 1 steht, entfällt. */
  readonly weitereTeile: readonly string[];
  /** Raumbilder für Stufe 2 in Gruppen absteigender Wahrscheinlichkeit; die erste Gruppe wird dekodiert. */
  readonly danach: readonly (readonly string[])[];
  /** Alle Raumbilder; was in keiner Gruppe und nicht in Stufe 1 steht, kommt in dieser Reihenfolge ans Ende. */
  readonly alleBilder: readonly string[];
  /** Bytes einer Datei, soweit bekannt (im Build). */
  readonly groesse: (schluessel: string) => number | undefined;
}

export interface Vorladeplan {
  readonly stufe1: readonly Posten[];
  readonly stufe2: readonly Posten[];
}

type Roh = Omit<Posten, 'gewicht'>;

/** Leitung des Geräts: `sparsam` bei `Save-Data` oder langsamer Verbindung (laden.ts, `leitung`). */
export type Leitung = 'voll' | 'sparsam';

/** Teilt alles auf die beiden Stufen auf: ohne Doppelte, ohne Daten-URLs, gewichtet nach Bytes. */
export function planeVorladen(e: PlanEingabe, leitung: Leitung): Vorladeplan {
  const gesehen = new Set<string>();
  const sammle = (ziel: Roh[], schluessel: readonly string[], art: Ladeart, dekodieren: boolean): void => {
    for (const s of schluessel) {
      if (s.startsWith('data:') || gesehen.has(s)) continue;
      gesehen.add(s);
      ziel.push({ schluessel: s, art, dekodieren });
    }
  };
  const eins: Roh[] = [];
  sammle(eins, e.schriften, 'schrift', false);
  sammle(eins, e.oberflaeche, 'oberflaeche', true);
  sammle(eins, e.ersteSzene, 'bild', true);
  sammle(eins, e.teile, 'teil', false);
  sammle(eins, [RENDERER], 'renderer', false);
  const zwei: Roh[] = [];
  sammle(zwei, e.spaeteOberflaeche, 'oberflaeche', true);
  sammle(zwei, e.standTeile, 'teil', false);
  const gruppen = leitung === 'sparsam' ? e.danach.slice(0, 1) : e.danach;
  for (const [i, gruppe] of gruppen.entries()) {
    sammle(zwei, gruppe, 'bild', i === 0);
    if (i === 0) sammle(zwei, e.weitereTeile, 'teil', false);
  }
  // ohne Gruppen in `danach` (nur in Tests) stehen die Teile hier; sonst sind sie schon gesammelt
  sammle(zwei, e.weitereTeile, 'teil', false);
  if (leitung === 'voll') sammle(zwei, e.alleBilder, 'bild', false);

  // Unbekannte Größen (Schriften, Renderer, alles in der Entwicklung) wiegen so viel wie der Median der bekannten
  const bekannt = [...eins, ...zwei].map((p) => e.groesse(p.schluessel)).filter((g): g is number => g !== undefined && g > 0);
  const ersatz = median(bekannt) ?? 1;
  const gewogen = (p: Roh): Posten => ({ ...p, gewicht: e.groesse(p.schluessel) ?? ersatz });
  return { stufe1: eins.map(gewogen), stufe2: zwei.map(gewogen) };
}

function median(werte: readonly number[]): number | undefined {
  if (werte.length === 0) return undefined;
  const s = [...werte].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

/** Anteil 0 … 1: `vorab` ist schon Geladenes außerhalb der Liste (Skript und Stilblatt der App). */
export function fortschritt(posten: readonly Posten[], erledigt: ReadonlySet<string>, vorab = 0): number {
  let summe = vorab;
  let fertig = vorab;
  for (const p of posten) {
    summe += p.gewicht;
    if (erledigt.has(p.schluessel)) fertig += p.gewicht;
  }
  return summe > 0 ? fertig / summe : 1;
}

export interface Ladefehler {
  readonly posten: Posten;
  readonly grund: unknown;
}

export interface Ablauf {
  /** Höchstens so viele Posten zugleich: Der Balken wächst stetig, statt am Ende zu springen. */
  readonly gleichzeitig: number;
  /** Schon Erledigtes (wird übersprungen und ergänzt) – ein erneuter Versuch lädt nur, was fehlte. */
  readonly erledigt: Set<string>;
  readonly beiFortschritt?: (erledigt: ReadonlySet<string>) => void;
}

/** Lädt die Posten der Reihe nach mit begrenzter Gleichzeitigkeit; Fehler brechen nichts ab, sie kommen als Liste zurück. */
export async function ladeStufe(posten: readonly Posten[], lader: (p: Posten) => Promise<void>, a: Ablauf): Promise<Ladefehler[]> {
  const offen = posten.filter((p) => !a.erledigt.has(p.schluessel));
  const fehler: Ladefehler[] = [];
  let naechster = 0;
  const arbeiter = async (): Promise<void> => {
    while (naechster < offen.length) {
      const p = offen[naechster++]!;
      try {
        await lader(p);
        a.erledigt.add(p.schluessel);
        a.beiFortschritt?.(a.erledigt);
      } catch (grund) {
        fehler.push({ posten: p, grund });
      }
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(a.gleichzeitig, offen.length)) }, arbeiter));
  return fehler;
}

/** Ob eine Schrift mit diesem `unicode-range` für den Start gebraucht wird: Sie deckt lateinische Buchstaben oder Ziffern. */
export function schriftGebraucht(unicodeRange: string): boolean {
  return [0x41, 0x30].some((zeichen) => deckt(unicodeRange, zeichen));
}

/** Ob ein `unicode-range` (z. B. „U+0000-00FF, U+0131“) ein Zeichen enthält. */
export function deckt(unicodeRange: string, zeichen: number): boolean {
  return unicodeRange.split(',').some((teil) => {
    const t = teil.trim().replace(/^U\+/i, '');
    if (t.includes('?')) return zeichen >= parseInt(t.replace(/\?/g, '0'), 16) && zeichen <= parseInt(t.replace(/\?/g, 'F'), 16);
    const [von, bis = von] = t.split('-');
    return zeichen >= parseInt(von!, 16) && zeichen <= parseInt(bis!, 16);
  });
}
