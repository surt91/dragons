<!--
  „Für unterwegs“ im Menü (Einstellungen): Bilder, Stimmen und Musik auf das Gerät laden, damit das Spiel ganz ohne Netz läuft
  (lib/offline/, ADR 0069). Haken: `data-offline`, je Paket `data-offline-paket` mit `data-vollstaendig`.
-->
<script lang="ts">
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { PAKETE, type Paket } from '../lib/offline/ablage.ts';
  import { kannOffline } from '../lib/offline/dienst.ts';
  import { type Ladefehler, herunterladen } from '../lib/offline/herunterladen.svelte.ts';
  import { formatAnteil, megabyte } from '../lib/texte.ts';

  const NAME = { bilder: 'Bilder', stimmen: 'Stimmen', musik: 'Musik' } as const satisfies Record<Paket, string>;
  const FEHLER = {
    platz: 'Auf dem Gerät ist zu wenig Platz.',
    netz: 'Nicht alles kam an. Prüfe die Verbindung.',
  } as const satisfies Record<Ladefehler, string>;

  const moeglich = kannOffline();
  /** Nur iPhone und iPad kennen `standalone`; dort hat der Startbildschirm eine eigene Ablage. */
  const iphoneImBrowser = 'standalone' in navigator && navigator.standalone === false;
  if (moeglich && !herunterladen.laeuft) void herunterladen.pruefe();
</script>

<section data-offline>
  <h3>Für unterwegs<Info von="ohneNetz" /></h3>
  {#if !moeglich}
    <p class="klein leise">Dieser Browser bietet das hier nicht an.</p>
  {:else}
    {#if iphoneImBrowser}<p>Leg das Spiel zuerst auf den Startbildschirm.<Info von="startbildschirm" /></p>{/if}
    {#if herunterladen.stand}
      {#each PAKETE as p (p)}
        {@const { fehlt, fehltBytes } = herunterladen.stand[p]}
        <div class="reihe" data-offline-paket={p} data-vollstaendig={fehlt.length === 0}>
          <strong class="paketname">{NAME[p]}</strong>
          {#if herunterladen.laeuft === p}
            <progress value={herunterladen.anteil} aria-label="{NAME[p]} laden"></progress>
            <span>{formatAnteil(herunterladen.anteil)}</span>
            <button class="knopf leise klein" type="button" onclick={() => herunterladen.brichAb()}>Anhalten</button>
          {:else if fehlt.length === 0}
            <span>✓ Auf dem Gerät</span>
          {:else}
            <button class="knopf leise klein" type="button" disabled={herunterladen.laeuft !== null} onclick={() => herunterladen.lade(p)}>
              <Piktogramm name="herunterladen" /> Herunterladen
            </button>
            <span class="klein leise">noch {megabyte(fehltBytes)}</span>
          {/if}
        </div>
      {/each}
    {/if}
    {#if herunterladen.fehler}<p role="alert">{FEHLER[herunterladen.fehler]}</p>{/if}
  {/if}
</section>

<style>
  .paketname {
    min-width: 5rem;
  }
  progress {
    width: 12rem;
    accent-color: var(--moos);
  }
</style>
