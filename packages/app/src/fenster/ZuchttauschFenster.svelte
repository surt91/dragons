<!--
  Zuchttausch mit einem Rivalen (ADR 0053), aus seinem Dossier: oben sein Angebot, darunter die eigenen ungebrüteten Eier.
  Von beidem wählt man eines. Angebot, Gründe und Mindestwert kommen aus dem Kern (`tauschangebot`, `gegengaben`,
  `pruefeZuchttausch`); vom fremden Ei zeigt das Fenster nur Schale, Art und Eltern.
  Haken: `data-tausch`, `data-tauschei`, `data-gegengabe`.
-->
<script lang="ts">
  import {
    ARTEN, type RivaleId, bruthausInfo, eiPreis, gegengaben, pruefeZuchttausch, rivalenGestuet, tauschGrund, tauschangebot, tauscheEi, zuechter,
    zuechterName,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import EiBild from '../lib/komponenten/EiBild.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { formatGold } from '../lib/texte.ts';

  let { rivaleId, schliessen }: { rivaleId: RivaleId; schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  const angebot = $derived(tauschangebot(s, rivaleId));
  const haus = $derived(bruthausInfo(s));
  const eigene = $derived(angebot ? gegengaben(s, angebot).map((g) => ({ ...g, ei: haus.eier.find((e) => e.id === g.eiId)! })) : []);
  let nr = $state(0);
  let gewaehlt = $state<string | null>(null);
  /** Ohne eigene Wahl das erste Ei, das der Züchter nimmt. */
  const eiId = $derived(gewaehlt ?? eigene.find((g) => g.grund === null)?.eiId ?? null);
  const grund = $derived(eiId === null ? 'Du hast kein passendes Ei.' : pruefeZuchttausch(s, rivaleId, nr, eiId));
  const name = $derived.by(() => {
    const z = zuechter(rivaleId);
    return z ? zuechterName(z) : rivalenGestuet(rivaleId);
  });

  function tauschen(): void {
    if (eiId !== null && spiel.tueMit((st) => tauscheEi(st, rivaleId, nr, eiId), () => 'Das neue Ei liegt in der Eierkiste.')) schliessen();
  }
</script>

<Fenster breite="breit" titel="Zuchttausch" untertitel="{name} · {rivalenGestuet(rivaleId)}" onschliessen={schliessen}>
  {#if angebot}
    <div class="tausch" data-tausch={rivaleId}>
      <fieldset>
        <legend>Du bekommst<Info von="zuchttausch" /></legend>
        <p class="klein">{ARTEN[angebot.art].name} von <strong>{angebot.mutter}</strong> × <strong>{angebot.vater}</strong> · Aushängeschild: {angebot.schild}</p>
        <div class="tausch-karten">
          {#each angebot.eier as e (e.nr)}
            <label class="tausch-karte" class:gewaehlt={nr === e.nr}>
              <EiBild ei={e.aussehen} hoehe={84} />
              <span><input type="radio" name="tausch-ei" value={e.nr} checked={nr === e.nr} onchange={() => (nr = e.nr)} data-tauschei={e.nr} /> {angebot.eier.length > 1 ? `Ei ${e.nr + 1}` : 'Dieses Ei'}</span>
            </label>
          {/each}
        </div>
      </fieldset>

      <fieldset>
        <legend>Du gibst<Info von="eierkiste" /></legend>
        <p class="klein">Ein eigenes Ei, mindestens {formatGold(angebot.mindestwert)} wert.</p>
        {#if eigene.length === 0}<p class="leise">Keine ungebrüteten Eier.</p>{/if}
        <div class="tausch-karten">
          {#each eigene as g (g.eiId)}
            <div class="tausch-karte" class:gewaehlt={eiId === g.eiId}>
              <EiBild ei={g.ei.aussehen} hoehe={84} />
              <div class="tausch-angaben">
                <label><input type="radio" name="tausch-gegengabe" value={g.eiId} checked={eiId === g.eiId} disabled={g.grund !== null} onchange={() => (gewaehlt = g.eiId)} data-gegengabe={g.eiId} /> <strong>{g.ei.mutter.rufname} × {g.ei.vater.rufname}</strong></label>
                <span class="klein">{g.ei.art} · {formatGold(eiPreis(s, g.eiId))}</span>
                {#if g.grund}<span class="klein"><Piktogramm name="warnung" /> {g.grund}</span>{/if}
                <button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'ei', eiId: g.eiId })}>Ansehen</button>
              </div>
            </div>
          {/each}
        </div>
      </fieldset>
    </div>
  {:else}
    <p data-tausch-zu>{tauschGrund(s, rivaleId)}<Info von="zuchttausch" /></p>
  {/if}
  {#snippet fuss()}
    {#if angebot}
      <span class="klein leise">{haus.freieNester} von {haus.nester} Nestern frei</span>
      <button class="knopf leise" type="button" onclick={schliessen}>Abbrechen</button>
      <Aktionsknopf art="moos" {grund} onclick={tauschen}><Piktogramm name="haken" /> Eier tauschen</Aktionsknopf>
    {:else}<button class="knopf leise" type="button" onclick={schliessen}>Schließen</button>{/if}
  {/snippet}
</Fenster>

<style>
  .tausch {
    display: grid;
    gap: 0.8rem;
  }
  .tausch fieldset {
    margin: 0;
    padding: 0;
    border: 0;
  }
  .tausch legend {
    padding: 0;
    font-family: var(--schrift-titel);
    color: var(--rote-tinte);
  }
  .tausch p {
    margin: 0 0 0.4rem;
  }
  .tausch-karten {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
    gap: 0.5rem;
  }
  .tausch-karte {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.6rem;
    align-items: center;
    padding: 0.4rem 0.6rem;
    border: 1px solid var(--linie);
  }
  label.tausch-karte,
  .tausch-angaben label {
    cursor: var(--zeiger-benutzen);
  }
  .tausch-karte.gewaehlt {
    border-color: var(--tinte);
    background: var(--moos-hauch);
  }
  .tausch-angaben {
    display: grid;
    gap: 0.1rem;
    justify-items: start;
  }
</style>
