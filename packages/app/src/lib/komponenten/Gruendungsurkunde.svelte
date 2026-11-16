<!--
  Gründungsurkunde (ADR 0031): Urkundenblatt mit dem Wappen des Gestüts, Name und Zwingername, Züchter, Kennzeichen,
  Voreinstellung und Startweg, gesiegelt mit dem Siegel des Gestüts (Figur und Farben des Wappens). Beim Gründen zeigt sie, was eingetragen ist; danach hängt sie im Trophäenzimmer
  (Wandstück) und steht im Menü. Haken: `data-gruendungsurkunde`.
-->
<script lang="ts">
  import { GRUENDUNGSWEG_NAME, SCHWIERIGKEIT_NAME, type Gruendungsweg, type Schwierigkeit, type Wappen } from '@drachen/kern';
  import GestuetSiegel from './GestuetSiegel.svelte';
  import Urkunde from './Urkunde.svelte';
  import WappenBild from './WappenBild.svelte';

  interface Props {
    name: string;
    zuechter: string;
    kuerzel: string;
    wappen: Wappen;
    grad: Schwierigkeit;
    weg: Gruendungsweg;
  }

  let { name, zuechter, kuerzel, wappen, grad, weg }: Props = $props();
</script>

<div data-gruendungsurkunde>
  <Urkunde titel="Gründungsurkunde" aussteller="Verband der Drachenzüchter">
    {#snippet siegel(groesse: string)}<GestuetSiegel {wappen} {groesse} />{/snippet}
    <div class="urkunde-wappen"><WappenBild {wappen} groesse="4.6rem" /></div>
    <p>Hiermit wird das Gestüt</p>
    <p class="gross">{name || '…'}</p>
    <p>in das Verzeichnis des Verbands eingetragen.{#if zuechter.trim()} Es wird geführt von <strong>{zuechter.trim()}</strong>.{/if}</p>
    <p>Seine Drachen tragen den Zwingernamen „vom {name || '…'}“ und das Kennzeichen <strong>{kuerzel || '…'}</strong>.</p>
    <p class="klein">{GRUENDUNGSWEG_NAME[weg]} · Voreinstellung {SCHWIERIGKEIT_NAME[grad]}</p>
  </Urkunde>
</div>

<style>
  .urkunde-wappen {
    display: flex;
    justify-content: center;
    margin-bottom: 0.3rem;
  }
</style>
