<!--
  Ergebnisse eines Festtags als Urkunde: alle eigenen Starts (selbst geführt bzw. vom Personal). Ein Ligakampf (ADR 0033)
  zeigt Ausgang, Bänder, Punkte, den Gegner und den Tabellenplatz danach, dazu die Siegprämie; keinen Platz, keine
  Rangliste und keine feinen Punkte. Sonst je Platz, Ergebnis in
  der Einheit der Disziplin (Rennzeit, Punkte, ADR 0021), ein Satz, was den Ausschlag gab, Preisgeld, Ruf (mit dem
  Hinweis, wenn der Ruf-Deckel der Liga ihn schluckt), Erfahrung und – bei einem Sieg in der Meisterschaft – der
  Meistertitel. Die Rangliste nennt die Werte aller Starter; beim selbst geführten Start ist sie offen. Kennzahlen
  (Führungsgüte, mit Messstand Basiswert und Korridor der Schau) stehen in der Aufschlüsselung. Ältere Ranglisten als ein
  Spieljahr nur im Auszug: Podest und eigene Drachen (`ranglistenZeilen`).
-->
<script lang="ts">
  import {
    ERFAHRUNGS_STUFEN, KAMPFLIGA, LIGAAUSGANG_NAMEN, LIGEN, type AushaengeschildImJahr, type RivaleId, type StartErgebnis, aushaengeschild, rivalenGestuet, baenderStand, ehrenplatz, eigenerLigaausgang, eigeneZeile, ergebnisWorte, festtag,
    gespeichertesErgebnisText, kalender, ligatabelle, meistertitel, ranglistenZeilen, startAusgangText, startzahlenSichtbar,
  } from '@drachen/kern';
  import { imDisziplin } from '../lib/disziplinen.ts';
  import AushaengeschildMarke from '../lib/komponenten/AushaengeschildMarke.svelte';
  import TurnierBaumTeil from '../lib/komponenten/TurnierBaumTeil.svelte';
  import { ordnungszahl, punkteText } from '../lib/texte.ts';
  import Fenster from './Fenster.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import Wertungsliste from '../lib/komponenten/Wertungsliste.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { drachenAussehen, kurzname } from '../raeume/hilfen.ts';
  import { formatEins, formatGold } from '../lib/texte.ts';
  import { formatP } from '../lib/format.ts';

  interface Props {
    festtagId: string;
    schliessen: () => void;
  }

  let { festtagId, schliessen }: Props = $props();
  const gemessen = $derived(startzahlenSichtbar(spiel.stand));
  const s = $derived(spiel.stand);
  const name = $derived.by(() => {
    try {
      return festtag(festtagId).name;
    } catch {
      return 'Festtag';
    }
  });
  const ergebnisse = $derived(s.wettbewerb.ergebnisse.filter((e) => e.festtag === festtagId).sort((a, b) => (a.fuehrung === 'selbst' ? -1 : 0) - (b.fuehrung === 'selbst' ? -1 : 0)));
  const sieg = $derived(ergebnisse.some((e) => ehrenplatz(e) === 1));
  /** Wie der Betreff der Siegerurkunde im Kern: „Siegerurkunde für <Rufname>“ (ein Ligakampf bringt keine Urkunde). */
  const sieger = $derived(ergebnisse.filter((e) => ehrenplatz(e) === 1).map((e) => (s.drachen[e.drachenId] ? kurzname(s.drachen[e.drachenId]!) : e.drachenId)).join(' und '));
  const anteil = (k: { min: number; max: number }, x: number) => Math.max(0, Math.min(1, (x - k.min) / Math.max(0.1, k.max - k.min)));
  const PLATZ = ['Gold', 'Silber', 'Bronze'];

  /** Das Aushängeschild, gegen das ein Ligakampf ging (gespeichert am Ergebnis), sonst `null`. */
  function aushaengeschildVon(e: StartErgebnis): { rivale: RivaleId; imJahr: AushaengeschildImJahr } | null {
    const g = e.ligakampf?.gegner;
    const imJahr = g?.aushaengeschild ? aushaengeschild(s.zufall.seed, g.rivale, kalender(e.woche).jahr) : null;
    return g && imJahr ? { rivale: g.rivale, imJahr } : null;
  }

  /** Tabellenplatz nach diesem Kampf, solange er der jüngste ist (in seiner Woche), sonst `null`. */
  function tabellenplatz(e: StartErgebnis): number | null {
    if (e.woche !== s.woche) return null;
    return eigeneZeile(ligatabelle(s, e.liga, kalender(e.woche).jahr)).rang;
  }
</script>

{#snippet fuehrung(e: StartErgebnis)}
  <span class="klein leise">
    · {#if e.fuehrung === 'selbst'}selbst geführt<Info von="selbstFuehren" />{#if e.quelleP === 'assistenz'} · Assistenzmodus<Info von="assistenzmodus" />{:else if e.quelleP === 'aufgegeben'} · aufgegeben<Info von="abgebrochen" />{/if}{:else}vom Personal geführt{/if}
  </span>
{/snippet}

<Fenster breite="breit" titel={sieg ? `Siegerurkunde für ${sieger}` : `Ergebnisse: ${name}`} untertitel={sieg ? name : undefined} onschliessen={schliessen}>
  {#if ergebnisse.length === 0}
    <p>Noch keine Ergebnisse an diesem Festtag.</p>
  {/if}
  <div class="liste-schlicht starts">
    {#each ergebnisse as e, i (e.startId)}
      {@const d = s.drachen[e.drachenId]}
      {@const k = gemessen ? e.korridor : undefined}
      {@const rangliste = ranglistenZeilen(e)}
      <article class="start" class:selbst={e.fuehrung === 'selbst'} data-startergebnis={e.startId}>
        <div class="kopf">
          {#if d}<DrachenBild aussehen={drachenAussehen(s, d.id)} alt="" groesse="mini" grund="keiner" />{/if}
          <div>
            <p class="titel"><strong>{d ? kurzname(d) : e.drachenId}</strong> bei „{e.veranstaltung}“</p>
            {#if e.turnier}
              <p class="platz">
                {#if e.platz !== undefined && e.platz <= 3}<span class="medaille m{e.platz}" aria-hidden="true">{e.platz}</span>{/if}
                <strong data-ergebnis={e.startId}>{startAusgangText(e)}</strong>
                {@render fuehrung(e)}
              </p>
            {:else if e.platz !== undefined}
              {@const platz = e.platz}
              <p class="platz">
                {#if platz <= 3}<span class="medaille m{platz}" aria-hidden="true">{platz}</span>{/if}
                <strong>Platz {platz} von {e.teilnehmer}</strong>{platz <= 3 ? ` (${PLATZ[platz - 1]})` : ''}
                <strong class="ergebnis ziffern" data-ergebnis={e.startId}>{gespeichertesErgebnisText(e, e.ergebnis)}</strong>
                {@render fuehrung(e)}
              </p>
            {:else}
              {@const a = eigenerLigaausgang(e)}
              {@const b = e.zweikampf?.baender ? baenderStand(e.zweikampf.baender) : null}
              {@const rang = tabellenplatz(e)}
              <p class="platz" data-ligaausgang={a}>
                <strong data-ergebnis={e.startId}>{LIGAAUSGANG_NAMEN[a]}</strong>
                {#if b}<strong class="ziffern">{b.gewonnen} : {b.verloren} Bänder</strong>{/if}
                <span>· {punkteText(KAMPFLIGA.punkte[a])}<Info von="kampfliga" /></span>
                {#if rang !== null}<span data-tabellenplatz={rang}>· jetzt {ordnungszahl(rang)} der {LIGEN[e.liga].bezeichnung}</span>{/if}
                {@render fuehrung(e)}
              </p>
            {/if}
            {#if e.ligakampf}
              {@const g = e.ligakampf.gegner}
              {@const schild = aushaengeschildVon(e)}
              <p class="zweikampf" data-zweikampf={e.startId}>
                <span>gegen</span>
                {#if schild}<AushaengeschildMarke rivale={schild.rivale} imJahr={schild.imJahr} kopf={24} />{:else}<strong>{g.name}</strong>{/if}
                <span class="leise">{rivalenGestuet(g.rivale)}</span>
                {#if e.platz !== undefined}<span>· {LIGAAUSGANG_NAMEN[eigenerLigaausgang(e)]}</span>{/if}
              </p>
            {/if}
            {#if e.blessurBis !== undefined}
              <p class="blessur" data-blessur={e.startId}><Piktogramm name="warnung" /> Blessur: geschont, ab Woche {kalender(e.blessurBis).wocheImJahr} wieder einsatzbereit<Info von="blessur" /></p>
            {/if}
            <p class="worte" data-worte={e.startId}>{ergebnisWorte(e).text}{#if i === 0}<Info von="ausschlag" />{/if}</p>
            {#if e.meisterschaft && ehrenplatz(e) === 1}
              <p class="meister">
                <span aria-hidden="true">★</span> {meistertitel(e.liga, e.disziplin)} – Titel für ein Jahr!<Info von="meisterschaft" />
                {#if e.turnier} · Turnierpokal<Info von="turnierpokal" />{/if}
              </p>
            {/if}
          </div>
        </div>
        <p class="reihe klein">
          {#if e.ligakampf}
            <span class="abzeichen glut" data-siegpraemie><Piktogramm name="muenze" /> {e.preisgeld > 0 ? `Siegprämie +${formatGold(e.preisgeld)}` : 'keine Siegprämie'}</span>
          {:else}
            <span class="abzeichen glut"><Piktogramm name="muenze" /> {e.preisgeld > 0 ? `+${formatGold(e.preisgeld)}` : 'kein Preisgeld'}</span>
          {/if}
          {#if e.einbehalten}<span class="abzeichen">Startgebühr −{formatGold(e.einbehalten)}</span>{/if}
          {#if !e.ligakampf}<span class="abzeichen see"><Piktogramm name="stern" /> Ruf {e.rufAenderung > 0 ? `+${e.rufAenderung}` : 'unverändert'}{#if i === 0}<Info von="ruf" />{/if}</span>{/if}
          <span class="abzeichen">Erfahrung +{formatEins(e.erfahrung)}{#if i === 0}<Info von="erfahrung" />{/if}</span>
          {#if e.neueStufe !== undefined}<span class="abzeichen moos" data-neue-stufe>Jetzt {ERFAHRUNGS_STUFEN[e.neueStufe]?.name.toLowerCase()} {imDisziplin(e.disziplin)}</span>{/if}
          {#if e.fuehrung === 'selbst' && e.quelleP !== 'aufgegeben'}<span class="abzeichen moos"><Piktogramm name="herz" /> Bindung gestärkt<Info von="bindung" /></span>{/if}
        </p>
        {#if e.rufGedeckelt}<p class="klein leise">{e.rufAenderung > 0 ? 'Mehr Ruf bringt diese Liga nicht' : 'Diese Liga bringt dir keinen Ruf mehr'}<Info von="rufGrenze" />.</p>
        {:else if e.rufAmFesttagVergeben}<p class="klein leise">Ruf gab es heute schon für einen besseren Platz<Info von="rufFesttag" />.</p>{/if}
        {#if e.turnier}
          <details class="klein" open={e.fuehrung === 'selbst'}>
            <summary>Turnierbaum</summary>
            <TurnierBaumTeil teilnehmer={e.turnier.teilnehmer} spiele={e.turnier.spiele} />
          </details>
        {:else if rangliste.zeilen.length > 0}
          <details class="klein" open={e.fuehrung === 'selbst' && !rangliste.gekuerzt}>
            <summary>Rangliste{rangliste.gekuerzt ? ' (Auszug)' : ''}</summary>
            <Wertungsliste wertung={e} zeilen={rangliste.zeilen} lueckeDanach={rangliste.lueckeDanach} feld={{ seed: s.zufall.seed, veranstaltungId: e.veranstaltungId }} />
            {#if rangliste.gekuerzt}<p class="leise">Auszug: Podest und deine Drachen von {e.teilnehmer} Teilnehmern.</p>{/if}
          </details>
        {/if}
        {#if e.quelleP !== 'assistenz'}
          <details class="klein">
            <summary>Aufschlüsselung</summary>
            <p>Führungsgüte {formatP(e.p)}<Info von="fuehrungsguete" /></p>
            {#if k && e.basiswert !== undefined}
              <p>Basiswert {formatEins(e.basiswert)} · Korridor {formatEins(k.min)}–{formatEins(k.max)}<Info von="korridor" /></p>
              <div class="korridor" aria-hidden="true"><span class="marke" style:left="{anteil(k, e.ergebnis) * 100}%"></span></div>
            {/if}
          </details>
        {/if}
      </article>
    {/each}
  </div>
  {#snippet fuss()}
    <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'jahreswertung' })}>Jahreswertung</button>
    <button class="knopf leise" type="button" onclick={() => oberflaeche.ersetze({ art: 'anschlagbrett' })}>Zum Anschlagbrett</button>
    <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>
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
  .zweikampf {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem;
    align-items: center;
  }
  .blessur {
    color: var(--fehler);
    font-weight: 600;
  }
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
  .ergebnis {
    font-family: var(--schrift-titel);
    font-size: var(--groesse-gross);
    color: var(--glut-tief);
  }
</style>
