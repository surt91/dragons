<!--
  Gründerwerkstatt (ADR 0031) im Fenster „Gestüt gründen“: Art wählen, Weibchen oder Männchen bearbeiten, je Gen-Gruppe
  die Anlagen beider Kopien mit ihren Punkten, Vorschau beider Drachen, Punktestand, „Überrasch mich“ und Zurücksetzen.
  Kosten, Grenzen und was wählbar ist, rechnet der Kern (`werkstattGene`, `punktestand`, `pruefeGruenderpaar`).
  Haken: `data-werkstatt`, `data-gen`, `data-gruender`, `data-punkte-rest`.
-->
<script lang="ts">
  import {
    ARTEN, WERKSTATT_GRUPPEN, entwurfAussehen, entwurfGenotyp, erzeugeZufall, gruendungsArten, gruendungsPunkte, punktestand, setzeEntwurfGen,
    werkstattGene, wildtypEntwurf, zufallsPaar, type Gengruppe, type GruenderPaar, type Schwierigkeit, type SpielArt, type WerkstattGen,
  } from '@drachen/kern';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import { GENGRUPPE_NAME, kostenZeichen, punkteText } from '../lib/gruendung.ts';
  import { geschlechtText } from '../lib/texte.ts';

  let { grad, seed, paar = $bindable() }: { grad: Schwierigkeit; seed: number; paar: GruenderPaar } = $props();

  const art = $derived(paar[0].art);
  const arten = $derived(gruendungsArten(grad));
  const gene = $derived(werkstattGene(art, grad));
  const gruppen = $derived(WERKSTATT_GRUPPEN.filter((g) => gene.some((x) => x.gruppe === g)));
  let gruppe = $state<Gengruppe>('farbe');
  let aktiv = $state<0 | 1>(0);
  const punkte = $derived(gruendungsPunkte(grad));
  const stand = $derived(punktestand(paar));
  const rest = $derived(punkte === null ? null : punkte - stand.summe);
  let wurf = 0;

  function neueArt(a: SpielArt): void {
    paar = [wildtypEntwurf(a, 'weiblich', paar[0].musterSeed), wildtypEntwurf(a, 'maennlich', paar[1].musterSeed)];
  }

  function setze(locus: string, i: number, allel: string): void {
    const e = paar[aktiv];
    const g = [...entwurfGenotyp(e, locus)];
    g[i] = allel;
    const neu: [GruenderPaar[0], GruenderPaar[1]] = [paar[0], paar[1]];
    neu[aktiv] = setzeEntwurfGen(e, locus, g);
    paar = neu;
  }

  function ueberrasche(): void {
    wurf++;
    paar = zufallsPaar(art, grad, erzeugeZufall((seed + wurf * 7919) >>> 0));
  }

  /** Was die Kopien eines Gens beim aktiven Tier kosten. */
  function genKosten(gen: WerkstattGen): number {
    return entwurfGenotyp(paar[aktiv], gen.locus).reduce((s, a) => s + (gen.allele.find((x) => x.id === a)?.kosten ?? 0), 0);
  }
  const traegtIdeal = (gen: WerkstattGen): boolean =>
    entwurfGenotyp(paar[aktiv], gen.locus).some((a) => gen.allele.find((x) => x.id === a)?.ideal === true);
</script>

<div class="werkstatt" data-werkstatt={grad}>
  <section class="werkstatt-links" aria-label="Vorschau und Punkte" data-schnittspalte>
    <label class="feld">
      <span>Art</span>
      <select value={art} onchange={(e) => neueArt(e.currentTarget.value as SpielArt)} data-werkstatt-art>
        {#each arten as a (a)}<option value={a}>{ARTEN[a].name}</option>{/each}
      </select>
    </label>
    <div class="werkstatt-paar">
      {#each paar as e, i (i)}
        <button type="button" class="werkstatt-tier" aria-pressed={aktiv === i} onclick={() => (aktiv = i as 0 | 1)} data-gruender={e.geschlecht}>
          <DrachenBild aussehen={entwurfAussehen(e)} alt="{ARTEN[e.art].name}, {geschlechtText(e.geschlecht)}" breite={190} hoehe={124} />
          <span>{geschlechtText(e.geschlecht)}{aktiv === i ? ' – in Arbeit' : ' – bearbeiten'}</span>
        </button>
      {/each}
    </div>
    <div class="werkstatt-punkte" data-punkte-rest={rest ?? 'frei'} data-punkte-summe={stand.summe}>
      <p><strong>Gründungspunkte<Info von="gruendungspunkte" /></strong></p>
      {#if punkte === null}
        <p>Ohne Grenze</p>
        <p>Dein Paar kostet {punkteText(stand.summe)}.</p>
      {:else if rest !== null && rest >= 0}
        <p class="werkstatt-gross">Noch {punkteText(rest)} <span class="leise">von {punkte}</span></p>
      {:else}
        <p class="werkstatt-gross werkstatt-zuviel" role="status">{punkteText(-(rest ?? 0))} zu viel <span class="leise">von {punkte}</span></p>
      {/if}
      <p class="klein">Aufschlag {stand.kosten} · Rückgabe<Info von="rueckgabe" /> {stand.rueckgabe}{stand.rueckgabeRoh > stand.rueckgabe ? ` von ${stand.rueckgabeRoh}` : ''}</p>
    </div>
    <div class="reihe">
      <button type="button" class="knopf leise" onclick={ueberrasche} data-ueberrasche>Überrasch mich</button>
      <button type="button" class="knopf leise" onclick={() => neueArt(art)} data-zuruecksetzen>Zurücksetzen</button>
    </div>
  </section>

  <section class="werkstatt-rechts" data-schnittspalte aria-label="Anlagen: {geschlechtText(paar[aktiv].geschlecht)}">
    <div class="reiter" role="tablist" aria-label="Gen-Gruppen">
      {#each gruppen as g (g)}
        <button type="button" role="tab" aria-selected={gruppe === g} onclick={() => (gruppe = g)} data-gruppe={g}>{GENGRUPPE_NAME[g]}</button>
      {/each}
    </div>
    <p class="klein leise">{geschlechtText(paar[aktiv].geschlecht)} · ab dem Wildtyp<Info von="wildtyp" /> · Punkte je Anlage</p>
    <ul class="werkstatt-gene">
      {#each gene.filter((x) => x.gruppe === gruppe) as gen (gen.locus)}
        {@const g = entwurfGenotyp(paar[aktiv], gen.locus)}
        {@const k = genKosten(gen)}
        <li data-gen={gen.locus} data-ideal={traegtIdeal(gen) ? 'ja' : 'nein'}>
          <span class="werkstatt-name">
            {gen.name}
            {#if gen.allele.some((a) => a.ideal)}<Info von="idealAllel" />{:else if gen.allele.some((a) => a.kostenart === 'stufe')}<Info von="leistungsanlage" />{:else if gen.verdeckt}<Info von="lastAnlage" />{/if}
            {#if gen.verdeckt}<span class="klein leise"> · nur mit Gerät sichtbar</span>{/if}
            {#if traegtIdeal(gen)}<span class="abzeichen moos">Ideal</span>{/if}
          </span>
          <span class="werkstatt-wahl">
            {#each g as allel, i (i)}
              <select value={allel} onchange={(e) => setze(gen.locus, i, e.currentTarget.value)} aria-label="{gen.name}, Anlage {i + 1}">
                {#each gen.allele as a (a.id)}
                  <option value={a.id}>{a.name}{a.ideal ? ' – Ideal' : ''}{a.wild ? ' – Wildtyp' : ''} ({kostenZeichen(a.kosten)})</option>
                {/each}
              </select>
            {/each}
          </span>
          <span class="werkstatt-kosten" class:leise={k === 0}>{kostenZeichen(k)}</span>
        </li>
      {/each}
    </ul>
  </section>
</div>

<style>
  .werkstatt {
    display: grid;
    grid-template-columns: 25rem 1fr;
    gap: 1.2rem;
    align-items: start;
  }
  .werkstatt-links {
    display: grid;
    gap: 0.6rem;
    min-width: 0;
  }
  .werkstatt-links select {
    width: 100%;
  }
  .werkstatt-rechts {
    min-width: 0;
  }
  .werkstatt-paar {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.4rem;
  }
  .werkstatt-tier {
    display: grid;
    justify-items: center;
    gap: 0.2rem;
    padding: 0.3rem;
    border: 2px solid transparent;
    border-radius: 6px;
    background: none;
    font: inherit;
    color: var(--tinte);
    cursor: var(--zeiger-benutzen);
  }
  .werkstatt-tier[aria-pressed='true'] {
    border-color: var(--rote-tinte);
    background: var(--wasch);
  }
  .werkstatt-tier:focus-visible {
    outline: none;
    box-shadow: var(--fokus-ring);
  }
  .werkstatt-punkte p {
    margin: 0.15rem 0;
  }
  .werkstatt-gross {
    font: 400 1.35rem/1.2 var(--schrift-titel);
  }
  .werkstatt-zuviel {
    color: var(--fehler);
  }
  .werkstatt-gene {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 0.25rem;
  }
  .werkstatt-gene li {
    display: grid;
    grid-template-columns: minmax(11rem, 1fr) auto 3rem;
    gap: 0.6rem;
    align-items: center;
    padding: 0.2rem 0;
    border-bottom: 1px solid var(--tinte-hauch);
  }
  .werkstatt-wahl {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem;
  }
  .werkstatt-wahl select {
    font: inherit;
    max-width: 17rem;
  }
  .werkstatt-kosten {
    text-align: right;
    font-variant-numeric: var(--schrift-ziffern);
  }
</style>
