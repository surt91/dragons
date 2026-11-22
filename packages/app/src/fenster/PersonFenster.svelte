<!-- Gespräch mit einer angestellten Person: Rolle, Stufe, Gehalt, Wirkung; entlassen (außer dem Stallburschen). -->
<script lang="ts">
  import { type Personal, STALLBURSCHE, entlassePersonal } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Portraet from './Portraet.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import type { InfoSchluessel } from '../lib/katalog.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { personBild, rolleText, stufeText, wirkungText } from './hilfen.ts';
  import { formatGold } from '../lib/texte.ts';

  interface Props {
    personalId: string;
    schliessen: () => void;
  }

  /** Persönlicher Gruß nach Kennung (optional, überschreibt den Gruß der Rolle). */
  const GRUSS_NACH_ID: Readonly<Partial<Record<string, string>>> = {
    [STALLBURSCHE.id]: '„Die Tröge sind voll, und Eure Starts führe ich gern.“',
    'tieraerztin-hella': '„Erbkrankheiten verraten sich mir meist schon am Blut.“',
  };

  /** Standard-Gruß und Darstellung je Rolle – vollständig, damit eine neue Personalrolle hier einen Typfehler meldet. */
  const ROLLE_ANZEIGE = {
    coach: {
      gruss: '„Schickt mich zu den Starts, wenn Ihr selbst nicht wollt.“',
      info: 'coach',
      koennen: (person: Personal) => `${person.stufe} von 10`,
    },
    wissenschaftler: {
      gruss: '„Ich sage Euch, was ich in Euren Tieren sehe.“',
      info: 'wissenschaftler',
      koennen: (person: Personal) => stufeText(person),
    },
  } as const satisfies Readonly<Record<Personal['rolle'], { readonly gruss: string; readonly info: InfoSchluessel; readonly koennen: (person: Personal) => string }>>;

  const grussFuer = (person: Personal): string => GRUSS_NACH_ID[person.id] ?? ROLLE_ANZEIGE[person.rolle].gruss;

  let { personalId, schliessen }: Props = $props();
  const p = $derived(spiel.stand.personal.find((x) => x.id === personalId));
  let fragen = $state(false);
</script>

{#if p}
  {@const anzeige = ROLLE_ANZEIGE[p.rolle]}
  <Fenster titel={p.name} untertitel={rolleText(p)} onschliessen={schliessen}>
    {#snippet portraet()}<Portraet name={p.name} rolle={rolleText(p)} bild={personBild(p)} />{/snippet}
    <p class="rede">{grussFuer(p)}</p>
    <dl class="steckbrief">
      <dt>Können</dt><dd>{anzeige.koennen(p)}</dd>
      <dt>Gehalt</dt><dd>{formatGold(p.gehalt)} je Woche</dd>
      <dt>Aufgabe<Info von={anzeige.info} /></dt><dd>{wirkungText(p)}</dd>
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
  <Fenster titel="Personal" breite="schmal" onschliessen={schliessen}><p>Diese Person arbeitet nicht mehr hier.</p></Fenster>
{/if}

<style>
  .rede {
    font-family: var(--schrift-titel);
    font-style: italic;
    font-size: 1.08em;
  }
</style>
