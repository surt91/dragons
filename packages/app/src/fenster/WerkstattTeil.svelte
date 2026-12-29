<!--
  Gründerwerkstatt (ADR 0031) im Fenster „Gestüt gründen“: Art wählen, Weibchen oder Männchen zum Bearbeiten wählen (über der Tabelle; der gewählte Gründer ist links umrahmt), je Gen-Gruppe
  eine Tabelle mit den Anlagen beider Kopien (je Chromosom eine Spalte) und ihren Punkten, Vorschau beider Drachen
  untereinander (ein Klick aufs Bild zeigt es groß), Punktestand, „Überrasch mich“ und Zurücksetzen. Kosten, Grenzen,
  was wählbar ist, Erbweise und Wirkung je Gen liefert der Kern (`werkstattGene`, `punktestand`, `pruefeGruenderpaar`);
  die Erklärung je Gen setzt der Katalog daraus zusammen (`genErklaerung`). In der Werkstatt ist jedes Gen sichtbar,
  auch die Last-Gene. Haken: `data-werkstatt`, `data-gen`, `data-gruender`, `data-gruender-bild`, `data-gruender-wahl`, `data-punkte-rest`.
-->
<script lang="ts">
  import {
    ARTEN, WERKSTATT_GRUPPEN, entwurfAussehen, entwurfGenotyp, erzeugeZufall, gruendungsArten, gruendungsPunkte, punktestand, setzeEntwurfGen,
    werkstattGene, wildtypEntwurf, zufallsPaar, type Gengruppe, type GruenderPaar, type Schwierigkeit, type SpielArt, type WerkstattGen,
  } from '@drachen/kern';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import Grossansicht from '../lib/komponenten/Grossansicht.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import LupeKnopf from '../lib/komponenten/LupeKnopf.svelte';
  import { genErklaerung } from '../lib/katalog.ts';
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
  /** Welcher Gründer groß gezeigt wird. */
  let gross = $state<0 | 1 | null>(null);

  function neueArt(a: SpielArt): void {
    paar = [
      wildtypEntwurf(a, 'weiblich', paar[0].musterSeed, paar[0].name),
      wildtypEntwurf(a, 'maennlich', paar[1].musterSeed, paar[1].name),
    ];
  }

  function setzeName(i: 0 | 1, name: string): void {
    const neu: [GruenderPaar[0], GruenderPaar[1]] = [paar[0], paar[1]];
    neu[i] = { ...paar[i], name };
    paar = neu;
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
    const neu = zufallsPaar(art, grad, erzeugeZufall((seed + wurf * 7919) >>> 0));
    paar = [
      paar[0].name === undefined ? neu[0] : { ...neu[0], name: paar[0].name },
      paar[1].name === undefined ? neu[1] : { ...neu[1], name: paar[1].name },
    ];
  }

  /** Was die Kopien eines Gens beim aktiven Tier kosten. */
  function genKosten(gen: WerkstattGen): number {
    return entwurfGenotyp(paar[aktiv], gen.locus).reduce((s, a) => s + (gen.allele.find((x) => x.id === a)?.kosten ?? 0), 0);
  }
  const traegtIdeal = (gen: WerkstattGen): boolean =>
    entwurfGenotyp(paar[aktiv], gen.locus).some((a) => gen.allele.find((x) => x.id === a)?.ideal === true);
</script>

<div class="werkstatt" data-werkstatt={grad}>
  <section class="werkstatt-links" aria-label="Art und Vorschau">
    <label class="feld">
      <span>Art</span>
      <select value={art} onchange={(e) => neueArt(e.currentTarget.value as SpielArt)} data-werkstatt-art>
        {#each arten as a (a)}<option value={a}>{ARTEN[a].name}</option>{/each}
      </select>
    </label>
    <div class="werkstatt-paar">
      {#each paar as e, i (i)}
        {@const alt = `${e.name?.trim() || ARTEN[e.art].name}, ${geschlechtText(e.geschlecht)}`}
        <div class="werkstatt-tier" class:aktiv={aktiv === i} data-gruender={e.geschlecht}>
          <div class="werkstatt-rahmen">
            <button
              type="button"
              class="werkstatt-bild"
              aria-label="Zum Bearbeiten wählen: {alt}"
              aria-pressed={aktiv === i}
              onclick={() => (aktiv = i as 0 | 1)}
              data-gruender-bild
            >
              <DrachenBild aussehen={entwurfAussehen(e)} {alt} breite={400} hoehe={240} />
            </button>
            <LupeKnopf label="Groß zeigen: {alt}" onclick={() => (gross = i as 0 | 1)} />
            <span class="werkstatt-geschlecht klein">{geschlechtText(e.geschlecht)}</span>
          </div>
          <input
            type="text"
            class="werkstatt-namensfeld"
            value={e.name ?? ''}
            maxlength="20"
            placeholder="Rufname"
            autocomplete="off"
            aria-label="Rufname ({geschlechtText(e.geschlecht)})"
            data-gruender-name={e.geschlecht}
            onfocus={() => (aktiv = i as 0 | 1)}
            oninput={(ev) => setzeName(i as 0 | 1, ev.currentTarget.value)}
          />
        </div>
      {/each}
    </div>
  </section>

  <section class="werkstatt-rechts" aria-label="Anlagen: {geschlechtText(paar[aktiv].geschlecht)}">
    <div class="werkstatt-kopf">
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
    </div>
    <div class="reiter" role="tablist" aria-label="Gen-Gruppen">
      {#each gruppen as g (g)}
        <button type="button" role="tab" aria-selected={gruppe === g} onclick={() => (gruppe = g)} data-gruppe={g}>{GENGRUPPE_NAME[g]}</button>
      {/each}
    </div>
    <div class="werkstatt-wahl">
      <div class="reihe" role="group" aria-label="Gründer bearbeiten">
        {#each paar as e, i (i)}
          <button type="button" class="knopf umschalter klein" aria-pressed={aktiv === i} onclick={() => (aktiv = i as 0 | 1)} data-gruender-wahl={e.geschlecht}>{geschlechtText(e.geschlecht)}</button>
        {/each}
      </div>
      <span class="klein leise">ab dem Wildtyp<Info von="wildtyp" /></span>
    </div>
    <table class="werkstatt-gene">
      <thead>
        <tr>
          <th scope="col">Gen</th>
          <th scope="col">Chromosom 1</th>
          <th scope="col">Chromosom 2<Info von="zweiKopien" /></th>
          <th scope="col" class="werkstatt-kosten">Punkte</th>
        </tr>
      </thead>
      <tbody>
        {#each gene.filter((x) => x.gruppe === gruppe) as gen (gen.locus)}
          {@const g = entwurfGenotyp(paar[aktiv], gen.locus)}
          {@const k = genKosten(gen)}
          <tr data-gen={gen.locus} data-ideal={traegtIdeal(gen) ? 'ja' : 'nein'}>
            <th scope="row" class="werkstatt-name">
              {gen.name}<Info erklaerung={genErklaerung(gen)} />
              {#if traegtIdeal(gen)}<span class="abzeichen moos">Ideal</span>{/if}
            </th>
            {#each [0, 1] as i (i)}
              <td>
                {#if i < g.length}
                  <select value={g[i]} onchange={(e) => setze(gen.locus, i, e.currentTarget.value)} aria-label="{gen.name}, Chromosom {i + 1}">
                    {#each gen.allele as a (a.id)}
                      <option value={a.id}>{a.name}{a.ideal ? ' – Ideal' : ''}{a.wild ? ' – Wildtyp' : ''} ({kostenZeichen(a.kosten)})</option>
                    {/each}
                  </select>
                {:else}
                  <span class="leise" aria-label="keine zweite Kopie">–</span>
                {/if}
              </td>
            {/each}
            <td class="werkstatt-kosten" class:leise={k === 0}>{kostenZeichen(k)}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </section>
</div>

{#if gross !== null}
  {@const e = paar[gross]}
  <Grossansicht titel="{ARTEN[e.art].name}, {geschlechtText(e.geschlecht)}" schliessen={() => (gross = null)}>
    <DrachenBild aussehen={entwurfAussehen(e)} alt="{ARTEN[e.art].name}, {geschlechtText(e.geschlecht)}" groesse="buehne" />
  </Grossansicht>
{/if}

<style>
  .werkstatt {
    display: grid;
    grid-template-columns: minmax(16rem, 24rem) 1fr;
    gap: 1.2rem;
    align-items: start;
  }
  .werkstatt-links {
    display: grid;
    gap: 0.6rem;
    min-width: 0;
  }
  .werkstatt-kopf {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 0.4rem 1.2rem;
    align-items: start;
    margin-bottom: 0.6rem;
  }
  .werkstatt-links select {
    width: 100%;
  }
  .werkstatt-rechts {
    min-width: 0;
  }
  .werkstatt-paar {
    display: grid;
    gap: 0.5rem;
  }
  .werkstatt-tier {
    display: grid;
    justify-items: stretch;
    gap: 0.25rem;
    padding: 0.3rem;
    border: 2px solid transparent;
    border-radius: 6px;
  }
  .werkstatt-rahmen {
    position: relative;
    display: grid;
    justify-items: center;
  }
  .werkstatt-namensfeld {
    width: 100%;
    padding: 0.2rem 0.45rem;
    font: inherit;
    font-size: var(--groesse-klein);
    text-align: center;
  }
  .werkstatt-tier.aktiv {
    border-color: var(--rote-tinte);
    background: var(--wasch);
  }
  .werkstatt-bild {
    display: block;
    width: 100%;
    padding: 0;
    border: none;
    border-radius: 4px;
    background: none;
    cursor: var(--zeiger-benutzen);
  }
  /* Der Name steht klein im Bild, damit beide Gründer auch in niedrigen Fenstern ganz zu sehen sind */
  .werkstatt-geschlecht {
    position: absolute;
    top: 0.3rem;
    left: 0.6rem;
    z-index: 2;
    pointer-events: none;
  }
  .werkstatt-wahl {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem 1rem;
    margin: 0.5rem 0 0.3rem;
  }
  .werkstatt-bild:focus-visible {
    outline: none;
    box-shadow: var(--fokus-ring);
  }
  /* Beide Gründer passen untereinander in die Höhe des Fensters (Seitenverhältnis 5 : 3) */
  .werkstatt-bild :global(.drachenbild) {
    width: min(100%, calc((100vh - 460px) / 2 * 5 / 3));
    margin-inline: auto;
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
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
  }

  .werkstatt-gene th,
  .werkstatt-gene td {
    padding: 0.2rem 0.3rem;
    border-bottom: 1px solid var(--tinte-hauch);
    text-align: left;
    vertical-align: middle;
  }
  .werkstatt-gene thead th {
    font-weight: 600;
  }
  .werkstatt-gene thead th:nth-child(2),
  .werkstatt-gene thead th:nth-child(3) {
    width: 32%;
  }
  .werkstatt-gene thead th:last-child {
    width: 4.5rem;
  }
  .werkstatt-name {
    font-weight: normal;
  }
  .werkstatt-gene select {
    width: 100%;
    font: inherit;
  }
  .werkstatt-gene .werkstatt-kosten {
    text-align: right;
    font-variant-numeric: var(--schrift-ziffern);
  }

  /* Smartphone quer (ADR 0066): beide Gründer nebeneinander; sie bleiben stehen, während rechts die Gene rollen */
  @media (hover: none) and (pointer: coarse) and (max-height: 500px) {
    .werkstatt {
      grid-template-columns: minmax(0, min(17rem, 40%)) minmax(0, 1fr);
      gap: 1rem;
    }
    .werkstatt-links {
      position: sticky;
      top: 0;
      gap: 0.3rem;
    }
    .werkstatt-paar {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.2rem;
    }
    .werkstatt-bild {
      padding-top: 1.3rem;
    }
    .werkstatt-bild :global(.drachenbild) {
      width: 100%;
    }
    .werkstatt-geschlecht {
      top: 0;
      left: 0.3rem;
    }
    .werkstatt-kopf {
      grid-template-columns: minmax(0, 1fr);
    }
    .werkstatt-name {
      overflow-wrap: anywhere;
    }
  }
</style>
