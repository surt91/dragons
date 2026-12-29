/**
 * Bilderfolgen der Gegner im Feldrennen: Sieben Papierfiguren in jedem Bild neu zusammenzusetzen überfordert Smartphones.
 * Darum entsteht der Flügelschlag (am Boden der Gang) je Gestalt einmal als Folge fertiger Bilder und wird danach nur
 * noch abgespielt. Gemalt wird, während die Anleitung zu sehen ist, der Rest im Countdown und nebenher im Rennen; solange
 * ein Bild fehlt, steht das nächstliegende dafür.
 * Lage und Neigung stimmen immer: Sie gelten beim Setzen, nicht beim Malen.
 *
 * Alle Bilder einer Gestalt liegen auf einem Bogen: Chrome gibt auf Android jeder Leinwand dieser Größe einen eigenen
 * Grafikpuffer; mit gut hundert davon fror die Seite ein (Pixel 7 Pro, 2026-12-29).
 */
import { FLUG_UHR_START, type FlugAnimation, type FlugUhr, flugUhrStellen } from './flug.ts';

/** Bewegung einer Gestalt als Folge. */
export interface Bilderfolge {
  /** Gleiche Gestalt, gleiche Bilder: Gegner mit demselben Schlüssel teilen sich eine Folge. */
  readonly gestalt: object;
  /** Zyklen (Flügelschläge, Schritte), nach denen sich die Bewegung wiederholt. */
  readonly zyklen: number;
  readonly bilderJeZyklus: number;
  /** Malt die Stellung nach so vielen Zyklen in den Rahmen des Sprites. */
  male(ctx: CanvasRenderingContext2D, zyklus: number): void;
  /** Malt die Gleitstellung; `null`: gleitet nicht. */
  readonly maleGleiten: ((ctx: CanvasRenderingContext2D) => void) | null;
}

/** Ein Gegner: `wer` hält seine Uhr, die Maße sind die des Rahmens (Einheiten der Rennfläche). */
export interface Gegnerfigur {
  readonly wer: object;
  readonly folge: Bilderfolge;
  readonly breite: number;
  readonly hoehe: number;
}

/** Neue Bilder je Bild des Browsers, solange nur die Anleitung zu sehen ist. */
const VORAB_JE_BILD = 2;
/** Feinste Auflösung der Bilder (Pixel je Einheit): begrenzt den Speicher auf großen, dichten Bildschirmen. */
const MASSSTAB_HOECHSTENS = 2.5;
/** Wird die Rennfläche um mehr als diesen Faktor feiner, als die Bilder sind (Fenster vergrößert), entstehen sie neu. */
const MASSSTAB_SPIEL = 1.25;

/** Stelle der Folge zu einer Uhr. */
export function folgeStelle(uhr: FlugUhr, folge: Pick<Bilderfolge, 'zyklen' | 'bilderJeZyklus'>): number {
  const anzahl = folge.zyklen * folge.bilderJeZyklus;
  const stelle = Math.floor((uhr.runden + uhr.phase) * folge.bilderJeZyklus + 1e-6);
  return ((stelle % anzahl) + anzahl) % anzahl;
}

/** Reihenfolge des Malens, vom Groben ins Feine: Nach jedem Schritt sind die fertigen Bilder etwa gleich verteilt. */
export function malReihenfolge(anzahl: number): number[] {
  const reihe: number[] = [];
  let schritt = 1;
  while (schritt < anzahl) schritt *= 2;
  for (; schritt >= 1; schritt /= 2) {
    for (let i = 0; i < anzahl; i += schritt) if (!reihe.includes(i)) reihe.push(i);
  }
  return reihe;
}

/** Das fertige Bild, das der gewünschten Stelle im Kreis am nächsten liegt; `null`, wenn es noch keins gibt. */
export function naechstesBild(fertig: readonly boolean[], stelle: number): number | null {
  const n = fertig.length;
  for (let d = 0; d <= n / 2; d++) {
    for (const i of [(stelle - d + n) % n, (stelle + d) % n]) if (fertig[i]) return i;
  }
  return null;
}

/** Bogen einer Gestalt: Felder gleicher Größe, zuerst die Folge, danach gegebenenfalls die Gleitstellung. */
interface Bogen {
  readonly figur: Gegnerfigur;
  readonly leinwand: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  readonly spalten: number;
  /** Größe eines Felds in Pixeln. */
  readonly feldB: number;
  readonly feldH: number;
  /** Welche Bilder der Folge schon da sind; die Gleitstellung zählt gesondert. */
  readonly fertig: boolean[];
  gleiten: boolean;
  /** Noch zu malende Felder, das Nächste zuerst. */
  readonly offen: number[];
}

function neuerBogen(figur: Gegnerfigur, massstab: number): Bogen {
  const { zyklen, bilderJeZyklus, maleGleiten } = figur.folge, anzahl = zyklen * bilderJeZyklus;
  const felder = anzahl + (maleGleiten ? 1 : 0), spalten = Math.ceil(Math.sqrt(felder));
  const feldB = Math.max(1, Math.round(figur.breite * massstab)), feldH = Math.max(1, Math.round(figur.hoehe * massstab));
  const leinwand = document.createElement('canvas');
  leinwand.width = spalten * feldB;
  leinwand.height = Math.ceil(felder / spalten) * feldH;
  const ctx = leinwand.getContext('2d');
  if (!ctx) throw new Error('Keine Leinwand für die Gegner im Feldrennen');
  const reihe = malReihenfolge(anzahl);
  // Die Gleitstellung kommt nach dem groben Durchgang: bis dahin steht ein Bild des Schlags für sie
  const offen = maleGleiten ? [...reihe.slice(0, 4), anzahl, ...reihe.slice(4)] : reihe;
  return { figur, leinwand, ctx, spalten, feldB, feldH, fertig: reihe.map(() => false), gleiten: false, offen };
}

/** Linke obere Ecke eines Felds in Pixeln. */
const feldEcke = (b: Bogen, feld: number): readonly [number, number] => [(feld % b.spalten) * b.feldB, Math.floor(feld / b.spalten) * b.feldH];

function maleNaechstes(b: Bogen): void {
  const feld = b.offen.shift();
  if (feld === undefined) return;
  const { ctx, figur: { folge, breite, hoehe } } = b, [x, y] = feldEcke(b, feld);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, b.feldB, b.feldH);
  ctx.clip();
  ctx.translate(x, y);
  ctx.scale(b.feldB / breite, b.feldH / hoehe);
  if (feld < b.fertig.length) {
    folge.male(ctx, feld / folge.bilderJeZyklus);
    b.fertig[feld] = true;
  } else {
    folge.maleGleiten?.(ctx);
    b.gleiten = true;
  }
  ctx.restore();
}

export class Gegnerbilder {
  private readonly boegen = new Map<object, Bogen>();
  private readonly uhren = new WeakMap<object, FlugUhr>();
  private massstab = 0;
  private vorabBild = 0;

  /**
   * Malt schon vor dem Spiel, bis alles fertig ist oder das Spiel mit `male` übernimmt. `massstab`: höchstens zu
   * erwartende Auflösung; ist die Rennfläche dann gröber, passen die Bilder trotzdem.
   */
  vorab(figuren: readonly Gegnerfigur[], massstab: number): void {
    cancelAnimationFrame(this.vorabBild);
    const weiter = (): void => {
      this.ergaenze(figuren, massstab, VORAB_JE_BILD);
      if (!this.fertig) this.vorabBild = requestAnimationFrame(weiter);
    };
    this.vorabBild = requestAnimationFrame(weiter);
  }

  /**
   * Einmal je Bild vor dem Setzen. Jede Gestalt bekommt sofort ihr erstes Bild; darüber hinaus entstehen höchstens
   * `hoechstens` weitere, zuerst für die Gestalt, der am meisten fehlt. `massstab`: Pixel je Einheit der Rennfläche.
   */
  male(figuren: readonly Gegnerfigur[], massstab: number, hoechstens: number): void {
    cancelAnimationFrame(this.vorabBild);
    this.ergaenze(figuren, massstab, hoechstens);
  }

  private ergaenze(figuren: readonly Gegnerfigur[], massstab: number, hoechstens: number): void {
    const ziel = Math.min(MASSSTAB_HOECHSTENS, massstab);
    if (ziel > this.massstab * MASSSTAB_SPIEL) {
      this.verwerfe();
      this.massstab = ziel;
    }
    for (const figur of figuren) {
      if (this.boegen.has(figur.folge.gestalt)) continue;
      const bogen = neuerBogen(figur, this.massstab);
      this.boegen.set(figur.folge.gestalt, bogen);
      maleNaechstes(bogen);
    }
    for (let i = 0; i < hoechstens; i++) {
      const bogen = [...this.boegen.values()].reduce<Bogen | null>((a, b) => (b.offen.length > (a?.offen.length ?? 0) ? b : a), null);
      if (!bogen) return;
      maleNaechstes(bogen);
    }
  }

  /** Setzt das Bild eines Gegners zu seiner Flugphase in den Rahmen (0, 0)–(breite, hoehe) des Kontexts. */
  setze(ctx: CanvasRenderingContext2D, { wer, folge, breite, hoehe }: Gegnerfigur, flug: FlugAnimation): void {
    const uhr = flugUhrStellen(this.uhren.get(wer) ?? FLUG_UHR_START, flug.phase);
    this.uhren.set(wer, uhr);
    const bogen = this.boegen.get(folge.gestalt);
    if (!bogen) return;
    const feld = flug.gleiten && bogen.gleiten ? bogen.fertig.length : naechstesBild(bogen.fertig, folgeStelle(uhr, folge));
    if (feld === null) return;
    const [x, y] = feldEcke(bogen, feld);
    ctx.drawImage(bogen.leinwand, x, y, bogen.feldB, bogen.feldH, 0, 0, breite, hoehe);
  }

  /** Ist alles gemalt? (Auch ohne Gegner.) */
  get fertig(): boolean {
    return [...this.boegen.values()].every((v) => v.offen.length === 0);
  }

  /** Leinwände sofort freigeben, statt auf die Speicherbereinigung zu warten. */
  leeren(): void {
    cancelAnimationFrame(this.vorabBild);
    this.verwerfe();
  }

  private verwerfe(): void {
    for (const { leinwand } of this.boegen.values()) leinwand.width = leinwand.height = 0;
    this.boegen.clear();
  }
}
