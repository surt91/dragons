<!--
  Eine Anlage des Trainingsplatzes (ADR 0022): Übungslauf mit Drache und Strecke bzw. Zielbahn wählen, darunter die
  Meistertechniken der Anlage und die Coaches mit ihrem Lehrauftrag. Ob und wer üben kann, sagt der Kern
  (`pruefeUebungslauf`); den Übungslauf selbst zeigt das Fenster `uebungslauf`, den Lehrauftrag das Fenster `lehrauftrag`.
-->
<script lang="ts">
  import { type AnlageId, gebaeudeInfo, lehrauftraege, pruefeUebungslauf, stallDrachen, trainingsplatz } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { disziplinListe } from '../lib/disziplinen.ts';
  import { uebungszielArt, uebungsziele, uebungszielName, uebungszielText } from '../lib/trainingsplatz.ts';
  import { kurzname } from '../raeume/hilfen.ts';

  interface Props {
    anlage: AnlageId;
    schliessen: () => void;
  }

  let { anlage, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const info = $derived(trainingsplatz(s).anlagen.find((a) => a.anlage === anlage));
  const bau = $derived(gebaeudeInfo(s, anlage));
  const auftraege = $derived(lehrauftraege(s));

  const ziele = $derived(info ? info.disziplinen.flatMap(uebungsziele) : []);
  let zielWahl = $state<string | null>(null);
  const ziel = $derived(ziele.find((z) => uebungszielText(z) === zielWahl) ?? ziele[0]);
  /** Drachen, die hier üben können (der Kern prüft Alter, Ruhestand, Anlage). */
  const kandidaten = $derived(ziel ? stallDrachen(s).filter((d) => pruefeUebungslauf(s, d.id, ziel) === null) : []);
  let drachenWahl = $state<string | null>(null);
  const drachenId = $derived(kandidaten.find((d) => d.id === drachenWahl)?.id ?? kandidaten[0]?.id ?? null);
  /** Warum gerade niemand üben kann: der Grund des Kerns für den ersten Drachen im Stall. */
  const grund = $derived.by(() => {
    if (!ziel) return 'Hier gibt es nichts zu üben.';
    if (drachenId) return pruefeUebungslauf(s, drachenId, ziel);
    const erster = stallDrachen(s)[0];
    return (erster ? pruefeUebungslauf(s, erster.id, ziel) : null) ?? 'Kein Drache kann hier üben.';
  });

  function ueben(): void {
    if (drachenId && ziel) oberflaeche.oeffne({ art: 'uebungslauf', drachenId, ziel });
  }
</script>

{#if info}
  <Fenster titel={info.stufe > 0 ? bau.stufenName : info.name} untertitel="Stufe {info.stufe} von {info.hoechsteStufe} · {disziplinListe(info.disziplinen)}" breite="breit" onschliessen={schliessen}>
    <div class="zwei-spalten anlage-spalten" data-anlage={anlage}>
      <section data-uebungslauf-wahl>
        <h3>Übungslauf<Info von="uebungslauf" /></h3>
        {#if kandidaten.length > 0}
          <label class="feld"><span>Drache</span>
            <select value={drachenId ?? ''} onchange={(e) => (drachenWahl = e.currentTarget.value)} data-wahl="drache">
              {#each kandidaten as d (d.id)}<option value={d.id}>{kurzname(d)}</option>{/each}
            </select>
          </label>
        {/if}
        {#if ziel && ziele.length > 1}
          <label class="feld"><span>{uebungszielArt(ziel.disziplin)}</span>
            <select value={ziel ? uebungszielText(ziel) : ''} onchange={(e) => (zielWahl = e.currentTarget.value)} data-wahl="ziel">
              {#each ziele as z (uebungszielText(z))}<option value={uebungszielText(z)}>{uebungszielName(z)}</option>{/each}
            </select>
          </label>
        {/if}
        <div class="reihe">
          <Aktionsknopf {grund} onclick={ueben}><Piktogramm name="start" /> Üben</Aktionsknopf>
        </div>
      </section>

      <section data-meistertechniken>
        <h3>Meistertechnik<Info von="meistertechnik" /></h3>
        <ul class="liste-schlicht techniken-liste">
          {#each info.meistertechniken as t (t.id)}
            <li><strong>{t.name}</strong> <span class="klein leise">{t.wirkungText}</span></li>
          {/each}
        </ul>
        {#if info.stufe < info.meisterAbStufe}
          <p class="klein">Ein Coach lehrt sie ab Stufe {info.meisterAbStufe}.</p>
        {/if}
        <h3>Coaches<Info von="lehrauftrag" /></h3>
        {#if info.coaches.length === 0}
          <p class="klein">Kein Coach für {disziplinListe(info.disziplinen)} angestellt.</p>
          <div class="reihe"><button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'gesinde' })}>Gesindebörse</button></div>
        {:else}
          <ul class="liste-schlicht coaches-liste">
            {#each info.coaches as c (c.id)}
              {@const auftrag = auftraege.find((a) => a.coachId === c.id)}
              <li data-coach={c.id}>
                <span><strong>{c.name}</strong><br /><span class="klein leise">{auftrag ? `Lehrt ${auftrag.drache} ${auftrag.technik}.` : 'Lehrt gerade niemanden.'}</span></span>
                <button class="knopf klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'lehrauftrag', coachId: c.id })}>Lehrauftrag</button>
              </li>
            {/each}
          </ul>
        {/if}
      </section>
    </div>
    {#snippet fuss()}
      {#if bau.naechsteStufe}<button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'ausbau', gebaeude: anlage })}>Ausbau ansehen</button>{/if}
      <button class="knopf" type="button" onclick={schliessen}>Fertig</button>
    {/snippet}
  </Fenster>
{:else}
  <Fenster titel="Trainingsplatz" breite="schmal" onschliessen={schliessen}><p>Diese Anlage gibt es nicht.</p></Fenster>
{/if}

<style>
  .anlage-spalten {
    align-items: start;
  }
  .anlage-spalten section {
    display: grid;
    gap: var(--a2);
    align-content: start;
  }
  .anlage-spalten h3 {
    margin: 0;
  }
  .techniken-liste,
  .coaches-liste {
    display: grid;
    gap: var(--a2);
  }
  .coaches-liste li {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--a3);
  }
</style>
