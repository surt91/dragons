/**
 * Notfallanzeige: Scheitert der Start der App (z. B. an einem Spielstand, den diese Version nicht
 * verarbeiten kann), erscheint statt einer leeren Seite eine Meldung mit dem Fehler und Auswegen.
 * Bewusst ohne Svelte, damit sie auch dann funktioniert, wenn die Oberfläche nicht aufgebaut werden kann.
 */

const SPIELSTAND = 'drachengestuet.spielstand.v1';
const SICHERUNG = 'drachengestuet.spielstand.notfall-sicherung';

let angezeigt = false;

function fehlerText(fehler: unknown): string {
  if (fehler instanceof Error) return `${fehler.name}: ${fehler.message}\n\n${fehler.stack ?? ''}`.trim();
  return String(fehler);
}

/** Zeigt die Notfallanzeige (höchstens einmal). */
export function zeigeNotfall(fehler: unknown): void {
  console.error('Start der App gescheitert:', fehler);
  if (angezeigt) return;
  angezeigt = true;
  // Der Ladebildschirm (lib/vorladen/) läge sonst darüber
  document.getElementById('ladebildschirm')?.remove();

  const kasten = document.createElement('section');
  kasten.setAttribute('role', 'alert');
  kasten.style.cssText =
    'position:fixed;inset:5vh 10vw auto;max-height:90vh;overflow:auto;z-index:99999;padding:1.5rem 2rem;' +
    'background:#f6ecd4;color:#2b1d10;border:3px solid #7a5a2a;border-radius:6px;box-shadow:0 8px 40px #0008;' +
    'font:16px/1.5 system-ui,sans-serif';
  const titel = document.createElement('h1');
  titel.textContent = 'Das Gestüt ließ sich nicht öffnen';
  titel.style.cssText = 'margin:0 0 .5rem;font-size:1.4rem';
  const erklaerung = document.createElement('p');
  erklaerung.textContent =
    'Beim Start ist ein Fehler aufgetreten. Häufig liegt es an einem Spielstand aus einer älteren Entwicklungsversion. ' +
    'Du kannst neu laden, den Spielstand herunterladen oder ihn beiseitelegen und neu beginnen.';
  const details = document.createElement('pre');
  details.textContent = fehlerText(fehler);
  details.style.cssText =
    'white-space:pre-wrap;font:12px/1.4 ui-monospace,monospace;background:#fffaf0;padding:.75rem;border:1px solid #cdb68a;max-height:40vh;overflow:auto';

  const knoepfe = document.createElement('div');
  knoepfe.style.cssText = 'display:flex;gap:.75rem;flex-wrap:wrap;margin-top:1rem';
  const knopf = (text: string, aktion: () => void): HTMLButtonElement => {
    const k = document.createElement('button');
    k.type = 'button';
    k.textContent = text;
    k.style.cssText = 'font:inherit;padding:.4rem .9rem;border:2px solid #7a5a2a;border-radius:4px;background:#fffaf0;cursor:pointer';
    k.addEventListener('click', aktion);
    return k;
  };
  knoepfe.append(
    knopf('Neu laden', () => location.reload()),
    knopf('Spielstand herunterladen', () => {
      const roh = localStorage.getItem(SPIELSTAND);
      if (!roh) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([roh], { type: 'application/json' }));
      a.download = 'drachengestuet-spielstand.json';
      a.click();
    }),
    knopf('Spielstand beiseitelegen und neu beginnen', () => {
      const roh = localStorage.getItem(SPIELSTAND);
      if (roh) localStorage.setItem(SICHERUNG, roh);
      localStorage.removeItem(SPIELSTAND);
      location.reload();
    }),
  );
  kasten.append(titel, erklaerung, details, knoepfe);
  document.body.append(kasten);
}

/**
 * Fängt Fehler, die während des Starts auftreten – auch solche aus Effekten direkt nach dem Einhängen.
 * Liefert eine Funktion, die die Überwachung beendet, sobald die App sichtbar steht.
 */
export function ueberwacheStart(): () => void {
  const beiFehler = (e: ErrorEvent): void => zeigeNotfall(e.error ?? e.message);
  const beiAblehnung = (e: PromiseRejectionEvent): void => zeigeNotfall(e.reason);
  window.addEventListener('error', beiFehler);
  window.addEventListener('unhandledrejection', beiAblehnung);
  return () => {
    window.removeEventListener('error', beiFehler);
    window.removeEventListener('unhandledrejection', beiAblehnung);
  };
}
