<!--
  Art eines Drachen in Worten (`artBezeichnung` des Kerns), bei einer seltenen Art (`SPIEL_ART[art].verbreitung`) mit
  Info-Zeichen zur Art und dem Abzeichen „selten“. Verbreitete Arten bekommen das Info-Zeichen nur mit `artInfo`
  (einmal je Fenster), Mischlinge bleiben schlicht Text.
-->
<script lang="ts">
  import { type Artanteile, artBezeichnung, standardArtVon } from '@drachen/kern';
  import Info from './Info.svelte';
  import { ART_INFO } from '../katalog.ts';
  import { istSelten } from '../zucht.ts';

  interface Props {
    artanteile: Artanteile;
    /** Artname fett (Listen des Händlers). */
    fett?: boolean;
    /** Info-Zeichen zur Art auch bei verbreiteten Arten. */
    artInfo?: boolean;
  }

  let { artanteile, fett = false, artInfo = false }: Props = $props();
  const art = $derived(standardArtVon(artanteile));
  const selten = $derived(istSelten(artanteile));
  const name = $derived(artBezeichnung(artanteile));
</script>

{#if fett}<strong>{name}</strong>{:else}{name}{/if}{#if art && (selten || artInfo)}<Info von={ART_INFO[art]} />{/if}{#if selten} <span class="abzeichen" data-selten>selten<Info von="selteneArt" /></span>{/if}
