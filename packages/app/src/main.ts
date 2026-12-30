/**
 * Einstieg der Spiel-App.
 */
import './stil/grundlagen.css';
import './stil/bausteine.css';
import './stil/spiel.css';
import './stil/telefon.css';
import './stil/ladebildschirm.css';
import { mount } from 'svelte';
import App from './App.svelte';
import { entwicklerteile } from './lib/entwicklerhilfen.ts';
import { einstellungenVerbinden } from './lib/einstellungen.svelte.ts';
import { atelier } from './lib/atelier.svelte.ts';
import { atelierDeko } from './lib/atelier-deko.svelte.ts';
import { starteMustervorrat } from './lib/mustervorrat.svelte.ts';
import { startePortraetvorrat } from './lib/portraetvorrat.svelte.ts';
import { verbindePortraets } from './lib/portraetspeicher.ts';
import { tutorial } from './lib/tutorial.svelte.ts';
import { starteWertungsvorrat } from './lib/wertungsvorrat.svelte.ts';
import { meldeDienstAn, merkeGeladenes, uebernimmNeueFassung } from './lib/offline/dienst.ts';
import { navigation, pfadZuHashUmleiten } from './lib/navigation.svelte.ts';
import { ueberwacheStart, zeigeNotfall } from './lib/notfall.ts';
import { spiel } from './lib/spiel.svelte.ts';
import { starteBildvorrat } from './lib/vorladen/bildvorrat.svelte.ts';
import { ladeErsteStufe, nachDemStart, vorladeplan } from './lib/vorladen/laden.ts';

// Scheitert der Start, erscheint eine Meldung statt einer leeren Seite (lib/notfall.ts)
const startUeberwachungBeenden = ueberwacheStart();

// Nur Entwicklung und Prüfungen: Verlust des WebGL-Kontexts auslösen (nachgeladen, App-Regel 9)
if (new URLSearchParams(location.search).has('grafikprobe')) void entwicklerteile?.grafikprobe();

async function starte(): Promise<ReturnType<typeof mount> | undefined> {
  try {
    // Wartet eine neue Fassung, lädt die Seite hier neu, bevor sie einen Spielstand anfasst
    await uebernimmNeueFassung();
    merkeGeladenes();
    pfadZuHashUmleiten();
    einstellungenVerbinden();
    await spiel.vorbereiten();
    // Ab hier steht fest, welches Gestüt offen ist
    tutorial.lade();
    void atelierDeko.lade();
    await verbindePortraets();
    spiel.autospeichernVerbinden();
    atelier.verbinde();
    // Schriften, Texturen, erste Szene, Teile und Renderer hinter dem Ladebildschirm; der Rest danach (lib/vorladen/)
    const plan = vorladeplan(spiel.stand, navigation.route);
    await ladeErsteStufe(plan.stufe1);

    const ziel = document.getElementById('app');
    if (!ziel) throw new Error('Element #app fehlt');
    const app = mount(App, { target: ziel });
    // Fehler kurz nach dem Einhängen (Effekte, erste Bilder) gehören noch zum Start
    setTimeout(() => {
      startUeberwachungBeenden();
      if (!ziel.querySelector('.raumbuehne, main')) zeigeNotfall(new Error('Die Oberfläche wurde nicht aufgebaut.'));
    }, 3000);
    // nach Stufe 2 folgt der Bildvorrat dem Spielstand, und der Leerlauf rechnet Schuppenmuster
    // für Zuchtbuch und Paarungsbuch, Porträts des Zuchtbuchs und die Gegnerfelder der Jahreswertung vor
    void nachDemStart(plan.stufe2).then(() => {
      starteBildvorrat();
      starteMustervorrat();
      startePortraetvorrat();
      starteWertungsvorrat();
      void meldeDienstAn();
    });
    return app;
  } catch (fehler) {
    zeigeNotfall(fehler);
    return undefined;
  }
}

export default starte();
