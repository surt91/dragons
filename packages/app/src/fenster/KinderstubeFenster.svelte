<!--
  Kinderstube (Bruthaus): die Jungtiere, die hier vom Verlassen des Nests bis zum Erwachsenwerden aufwachsen (ohne
  Box). Für das gewählte Tier: was der Spieler über es weiß – Vergleich mit dem Standard (`standardvergleich`),
  Eigenheiten, Bindung, Potenzial (mit Knochenleuchte) – und die drei Wege mit ihren Folgen: behalten (braucht eine
  Box, sonst Notunterbringung), an einen Halter vermitteln (Erlös, Ruf, bleibt in der Linie, eintragbar) oder beim
  Händler verkaufen (voller Preis, verlässt die Linie). Ohne Entscheidung zieht ein erwachsenes Jungtier nach der
  Bedenkzeit in den Stall.
-->
<script lang="ts">
  import {
    KINDERSTUBE, KOSTEN, VERMITTLUNG, ZUCHTBUCH, zuchtRuf, zuchtRufText, behalteJungtier, freieBoxen, kalender, kinderstubeInfo, pruefeBehalten, sichtbareInfo,
    standardvergleich, vermittleDrache, verkaufeDrache,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import DrachenKopf from '../lib/komponenten/DrachenKopf.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import WertZeile from '../lib/komponenten/WertZeile.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { drachenAussehen, kurzname } from '../raeume/hilfen.ts';
  import { attributName, formatAnteil, formatGold, geschlechtText, geschlechtZeichen, groessenFaktor, phaseName } from '../lib/texte.ts';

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
  let verkaufFragen = $state(false);
  const STUFE = { erfuellt: { zeichen: '✓', text: 'erfüllt' }, nah: { zeichen: '≈', text: 'nah' }, abweichend: { zeichen: '✗', text: 'weicht ab' } } as const;

  function vermitteln(id: string, name: string): void {
    spiel.tueMit((st) => vermittleDrache(st, id), (r) => `${name} lebt jetzt bei ${r.halter.name} in ${r.halter.ort} (${formatGold(r.erloes)}${r.rufAenderung > 0 ? `, Ruf +${r.rufAenderung}` : ''}).`);
    wahl = undefined;
  }
  function verkaufen(id: string, name: string): void {
    verkaufFragen = false;
    spiel.tueMit((st) => verkaufeDrache(st, id), (r) => `${name} verkauft für ${formatGold(r.erloes)}.`);
    wahl = undefined;
  }
  function behalten(id: string, name: string): void {
    spiel.tue((st) => behalteJungtier(st, id), `${name} zieht in den Stall.`);
    wahl = undefined;
  }
</script>

<Fenster art="holz" breite="voll" titel="Kinderstube" untertitel="{info.tiere.length} von {info.plaetze} {info.plaetze === 1 ? 'Platz' : 'Plätzen'} belegt" onschliessen={schliessen}>
  {#if !tier || !d || !sicht}
    <p>Die Kinderstube ist leer. Verlässt ein Schlüpfling das Nest (mit zwei Wochen), zieht er hier ein, solange ein Platz frei ist, und braucht bis zum Erwachsenwerden keine Box. Erst dann entscheidest du, ob er bleibt – über ein Tier, das du kennst.</p>
  {:else}
    {#if info.tiere.length > 1}
      <div class="reiter" role="tablist" aria-label="Jungtiere">
        {#each info.tiere as t (t.drachenId)}
          <button type="button" role="tab" aria-selected={t.drachenId === tier.drachenId} onclick={() => { wahl = t.drachenId; verkaufFragen = false; }}>
            {kurzname(s.drachen[t.drachenId]!)}{t.entscheidungFaellig ? ' – erwachsen' : ''}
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
            <p class="klein">{sicht.art} · {geschlechtZeichen(sicht.geschlecht)} {geschlechtText(sicht.geschlecht)} · {phaseName(tier.lebensphase)}, {tier.alterWochen} Wochen</p>
            {#if tier.entscheidungFaellig}
              <p class="frist"><Piktogramm name="uhr" /> <strong>Erwachsen – entscheide bis Woche {kalender(tier.entscheidungBis - 1).wocheImJahr}.</strong> Sonst zieht {kurzname(d)} in den Stall{tier.boxFrei ? '' : ' – ohne freie Box in die Notunterbringung'}.</p>
            {:else}
              <p class="klein">Noch {tier.wochenBisErwachsen} {tier.wochenBisErwachsen === 1 ? 'Woche' : 'Wochen'} bis zum Erwachsenwerden. Du kannst schon vorher entscheiden; danach bleiben {KINDERSTUBE.bedenkzeitWochen} Wochen Bedenkzeit.</p>
            {/if}
            <div class="reihe">
              {#if !d.benannt}<button class="knopf klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'name', drachenId: d.id })}><Piktogramm name="stift" /> Namen geben</button>{/if}
              <button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'zuwendung', zielId: d.id })}><Piktogramm name="herz" /> Zuwendung</button>
              <button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'steckbrief', drachenId: d.id })}>Steckbrief</button>
            </div>
          </div>
        </div>
        <section>
          <h3><Piktogramm name="herz" /> Wesen und Bindung</h3>
          <WertZeile name="Bindung: {sicht.bindung.name}" wert={{ art: 'exakt', wert: sicht.bindung.wert }} />
          <p class="klein">Stimmung: <strong>{sicht.stimmung.name}</strong></p>
          {#if !sicht.eigenheiten.festgelegt}
            <p class="klein leise">Eigenheiten zeigen sich, wenn das Jungtier halbstark wird.</p>
          {:else}
            <ul class="liste-schlicht klein">
              {#each sicht.eigenheiten.bekannt as e (e.id)}<li><strong>{e.name}</strong> – {e.beschreibung}</li>{/each}
              {#if sicht.eigenheiten.unbekannt > 0}<li class="leise">{sicht.eigenheiten.unbekannt} noch unbekannt</li>{/if}
            </ul>
          {/if}
          {#if sicht.potenzial}
            <p class="klein">Potenzial: {Object.entries(sicht.potenzial).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([a, w]) => `${attributName(a)} ${Math.round(w)}`).join(', ')}</p>
          {/if}
        </section>
      </div>
      <section class="standard">
        <h3><Piktogramm name="stern" /> Im Vergleich zum Standard</h3>
        {#if vergleich}
          <p class="klein"><strong>{formatAnteil(vergleich.standardtreue / 100)} Standardtreue</strong>, {vergleich.erfuellt} von {vergleich.zuchtziele} Zuchtzielen erfüllt.</p>
          <ul class="liste-schlicht klein merkmale">
            {#each vergleich.merkmale.filter((m) => m.zuchtziel) as m (m.merkmal)}
              <li class={m.stufe}><span class="zeichen" aria-hidden="true">{STUFE[m.stufe].zeichen}</span> <strong>{m.name}:</strong> {m.wert} <span class="leise">(Ideal {m.ideal} – {STUFE[m.stufe].text})</span></li>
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
          <li>zieht in den Stall und bleibt bei dir: Bindung, Starts, eigene Zucht</li>
          <li>{freieBoxen(s) > 0 ? `braucht eine Box – ${freieBoxen(s)} ${freieBoxen(s) === 1 ? 'ist' : 'sind'} frei` : `braucht eine Box – keine frei: Notunterbringung (${formatGold(KOSTEN.notunterbringung)} je Woche, schlechtere Stimmung)`}</li>
          <li>Unterhalt und Futter jede Woche</li>
        </ul>
        <Aktionsknopf grund={pruefeBehalten(s, d.id)} onclick={() => behalten(d.id, kurzname(d))}><Piktogramm name="stall" /> Behalten</Aktionsknopf>
      </article>
      <article class="weg">
        <h4><Piktogramm name="person" /> An einen Halter vermitteln</h4>
        <ul class="klein">
          <li>Erlös <strong>{formatGold(tier.vermittlungspreis)}</strong> (etwa {formatAnteil(VERMITTLUNG.preisAnteil)} des Händlerpreises), {#if zuchtRuf(s, VERMITTLUNG.ruf).ruf > 0}<strong>Ruf +{zuchtRuf(s, VERMITTLUNG.ruf).ruf}</strong>{:else}kein Ruf mehr <span class="leise">({zuchtRufText(s)})</span>{/if}</li>
          <li>lebt bei einem Halter und <strong>bleibt in deiner Linie</strong> – Briefe, Zuchtbuch ({ZUCHTBUCH.gebuehrJeJahr} Gold im Jahr){sicht.geschlecht === 'maennlich' ? ', eingetragen auch als Rückdecker' : ''}</li>
          <li>kostet sonst nichts; seine Schwerpunkte werden frei</li>
        </ul>
        <Aktionsknopf art="leise" grund={tier.vermittlungGrund} onclick={() => vermitteln(d.id, kurzname(d))}><Piktogramm name="person" /> Vermitteln ({formatGold(tier.vermittlungspreis)})</Aktionsknopf>
      </article>
      <article class="weg">
        <h4><Piktogramm name="waage" /> Beim Händler verkaufen</h4>
        <ul class="klein">
          <li>voller Händlerpreis: <strong>{formatGold(tier.verkaufspreis)}</strong></li>
          <li><strong>verlässt deine Linie</strong>: kein Zuchtbuch, keine Briefe, keine Rückdeckung</li>
          <li>seine Schwerpunkte werden frei</li>
        </ul>
        {#if verkaufFragen}
          <span class="reihe" role="group" aria-label="Verkauf bestätigen">
            <span class="klein">Wirklich verkaufen?</span>
            <button class="knopf klein" type="button" onclick={() => verkaufen(d.id, kurzname(d))}>Ja, für {formatGold(tier.verkaufspreis)}</button>
            <button class="knopf leise klein" type="button" onclick={() => (verkaufFragen = false)}>Nein</button>
          </span>
        {:else}
          <button class="knopf leise" type="button" onclick={() => (verkaufFragen = true)}><Piktogramm name="waage" /> Verkaufen …</button>
        {/if}
      </article>
    </div>

    {#if info.tiere.length > 1}
      <p class="klein leise">Ebenfalls hier: {info.tiere.filter((t) => t.drachenId !== tier.drachenId).map((t) => kurzname(s.drachen[t.drachenId]!)).join(', ')}.</p>
    {/if}
  {/if}
  {#snippet fuss()}
    {#if d}<DrachenKopf aussehen={drachenAussehen(s, d.id)} groesse={40} />{/if}
    <button class="knopf leise" type="button" onclick={() => oberflaeche.betrete('bruthaus')}>Zum Bruthaus</button>
    <button class="knopf" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>

<style>
  .kopf {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 1rem;
    align-items: center;
    padding: 0.5rem;
    border-radius: 8px;
    background: rgb(255 250 238 / 0.45);
  }
  .kopf.faellig {
    background: rgb(255 236 180 / 0.8);
    box-shadow: inset 0 0 0 2px var(--gold);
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
    border-radius: 8px;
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
