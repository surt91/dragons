<!--
  Automatische Sicherungen im Menü (lib/sicherungen.ts): laden über dieselbe Vorschau wie eine Datei oder herunterladen.
  Dazu der Rohtext eines Stands, der sich beim Start nicht laden ließ. Ohne Sicherungen steht hier nur, wann es welche gibt.
-->
<script lang="ts">
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { ladeHerunter, pruefeImportText } from '../lib/datei.ts';
  import { offenerPlatz } from '../lib/offener-platz.ts';
  import { type Sicherung, type SicherungsAnlass, ladeSicherungen, sichtbareSicherungen } from '../lib/sicherungen.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import type { GelesenesPaket } from '../lib/spielstand-paket.ts';
  import { datumText } from '../lib/texte.ts';

  interface Props {
    /** Eine Sicherung soll geladen werden: zur Vorschau. */
    onwahl: (vorschau: { paket: GelesenesPaket; dateiname: string }) => void;
  }
  let { onwahl }: Props = $props();

  const ANLASS: Record<SicherungsAnlass, string> = { jahr: 'Jahresbeginn', ersetzt: 'vor dem Ersetzen', umstellung: 'vor einer neuen Spielversion', geloescht: 'gelöschtes Gestüt' };
  const zeit = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const titel = (x: Sicherung): string => `${x.gestuet}, ${datumText(x.woche)}`;

  let liste = $state.raw<readonly Sicherung[]>([]);
  void ladeSicherungen().then((l) => (liste = sichtbareSicherungen(l, offenerPlatz())));
  const beschaedigt = spiel.beschaedigterStand();

  function waehle(x: Sicherung): void {
    const v = pruefeImportText(x.text, 'automatische Sicherung');
    if (v) onwahl(v);
  }
</script>

<h3>Automatische Sicherungen<Info von="automatischeSicherung" /></h3>
{#if liste.length === 0}
  <p class="klein leise">Die erste entsteht zum nächsten Jahresbeginn.</p>
{:else}
  <ul class="liste-schlicht sicherungen" data-sicherungen={liste.length}>
    {#each liste as x (x.id)}
      <li>
        <span><strong>{titel(x)}</strong> <span class="klein leise">{ANLASS[x.anlass]} · {zeit.format(x.erstelltAm)} Uhr</span></span>
        <span class="reihe">
          <button class="knopf leise klein" type="button" onclick={() => waehle(x)} aria-label="{titel(x)} laden"><Piktogramm name="laden" /> Laden …</button>
          <button class="knopf leise klein" type="button" onclick={() => ladeHerunter(`drachengestuet-sicherung-${x.erstelltAm}.json`, x.text)} aria-label="{titel(x)} als Datei speichern"><Piktogramm name="herunterladen" /> Datei</button>
        </span>
      </li>
    {/each}
  </ul>
{/if}
{#if beschaedigt !== null}
  <p data-beschaedigt>
    Ein früherer Spielstand ließ sich nicht laden.
    <button class="knopf leise klein" type="button" onclick={() => ladeHerunter('drachengestuet-beschaedigt.json', beschaedigt)}><Piktogramm name="herunterladen" /> Als Datei speichern</button>
  </p>
{/if}

<style>
  .sicherungen {
    display: grid;
    gap: var(--a2);
  }
  .sicherungen li {
    display: flex;
    flex-wrap: wrap;
    gap: var(--a2);
    align-items: center;
    justify-content: space-between;
  }
</style>
