<!--
  Gestüt gründen (ADR 0031): Urkunde ausfüllen (Name, Züchter, Kennzeichen, Wappen, Voreinstellung) → Startweg wählen →
  Gründungsmarkt bzw. Gründerwerkstatt → siegeln. Erst das Siegel ersetzt den laufenden Stand (`spiel.gruende`); wer das
  Fenster vorher schließt, behält ihn. Beim ersten Start geht es nach dem Schließen klassisch weiter (Einstieg).
  Prüfungen kommen aus dem Kern (`pruefeUrkunde`, `pruefeNeuesSpiel`). Haken: `data-gruenden` (Schritt),
  `data-voreinstellung`, `data-startweg`, `data-gruenden-weiter`, `data-siegeln`.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import {
    GRUENDUNGSWEGE, GRUENDUNGSWEG_NAME, SCHWIERIGKEIT_NAME, SCHWIERIGKEIT_OHNE_WAHL, SCHWIERIGKEIT_REIHENFOLGE, START, URKUNDE, WAPPEN_FARBEN, WAPPEN_SYMBOLE,
    WAPPEN_VORGABE, gestuetKuerzel, gruendungsmarkt, pruefeNeuesSpiel, pruefeUrkunde, wildtypEntwurf,
    type GruenderPaar, type Gruenderwahl, type Gruendungsweg, type NeuesSpielOptionen, type Schwierigkeit, type Wappen, type WappenFarbe, type WappenSymbol,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import GruendungsmarktTeil from './GruendungsmarktTeil.svelte';
  import WerkstattTeil from './WerkstattTeil.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Gruendungsurkunde from '../lib/komponenten/Gruendungsurkunde.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import WappenBild from '../lib/komponenten/WappenBild.svelte';
  import type { GruendenSchritt } from '../lib/fenster.ts';
  import { GRUENDUNGSWEG_INFO, GRUENDUNGSWEG_SATZ, gradSatz, gradSpielSatz } from '../lib/gruendung.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { zufallsSeed } from '../lib/speicher.ts';
  import { spiel } from '../lib/spiel.svelte.ts';

  let { schritt: schrittStart, grad: gradStart, schliessen }: { schritt?: GruendenSchritt; grad?: Schwierigkeit; schliessen: () => void } = $props();

  /** Weltsamen: aus der Adresse (`?seed=`), sonst zufällig; er bestimmt Gründungsmarkt und Muster der Werkstatt. */
  const seed = spiel.adressSeed ?? zufallsSeed();
  let schritt = $state<GruendenSchritt>(untrack(() => schrittStart ?? 'urkunde'));
  let grad = $state<Schwierigkeit>(untrack(() => gradStart ?? SCHWIERIGKEIT_OHNE_WAHL));
  /** Startweg, den ein aufgeschlagener Schritt schon voraussetzt. */
  const WEG_DES_SCHRITTS = { urkunde: 'klassisch', start: 'klassisch', markt: 'markt', werkstatt: 'werkstatt' } as const satisfies Record<GruendenSchritt, Gruendungsweg>;
  let weg = $state<Gruendungsweg>(untrack(() => WEG_DES_SCHRITTS[schrittStart ?? 'urkunde']));
  let name = $state<string>(START.gestuetName);
  let zuechter = $state('');
  let kuerzelEigen = $state<string | null>(null);
  const kuerzel = $derived(kuerzelEigen ?? gestuetKuerzel(name.trim() || START.gestuetName));
  let wappen = $state<Wappen>(WAPPEN_VORGABE);
  let gewaehlt = $state<string[]>([]);
  let paar = $state.raw<GruenderPaar>([wildtypEntwurf('funkendrache', 'weiblich', seed % 2 ** 31), wildtypEntwurf('funkendrache', 'maennlich', (seed * 31 + 7) % 2 ** 31)]);

  const angebote = $derived(gruendungsmarkt(seed, grad));
  // Wechselt die Voreinstellung, gilt ein anderer Markt und vielleicht eine andere Artenliste: Wahl und Paar neu
  let gradVorher = untrack(() => grad);
  $effect(() => {
    if (grad === gradVorher) return;
    gradVorher = grad;
    gewaehlt = [];
    paar = [wildtypEntwurf('funkendrache', 'weiblich', paar[0].musterSeed), wildtypEntwurf('funkendrache', 'maennlich', paar[1].musterSeed)];
  });

  const urkundenGrund = $derived(pruefeUrkunde({ name, zuechter, kuerzel, wappen }));
  const wahl = $derived.by((): Gruenderwahl => {
    switch (weg) {
      case 'klassisch': return { weg: 'klassisch' };
      case 'markt': return { weg: 'markt', angebote: gewaehlt };
      case 'werkstatt': return { weg: 'werkstatt', paar };
      default: return weg satisfies never;
    }
  });
  const optionen = $derived<NeuesSpielOptionen>({
    gestuetName: name.trim(), kuerzel, zuechter: zuechter.trim(), wappen, schwierigkeit: grad, gruender: wahl,
  });
  const grund = $derived(pruefeNeuesSpiel(seed, optionen));

  const TITEL = {
    urkunde: 'Gestüt gründen', start: 'Wie beginnt dein Gestüt?', markt: 'Gründungsmarkt', werkstatt: 'Gründerwerkstatt',
  } as const satisfies Record<GruendenSchritt, string>;
  const BREITE = { urkunde: 'voll', start: 'breit', markt: 'voll', werkstatt: 'voll' } as const satisfies Record<GruendenSchritt, 'breit' | 'voll'>;

  /** Der Knopf rechts unten: weiter zum nächsten Schritt oder siegeln. */
  function fussKnopf(sch: GruendenSchritt, w: Gruendungsweg): 'weiter' | 'siegeln' {
    switch (sch) {
      case 'urkunde': return 'weiter';
      case 'start': return GRUENDUNGSWEG_EIGENER_SCHRITT[w] ? 'weiter' : 'siegeln';
      case 'markt': case 'werkstatt': return 'siegeln';
      default: return sch satisfies never;
    }
  }
  const knopf = $derived(fussKnopf(schritt, weg));
  /** Was „Weiter“ sperrt: auf der Urkunde ihre Prüfung, sonst nichts. */
  const WEITER_GRUND = { urkunde: true, start: false, markt: false, werkstatt: false } as const satisfies Record<GruendenSchritt, boolean>;
  const weiterGrund = $derived(WEITER_GRUND[schritt] ? urkundenGrund : null);

  function zurueck(): void {
    switch (schritt) {
      case 'urkunde': schliessen(); return;
      case 'start': schritt = 'urkunde'; return;
      case 'markt': case 'werkstatt': schritt = 'start'; return;
      default: schritt satisfies never;
    }
  }

  function weiter(): void {
    switch (schritt) {
      case 'urkunde': schritt = 'start'; return;
      case 'start': {
        const naechster = GRUENDUNGSWEG_EIGENER_SCHRITT[weg];
        if (naechster) schritt = naechster;
        else siegeln();
        return;
      }
      case 'markt': case 'werkstatt': siegeln(); return;
      default: schritt satisfies never;
    }
  }

  function siegeln(): void {
    if (!spiel.gruende(seed, optionen)) return;
    // betreten schließt alle Fenster, auch dieses
    oberflaeche.betrete('hof');
    oberflaeche.oeffne({ art: 'einstieg' });
  }

  /** Schließen ohne Siegel: Beim ersten Start geht es mit dem klassischen Spiel weiter. */
  function abbrechen(): void {
    const erster = spiel.gruendungAnbieten;
    spiel.gruendungAnbieten = false;
    schliessen();
    if (erster) oberflaeche.oeffne({ art: 'einstieg' });
  }

  /** Startwege mit eigenem Schritt; der klassische Start wird gleich gesiegelt. */
  const GRUENDUNGSWEG_EIGENER_SCHRITT = { klassisch: null, markt: 'markt', werkstatt: 'werkstatt' } as const satisfies Record<Gruendungsweg, GruendenSchritt | null>;
  /** Für das erste Spiel empfohlen. */
  const EMPFOHLEN = { klassisch: true, markt: false, werkstatt: false } as const satisfies Record<Gruendungsweg, boolean>;

  const FARBEN = Object.keys(WAPPEN_FARBEN) as WappenFarbe[];
  const SYMBOLE = Object.keys(WAPPEN_SYMBOLE) as WappenSymbol[];
</script>

<Fenster art="blatt" schnitt="spalten" titel={TITEL[schritt]} breite={BREITE[schritt]} untertitel={schritt === 'urkunde' ? undefined : `${name.trim() || '…'} · ${SCHWIERIGKEIT_NAME[grad]}`} onschliessen={abbrechen}>
  <div data-gruenden={schritt} data-voreinstellung={grad} data-startweg={weg}>
    {#if schritt === 'urkunde'}
      <div class="gruenden-urkunde">
        <div class="gruenden-formular" data-schnittspalte>
          <label class="feld"><span>Name des Gestüts<Info von="zwingername" /></span>
            <input type="text" bind:value={name} maxlength={URKUNDE.nameHoechstens} data-feld="name" /></label>
          <label class="feld"><span>Kürzel<Info von="kennzeichen" /></span>
            <input type="text" value={kuerzel} maxlength="2" size="3" oninput={(e) => (kuerzelEigen = e.currentTarget.value.toLocaleUpperCase('de'))} data-feld="kuerzel" /></label>
          <label class="feld gruenden-breit"><span>Dein Name als Züchter</span>
            <input type="text" bind:value={zuechter} maxlength={URKUNDE.zuechterHoechstens} placeholder="freiwillig" data-feld="zuechter" /></label>
          <fieldset class="gruenden-gruppe gruenden-breit">
            <legend>Wappen<Info von="wappen" /></legend>
            <div class="gruenden-zeile">
              <label class="feld"><span>Feld</span>
                <select value={wappen.feld} onchange={(e) => (wappen = { ...wappen, feld: e.currentTarget.value as WappenFarbe })} data-feld="wappen-feld">
                  {#each FARBEN as f (f)}<option value={f}>{WAPPEN_FARBEN[f]}</option>{/each}
                </select></label>
              <label class="feld"><span>Figur</span>
                <select value={wappen.figur} onchange={(e) => (wappen = { ...wappen, figur: e.currentTarget.value as WappenFarbe })} data-feld="wappen-figur">
                  {#each FARBEN as f (f)}<option value={f}>{WAPPEN_FARBEN[f]}</option>{/each}
                </select></label>
            </div>
            <div class="gruenden-symbole" role="radiogroup" aria-label="Symbol">
              {#each SYMBOLE as sy (sy)}
                <label class="gruenden-symbol" title={WAPPEN_SYMBOLE[sy]}>
                  <input type="radio" name="wappen-symbol" value={sy} checked={wappen.symbol === sy} onchange={() => (wappen = { ...wappen, symbol: sy })} />
                  <WappenBild wappen={{ ...wappen, symbol: sy }} groesse="2.2rem" titel={WAPPEN_SYMBOLE[sy]} />
                </label>
              {/each}
            </div>
          </fieldset>
          <fieldset class="gruenden-gruppe gruenden-breit" data-voreinstellungen>
            <legend>Voreinstellung<Info von="voreinstellung" /></legend>
            <div class="gruenden-grade">
              {#each SCHWIERIGKEIT_REIHENFOLGE as g (g)}
                <label class="gruenden-grad"><input type="radio" name="voreinstellung" value={g} checked={grad === g} onchange={() => (grad = g)} data-grad={g} />
                  <strong>{SCHWIERIGKEIT_NAME[g]}</strong></label>
              {/each}
            </div>
            <p class="klein">{gradSatz(grad)}</p>
            <p class="klein" data-grad-spiel>{gradSpielSatz(grad)}</p>
          </fieldset>
        </div>
        <div data-schnittspalte><Gruendungsurkunde name={name.trim()} {zuechter} {kuerzel} {wappen} {grad} {weg} /></div>
      </div>
    {:else if schritt === 'start'}
      <p>Für dein erstes Spiel genügt der klassische Start.</p>
      <div class="gruenden-wege" role="radiogroup" aria-label="Startweg">
        {#each GRUENDUNGSWEGE as w (w)}
          <label class="gruenden-weg" class:gewaehlt={weg === w}>
            <input type="radio" name="startweg" value={w} checked={weg === w} onchange={() => (weg = w)} data-weg={w} />
            <span><strong>{GRUENDUNGSWEG_NAME[w]}</strong>{#if EMPFOHLEN[w]} <span class="abzeichen moos">empfohlen</span>{/if}<br />
              <span class="klein">{GRUENDUNGSWEG_SATZ[w]}</span></span>
            <Info von={GRUENDUNGSWEG_INFO[w]} />
          </label>
        {/each}
      </div>
    {:else if schritt === 'markt'}
      <GruendungsmarktTeil {grad} {angebote} bind:gewaehlt />
    {:else if schritt === 'werkstatt'}
      <WerkstattTeil {grad} {seed} bind:paar />
    {/if}
  </div>
  {#snippet fuss()}
    <button type="button" class="knopf leise" onclick={zurueck}>{schritt === 'urkunde' ? 'Abbrechen' : 'Zurück'}</button>
    {#if knopf === 'weiter'}
      <span data-gruenden-weiter><Aktionsknopf grund={weiterGrund} onclick={weiter}>Weiter</Aktionsknopf></span>
    {:else}
      <span data-siegeln><Aktionsknopf {grund} onclick={siegeln}>Gestüt gründen</Aktionsknopf></span>
    {/if}
  {/snippet}
</Fenster>

<style>
  .gruenden-urkunde {
    display: grid;
    grid-template-columns: minmax(20rem, 28rem) 1fr;
    gap: 1.4rem;
    align-items: start;
  }
  .gruenden-formular {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 0.5rem 0.8rem;
    align-content: start;
  }
  .gruenden-breit {
    grid-column: 1 / -1;
  }
  .gruenden-zeile {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.6rem;
  }
  .gruenden-gruppe {
    border: 1px solid var(--tinte-hauch);
    border-radius: 6px;
    padding: 0.3rem 0.7rem 0.6rem;
    display: grid;
    gap: 0.4rem;
  }
  .gruenden-grade {
    display: flex;
    gap: 0.5rem;
  }
  .gruenden-grad {
    flex: 1;
    display: flex;
    gap: 0.4rem;
    align-items: center;
    padding: 0.3rem 0.5rem;
    border: 2px solid var(--tinte-hauch);
    border-radius: 6px;
    cursor: var(--zeiger-benutzen);
  }
  .gruenden-grad:has(input:checked) {
    border-color: var(--rote-tinte);
    background: var(--wasch);
  }
  .gruenden-gruppe p {
    margin: 0;
  }
  .gruenden-symbole {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem;
  }
  .gruenden-symbol {
    display: inline-grid;
    place-items: center;
    padding: 0.15rem;
    border: 2px solid transparent;
    border-radius: 6px;
    cursor: var(--zeiger-benutzen);
  }
  .gruenden-symbol:has(input:checked) {
    border-color: var(--rote-tinte);
    background: var(--wasch);
  }
  .gruenden-symbol:has(input:focus-visible) {
    box-shadow: var(--fokus-ring);
  }
  .gruenden-symbol input {
    position: absolute;
    opacity: 0;
    width: 1px;
    height: 1px;
  }
  .gruenden-wege {
    display: grid;
    gap: 0.6rem;
  }
  .gruenden-weg {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 0.7rem;
    align-items: center;
    padding: 0.6rem 0.8rem;
    border: 2px solid var(--tinte-hauch);
    border-radius: 6px;
    cursor: var(--zeiger-benutzen);
  }
  .gruenden-weg.gewaehlt {
    border-color: var(--rote-tinte);
    background: var(--wasch);
  }
</style>
