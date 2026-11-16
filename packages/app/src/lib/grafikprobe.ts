/**
 * Nur Entwicklung und Prüfungen (App-Regel 9, nachgeladen mit `?grafikprobe`): löst den Verlust des WebGL-Kontexts
 * am gemeinsamen Renderer aus und gibt ihn zurück, über die Erweiterung `WEBGL_lose_context`.
 *
 *   await grafikprobe.verlieren()      // wie ein Absturz des GPU-Prozesses
 *   grafikprobe.zurueckgeben()         // der Browser gibt den Kontext zurück
 *
 * Ohne `zurueckgeben` gibt die Darstellung nach ihrer Frist auf (`KONTEXT_FRIST_MS`); die App zeigt dann den
 * Grafikhinweis. Bereit ist die Probe, wenn `data-grafikprobe="bereit"` an <html> steht.
 */
import { KONTEXT_FRIST_MS, standardRenderer } from '@drachen/darstellung';

type Probe = { verlieren(): void; zurueckgeben(): void };

/** Probe des Renderers, dessen Kontext zuletzt verloren ging (nach „Erneut versuchen“ gibt es einen neuen). */
let zuletzt: Probe | null = null;

const grafikprobe = {
  /** Frist der Darstellung bis zum Aufgeben (ms), für Prüfungen mit angehaltener Uhr. */
  frist: KONTEXT_FRIST_MS,
  async verlieren(): Promise<void> {
    const p = (await standardRenderer()).kontextProbe();
    if (!p) throw new Error('WEBGL_lose_context fehlt');
    zuletzt = p;
    p.verlieren();
  },
  zurueckgeben(): void {
    if (!zuletzt) throw new Error('Kein Kontext verloren');
    zuletzt.zurueckgeben();
  },
};

(globalThis as unknown as { grafikprobe: typeof grafikprobe }).grafikprobe = grafikprobe;
document.documentElement.dataset['grafikprobe'] = 'bereit';
