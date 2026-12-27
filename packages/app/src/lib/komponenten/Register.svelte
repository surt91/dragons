<!--
  Register eines Buchs (Steckbrief, Notizbuch): je Abschnitt ein Reiter. Im Buch als Daumenregister – kurze
  Halbkreis-Mulden mit Symbol (spiel.css). Der Name des gewählten Abschnitts steht hochkant unter seinem Symbol; die
  übrigen Namen stehen als aria-label, als Zettel beim Zeigen und Fokussieren und in der Statuszeile. Außerhalb eines Buchs wirkt dieselbe Leiste als Karteireiter mit Symbol und Namen.
-->
<script lang="ts" generics="T extends string">
  import Piktogramm from './Piktogramm.svelte';
  import { oberflaeche } from '../oberflaeche.svelte.ts';

  interface Props {
    /** Name der Reiterleiste für Bildschirmleser */
    name: string;
    eintraege: readonly { readonly id: T; readonly name: string; readonly symbol: string }[];
    gewaehlt: T;
    onwaehle: (id: T) => void;
  }

  let { name, eintraege, gewaehlt, onwaehle }: Props = $props();
  const zeige = (text: string) => (): void => {
    oberflaeche.status = text;
  };
  const verstecke = (): void => {
    oberflaeche.status = null;
  };
</script>

<div class="reiter daumenregister" role="tablist" data-daumenregister aria-label={name}>
  {#each eintraege as e (e.id)}
    <button
      type="button"
      role="tab"
      aria-selected={gewaehlt === e.id}
      aria-label={e.name}
      data-name={e.name}
      onclick={() => onwaehle(e.id)}
      onpointerenter={zeige(e.name)}
      onpointerleave={verstecke}
      onfocus={zeige(e.name)}
      onblur={verstecke}
    ><Piktogramm name={e.symbol} groesse="1.4rem" /><span class="register-name">{e.name}</span></button>
  {/each}
</div>
