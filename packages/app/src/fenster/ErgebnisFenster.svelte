<!--
  Ergebnisse eines Festtags als Urkunde: alle eigenen Starts (selbst geführt bzw. vom Personal), je Platz, Preisgeld,
  Ruf (mit dem Hinweis, wenn der Ruf-Deckel der Liga ihn schluckt), Erfahrung und – bei einem Sieg in der Meisterschaft – der Meistertitel; für den selbst geführten Start mit
  Messstand die Erklärung über den Leistungskorridor (ADR 0002). Die Ranglisten lassen sich aufklappen (ältere als ein Spieljahr
  nur im Auszug: Podest und eigene Drachen, `ranglistenZeilen`).
-->
<script lang="ts">
  import { GAST_GESTUETE, festtag, meistertitel, ranglistenZeilen } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import type { KorridorAnzeige } from '../lib/fenster.ts';
  import { drachenAussehen, kurzname } from '../raeume/hilfen.ts';
  import { formatEins, formatGold } from '../lib/texte.ts';
  import { formatP } from '../lib/format.ts';

  /** Gastgestüte (ADR 0017) laufen mit, zählen aber nicht in der Jahreswertung: Info-Zeichen am Gestüt. */
  const GAESTE = new Set(GAST_GESTUETE.map((g) => g.name));

  interface Props {
    festtagId: string;
    korridore?: Readonly<Record<string, KorridorAnzeige>>;
    schliessen: () => void;
  }

  let { festtagId, korridore = {}, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const name = $derived.by(() => {
    try {
      return festtag(festtagId).name;
    } catch {
      return 'Festtag';
    }
  });
  const ergebnisse = $derived(s.wettbewerb.ergebnisse.filter((e) => e.festtag === festtagId).sort((a, b) => (a.fuehrung === 'selbst' ? -1 : 0) - (b.fuehrung === 'selbst' ? -1 : 0)));
  const sieg = $derived(ergebnisse.some((e) => e.platz === 1));
  /** Wie der Betreff der Siegerurkunde im Kern: „Siegerurkunde für <Rufname>“. */
  const sieger = $derived(ergebnisse.filter((e) => e.platz === 1).map((e) => (s.drachen[e.drachenId] ? kurzname(s.drachen[e.drachenId]!) : e.drachenId)).join(' und '));
  const anteil = (k: KorridorAnzeige, x: number) => Math.max(0, Math.min(1, (x - k.min) / Math.max(0.1, k.max - k.min)));
  const PLATZ = ['Gold', 'Silber', 'Bronze'];
</script>

<Fenster breite="breit" titel={sieg ? `Siegerurkunde für ${sieger}` : `Ergebnisse: ${name}`} untertitel={sieg ? name : undefined} onschliessen={schliessen}>
  {#if ergebnisse.length === 0}
    <p>Noch keine Ergebnisse an diesem Festtag.</p>
  {/if}
  <div class="liste-schlicht starts">
    {#each ergebnisse as e, i (e.startId)}
      {@const d = s.drachen[e.drachenId]}
      {@const k = korridore[e.startId]}
      {@const rangliste = ranglistenZeilen(e)}
      <article class="start" class:selbst={e.fuehrung === 'selbst'}>
        <div class="kopf">
          {#if d}<DrachenBild aussehen={drachenAussehen(s, d.id)} alt="" groesse="mini" grund="keiner" />{/if}
          <div>
            <p class="titel"><strong>{d ? kurzname(d) : e.drachenId}</strong> bei „{e.veranstaltung}“</p>
            <p class="platz">
              {#if e.platz <= 3}<span class="medaille m{e.platz}" aria-hidden="true">{e.platz}</span>{/if}
              <strong>Platz {e.platz} von {e.teilnehmer}</strong>{e.platz <= 3 ? ` (${PLATZ[e.platz - 1]})` : ''}
              <span class="klein leise">
                · {#if e.fuehrung === 'selbst'}selbst geführt<Info von="selbstFuehren" /> · {#if e.quelleP === 'assistenz'}Assistenzmodus{:else}Leistung {formatP(e.p)}<Info von="leistung" />{/if}{:else}vom Personal geführt{/if}
              </span>
            </p>
            {#if e.meisterschaft && e.platz === 1}
              <p class="meister"><span aria-hidden="true">★</span> {meistertitel(e.liga, e.disziplin)} – Titel für ein Jahr!<Info von="meisterschaft" /></p>
            {/if}
          </div>
        </div>
        <p class="reihe klein">
          <span class="abzeichen glut"><Piktogramm name="muenze" /> {e.preisgeld > 0 ? `+${formatGold(e.preisgeld)}` : 'kein Preisgeld'}</span>
          {#if e.einbehalten}<span class="abzeichen">Startgebühr −{formatGold(e.einbehalten)}</span>{/if}
          <span class="abzeichen see"><Piktogramm name="stern" /> Ruf {e.rufAenderung > 0 ? `+${e.rufAenderung}` : 'unverändert'}{#if i === 0}<Info von="ruf" />{/if}</span>
          <span class="abzeichen">Erfahrung +{formatEins(e.erfahrung)}{#if i === 0}<Info von="erfahrung" />{/if}</span>
          {#if e.fuehrung === 'selbst'}<span class="abzeichen moos"><Piktogramm name="herz" /> Bindung gestärkt<Info von="bindung" /></span>{/if}
        </p>
        {#if e.rufGedeckelt}<p class="klein leise">{e.rufAenderung > 0 ? 'Mehr Ruf bringt diese Liga nicht' : 'Diese Liga bringt dir keinen Ruf mehr'}<Info von="rufGrenze" />.</p>
        {:else if e.rufAmFesttagVergeben}<p class="klein leise">Ruf gab es heute schon für einen besseren Platz<Info von="rufFesttag" />.</p>{/if}
        {#if k}
          <p class="klein">Basiswert {formatEins(k.basiswert)} · Korridor {formatEins(k.min)}–{formatEins(k.max)}<Info von="korridor" /> · Ergebnis <strong>{formatEins(e.ergebnis)}</strong></p>
          <div class="korridor" aria-hidden="true"><span class="marke" style:left="{anteil(k, e.ergebnis) * 100}%"></span></div>
        {/if}
        <details class="klein">
          <summary>Rangliste{rangliste.gekuerzt ? ' (Auszug)' : ''}</summary>
          <table class="tabelle">
            <thead><tr><th scope="col">Platz</th><th scope="col">Drache</th><th scope="col">Gestüt</th><th scope="col">Ergebnis</th></tr></thead>
            <tbody>
              {#each rangliste.zeilen as z, i (i)}
                {#if z.lueckeDavor}<tr class="luecke" aria-hidden="true"><td colspan="4">…</td></tr>{/if}
                <tr class:eigen={z.eintrag.eigen}><td>{z.platz}.</td><th scope="row">{z.eintrag.name}{#if z.eintrag.eigen}<span class="unsichtbar"> (dein Drache)</span>{/if}</th><td>{z.eintrag.gestuet}{#if GAESTE.has(z.eintrag.gestuet) && i === rangliste.zeilen.findIndex((x) => GAESTE.has(x.eintrag.gestuet))}<Info von="gastgestuet" />{/if}</td><td class="ziffern">{formatEins(z.eintrag.ergebnis)}</td></tr>
              {/each}
              {#if rangliste.lueckeDanach}<tr class="luecke" aria-hidden="true"><td colspan="4">…</td></tr>{/if}
            </tbody>
          </table>
          {#if rangliste.gekuerzt}<p class="leise">Auszug: Podest und deine Drachen von {e.teilnehmer} Teilnehmern.</p>{/if}
        </details>
      </article>
    {/each}
  </div>
  {#snippet fuss()}
    <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'jahreswertung' })}>Jahreswertung</button>
    <button class="knopf leise" type="button" onclick={() => oberflaeche.ersetze({ art: 'anschlagbrett' })}>Zum Anschlagbrett</button>
    <button class="knopf" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>

<style>
  .starts {
    gap: 0.9rem;
  }
  .start {
    display: grid;
    gap: 0.35rem;
    padding: 0.6rem 0.8rem;
    border-radius: 0;
    border: 0;
    background: rgb(255 251 238 / 0.85);
    box-shadow: 0 0 0 1px rgb(110 80 40 / 0.4), 0 1px 2px rgb(40 25 10 / 0.25);
  }
  /* selbst geführter Start: rote Doppellinie wie die gewählte Karte */
  .start.selbst {
    box-shadow: 0 0 0 3px var(--rote-tinte), 0 0 0 4.5px #fffdf6, 0 0 0 5.5px var(--rote-tinte);
  }
  .start p {
    margin: 0;
  }
  .kopf {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.8rem;
    align-items: center;
  }
  .platz {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    align-items: center;
  }
  .medaille {
    display: inline-grid;
    place-items: center;
    width: 1.6rem;
    height: 1.6rem;
    border-radius: 50%;
    font-family: var(--schrift-text);
    font-weight: 700;
    font-size: 0.85rem;
    color: var(--tinte);
  }
  /* Medaillen: flache Lasur mit Tintenrand */
  .m1 { background: radial-gradient(circle at 40% 35%, #f6e2a0, #e2bc58); box-shadow: inset 0 0 0 1.2px #6e5010; }
  .m2 { background: radial-gradient(circle at 40% 35%, #f4f2ec, #c9c8c2); box-shadow: inset 0 0 0 1.2px #5e6064; }
  .m3 { background: radial-gradient(circle at 40% 35%, #f2d2b2, #d29a6a); box-shadow: inset 0 0 0 1.2px #6e4420; }
  .meister {
    font-weight: 700;
    color: var(--glut-tief);
  }
  .korridor {
    position: relative;
    height: 0.9rem;
    margin: 0.3rem 0 0.5rem;
    border-radius: 0;
    border: 1px solid rgb(42 31 22 / 0.55);
    background: repeating-linear-gradient(58deg, rgb(52 30 12 / 0.35) 0 1px, transparent 1px 5px), rgb(255 252 240 / 0.7);
  }
  .marke {
    position: absolute;
    top: 50%;
    width: 1.1rem;
    height: 1.1rem;
    transform: translate(-50%, -50%) rotate(45deg);
    background: var(--rote-tinte);
    border: 2px solid var(--papier-hell);
    border-radius: 1px;
  }
  summary {
    cursor: var(--zeiger-benutzen);
  }
  tr.luecke td {
    text-align: center;
    opacity: 0.6;
    padding-block: 0;
  }
</style>
