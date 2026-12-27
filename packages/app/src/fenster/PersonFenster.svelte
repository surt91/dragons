<!-- Gespräch mit einer angestellten Person: Rolle, Stufe, Erfahrung, Fortbildung, Gehalt, Wirkung; entlassen (außer dem Stallburschen). -->
<script lang="ts">
  import {
    PERSONAL_HOECHSTSTUFE, type Personal, STALLBURSCHE,  entlassePersonal, kalender, personalStatus, pruefeEntlassen, schickeAufFortbildung,
  } from '@drachen/kern';
  import { untrack } from 'svelte';
  import Fenster from './Fenster.svelte';
  import Portraet from './Portraet.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import type { InfoSchluessel } from '../lib/katalog.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { fortbildungsspruch, personalspruch } from '../lib/spruchwahl.ts';
  import { anzahl } from '../raeume/hilfen.ts';
  import { personBild, rolleText, stufeText, wirkungText } from './hilfen.ts';
  import { formatGold } from '../lib/texte.ts';

  interface Props {
    personalId: string;
    schliessen: () => void;
  }

  /** Darstellung je Rolle – vollständig, damit eine neue Personalrolle hier einen Typfehler meldet. */
  const ROLLE_ANZEIGE = {
    coach: {
      info: 'coach',
      koennen: (person: Personal) => `${person.stufe} von ${PERSONAL_HOECHSTSTUFE.coach}`,
    },
    wissenschaftler: {
      info: 'wissenschaftler',
      koennen: stufeText,
    },
  } as const satisfies Readonly<Record<Personal['rolle'], { readonly info: InfoSchluessel; readonly koennen: (person: Personal) => string }>>;

  let { personalId, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const p = $derived(s.personal.find((x) => x.id === personalId));
  const status = $derived(p ? personalStatus(s, p.id) : null);
  const gruss = untrack(() => (p ? personalspruch(p) : null));
  const spruch = $derived(p && status?.fortbildung ? fortbildungsspruch(p, kalender(status.fortbildung.bisWoche).wocheImJahr) : gruss);
  let fragen = $state(false);
</script>

{#if p && status}
  {@const anzeige = ROLLE_ANZEIGE[p.rolle]}
  <Fenster titel={p.name} untertitel={rolleText(p)} aufnahmen={spruch?.aufnahmen} onschliessen={schliessen}>
    {#snippet portraet()}<Portraet name={p.name} rolle={rolleText(p)} bild={personBild(p)} />{/snippet}
    <p class="rede">„{spruch?.text}“</p>
    <dl class="steckbrief">
      <dt>Können</dt><dd data-personal-stufe={status.stufe}>{anzeige.koennen(p)}</dd>
      {#if !status.ausgelernt}
        <dt>Erfahrung</dt><dd data-personal-erfahrung="{status.erfahrung}/{status.erfahrungBisStufe}">{status.erfahrung} von {status.erfahrungBisStufe} bis zur nächsten Stufe</dd>
      {/if}
      {#if status.fortbildung}
        <dt>Fortbildung<Info von="fortbildung" /></dt><dd data-fortbildung="laeuft">Noch {anzahl(status.fortbildung.restWochen, 'Woche', 'Wochen')}, zurück ab Woche {kalender(status.fortbildung.bisWoche).wocheImJahr}</dd>
      {:else if status.fortbildungPreis !== null}
        <dt>Fortbildung<Info von="fortbildung" /></dt><dd data-fortbildung="bereit">{formatGold(status.fortbildungPreis)}, fehlt {anzahl(status.fortbildungWochen, 'Woche', 'Wochen')}</dd>
      {/if}
      <dt>Gehalt</dt><dd>{formatGold(p.gehalt)} je Woche</dd>
      <dt>Aufgabe<Info von={anzeige.info} /></dt><dd>{wirkungText(p)}</dd>
    </dl>
    {#snippet fuss()}
      {#if fragen}
        <span>{p.name} wirklich entlassen?</span>
        <button class="knopf moos" type="button" onclick={() => { if (spiel.tue((st) => entlassePersonal(st, p.id), `${p.name} hat das Gestüt verlassen.`)) schliessen(); }}>Ja</button>
        <button class="knopf leise" type="button" onclick={() => (fragen = false)}>Nein</button>
      {:else}
        <Aktionsknopf art="leise" grund={pruefeEntlassen(s, p.id)} onclick={() => (fragen = true)}>Entlassen …</Aktionsknopf>
        {#if !status.fortbildung && !status.ausgelernt && p.id !== STALLBURSCHE.id}
          <Aktionsknopf art="leise" grund={status.fortbildungGrund} onclick={() => spiel.tue((st) => schickeAufFortbildung(st, p.id), `${p.name} reist zur Fortbildung ab.`)}>Fortbildung</Aktionsknopf>
        {/if}
        <button class="knopf leise" type="button" onclick={schliessen}>Danke</button>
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
