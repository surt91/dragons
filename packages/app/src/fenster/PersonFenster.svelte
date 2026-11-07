<!-- Gespräch mit einer angestellten Person: Rolle, Stufe, Gehalt, Wirkung; entlassen (außer dem Stallburschen). -->
<script lang="ts">
  import { STALLBURSCHE, entlassePersonal } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Portraet from './Portraet.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { personBild, rolleText, stufeText, wirkungText } from './hilfen.ts';
  import { formatGold } from '../lib/texte.ts';

  interface Props {
    personalId: string;
    schliessen: () => void;
  }

  let { personalId, schliessen }: Props = $props();
  const p = $derived(spiel.stand.personal.find((x) => x.id === personalId));
  let fragen = $state(false);
  const GRUSS: Record<string, string> = {
    stallbursche: '„Die Tröge sind voll, die Boxen gemistet. Wenn ein Wettbewerb ansteht und Ihr keine Zeit habt, laufe ich mit – so gut ich eben kann.“',
    'tieraerztin-hella': '„Ich sehe mir jedes Tier an, das ins Gestüt kommt. Erbkrankheiten verraten sich mir schon am Blut – nicht immer ganz sicher, aber meist.“',
  };
</script>

{#if p}
  <Fenster titel={p.name} untertitel={rolleText(p)} onschliessen={schliessen}>
    {#snippet portraet()}<Portraet name={p.name} rolle={rolleText(p)} bild={personBild(p)} />{/snippet}
    <p class="rede">{GRUSS[p.id] ?? (p.rolle === 'coach' ? '„Schickt mich zu den Starts, wenn Ihr selbst nicht wollt. Und ich trainiere nach Plan.“' : '„Ich untersuche jedes Tier, das zu uns kommt, und sage Euch, was ich sehe.“')}</p>
    <dl class="steckbrief">
      <dt>Können</dt><dd>{stufeText(p)}</dd>
      <dt>Gehalt</dt><dd>{formatGold(p.gehalt)} je Woche</dd>
      <dt>Wirkung</dt><dd>{wirkungText(p)}</dd>
    </dl>
    {#snippet fuss()}
      {#if fragen}
        <span>{p.name} wirklich entlassen?</span>
        <button class="knopf" type="button" onclick={() => { if (spiel.tue((s) => entlassePersonal(s, p.id), `${p.name} hat das Gestüt verlassen.`)) schliessen(); }}>Ja</button>
        <button class="knopf leise" type="button" onclick={() => (fragen = false)}>Nein</button>
      {:else}
        <Aktionsknopf art="leise" grund={p.id === STALLBURSCHE.id ? 'Der Stallbursche gehört zum Gestüt.' : null} onclick={() => (fragen = true)}>Entlassen …</Aktionsknopf>
        <button class="knopf" type="button" onclick={schliessen}>Danke</button>
      {/if}
    {/snippet}
  </Fenster>
{:else}
  <Fenster titel="Personal" breite="schmal" onschliessen={schliessen}><p>Diese Person arbeitet nicht (mehr) im Gestüt.</p></Fenster>
{/if}

<style>
  .rede {
    font-family: var(--schrift-titel);
    font-style: italic;
    font-size: 1.08em;
  }
</style>
