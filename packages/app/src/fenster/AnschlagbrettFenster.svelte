<!--
  Anschlagbrett (Stadt): Wettbewerbe dieser Woche mit Nennung (Limit, `pruefeStart`), offene Starts – selbst spielen
  (Minispiel als eigene Szene) oder den Coach schicken –, Kalender der nächsten Wochen und bisherige Ergebnisse.
-->
<script lang="ts">
  import {
    LIGEN, NENNUNGSLIMIT, STRECKENPROFILE, artBezeichnung, bereiteStartVor, kalenderVorschau, pruefeStart, stallDrachen,
    startvorbereitung, veranstaltung, veranstaltungenInWoche, werteStartAus,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { kurzname } from '../raeume/hilfen.ts';
  import { attributName, datumText, formatEins, formatGold } from '../lib/texte.ts';
  import { formatP } from '../lib/format.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  const dieseWoche = $derived(veranstaltungenInWoche(s.woche));
  const vorschau = $derived(kalenderVorschau(s, 9).filter((v) => v.woche > s.woche));
  const drachen = $derived(stallDrachen(s));
  let wahl = $state<Record<string, string>>({});
  const gewaehlt = (vId: string): string | undefined => wahl[vId] ?? drachen.find((d) => pruefeStart(s, vId, d.id) === null)?.id ?? drachen[0]?.id;

  function nennen(vId: string): void {
    const dId = gewaehlt(vId);
    if (!dId) return;
    spiel.tueMit((st) => bereiteStartVor(st, vId, dId), (r) => `${r.vorbereitung.drache.name} ist genannt (Startgebühr ${formatGold(r.vorbereitung.veranstaltung.startgebuehr)}).`);
  }

  function coach(startId: string): void {
    let vorbereitung;
    try {
      vorbereitung = startvorbereitung(s, startId);
    } catch (e) {
      spiel.melde((e as Error).message, 'fehler');
      return;
    }
    const r = spiel.tueMit((st) => werteStartAus(st, startId, 'coach'));
    if (r) oberflaeche.oeffne({ art: 'ergebnis', ergebnis: r.ergebnis, vorbereitung });
  }

  const beschreibung = (vId: string): string => {
    const v = veranstaltung(vId);
    if (v.disziplin === 'rennen') {
      const g = STRECKENPROFILE[v.strecke ?? 'sprint'].gewichte;
      return `Flugrennen · zählt ${Object.entries(g).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0)).map(([k]) => attributName(k)).join(', ')}`;
    }
    return 'Schau · Standardtreue, Symmetrie, Glanz und Gelassenheit';
  };
</script>

<Fenster breite="breit" titel="Anschlagbrett" untertitel={datumText(s.woche)} onschliessen={schliessen}>
  <p class="klein">Höchstens {NENNUNGSLIMIT} Starts je Veranstaltung. Die Zucht bestimmt den Leistungskorridor, dein Spiel die Lage darin.{s.einstellungen.assistenzmodus ? ' Assistenzmodus ist an: Beim Selbstspielen zählt fest p = 0,5.' : ''}</p>
  <h3>Diese Woche</h3>
  {#if dieseWoche.length === 0}<p class="leise">Diese Woche finden keine Wettbewerbe statt.</p>{/if}
  {#each dieseWoche as v (v.id)}
    {@const offene = s.wettbewerb.offeneStarts.filter((x) => x.veranstaltungId === v.id)}
    {@const fertige = s.wettbewerb.ergebnisse.filter((x) => x.veranstaltungId === v.id)}
    {@const dId = gewaehlt(v.id)}
    <article class="plakat">
      <h4><Piktogramm name={v.disziplin === 'schau' ? 'pokal' : 'wind'} /> {v.name}</h4>
      <p class="reihe klein">
        <span class="abzeichen">{LIGEN[v.liga].name}-Liga</span>
        <span class="abzeichen">Startgebühr {formatGold(v.startgebuehr)}</span>
        <span class="abzeichen glut">Preisgeld {v.preisgeld.map((x) => formatGold(x)).join(' / ')}</span>
        <span class="abzeichen see">Nennungen {offene.length + fertige.length} von {NENNUNGSLIMIT}</span>
      </p>
      <p class="klein leise">{beschreibung(v.id)}</p>
      {#if drachen.length > 0}
        <div class="reihe">
          <label class="feld"><span class="unsichtbar">Drache nennen</span>
            <select value={dId} onchange={(e) => (wahl[v.id] = e.currentTarget.value)}>
              {#each drachen as d (d.id)}<option value={d.id}>{kurzname(d)} ({artBezeichnung(d.artanteile)}){pruefeStart(s, v.id, d.id) ? ' – nicht möglich' : ''}</option>{/each}
            </select>
          </label>
          <Aktionsknopf grund={dId ? pruefeStart(s, v.id, dId) : 'Kein Drache gewählt.'} onclick={() => nennen(v.id)}><Piktogramm name="plus" /> Nennen</Aktionsknopf>
        </div>
      {/if}
      {#each offene as start (start.id)}
        {@const vb = startvorbereitung(s, start.id)}
        <div class="start">
          <DrachenBild aussehen={vb.drache.aussehen} alt="" groesse="mini" grund="keiner" />
          <div><strong>{vb.drache.name}</strong><p class="klein leise">Basiswert {formatEins(vb.basiswert)} · Korridor {formatEins(vb.korridor.min)}–{formatEins(vb.korridor.max)}</p></div>
          <div class="reihe">
            <button class="knopf" type="button" onclick={() => oberflaeche.oeffne({ art: 'minispiel', startId: start.id })}><Piktogramm name="start" /> Selbst spielen</button>
            <Aktionsknopf art="leise" grund={vb.coach ? null : 'Kein Coach angestellt.'} onclick={() => coach(start.id)}>
              <Piktogramm name="person" /> {vb.coach ? `${vb.coach.name} schicken (p ≈ ${formatP(vb.coach.erwartungP)})` : 'Coach schicken'}
            </Aktionsknopf>
          </div>
        </div>
      {/each}
      {#each fertige as e (e.startId)}
        <p class="fertig"><Piktogramm name="haken" /> {s.drachen[e.drachenId]?.name}: Platz {e.platz} von {e.teilnehmer}{e.preisgeld > 0 ? `, ${formatGold(e.preisgeld)}` : ''} (p = {formatP(e.p)})</p>
      {/each}
    </article>
  {/each}
  <div class="zwei-spalten">
    <section>
      <h3><Piktogramm name="kalender" /> Kalender</h3>
      <ul class="liste-schlicht klein">
        {#each vorschau as v (v.id)}
          <li><strong>in {v.woche - s.woche} Wo.:</strong> {v.name} <span class="leise">· {LIGEN[v.liga].name}-Liga · Sieg {formatGold(v.preisgeld[0] ?? 0)}{v.rufMindestens > s.gestuet.ruf ? ` · braucht Ruf ${v.rufMindestens}` : ''}</span></li>
        {:else}<li class="leise">In den nächsten Wochen ist nichts geplant.</li>{/each}
      </ul>
    </section>
    <section>
      <h3>Bisherige Ergebnisse</h3>
      <ul class="liste-schlicht klein">
        {#each [...s.wettbewerb.ergebnisse].reverse().slice(0, 8) as e (e.startId)}
          <li><strong>Platz {e.platz}</strong> · {s.drachen[e.drachenId]?.rufname} · {veranstaltung(e.veranstaltungId).name} <span class="leise">(p = {formatP(e.p)}, {e.quelleP === 'coach' ? 'Coach' : e.quelleP === 'assistenz' ? 'Assistenz' : 'selbst'})</span></li>
        {:else}<li class="leise">Noch keine Starts.</li>{/each}
      </ul>
    </section>
  </div>
  {#snippet fuss()}<button class="knopf leise" type="button" onclick={schliessen}>Schließen</button>{/snippet}
</Fenster>

<style>
  .plakat {
    display: grid;
    gap: 0.4rem;
    padding: 0.8rem 1rem;
    margin-bottom: 0.8rem;
    border-radius: 6px;
    background: rgb(255 250 238 / 0.55);
    border: 1px solid rgb(110 80 40 / 0.35);
    box-shadow: 2px 3px 0 rgb(110 80 40 / 0.2);
  }
  h4 {
    margin: 0;
    display: flex;
    gap: 0.4rem;
    align-items: center;
    font-size: 1.15rem;
  }
  .plakat p {
    margin: 0;
  }
  .start {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 0.7rem;
    align-items: center;
    padding: 0.5rem;
    border-radius: 6px;
    background: rgb(236 220 185 / 0.6);
  }
  .start p {
    margin: 0;
  }
  .fertig {
    display: flex;
    gap: 0.4rem;
    align-items: center;
    color: #2f4419;
  }
  h3 {
    display: flex;
    gap: 0.4rem;
    align-items: center;
  }
</style>
