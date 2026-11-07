/**
 * Einstieg der Spiel-App.
 */
import './stil/grundlagen.css';
import './stil/bausteine.css';
import { mount } from 'svelte';
import App from './App.svelte';
import { rendererVorladen } from './lib/drachenbilder.ts';
import { einstellungenVerbinden } from './lib/einstellungen.svelte.ts';
import { pfadZuHashUmleiten } from './lib/navigation.svelte.ts';
import { spiel } from './lib/spiel.svelte.ts';

pfadZuHashUmleiten();
einstellungenVerbinden();
spiel.autospeichernVerbinden();
// WebGL-Renderer und gemalte Teile schon laden, während die Oberfläche aufgebaut wird
rendererVorladen();

const ziel = document.getElementById('app');
if (!ziel) throw new Error('Element #app fehlt');

export default mount(App, { target: ziel });
