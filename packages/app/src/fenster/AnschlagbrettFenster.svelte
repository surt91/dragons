<!--
  Anschlagbrett (Stadt, Halt „Festtag“, C11): je Liga ein Plakat zur Zeit, die Disziplinen über eine feste zweite
  Reiterleiste wechselbar (oben Ligen, darunter Disziplinen mit Meisterschafts-Stern). Das Einzelplakat bietet Platz für
  Aussicht, Einflüsse und Gegner ohne Aufklappen; Kampfliga-Tabelle und Spielplan stehen im Kampf-Reiter.
  Meisterschaften (ADR 0041) heben sich mit Banner und warmem Papierton ab; Feldrennen (ADR 0042) und Kampfturnier
  (ADR 0034) erklären ihr Format kurz. Rechts dauerhaft sichtbar: Anmeldungen, Jahreswertung kompakt für die gewählte Liga und die nächsten Festtage samt Vorankündigung der kommenden Meisterschaft.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import {
    ARTEN, DISZIPLIN, DISZIPLIN_NAMEN, type Disziplin, EINSCHAETZUNG_NAMEN, type Fuehrung, KAMPFART_REGEL, LIGA_REIHENFOLGE,
    LIGEN, type Liga, NENNUNGSLIMIT, type Startaussicht, type Veranstaltung, type Wertungstabelle, anschlagbrett,
    artBezeichnung, bereiteStartVor, besterCoach, eigeneDrachen, eigeneZeile, festtagVorschau, jahreswertung, kalender,
    ergebnisText, istUnterwegs, offeneSelbstStarts, pruefeAntreten, pruefeFuehrung, rennGewichte, rennformatVon, schauformatVon, schiessformatVon, setzeFuehrung, vorgeschlageneFuehrung,
    startaussicht, zielGewichte, aushaengeschilderImFeld, schonungsGrund, zuechter, zuechterName,
    belegtNennung, startAusgangText, zuschauStarts, type RivaleId, veranstaltungsGrund,
  } from '@drachen/kern';
  import KampfligaTeil from './KampfligaTeil.svelte';
  import AushaengeschildMarke from '../lib/komponenten/AushaengeschildMarke.svelte';
  import { DISZIPLIN_ANZEIGE, festtagText, meisterschaftName } from '../lib/disziplinen.ts';
  import Fenster from './Fenster.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { type Plakat, klassenName, klassenText, plakatGrund, plakatKlassen, plakatVeranstaltung, plakate, startText } from '../lib/anschlag.ts';
  import { drachenAussehen, kurzname } from '../raeume/hilfen.ts';
  import { anzahl, attributName, formatGold } from '../lib/texte.ts';

  let { schliessen }: { schliessen: () => void } = $props();
  const s = $derived(spiel.stand);
  const brett = $derived(anschlagbrett(s));
  const f = $derived(brett.festtag);
  /** Name der Meisterschaft an diesem Festtag („Schaumeisterschaft“) oder `null` (ADR 0041). */
  const meister = $derived(meisterschaftName(f));
  const n = $derived(brett.nennungen);
  const drachen = $derived(eigeneDrachen(s).filter((d) => d.status === 'stall'));
  const vorschauAlle = $derived(festtagVorschau(s, 4).filter((x) => x.id !== f.id));
  const vorschau = $derived(vorschauAlle.slice(0, 2));
  const naechsteMeisterschaft = $derived(vorschauAlle.find((x) => x.meisterschaft !== null) ?? null);
  const letzte = $derived(s.wettbewerb.ergebnisse.findLast((e) => e.festtag !== f.id) ?? s.wettbewerb.ergebnisse.at(-1));
  const offen = $derived(s.wettbewerb.offeneStarts.filter((x) => x.festtag === f.id));
  const selbstOffen = $derived(offeneSelbstStarts(s, f.id));
  /**
   * Die eine Haupthandlung (roter Knopf): erst der nächste eigene Start, dann das Austragen, sonst das Anmelden. Die
   * übrigen Knöpfe bleiben schlicht. „Starts austragen“ steht nur da, wenn kein eigener Start wartet: Nach dem
   * „Antreten“ trägt das Spiel die übrigen Starts von selbst aus (`oberflaeche.trageAus`).
   */
  const haupthandlung = $derived(selbstOffen.length > 0 ? 'antreten' : brett.heute && offen.length > 0 ? 'austragen' : 'anmelden');
  /** Ein Start, bei dem man dem Personal zuschauen kann (ADR 0067). */
  const zuschauStart = $derived(zuschauStarts(s, f.id)[0]);
  /** Welcher der beiden Knöpfe beim Anmelden hervorgehoben ist. */
  const vorschlag = $derived(vorgeschlageneFuehrung(s, f.id));
  const belegt = $derived(n.starts.filter((x) => belegtNennung(x.modus)).length);
  const kampfModus = $derived(brett.eintraege.find((e) => e.kampf)?.kampf?.modus ?? null);

  /** Was am Festtag neben den drei Starts dazukommt. Kampfliga und Kampfturnier erklärt der Kampf-Reiter (KampfligaTeil). */
  function kampfZusatz(m: typeof kampfModus): string | null {
    switch (m) {
      case 'liga': return 'der Ligakampf';
      case 'turnier': return 'das Kampfturnier';
      case null: return null;
      default: return m satisfies never;
    }
  }
  const zusatz = $derived(kampfZusatz(kampfModus));
  const wochenBis = $derived(f.woche - s.woche);

  /** Ligen, in denen an diesem Festtag etwas läuft; das eigene Hoffest (ADR 0049) hat nur eine. */
  const ligen = $derived(LIGA_REIHENFOLGE.filter((l) => f.veranstaltungen.some((v) => v.liga === l)));
  /** Zu Beginn die Liga des ersten eigenen Starts an diesem Festtag, sonst die unterste. */
  let liga = $state<Liga>(untrack(() => f.veranstaltungen.find((v) => n.starts.some((x) => x.veranstaltungId === v.id))?.liga ?? ligen[0]!));
  /** Zu Beginn die Disziplin des ersten eigenen Starts oder die Meisterschaft des Festtags, sonst die erste verfügbare. */
  let aktiveDisziplin = $state<Disziplin>(
    untrack(() => {
      const startV = f.veranstaltungen.find((v) => n.starts.some((x) => x.veranstaltungId === v.id));
      return startV?.disziplin ?? f.meisterschaft ?? 'schau';
    }),
  );
  let wahl = $state<Record<string, string>>({});
  /** Gewählte Klasse je Plakat (Veranstaltungs-ID), wenn der Drache in mehreren starten darf (Vierbeiner, ADR 0044). */
  let klassenWahl = $state<Record<string, string>>({});

  const plakateHier = $derived(plakate(brett, liga));
  const aktivesPlakat = $derived(plakateHier.find((p) => p.disziplin === aktiveDisziplin) ?? plakateHier[0] ?? null);
  const rufHinweis = $derived(brett.eintraege.find((e) => e.veranstaltung.liga === liga)?.rufHinweis ?? null);

  /** Jahreswertung kompakt für die gewählte Liga (eigener Rang je Disziplin). */
  const wertungHier = $derived.by(() => {
    const jahr = kalender(s.woche).jahr;
    const jw = jahreswertung(s, jahr);
    return jw.tabellen
      .filter((t) => t.liga === liga)
      .map((t: Wertungstabelle) => {
        switch (t.modus) {
          case 'feld': {
            const eigen = t.rangliste.find((r) => r.eigen);
            const gestartet = (eigen?.plaetze.reduce((a, b) => a + b, 0) ?? 0) > 0 || (eigen?.punkte ?? 0) > 0;
            return { disziplin: t.disziplin, rang: gestartet ? eigen?.rang ?? null : null, wert: eigen ? `${eigen.punkte} Pkt.` : '–' };
          }
          case 'liga': {
            const z = eigeneZeile(t.tabelle);
            return { disziplin: t.disziplin, rang: z.kaempfe > 0 ? z.rang : null, wert: z.kaempfe > 0 ? `${z.punkte} Pkt.` : '–' };
          }
          default: return t satisfies never;
        }
      });
  });

  function formatHinweis(d: Disziplin): string {
    switch (d) {
      case 'rennen': return ' – echtes Rennen gegen das Feld';
      case 'kampf': return ' – K.-o.-Kampfturnier';
      case 'schau':
      case 'zielschiessen': return '';
      default: return d satisfies never;
    }
  }

  const gewaehlt = (p: Plakat): string | undefined =>
    (wahl[p.schluessel] && drachen.some((d) => d.id === wahl[p.schluessel]) ? wahl[p.schluessel] : undefined)
      ?? drachen.find((d) => plakatGrund(s, brett, p, d.id) === null)?.id ?? drachen[0]?.id;

  function aussicht(vId: string | undefined, dId: string | undefined): Startaussicht | null {
    if (!vId || !dId || !brett.heute) return null;
    try {
      return startaussicht(s, vId, dId);
    } catch {
      return null;
    }
  }

  const personalName = (v: { disziplin: Disziplin }): string => besterCoach(s, v.disziplin)?.name ?? 'das Personal';
  const kurz = (name: string): string => name.replace(`${f.name}: `, '');

  function anmelden(vId: string, dId: string, fuehrung: Fuehrung): void {
    spiel.tueMit((st) => bereiteStartVor(st, vId, dId, { fuehrung }), (r) => {
      const wer = r.vorbereitung.fuehrung === 'selbst' ? 'Du führst selbst' : `${r.vorbereitung.personal?.name ?? 'Das Personal'} führt`;
      const geld = r.vorbereitung.start.gestundet ? 'Startgebühr angeschrieben – wird vom Preisgeld einbehalten' : `Startgebühr ${formatGold(r.vorbereitung.veranstaltung.startgebuehr)}`;
      return `${kurzname(s.drachen[dId]!)} ist angemeldet (${kurz(r.vorbereitung.veranstaltung.name)}). ${wer}. ${geld}.`;
    });
  }

  const EINSCHAETZUNG_ART = { favorit: 'moos', podium: 'see', aussenseiter: 'glut', chancenlos: '' } as const;
  const EINSCHAETZUNG_SYMBOL = { favorit: 'pokal', podium: 'stern', aussenseiter: 'wind', chancenlos: 'kreuz' } as const;

  const gewichtText = (g: Readonly<Partial<Record<string, number>>>): string =>
    `zählt ${Object.entries(g).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0)).slice(0, 3).map(([k]) => attributName(k)).join(', ')}`;

  function zaehltText(v: Veranstaltung): string | null {
    switch (v.disziplin) {
      case 'schau': return null;
      case 'rennen': return gewichtText(rennGewichte(v));
      case 'zielschiessen': return gewichtText(zielGewichte(v));
      case 'kampf': return null;
      default: return v.disziplin satisfies never;
    }
  }

  function plakatTitel(p: Plakat, v: Veranstaltung): string {
    switch (p.disziplin) {
      case 'schau': return LIGEN[p.liga].schau;
      case 'rennen':
      case 'zielschiessen':
      case 'kampf': return kurz(v.name);
      default: return p.disziplin satisfies never;
    }
  }

  const ligaZu = (l: Liga): boolean => f.eigenes === null && s.gestuet.ruf < LIGEN[l].rufMindestens;
  /** Unter dem nötigen Ruf, aber ein Ehrengast darf hinein (ADR 0047). */
  const nurEhrengast = (l: Liga): boolean => ligaZu(l) && f.veranstaltungen.some((v) => v.liga === l && veranstaltungsGrund(s, v) === null);
  function zuechterVon(rivale: RivaleId | null): string | null {
    const z = rivale ? zuechter(rivale) : null;
    return z ? zuechterName(z) : null;
  }
  const dracheVon = (id: string) => s.drachen[id];
</script>

<Fenster breite="voll" titel="Anschlagbrett" untertitel="{f.name}{meister ? ` (${meister})` : ''} · {brett.heute ? 'diese Woche' : `in ${anzahl(wochenBis, 'Woche', 'Wochen')} (Woche ${f.wocheImJahr})`}" onschliessen={schliessen}>
  <div class="brett">
    <div class="haupt">
      <div class="regel">
        {#if meister}<span class="abzeichen glut meister" data-meisterschaft={f.meisterschaft}><span aria-hidden="true">★</span> {meister}<Info von="meisterschaft" /></span>{/if}
        {#if brett.heute}
          <span>Bis zu {NENNUNGSLIMIT} Starts<Info von="festtag" />{#if zusatz}, dazu {zusatz}{/if}. Du führst selbst oder dein Personal<Info von="selbstFuehren" />.</span>
        {:else}
          <span>Anmelden kannst du ab Woche {f.wocheImJahr}<Info von="festtag" />.</span>
        {/if}
        {#if f.eigenes}<span data-hoffest-gaeste>Deine Gäste<Info von="hoffest" />: {f.eigenes.gaeste.map(zuechterVon).join(', ')}</span>{/if}
        {#if s.einstellungen.assistenzmodus}<span class="abzeichen">Assistenzmodus<Info von="assistenzmodus" /></span>{/if}
      </div>

      <div class="reiter" role="tablist" aria-label="Ligen">
        {#each ligen as l (l)}
          <button type="button" role="tab" aria-selected={liga === l} data-liga-reiter={l} onclick={() => (liga = l)}>
            {LIGEN[l].bezeichnung}{#if nurEhrengast(l)}<span class="klein">&nbsp;(nur Ehrengäste)</span>{:else if ligaZu(l)}<span class="klein">&nbsp;(ab Ruf {LIGEN[l].rufMindestens})</span>{/if}
          </button>
        {/each}
      </div>
      <p class="klein ruf">
        <span>Liga<Info von="liga" /></span> · <span>Dein Ruf: {s.gestuet.ruf}<Info von="ruf" /></span> · <span>Startgebühr {formatGold(plakateHier[0]?.eintraege[0]?.veranstaltung.startgebuehr ?? LIGEN[liga].startgebuehr)}<Info von="startgebuehr" /></span>
      </p>
      {#if rufHinweis}<p class="klein ruf"><Piktogramm name="stern" /> {rufHinweis}</p>{/if}

      <div class="disziplin-reiter" role="tablist" aria-label="Disziplinen">
        {#each plakateHier as p (p.schluessel)}
          {@const istMeister = f.meisterschaft === p.disziplin}
          {@const anzeige = DISZIPLIN_ANZEIGE[p.disziplin]}
          <button
            type="button"
            role="tab"
            aria-selected={aktivesPlakat?.disziplin === p.disziplin}
            class:meister-tab={istMeister}
            data-disziplin-reiter={p.disziplin}
            onclick={() => (aktiveDisziplin = p.disziplin)}
          >
            <Piktogramm name={anzeige.piktogramm} />
            <span>{DISZIPLIN_NAMEN[p.disziplin]}</span>
            {#if istMeister}<span class="stern-marke" title={DISZIPLIN[p.disziplin].meisterschaft} aria-label="Meisterschaft">★</span>{/if}
            {#if p.genannt.length > 0}<span class="genannt-marke" aria-label="{p.genannt.length} angemeldet"><Piktogramm name="haken" /></span>{/if}
          </button>
        {/each}
      </div>

      {#if aktivesPlakat}
        {@const p = aktivesPlakat}
        {@const dId = gewaehlt(p)}
        {@const moeglicheKlassen = plakatKlassen(s, brett, p, dId)}
        {@const v = plakatVeranstaltung(s, brett, p, dId, klassenWahl[p.schluessel])}
        {@const refV = v ?? p.eintraege[0]!.veranstaltung}
        {@const zugang = p.eintraege[0]!.zugang}
        {@const a = zugang ? null : aussicht(v?.id, dId)}
        {@const grund = plakatGrund(s, brett, p, dId, klassenWahl[p.schluessel])}
        {@const anzeige = DISZIPLIN_ANZEIGE[p.disziplin]}
        {@const kopf = plakatTitel(p, refV)}
        {@const zaehlt = zaehltText(refV)}
        {@const istMeister = refV.meisterschaft}
        {@const istFeldrennen = refV.disziplin === 'rennen' && rennformatVon(refV) === 'feld'}
        {@const istSchauMeisterschaft = refV.disziplin === 'schau' && schauformatVon(refV) === 'meisterschaft'}
        {@const istSchiessMeisterschaft = refV.disziplin === 'zielschiessen' && schiessformatVon(refV) === 'meisterschaft'}
        {@const schilder = p.eintraege.flatMap((e) => aushaengeschilderImFeld(s.zufall.seed, e.veranstaltung))}
        <article class="plakat" class:meisterschafts-plakat={istMeister} data-plakat={p.schluessel} data-disziplin={p.disziplin}>
          {#if istMeister}
            <div class="meister-banner" data-plakat-meisterschaft>
              <span aria-hidden="true">★</span>
              <strong>{DISZIPLIN[p.disziplin].meisterschaft}</strong>
              <span class="klein">höheres Preisgeld · Meistertitel für ein Jahr</span>
            </div>
          {/if}

          <div class="plakat-kopf">
            <h4>
              <Piktogramm name={anzeige.piktogramm} />
              <span>{kopf}<Info von={anzeige.info} /></span>
            </h4>
            {#if p.eintraege[0]!.kampf}
              {@const k = p.eintraege[0]!.kampf}
              {#if k.modus === 'liga'}
                <p class="klein leise" data-siegpraemie>Spieltag {k.spieltag + 1} von {k.spieltage} · Siegprämie {formatGold(k.siegpraemie)}</p>
                {#if k.gegner}
                  <p class="klein am-start" data-ligagegner>
                    <span>Gegner laut Spielplan<Info von="spielplan" />:</span>
                    {#if k.gegner.aushaengeschild}<AushaengeschildMarke rivale={k.gegner.aushaengeschild.rivale} imJahr={k.gegner.aushaengeschild.imJahr} kopf={28} zuechter />{:else}<strong>{k.gegner.name}</strong>{/if}
                    <span class="leise">{ARTEN[k.gegner.art].name} · {k.gegner.gestuet}</span>
                    {#if !k.gegner.aushaengeschild && zuechterVon(k.gegner.rivale)}<span class="leise" data-zuechter>Züchter: {zuechterVon(k.gegner.rivale)}</span>{/if}
                  </p>
                {/if}
              {:else if k.modus === 'turnier'}
                <p class="klein leise" data-turnierpraemie>K.-o.-Turnier · Preisgeld {k.preisgeld.join(' / ')} Gold</p>
                <p class="klein format-erklaerung" data-kampfart="ko"><strong>{KAMPFART_REGEL.ko.name}</strong>: {KAMPFART_REGEL.ko.kurz}</p>
                <p class="klein am-start" data-turniergegner>
                  <span data-setzplatz={k.setzplatz}>Setzplatz {k.setzplatz} · Viertelfinale gegen</span>
                  {#if k.erstgegner.aushaengeschild}<AushaengeschildMarke rivale={k.erstgegner.aushaengeschild.rivale} imJahr={k.erstgegner.aushaengeschild.imJahr} kopf={28} zuechter />{:else}<strong>{k.erstgegner.name}</strong>{/if}
                  <span class="leise">{ARTEN[k.erstgegner.art].name} · {k.erstgegner.gestuet}</span>
                  {#if !k.erstgegner.aushaengeschild && zuechterVon(k.erstgegner.rivale)}<span class="leise" data-zuechter>Züchter: {zuechterVon(k.erstgegner.rivale)}</span>{/if}
                </p>
              {/if}
            {:else}
              <p class="klein leise">{zaehlt ? `${zaehlt} · ` : ''}Preisgeld {p.eintraege[0]!.veranstaltung.preisgeld.join(' / ')} Gold</p>
              {#if istFeldrennen}
                <p class="klein format-erklaerung" data-rennformat="feld"><strong>Feldrennen:</strong> Alle acht Starter laufen zugleich ohne Schrittmacher und Windschatten; die Reihenfolge im Ziel zählt.</p>
              {:else if istSchauMeisterschaft}
                <p class="klein format-erklaerung" data-schauformat="meisterschaft"><strong>Große Kür mit Finalring:</strong> Drei Richter werten, die besten drei treten im Finalring an.</p>
              {:else if istSchiessMeisterschaft}
                <p class="klein format-erklaerung" data-schiessformat="meisterschaft"><strong>Ausscheidung &amp; Scheibenduell:</strong> Drei Etappen mit Cut bis zum Scheibenduell gegen den besten Gegner.</p>
              {/if}
            {/if}
            {#if schilder.length > 0 && !p.eintraege[0]!.kampf}
              <p class="klein am-start" data-am-start>
                <span>Am Start<Info von="aushaengeschild" />:</span>
                {#each schilder as sA (sA.rivale)}<AushaengeschildMarke rivale={sA.rivale} imJahr={sA.imJahr} kopf={28} zuechter />{/each}
              </p>
            {/if}
            {#if p.klassen}<p class="klein leise" data-klassen>{klassenText(p)}{#if anzeige.klassenInfo}<Info von={anzeige.klassenInfo} />{/if}</p>{/if}
            {#each p.genannt as g (g.startId)}
              <p class="klein"><Piktogramm name="haken" /> angemeldet: <strong>{dracheVon(g.drachenId) ? kurzname(dracheVon(g.drachenId)!) : g.drachenId}</strong>{p.klassen ? ` – ${klassenName(f.veranstaltungen.find((x) => x.id === g.veranstaltungId))}` : ''}</p>
            {/each}
          </div>

          {#if zugang}
            <p class="klein"><Piktogramm name="warnung" /> {zugang}</p>
          {:else if !brett.heute}
            <p class="klein leise">Anmelden ab Woche {f.wocheImJahr}.</p>
          {:else if drachen.length > 0 && !drachen.some((d) => plakatGrund(s, brett, p, d.id) === null)}
            <p class="klein leise">{n.frei === 0 && !p.eintraege[0]!.kampf ? `Alle ${NENNUNGSLIMIT} Anmeldungen sind vergeben.` : 'Hier kann gerade kein Drache starten.'}</p>
          {:else if drachen.length > 0}
            <div class="plakat-koerper">
              <div class="plakat-wahl">
                <label class="feld"><span class="klein">Drache</span>
                  <select value={dId} onchange={(e) => (wahl[p.schluessel] = e.currentTarget.value)}>
                    {#each drachen as d (d.id)}<option value={d.id}>{kurzname(d)}, {artBezeichnung(d.artanteile)}{istUnterwegs(s, d.id) ? ' – unterwegs' : schonungsGrund(s, d.id) ? ' – geschont' : plakatGrund(s, brett, p, d.id) ? ' – geht nicht' : ''}</option>{/each}
                  </select>
                </label>
                {#if p.klassen && v && dId && moeglicheKlassen.length > 1}
                  <label class="feld"><span class="klein">Klasse</span>
                    <select value={v.id} onchange={(e) => (klassenWahl[p.schluessel] = e.currentTarget.value)} data-klassenwahl>
                      {#each moeglicheKlassen as k (k.id)}<option value={k.id}>{klassenName(k)}</option>{/each}
                    </select>
                  </label>
                {:else if p.klassen && v && dId}
                  <p class="klein klasse" data-startet><Piktogramm name="stern" /> {startText(v)}</p>
                {/if}
                {#if a}
                  <div class="aussicht">
                    <p class="einschaetzung">
                      <span class="abzeichen {EINSCHAETZUNG_ART[a.einschaetzung]}"><Piktogramm name={EINSCHAETZUNG_SYMBOL[a.einschaetzung]} /> {EINSCHAETZUNG_NAMEN[a.einschaetzung]}</span><Info von="einschaetzung" />
                      <span>{a.text.includes(':') ? a.text.slice(a.text.indexOf(':') + 1).trim() : ''}</span>
                    </p>
                    {#if a.zuSchlagen && !a.kampfgegner}
                      {@const dz = a.veranstaltung.disziplin}
                      <p class="klein ziffern" data-zu-schlagen>Zu schlagen: <strong>{ergebnisText(dz, a.zuSchlagen.sieg)}</strong>{a.zuSchlagen.podest !== null ? ` · Podest ab ${ergebnisText(dz, a.zuSchlagen.podest)}` : ''}<Info von={DISZIPLIN_ANZEIGE[dz].wertungInfo} /></p>
                    {/if}
                    {#if a.zahlen}
                      <p class="klein ziffern" data-erwartet>Dein Drache: {a.zahlen.stufen.map((x) => `${x.name} ${ergebnisText(a.veranstaltung.disziplin, x.ergebnis)}`).join(' · ')}{a.zahlen.personal ? ` · mit ${a.zahlen.personal.name}: Platz ${a.zahlen.personal.platz}` : ''}</p>
                    {/if}
                    {#if a.einfluesse.length > 0}
                      <p class="klein">{a.einfluesse.map((x) => (x.text === 'unbekannte Eigenheit' ? 'eine noch unbekannte Eigenheit wirkt mit' : x.text)).join(' · ')}</p>
                    {/if}
                    {#if a.gestundet > 0}<p class="klein">Leere Truhe: Die Startgebühr wird angeschrieben.</p>{/if}
                  </div>
                {:else if grund}
                  <p class="klein"><Piktogramm name="warnung" /> {grund}</p>
                {/if}
                {#if v && dId}
                  <div class="anmelden" data-anmelden>
                    <span class="klein">Anmelden:</span>
                    <div class="anmelde-knoepfe">
                      <Aktionsknopf art={haupthandlung === 'anmelden' && vorschlag === 'selbst' ? 'klein' : 'leise klein'} {grund} onclick={() => anmelden(v.id, dId, 'selbst')}><span aria-hidden="true">★</span> {p.eintraege[0]!.kampf ? 'Selbst kämpfen' : 'Selbst führen'}</Aktionsknopf>
                      <Aktionsknopf art={haupthandlung === 'anmelden' && vorschlag === 'personal' ? 'klein' : 'leise klein'} {grund} onclick={() => anmelden(v.id, dId, 'personal')}><Piktogramm name="person" /> {personalName(v)} führt</Aktionsknopf>
                    </div>
                  </div>
                {/if}
              </div>

              {#if a && !a.kampfgegner && a.gegner.length > 0}
                <div class="gegner-offen klein" data-aussicht>
                  <h5>Gegner im Feld ({a.gegner.length} Gestüte)</h5>
                  <ul>
                    {#each a.gegner as g, i (i)}
                      <li>
                        {#if g.aushaengeschild}<AushaengeschildMarke rivale={g.aushaengeschild.rivale} imJahr={g.aushaengeschild.imJahr} kopf={24} />{:else}<strong>{g.name}</strong>{/if}
                        <span class="leise">{ARTEN[g.art].name} · {g.gestuet}</span>
                        {#if g.bekanntText}<br /><span class="bekannt">Zuletzt: {g.bekanntText}</span>{/if}
                      </li>
                    {/each}
                  </ul>
                </div>
              {/if}
            </div>
          {:else}
            <p class="klein leise">Kein Drache im Stall.</p>
          {/if}
        </article>
      {/if}

      {#if aktivesPlakat?.disziplin === 'kampf'}
        <KampfligaTeil {liga} />
      {/if}
    </div>

    <aside class="seite">
      {#if brett.heute}
        <section class="nennungen" aria-label="Deine Anmeldungen" data-nennungen>
          <h3>Deine Anmeldungen <span class="klein leise">({belegt} von {NENNUNGSLIMIT}{n.starts.length > belegt && zusatz ? `, dazu ${zusatz}` : ''})</span></h3>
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
                  {#if !x.gewertet && (x.fuehrung === 'selbst' || pruefeFuehrung(s, x.startId) === null)}
                    <span class="reihe">
                      {#if x.fuehrung === 'selbst'}
                        <button class="knopf klein" class:leise={x.startId !== selbstOffen[0]} type="button" onclick={() => oberflaeche.oeffne({ art: 'minispiel', startId: x.startId })}><Piktogramm name="start" /> {pruefeAntreten(s, x.startId) === null ? 'Antreten' : 'Lauf werten'}</button>
                        {#if pruefeFuehrung(s, x.startId) === null}<button class="knopf leise klein" type="button" onclick={() => spiel.tue((st) => setzeFuehrung(st, x.startId, 'personal'))}>Personal führt</button>{/if}
                      {:else}
                        <button class="knopf leise klein" type="button" onclick={() => spiel.tue((st) => setzeFuehrung(st, x.startId, 'selbst'))}><span aria-hidden="true">★</span> Selbst führen</button>
                      {/if}
                    </span>
                  {/if}
                </div>
              </li>
            {/each}
          </ul>
          {#if haupthandlung === 'austragen'}
            <p class="austragen">
              {#if zuschauStart}
                <button class="knopf" type="button" onclick={() => oberflaeche.oeffne({ art: 'zuschauen', startId: zuschauStart })} data-zuschauen><Piktogramm name="auge" /> Beim Kampf zuschauen</button>
                <button class="knopf leise" type="button" onclick={() => oberflaeche.trageAus(f.id)} data-zum-ergebnis>Zum Ergebnis</button>
              {:else}
                <button class="knopf" type="button" onclick={() => oberflaeche.trageAus(f.id)}><Piktogramm name="start" /> Starts austragen</button>
              {/if}
              <span class="klein">Das Personal führt alle Starts.</span>
            </p>
          {:else if offen.length === 0 && n.starts.length > 0}
            <p><button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'ergebnis', festtagId: f.id })}><Piktogramm name="pokal" /> Ergebnisse</button></p>
          {/if}
        </section>
      {/if}

      <section class="kompakt-wertung" data-jahreswertung-kompakt>
        <h3><Piktogramm name="pokal" /> Jahreswertung · {LIGEN[liga].bezeichnung}</h3>
        <ul class="liste-schlicht klein wertung-zeilen">
          {#each wertungHier as w (w.disziplin)}
            <li>
              <span><Piktogramm name={DISZIPLIN_ANZEIGE[w.disziplin].piktogramm} /> {DISZIPLIN_NAMEN[w.disziplin]}</span>
              <span class="ziffern">{w.rang !== null ? `Platz ${w.rang} (${w.wert})` : '–'}</span>
            </li>
          {/each}
        </ul>
        <p class="reihe">
          <button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'jahreswertung' })}><Piktogramm name="pokal" /> Alle Wertungen</button>
          {#if letzte}<button class="knopf leise klein" type="button" onclick={() => oberflaeche.oeffne({ art: 'ergebnis', festtagId: letzte.festtag })}><Piktogramm name="stern" /> Letzte Ergebnisse</button>{/if}
        </p>
      </section>

      <section>
        <h3><Piktogramm name="kalender" /> Nächste Festtage</h3>
        {#if naechsteMeisterschaft && naechsteMeisterschaft.meisterschaft}
          <p class="klein vorankuendigung" data-vorankuendigung>
            <span aria-hidden="true">★</span>
            <strong>In {anzahl(naechsteMeisterschaft.woche - s.woche, 'Woche', 'Wochen')}:</strong>
            {meisterschaftName(naechsteMeisterschaft)}{formatHinweis(naechsteMeisterschaft.meisterschaft)}
          </p>
        {/if}
        <ul class="liste-schlicht klein">
          {#each vorschau as x (x.id)}
            <li><strong>Woche {x.wocheImJahr}{kalender(x.woche).jahr !== kalender(s.woche).jahr ? `, Jahr ${x.jahr}` : ''}:</strong> {x.name}{#if meisterschaftName(x)} <span class="abzeichen glut"><span aria-hidden="true">★</span> {meisterschaftName(x)}</span>{/if}<br /><span class="leise">{festtagText(x)}</span></li>
          {/each}
        </ul>
      </section>
    </aside>
  </div>
  {#snippet fuss()}<button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>{/snippet}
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
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    align-items: center;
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
    font-size: 1.1rem;
  }
  h5 {
    margin: 0 0 0.3rem;
    font-size: 0.92rem;
    color: var(--tinte-leise);
  }
  .disziplin-reiter {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
    margin: 0 0 0.6rem;
  }
  .disziplin-reiter button {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.35rem 0.7rem;
    border: 1px solid var(--tinte-hauch);
    border-radius: 3px;
    background: var(--papier-hell);
    color: var(--tinte);
    font: inherit;
    font-size: 0.94rem;
    cursor: var(--zeiger-benutzen);
  }
  .disziplin-reiter button[aria-selected='true'] {
    background: var(--pergament);
    border-color: var(--holz);
    font-weight: 700;
    box-shadow: 0 2px 0 var(--tinte-hauch);
  }
  .disziplin-reiter button.meister-tab {
    border-color: var(--rand-rot);
  }
  .stern-marke {
    color: var(--glut-tief);
    font-weight: 700;
  }
  .genannt-marke {
    color: var(--moos);
  }
  .plakat {
    display: grid;
    gap: 0.5rem;
    min-width: 0;
    padding: 0.75rem 0.95rem;
    border-radius: 2px;
    background: var(--papier-hell);
    border: 1px solid var(--tinte-hauch);
    box-shadow: 2px 3px 0 var(--tinte-hauch);
  }
  .plakat.meisterschafts-plakat {
    background: var(--pergament);
    border-color: var(--rand-rot);
    border-width: 2px;
  }
  .meister-banner {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    align-items: center;
    padding: 0.3rem 0.6rem;
    border-radius: 2px;
    background: var(--glut-hauch);
    color: var(--glut-tief);
    border-left: 3px solid var(--glut-tief);
  }
  .plakat-kopf {
    display: grid;
    gap: 0.25rem;
  }
  .plakat p {
    margin: 0;
  }
  .format-erklaerung {
    padding: 0.25rem 0.5rem;
    border-left: 3px solid var(--see);
    background: var(--see-hauch);
  }
  .plakat-koerper {
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(13rem, 0.85fr);
    gap: 0.8rem 1rem;
    align-items: start;
  }
  @media (max-width: 56rem) {
    .plakat-koerper {
      grid-template-columns: 1fr;
    }
  }
  .plakat-wahl {
    display: grid;
    gap: 0.45rem;
    min-width: 0;
  }
  .gegner-offen {
    padding: 0.45rem 0.65rem;
    border-radius: 2px;
    border: 1px solid var(--tinte-hauch);
    background: var(--papier);
  }
  .gegner-offen ul {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 0.25rem;
  }
  .seite {
    display: grid;
    gap: 0.65rem;
  }
  .seite section p {
    margin: 0.3rem 0 0;
  }
  .nennungen {
    padding: 0.35rem 0.7rem 0.6rem;
    border-radius: 2px;
    background: var(--pergament);
    border: 1px solid var(--tinte-hauch);
  }
  .kompakt-wertung {
    padding: 0.35rem 0.7rem 0.55rem;
    border-radius: 2px;
    background: var(--papier-hell);
    border: 1px solid var(--tinte-hauch);
  }
  .wertung-zeilen {
    display: grid;
    gap: 0.2rem;
    margin: 0.25rem 0 0.4rem;
  }
  .wertung-zeilen li {
    display: flex;
    justify-content: space-between;
    gap: 0.5rem;
    align-items: center;
  }
  .vorankuendigung {
    padding: 0.3rem 0.5rem;
    margin: 0 0 0.4rem;
    border-left: 3px solid var(--glut-tief);
    background: var(--glut-hauch);
  }
  .start {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.5rem;
    align-items: center;
    padding: 0.3rem;
    border-radius: 2px;
    background: var(--papier-hell);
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
  .anmelden {
    display: grid;
    gap: var(--a1);
    padding-top: var(--a1);
  }
  .anmelde-knoepfe {
    display: flex;
    flex-wrap: wrap;
    gap: var(--a1);
    min-width: 0;
  }
  .klasse {
    color: var(--glut-tief);
  }
  .feld {
    display: grid;
    gap: 0.15rem;
    min-width: 0;
  }
  .feld select {
    width: 100%;
    min-width: 0;
    max-width: 100%;
  }
  .aussicht {
    display: grid;
    gap: 0.25rem;
    padding: 0.45rem 0.65rem;
    border-left: 3px solid var(--holz);
    background: var(--papier);
  }
  .einschaetzung {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    align-items: center;
    font-weight: 600;
  }
  .bekannt {
    color: var(--tinte-leise);
    font-style: italic;
  }
  @media (hover: none) and (pointer: coarse) {
    .disziplin-reiter button {
      min-height: 2.6rem;
    }
  }
</style>
