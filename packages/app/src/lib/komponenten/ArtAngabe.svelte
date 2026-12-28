<!--
  Art eines Drachen in Worten (`artBezeichnung` des Kerns): Art, Hybridname („Kriechwyvern“) oder „Mischling“, bei
  Hybriden und Mischlingen dahinter die Mischung (`artMischung`, „Wyvern × Lindwurm“). Info-Zeichen: bei seltenen Arten
  (`SPIEL_ART[art].verbreitung`) zur Art und am Abzeichen „selten“, bei Hybriden und Mischlingen zum Begriff;
  verbreitete Arten bekommen es nur mit `artInfo` (einmal je Fenster).
-->
<script lang="ts">
  import { type Artanteile, artBezeichnung, artMischung, hybridVon, standardArtVon } from '@drachen/kern';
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
  const mischung = $derived(artMischung(artanteile));
  const hybrid = $derived(hybridVon(artanteile) !== null);
</script>

<span data-art>{#if fett}<strong>{name}</strong>{:else}{name}{/if}{#if art && (selten || artInfo)}<Info von={ART_INFO[art]} />{:else if mischung}<Info von={hybrid ? 'hybrid' : 'mischling'} />{/if}{#if mischung}<span class="leise">{` · ${mischung}`}</span>{/if}{#if selten} <span class="abzeichen" data-selten>selten<Info von="selteneArt" /></span>{/if}</span>
