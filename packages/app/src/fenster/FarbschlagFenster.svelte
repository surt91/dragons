<!--
  Farbschläge (Standardtafel, Verbandshaus): Fortschritt zu jeder Ausprägung, die für einen Farbschlag in Frage kommt
  (`farbschlagFortschritt` – nur nach dem Wissen des Spielers): reinerbige Tiere, Generationen, Inzucht, bekannte
  Träger, was noch fehlt. Ist eine Ausprägung nach diesem Wissen erfüllt, die Anmeldung mit Namen (`pruefeFarbschlag`
  prüft nur nach dem Wissen des Spielers). Erst bei der Anmeldung prüft der Verband am echten Erbgut; die Prüfgebühr ist
  auch bei einer Ablehnung fällig, der Bescheid nennt den Grund. Dazu die anerkannten Farbschläge mit Urkunde.
-->
<script lang="ts">
  import {
    ARTEN, type ArtId, FARBSCHLAG, type FarbschlagFortschritt, SLICE_ARTEN, anerkannteFarbschlaege, farbschlagFortschritt, meldeFarbschlagAn,
    pruefeFarbschlag,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { datumText, formatAnteil, formatGold } from '../lib/texte.ts';

  interface Props {
    artId?: ArtId;
    schliessen: () => void;
  }

  let { artId, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const fortschritt = $derived(farbschlagFortschritt(s));
  const alleAnerkannt = $derived(anerkannteFarbschlaege(s));
  const arten = $derived(SLICE_ARTEN.filter((a) => fortschritt.some((f) => f.art === a) || alleAnerkannt.some((f) => f.art === a)));
  const anfangsArt = (): ArtId | undefined => artId;
  let artWahl = $state<ArtId | undefined>(anfangsArt());
  const art = $derived(artWahl && arten.includes(artWahl) ? artWahl : arten[0]);
  const hier = $derived(fortschritt.filter((f) => f.art === art));
  const inReichweite = $derived(hier.filter((f) => !f.anerkannt && (f.tiere.length > 0 || f.traeger > 0 || f.inzuchtZuHoch.length > 0)));
  const weitere = $derived(hier.filter((f) => !f.anerkannt && !inReichweite.includes(f)));
  const anerkannt = $derived(alleAnerkannt.filter((f) => f.art === art));
  let namen = $state<Record<string, string>>({});
  let urkunde = $state<string | null>(null);
  const schluessel = (f: { locus: string; allel: string }): string => `${f.locus}:${f.allel}`;
  const name = (f: FarbschlagFortschritt): string => (namen[schluessel(f)] ?? '').trim();

  /** Ablehnungen des Verbands in dieser Sitzung (je Ausprägung der Grund). */
  let ablehnungen = $state<Record<string, string>>({});
  function anmelden(f: FarbschlagFortschritt): void {
    const n = name(f);
    const r = spiel.tueMit((st) => meldeFarbschlagAn(st, { art: f.art, locus: f.locus, allel: f.allel, name: n }), (r) => r.farbschlag
      ? `Farbschlag „${r.farbschlag.name}“ anerkannt${r.rufAenderung > 0 ? ` – Ruf +${r.rufAenderung}` : ''}!`
      : `Der Verband lehnt ab (Prüfgebühr ${formatGold(r.gebuehr)}): ${r.ablehnung}`);
    if (r?.farbschlag) urkunde = r.farbschlag.id;
    else if (r?.ablehnung) ablehnungen[schluessel(f)] = r.ablehnung;
  }
  const tierName = (id: string): string => s.drachen[id]?.rufname ?? id;
  /** Ausprägung mit großem Anfangsbuchstaben („Dunkel“ statt „dunkel“). */
  const gross = (x: string): string => x.charAt(0).toLocaleUpperCase('de') + x.slice(1);
  /** „des Funkendrachen“, „des Wyvern“. */
  const genitiv = (n: string): string => (n.endsWith('e') ? `${n}n` : n);
</script>

<Fenster breite="breit" titel="Farbschläge" untertitel="Anerkennung beim Züchterverband" onschliessen={schliessen}>
  <p class="klein">Ein Farbschlag braucht <strong>{FARBSCHLAG.mindestTiere} lebende Tiere aus eigener Zucht</strong> (Stall, Sonnenwiese oder eingetragen im Zuchtbuch) aus <strong>{FARBSCHLAG.mindestGenerationen} Generationen</strong>, alle <strong>reinerbig</strong> für dieselbe sichtbare Ausprägung, die vom Standard abweicht, und jedes mit <strong>Inzucht unter {formatAnteil(FARBSCHLAG.inzuchtUnter)}</strong>. Prüfgebühr {formatGold(FARBSCHLAG.gebuehr)} (auch bei Ablehnung fällig); Lohn: Urkunde, Ruf +{FARBSCHLAG.ruf}, ein Eintrag auf der Standardtafel.</p>
  {#if arten.length === 0}
    <p class="leise">Noch kommt nichts in Frage – dafür braucht es Tiere aus eigener Zucht.</p>
  {:else}
    {#if arten.length > 1}
      <div class="reiter" role="tablist" aria-label="Art">
        {#each arten as a (a)}<button type="button" role="tab" aria-selected={art === a} onclick={() => (artWahl = a)}>{ARTEN[a].name}</button>{/each}
      </div>
    {/if}

    {#if anerkannt.length > 0}
      <h3><Piktogramm name="stern" /> Anerkannt</h3>
      <ul class="liste-schlicht">
        {#each anerkannt as f (f.id)}
          <li class="anerkannt">
            <span><strong>{f.name}</strong> – {f.auspraegung} ({ARTEN[f.art].name}), anerkannt {datumText(f.woche).split(' · ')[0]}</span>
            <button class="knopf leise klein" type="button" aria-expanded={urkunde === f.id} onclick={() => (urkunde = urkunde === f.id ? null : f.id)}>Urkunde</button>
          </li>
          {#if urkunde === f.id}
            <li class="urkunde" aria-label="Urkunde">
              <p class="kopfzeile">Urkunde des Züchterverbands</p>
              <p>Der Verband erkennt an den Farbschlag</p>
              <p class="titel">„{f.name}“</p>
              <p>des {genitiv(ARTEN[f.art].name)} – {f.auspraegung} –,<br />gezüchtet vom Gestüt {s.gestuet.name}.</p>
              <p class="klein">Angemeldet {datumText(f.woche)} mit {f.tiere.map(tierName).join(', ')}.</p>
            </li>
          {/if}
        {/each}
      </ul>
    {/if}

    <h3><Piktogramm name="farbe" /> In Reichweite – {ARTEN[art!].name}</h3>
    {#if inReichweite.length === 0}
      <p class="klein leise">Noch spricht kein Tier für eine abweichende Ausprägung. Reinerbig erkennst du Tiere an rezessiven Merkmalen (z. B. Albino) oder mit den Geräten im Labor; Träger zeigen Pigmentprisma, Musterlinse und Skelettspiegel.</p>
    {/if}
    <div class="karten">
      {#each inReichweite as f (schluessel(f))}
        <article class="karte" class:bereit={f.bereit}>
          <h4>{gross(f.auspraegung)} <span class="leise klein">({f.merkmal})</span></h4>
          <ul class="liste-schlicht klein pruefung">
            <li class:ok={f.erfuellt.tiere}><span aria-hidden="true">{f.erfuellt.tiere ? '✓' : '✗'}</span> Reinerbige Tiere: <strong>{f.tiere.length} von {FARBSCHLAG.mindestTiere}</strong>{f.tiere.length ? ` (${f.tiere.map((t) => t.name).join(', ')})` : ''}</li>
            <li class:ok={f.erfuellt.generationen}><span aria-hidden="true">{f.erfuellt.generationen ? '✓' : '✗'}</span> Generationen: <strong>{f.generationen} von {FARBSCHLAG.mindestGenerationen}</strong></li>
            <li class:ok={f.erfuellt.inzucht}><span aria-hidden="true">{f.erfuellt.inzucht ? '✓' : '✗'}</span> Inzucht unter {formatAnteil(FARBSCHLAG.inzuchtUnter)}{f.inzuchtZuHoch.length ? `: zählen nicht – ${f.inzuchtZuHoch.map((t) => t.name).join(', ')}` : ''}</li>
            <li><span aria-hidden="true">·</span> Bekannte Träger (mischerbig): <strong>{f.traeger}</strong></li>
          </ul>
          {#if f.fehlt.length > 0 && !f.bereit}<p class="klein fehlt">Es fehlen: {f.fehlt.join('; ')}.</p>{/if}
          {#if ablehnungen[schluessel(f)]}<p class="klein fehlt"><Piktogramm name="warnung" /> Abgelehnt: {ablehnungen[schluessel(f)]}</p>{/if}
          {#if f.bereit}
            <p class="klein"><Piktogramm name="stern" /> <strong>Nach deinem Wissen erfüllt.</strong> Bei der Anmeldung prüft der Verband am echten Erbgut. Die Prüfgebühr von {formatGold(FARBSCHLAG.gebuehr)} ist auch fällig, wenn er ablehnt – etwa weil ein Tier verdeckt ein anderes Allel trägt.</p>
            <label class="feld"><span class="klein">Name des Farbschlags ({FARBSCHLAG.nameMin}–{FARBSCHLAG.nameMax} Zeichen)</span>
              <input type="text" maxlength={FARBSCHLAG.nameMax} value={namen[schluessel(f)] ?? ''} oninput={(e) => (namen[schluessel(f)] = e.currentTarget.value)} placeholder="z. B. Aschenhorster Mondweiß" />
            </label>
            <Aktionsknopf grund={pruefeFarbschlag(s, { art: f.art, locus: f.locus, allel: f.allel, name: name(f) })} onclick={() => anmelden(f)}>Beim Verband anmelden (Prüfgebühr {formatGold(FARBSCHLAG.gebuehr)})</Aktionsknopf>
          {/if}
        </article>
      {/each}
    </div>
    {#if weitere.length > 0}
      <p class="klein leise">Weitere mögliche Ausprägungen, für die noch kein Tier spricht: {weitere.map((f) => `${gross(f.auspraegung)} (${f.merkmal})`).join(', ')}.</p>
    {/if}
  {/if}
  <p class="klein leise">Es zählt nur, was du weißt: Gründer und Zukäufe sind Generation 0 und zählen nicht; Tiere bei Haltern zählen nur eingetragen.</p>
  {#snippet fuss()}
    <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'zuchtbuch' })}><Piktogramm name="buch" /> Zuchtbuch</button>
    <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'standardtafel', ...(art ? { artId: art } : {}) })}>Standardtafel</button>
    <button class="knopf" type="button" onclick={schliessen}>Schließen</button>
  {/snippet}
</Fenster>

<style>
  h3 {
    display: flex;
    gap: 0.4rem;
    align-items: center;
  }
  .karten {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(18rem, 1fr));
    gap: 0.6rem;
  }
  .karte {
    padding: 0.5rem 0.8rem 0.7rem;
    border-radius: 8px;
    background: rgb(255 250 238 / 0.6);
    box-shadow: inset 0 0 0 1px rgb(110 80 40 / 0.3);
    display: grid;
    gap: 0.35rem;
    align-content: start;
  }
  .karte.bereit {
    background: rgb(255 236 180 / 0.75);
    box-shadow: inset 0 0 0 2px var(--gold);
  }
  .karte h4 {
    margin: 0;
    font-size: 1.05rem;
  }
  .pruefung {
    gap: 0.15rem;
  }
  .pruefung span[aria-hidden] {
    display: inline-block;
    width: 1em;
    font-weight: 700;
    color: var(--glut-tief);
  }
  .pruefung .ok span[aria-hidden] {
    color: var(--moos);
  }
  .fehlt {
    margin: 0;
    color: var(--tinte-leise);
  }
  .feld {
    display: grid;
    gap: 0.2rem;
  }
  .anerkannt {
    display: flex;
    gap: 0.8rem;
    align-items: center;
    justify-content: space-between;
  }
  .urkunde {
    margin: 0.2rem 0 0.6rem;
    padding: 1rem 1.4rem;
    text-align: center;
    background: #fbf4e0;
    border: 3px double var(--gold-tief);
    box-shadow: inset 0 0 0 6px #fbf4e0, inset 0 0 0 7px rgb(122 87 20 / 0.5);
    font-family: var(--schrift-titel);
  }
  .urkunde p {
    margin: 0.2rem 0;
  }
  .urkunde .kopfzeile {
    font-variant: small-caps;
    letter-spacing: 0.08em;
    color: var(--gold-tief);
  }
  .urkunde .titel {
    font-size: 1.5rem;
    font-weight: 700;
  }
</style>
