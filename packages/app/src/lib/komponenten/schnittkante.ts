/**
 * Schnittkante eines scrollenden Fensterkörpers: Läuft der Inhalt unten weiter, endet das Sichtbare über der ersten
 * Zeile (oder dem ersten Bild, Feld), die die gewünschte Unterkante `grenze` kreuzen würde. Ergebnis als
 * Bildschirm-y; Fenster.svelte kürzt den Körper bis dorthin.
 */

/** Einheiten, die nur ganz oder gar nicht zu sehen sein sollen, außer Text (der zählt zeilenweise) */
const GANZE = 'img, canvas, svg, select, input, textarea, button, .drachenbild, .abzeichen, .knopf';

/**
 * Rückt die Kante über eine Einheit hinauf, wird erneut geprüft, bis keine Einheit sie mehr kreuzt (über die ganze
 * Breite, im Buch also über beide Seiten). `links`/`rechts` grenzen den Bereich auf Bildschirm-x ein.
 */
export function schnittkante(koerper: HTMLElement, start: number, links = -Infinity, rechts = Infinity): number {
  // sehr hohe Einheiten (größer als die halbe Sicht) dürfen angeschnitten bleiben, sonst bliebe kaum etwas stehen
  const zuHoch = koerper.clientHeight / 2;
  let kante = start;

  for (let runde = 0; runde < 12; runde++) {
    const grenze = kante;
    const pruefe = (r: DOMRect): void => {
      if (r.width < 1 || r.height < 1 || r.height > zuHoch) return;
      const mitte = (r.left + r.right) / 2;
      if (mitte < links || mitte >= rechts) return;
      if (r.top < grenze - 1 && r.bottom > grenze + 1) kante = Math.min(kante, r.top);
    };
    const besuche = (el: Element): void => {
      const r = el.getBoundingClientRect();
      const leer = r.width === 0 && r.height === 0;
      // Teilbäume, die die Grenze nicht berühren, überspringen (display: contents hat kein eigenes Rechteck)
      if (!leer && (r.bottom <= grenze || r.top >= grenze || r.right <= links || r.left >= rechts)) return;
      if (el.matches(GANZE)) {
        pruefe(r);
        return;
      }
      for (const kind of el.childNodes) {
        if (kind.nodeType === Node.TEXT_NODE) {
          if (!kind.textContent?.trim()) continue;
          const bereich = document.createRange();
          bereich.selectNodeContents(kind);
          for (const z of bereich.getClientRects()) pruefe(z);
        } else if (kind instanceof Element) besuche(kind);
      }
    };
    // der Körper selbst endet an der Grenze; geprüft wird sein Inhalt
    for (const kind of koerper.children) besuche(kind);
    // eine Überschrift bleibt nicht allein über der Kante stehen: beginnt das Folgende erst darunter, geht sie mit
    for (const h of koerper.querySelectorAll('h2, h3, h4')) {
      const r = h.getBoundingClientRect();
      const mitte = (r.left + r.right) / 2;
      if (r.height < 1 || mitte < links || mitte >= rechts || r.bottom > kante || r.top >= kante) continue;
      const folgt = h.nextElementSibling?.getBoundingClientRect();
      if (!folgt || folgt.top >= kante - 1) kante = Math.min(kante, r.top);
    }
    if (kante >= grenze) break;
  }
  return kante;
}
