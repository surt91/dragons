/**
 * Zeichnung des Gestütswappens (ADR 0031, Nachtrag 2026-11-17): Farben, Figuren und die Lesbarkeit von Figur auf Feld.
 * Kennungen und Namen stehen im Kern (`WAPPEN_FARBEN`, `WAPPEN_SYMBOLE`), die Farbwerte als Stilvariablen
 * `--wappen-<kennung>` in `stil/grundlagen.css`. Hier steht nur, was die Darstellung braucht.
 */
import { WAPPEN_FARBEN, WAPPEN_SYMBOLE, type Wappen, type WappenFarbe, type WappenSymbol } from '@drachen/kern';

/** Stilvariable einer Farbe des Wappens. */
export function wappenFarbe(f: WappenFarbe): string {
  return `var(--wappen-${f})`;
}

/** Farben und Figuren in der Reihenfolge der Wahl (Reihenfolge der Kern-Tabellen). */
export const FARBEN_DER_WAHL = Object.keys(WAPPEN_FARBEN) as WappenFarbe[];
export const SYMBOLE_DER_WAHL = Object.keys(WAPPEN_SYMBOLE) as WappenSymbol[];
/**
 * Spalten der Raster: Farben in zwei Zeilen (hell über dunkel), Figuren in drei. Die Raster sind voll (ein Test prüft
 * es): Neue Farben oder Figuren in ganzen Zeilen ergänzen oder die Spaltenzahl ändern.
 */
export const FARBEN_SPALTEN = 10;
export const SYMBOLE_SPALTEN = 8;

/**
 * Relative Leuchtdichte jeder Farbe (WCAG), aus den Werten in `grundlagen.css` berechnet. Ein Test gleicht sie mit
 * der Datei ab; wer dort eine Farbe ändert, ändert sie hier mit.
 */
export const WAPPEN_LEUCHTDICHTE = {
  silber: 0.791, sand: 0.471, strohgelb: 0.609, kupfer: 0.202, rosenrot: 0.279, lavendel: 0.291, himmelblau: 0.345,
  petrol: 0.12, maigruen: 0.353, zinngrau: 0.255,
  schwarz: 0.019, braun: 0.077, gold: 0.434, rot: 0.114, weinrot: 0.044, purpur: 0.062, blau: 0.082, nachtblau: 0.025,
  gruen: 0.117, tannengruen: 0.036,
} as const satisfies Record<WappenFarbe, number>;

/** Kontrastverhältnis zweier Farben des Wappens (1 bis 21). */
export function wappenKontrast(a: WappenFarbe, b: WappenFarbe): number {
  const [hell, dunkel] = [WAPPEN_LEUCHTDICHTE[a], WAPPEN_LEUCHTDICHTE[b]].sort((x, y) => y - x) as [number, number];
  return (hell + 0.05) / (dunkel + 0.05);
}

/** Unter diesem Kontrast hebt sich die Figur nicht sicher vom Feld ab und bekommt einen Rand. */
export const KONTRAST_GRENZE = 2;
/** Ab dieser Leuchtdichte (der helleren der beiden Farben) ist ein dunkler Rand besser zu sehen als ein heller. */
const HELLER_RAND_BIS = 0.3;

/**
 * Rand der Figur bei zu wenig Kontrast zum Feld: hell, wenn beide Farben dunkel sind, sonst ein kräftiger dunkler
 * Rand; `null`, wenn sich Figur und Feld genug unterscheiden. Die Wahl wird nicht verboten.
 */
export function figurRand(w: Wappen): 'hell' | 'dunkel' | null {
  if (wappenKontrast(w.feld, w.figur) >= KONTRAST_GRENZE) return null;
  return Math.max(WAPPEN_LEUCHTDICHTE[w.feld], WAPPEN_LEUCHTDICHTE[w.figur]) < HELLER_RAND_BIS ? 'hell' : 'dunkel';
}

// ---------------------------------------------------------------- Figuren

/** Mitte der Figuren in der Ansicht 100 × 120 des Schilds. */
const MX = 50;
const MY = 56;
const r1 = (x: number): number => Math.round(x * 10) / 10;

/** Kreis als Pfad; `gegen` läuft gegen den Uhrzeigersinn (ein Loch in einer Form im Uhrzeigersinn). */
function kreis(cx: number, cy: number, r: number, gegen = false): string {
  const s = gegen ? 0 : 1;
  return `M${r1(cx - r)} ${r1(cy)} A${r} ${r} 0 1 ${s} ${r1(cx + r)} ${r1(cy)} A${r} ${r} 0 1 ${s} ${r1(cx - r)} ${r1(cy)} Z`;
}

/** Punkt auf einem Kreis um die Mitte (Winkel in Grad, 0 = oben, im Uhrzeigersinn). */
function punkt(r: number, grad: number, cx = MX, cy = MY): [number, number] {
  const w = (grad * Math.PI) / 180;
  return [r1(cx + r * Math.sin(w)), r1(cy - r * Math.cos(w))];
}

/** Stern mit `n` Zacken (außen `ra`, innen `ri`). */
function zacken(n: number, ra: number, ri: number, cx = MX, cy = MY): string {
  const p: string[] = [];
  for (let i = 0; i < 2 * n; i++) p.push(punkt(i % 2 ? ri : ra, (i * 180) / n, cx, cy).join(' '));
  return `M${p.join(' L')} Z`;
}

/** Ellipse, gedreht um `grad` (0 = senkrecht), als Pfad. */
function ellipse(cx: number, cy: number, rx: number, ry: number, grad: number): string {
  const [x1, y1] = punkt(ry, grad, cx, cy);
  const [x2, y2] = punkt(ry, grad + 180, cx, cy);
  return `M${x1} ${y1} A${rx} ${ry} ${grad} 1 1 ${x2} ${y2} A${rx} ${ry} ${grad} 1 1 ${x1} ${y1} Z`;
}

/** Rose: fünf Blütenblätter als Bögen, innen der Butzen als Linie. */
function rose(): string {
  const p: string[] = [];
  const ri = 17;
  for (let i = 0; i < 5; i++) {
    const [x0, y0] = punkt(ri, i * 72 - 36);
    const [x1, y1] = punkt(ri, i * 72 + 36);
    p.push(`${i === 0 ? `M${x0} ${y0} ` : ''}A12 12 0 1 1 ${x1} ${y1}`);
  }
  return `${p.join(' ')} Z ${kreis(MX, MY, 8)}`;
}

/** Ähre: Halm mit fünf Kornpaaren und einem Korn an der Spitze. */
function aehre(): string {
  const teile = ['M48.5 44 H51.5 V92 H48.5 Z', ellipse(50, 28, 4.2, 7, 0)];
  for (let i = 0; i < 4; i++) {
    const y = 40 + i * 11;
    teile.push(ellipse(43.5, y, 4.2, 7.5, -32), ellipse(56.5, y, 4.2, 7.5, 32));
  }
  return teile.join(' ');
}

/** Wagenrad: Reif, Nabe und sechs Speichen (Löcher dazwischen, gerade-ungerade gefüllt). */
function rad(): string {
  const teile = [kreis(MX, MY, 31), kreis(MX, MY, 24), kreis(MX, MY, 7)];
  for (let i = 0; i < 6; i++) {
    const g = i * 60;
    const a = [punkt(7, g - 15), punkt(24, g - 5), punkt(24, g + 5), punkt(7, g + 15)];
    teile.push(`M${a.map((q) => q.join(' ')).join(' L')} Z`);
  }
  return teile.join(' ');
}

/** Kleeblatt: drei runde Blätter, die Mitte und ein Stiel; die Blattränder bleiben als Linien sichtbar. */
function kleeblatt(): string {
  return [
    'M48 66 C49 76 53 84 60 92 L64 89 C57 82 54 74 53 66 Z',
    kreis(50, 35, 13), kreis(37, 56, 13), kreis(63, 56, 13),
  ].join(' ');
}

/**
 * Figuren im Feld (Ansicht 100 × 120, Mitte etwa bei 50, 56), je eine Form in einheitlicher Größe; der Umriss
 * zeichnet die Komponente. `regel`: `evenodd` für Figuren mit Löchern (Hufeisen, Schlüssel …).
 */
export const WAPPEN_FIGUREN = {
  ei: { d: 'M50 22 C66 22 74 50 74 64 C74 80 63 90 50 90 C37 90 26 80 26 64 C26 50 34 22 50 22 Z', regel: 'nonzero' },
  drachenkopf: {
    d: 'M32 92 C30 80 31 68 37 60 L27 57 L38 52 L30 45 L41 44 C40 40 41 37 44 35 L28 17 L52 33 C58 32 64 34 68 38 '
      + 'L84 43 C88 44 89 48 86 50 L68 52 L62 54 L80 59 C83 60 82 63 79 63 L64 63 C60 66 57 70 57 75 C57 81 58 86 60 92 Z '
      + `${kreis(59, 42, 2.6, true)}`,
    regel: 'nonzero',
  },
  schwinge: {
    d: 'M22 84 C24 56 40 30 78 24 C74 34 70 38 64 42 C72 42 76 44 80 46 C72 52 66 54 58 56 C66 58 70 62 72 66 C62 70 54 70 46 70 C40 76 32 82 22 84 Z',
    regel: 'nonzero',
  },
  klaue: {
    d: 'M42 18 H60 L59 44 C68 48 76 58 77 70 C77 78 74 85 68 90 C70 81 69 74 65 68 C64 77 60 85 52 91 C55 82 55 75 52 68 '
      + 'C49 75 44 81 36 85 C40 78 42 71 42 63 C38 66 33 72 30 79 C28 66 34 54 43 46 Z M43 27 H59 M43 35 H59',
    regel: 'nonzero',
  },
  schweif: {
    d: 'M24 34 C36 22 54 28 52 44 C51 54 42 58 42 68 C42 76 50 79 57 74 L60 66 L64 74 L71 64 L70 76 L80 72 L73 83 L84 86 '
      + 'L70 90 C54 95 33 88 33 70 C33 58 43 52 43 44 C43 35 33 33 28 40 Z',
    regel: 'nonzero',
  },
  horn: {
    d: 'M30 90 C29 62 43 36 76 20 C64 40 58 62 58 90 Z M33 78 C42 77 50 77 58 78 M36 64 C44 63 52 63 59 64.5 M41 50 C48 49 55 50 62 51',
    regel: 'nonzero',
  },
  flamme: {
    d: 'M50 20 C56 36 72 44 70 66 C69 82 60 90 50 90 C40 90 30 82 30 68 C30 56 38 50 42 40 C44 52 48 56 52 58 C54 48 50 34 50 20 Z',
    regel: 'nonzero',
  },
  stern: { d: 'M50 22 L58 45 L82 45 L63 59 L70 82 L50 68 L30 82 L37 59 L18 45 L42 45 Z', regel: 'nonzero' },
  sonne: { d: `${zacken(12, 33, 22)} ${kreis(MX, MY, 15)}`, regel: 'nonzero' },
  mond: { d: 'M60 22 C40 26 28 42 28 58 C28 76 42 90 62 92 C48 84 42 72 42 58 C42 42 48 30 60 22 Z', regel: 'nonzero' },
  berg: { d: 'M14 88 L39 42 L49 56 L62 30 L88 88 Z M55 44 L62 30 L69 44 L65.5 41 L62 46 L58.5 41 Z', regel: 'nonzero' },
  eiche: {
    d: 'M46 70 L44 86 L37 91 H63 L56 86 L54 70 Z '
      + 'M50 20 C58 20 64 25 65 31 C74 31 80 38 78 46 C84 51 83 61 75 64 C73 71 64 74 58 70 C55 74 45 74 42 70 '
      + 'C36 74 27 71 25 64 C17 61 16 51 22 46 C20 38 26 31 35 31 C36 25 42 20 50 20 Z',
    regel: 'nonzero',
  },
  aehre: { d: aehre(), regel: 'nonzero' },
  rose: { d: rose(), regel: 'nonzero' },
  lilie: {
    d: 'M50 18 C59 28 61 41 54 54 V60 H65 C63 51 68 42 77 41 C86 40 90 51 83 58 C85 51 81 46 76 48 C70 51 72 59 70 65 H57 V70 '
      + 'H64 V76 H57 C57 83 61 88 66 91 H34 C39 88 43 83 43 76 H36 V70 H43 V65 H30 C28 59 30 51 24 48 C19 46 15 51 17 58 '
      + 'C10 51 14 40 23 41 C32 42 37 51 35 60 H46 V54 C39 41 41 28 50 18 Z',
    regel: 'nonzero',
  },
  kleeblatt: { d: kleeblatt(), regel: 'nonzero' },
  hufeisen: {
    d: 'M27 26 H41 C41 50 42 74 50 74 C58 74 59 50 59 26 H73 C73 62 67 90 50 90 C33 90 27 62 27 26 Z '
      + `${kreis(34, 38, 2.2)} ${kreis(35, 56, 2.2)} ${kreis(66, 38, 2.2)} ${kreis(65, 56, 2.2)} ${kreis(41, 76, 2.2)} ${kreis(59, 76, 2.2)}`,
    regel: 'evenodd',
  },
  schluessel: {
    d: `${kreis(50, 32, 13)} ${kreis(50, 32, 6)} M46 45 H54 V92 H46 Z M54 74 H66 V80 H54 Z M54 84 H64 V90 H54 Z`,
    regel: 'evenodd',
  },
  turm: {
    d: 'M32 92 V44 H27 V28 H36 V35 H44 V28 H56 V35 H64 V28 H73 V44 H68 V92 Z M43 92 V76 C43 67 57 67 57 76 V92 Z M47 50 H53 V60 H47 Z',
    regel: 'evenodd',
  },
  schwert: {
    d: 'M45.5 76 V30 L50 18 L54.5 30 V76 Z M32 76 H68 V82 H32 Z M46.5 82 H53.5 V92 H46.5 Z '
      + `${kreis(50, 95, 4)} M50 30 V72`,
    regel: 'nonzero',
  },
  rad: { d: rad(), regel: 'evenodd' },
  pokal: {
    d: 'M31 24 H69 C69 45 61 55 55 58 V71 C55 76 63 78 65 86 H35 C37 78 45 76 45 71 V58 C39 55 31 45 31 24 Z '
      + 'M32 29 C19 28 19 49 38 52 L37 47 C26 45 26 34 32 34 Z M68 29 C81 28 81 49 62 52 L63 47 C74 45 74 34 68 34 Z',
    regel: 'nonzero',
  },
  krone: { d: 'M24 76 L20 38 L35 54 L50 30 L65 54 L80 38 L76 76 Z M24 82 H76 V90 H24 Z', regel: 'nonzero' },
  herz: {
    d: 'M50 88 C36 76 22 64 22 46 C22 34 30 28 38 28 C44 28 48 32 50 38 C52 32 56 28 62 28 C70 28 78 34 78 46 C78 64 64 76 50 88 Z',
    regel: 'nonzero',
  },
} as const satisfies Record<WappenSymbol, { readonly d: string; readonly regel: 'nonzero' | 'evenodd' }>;

/** Umriss des Schilds (Ansicht 100 × 120). */
export const SCHILD = 'M6 6 H94 V56 C94 90 70 108 50 116 C30 108 6 90 6 56 Z';

/** Beschreibung für Bildschirmleser, z. B. „Wappen: Drachenei in Gold auf Rot“. */
export function wappenText(w: Wappen): string {
  return `Wappen: ${WAPPEN_SYMBOLE[w.symbol]} in ${WAPPEN_FARBEN[w.figur]} auf ${WAPPEN_FARBEN[w.feld]}`;
}
