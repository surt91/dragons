<!--
  Lehrauftrag eines Coaches (ADR 0022): Klick auf den Coach am Trainingsplatz. Ohne laufenden Auftrag wählt man
  Meistertechnik und Drache (Sperrgrund aus `pruefeLehrauftrag`); läuft einer, zeigt das Fenster den Fortschritt in
  Wochen und bietet das Abbrechen mit Rückfrage an (`pruefeLehrauftragAbbruch`). „Gespräch“ führt zum Personalfenster
  (Gehalt, Entlassen), das im Stall der Klick auf die Person öffnet.
-->
<script lang="ts">
  import {
    beginneLehrauftrag, brecheLehrauftragAb, lehrauftraege, pruefeLehrauftrag, pruefeLehrauftragAbbruch, stallDrachen, trainingsplatz,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Portraet from './Portraet.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { kurzname, anzahl } from '../raeume/hilfen.ts';
  import { personBild, rolleText } from './hilfen.ts';

  interface Props {
    coachId: string;
    schliessen: () => void;
  }

  let { coachId, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const coach = $derived(s.personal.find((p) => p.id === coachId));
  const auftrag = $derived(lehrauftraege(s).find((a) => a.coachId === coachId));
  /** Die Anlage, an der der Coach steht, mit ihren Meistertechniken (der Stallbursche hat keine). */
  const anlage = $derived(trainingsplatz(s).anlagen.find((a) => a.coaches.some((c) => c.id === coachId)));
  const techniken = $derived(anlage?.meistertechniken ?? []);
  const drachen = $derived(stallDrachen(s));

  let technikWahl = $state<string | null>(null);
  const technik = $derived(techniken.find((t) => t.id === technikWahl) ?? techniken[0]);
  let drachenWahl = $state<string | null>(null);
  /** Vorauswahl: der erste Drache, dem der Coach diese Technik lehren kann (der Kern prüft). */
  const drachenId = $derived(
    drachenWahl ?? (technik ? drachen.find((d) => pruefeLehrauftrag(s, coachId, d.id, technik.id) === null)?.id : undefined) ?? drachen[0]?.id ?? null,
  );
  const grund = $derived(technik && drachenId ? pruefeLehrauftrag(s, coachId, drachenId, technik.id) : 'Kein Drache im Stall.');
  let abbrechenFragen = $state(false);

  function beginnen(): void {
    if (!technik || !drachenId) return;
    const name = drachen.find((d) => d.id === drachenId);
    spiel.tue((st) => beginneLehrauftrag(st, coachId, drachenId, technik.id), `${coach?.name} lehrt ${name ? kurzname(name) : 'den Drachen'} ${technik.name}.`);
  }
  function abbrechen(): void {
    abbrechenFragen = false;
    spiel.tue((st) => brecheLehrauftragAb(st, coachId), 'Der Lehrauftrag ist beendet.');
  }
</script>

{#if coach}
  <Fenster titel="Lehrauftrag" untertitel={coach.name} onschliessen={schliessen}>
    {#snippet portraet()}<Portraet name={coach.name} rolle={rolleText(coach)} bild={personBild(coach)} />{/snippet}
    {#if auftrag}
      <section data-lehrauftrag="laeuft" data-drache={auftrag.drachenId} data-technik={auftrag.technikId}>
        <h3>{auftrag.technik}<Info von="lehrauftrag" /></h3>
        <p>{coach.name} lehrt {auftrag.drache} {auftrag.technik}.</p>
        <div class="lehr-fortschritt" role="img" aria-label="{auftrag.wochen} von {auftrag.gesamt} Wochen gelehrt" data-fortschritt="{auftrag.wochen}/{auftrag.gesamt}">
          {#each Array.from({ length: auftrag.gesamt }, (_, i) => i) as i (i)}<i class:voll={i < auftrag.wochen}></i>{/each}
          <span class="klein">noch {anzahl(auftrag.gesamt - auftrag.wochen, 'Woche', 'Wochen')}</span>
        </div>
      </section>
    {:else if !anlage}
      <p>{coach.name} lehrt keine Meistertechniken.</p>
    {:else}
      <section data-lehrauftrag="wahl">
        <h3>Meistertechnik<Info von="meistertechnik" /></h3>
        <label class="feld"><span>Technik</span>
          <select value={technik?.id ?? ''} onchange={(e) => (technikWahl = e.currentTarget.value)} data-wahl="technik">
            {#each techniken as t (t.id)}<option value={t.id}>{t.name}</option>{/each}
          </select>
        </label>
        {#if technik}<p class="klein leise">{technik.wirkungText}</p>{/if}
        <label class="feld"><span>Drache</span>
          <select value={drachenId ?? ''} onchange={(e) => (drachenWahl = e.currentTarget.value)} data-wahl="drache">
            {#each drachen as d (d.id)}<option value={d.id}>{kurzname(d)}</option>{/each}
          </select>
        </label>
      </section>
    {/if}
    {#snippet fuss()}
      {#if auftrag}
        {#if abbrechenFragen}
          <span>Lehrauftrag wirklich abbrechen?</span>
          <button class="knopf moos" type="button" onclick={abbrechen}>Ja, abbrechen</button>
          <button class="knopf leise" type="button" onclick={() => (abbrechenFragen = false)}>Nein</button>
        {:else}
          <Aktionsknopf art="leise" grund={pruefeLehrauftragAbbruch(s, coachId)} onclick={() => (abbrechenFragen = true)}>Abbrechen …</Aktionsknopf>
          <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'person', personalId: coachId })}>Gespräch</button>
          <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'steckbrief', drachenId: auftrag.drachenId })}>Steckbrief</button>
          <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Fertig</button>
        {/if}
      {:else}
        <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'person', personalId: coachId })}>Gespräch</button>
        {#if anlage}<Aktionsknopf {grund} onclick={beginnen}>Lehrauftrag geben</Aktionsknopf>{/if}
        <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>
      {/if}
    {/snippet}
  </Fenster>
{:else}
  <Fenster titel="Lehrauftrag" breite="schmal" onschliessen={schliessen}><p>Diese Person arbeitet nicht mehr hier.</p></Fenster>
{/if}

<style>
  section {
    display: grid;
    gap: var(--a2);
  }
  h3,
  section p {
    margin: 0;
  }
  .lehr-fortschritt {
    display: flex;
    gap: 4px;
    align-items: center;
  }
  .lehr-fortschritt i {
    width: 1.4rem;
    height: 0.65rem;
    border-radius: 3px;
    border: 1px solid var(--tinte-leise);
  }
  .lehr-fortschritt i.voll {
    background: var(--moos);
    border-color: var(--moos);
  }
  .lehr-fortschritt span {
    margin-left: 0.4rem;
  }
</style>
