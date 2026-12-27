<!--
  Kinderstube (Bruthaus): die Jungtiere, die hier vom Verlassen des Nests bis zum Erwachsenwerden aufwachsen (ohne
  Box). Für das gewählte Tier: was der Spieler über es weiß – Vergleich mit dem Standard (`standardvergleich`),
  Eigenheiten, Bindung, Potenzial (mit Knochenleuchte) – und die drei Wege mit ihren Folgen: behalten (braucht eine
  Box, sonst Notunterbringung), an einen Halter vermitteln (Erlös, Ruf, Briefe vom Halter) oder beim
  Händler verkaufen (voller Preis, man hört nichts mehr). Ohne Entscheidung zieht ein erwachsenes Jungtier nach der
  Bedenkzeit in den Stall. Ohne Jungtiere ein schmales Fenster mit dem Weg zum Paarungsbuch.
-->
<script lang="ts">
  import {
    ARTEN, VERMITTLUNG, zuchtRuf, zuchtRufText, behalteJungtier, freieBoxen, kalender, kinderstubeInfo, pruefeBehalten, pruefeVerkauf, sichtbareInfo,
    standardvergleich, vermittleDrache, verkaufeDrache, verkaufsRuf,
    wunschzielStand,
  } from '@drachen/kern';
  import Wunschzielmarke from '../lib/komponenten/Wunschzielmarke.svelte';
  import ArtAngabe from '../lib/komponenten/ArtAngabe.svelte';
  import Fenster from './Fenster.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import DrachenKopf from '../lib/komponenten/DrachenKopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import WertZeile from '../lib/komponenten/WertZeile.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { drachenAussehen, kurzname } from '../raeume/hilfen.ts';
  import { anzahl, attributName, formatAnteil, formatGold, geschlechtText, geschlechtZeichen, groessenFaktor, phaseName, rufText, verkauftText } from '../lib/texte.ts';

  interface Props {
    drachenId?: string;
    schliessen: () => void;
  }

  let { drachenId, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const info = $derived(kinderstubeInfo(s));
  const anfangsWahl = (): string | undefined => drachenId;
  let wahl = $state<string | undefined>(anfangsWahl());
  const tier = $derived(info.tiere.find((t) => t.drachenId === wahl) ?? info.tiere.find((t) => t.entscheidungFaellig) ?? info.tiere[0]);
  const d = $derived(tier ? s.drachen[tier.drachenId] : undefined);
  const sicht = $derived(tier ? sichtbareInfo(s, tier.drachenId) : undefined);
  const vergleich = $derived.by(() => {
    if (!tier) return null;
    try {
      return standardvergleich(s, tier.drachenId);
    } catch {
      return null;
    }
  });
  /** Schwerpunkte, die beim Abgeben dieses Jungtiers für andere Drachen frei werden. */
  const schwerpunkteFrei = $derived(sicht ? `${anzahl(sicht.schwerpunkte.length, 'Schwerpunkt wird', 'Schwerpunkte werden')} für andere frei` : '');
  let verkaufFragen = $state(false);
  const STUFE = { erfuellt: { zeichen: '✓', text: 'erfüllt' }, nah: { zeichen: '≈', text: 'nah' }, abweichend: { zeichen: '✗', text: 'weicht ab' } } as const;

  function vermitteln(id: string, name: string): void {
    spiel.tueMit((st) => vermittleDrache(st, id), (r) => `${name} lebt jetzt bei ${r.halter.name} in ${r.halter.ort}. Erlös ${formatGold(r.erloes)}${r.rufAenderung > 0 ? `, Ruf +${r.rufAenderung}` : ''}.`);
    wahl = undefined;
  }
  function verkaufen(id: string, name: string): void {
    verkaufFragen = false;
    spiel.tueMit((st) => verkaufeDrache(st, id), (r) => verkauftText(name, r));
    wahl = undefined;
  }
  function behalten(id: string, name: string): void {
    spiel.tue((st) => behalteJungtier(st, id), `${name} zieht in den Stall.`);
    wahl = undefined;
  }
</script>

<Fenster breite={tier ? 'voll' : 'schmal'} titel="Kinderstube" untertitel="{info.tiere.length} von {anzahl(info.plaetze, 'Platz', 'Plätzen')} belegt" onschliessen={schliessen}>
  {#if !tier || !d || !sicht}
    <p data-kinderstube-leer>Hier wächst gerade kein Jungtier auf.<Info von="kinderstube" /></p>
  {:else}
    {#if info.tiere.length > 1}
      <div class="reiter" role="tablist" aria-label="Jungtiere">
        {#each info.tiere as t (t.drachenId)}
          <button type="button" role="tab" aria-selected={t.drachenId === tier.drachenId} onclick={() => { wahl = t.drachenId; verkaufFragen = false; }}>
            {kurzname(s.drachen[t.drachenId]!)}{t.entscheidungFaellig ? ' · erwachsen' : ''}
          </button>
        {/each}
      </div>
    {/if}

    <div class="oben">
      <div class="links">
        <div class="kopf" class:faellig={tier.entscheidungFaellig}>
          <DrachenBild aussehen={drachenAussehen(s, d.id)} alt={kurzname(d)} groesse="klein" skala={groessenFaktor(d, s.woche) / Math.max(0.01, d.endgroesse)} />
          <div>
            <h3 class="name">{kurzname(d)}</h3>
            <p class="klein"><ArtAngabe artanteile={sicht.artanteile} /> · {geschlechtZeichen(sicht.geschlecht)} {geschlechtText(sicht.geschlecht)} · {phaseName(tier.lebensphase)}, {tier.alterWochen} Wochen</p>
            <Wunschzielmarke stand={wunschzielStand(s, drachenAussehen(s, d.id))} info />
            {#if tier.entscheidungFaellig}
              <p class="frist"><Piktogramm name="uhr" /> <strong>Erwachsen: Entscheide bis Woche {kalender(tier.entscheidungBis - 1).wocheImJahr}.</strong><Info von="kinderstube" /></p>
              <p class="klein">Sonst zieht {kurzname(d)} {tier.boxFrei ? 'in den Stall' : 'ohne freie Box in die Notunterbringung'}.</p>
            {:else}
              <p class="klein">Noch {anzahl(tier.wochenBisErwachsen, 'Woche', 'Wochen')} bis zum Erwachsenwerden.<Info von="kinderstube" /></p>
            {/if}
            <div class="reihe">
              {#if !d.benannt}<button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'name', drachenId: d.id })}><Piktogramm name="stift" /> Namen geben</button>{/if}
              <button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'zuwendung', zielId: d.id })}><Piktogramm name="herz" /> Zuwendung</button>
              <button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'steckbrief', drachenId: d.id })}>Steckbrief</button>
              <button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'vergleich', drachenId: d.id })}><Piktogramm name="waage" /> Vergleichen</button>
            </div>
          </div>
        </div>
        <section>
          <h3><Piktogramm name="herz" /> Wesen und Bindung<Info von="bindung" /></h3>
          <WertZeile name="Bindung: {sicht.bindung.name}" wert={{ art: 'exakt', wert: sicht.bindung.wert }} />
          <p class="klein">Stimmung<Info von="stimmung" />: <strong>{sicht.stimmung.name}</strong></p>
          {#if !sicht.eigenheiten.festgelegt}
            <p class="klein leise">Eigenheiten<Info von="eigenheit" />: noch unbekannt.</p>
          {:else}
            <ul class="liste-schlicht klein">
              {#each sicht.eigenheiten.bekannt as e (e.id)}<li><strong>{e.name}</strong> – {e.beschreibung}</li>{/each}
              {#if sicht.eigenheiten.unbekannt > 0}<li class="leise">{sicht.eigenheiten.unbekannt} noch unbekannt</li>{/if}
            </ul>
          {/if}
          {#if sicht.potenzial}
            <p class="klein">Potenzial<Info von="potenzial" />: {Object.entries(sicht.potenzial).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([a, w]) => `${attributName(a)} ${Math.round(w)}`).join(', ')}</p>
          {/if}
        </section>
      </div>
      <section class="standard">
        <!-- Mischlinge misst der Kern am nächsten Standard der spielbaren Arten: den nennen -->
        {#if vergleich?.naechsterStandard}
          <h3><Piktogramm name="stern" /> Nächster Standard: {ARTEN[vergleich.art].name}<Info von="mischling" /></h3>
        {:else}
          <h3><Piktogramm name="stern" /> Im Vergleich zum Standard<Info von="standard" /></h3>
        {/if}
        {#if vergleich}
          <p class="klein"><strong>{formatAnteil(vergleich.standardtreue / 100)} Standardtreue</strong><Info von="standardtreue" />, {vergleich.erfuellt} von {vergleich.zuchtziele} Zuchtzielen erfüllt.</p>
          <ul class="liste-schlicht klein merkmale">
            {#each vergleich.merkmale.filter((m) => m.zuchtziel) as m (m.merkmal)}
              <li class={m.stufe}><span class="zeichen" aria-hidden="true">{STUFE[m.stufe].zeichen}</span> <strong>{m.name}:</strong> {m.wert} <span class="leise">· Ideal {m.ideal} · {STUFE[m.stufe].text}</span></li>
            {/each}
          </ul>
          <button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'standardtafel', drachenId: d.id })}>Standardtafel</button>
        {:else}
          <p class="klein leise">Für diese Art gibt es noch keinen Standard.</p>
        {/if}
      </section>
    </div>

    <h3>Drei Wege</h3>
    <div class="wege">
      <article class="weg">
        <h4><Piktogramm name="stall" /> Behalten</h4>
        <ul class="klein">
          <li>zieht in den Stall und bleibt bei dir</li>
          {#if freieBoxen(s) > 0}<li>braucht eine Box: {freieBoxen(s)} frei</li>{:else}<li>keine Box frei: Notunterbringung<Info von="notunterbringung" /></li>{/if}
          <li>kostet jede Woche Futter und Unterhalt</li>
        </ul>
        <Aktionsknopf grund={pruefeBehalten(s, d.id)} onclick={() => behalten(d.id, kurzname(d))}><Piktogramm name="stall" /> Behalten</Aktionsknopf>
      </article>
      <article class="weg">
        <h4><Piktogramm name="person" /> An einen Halter vermitteln<Info von="vermitteln" /></h4>
        <ul class="klein">
          <li>lebt dann bei <strong>{tier.halter.name}</strong> in {tier.halter.ort}</li>
          <li>du bekommst Briefe, wie es {kurzname(d)} geht</li>
          <li>Erlös <strong>{formatGold(tier.vermittlungspreis)}</strong></li>
          {#if zuchtRuf(s, VERMITTLUNG.ruf).ruf > 0}<li><strong>Ruf +{zuchtRuf(s, VERMITTLUNG.ruf).ruf}</strong></li>{:else}<li>kein Ruf<Info von="rufZucht" />: {zuchtRufText(s)}</li>{/if}
          {#if sicht.schwerpunkte.length > 0}<li>{schwerpunkteFrei}<Info von="schwerpunkt" /></li>{/if}
        </ul>
        <Aktionsknopf art="leise" grund={tier.vermittlungGrund} onclick={() => vermitteln(d.id, kurzname(d))}><Piktogramm name="person" /> Vermitteln</Aktionsknopf>
      </article>
      <article class="weg">
        <h4><Piktogramm name="waage" /> Beim Händler verkaufen<Info von="verkaufen" /></h4>
        <ul class="klein">
          <li>zieht weiter in die Fremde</li>
          <li>du hörst nichts mehr von {kurzname(d)}</li>
          <li>Erlös <strong>{formatGold(tier.verkaufspreis)}</strong></li>
          {#if verkaufsRuf(s, d.id) !== 0}<li data-verkauf-ruf><strong>{rufText(verkaufsRuf(s, d.id))}</strong></li>{/if}
          {#if sicht.schwerpunkte.length > 0}<li>{schwerpunkteFrei}<Info von="schwerpunkt" /></li>{/if}
        </ul>
        {#if verkaufFragen}
          <span class="reihe" role="group" aria-label="Verkauf bestätigen">
            <span class="klein">Wirklich verkaufen?</span>
            <button class="knopf moos klein" type="button" onclick={() => verkaufen(d.id, kurzname(d))}>Ja, für {formatGold(tier.verkaufspreis)}</button>
            <button class="knopf leise klein" type="button" onclick={() => (verkaufFragen = false)}>Nein</button>
          </span>
        {:else}
          <Aktionsknopf art="leise" grund={pruefeVerkauf(s, d.id)} onclick={() => (verkaufFragen = true)}><Piktogramm name="waage" /> Verkaufen …</Aktionsknopf>
        {/if}
      </article>
    </div>

    {#if info.tiere.length > 1}
      <p class="klein leise">Ebenfalls hier: {info.tiere.filter((t) => t.drachenId !== tier.drachenId).map((t) => kurzname(s.drachen[t.drachenId]!)).join(', ')}.</p>
    {/if}
  {/if}
  {#snippet fuss()}
    {#if d}<DrachenKopf aussehen={drachenAussehen(s, d.id)} groesse={40} />{/if}
    {#if tier}<button class="knopf leise" type="button" onclick={() => oberflaeche.betrete('bruthaus')}>Zum Bruthaus</button>
    {:else}<button class="knopf" type="button" onclick={() => oberflaeche.oeffne({ art: 'paarung' })}><Piktogramm name="herz" /> Paarungsbuch</button>{/if}
    <button class="knopf leise" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>

<style>
  .kopf {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 1rem;
    align-items: center;
    padding: 0.5rem;
    border-radius: 2px;
    background: rgb(255 250 238 / 0.45);
  }
  .kopf.faellig {
    background: rgb(248 232 190 / 0.8);
    box-shadow: inset 0 0 0 2px var(--rote-tinte);
  }
  .kopf p {
    margin: 0.15rem 0 0.4rem;
  }
  .name {
    margin: 0;
    font-size: 1.3rem;
  }
  .frist :global(svg) {
    vertical-align: -0.2em;
  }
  .oben {
    display: grid;
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
    gap: 0.5rem 1.6rem;
    align-items: start;
  }
  .standard h3 {
    margin-top: 0;
  }
  h3 {
    display: flex;
    gap: 0.4rem;
    align-items: center;
  }
  .merkmale {
    gap: 0.15rem;
    margin-bottom: 0.4rem;
  }
  .merkmale .zeichen {
    display: inline-block;
    width: 1em;
    font-weight: 700;
  }
  .merkmale .erfuellt .zeichen {
    color: var(--moos);
  }
  .merkmale .abweichend .zeichen {
    color: var(--glut-tief);
  }
  .wege {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.7rem;
  }
  .weg {
    display: grid;
    grid-template-rows: auto 1fr auto;
    gap: 0.3rem;
    padding: 0.6rem 0.8rem 0.8rem;
    border-radius: 2px;
    background: rgb(255 250 238 / 0.6);
    box-shadow: inset 0 0 0 1px rgb(110 80 40 / 0.3);
  }
  .weg h4 {
    display: flex;
    gap: 0.35rem;
    align-items: center;
    margin: 0;
    font-size: 1.02rem;
  }
  .weg ul {
    margin: 0;
    padding-left: 1.1rem;
    display: grid;
    gap: 0.2rem;
  }
</style>
