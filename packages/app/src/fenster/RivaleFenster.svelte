<!--
  Dossier eines Rivalen (ADR 0027, ADR 0030; früher „Rivalen-Karte“), aus dem Aktenschrank im Kontor: links das Porträt des Züchters (Platzhalter, bis es gemalt ist), daneben sein Text, sein
  aktuelles Aushängeschild groß mit Laufbahn und Eltern, der Nachfolger im letzten Jahr, die Bilanz gegen das eigene
  Gestüt mit den letzten Begegnungen und die früheren Aushängeschilder. Hinter dem Namen des Gestüts unter dem Porträt
  steht klein das Siegel, mit dem der Züchter seine Briefe siegelt, mit Bändern wie auf den Briefen (ohne Bänder schnitt
  der Zuschnitt das Wachs unten ab, Spieltest 2, Nr. 13). Alles kommt aus `rivalenKarte` im Kern. Eine
  Akte gibt es erst, wenn das Gestüt dem Rivalen begegnet ist (`rivaleBegegnet`); vorher sagt das Fenster nur das.
  Haken: `data-rivalenkarte`, `data-bilanz`, `data-verhaeltnis`, `data-zuchttausch`, `data-frueher`.
-->
<script lang="ts">
  import {
    ARTEN, AUSHAENGESCHILD, type Ausgang, DISZIPLIN_NAMEN, LAUFBAHN, LIGEN, type RivaleId, kalender, JAHRESZEIT_NAMEN, rivaleBegegnet,
    rivalenKarte, rivalenVerhaeltnis, rivalenVorstellung, tauschGrund,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Portraet from './Portraet.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import DrachenKopf from '../lib/komponenten/DrachenKopf.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { anzahl, bilanzText, geschlechtText } from '../lib/texte.ts';
  import { zuechterBild } from './hilfen.ts';
  import Siegel from '../lib/komponenten/Siegel.svelte';
  import { rivalenSiegel } from '../lib/komponenten/siegel.ts';

  interface Props {
    rivaleId: RivaleId;
    schliessen: () => void;
  }

  let { rivaleId, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const k = $derived(rivaleBegegnet(s, rivaleId) ? rivalenKarte(s, rivaleId) : null);
  const vorstellung = $derived(k ? rivalenVorstellung(s, rivaleId) : null);
  const verhaeltnis = $derived(rivalenVerhaeltnis(s, rivaleId));
  /** Zurück in den Aktenschrank: liegt er darunter, nur schließen. */
  const zumAktenschrank = (): void => {
    if (oberflaeche.fenster.at(-2)?.art === 'aktenschrank') schliessen();
    else oberflaeche.ersetze({ art: 'aktenschrank' });
  };
  const siegel = $derived(rivalenSiegel(rivaleId));
  /** Wie eine Begegnung ausging, aus Sicht des eigenen Gestüts. */
  const AUSGANG = {
    sieg: 'du vorn', niederlage: 'er vorn', gleichauf: 'gleichauf',
  } as const satisfies Record<Ausgang, string>;
  const wann = (woche: number): string => {
    const d = kalender(woche);
    return `${JAHRESZEIT_NAMEN[d.jahreszeit]}, Jahr ${d.jahr}`;
  };
</script>

{#if k}
  {@const a = k.aktuell}
  <Fenster breite="breit" titel={k.zuechterName} untertitel="Dossier · {k.gestuet} · {k.zuechter.rolle}" onschliessen={schliessen}>
    {#snippet portraet()}<Portraet name={k.zuechterName} rolle={k.gestuet} bild={zuechterBild(k.id)}>
        {#snippet marke()}{#if siegel}<span class="rivale-siegel" data-kartensiegel={k.id}><Siegel {siegel} groesse="2.4rem" /></span>{/if}{/snippet}
      </Portraet>
    {/snippet}
    <div class="rivalenkarte" data-rivalenkarte={k.id}>
      <p class="rivale-rede">{k.zuechter.beschreibung}</p>
      {#if vorstellung}<p class="klein leise" data-erstbegegnung>Erste Begegnung: {vorstellung.anlassLabel} · {wann(vorstellung.begegnung.woche)}</p>{/if}
      {#if verhaeltnis}
        <p class="klein" data-verhaeltnis={verhaeltnis.stufe}><Piktogramm name="herz" /> Verhältnis: <strong>{verhaeltnis.name}</strong><Info von="verhaeltnis" />{#if verhaeltnis.naechste}<span class="leise">&nbsp;· noch {anzahl(verhaeltnis.naechste.fehlen, 'Punkt', 'Punkte')} bis {verhaeltnis.naechste.name}</span>{/if}</p>
        {@const zu = tauschGrund(s, rivaleId)}
        <p class="klein rivale-tausch" data-zuchttausch={zu === null ? 'offen' : 'zu'}>
          <span><Piktogramm name="ei" /> Zuchttausch<Info von="zuchttausch" />:</span>
          {#if zu}<span class="leise">{zu}</span>
          {:else}<button class="knopf klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'zuchttausch', rivaleId })}>Ei tauschen</button>{/if}
        </p>
      {/if}

      <section class="rivale-schild" aria-label="Aushängeschild">
        <h3><Piktogramm name="stern" /> Aushängeschild<Info von="aushaengeschild" /></h3>
        <div class="rivale-schildzeile">
          <DrachenBild aussehen={a.aussehen} alt="{a.schild.name}, {ARTEN[a.schild.art].name}" groesse="klein" grund="aquarell" />
          <dl class="steckbrief">
            <dt>Name</dt><dd><strong>{a.schild.name}</strong></dd>
            <dt>Art</dt><dd>{ARTEN[a.schild.art].name}, {geschlechtText(a.schild.geschlecht)}</dd>
            <dt>Laufbahn</dt><dd data-laufbahn={a.phase}>{LAUFBAHN[a.phase].name} · Jahr {a.laufbahnJahr} von {AUSHAENGESCHILD.jahre}</dd>
            <dt>Tritt an</dt><dd>{LIGEN[a.liga].bezeichnung} · {DISZIPLIN_NAMEN[a.schild.disziplin]}</dd>
            <dt>Herkunft</dt><dd>{a.schild.eltern ? `Nachkomme von ${a.schild.eltern.vorgaenger} und ${a.schild.eltern.partner}` : 'Begründer der Linie'}</dd>
          </dl>
        </div>
        {#if k.nachfolger}
          {@const n = k.nachfolger}
          <p class="rivale-nachfolger klein" data-nachfolger>
            <DrachenKopf aussehen={n.aussehen} groesse={44} />
            <span>Im nächsten Jahr folgt <strong>{n.schild.name}</strong>, ein Nachkomme von {a.schild.name}, zuerst in der {LIGEN[n.liga].bezeichnung}.</span>
          </p>
        {/if}
      </section>

      <section aria-label="Bilanz" data-bilanz>
        <h3><Piktogramm name="waage" /> Bilanz gegen dein Gestüt<Info von="rivalenBilanz" /></h3>
        {#if k.bilanz.begegnungen === 0}
          <p class="leise">Ihr seid euch noch nicht begegnet.</p>
        {:else}
          <p class="ziffern">{bilanzText(k.bilanz)}</p>
          <ul class="liste-schlicht klein rivale-begegnungen">
            {#each k.bilanz.liste.slice(0, 5) as b (b.veranstaltungId)}
              <li class="ausgang-{b.ausgang}">
                {wann(b.woche)} · {LIGEN[b.liga][b.disziplin]}: {b.unserPlatz !== null ? `du Platz ${b.unserPlatz}, ` : 'Zweikampf gegen '}{b.drache}{b.seinPlatz !== null ? ` Platz ${b.seinPlatz}` : ''} – {AUSGANG[b.ausgang]}
              </li>
            {/each}
          </ul>
        {/if}
      </section>

      {#if k.frueher.length > 0}
        <section aria-label="Frühere Aushängeschilder" data-frueher>
          <h3><Piktogramm name="ahnen" /> Frühere Aushängeschilder</h3>
          <ul class="liste-schlicht rivale-frueher">
            {#each k.frueher as f (f.schild.generation)}
              <li><DrachenKopf aussehen={f.aussehen} groesse={48} gedaempft /><span><strong>{f.schild.name}</strong><br /><span class="klein leise">Jahr {Math.max(1, f.schild.vonJahr)} bis {f.schild.bisJahr}</span></span></li>
            {/each}
          </ul>
        </section>
      {/if}
    </div>
    {#snippet fuss()}
      <button class="knopf leise" type="button" onclick={zumAktenschrank}>Aktenschrank</button>
      <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>
    {/snippet}
  </Fenster>
{:else}
  <Fenster titel="Dossier" breite="schmal" onschliessen={schliessen}><p data-keine-akte>Über dieses Gestüt gibt es noch keine Akte.</p></Fenster>
{/if}

<style>
  /* Siegel des Gestüts klein hinter seinem Namen unter dem Porträt */
  .rivale-siegel {
    display: inline-block;
    vertical-align: middle;
    margin-left: 0.3rem;
  }
  .rivalenkarte {
    display: grid;
    gap: 0.6rem;
  }
  .rivalenkarte h3 {
    display: flex;
    gap: 0.4rem;
    align-items: center;
    margin: 0.2rem 0 0.3rem;
  }
  .rivale-rede {
    margin: 0;
    font-family: var(--schrift-titel);
    font-style: italic;
    font-size: 1.05em;
  }
  .rivale-tausch {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem 0.5rem;
    align-items: center;
    margin: 0;
  }
  .rivale-schildzeile {
    display: flex;
    flex-wrap: wrap;
    gap: 0.8rem;
    align-items: center;
  }
  .rivale-nachfolger {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    margin: 0.3rem 0 0;
  }
  .rivale-begegnungen li {
    padding-block: 0.1rem;
  }
  .rivale-frueher {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem 1.2rem;
  }
  .rivale-frueher li {
    display: flex;
    gap: 0.4rem;
    align-items: center;
  }
</style>
