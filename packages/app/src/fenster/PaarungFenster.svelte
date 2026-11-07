<!--
  Paarungsbuch (Pult im Bruthaus): Paar wählen, Vorschau (Kreuzbarkeit, Gelegechance, Eier, Inzucht, Platz),
  Prognose des Erbfolge-Abakus und Verpaarung mit Hinderungsgrund.
-->
<script lang="ts">
  import {
    type Verpaarungsvorschau, belegteBoxen, istZuchtreif, kapazitaet, lebensphase, stallDrachen, verpaareDrachen, verpaarungsvorschau,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import PrognoseTeil from './PrognoseTeil.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { drachenAussehen, kurzname } from '../raeume/hilfen.ts';
  import { datumText, formatAnteil, phaseName } from '../lib/texte.ts';

  interface Props {
    mutter?: string;
    vater?: string;
    schliessen: () => void;
  }

  let { mutter: mutterStart, vater: vaterStart, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const weibchen = $derived(stallDrachen(s).filter((d) => d.geschlecht === 'weiblich' && lebensphase(d, s.woche) !== 'schluepfling'));
  const maennchen = $derived(stallDrachen(s).filter((d) => d.geschlecht === 'maennlich' && lebensphase(d, s.woche) !== 'schluepfling'));
  let mutterWahl = $state<string | undefined>(undefined);
  let vaterWahl = $state<string | undefined>(undefined);
  const mutterId = $derived([mutterWahl, mutterStart].find((x) => x && weibchen.some((d) => d.id === x)) ?? weibchen.find((d) => istZuchtreif(d, s.woche))?.id ?? weibchen[0]?.id);
  const vaterId = $derived([vaterWahl, vaterStart].find((x) => x && maennchen.some((d) => d.id === x)) ?? maennchen.find((d) => istZuchtreif(d, s.woche))?.id ?? maennchen[0]?.id);
  const vorschau = $derived.by((): Verpaarungsvorschau | null => {
    if (!mutterId || !vaterId) return null;
    try {
      return verpaarungsvorschau(s, mutterId, vaterId);
    } catch {
      return null;
    }
  });
  const KREUZUNG: Record<string, string> = { gleich: 'gleiche Art', nah: 'nah verwandt', mittel: 'mittel verwandt', fern: 'fern verwandt', ritual: 'nur mit Ritual' };
  const boxenFrei = $derived(kapazitaet(s, 'stall') - belegteBoxen(s));
  const legepause = (id: string): string => {
    const d = s.drachen[id];
    if (!d || d.letztesGelege === null) return '';
    return ` (letztes Gelege ${datumText(d.letztesGelege).split(' · ')[0]})`;
  };

  function verpaaren(): void {
    if (!mutterId || !vaterId) return;
    spiel.tueMit((st) => verpaareDrachen(st, mutterId, vaterId), (r) => r.ergebnis.text);
  }
</script>

<Fenster art="buch" breite="breit" titel="Paarungsbuch" onschliessen={schliessen}>
  {#if weibchen.length === 0 || maennchen.length === 0}
    <p>Für eine Verpaarung brauchst du ein Weibchen und ein Männchen. Beim Drachenhändler in der Stadt gibt es Nachschub.</p>
  {:else}
    <div class="paar">
      <div class="elter">
        <label class="feld"><span>Mutter</span>
          <select value={mutterId} onchange={(e) => (mutterWahl = e.currentTarget.value)}>
            {#each weibchen as d (d.id)}<option value={d.id}>{kurzname(d)} – {phaseName(lebensphase(d, s.woche))}{istZuchtreif(d, s.woche) ? '' : ' (nicht zuchtreif)'}</option>{/each}
          </select>
        </label>
        {#if mutterId}<DrachenBild aussehen={drachenAussehen(s, mutterId)} alt="Mutter" breite={300} hoehe={170} grund="keiner" />{/if}
      </div>
      <div class="mal" aria-hidden="true">×</div>
      <div class="elter">
        <label class="feld"><span>Vater</span>
          <select value={vaterId} onchange={(e) => (vaterWahl = e.currentTarget.value)}>
            {#each maennchen as d (d.id)}<option value={d.id}>{kurzname(d)} – {phaseName(lebensphase(d, s.woche))}{istZuchtreif(d, s.woche) ? '' : ' (nicht zuchtreif)'}</option>{/each}
          </select>
        </label>
        {#if vaterId}<DrachenBild aussehen={drachenAussehen(s, vaterId)} alt="Vater" breite={300} hoehe={170} grund="keiner" />{/if}
      </div>
    </div>
    {#if vorschau}
      <dl class="vorschau">
        <div><dt>Verwandtschaft der Arten</dt><dd>{KREUZUNG[vorschau.kreuzbarkeit.stufe] ?? vorschau.kreuzbarkeit.stufe}</dd></div>
        <div><dt>Chance auf ein Gelege</dt><dd>{formatAnteil(vorschau.gelegeChance)}</dd></div>
        <div><dt>Eier je Gelege</dt><dd>{vorschau.eier.min}–{vorschau.eier.max}</dd></div>
        <div><dt>Inzucht der Jungen</dt><dd>{formatAnteil(vorschau.inzucht)}</dd></div>
      </dl>
      <p class="hinweis klein">
        <Piktogramm name="ei" />
        <span>Eier kommen ungebrütet in die Eierkiste; du entscheidest, welche du ausbrütest. {vorschau.freieNester} Nester und {boxenFrei} Boxen sind frei – Jungtiere brauchen ab der Jungdrachen-Phase eine Box. Nach einem Gelege legt ein Weibchen zwölf Wochen nicht{mutterId ? legepause(mutterId) : ''}.</span>
      </p>
    {/if}
    <h3><Piktogramm name="kolben" /> Prognose</h3>
    <PrognoseTeil {mutterId} {vaterId} />
  {/if}
  {#snippet fuss()}
    <Aktionsknopf art="gross" grund={!vorschau ? 'Bitte ein Paar wählen.' : vorschau.grund} onclick={verpaaren}><Piktogramm name="herz" /> Verpaaren</Aktionsknopf>
    <button class="knopf leise" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>

<style>
  .paar {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    gap: 1rem;
    align-items: center;
  }
  .elter {
    display: grid;
    gap: 0.5rem;
    justify-items: center;
  }
  .elter .feld {
    justify-self: stretch;
  }
  .mal {
    font-family: var(--schrift-titel);
    font-size: 3rem;
    color: var(--glut);
  }
  .vorschau {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
    gap: 0.6rem;
    margin: 0.8rem 0;
  }
  .vorschau div {
    padding: 0.4rem 0.6rem;
    border-radius: var(--rund-klein);
    background: rgb(236 220 185 / 0.5);
  }
  .vorschau dt {
    font-size: var(--groesse-klein);
    color: var(--tinte-leise);
  }
  .vorschau dd {
    margin: 0;
    font-weight: 700;
  }
  h3 {
    display: flex;
    gap: 0.4rem;
    align-items: center;
  }
</style>
