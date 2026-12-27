/**
 * Unterkante eines scrollenden Bereichs (Fensterkörper, Buchseite): Läuft der Inhalt unten weiter, ist an der Kante nie
 * eine Zeile hart durchgeschnitten, und es bleibt höchstens eine Zeilenhöhe leer. Je Spalte gilt:
 *
 * - Liegt höchstens eine Zeilenhöhe unter dem letzten ganzen Inhalt, verdeckt Papier den Anfang des nächsten: Die Spalte
 *   endet über einer ganzen Zeile.
 * - Bliebe mehr leer (hohe Karte, Bild, Knopf, versetzte Zeilen), wird der Inhalt angeschnitten und blendet nach unten
 *   ins Papier aus (Verlauf).
 *
 * Beides liegt als Abdeckung über dem Bereich (`Schnittrand.svelte`) und wird beim Scrollen nachgeführt; der Bildlauf
 * selbst bleibt, wie der Spieler ihn lässt. Spalten (`Schnittart`): eine über die ganze Breite, die zwei Seiten eines
 * Buchs oder die mit `data-schnittspalte` markierten (etwa die Plakate am Anschlagbrett).
 */

/** Was außer Text (zeilenweise) nicht hart durchgeschnitten sein soll */
const GANZE = 'img, canvas, svg, select, input, textarea, button, .drachenbild, .abzeichen, .knopf';

/** Abdeckung am unteren Ende einer Spalte: Lage in Pixeln, waagrecht ab der Innenkante des Elternteils */
interface Deckel {
  readonly links: number;
  /** Abstand von der Unterkante des Bereichs (waagrechte Bildlaufleiste) */
  readonly unten: number;
  readonly breite: number;
  /** Papier dieser Höhe (0: die Kante ist frei) oder ein Verlauf (seine Höhe steht im Stil) */
  readonly hoehe: number | 'verlauf';
}

/** Zustand eines beobachteten Scrollbereichs */
export interface Schnittzustand {
  /** der Inhalt ist höher als der Bereich: Hinweis „weiter unten“ steht darunter */
  readonly ueberlauf: boolean;
  /** je Spalte (leer, solange unten nichts folgt) */
  readonly abdeckung: readonly Deckel[];
  readonly mehrOben: boolean;
  readonly mehrUnten: boolean;
}

/** Welche Spalten für sich enden: eine über die ganze Breite, zwei Buchseiten oder markierte Spalten (s. oben) */
export type Schnittart = 'spalte' | 'buch' | 'spalten';

/** Anfangszustand, bevor gemessen ist */
export const SCHNITT_LEER: Schnittzustand = { ueberlauf: false, abdeckung: [], mehrOben: false, mehrUnten: false };

/** Höhe des Hinweises „weiter unten ▾“ (in spiel.css: .mehr-hinweis, 1.5rem) */
function hinweisHoehe(): number {
  return 1.5 * parseFloat(getComputedStyle(document.documentElement).fontSize);
}

/** Zeilenhöhe des Bereichs: So viel darf unten höchstens leer bleiben */
function zeilenhoehe(k: HTMLElement): number {
  const s = getComputedStyle(k);
  return parseFloat(s.lineHeight) || 1.4 * parseFloat(s.fontSize);
}

/** Wie eine Spalte (Bildschirm-x von `links` bis `rechts`) an der Unterkante `grenze` der Sicht endet */
function spaltenende(k: HTMLElement, grenze: number, links: number, rechts: number): Deckel['hoehe'] {
  // nur was in die letzte Zeilenhöhe reicht, entscheidet
  const ab = grenze - zeilenhoehe(k);
  const einheiten: { oben: number; unten: number }[] = [];
  const nimm = (r: DOMRect, text: boolean): void => {
    if (r.width < 1 || r.height < 1 || r.top >= grenze || r.bottom <= ab) return;
    const mitte = (r.left + r.right) / 2;
    if (mitte < links || mitte >= rechts) return;
    // Schriftrechtecke tragen oben und unten Luft (Zeilenabstand der Schrift): ein Achtel darf die Kante streifen
    const luft = text ? Math.max(0, r.height / 8 - 2) : 0;
    einheiten.push({ oben: r.top + luft, unten: r.bottom - luft });
  };
  const besuche = (el: Element): void => {
    if (el.matches('.unsichtbar')) return;
    const r = el.getBoundingClientRect();
    // display: contents hat kein eigenes Rechteck
    const leer = r.width === 0 && r.height === 0;
    if (!leer && (r.top >= grenze || r.bottom <= ab || r.right <= links || r.left >= rechts)) return;
    if (el.matches(GANZE)) nimm(r, false);
    for (const kind of el.childNodes) {
      if (kind instanceof Element) besuche(kind);
      else if (kind.nodeType === Node.TEXT_NODE && kind.textContent?.trim()) {
        const bereich = document.createRange();
        bereich.selectNodeContents(kind);
        for (const z of bereich.getClientRects()) nimm(z, true);
      }
    }
  };
  for (const kind of k.children) besuche(kind);

  const frei = (y: number): boolean => !einheiten.some((e) => e.oben < y - 0.5 && e.unten > y + 0.5);
  if (frei(grenze)) return 0;
  const kante = Math.max(...einheiten.map((e) => e.oben).filter(frei));
  // Bleibt darüber ganzer Inhalt in der letzten Zeilenhöhe stehen, ist die Leere klein genug
  return einheiten.some((e) => e.unten <= kante + 0.5) ? grenze - kante : 'verlauf';
}

/**
 * Waagrechte Grenzen der Spalten (Bildschirm-x, von links nach rechts, erste und letzte an den Kanten des Bereichs): im
 * Buch die Mitte, sonst die Mitte zwischen benachbarten markierten Spalten. Spalten, die sich waagrecht überdecken
 * (umgebrochenes Raster, schmales Fenster), werden eine – dort gibt es keine eigenen Kanten nebeneinander.
 */
function spaltenGrenzen(k: HTMLElement, art: Schnittart, links: number, rechts: number): number[] {
  switch (art) {
    case 'spalte': return [links, rechts];
    case 'buch': return [links, (links + rechts) / 2, rechts];
    case 'spalten': break;
    default: return art satisfies never;
  }
  const spalten: { l: number; r: number }[] = [];
  const rechtecke = [...k.querySelectorAll('[data-schnittspalte]')].map((el) => el.getBoundingClientRect()).filter((r) => r.width >= 1);
  for (const r of rechtecke.sort((a, b) => a.left - b.left)) {
    const letzte = spalten.at(-1);
    if (letzte && r.left < letzte.r) letzte.r = Math.max(letzte.r, r.right);
    else spalten.push({ l: r.left, r: r.right });
  }
  return [links, ...spalten.slice(1).map((sp, i) => (spalten[i]!.r + sp.l) / 2), rechts];
}

/** Abdeckung je Spalte an der Unterkante der Sicht */
function abdeckungMessen(k: HTMLElement, art: Schnittart): Deckel[] {
  const r = k.getBoundingClientRect();
  const links = r.left + k.clientLeft;
  const grenze = r.top + k.clientTop + k.clientHeight;
  const grenzen = spaltenGrenzen(k, art, links, links + k.clientWidth);
  const eltern = r.left - parseFloat(getComputedStyle(k).marginLeft);
  return grenzen.slice(1).map((bis, i) => {
    const von = grenzen[i]!;
    return { links: von - eltern, unten: k.offsetHeight - k.clientHeight, breite: bis - von, hoehe: spaltenende(k, grenze, von, bis) };
  });
}

/**
 * Beobachtet einen Scrollbereich und meldet, ob er weiterläuft und wie seine Spalten unten enden. Neu gemessen wird beim
 * Scrollen, bei Größenänderungen, neuen Inhalten, nachgeladenen Bildern und Schriften.
 */
export function schnittBeobachten(k: HTMLElement, melde: (z: Schnittzustand) => void, art: Schnittart = 'spalte'): () => void {
  let ueberlauf = false;
  let geplant = 0;
  const messen = (): void => {
    if (geplant) return;
    geplant = requestAnimationFrame(() => {
      geplant = 0;
      // gegen die Höhe, die der Bereich ohne den Hinweis hätte
      ueberlauf = k.scrollHeight > k.clientHeight + (ueberlauf ? hinweisHoehe() : 0) + 2;
      const mehrUnten = k.scrollTop + k.clientHeight < k.scrollHeight - 2;
      melde({ ueberlauf, abdeckung: mehrUnten ? abdeckungMessen(k, art) : [], mehrOben: k.scrollTop > 2, mehrUnten });
    });
  };
  messen();
  const beob = new ResizeObserver(messen);
  beob.observe(k);
  for (const kind of k.children) beob.observe(kind);
  const mut = new MutationObserver(messen);
  mut.observe(k, { childList: true, subtree: true });
  k.addEventListener('load', messen, true);
  k.addEventListener('scroll', messen, { passive: true });
  void document.fonts?.ready.then(messen);
  return () => {
    cancelAnimationFrame(geplant);
    beob.disconnect();
    mut.disconnect();
    k.removeEventListener('load', messen, true);
    k.removeEventListener('scroll', messen);
  };
}
