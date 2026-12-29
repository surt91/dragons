<!--
  Ausflug (besonderer Tag; Plan der Jahreszeit, Zuwendung): erst die Reisekarte mit den Zielen (Wald, Küste, Bergsee,
  Ruinen; im Flug ab „Verbunden“ weitere), dann die Szene mit zwei bis vier Wahlmöglichkeiten (A–D). Die Wahl führt zum
  Ergebnis (Text und Wirkungen). Solange sie aussteht, gehen „Weiter“ und weitere besondere Tage nicht – die Szene bleibt
  auch nach dem Schließen bzw. Laden erhalten.

  Eine Wahl, die nur manche Drachen haben (ADR 0032), steht nur da, wenn sie offen ist, mit dem Vermerk des Kerns
  („Weil Funkel mutig ist.“). Eine gesperrte Wahl nennt, was fehlt (Grund des Kerns). Eine Wahl mit Probe (ADR 0024) nennt Name und Art der Probe
  und wie es der Drache allein schaffte (leicht, machbar, schwer); dann gibt es zwei Wege: selbst spielen (Probe-Fenster
  mit dem Minispiel) oder den Drachen allein lassen.

  Geht an einem Ziel ein bekanntes Gerücht weiter (Spieltest 2, Nr. 31), steht dort „Gerücht nachgehen“, bei mehreren
  mit Auswahl (`geruechtSpuren`); der Ausflug führt dann sicher in die nächste Szene (`geheGeruechtNach`). Was fehlt,
  sagt der Sperrgrund des Kerns.
-->
<script lang="ts">
  import {
    type AusflugWahl, DISZIPLIN_NAMEN, type Lebensphase, type ProbeAufgabe, type ProbenAusfuehrung, type ProbenEinschaetzung, ausflugsProbe, ausflugsziele, beginneAusflug,
    besondereTage, geheGeruechtNach, geloesteBannstuecke, type GeruechtId, type GeruechtSpur, geruechtSpuren, kraemerGesuch, laufenderAusflug, lebensphase, pruefeAusflugswahl, type WahlIndex,
    waehleImAusflug,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Portraet from './Portraet.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import SzenenBild from '../lib/komponenten/SzenenBild.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { anzahl } from '../lib/texte.ts';
  import { SZENEN_LAGEN, ausflugSzeneBild, szenenbildInWoche, szenenbildLage } from '../raeume/ausfluege.ts';
  import { drachenAussehen, kurzname } from '../raeume/hilfen.ts';
  import { briefAbsaetze } from './hilfen.ts';
  import { PROBEN_ART } from '../minispiele/proben.ts';

  interface Props {
    drachenId: string;
    schliessen: () => void;
  }

  let { drachenId, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const szene = $derived(laufenderAusflug(s));
  /** Wahl, deren Probe im Minispiel begonnen und nicht beendet wurde (etwa durch Neuladen). */
  const begonnen = $derived(s.zuwendung.ausflug?.probeBegonnen);
  /** Während einer Szene gilt ihr Drache (auch wenn das Fenster für einen anderen geöffnet wurde). */
  const id = $derived(szene?.drachenId ?? drachenId);
  const d = $derived(s.drachen[id]);
  const ziele = $derived(d ? ausflugsziele(s, id) : []);
  const tage = $derived(besondereTage(s));
  const gesuch = $derived(kraemerGesuch(s));
  const spuren = $derived(d ? geruechtSpuren(s, id) : []);
  /** Gewähltes Gerücht je Ziel (bei mehreren am selben Ziel). */
  let spurWahl = $state<Partial<Record<string, GeruechtId>>>({});
  function spurAm(zielId: string): { alle: GeruechtSpur[]; gewaehlt: GeruechtSpur | null } {
    const alle = spuren.filter((x) => x.ziel === zielId);
    return { alle, gewaehlt: alle.find((x) => x.geruecht === spurWahl[zielId]) ?? alle[0] ?? null };
  }

  function los(zielId: string): void {
    spiel.tueMit((st) => beginneAusflug(st, id, zielId));
  }
  function nachgehen(geruecht: GeruechtId, zielId: string): void {
    spiel.tueMit((st) => geheGeruechtNach(st, id, geruecht, zielId));
  }
  function waehle(wahl: number, ausfuehrung?: ProbenAusfuehrung): void {
    const r = spiel.tueMit((st) => waehleImAusflug(st, wahl, ausfuehrung));
    if (r) oberflaeche.ersetze({ art: 'tag', ergebnis: r.ergebnis, ausflug: r.ergebnis });
  }
  /** Die Probe selbst spielen: Das Probe-Fenster tritt an die Stelle der Szene (zurück führt es hierher). */
  function spielen(wahl: WahlIndex): void {
    oberflaeche.ersetze({ art: 'probe', wahl });
  }

  /** Art der Probe in Worten: die Disziplin; „Karte lesen“ nennt schon ihr Name. */
  function probenArtText(p: NonNullable<AusflugWahl['probe']>): string | null {
    switch (p.art) {
      case 'rennen': case 'zielschiessen': case 'kampf': return DISZIPLIN_NAMEN[p.art];
      case 'karte': return null;
      default: return p.art satisfies never;
    }
  }
  const EINSCHAETZUNG = { leicht: 'leicht', machbar: 'machbar', schwer: 'schwer' } as const satisfies Record<ProbenEinschaetzung, string>;
  /** Wie es der Drache allein schaffte (aus dem Kern); beim Karte lesen gibt es keine Einschätzung. */
  function einschaetzungVon(a: ProbeAufgabe | null): ProbenEinschaetzung | null {
    if (!a) return null;
    switch (a.art) {
      case 'disziplin': return a.einschaetzung;
      case 'karte': return null;
      default: return a satisfies never;
    }
  }
  /** Beschriftung nach der Stelle in der gezeigten Liste: A, B, C, D. */
  const buchstabe = (stelle: number): string => String.fromCharCode(65 + stelle);
  const probenAufgaben = $derived(szene ? szene.wahl.map((w) => (w.probe ? ausflugsProbe(s, w.index) : null)) : []);
  const allein = $derived(probenAufgaben.map(einschaetzungVon));
  const bannGeloest = $derived(geloesteBannstuecke(s));
  /** Szenenbild (ADR 0032): 3:2-Kulisse mit passender Drachendarstellung (`ganz` | `nah` | `ohne`); `null`, solange die Szene noch keines hat. */
  const grundbild = $derived(szene ? ausflugSzeneBild(szene.bild, szene.ziel.id) : null);
  const szenenbild = $derived(grundbild ? szenenbildInWoche(grundbild, s.woche) : null);
  const szenenDrache = $derived(szenenbild ? SZENEN_LAGEN[szenenbildLage(szenenbild)].drache : 'ohne');
  const ODILA_PORTRAET = { bild: 'portraets/odila', name: 'Odila vom Bergsee', rolle: 'Chronistin' } as const;
  const JOST_PORTRAET = { bild: 'portraets/stallbursche', name: 'Stallbursche Jost', rolle: 'Stallbursche' } as const;
  /** Wiederkehrende Gesprächspersonen in Ausflugsszenen, die ihr eigenes Porträt tragen (Daten statt Fallunterscheidung). */
  const SZENEN_PORTRAET: Readonly<Record<string, { readonly bild: string; readonly name: string; readonly rolle: string }>> = {
    'odila-pfad': ODILA_PORTRAET,
    'odila-zeichen': ODILA_PORTRAET,
    'odila-stube': ODILA_PORTRAET,
    'odila-chronik': ODILA_PORTRAET,
    'odila-harfe': ODILA_PORTRAET,
    'odila-name': ODILA_PORTRAET,
    'glocke-giesshuette': ODILA_PORTRAET,
    'gruft-epilog': ODILA_PORTRAET,
    'gewoelbe-pforte': JOST_PORTRAET,
  };
  const begegnung = $derived(szene ? (SZENEN_PORTRAET[szene.szeneId] ?? null) : null);
  /** Relative Größe der Papierfigur vor der Szenenkulisse je Lebensphase – vollständig. */
  const FIGUR_SKALA = {
    schluepfling: 0.65, jungdrache: 0.72, halbstarker: 0.86, adult: 1, alt: 1,
  } as const satisfies Readonly<Record<Lebensphase, number>>;
  const figurSkala = $derived(d ? FIGUR_SKALA[lebensphase(d, s.woche)] : 1);
</script>

{#if d}
  <Fenster
    art="pergament"
    breite="breit"
    klasse={szenenbild ? 'szene szene-am-rand' : ''}
    titel={szene ? szene.titel : `Ausflug mit ${kurzname(d)}`}
    untertitel={szene ? `${szene.name} · ${szene.ziel.name}${szene.ziel.reiten ? ' (im Flug)' : ''}` : `Reisekarte · noch ${anzahl(tage.uebrig, 'besonderer Tag', 'besondere Tage')} übrig`}
    aufnahmen={szene?.aufnahmen}
    onschliessen={schliessen}
  >
    <div class="aufbau" class:mit-szene={szenenbild !== null}>
      {#if szenenbild}
        <div class="szenen-spalte">
          <SzenenBild
            bildId={szenenbild}
            aussehen={drachenAussehen(s, d.id)}
            alt={szenenDrache === 'ohne' && szene ? szene.titel : d.rufname}
            skala={figurSkala}
          />
          {#if begegnung}
            <div class="begegnung-portraet" data-begegnung-portraet={begegnung.bild}>
              <Portraet bild={begegnung.bild} name={begegnung.name} rolle={begegnung.rolle} />
            </div>
          {/if}
        </div>
      {:else}
        <DrachenBild aussehen={drachenAussehen(s, d.id)} alt={d.rufname} groesse="klein" />
      {/if}
      <div>
        {#if szene}
          {#each briefAbsaetze(szene.text) as a, i (i)}
            {#if a.art === 'absatz'}<p class="szenentext">{a.text}</p>{:else}<ul>{#each a.punkte as p, k (k)}<li>{p}</li>{/each}</ul>{/if}
          {/each}
          {#if begonnen !== undefined}
            <p data-probe-abgebrochen>Abgebrochen: Die Probe ist misslungen.<Info von="abgebrochen" /></p>
            <button class="knopf" type="button" onclick={() => waehle(begonnen, 'aufgegeben')} data-probe-werten>Weiter</button>
          {:else}
          <h3>Was tust du?</h3>
          <div class="wahl" data-ausflug-wahl>
            {#each szene.wahl as w, stelle (w.index)}
              {#if w.probe}
                {@const grund = pruefeAusflugswahl(s, w.index)}
                {@const art = probenArtText(w.probe)}
                {@const einschaetzung = allein[stelle] ?? null}
                {@const aufgabe = probenAufgaben[stelle] ?? null}
                <div class="wahl-probe" data-wahl-probe={w.index} data-probe-art={w.probe.art}>
                  <p class="wahl-text"><strong>{buchstabe(stelle)}</strong> {w.text}</p>
                  {#if w.geoeffnet}<p class="klein" data-geoeffnet>{w.geoeffnet}</p>{/if}
                  <p class="klein">
                    Probe: {w.probe.name}<Info von={PROBEN_ART[w.probe.art].info} />{art ? ` · ${art}` : ''}{#if einschaetzung && !grund}
                      {' · '}<span data-einschaetzung={einschaetzung}>allein {EINSCHAETZUNG[einschaetzung]}</span><Info von="probenEinschaetzung" />{/if}{#if aufgabe?.art === 'disziplin' && aufgabe.kulisse === 'gruft'}
                      {' · '}<span data-bannstuecke={bannGeloest}>{bannGeloest}/6 Bannstücke gelöst</span>{/if}
                  </p>
                  <div class="reihe">
                    <Aktionsknopf art="leise" {grund} onclick={() => spielen(w.index)}>{PROBEN_ART[w.probe.art].selbst}</Aktionsknopf>
                    {#if !grund}<button class="knopf leise" type="button" onclick={() => waehle(w.index, 'allein')} data-allein>Allein versuchen</button>{/if}
                  </div>
                </div>
              {:else}
                <Aktionsknopf art="leise" grund={pruefeAusflugswahl(s, w.index)} onclick={() => waehle(w.index)}>
                  <span class="wahl-text"><strong>{buchstabe(stelle)}</strong> {w.text}{#if w.geoeffnet}<span class="klein wahl-vermerk" data-geoeffnet> · {w.geoeffnet}</span>{/if}</span>
                </Aktionsknopf>
              {/if}
            {/each}
          </div>
          {/if}
        {:else}
          <p>Wohin soll es mit {kurzname(d)} gehen?<Info von="ausflug" /></p>
          <ul class="liste-schlicht ziele">
            {#each ziele as z (z.id)}
              {@const spur = spurAm(z.id)}
              <li class:gesperrt={z.grund !== null}>
                <span class="symbol"><Piktogramm name={z.reiten ? 'fluegel' : 'gestuet'} groesse="1.5rem" /></span>
                <span>
                  <strong>{z.name}</strong>{#if z.reiten} <span class="abzeichen see"><Piktogramm name="fluegel" /> im Flug</span>{/if}<br />
                  <span class="klein">{z.beschreibung}</span>
                  {#if gesuch.ziel === z.id && gesuch.gefunden < gesuch.hoechstens}<br /><span class="klein" data-kraemer-ziel={z.id}><Piktogramm name="waage" /> Krämer Kaspar sucht hier: {gesuch.name}</span>{/if}
                </span>
                <Aktionsknopf art="leise klein" grund={z.grund} onclick={() => los(z.id)}>Aufbrechen</Aktionsknopf>
                {#if spur.gewaehlt}
                  {@const g = spur.gewaehlt.geruecht}
                  <div class="ziel-geruecht" data-geruecht-spur={z.id}>
                    {#if spur.alle.length > 1}
                      <label class="feld"><span>Gerücht</span>
                        <select value={spur.gewaehlt.geruecht} onchange={(e) => (spurWahl = { ...spurWahl, [z.id]: e.currentTarget.value as GeruechtId })} data-wahl="geruecht">
                          {#each spur.alle as x (x.geruecht)}<option value={x.geruecht}>{x.name}</option>{/each}
                        </select>
                      </label>
                    {:else}
                      <span class="klein">Gerücht<Info von="geruecht" />: {spur.gewaehlt.name}</span>
                    {/if}
                    <span class="klein ziel-geruecht-text">„{spur.gewaehlt.text}“</span>
                    <Aktionsknopf art="leise klein" grund={spur.gewaehlt.grund} onclick={() => nachgehen(g, z.id)}>Gerücht nachgehen</Aktionsknopf>
                  </div>
                {/if}
              </li>
            {/each}
          </ul>
        {/if}
      </div>
    </div>
    {#snippet fuss()}
      {#if szene}
        <span class="klein">Bis zu deiner Wahl steht die Zeit still.</span>
        <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Später entscheiden</button>
      {:else}
        <button class="knopf leise" type="button" onclick={schliessen}>Doch nicht</button>
      {/if}
    {/snippet}
  </Fenster>
{:else}
  <Fenster titel="Ausflug" breite="schmal" onschliessen={schliessen}><p>Diesen Drachen gibt es nicht im Gestüt.</p></Fenster>
{/if}

<style>
  .aufbau {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 1.4rem;
    align-items: start;
  }
  .aufbau.mit-szene {
    grid-template-columns: minmax(0, 1.5fr) minmax(20rem, 1fr);
  }
  .szenen-spalte {
    display: grid;
    gap: 0.9rem;
    justify-items: center;
  }
  .begegnung-portraet :global(.portraet) {
    grid-template-columns: auto 1fr;
    align-items: center;
    text-align: left;
    gap: 0.9rem;
  }
  .begegnung-portraet :global(.portraet-rahmen) {
    width: 5.8rem;
    height: 7rem;
  }
  @media (max-width: 48rem) {
    .aufbau.mit-szene {
      grid-template-columns: 1fr;
    }
  }
  .szenentext {
    max-width: 62ch;
    font-family: var(--schrift-titel);
    font-variation-settings: 'SOFT' 100;
    font-size: 1.05em;
  }
  .wahl {
    display: grid;
    gap: 0.6rem;
  }
  .wahl :global(.knopf) {
    text-align: left;
    justify-content: flex-start;
    white-space: normal;
    height: auto;
    padding-block: 0.5rem;
  }
  .wahl-vermerk {
    font-style: italic;
  }
  .wahl-text strong {
    margin-right: 0.4rem;
  }
  /* Wahl mit Probe: Text, Probe und zwei Wege, als eine Karte zwischen den Knöpfen */
  .wahl-probe {
    display: grid;
    gap: 0.35rem;
    padding: 0.5rem 0.7rem;
    border: 1px solid var(--linie);
    border-radius: var(--rund-klein);
    background: var(--wasch);
  }
  .wahl-probe p {
    margin: 0;
  }
  .ziele li {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 0.8rem;
    align-items: center;
    padding: 0.45rem 0.6rem;
    border-radius: 2px;
    background: rgb(255 250 238 / 0.45);
  }
  /* Gerücht am Ziel: unter Name und Beschreibung, über die ganze Zeile */
  .ziel-geruecht {
    grid-column: 2 / -1;
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 0.2rem 0.8rem;
    align-items: center;
    padding-top: 0.35rem;
    border-top: 1px dashed var(--linie);
  }
  .ziel-geruecht > :first-child,
  .ziel-geruecht-text {
    grid-column: 1;
  }
  .ziel-geruecht :global(.knopf) {
    grid-column: 2;
    grid-row: 1 / span 2;
  }
  .ziel-geruecht-text {
    font-style: italic;
  }
  .ziele li.gesperrt {
    background: rgb(255 250 238 / 0.2);
  }
  .symbol {
    color: var(--see);
  }

  /* Smartphone quer (ADR 0066): Das Szenenbild steht ganz und ungeschnitten neben Kopf, Text und Fuß (`.fenster.szene-am-rand`) */
  @media (hover: none) and (pointer: coarse) and (max-height: 500px) {
    .aufbau.mit-szene {
      display: block;
    }
    .szenen-spalte {
      position: absolute;
      inset: 0 auto 0 0.2rem;
      z-index: 3;
      width: var(--szenenbild);
      align-content: center;
    }
    /* Wer einem begegnet, steht oben im Bild: Dort ist Himmel oder Wand, der Drache steht unten */
    .begegnung-portraet {
      position: absolute;
      top: 1.3rem;
      left: 0.5rem;
      padding: 0.2rem 0.5rem 0.2rem 0.2rem;
      border-radius: var(--rund-klein);
      background: var(--pergament);
    }
    .begegnung-portraet :global(.portraet) {
      gap: 0.4rem;
    }
    .begegnung-portraet :global(.portraet-rahmen) {
      width: 2.9rem;
      height: 3.5rem;
    }
  }
</style>
