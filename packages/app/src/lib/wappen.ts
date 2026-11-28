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
  // Drachenei mit feinen Schuppenbögen
  ei: {
    d: 'M50 20 C67 20 75 49 75 64 C75 81 64 92 50 92 C36 92 25 81 25 64 C25 49 33 20 50 20 Z '
      + 'M34 48 Q42 54 50 48 Q58 54 66 48 M30 62 Q40 69 50 62 Q60 69 70 62 M35 76 Q43 82 50 76 Q57 82 65 76',
    regel: 'nonzero',
  },
  drachenkopf: {
    d: 'M32 92 C30 80 31 68 37 60 L27 57 L38 52 L30 45 L41 44 C40 40 41 37 44 35 L28 17 L52 33 C58 32 64 34 68 38 '
      + 'L84 43 C88 44 89 48 86 50 L68 52 L62 54 L80 59 C83 60 82 63 79 63 L64 63 C60 66 57 70 57 75 C57 81 58 86 60 92 Z '
      + `${kreis(59, 42, 2.6, true)}`,
    regel: 'nonzero',
  },
  // Heraldische Drachenschwinge mit Flügelkralle und gefächerten Membranbögen
  schwinge: {
    d: 'M22 86 C23 64 31 44 45 31 L42 22 L51 28 C61 23 73 21 84 22 C77 32 76 41 81 49 C71 48 64 52 61 60 '
      + 'C68 61 73 65 74 71 C63 70 55 73 50 80 C44 77 36 80 22 86 Z '
      + 'M47 32 C55 41 64 46 76 48 M44 37 C50 49 55 59 60 61 M38 45 C42 57 46 68 49 77',
    regel: 'nonzero',
  },
  // Drachenklaue mit geschupptem Ansatz, drei gespreizten Vorderkrallen und Sporn
  klaue: {
    d: 'M42 18 H58 L57 42 C66 44 74 51 78 62 C79 68 78 75 74 80 C74 71 71 64 65 59 '
      + 'C66 71 62 82 54 92 C54 81 54 72 50 63 C46 72 44 81 40 90 C37 80 37 69 40 59 '
      + 'C34 63 30 69 27 77 C24 66 28 53 38 45 L28 40 L39 36 Z '
      + 'M43 26 H57 M43 34 H57 M41 44 Q50 49 58 44',
    regel: 'nonzero',
  },
  // Drachenschweif in S-Bogen mit Rückenkamm und Pfeilspitze
  schweif: {
    d: 'M24 32 C35 18 56 22 57 38 C58 48 45 54 45 64 C45 73 53 77 62 74 L65 65 L86 77 L64 90 L67 81 '
      + 'C52 88 33 81 33 65 C33 52 46 47 46 39 C46 31 35 29 28 38 Z '
      + 'M36 23 L40 17 L44 23 M48 26 L54 22 L55 29 M34 55 L28 58 L33 63',
    regel: 'nonzero',
  },
  horn: {
    d: 'M30 90 C29 62 43 36 76 20 C64 40 58 62 58 90 Z M33 78 C42 77 50 77 58 78 M36 64 C44 63 52 63 59 64.5 M41 50 C48 49 55 50 62 51',
    regel: 'nonzero',
  },
  // Heraldische Flamme mit drei züngelnden Spitzen und Innenflamme
  flamme: {
    d: 'M50 18 C54 31 63 37 62 50 C67 46 70 40 71 33 C77 45 77 59 72 72 C67 83 59 90 50 90 '
      + 'C41 90 32 83 28 71 C23 58 26 44 34 34 C34 42 37 47 41 50 C40 37 45 27 50 18 Z '
      + 'M50 46 C54 55 60 63 58 74 C56 80 53 84 50 84 C47 84 44 80 42 74 C40 64 46 56 50 46',
    regel: 'nonzero',
  },
  // Sechsstrahliger heraldischer Stern mit Facettenlinien
  stern: {
    d: `${zacken(6, 34, 14, MX, MY)} M50 22 V90 M20.6 39 L79.4 73 M79.4 39 L20.6 73`,
    regel: 'nonzero',
  },
  sonne: { d: `${zacken(12, 33, 22)} ${kreis(MX, MY, 15)}`, regel: 'nonzero' },
  // Kräftige, leicht geneigte Mondsichel mit spitzen Hörnern
  mond: {
    d: 'M64 21 C41 22 25 39 25 58 C25 78 41 93 64 91 C50 85 43 72 43 58 C43 43 50 29 64 21 Z',
    regel: 'nonzero',
  },
  // Dreigipfliges Gebirge mit Gratlinie und Schneefirn
  berg: {
    d: 'M14 88 L33 47 L42 60 L54 25 L68 55 L75 44 L88 88 Z '
      + 'M54 25 L51 54 L46 78 M47 45 L51 41 L54 45 L58 41 L61 45',
    regel: 'nonzero',
  },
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
  // Heraldischer Schlüssel mit Kleeblatt-Reide, Schaftbund und gestuftem Bart
  schluessel: {
    d: 'M43 32 A9 9 0 1 1 57 32 A9 9 0 1 1 54 44 V49 H57 V53 H54 V71 H69 V77 H62 V80 H67 V86 H54 V92 H46 V53 H43 V49 H46 V44 A9 9 0 1 1 43 32 Z '
      + `${kreis(50, 33, 5.2)}`,
    regel: 'evenodd',
  },
  // Burgturm mit Sockel, Konsolen, Zinnen, Bogentor und Schießscharte
  turm: {
    d: 'M28 92 L32 46 H26 V26 H35 V34 H44 V26 H56 V34 H65 V26 H74 V46 H68 L72 92 Z '
      + 'M43 92 V74 C43 65 57 65 57 74 V92 Z M47 50 H53 V60 H47 Z '
      + 'M32 46 H68 M30 84 H43 M57 84 H70',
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
  // Heraldische Krone mit drei Kleeblatt-Zinken, Zwischenperlen und geschmücktem Reif
  krone: {
    d: 'M24 76 L19 42 C24 44 29 50 34 55 L38 45 L42 54 L50 31 L58 54 L62 45 L66 55 C71 50 76 44 81 42 L76 76 Z '
      + 'M24 80 H76 V89 H24 Z '
      + `${kreis(50, 26, 3.4)} ${kreis(19, 38, 3)} ${kreis(81, 38, 3)} ${kreis(38, 41, 2.3)} ${kreis(62, 41, 2.3)} `
      + 'M36 84.5 L40 82 L44 84.5 L40 87 Z M46 84.5 L50 82 L54 84.5 L50 87 Z M56 84.5 L60 82 L64 84.5 L60 87 Z',
    regel: 'nonzero',
  },
  // Heraldisches Herz mit feiner Binnenkontur
  herz: {
    d: 'M50 89 C36 77 22 63 22 45 C22 33 30 26 39 26 C44 26 48 30 50 36 C52 30 56 26 61 26 C70 26 78 33 78 45 C78 63 64 77 50 89 Z '
      + 'M30 46 C30 37 35 33 40 33',
    regel: 'nonzero',
  },
} as const satisfies Record<WappenSymbol, { readonly d: string; readonly regel: 'nonzero' | 'evenodd' }>;

/** Umriss des Schilds (Ansicht 100 × 120). */
export const SCHILD = 'M6 6 H94 V56 C94 90 70 108 50 116 C30 108 6 90 6 56 Z';

/** Beschreibung für Bildschirmleser, z. B. „Wappen: Drachenei in Gold auf Rot“. */
export function wappenText(w: Wappen): string {
  return `Wappen: ${WAPPEN_SYMBOLE[w.symbol]} in ${WAPPEN_FARBEN[w.figur]} auf ${WAPPEN_FARBEN[w.feld]}`;
}
