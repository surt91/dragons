<!--
  Anschlagbrett (Stadt, Halt „Festtag“): der Festtag dieser Woche bzw. der nächste mit den Ligen (Zugang nach Ruf, Hinweis
  auf den Ruf-Deckel) und je Liga einem Plakat je Disziplin (Schau, Rennen, Zielschießen). An Artklassen-Festtagen hat jede Art ihre
  eigene Schau – der gewählte Drache startet in der Klasse seiner Art, Mischlinge nur in der offenen Klasse (`anschlag.ts`).
  Je Drache die Startaussicht (ohne Messstand nur in Worten und mit den Gegnern samt letzter Begegnung, mit Messstand mit
  Zahlen), die Nennung von bis zu drei Drachen und die Wahl, welchen Start der Züchter selbst führt (die anderen führt das
  Personal). Rechts die Nennungen mit „Starts austragen“ (Minispiel des selbst geführten Starts, danach die Ergebnisse),
  die nächsten beiden Festtage und Knöpfe zu Jahreswertung und letzten Ergebnissen – im Normalfall ohne Scrollen. Damit
  drei Plakate nebeneinander passen, stehen Zahlen, Einflüsse und Gegner der Aussicht aufklappbar.
  In der Dorfliga wird die Startgebühr bei leerer Truhe angeschrieben.
  Im Kampf nennt das Plakat den Spieltag der Kampfliga, die Ringregel (was sie bevorzugt), den Gegner laut Spielplan und
  die Siegprämie ((ADR 0028, 0033)); der Ligakampf belegt keine Nennung und lässt sich zusätzlich selbst kämpfen. Unter den
  Plakaten stehen Tabelle und Spielplan der Kampfliga der gewählten Liga (`KampfligaTeil`). Geschonte Drachen
  stehen mit „geschont“ in der Wahl und mit dem Grund darunter (`pruefeStart` fragt `einsatzGrund`).
  Steht das Aushängeschild eines Rivalen im Feld (ADR 0027), nennt das Plakat es mit Kopf und Züchter; in der Liste der
  Gegner trägt der Starter seinen Namen. Ein Klick öffnet die Rivalen-Karte.
  Plakate und rechte Spalte schneiden je für sich (`data-schnittspalte`, schnittkante.ts): Bei großer Schrift hatten die
  vier Spalten keine gemeinsame freie Kante mehr.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import {
    ARTEN, type Disziplin, EINSCHAETZUNG_NAMEN, type Fuehrung, KAMPFART_REGEL, LIGA_REIHENFOLGE, LIGEN, type Liga, NENNUNGSLIMIT, type Startaussicht,
    type Veranstaltung, anschlagbrett, artBezeichnung, bereiteStartVor, besterCoach, eigeneDrachen, festtagVorschau, kalender,
    ergebnisText, istUnterwegs, offeneSelbstStarts, pruefeFuehrung, rennGewichte, setzeFuehrung, startaussicht, zielGewichte,
    aushaengeschilderImFeld, schonungsGrund, rivaleMitGesicht, zuechter, zuechterName, belegtNennung, startAusgangText,
  } from '@drachen/kern';
  import KampfligaTeil from './KampfligaTeil.svelte';
  import AushaengeschildMarke from '../lib/komponenten/AushaengeschildMarke.svelte';
  import type { InfoSchluessel } from '../lib/katalog.ts';
  import { DISZIPLIN_ANZEIGE, festtagText } from '../lib/disziplinen.ts';
  import Fenster from './Fenster.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { type Plakat, klassenName, klassenText, plakatGrund, plakatVeranstaltung, plakate, startText } from '../lib/anschlag.ts';
  import { drachenAussehen, kurzname } from '../raeume/hilfen.ts';
  import { anzahl, attributName, formatEins, formatGold } from '../lib/texte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  const brett = $derived(anschlagbrett(s));
  const f = $derived(brett.festtag);
  const n = $derived(brett.nennungen);
  const drachen = $derived(eigeneDrachen(s).filter((d) => d.status === 'stall'));
  const vorschau = $derived(festtagVorschau(s, 3).filter((x) => x.id !== f.id).slice(0, 2));
  /** Letzter Festtag mit Ergebnissen (die Liste steht im Ergebnisfenster; hier bliebe kein Platz neben drei Plakaten). */
  const letzte = $derived(s.wettbewerb.ergebnisse.findLast((e) => e.festtag !== f.id) ?? s.wettbewerb.ergebnisse.at(-1));
  const offen = $derived(s.wettbewerb.offeneStarts.filter((x) => x.festtag === f.id));
  const selbstOffen = $derived(offeneSelbstStarts(s, f.id));
  /** Nennungen, die einen der drei Plätze belegen (Ligakampf und Kampfturnier nicht, ADR 0033, 0034). */
  const belegt = $derived(n.starts.filter((x) => belegtNennung(x.modus)).length);
  const kampfModus = $derived(brett.eintraege.find((e) => e.kampf)?.kampf?.modus ?? null);
  function kampfZusatz(m: typeof kampfModus): { readonly text: string; readonly info: 'kampfliga' | 'kampfturnier' } | null {
    switch (m) {
      case 'liga': return { text: 'der Ligakampf', info: 'kampfliga' };
      case 'turnier': return { text: 'das Kampfturnier', info: 'kampfturnier' };
      case null: return null;
      default: return m satisfies never;
    }
  }
  const zusatz = $derived(kampfZusatz(kampfModus));
  const wochenBis = $derived(f.woche - s.woche);
  /** Zu Beginn die Liga des ersten eigenen Starts an diesem Festtag (etwa des Ligakampfs), sonst die Dorfliga. */
  let liga = $state<Liga>(untrack(() => f.veranstaltungen.find((v) => n.starts.some((x) => x.veranstaltungId === v.id))?.liga ?? 'dorf'));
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

  const personalName = (v: { disziplin: Disziplin }): string => besterCoach(s, v.disziplin)?.name ?? 'das Personal';
  /** Name ohne den Festtag („Dorfschau (Funkendrache)“). */
  const kurz = (name: string): string => name.replace(`${f.name}: `, '');

  function anmelden(vId: string, dId: string, fuehrung: Fuehrung): void {
    spiel.tueMit((st) => bereiteStartVor(st, vId, dId, { fuehrung }), (r) => {
      const wer = r.vorbereitung.fuehrung === 'selbst' ? 'Du führst selbst' : `${r.vorbereitung.personal?.name ?? 'Das Personal'} führt`;
      const geld = r.vorbereitung.start.gestundet ? 'Startgebühr angeschrieben – wird vom Preisgeld einbehalten' : `Startgebühr ${formatGold(r.vorbereitung.veranstaltung.startgebuehr)}`;
      return `${kurzname(s.drachen[dId]!)} ist angemeldet (${kurz(r.vorbereitung.veranstaltung.name)}). ${wer}. ${geld}.`;
    });
  }

  function austragen(): void {
    const erster = selbstOffen[0];
    if (erster) oberflaeche.oeffne({ art: 'minispiel', startId: erster });
    else oberflaeche.trageAus(f.id);
  }

  const EINSCHAETZUNG_ART = { favorit: 'moos', podium: 'see', aussenseiter: 'glut', chancenlos: '' } as const;
  const EINSCHAETZUNG_SYMBOL = { favorit: 'pokal', podium: 'stern', aussenseiter: 'wind', chancenlos: 'kreuz' } as const;

  /** Die drei Werte, die am meisten zählen (die Plakate stehen zu dritt nebeneinander und bleiben kurz). */
  const gewichtText = (g: Readonly<Partial<Record<string, number>>>): string =>
    `zählt ${Object.entries(g).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0)).slice(0, 3).map(([k]) => attributName(k)).join(', ')}`;
  /** Was zählt – im Rennen je Strecke und Rennklasse, im Zielschießen je Zielbahn (Gewichte aus dem Kern); die Schau sagt es der Standard. */
  function zaehltText(v: Veranstaltung): string | null {
    switch (v.disziplin) {
      case 'schau': return null;
      case 'rennen': return gewichtText(rennGewichte(v));
      case 'zielschiessen': return gewichtText(zielGewichte(v));
      // Im Kampf zeigt das Plakat Ringregel und Losgegner eigens (`AnschlagEintrag.kampf`).
      case 'kampf': return null;
      default: return v.disziplin satisfies never;
    }
  }
  /** Überschrift eines Plakats: die Schau mit ihrer Klasse (Artklassen oder offene Klasse), sonst der Name der Veranstaltung. */
  function plakatTitel(p: Plakat, v: Veranstaltung): { titel: string; klasse: { text: string; info: InfoSchluessel } | null } {
    switch (p.disziplin) {
      case 'schau': return { titel: LIGEN[p.liga].schau, klasse: p.klassen ? { text: 'Artklassen', info: 'artklasse' } : { text: 'offene Klasse', info: 'offeneKlasse' } };
      case 'rennen':
      case 'zielschiessen':
      case 'kampf': return { titel: kurz(v.name), klasse: null };
      default: return p.disziplin satisfies never;
    }
  }
  const ligaZu = (l: Liga): boolean => s.gestuet.ruf < LIGEN[l].rufMindestens;
  /** Name des Züchters eines Rivalen-Gestüts mit Gesicht (ADR 0027), sonst `null`. */
  function zuechterVon(gestuet: string): string | null {
    const id = rivaleMitGesicht(gestuet);
    const z = id ? zuechter(id) : null;
    return z ? zuechterName(z) : null;
  }
  const dracheVon = (id: string) => s.drachen[id];
</script>

<Fenster breite="voll" schnitt="spalten" titel="Anschlagbrett" untertitel="{f.name}{f.meisterschaft ? ' (Meisterschaft)' : ''} · {brett.heute ? 'diese Woche' : `in ${anzahl(wochenBis, 'Woche', 'Wochen')} (Woche ${f.wocheImJahr})`}" onschliessen={schliessen}>
  <div class="brett">
    <div class="haupt">
      <div class="regel">
        {#if f.meisterschaft}<span class="abzeichen glut meister"><span aria-hidden="true">★</span> Meisterschaft<Info von="meisterschaft" /></span>{/if}
        {#if brett.heute}
          <span>Bis zu {NENNUNGSLIMIT} Starts<Info von="festtag" />, einen davon selbst geführt<Info von="selbstFuehren" />{#if zusatz}; dazu {zusatz.text}<Info von={zusatz.info} />{/if}.</span>
        {:else}
          <span>Anmelden kannst du ab Woche {f.wocheImJahr}<Info von="festtag" />.</span>
        {/if}
        {#if s.einstellungen.assistenzmodus}<span class="abzeichen">Assistenzmodus<Info von="assistenzmodus" /></span>{/if}
      </div>

      <div class="reiter" role="tablist" aria-label="Ligen">
        {#each LIGA_REIHENFOLGE as l (l)}
          <button type="button" role="tab" aria-selected={liga === l} onclick={() => (liga = l)}>
            {LIGEN[l].bezeichnung}{#if ligaZu(l)}<span class="klein">&nbsp;(ab Ruf {LIGEN[l].rufMindestens})</span>{/if}
          </button>
        {/each}
      </div>
      <p class="klein ruf">
        <span>Liga<Info von="liga" /></span> · <span>Dein Ruf: {s.gestuet.ruf}<Info von="ruf" /></span> · <span>Startgebühr {formatGold(LIGEN[liga].startgebuehr)}<Info von="startgebuehr" /></span>
      </p>
      {#if rufHinweis}<p class="klein ruf"><Piktogramm name="stern" /> {rufHinweis}</p>{/if}

      <div class="karten">
        {#each plakateHier as p, pi (p.schluessel)}
          {@const dId = gewaehlt(p)}
          {@const v = plakatVeranstaltung(s, brett, p, dId)}
          {@const zugang = p.eintraege[0]!.zugang}
          {@const a = zugang ? null : aussicht(v?.id, dId)}
          {@const grund = plakatGrund(s, brett, p, dId)}
          {@const anzeige = DISZIPLIN_ANZEIGE[p.disziplin]}
          {@const kopf = plakatTitel(p, v ?? p.eintraege[0]!.veranstaltung)}
          {@const zaehlt = zaehltText(v ?? p.eintraege[0]!.veranstaltung)}
          {@const schilder = p.eintraege.flatMap((e) => aushaengeschilderImFeld(s.zufall.seed, e.veranstaltung))}
          <article class="plakat" data-plakat={p.schluessel} data-disziplin={p.disziplin} data-schnittspalte>
            <h4>
              <Piktogramm name={anzeige.piktogramm} />
              <span>{kopf.titel}<Info von={anzeige.info} />{#if kopf.klasse} – {kopf.klasse.text}<Info von={kopf.klasse.info} />{/if}</span>
            </h4>
            {#if p.eintraege[0]!.kampf}
              {@const k = p.eintraege[0]!.kampf}
              {#if k.modus === 'liga'}
                <p class="klein leise" data-siegpraemie>Spieltag {k.spieltag + 1} von {k.spieltage} · Siegprämie {formatGold(k.siegpraemie)}<Info von="kampfliga" /></p>
                <p class="klein" data-ringregel><strong>{k.ringregel.name}</strong><Info von="ringregel" />: {k.ringregel.bevorzugt}</p>
                {#if k.gegner}
                  <p class="klein am-start" data-ligagegner>
                    <span>Gegner laut Spielplan<Info von="spielplan" />:</span>
                    {#if k.gegner.aushaengeschild}<AushaengeschildMarke rivale={k.gegner.aushaengeschild.rivale} imJahr={k.gegner.aushaengeschild.imJahr} kopf={28} zuechter />{:else}<strong>{k.gegner.name}</strong>{/if}
                    <span class="leise">{ARTEN[k.gegner.art].name} · {k.gegner.gestuet}</span>
                    {#if !k.gegner.aushaengeschild && zuechterVon(k.gegner.gestuet)}<span class="leise" data-zuechter>Züchter: {zuechterVon(k.gegner.gestuet)}</span>{/if}
                  </p>
                {/if}
              {:else if k.modus === 'turnier'}
                <p class="klein leise" data-turnierpraemie>K.-o.-Turnier · Preisgeld {k.preisgeld.join(' / ')} Gold<Info von="kampfturnier" /></p>
                {#if k.ringregel}
                  <p class="klein" data-ringregel><strong>{k.ringregel.name}</strong><Info von="ringregel" />: {k.ringregel.bevorzugt}</p>
                {:else}
                  <p class="klein" data-kampfart="ko"><strong>{KAMPFART_REGEL.ko.name}</strong>: {KAMPFART_REGEL.ko.kurz}</p>
                {/if}
                <p class="klein am-start" data-turniergegner>
                  <span data-setzplatz={k.setzplatz}>Setzplatz {k.setzplatz} · Viertelfinale gegen</span>
                  {#if k.erstgegner.aushaengeschild}<AushaengeschildMarke rivale={k.erstgegner.aushaengeschild.rivale} imJahr={k.erstgegner.aushaengeschild.imJahr} kopf={28} zuechter />{:else}<strong>{k.erstgegner.name}</strong>{/if}
                  <span class="leise">{ARTEN[k.erstgegner.art].name} · {k.erstgegner.gestuet}</span>
                  {#if !k.erstgegner.aushaengeschild && zuechterVon(k.erstgegner.gestuet)}<span class="leise" data-zuechter>Züchter: {zuechterVon(k.erstgegner.gestuet)}</span>{/if}
                </p>
              {/if}
            {:else}
              <p class="klein leise">{zaehlt ? `${zaehlt} · ` : ''}Preisgeld {p.eintraege[0]!.veranstaltung.preisgeld.join(' / ')} Gold</p>
            {/if}
            {#if schilder.length > 0 && !p.eintraege[0]!.kampf}
              <p class="klein am-start" data-am-start>
                <span>Am Start<Info von="aushaengeschild" />:</span>
                {#each schilder as a (a.rivale)}<AushaengeschildMarke rivale={a.rivale} imJahr={a.imJahr} kopf={28} zuechter />{/each}
              </p>
            {/if}
            {#if p.klassen}<p class="klein leise" data-klassen>{klassenText(p)}{#if anzeige.klassenInfo}<Info von={anzeige.klassenInfo} />{/if}</p>{/if}
            {#each p.genannt as g (g.startId)}
              <p class="klein"><Piktogramm name="haken" /> angemeldet: <strong>{dracheVon(g.drachenId) ? kurzname(dracheVon(g.drachenId)!) : g.drachenId}</strong>{p.klassen ? ` – ${klassenName(f.veranstaltungen.find((x) => x.id === g.veranstaltungId))}` : ''}</p>
            {/each}
            {#if zugang}
              <p class="klein"><Piktogramm name="warnung" /> {zugang}</p>
            {:else if !brett.heute}
              <p class="klein leise">Anmelden ab Woche {f.wocheImJahr}.</p>
            {:else if drachen.length > 0 && !drachen.some((d) => plakatGrund(s, brett, p, d.id) === null)}
              <p class="klein leise">{n.frei === 0 && !p.eintraege[0]!.kampf ? `Alle ${NENNUNGSLIMIT} Anmeldungen sind vergeben.` : 'Hier kann gerade kein Drache starten.'}</p>
            {:else if drachen.length > 0}
              <label class="feld"><span class="klein">Drache</span>
                <select value={dId} onchange={(e) => (wahl[p.schluessel] = e.currentTarget.value)}>
                  {#each drachen as d (d.id)}<option value={d.id}>{kurzname(d)}, {artBezeichnung(d.artanteile)}{istUnterwegs(s, d.id) ? ' – unterwegs' : schonungsGrund(s, d.id) ? ' – geschont' : plakatGrund(s, brett, p, d.id) ? ' – geht nicht' : ''}</option>{/each}
                </select>
              </label>
              {#if p.klassen && v && dId}
                <p class="klein klasse" data-startet><Piktogramm name="stern" /> {startText(v)}</p>
              {/if}
              {#if a}
                <div class="aussicht">
                  <p class="einschaetzung">
                    <span class="abzeichen {EINSCHAETZUNG_ART[a.einschaetzung]}"><Piktogramm name={EINSCHAETZUNG_SYMBOL[a.einschaetzung]} /> {EINSCHAETZUNG_NAMEN[a.einschaetzung]}</span>{#if pi === 0}<Info von="einschaetzung" />{/if}
                    <span>{a.text.includes(':') ? a.text.slice(a.text.indexOf(':') + 1).trim() : ''}</span>
                  </p>
                  {#if a.zuSchlagen && !a.kampfgegner}
                    {@const dz = a.veranstaltung.disziplin}
                    <p class="klein ziffern" data-zu-schlagen>Zu schlagen: <strong>{ergebnisText(dz, a.zuSchlagen.sieg)}</strong>{a.zuSchlagen.podest !== null ? ` · Podest ab ${ergebnisText(dz, a.zuSchlagen.podest)}` : ''}<Info von={DISZIPLIN_ANZEIGE[dz].wertungInfo} /></p>
                  {/if}
                  {#if a.gestundet > 0}<p class="klein">Leere Truhe: Die Startgebühr wird angeschrieben.</p>{/if}
                  <!-- Zahlen, Einflüsse und Gegner aufklappbar: drei Plakate stehen nebeneinander und bleiben kurz -->
                  {#if a.kampfgegner}
                    <!-- Kampfliga: Die Gegner der Liga stehen in der Tabelle; hier nur, was den eigenen Drachen verschiebt -->
                    {#if a.einfluesse.length > 0}<p class="klein">{a.einfluesse.map((x) => (x.text === 'unbekannte Eigenheit' ? 'eine noch unbekannte Eigenheit wirkt mit' : x.text)).join(' · ')}</p>{/if}
                  {:else}
                    <details class="gegner klein" data-aussicht>
                      <summary>Gegner: {a.gegner.length} Gestüte</summary>
                      {#if a.zahlen}
                        <p class="ziffern" data-erwartet>Dein Drache: {a.zahlen.stufen.map((x) => `${x.name} ${ergebnisText(a.veranstaltung.disziplin, x.ergebnis)}`).join(' · ')}{a.zahlen.personal ? ` · mit ${a.zahlen.personal.name}: Platz ${a.zahlen.personal.platz}` : ''}</p>
                      {/if}
                      {#if a.einfluesse.length > 0}<p>{a.einfluesse.map((x) => (x.text === 'unbekannte Eigenheit' ? 'eine noch unbekannte Eigenheit wirkt mit' : x.text)).join(' · ')}</p>{/if}
                      <ul>
                        {#each a.gegner as g, i (i)}
                          <li>{#if g.aushaengeschild}<AushaengeschildMarke rivale={g.aushaengeschild.rivale} imJahr={g.aushaengeschild.imJahr} kopf={24} />{:else}<strong>{g.name}</strong>{/if} <span class="leise">{ARTEN[g.art].name} · {g.gestuet}</span>{#if g.bekanntText}<br /><span class="bekannt">Zuletzt: {g.bekanntText}</span>{/if}</li>
                        {/each}
                      </ul>
                    </details>
                  {/if}
                </div>
              {:else if grund}
                <p class="klein"><Piktogramm name="warnung" /> {grund}</p>
              {/if}
              {#if v && dId}
                <div class="anmelden" data-anmelden>
                  <span class="klein">Anmelden<Info von="anmelden" />:</span>
                  <div class="anmelde-knoepfe">
                    {#if a?.selbstMoeglich}
                      <Aktionsknopf art="klein" {grund} onclick={() => anmelden(v.id, dId, 'selbst')}><span aria-hidden="true">★</span> {p.eintraege[0]!.kampf ? 'Selbst kämpfen' : 'Selbst führen'}</Aktionsknopf>
                    {/if}
                    <Aktionsknopf art={a?.selbstMoeglich ? 'leise klein' : 'klein'} {grund} onclick={() => anmelden(v.id, dId, 'personal')}><Piktogramm name="person" /> {personalName(v)} führt</Aktionsknopf>
                  </div>
                </div>
              {/if}
            {:else}
              <p class="klein leise">Kein Drache im Stall.</p>
            {/if}
          </article>
        {/each}
      </div>
      <KampfligaTeil {liga} />
    </div>

    <aside class="seite" data-schnittspalte>
      {#if brett.heute}
        <section class="nennungen" aria-label="Deine Anmeldungen" data-nennungen>
          <h3>Deine Anmeldungen <span class="klein leise">({belegt} von {NENNUNGSLIMIT}{n.starts.length > belegt && zusatz ? `, dazu ${zusatz.text}` : ''})</span></h3>
          {#if n.starts.length === 0}<p class="leise klein">Noch niemand angemeldet.</p>{/if}
          <ul class="liste-schlicht">
            {#each n.starts as x (x.startId)}
              {@const d = dracheVon(x.drachenId)}
              {@const v = f.veranstaltungen.find((y) => y.id === x.veranstaltungId)}
              {@const e = s.wettbewerb.ergebnisse.find((y) => y.startId === x.startId)}
              <li class="start" data-nennung={x.startId}>
                {#if d}<DrachenBild aussehen={drachenAussehen(s, d.id)} alt="" breite={64} hoehe={42} grund="keiner" />{/if}
                <div>
                  <strong>{d ? kurzname(d) : x.drachenId}</strong><br /><span class="klein">{v ? kurz(v.name) : x.veranstaltungId}</span>
                  <span class="reihe klein marken">
                    {#if x.fuehrung === 'selbst'}<span class="abzeichen glut"><span aria-hidden="true">★</span> selbst geführt</span>
                    {:else}<span class="abzeichen"><Piktogramm name="person" /> {v ? personalName(v) : 'Personal'} führt</span>{/if}
                    {#if e}<span class="abzeichen moos"><Piktogramm name="haken" /> {startAusgangText(e)}</span>{/if}
                  </span>
                  {#if !x.gewertet && (x.fuehrung === 'selbst' || pruefeFuehrung(s, x.startId, 'selbst') === null)}
                    <span class="reihe">
                      {#if x.fuehrung === 'selbst'}
                        <button class="knopf klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'minispiel', startId: x.startId })}><Piktogramm name="start" /> Antreten</button>
                        <button class="knopf leise klein" type="button" onclick={() => spiel.tue((st) => setzeFuehrung(st, x.startId, 'personal'))}>Personal führt</button>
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
              <button class="knopf moos" type="button" onclick={austragen}><Piktogramm name="start" /> Starts austragen</button>
              <span class="klein">{selbstOffen.length > 1 ? 'Zuerst spielst du deine beiden Starts.' : selbstOffen.length > 0 ? 'Zuerst spielst du deinen Start.' : 'Das Personal führt alle Starts.'}</span>
            </p>
          {:else if n.starts.length > 0}
            <p><button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'ergebnis', festtagId: f.id })}><Piktogramm name="pokal" /> Ergebnisse</button></p>
          {/if}
        </section>
      {/if}

      <section>
        <h3><Piktogramm name="kalender" /> Nächste Festtage</h3>
        <ul class="liste-schlicht klein">
          {#each vorschau as x (x.id)}
            <li><strong>Woche {x.wocheImJahr}{kalender(x.woche).jahr !== kalender(s.woche).jahr ? `, Jahr ${x.jahr}` : ''}:</strong> {x.name}{#if x.meisterschaft && !x.name.includes('Meisterschaft')} <span class="abzeichen glut"><span aria-hidden="true">★</span> Meisterschaft</span>{/if}<br /><span class="leise">{festtagText(x)}</span></li>
          {/each}
        </ul>
        <p class="reihe">
          <button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'jahreswertung' })}><Piktogramm name="pokal" /> Jahreswertung</button>
          {#if letzte}<button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'ergebnis', festtagId: letzte.festtag })}><Piktogramm name="stern" /> Letzte Ergebnisse</button>{/if}
        </p>
      </section>
    </aside>
  </div>
  {#snippet fuss()}<button class="knopf leise" type="button" onclick={schliessen}>Schließen</button>{/snippet}
</Fenster>

<style>
  .am-start {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem 0.8rem;
    align-items: center;
    margin: 0.2rem 0;
  }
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
    border-radius: 2px;
    background: rgb(236 220 185 / 0.55);
    border: 1px solid rgb(110 80 40 / 0.3);
  }
  .start {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.5rem;
    align-items: center;
    padding: 0.3rem;
    border-radius: 2px;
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
  .ruf + .ruf {
    margin-top: -0.3rem;
  }
  /* Anmelden steht unten im Plakat, die Knöpfe gleich breit untereinander (Spieltest 2, Nr. 17) */
  .anmelden {
    display: grid;
    gap: var(--a1);
    margin-top: auto;
    padding-top: var(--a2);
  }
  .anmelde-knoepfe {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--a1);
    min-width: 0;
  }
  .anmelde-knoepfe > :global(.aktion) {
    display: grid;
    justify-items: stretch;
    min-width: 0;
  }
  .anmelde-knoepfe :global(.knopf) {
    width: 100%;
    max-width: 100%;
    min-width: 0;
    box-sizing: border-box;
    white-space: normal;
    overflow-wrap: anywhere;
  }
  .regel {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    align-items: center;
  }
  /* Plakate gleich hoch, auch über Zeilen hinweg */
  .karten {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
    grid-auto-rows: 1fr;
    gap: 0.7rem;
  }
  .plakat {
    display: flex;
    flex-direction: column;
    min-width: 0;
    gap: 0.3rem;
    padding: 0.6rem 0.8rem;
    border-radius: 2px;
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
    min-width: 0;
  }
  /* lange Namen (Mischling (Wyvern × Lindwurm) – geht nicht) dürfen das Plakat nicht sprengen */
  .feld select {
    width: 100%;
    min-width: 0;
    max-width: 100%;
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
    cursor: var(--zeiger-benutzen);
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
