<!--
  Einstellungen: Assistenzmodus (im Spielstand), Darstellung (im Browser), Spielstand als Datei
  speichern und laden, neues Spiel mit Bestätigung.
-->
<script lang="ts">
  import { START, setzeAssistenzmodus } from '@drachen/kern';
  import Seitenkopf from '../lib/komponenten/Seitenkopf.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { einstellungen } from '../lib/einstellungen.svelte.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { link, navigation } from '../lib/navigation.svelte.ts';
  import { datumText } from '../lib/texte.ts';

  const s = $derived(spiel.stand);
  let neuFragen = $state(false);
  let gestuetName = $state('');
  let dateiFeld = $state<HTMLInputElement | null>(null);

  const zeit = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  function exportieren(): void {
    const { name, text } = spiel.export();
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    spiel.melde(`Spielstand als „${name}“ gespeichert.`, 'erfolg');
  }

  async function importieren(e: Event & { currentTarget: HTMLInputElement }): Promise<void> {
    const datei = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!datei) return;
    if (spiel.ladeAusText(await datei.text())) navigation.gehe(link('gestuet'));
  }

  function neuesSpiel(): void {
    spiel.neuesSpiel(undefined, gestuetName.trim() || undefined);
    neuFragen = false;
    gestuetName = '';
    navigation.gehe(link('gestuet'));
  }
</script>

<Seitenkopf titel="Einstellungen" symbol="regler">
  <p>Passe das Spiel an deine Bedürfnisse an und verwalte deinen Spielstand.</p>
</Seitenkopf>

<div class="stapel einstellungen">
  <fieldset class="blatt">
    <legend>Minispiele</legend>
    <div class="stapel">
      <label class="schalter">
        <input
          type="checkbox"
          checked={s.einstellungen.assistenzmodus}
          onchange={(e) => {
            const an = e.currentTarget.checked;
            spiel.tue((st) => setzeAssistenzmodus(st, an), an ? 'Assistenzmodus an.' : 'Assistenzmodus aus.');
          }}
        />
        <span>
          <strong>Assistenzmodus</strong>
          <span class="erklaerung leise">
            Minispiele werden übersprungen; deine Leistung zählt fest mit p = 0,5 – so viel wie bei einem
            durchschnittlichen Spieler. Hilft bei Rhythmus- oder Feinmotorik-Hürden und kostet nichts. Wird im Spielstand gespeichert.
          </span>
        </span>
      </label>
      <label class="schalter">
        <input type="checkbox" bind:checked={einstellungen.ton} />
        <span>
          <strong>Taktgeräusche</strong>
          <span class="erklaerung leise">Leise Klicks im Takt der Ringvorführung. Alle Hinweise sind zusätzlich sichtbar.</span>
        </span>
      </label>
    </div>
  </fieldset>

  <fieldset class="blatt">
    <legend>Darstellung</legend>
    <div class="stapel">
      <label class="schalter">
        <input type="checkbox" bind:checked={einstellungen.grosseSchrift} />
        <span>
          <strong>Große Schrift</strong>
          <span class="erklaerung leise">Vergrößert alle Texte und Bedienelemente um etwa ein Fünftel.</span>
        </span>
      </label>
      <label class="schalter">
        <input type="checkbox" bind:checked={einstellungen.wenigBewegung} />
        <span>
          <strong>Weniger Bewegung</strong>
          <span class="erklaerung leise">
            Schaltet dekorative Animationen ab (Wippen, Wimpel, Funkeln). Gilt auch automatisch, wenn dein System
            „Bewegung reduzieren“ vorgibt.
          </span>
        </span>
      </label>
    </div>
  </fieldset>

  <section class="blatt" aria-labelledby="spielstand-titel">
    <h2 id="spielstand-titel" class="zier">Spielstand</h2>
    <p>
      Gestüt <strong>{s.gestuet.name}</strong>, {datumText(s.woche)}. Das Spiel speichert automatisch im Browser{#if spiel.gesichert}
        (zuletzt um {zeit.format(spiel.gesichert)} Uhr){/if}.
      Sichere den Stand zusätzlich als Datei, um ihn auf ein anderes Gerät mitzunehmen.
    </p>
    <div class="reihe">
      <button class="knopf" type="button" onclick={exportieren}><Piktogramm name="herunterladen" /> Als Datei speichern</button>
      <button class="knopf leise" type="button" onclick={() => dateiFeld?.click()}><Piktogramm name="laden" /> Aus Datei laden …</button>
      <input bind:this={dateiFeld} class="unsichtbar" type="file" accept=".json,application/json" tabindex="-1" aria-hidden="true" onchange={importieren} />
    </div>
    <p class="klein leise">Beim Laden ersetzt die Datei den aktuellen Spielstand.</p>
  </section>

  <section class="blatt pergament" aria-labelledby="neu-titel">
    <h2 id="neu-titel" class="zier">Neues Spiel</h2>
    {#if neuFragen}
      <div class="stapel" role="group" aria-labelledby="neu-frage">
        <p id="neu-frage"><strong>Wirklich neu beginnen?</strong> Der aktuelle Spielstand wird überschrieben. Sichere ihn vorher als Datei, wenn du ihn behalten willst.</p>
        <label class="feld">
          <span>Name des Gestüts <span class="leise klein">(optional)</span></span>
          <input type="text" bind:value={gestuetName} placeholder="Aschenhorst" maxlength="30" />
        </label>
        <div class="reihe">
          <button class="knopf" type="button" onclick={neuesSpiel}>Ja, neues Spiel beginnen</button>
          <button class="knopf leise" type="button" onclick={() => (neuFragen = false)}>Abbrechen</button>
        </div>
      </div>
    {:else}
      <p>Startet mit einem Paar Funkendrachen, ihrem ersten Ei, {START.geld} Gold und dem Stallburschen.</p>
      <div class="reihe">
        <button class="knopf leise" type="button" onclick={() => (neuFragen = true)}><Piktogramm name="neu" /> Neues Spiel …</button>
        <button class="knopf leise" type="button" onclick={() => { spiel.einstiegZeigen(); navigation.gehe(link('gestuet')); }}>
          <Piktogramm name="buch" /> Einführung erneut zeigen
        </button>
      </div>
    {/if}
  </section>
</div>

<style>
  .einstellungen {
    max-width: 48rem;
    gap: var(--a5);
  }
  .erklaerung {
    display: block;
    font-size: var(--groesse-klein);
  }
  h2 {
    font-size: var(--groesse-h3);
  }
</style>
