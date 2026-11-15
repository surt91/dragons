/**
 * Kontrast der Oberfläche nach WCAG 2.x (übernommen aus dem früheren `werkzeuge/kontrast.py`).
 *
 * Je sichtbarer Textzeile: berechnete Schriftfarbe (Deckkraft der Vorfahren eingerechnet) gegen das 10. Perzentil der
 * Helligkeit des Grundes unter der Zeile (bei heller Schrift das 90.), also gegen die ungünstigsten Stellen des Papiers.
 * Der Grund kommt aus einem zweiten Bildschirmfoto mit unsichtbarer Schrift; Striche in Schriftfarbe im Kasten der Zeile
 * (Rand eines Stempels, Kreis des Info-Zeichens) zählen nicht zum Grund. Einzelne Symbole (✉, ⚑, ×) und das
 * Info-Zeichen (Kreis mit „i“ in roter Tinte) sind kein Text. Grenze: 4,5 : 1 für nicht gesperrte Bedienelemente.
 *
 * `kontrastInDerSeite` läuft im Browser (Bild über eine Leinwand dekodiert) und ist darum in sich geschlossen.
 */

/** Textzeile aus der Messung (`messen.ts`). */
export type Textzeile = { text: string; x: number; y: number; b: number; h: number; farbe: string; alpha: number; groesse: number; gesperrt: boolean; el: string };
export type Kontrastzeile = { text: string; pfad: string; farbe: string; px: number; gesperrt: boolean; kontrast: number };

export const KONTRAST_GRENZE = 4.5;

export async function kontrastInDerSeite({ bild, texte }: { bild: string; texte: Textzeile[] }): Promise<Kontrastzeile[]> {
  const img = new Image();
  img.src = bild;
  await img.decode();
  const leinwand = document.createElement('canvas');
  leinwand.width = img.naturalWidth;
  leinwand.height = img.naturalHeight;
  const ctx = leinwand.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0);
  const B = leinwand.width;
  const H = leinwand.height;
  const daten = ctx.getImageData(0, 0, B, H).data;

  const kanal = (c: number): number => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const leuchtdichte = (r: number, g: number, b: number): number => kanal(r) * 0.2126 + kanal(g) * 0.7152 + kanal(b) * 0.0722;
  /** Perzentil wie numpy (linear zwischen den Nachbarn). */
  const perzentil = (werte: number[], p: number): number => {
    const s = [...werte].sort((a, b) => a - b);
    const i = (p / 100) * (s.length - 1);
    const u = Math.floor(i);
    const o = Math.min(s.length - 1, u + 1);
    return s[u]! + (s[o]! - s[u]!) * (i - u);
  };
  const ergebnis: Kontrastzeile[] = [];
  for (const t of texte) {
    const zeichen = [...t.text];
    // einzelne Zeichen ohne Buchstaben (✉, ⚑, ◄, ×) sind Symbole: Nicht-Text-Kontrast, hier nicht gezählt
    if ((zeichen.length === 1 && !/[\p{L}\p{N}]/u.test(t.text)) || t.el.includes('info-zeichen')) continue;
    const x0 = Math.max(0, Math.trunc(t.x) + 1);
    const y0 = Math.max(0, Math.trunc(t.y) + 1);
    const x1 = Math.min(B, Math.trunc(t.x + t.b) - 1);
    const y1 = Math.min(H, Math.trunc(t.y + t.h) - 1);
    if (x1 - x0 < 2 || y1 - y0 < 3) continue;
    const zahlen = (t.farbe.match(/[\d.]+/g) ?? []).map(Number);
    const rgb = [zahlen[0] ?? 0, zahlen[1] ?? 0, zahlen[2] ?? 0];
    let a = zahlen.length > 3 ? zahlen[3]! : 1;
    let px: [number, number, number][] = [];
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const i = (y * B + x) * 4;
        px.push([daten[i]!, daten[i + 1]!, daten[i + 2]!]);
      }
    }
    // Striche in Schriftfarbe im Kasten (Stempelrand, Kreis um ein Zeichen) sind kein Grund
    const grund = px.filter((p) => Math.abs(p[0] - rgb[0]!) + Math.abs(p[1] - rgb[1]!) + Math.abs(p[2] - rgb[2]!) > 90);
    if (grund.length >= 0.5 * px.length) px = grund;
    const lg = px.map((p) => leuchtdichte(p[0], p[1], p[2]));
    a *= t.alpha;
    const median = [0, 1, 2].map((k) => perzentil(px.map((p) => p[k]!), 50));
    const wirksam = rgb.map((c, k) => c * a + median[k]! * (1 - a));
    const lt = leuchtdichte(wirksam[0]!, wirksam[1]!, wirksam[2]!);
    const dunkel = lt < perzentil(lg, 50);
    const lb = perzentil(lg, dunkel ? 10 : 90);
    const [hell, dk] = dunkel ? [lb, lt] : [lt, lb];
    const hex = '#' + rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('');
    ergebnis.push({ text: t.text, pfad: t.el, farbe: hex, px: t.groesse, gesperrt: t.gesperrt, kontrast: Math.round(((hell + 0.05) / (dk + 0.05)) * 100) / 100 });
  }
  return ergebnis;
}
