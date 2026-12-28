<!--
  Zum eigenen Hoffest einladen (ADR 0049), vom Wandkalender aus: Stufe, Wettbewerb und Gäste wählen, darunter Kosten und
  was das Fest bringt. Regeln, Preise und Gründe kommen aus dem Kern (`pruefeEigenesFest`, `festkosten`, `festRuf`).
  Haken: `data-hoffest`, `data-stufe`, `data-fest-art`, `data-gast`, `data-kosten`.
-->
<script lang="ts">
  import {
    FEST_ART, FEST_ARTEN, FEST_STUFE, FEST_STUFEN, type FestArt, type FestStufe, LIGEN, type RivaleId, festRuf, festStufeGrund, festkosten,
    kalender, moeglicheGaeste, naechsterFesttermin, pruefeEigenesFest, richteFestAus, rivalenGestuet, rivalenVerhaeltnis, zuechter, zuechterName,
  } from '@drachen/kern';
  import { untrack } from 'svelte';
  import Fenster from './Fenster.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import HoffestBild from '../lib/komponenten/HoffestBild.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { DISZIPLIN_ANZEIGE } from '../lib/disziplinen.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { anzahl, formatGold } from '../lib/texte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  /** Zu Beginn die höchste Stufe, die der Ruf erlaubt. */
  let stufe = $state<FestStufe>(untrack(() => FEST_STUFEN.findLast((x) => festStufeGrund(s, x) === null) ?? FEST_STUFEN[0]));
  let art = $state<FestArt>('schau');
  let gaeste = $state<RivaleId[]>([]);

  const def = $derived(FEST_STUFE[stufe]);
  const bekannte = $derived(moeglicheGaeste(s));
  const kosten = $derived(festkosten(s, stufe, gaeste.length));
  const ausschreibung = $derived({ stufe, art, gaeste });
  const grund = $derived(pruefeEigenesFest(s, ausschreibung));
  const termin = $derived(naechsterFesttermin(s.woche));
  const ruf = $derived(festRuf(s, stufe));
  const gastName = (id: RivaleId): string => {
    const z = zuechter(id);
    return z ? zuechterName(z) : rivalenGestuet(id);
  };

  function einladen(): void {
    if (spiel.tue((st) => richteFestAus(st, ausschreibung), 'Die Einladungen sind verschickt.')) schliessen();
  }
</script>

<Fenster breite="breit" klasse="szene" titel="Hoffest" untertitel="in {anzahl(termin - s.woche, 'Woche', 'Wochen')} (Woche {kalender(termin).wocheImJahr})" onschliessen={schliessen}>
  <div class="hoffest" data-hoffest>
    <HoffestBild />
    <div class="hoffest-wahl">
    <fieldset>
      <legend>Größe<Info von="hoffest" /></legend>
      <div class="hoffest-karten">
        {#each FEST_STUFEN as x (x)}
          {@const zu = festStufeGrund(s, x)}
          <label class="hoffest-karte" class:gewaehlt={stufe === x}>
            <span><input type="radio" name="hoffest-stufe" value={x} checked={stufe === x} disabled={zu !== null} onchange={() => (stufe = x)} data-stufe={x} /> <strong>{FEST_STUFE[x].name}</strong></span>
            <span class="klein">{LIGEN[FEST_STUFE[x].liga].bezeichnung} · bis {FEST_STUFE[x].gaesteHoechstens} Gäste</span>
            <span class="klein ziffern">Preisgeld {FEST_STUFE[x].preisgeld.join(' / ')} Gold</span>
            {#if zu}<span class="klein"><Piktogramm name="warnung" /> {zu}</span>{/if}
          </label>
        {/each}
      </div>
    </fieldset>

    <fieldset>
      <legend>Wettbewerb</legend>
      <div class="hoffest-zeile">
        {#each FEST_ARTEN as x (x)}
          <label class="hoffest-karte" class:gewaehlt={art === x}>
            <span><input type="radio" name="hoffest-art" value={x} checked={art === x} onchange={() => (art = x)} data-fest-art={x} /> <Piktogramm name={DISZIPLIN_ANZEIGE[FEST_ART[x].disziplin].piktogramm} /> {FEST_ART[x].name}</span>
          </label>
        {/each}
      </div>
    </fieldset>

    <fieldset>
      <legend>Gäste: {gaeste.length} von {def.gaesteHoechstens}<Info von="verhaeltnis" /></legend>
      {#if bekannte.length === 0}<p class="leise">Du kennst noch keinen Züchter persönlich.<Info von="rivalen" /></p>{/if}
      <div class="hoffest-karten">
        {#each bekannte as id (id)}
          {@const v = rivalenVerhaeltnis(s, id)}
          <label class="hoffest-karte" class:gewaehlt={gaeste.includes(id)}>
            <span><input type="checkbox" value={id} bind:group={gaeste} data-gast={id} /> <strong>{gastName(id)}</strong></span>
            <span class="klein">{rivalenGestuet(id)}{v ? ` · ${v.name}` : ''}</span>
          </label>
        {/each}
      </div>
    </fieldset>

    <section aria-label="Kosten" data-kosten={kosten.gesamt}>
      <dl class="steckbrief">
        <dt>Preisgeld</dt><dd class="ziffern">{formatGold(kosten.preisgeld)}</dd>
        <dt>Bewirtung</dt><dd class="ziffern">{formatGold(kosten.bewirtung)}</dd>
        <dt>Gäste</dt><dd class="ziffern">{formatGold(kosten.gaeste)}</dd>
        <dt>Zusammen</dt><dd class="ziffern"><strong>{formatGold(kosten.gesamt)}</strong> <span class="leise klein">· du hast {formatGold(s.gestuet.geld)}</span></dd>
        <dt>Bringt</dt><dd>{ruf > 0 ? `Ruf +${ruf}` : 'keinen Ruf mehr'}<Info von="ruf" /> · Verhältnis +{def.verhaeltnis} je Gast</dd>
      </dl>
    </section>
    </div>
  </div>
  {#snippet fuss()}
    <button class="knopf leise" type="button" onclick={schliessen}>Abbrechen</button>
    <Aktionsknopf {grund} onclick={einladen}><Piktogramm name="haken" /> Gäste einladen</Aktionsknopf>
  {/snippet}
</Fenster>

<style>
  .hoffest {
    display: grid;
    grid-template-columns: minmax(0, 1.35fr) minmax(20rem, 1fr);
    gap: 1.4rem;
    align-items: start;
  }
  .hoffest-wahl {
    display: grid;
    gap: 0.8rem;
  }
  @media (max-width: 48rem) {
    .hoffest {
      grid-template-columns: 1fr;
    }
  }
  .hoffest fieldset {
    margin: 0;
    padding: 0;
    border: 0;
  }
  .hoffest legend {
    padding: 0;
    margin-bottom: 0.3rem;
    font-family: var(--schrift-titel);
    color: var(--rote-tinte);
  }
  .hoffest-karten {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
    gap: 0.5rem;
  }
  .hoffest-zeile {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .hoffest-karte {
    display: grid;
    gap: 0.1rem;
    align-content: start;
    padding: 0.4rem 0.6rem;
    border: 1px solid var(--linie);
    cursor: var(--zeiger-benutzen);
  }
  .hoffest-karte:hover {
    background: var(--wasch);
  }
  .hoffest-karte.gewaehlt {
    border-color: var(--tinte);
    background: var(--moos-hauch);
  }
</style>
