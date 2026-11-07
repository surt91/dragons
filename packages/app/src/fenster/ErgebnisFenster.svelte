<!-- Ergebnis eines Starts als Urkunde: Platz, Erklärung über den Leistungskorridor (ADR 0002), Rangliste. -->
<script lang="ts">
  import type { StartErgebnis, Startvorbereitung } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { formatEins, formatGold } from '../lib/texte.ts';
  import { formatP } from '../lib/format.ts';

  interface Props {
    ergebnis: StartErgebnis;
    vorbereitung: Startvorbereitung;
    schliessen: () => void;
  }

  let { ergebnis: e, vorbereitung: v, schliessen }: Props = $props();
  const anteil = $derived(Math.max(0, Math.min(1, (e.ergebnis - v.korridor.min) / Math.max(0.1, v.korridor.max - v.korridor.min))));
  const quelle = $derived(e.quelleP === 'coach' ? `${v.coach?.name ?? 'Coach'} (Coach)` : e.quelleP === 'assistenz' ? 'Assistenzmodus' : 'selbst gespielt');
</script>

<Fenster art="brief" titel={e.platz === 1 ? `Urkunde: ${v.drache.name} gewinnt!` : `Platz ${e.platz} von ${e.teilnehmer}`} onschliessen={schliessen}>
  <p><strong>{v.drache.name}</strong> bei „{v.veranstaltung.name}“: Platz {e.platz} von {e.teilnehmer}.</p>
  <ol class="erklaerung">
    <li>Basiswert aus dem Drachen: <strong>{formatEins(v.basiswert)}</strong></li>
    <li>Leistungskorridor: <strong>{formatEins(v.korridor.min)} bis {formatEins(v.korridor.max)}</strong></li>
    <li>p = <strong>{formatP(e.p)}</strong> ({quelle}) legt das Ergebnis fest: <strong>{formatEins(e.ergebnis)}</strong></li>
  </ol>
  <div class="korridor" aria-hidden="true"><span class="marke" style:left="{anteil * 100}%"></span></div>
  <p class="reihe klein">
    <span class="abzeichen glut"><Piktogramm name="muenze" /> {e.preisgeld > 0 ? `+${formatGold(e.preisgeld)}` : 'kein Preisgeld'}</span>
    {#if e.einbehalten}<span class="abzeichen">Angeschriebenes Nenngeld −{formatGold(e.einbehalten)}{e.preisgeld > 0 ? ', vom Preisgeld einbehalten' : ', als Schuld abgebucht'}</span>{/if}
    <span class="abzeichen see"><Piktogramm name="stern" /> Ruf {e.rufAenderung > 0 ? `+${e.rufAenderung}` : 'unverändert'}</span>
    <span class="abzeichen">Erfahrung +{formatEins(e.erfahrung)}</span>
  </p>
  <table class="tabelle">
    <thead><tr><th scope="col">Platz</th><th scope="col">Drache</th><th scope="col">Gestüt</th><th scope="col">Ergebnis</th></tr></thead>
    <tbody>
      {#each e.rangliste as r, i (i)}
        <tr class:eigen={r.eigen}><td>{i + 1}.</td><th scope="row">{r.name}</th><td>{r.gestuet}</td><td class="ziffern">{formatEins(r.ergebnis)}</td></tr>
      {/each}
    </tbody>
  </table>
  {#snippet fuss()}
    <button class="knopf leise" type="button" onclick={() => oberflaeche.ersetze({ art: 'anschlagbrett' })}>Zum Anschlagbrett</button>
    <button class="knopf" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>

<style>
  .erklaerung {
    padding-left: 1.3rem;
    display: grid;
    gap: 0.3rem;
  }
  .korridor {
    position: relative;
    height: 1rem;
    margin: 0.6rem 0 1rem;
    border-radius: 999px;
    border: 1px solid rgb(90 62 30 / 0.45);
    background: linear-gradient(90deg, #e9d3a8, #f3e6c8 50%, #e9d3a8);
  }
  .marke {
    position: absolute;
    top: 50%;
    width: 1.3rem;
    height: 1.3rem;
    transform: translate(-50%, -50%) rotate(45deg);
    background: var(--glut);
    border: 2px solid var(--papier-hell);
    border-radius: 3px;
  }
  tr.eigen {
    background: var(--moos-hauch);
    font-weight: 700;
  }
</style>
