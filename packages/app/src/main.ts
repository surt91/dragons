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
import { spiel } from './lib/spiel.svelte.ts';
import { uiUrl } from './raeume/bildquellen.ts';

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

export default mount(App, { target: ziel });
