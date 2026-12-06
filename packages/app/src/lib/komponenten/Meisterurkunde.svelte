<!--
  Urkunde des ersten Meistertitels im Trophäenzimmer (D4): großes Urkundenblatt wie die Gründungsurkunde mit Wappen,
  Gestütsname, Drache, Meistertitel, Veranstaltung, Jahr und goldenem Verbandssiegel. Haken: `data-meisterurkunde`.
-->
<script lang="ts">
  import type { MeisterurkundeInfo } from '@drachen/kern';
  import { datumText } from '../texte.ts';
  import Urkunde from './Urkunde.svelte';
  import WappenBild from './WappenBild.svelte';

  let { gestuet, zuechter, wappen, drache, titel, veranstaltung, woche }: MeisterurkundeInfo = $props();
</script>

<div data-meisterurkunde>
  <Urkunde titel="Meisterurkunde" aussteller="Verband der Drachenzüchter" farbe="gold">
    <div class="urkunde-wappen"><WappenBild {wappen} groesse="4.2rem" /></div>
    <p>Hiermit beurkundet der Verband dem Gestüt</p>
    <p class="gross">{gestuet}</p>
    {#if zuechter.trim()}
      <p>geführt von <strong>{zuechter.trim()}</strong>,</p>
    {/if}
    <p>den ersten Meistertitel durch <strong>{drache}</strong>:</p>
    <p class="gross">{titel}</p>
    <p class="klein">{veranstaltung} · {datumText(woche)}</p>
  </Urkunde>
</div>

<style>
  .urkunde-wappen {
    display: flex;
    justify-content: center;
    margin-bottom: 0.3rem;
  }
</style>
