/**
 * Einstieg der Spiel-App.
 */
import './stil/grundlagen.css';
import './stil/bausteine.css';
import './stil/spiel.css';
import { mount } from 'svelte';
import App from './App.svelte';
import { rendererVorladen } from './lib/drachenbilder.ts';
import { einstellungenVerbinden } from './lib/einstellungen.svelte.ts';
import { pfadZuHashUmleiten } from './lib/navigation.svelte.ts';
import { ueberwacheStart, zeigeNotfall } from './lib/notfall.ts';
import { spiel } from './lib/spiel.svelte.ts';
import { uiUrl } from './raeume/bildquellen.ts';

// Scheitert der Start, erscheint eine Meldung statt einer leeren Seite (lib/notfall.ts)
const startUeberwachungBeenden = ueberwacheStart();

function starte(): ReturnType<typeof mount> | undefined {
  try {
    pfadZuHashUmleiten();
    einstellungenVerbinden();
    spiel.autospeichernVerbinden();
    // WebGL-Renderer und gemalte Teile schon laden, während die Oberfläche aufgebaut wird
    rendererVorladen();

    // Texturen für Rahmen, Leiste und Fenster (aus dem Spike, siehe src/raeume/bilder/ui/)
    const wurzel = document.documentElement.style;
    wurzel.setProperty('--holztextur', `url("${uiUrl('holz')}")`);
    wurzel.setProperty('--pergamenttextur', `url("${uiUrl('pergament')}")`);
    wurzel.setProperty('--ecke', `url("${uiUrl('ecke')}")`);

    const ziel = document.getElementById('app');
    if (!ziel) throw new Error('Element #app fehlt');
    const app = mount(App, { target: ziel });
    // Fehler kurz nach dem Einhängen (Effekte, erste Bilder) gehören noch zum Start
    setTimeout(() => {
      startUeberwachungBeenden();
      if (!ziel.querySelector('.raumbuehne, main')) zeigeNotfall(new Error('Die Oberfläche wurde nicht aufgebaut.'));
    }, 3000);
    return app;
  } catch (fehler) {
    zeigeNotfall(fehler);
    return undefined;
  }
}

export default starte();
