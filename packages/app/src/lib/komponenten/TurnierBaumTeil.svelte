<!--
  K.-o.-Turnierbaum für das Kampfturnier zur Kampfmeisterschaft (ADR 0034): drei Spalten (Viertelfinale → Halbfinale → Finale).
  Gemeinsamer Baustein für das Turnierfenster vor den Kämpfen (`MinispielFenster`) und das Ergebnisfenster (`ErgebnisFenster`).
  Haken: `data-turnierbaum`, `data-turnier-runde`, `data-turnier-match`, `data-turnier-aktiv`.
-->
<script lang="ts">
  import {
    TURNIERRUNDE, TURNIERRUNDEN, type TurnierMatch, type TurnierTeilnehmer, type Turnierrunde,
  } from '@drachen/kern';

  interface Props {
    readonly teilnehmer: readonly TurnierTeilnehmer[];
    readonly spiele: readonly TurnierMatch[];
    readonly aktiveRunde?: Turnierrunde;
  }

  let { teilnehmer, spiele, aktiveRunde }: Props = $props();

  const SOLL_PAARE: Readonly<Record<Turnierrunde, number>> = {
    viertelfinale: 4,
    halbfinale: 2,
    finale: 1,
  };

  function spieleFuer(runde: Turnierrunde): readonly (TurnierMatch | null)[] {
    const da = spiele.filter((m) => m.runde === runde).sort((a, b) => a.paarung - b.paarung);
    const soll = SOLL_PAARE[runde];
    return Array.from({ length: soll }, (_, i) => da.find((m) => m.paarung === i) ?? null);
  }

  function istAktiv(m: TurnierMatch): boolean {
    if (!aktiveRunde || m.runde !== aktiveRunde || m.sieger !== undefined) return false;
    return Boolean(teilnehmer[m.teilnehmer[0]]?.eigen || teilnehmer[m.teilnehmer[1]]?.eigen);
  }
</script>

<div class="turnierbaum" data-turnierbaum>
  {#each TURNIERRUNDEN as runde (runde)}
    <section class="turnier-spalte" data-turnier-runde={runde} aria-label={TURNIERRUNDE[runde].name}>
      <h4>{TURNIERRUNDE[runde].name}</h4>
      <div class="turnier-matches" class:hf={runde === 'halbfinale'} class:finale={runde === 'finale'}>
        {#each spieleFuer(runde) as m, i (i)}
          {#if m}
            {@const aktiv = istAktiv(m)}
            <article
              class="turnier-match"
              class:aktiv
              data-turnier-match="{runde}:{m.paarung}"
              data-turnier-aktiv={aktiv ? '' : undefined}
            >
              {#each [0, 1] as const as side (side)}
                {@const t = teilnehmer[m.teilnehmer[side]]}
                {@const gewinner = m.sieger === side}
                {@const verlierer = m.sieger !== undefined && m.sieger !== side}
                {#if t}
                  <div class="turnier-seite" class:eigen={t.eigen} class:sieger={gewinner} class:verlierer={verlierer}>
                    <span class="turnier-seed ziffern" title="Setzplatz {t.setzplatz}">#{t.setzplatz}</span>
                    <span class="turnier-wer">
                      <strong>{t.name}</strong>
                      <span class="klein leise">{t.gestuet}</span>
                    </span>
                    <span class="turnier-band ziffern">
                      {#if m.lp}
                        {m.lp[side] === 0 ? 'K. o.' : `${m.lp[side]} LP`}
                      {:else if m.baender}
                        {m.baender[side]}
                      {/if}
                    </span>
                  </div>
                {/if}
              {/each}
              {#if m.lp && m.gaenge}<p class="turnier-nv klein leise">{m.gaenge} {m.gaenge === 1 ? 'Gang' : 'Gänge'}</p>{:else if m.verlaengerung}<p class="turnier-nv klein leise">n. V.</p>{/if}
            </article>
          {:else}
            <article class="turnier-match offen" data-turnier-match="{runde}:{i}">
              <p class="klein leise">offen</p>
            </article>
          {/if}
        {/each}
      </div>
    </section>
  {/each}
</div>

<style>
  .turnierbaum {
    display: grid;
    grid-template-columns: repeat(3, minmax(11rem, 1fr));
    gap: 0.7rem;
    align-items: stretch;
  }
  .turnier-spalte {
    display: grid;
    grid-template-rows: auto 1fr;
    gap: 0.35rem;
  }
  .turnier-spalte h4 {
    margin: 0;
    font-size: 0.9rem;
    color: var(--tinte-leise);
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  .turnier-matches {
    display: grid;
    gap: 0.45rem;
    align-content: space-around;
  }
  .turnier-match {
    display: grid;
    gap: 0.15rem;
    padding: 0.3rem 0.45rem;
    background: var(--papier-hell);
    border: 1px solid var(--tinte-hauch);
  }
  .turnier-match.aktiv {
    border: 2px solid var(--rote-tinte);
    box-shadow: 0 0 0 2px var(--glut-hauch);
  }
  .turnier-match.offen {
    min-height: 2.8rem;
    place-items: center;
    border-style: dashed;
    background: var(--papier);
  }
  .turnier-match.offen p {
    margin: 0;
  }
  .turnier-seite {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 0.35rem;
    align-items: baseline;
    font-size: 0.85rem;
  }
  .turnier-seite.eigen strong {
    color: var(--rote-tinte);
  }
  .turnier-seite.sieger strong {
    text-decoration: underline;
    text-decoration-color: var(--tinte-leise);
    text-underline-offset: 0.15em;
  }
  .turnier-seite.verlierer {
    color: var(--tinte-leise);
  }
  .turnier-seed {
    color: var(--tinte-leise);
    font-size: 0.75rem;
  }
  .turnier-wer {
    display: grid;
    line-height: 1.15;
  }
  .turnier-band {
    font-weight: 700;
    min-width: 1ch;
    text-align: right;
  }
  .turnier-nv {
    margin: 0;
    text-align: right;
    font-style: italic;
  }
</style>
