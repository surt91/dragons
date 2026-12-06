<!--
  Gründungsmarkt (ADR 0031) im Fenster „Gestüt gründen“: die Angebote zum Weltsamen mit Bild, Art, Geschlecht, Alter,
  Herkunft, Zertifikaten und Preis in Gründungspunkten; zwei oder drei wählen. Angebot, Preise und Prüfung kommen aus dem
  Kern (`gruendungsmarkt`, `pruefeMarktwahl`). „Neu würfeln“ würfelt alle nicht gewählten Angebote neu (`neuGewuerfelt`).
  Haken: `data-gruendungsmarkt`, `data-marktangebot`, `data-punkte-rest`, `data-neu-wuerfeln`.
-->
<script lang="ts">
  import { ARTEN, entwurfAussehen, gruendungsPunkte, marktSumme, neuGewuerfelt, type GruendungsAngebot, type Schwierigkeit } from '@drachen/kern';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import { punkteText } from '../lib/gruendung.ts';
  import { alterText, geschlechtText, geschlechtZeichen, zertifikatText } from '../lib/texte.ts';

  let { grad, angebote, gewaehlt = $bindable(), wuerfe = $bindable() }: {
    grad: Schwierigkeit; angebote: readonly GruendungsAngebot[]; gewaehlt: string[]; wuerfe: readonly number[];
  } = $props();

  const punkte = $derived(gruendungsPunkte(grad));
  const summe = $derived(marktSumme(angebote.filter((a) => gewaehlt.includes(a.id))));
  const rest = $derived(punkte === null ? null : punkte - summe);

  function umschalten(id: string): void {
    gewaehlt = gewaehlt.includes(id) ? gewaehlt.filter((x) => x !== id) : [...gewaehlt, id];
  }
</script>

<div data-gruendungsmarkt={grad}>
  <div class="markt-stand" data-punkte-rest={rest ?? 'frei'}>
    <strong>Gründungspunkte<Info von="gruendungspunkte" />:</strong>
    {#if punkte === null}<span>Ohne Grenze, gewählt für {punkteText(summe)}.</span>
    {:else if rest !== null && rest >= 0}<span>Noch {punkteText(rest)} von {punkte}.</span>
    {:else}<span class="markt-zuviel">{punkteText(-(rest ?? 0))} zu viel von {punkte}.</span>{/if}
    <span class="leise">{gewaehlt.length} gewählt</span>
    <button type="button" class="knopf leise markt-wuerfeln" onclick={() => (wuerfe = neuGewuerfelt(wuerfe, gewaehlt))} data-neu-wuerfeln>Neu würfeln</button>
  </div>
  <ul class="markt-angebote">
    {#each angebote as a (a.id)}
      {@const an = gewaehlt.includes(a.id)}
      <li data-marktangebot={a.id}>
        <button type="button" class="markt-karte" aria-pressed={an} onclick={() => umschalten(a.id)}>
          <DrachenBild aussehen={entwurfAussehen(a.entwurf)} alt="" groesse="mini" grund="keiner" />
          <span class="markt-text">
            <strong>{a.name}</strong> · {ARTEN[a.entwurf.art].name}<br />
            {geschlechtZeichen(a.entwurf.geschlecht)} {geschlechtText(a.entwurf.geschlecht)}, {alterText(a.alterWochen)}<br />
            <span class="klein">{a.herkunft}</span><br />
            <span class="klein">{a.zertifikate.length ? a.zertifikate.map(zertifikatText).join(', ') : 'keine Zertifikate'}</span>
          </span>
          <span class="markt-preis"><strong>{punkteText(a.preis)}</strong><br /><span class="klein">{an ? 'gewählt' : 'wählen'}</span></span>
        </button>
      </li>
    {/each}
  </ul>
</div>

<style>
  .markt-stand {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    align-items: baseline;
    margin: 0 0 0.5rem;
  }
  .markt-wuerfeln {
    margin-left: auto;
  }
  .markt-zuviel {
    color: var(--fehler);
    font-weight: 700;
  }
  .markt-angebote {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(26rem, 1fr));
    gap: 0.5rem;
  }
  .markt-karte {
    width: 100%;
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 0.6rem;
    align-items: center;
    padding: 0.35rem 0.5rem;
    border: 2px solid var(--tinte-hauch);
    border-radius: 6px;
    background: none;
    font: inherit;
    color: var(--tinte);
    text-align: left;
    cursor: var(--zeiger-benutzen);
  }
  .markt-karte[aria-pressed='true'] {
    border-color: var(--rote-tinte);
    background: var(--wasch);
  }
  .markt-karte:focus-visible {
    outline: none;
    box-shadow: var(--fokus-ring);
  }
  .markt-preis {
    text-align: right;
  }
</style>
