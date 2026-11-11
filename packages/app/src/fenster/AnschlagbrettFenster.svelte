<!--
  Anschlagbrett (Stadt, Halt „Festtag“): der Festtag dieser Woche bzw. der nächste mit den Ligen (Zugang nach Ruf, Hinweis
  auf den Ruf-Deckel) und je Liga zwei Plakaten: der Schau und dem Rennen. An Artklassen-Festtagen hat jede Art ihre
  eigene Schau – der gewählte Drache startet in der Klasse seiner Art, Mischlinge nur in der offenen Klasse (`anschlag.ts`).
  Je Drache die Startaussicht (ohne Messstand nur in Worten und mit den Gegnern samt letzter Begegnung, mit Messstand mit
  Zahlen), die Nennung von bis zu drei Drachen und die Wahl, welchen Start der Züchter selbst führt (die anderen führt das
  Personal). Rechts die Nennungen mit „Starts austragen“ (Minispiel des selbst geführten Starts, danach die Ergebnisse),
  die nächsten Festtage, die Jahreswertung und die letzten Ergebnisse – im Normalfall ohne Scrollen.
  In der Dorfliga wird das Nenngeld bei leerer Truhe angeschrieben.
-->
<script lang="ts">
  import {
    ARTEN, EINSCHAETZUNG_NAMEN, type Fuehrung, LIGA_REIHENFOLGE, LIGEN, type Liga, NENNUNGSLIMIT, STRECKENPROFILE,
    type Startaussicht, anschlagbrett, artBezeichnung, bereiteStartVor, besterCoach, eigeneDrachen, festtagVorschau, kalender,
    offenerSelbstStart, pruefeFuehrung, setzeFuehrung, startaussicht,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { type Plakat, klassenText, plakatGrund, plakatVeranstaltung, plakate } from '../lib/anschlag.ts';
  import { drachenAussehen, kurzname } from '../raeume/hilfen.ts';
  import { attributName, formatEins, formatGold } from '../lib/texte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  const brett = $derived(anschlagbrett(s));
  const f = $derived(brett.festtag);
  const n = $derived(brett.nennungen);
  const drachen = $derived(eigeneDrachen(s).filter((d) => d.status === 'stall'));
  const vorschau = $derived(festtagVorschau(s, 4).filter((x) => x.id !== f.id).slice(0, 3));
  const ergebnisse = $derived([...s.wettbewerb.ergebnisse].reverse().slice(0, 4));
  const offen = $derived(s.wettbewerb.offeneStarts.filter((x) => x.festtag === f.id));
  const selbstOffen = $derived(offenerSelbstStart(s, f.id));
  const wochenBis = $derived(f.woche - s.woche);
  let liga = $state<Liga>('dorf');
  let wahl = $state<Record<string, string>>({});
  const plakateHier = $derived(plakate(brett, liga));
  const rufHinweis = $derived(brett.eintraege.find((e) => e.veranstaltung.liga === liga)?.rufHinweis ?? null);

  /** Gewählter Drache eines Plakats: die Wahl, sonst der erste, der hier starten kann. */
  const gewaehlt = (p: Plakat): string | undefined =>
    (wahl[p.schluessel] && drachen.some((d) => d.id === wahl[p.schluessel]) ? wahl[p.schluessel] : undefined)
      ?? drachen.find((d) => plakatGrund(s, brett, p, d.id) === null)?.id ?? drachen[0]?.id;

  /** Aussicht vor der Nennung (ändert nichts); `null`, wenn sie sich nicht berechnen lässt. */
  function aussicht(vId: string | undefined, dId: string | undefined): Startaussicht | null {
    if (!vId || !dId || !brett.heute) return null;
    try {
      return startaussicht(s, vId, dId);
    } catch {
      return null;
    }
  }

  const personalName = (v: { disziplin: 'schau' | 'rennen' }): string => besterCoach(s, v.disziplin)?.name ?? 'das Personal';
  /** Name ohne den Festtag („Dorfschau (Funkendrache)“). */
  const kurz = (name: string): string => name.replace(`${f.name}: `, '');

  function nennen(vId: string, dId: string, fuehrung: Fuehrung): void {
    spiel.tueMit((st) => bereiteStartVor(st, vId, dId, { fuehrung }), (r) => {
      const wer = r.vorbereitung.fuehrung === 'selbst' ? 'Du führst selbst' : `${r.vorbereitung.personal?.name ?? 'Das Personal'} führt`;
      const geld = r.vorbereitung.start.gestundet ? 'Nenngeld angeschrieben – wird vom Preisgeld einbehalten' : `Startgebühr ${formatGold(r.vorbereitung.veranstaltung.startgebuehr)}`;
      return `${kurzname(s.drachen[dId]!)} ist genannt (${kurz(r.vorbereitung.veranstaltung.name)}). ${wer}. ${geld}.`;
    });
  }

  function austragen(): void {
    if (selbstOffen) oberflaeche.oeffne({ art: 'minispiel', startId: selbstOffen });
    else oberflaeche.trageAus(f.id);
  }

  const EINSCHAETZUNG_ART = { favorit: 'moos', podium: 'see', aussenseiter: 'glut', chancenlos: '' } as const;
  const EINSCHAETZUNG_SYMBOL = { favorit: 'pokal', podium: 'stern', aussenseiter: 'wind', chancenlos: 'kreuz' } as const;

  const rennText = (p: Plakat): string => {
    const r = STRECKENPROFILE[p.eintraege[0]!.veranstaltung.strecke ?? 'sprint'];
    return `${r.name} · zählt ${Object.entries(r.gewichte).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0)).map(([k]) => attributName(k)).join(', ')}`;
  };
  const ligaZu = (l: Liga): boolean => s.gestuet.ruf < LIGEN[l].rufMindestens;
  const dracheVon = (id: string) => s.drachen[id];
</script>

<Fenster breite="voll" titel="Anschlagbrett" untertitel="{f.name}{f.meisterschaft ? ' (Meisterschaft)' : ''} · {brett.heute ? 'diese Woche' : `in ${wochenBis} ${wochenBis === 1 ? 'Woche' : 'Wochen'} (Woche ${f.wocheImJahr})`}" onschliessen={schliessen}>
  <div class="brett">
    <div class="haupt">
      <p class="klein regel">
        {#if f.meisterschaft}<span class="abzeichen glut meister"><span aria-hidden="true">★</span> Meisterschaft – Preisgeld ×1,5, der Sieger trägt den Meistertitel</span>{/if}
        {#if brett.heute}
          Bis zu <strong>{NENNUNGSLIMIT} Starts</strong>, je Drache einer. <strong>Einen führst du selbst</strong> (Minispiel{s.einstellungen.assistenzmodus ? ', im Assistenzmodus mit p = 0,5' : ''}) – nur er stärkt die Bindung; die anderen führt das Personal.
        {:else}
          Nennen kannst du in der Festtagswoche. Bis dahin: trainieren, eine Schauvorbereitung, eine Technik üben.
        {/if}
        {#if f.klasse === 'art'}<br /><strong>Artklassen:</strong> Jeder Drache tritt in der Klasse seiner Art gegen seine Art an; Mischlinge starten nur in der offenen Klasse (an anderen Festtagen).{/if}
      </p>

      <div class="reiter" role="tablist" aria-label="Ligen">
        {#each LIGA_REIHENFOLGE as l (l)}
          <button type="button" role="tab" aria-selected={liga === l} onclick={() => (liga = l)}>
            {LIGEN[l].bezeichnung}{#if ligaZu(l)}<span class="klein">&nbsp;(ab Ruf {LIGEN[l].rufMindestens})</span>{/if}
          </button>
        {/each}
      </div>
      <p class="klein leise ruf">
        Dein Ruf: {s.gestuet.ruf}. Startgebühr {formatGold(LIGEN[liga].startgebuehr)}{LIGEN[liga].nenngeldStunden ? ' (bei leerer Truhe angeschrieben)' : ''}.
        {#if rufHinweis}<br /><Piktogramm name="stern" /> {rufHinweis}{:else}<br />Ruf für {['Siege', 'die Plätze 1 und 2', 'Podestplätze'][Math.max(0, LIGEN[liga].ruf.filter((x) => x > 0).length - 1)]} dieser Liga{LIGEN[liga].rufBis < 100 ? ` bis Ruf ${LIGEN[liga].rufBis}` : ''} – je Festtag einmal, für deinen besten Platz.{/if}
      </p>

      <div class="karten">
        {#each plakateHier as p (p.schluessel)}
          {@const dId = gewaehlt(p)}
          {@const v = plakatVeranstaltung(s, brett, p, dId)}
          {@const zugang = p.eintraege[0]!.zugang}
          {@const a = zugang ? null : aussicht(v?.id, dId)}
          {@const grund = plakatGrund(s, brett, p, dId)}
          <article class="plakat">
            <h4><Piktogramm name={p.disziplin === 'schau' ? 'pokal' : 'wind'} /> {p.disziplin === 'schau' ? `${LIGEN[p.liga].schau}${p.artklassen ? ' – Artklassen' : ' – offene Klasse'}` : kurz(p.eintraege[0]!.veranstaltung.name)}</h4>
            <p class="klein leise">{p.disziplin === 'schau' ? `${klassenText(p)} · zählt Standardtreue, Glanz, Symmetrie` : rennText(p)} · Preisgeld {p.eintraege[0]!.veranstaltung.preisgeld.map((x) => formatGold(x)).join(' / ')}</p>
            {#each p.genannt as g (g.startId)}
              <p class="klein"><Piktogramm name="haken" /> genannt: <strong>{dracheVon(g.drachenId) ? kurzname(dracheVon(g.drachenId)!) : g.drachenId}</strong>{p.artklassen ? ` – Artklasse ${ARTEN[f.veranstaltungen.find((x) => x.id === g.veranstaltungId)?.klasse as keyof typeof ARTEN]?.name ?? ''}` : ''}</p>
            {/each}
            {#if zugang}
              <p class="klein"><Piktogramm name="warnung" /> {zugang}</p>
            {:else if !brett.heute}
              <p class="klein leise">Nennungen in der Festtagswoche.</p>
            {:else if drachen.length > 0 && !drachen.some((d) => plakatGrund(s, brett, p, d.id) === null)}
              <p class="klein leise">{n.frei === 0 ? 'Alle drei Nennungen sind vergeben.' : 'Hier kann gerade kein weiterer Drache starten (Alter, Art, schon genannt oder Ruhestand).'}</p>
            {:else if drachen.length > 0}
              <label class="feld"><span class="klein">Drache</span>
                <select value={dId} onchange={(e) => (wahl[p.schluessel] = e.currentTarget.value)}>
                  {#each drachen as d (d.id)}<option value={d.id}>{kurzname(d)} ({artBezeichnung(d.artanteile)}){plakatGrund(s, brett, p, d.id) ? ' – geht nicht' : ''}</option>{/each}
                </select>
              </label>
              {#if p.artklassen && v && dId}
                <p class="klein klasse"><Piktogramm name="stern" /> {kurzname(dracheVon(dId)!)} startet in der <strong>Artklasse {ARTEN[v.klasse as keyof typeof ARTEN]?.name}</strong> – gegen {a?.gegner.length ?? 7} Drachen dieser Art.</p>
              {/if}
              {#if a}
                <div class="aussicht">
                  <p class="einschaetzung">
                    <span class="abzeichen {EINSCHAETZUNG_ART[a.einschaetzung]}"><Piktogramm name={EINSCHAETZUNG_SYMBOL[a.einschaetzung]} /> {EINSCHAETZUNG_NAMEN[a.einschaetzung]}</span>
                    <span>{a.text.includes(':') ? a.text.slice(a.text.indexOf(':') + 1).trim() : ''}</span>
                  </p>
                  {#if a.zahlen}
                    <p class="klein ziffern">Basiswert {formatEins(a.zahlen.basiswert)} · Korridor {formatEins(a.zahlen.korridor.min)}–{formatEins(a.zahlen.korridor.max)}{a.zahlen.personal ? ` · mit ${a.zahlen.personal.name}: Platz ${a.zahlen.personal.platz}` : ''}</p>
                  {:else}
                    <p class="klein leise">Zahlen zeigt erst der Messstand im Labor.</p>
                  {/if}
                  {#if a.einfluesse.length > 0}<p class="klein">{a.einfluesse.map((x) => (x.text === 'unbekannte Eigenheit' ? 'eine noch unbekannte Eigenheit wirkt mit' : x.text)).join(' · ')}</p>{/if}
                  {#if a.gestundet > 0}<p class="klein">Die Truhe ist leer: Das Nenngeld wird angeschrieben und vom Preisgeld einbehalten.</p>{/if}
                  <details class="gegner klein">
                    <summary>Gegner: {a.gegner.length} Gestüte</summary>
                    <ul>
                      {#each a.gegner as g, i (i)}
                        <li><strong>{g.name}</strong> <span class="leise">{ARTEN[g.art].name} · {g.gestuet}</span>{#if g.bekanntText}<br /><span class="bekannt">Zuletzt: {g.bekanntText}</span>{/if}</li>
                      {/each}
                    </ul>
                  </details>
                </div>
              {:else if grund}
                <p class="klein"><Piktogramm name="warnung" /> {grund}</p>
              {/if}
              {#if v && dId}
                <div class="reihe">
                  {#if a?.selbstMoeglich}
                    <Aktionsknopf art="klein" {grund} onclick={() => nennen(v.id, dId, 'selbst')}><span aria-hidden="true">★</span> Nennen, selbst führen</Aktionsknopf>
                  {/if}
                  <Aktionsknopf art={a?.selbstMoeglich ? 'leise klein' : 'klein'} {grund} onclick={() => nennen(v.id, dId, 'personal')}><Piktogramm name="person" /> Nennen, {personalName(v)} führt</Aktionsknopf>
                </div>
              {/if}
            {:else}
              <p class="klein leise">Kein Drache im Stall.</p>
            {/if}
          </article>
        {/each}
      </div>
    </div>

    <aside class="seite">
      {#if brett.heute}
        <section class="nennungen" aria-label="Deine Nennungen">
          <h3>Deine Nennungen <span class="klein leise">({n.starts.length} von {NENNUNGSLIMIT})</span></h3>
          {#if n.starts.length === 0}<p class="leise klein">Noch niemand genannt – wähle links Liga und Drachen.</p>{/if}
          <ul class="liste-schlicht">
            {#each n.starts as x (x.startId)}
              {@const d = dracheVon(x.drachenId)}
              {@const v = f.veranstaltungen.find((y) => y.id === x.veranstaltungId)}
              {@const e = s.wettbewerb.ergebnisse.find((y) => y.startId === x.startId)}
              <li class="start">
                {#if d}<DrachenBild aussehen={drachenAussehen(s, d.id)} alt="" breite={64} hoehe={42} grund="keiner" />{/if}
                <div>
                  <strong>{d ? kurzname(d) : x.drachenId}</strong><br /><span class="klein">{v ? kurz(v.name) : x.veranstaltungId}</span>
                  <span class="reihe klein marken">
                    {#if x.fuehrung === 'selbst'}<span class="abzeichen glut"><span aria-hidden="true">★</span> selbst geführt</span>
                    {:else}<span class="abzeichen"><Piktogramm name="person" /> {v ? personalName(v) : 'Personal'} führt</span>{/if}
                    {#if e}<span class="abzeichen moos"><Piktogramm name="haken" /> Platz {e.platz} von {e.teilnehmer}</span>{/if}
                  </span>
                  {#if !x.gewertet && (x.fuehrung === 'selbst' || pruefeFuehrung(s, x.startId, 'selbst') === null)}
                    <span class="reihe">
                      {#if x.fuehrung === 'selbst'}
                        <button class="knopf klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'minispiel', startId: x.startId })}><Piktogramm name="start" /> Antreten</button>
                        <button class="knopf leise klein" type="button" onclick={() => spiel.tue((st) => setzeFuehrung(st, x.startId, 'personal'))}>Personal führen lassen</button>
                      {:else}
                        <button class="knopf leise klein" type="button" onclick={() => spiel.tue((st) => setzeFuehrung(st, x.startId, 'selbst'))}><span aria-hidden="true">★</span> Selbst führen</button>
                      {/if}
                    </span>
                  {/if}
                </div>
              </li>
            {/each}
          </ul>
          {#if offen.length > 0}
            <p class="austragen">
              <button class="knopf moos" type="button" onclick={austragen}><Piktogramm name="start" /> {selbstOffen ? 'Starts austragen: zuerst dein Start' : 'Starts austragen'}</button>
              <span class="klein">{selbstOffen ? 'Erst dein Minispiel, dann führt das Personal die übrigen Starts.' : 'Das Personal führt die Starts; danach siehst du alle Ergebnisse.'}</span>
            </p>
          {:else if n.starts.length > 0}
            <p><button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'ergebnis', festtagId: f.id })}><Piktogramm name="pokal" /> Ergebnisse des Festtags</button></p>
          {/if}
        </section>
      {/if}

      <section>
        <h3><Piktogramm name="kalender" /> Nächste Festtage</h3>
        <ul class="liste-schlicht klein">
          {#each vorschau as x (x.id)}
            <li><strong>in {x.woche - s.woche} Wo.</strong> (Woche {x.wocheImJahr}{kalender(x.woche).jahr !== kalender(s.woche).jahr ? `, Jahr ${x.jahr}` : ''}): {x.name} <span class="leise">· Schau {x.klasse === 'art' ? 'in Artklassen' : 'offene Klasse'}</span>{#if x.meisterschaft && !x.name.includes('Meisterschaft')} <span class="abzeichen glut"><span aria-hidden="true">★</span> Meisterschaft</span>{/if}</li>
          {/each}
        </ul>
        <p><button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'jahreswertung' })}><Piktogramm name="pokal" /> Jahreswertung der Gestüte</button></p>
      </section>
      <section>
        <h3>Letzte Ergebnisse</h3>
        <ul class="liste-schlicht klein">
          {#each ergebnisse as e (e.startId)}
            <li>
              <button class="link" type="button" onclick={() => oberflaeche.oeffne({ art: 'ergebnis', festtagId: e.festtag })}><strong>Platz {e.platz}</strong></button>
              · {s.drachen[e.drachenId]?.rufname ?? '?'} · {e.veranstaltung}{e.meisterschaft ? ' ★' : ''}
              <span class="leise">({e.fuehrung === 'selbst' ? 'selbst geführt' : 'Personal'})</span>
            </li>
          {:else}<li class="leise">Noch keine Starts.</li>{/each}
        </ul>
      </section>
    </aside>
  </div>
  {#snippet fuss()}<button class="knopf leise" type="button" onclick={schliessen}>Schließen</button>{/snippet}
</Fenster>

<style>
  .brett {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(16rem, 22rem);
    gap: 0.6rem 1.2rem;
    align-items: start;
  }
  @media (max-width: 70rem) {
    .brett {
      grid-template-columns: 1fr;
    }
  }
  .regel {
    margin: 0 0 0.6rem;
  }
  .meister {
    font-weight: 700;
    margin-right: 0.4rem;
  }
  h3,
  h4 {
    display: flex;
    gap: 0.4rem;
    align-items: center;
  }
  h3 {
    margin: 0.2rem 0 0.3rem;
    font-size: 1.05rem;
  }
  h4 {
    margin: 0;
    font-size: 1.05rem;
  }
  .seite {
    display: grid;
    gap: 0.6rem;
  }
  .seite section p {
    margin: 0.3rem 0 0;
  }
  .nennungen {
    padding: 0.3rem 0.7rem 0.6rem;
    border-radius: 6px;
    background: rgb(236 220 185 / 0.55);
    border: 1px solid rgb(110 80 40 / 0.3);
  }
  .start {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.5rem;
    align-items: center;
    padding: 0.3rem;
    border-radius: 6px;
    background: rgb(255 250 238 / 0.55);
  }
  .start .reihe {
    margin-top: 0.2rem;
  }
  .austragen {
    display: grid;
    gap: 0.3rem;
    margin: 0.5rem 0 0;
  }
  .ruf {
    margin: -0.5rem 0 0.5rem;
  }
  .karten {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(19rem, 1fr));
    gap: 0.7rem;
  }
  .plakat {
    display: grid;
    gap: 0.35rem;
    align-content: start;
    padding: 0.7rem 0.9rem;
    border-radius: 6px;
    background: rgb(255 250 238 / 0.55);
    border: 1px solid rgb(110 80 40 / 0.35);
    box-shadow: 2px 3px 0 rgb(110 80 40 / 0.2);
  }
  .plakat p {
    margin: 0;
  }
  .klasse {
    color: var(--glut-tief);
  }
  .feld {
    display: grid;
    gap: 0.15rem;
  }
  .aussicht {
    display: grid;
    gap: 0.25rem;
    padding: 0.4rem 0.6rem;
    border-left: 3px solid rgb(110 80 40 / 0.45);
    background: rgb(255 252 244 / 0.5);
  }
  .einschaetzung {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    align-items: center;
    font-weight: 600;
  }
  .gegner summary {
    cursor: pointer;
  }
  .gegner ul {
    margin: 0.3rem 0 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 0.2rem;
  }
  .bekannt {
    color: var(--tinte-leise);
    font-style: italic;
  }
  .link {
    border: 0;
    background: none;
    padding: 0;
    font: inherit;
    color: var(--glut-tief);
    text-decoration: underline;
    cursor: var(--zeiger-benutzen);
  }
</style>
