/**
 * Schnittkante eines scrollenden Fensterkörpers: Läuft der Inhalt unten weiter, endet das Sichtbare über der ersten
 * Zeile (oder dem ersten Bild, Feld), die die gewünschte Unterkante `grenze` kreuzen würde. Ergebnis als
 * Bildschirm-y; Fenster.svelte kürzt den Körper bis dorthin.
 */

/** Einheiten, die nur ganz oder gar nicht zu sehen sein sollen, außer Text (der zählt zeilenweise) */
const GANZE = 'img, canvas, svg, select, input, textarea, button, .drachenbild, .abzeichen, .knopf';

/**
 * Sucht die tiefste Kante bei oder über `start`, die keine Einheit (Textzeile, Bild, Feld) schneidet – über die ganze
 * Breite, im Buch also über beide Seiten zugleich. Gesucht wird unter den Oberkanten der Einheiten, nicht schrittweise,
 * damit versetzte Zeilen zweier Spalten die Kante nicht Zeile um Zeile nach oben treiben.
 */
export function schnittkante(koerper: HTMLElement, start: number, links = -Infinity, rechts = Infinity): number {
  // sehr hohe Einheiten (größer als die halbe Sicht) dürfen angeschnitten bleiben, sonst bliebe kaum etwas stehen
  const zuHoch = koerper.clientHeight / 2;
  // `innen`: Textzeile und kleine Einheit in einer ganzen Einheit (Karte als Knopf) – zählt nur, wenn die ganze Einheit
  // angeschnitten werden darf (zweiter Durchgang unten)
  const einheiten: { oben: number; unten: number; innen: boolean }[] = [];
  const nimm = (r: DOMRect, text = false, innen = false): void => {
    if (r.width < 1 || r.height < 1 || r.height > zuHoch || r.top >= start) return;
    const mitte = (r.left + r.right) / 2;
    if (mitte < links || mitte >= rechts) return;
    // Schriftrechtecke tragen oben und unten Luft (Zeilenabstand der Schrift): ein Achtel darf die Kante streifen
    const luft = text ? Math.max(0, r.height / 8 - 2) : 0;
    einheiten.push({ oben: r.top + luft, unten: r.bottom - luft, innen });
  };
  const besuche = (el: Element, innen = false): void => {
    const r = el.getBoundingClientRect();
    const leer = r.width === 0 && r.height === 0;
    // Teilbäume ganz unterhalb der Grenze überspringen (display: contents hat kein eigenes Rechteck)
    if (!leer && (r.top >= start || r.right <= links || r.left >= rechts)) return;
    if (el.matches(GANZE)) {
      nimm(r, false, innen);
      if (innen) return;
      innen = true;
    }
    for (const kind of el.childNodes) {
      if (kind.nodeType === Node.TEXT_NODE) {
        if (!kind.textContent?.trim()) continue;
        const bereich = document.createRange();
        bereich.selectNodeContents(kind);
        for (const z of bereich.getClientRects()) nimm(z, true, innen);
      } else if (kind instanceof Element) besuche(kind, innen);
    }
  };
  // der Körper selbst endet an der Grenze; geprüft wird sein Inhalt
  for (const kind of koerper.children) besuche(kind);

  const kante = suche(koerper, einheiten.filter((e) => !e.innen), start, links, rechts);
  // Hohe Einheiten zweier Seiten (Karten, Bilder) können sich so überlappen, dass erst weit oben eine gemeinsame freie
  // Kante liegt; dann bliebe ein großer Teil der Sicht leer. Ab einem Viertel der Sicht dürfen sie angeschnitten
  // bleiben – nur Textzeilen und kleine Einheiten (Knöpfe, Abzeichen), auch die in Karten, werden dann noch umgangen.
  if (start - kante <= koerper.clientHeight / 4) return kante;
  const klein = 3 * parseFloat(getComputedStyle(koerper).fontSize || '16');
  return suche(koerper, einheiten.filter((e) => e.unten - e.oben <= klein), start, links, rechts);
}

/** Tiefste freie Kante bei oder über `start` unter diesen Einheiten; eine Überschrift bleibt nicht allein darüber. */
function suche(koerper: HTMLElement, einheiten: readonly { oben: number; unten: number }[], start: number, links: number, rechts: number): number {
  const frei = (y: number): boolean => !einheiten.some((e) => e.oben < y - 1 && e.unten > y + 1);
  const kandidaten = [start, ...einheiten.map((e) => e.oben)].filter((y) => y <= start).sort((a, b) => b - a);
  const tiefsteFreie = (bis: number): number => kandidaten.find((y) => y <= bis && frei(y)) ?? bis;
  let kante = tiefsteFreie(start);
  // eine Überschrift bleibt nicht allein über der Kante stehen: beginnt das Folgende erst darunter, geht sie mit
  for (let runde = 0; runde < 4; runde++) {
    let neu = kante;
    for (const h of koerper.querySelectorAll('h2, h3, h4')) {
      const r = h.getBoundingClientRect();
      const mitte = (r.left + r.right) / 2;
      if (r.height < 1 || mitte < links || mitte >= rechts || r.bottom > kante || r.top >= kante) continue;
      const folgt = h.nextElementSibling?.getBoundingClientRect();
      if (!folgt || folgt.top >= kante - 1) neu = Math.min(neu, r.top);
    }
    if (neu >= kante) break;
    kante = tiefsteFreie(neu);
  }
  return kante;
}

/** Zustand eines beobachteten Scrollbereichs (Fensterkörper oder einzeln scrollende Buchseite) */
export interface Schnittzustand {
  /** der Inhalt ist höher als der Bereich: Hinweis „weiter unten“ steht darunter */
  readonly ueberlauf: boolean;
  /** so viele Pixel endet der Bereich früher, damit keine Zeile halb zu sehen ist (als margin-bottom setzen) */
  readonly rest: number;
  readonly mehrOben: boolean;
  readonly mehrUnten: boolean;
}

/** Höhe des Hinweises „weiter unten ▾“ (in spiel.css: .mehr-hinweis, 1.5rem) */
function hinweisHoehe(): number {
  return 1.5 * parseFloat(getComputedStyle(document.documentElement).fontSize);
}

/**
 * Beobachtet einen Scrollbereich: Läuft sein Inhalt unten weiter, soll er über der ersten Zeile enden, die sonst halb
 * angeschnitten wäre (`rest`), und darunter der Hinweis stehen. Beim Scrollen bleibt die Höhe stehen, damit nichts
 * springt; neu gemessen wird bei Größenänderungen, neuen Inhalten, nachgeladenen Bildern und Schriften.
 */
export function schnittBeobachten(k: HTMLElement, melde: (z: Schnittzustand) => void): () => void {
  let z: Schnittzustand = { ueberlauf: false, rest: 0, mehrOben: false, mehrUnten: false };
  let geplant = 0;
  let neuSchneiden = false;
  const messen = (schneiden = true): void => {
    neuSchneiden ||= schneiden;
    if (geplant) return;
    geplant = requestAnimationFrame(() => {
      geplant = 0;
      let { ueberlauf, rest } = z;
      if (neuSchneiden) {
        neuSchneiden = false;
        // Höhe, die der Bereich ohne Schnitt und ohne Hinweis hätte
        const voll = k.clientHeight + rest + (ueberlauf ? hinweisHoehe() : 0);
        ueberlauf = k.scrollHeight > voll + 2;
        rest = 0;
        if (ueberlauf) {
          const grenze = k.getBoundingClientRect().top + k.clientTop + voll - hinweisHoehe();
          rest = Math.max(0, Math.round(grenze - schnittkante(k, grenze)));
        }
      }
      z = { ueberlauf, rest, mehrOben: k.scrollTop > 2, mehrUnten: k.scrollTop + k.clientHeight < k.scrollHeight - 2 };
      melde(z);
    });
  };
  messen();
  const beob = new ResizeObserver(() => messen());
  beob.observe(k);
  for (const kind of k.children) beob.observe(kind);
  const mut = new MutationObserver(() => messen());
  mut.observe(k, { childList: true, subtree: true });
  const geladen = (): void => messen();
  const gescrollt = (): void => messen(false);
  k.addEventListener('load', geladen, true);
  k.addEventListener('scroll', gescrollt, { passive: true });
  void document.fonts?.ready.then(geladen);
  return () => {
    cancelAnimationFrame(geplant);
    beob.disconnect();
    mut.disconnect();
    k.removeEventListener('load', geladen, true);
    k.removeEventListener('scroll', gescrollt);
  };
}
