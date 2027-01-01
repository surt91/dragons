<!--
  Brief (Post, Bericht über den Zeitraum nach „Weiter“): Absender, Datum, Text mit Absätzen und Aufzählungen. Wird beim
  Öffnen als gelesen markiert. Beim aktuellen Bericht stehen darunter die Finanzen und passende Wege – ein frisch
  geschlüpfter, unbenannter Drache bekommt gleich einen Knopf „Namen geben“. Schlupfbriefe der Halter zeigen den
  gezeichneten Schlüpfling (`schlupfbriefInfo`), den Halter und was bekannt ist, und bieten das Eintragen ins
  Zuchtbuch an (bei vollem Buch mit dem Eintrag, der weicht). Briefe über ein Tier (Erfolg beim Halter, Abschied,
  Verband) zeigen es ebenfalls. Briefe der Rivalen (ADR 0027) zeigen das Aushängeschild, von dem sie erzählen, und führen
  zum Dossier. Am Fuß der Alltagspost siegeln Rivalen mit dem Siegel ihres Gestüts (`rivalenSiegel`) und das Festkomitee
  rot (`rotesSiegel`). Unter dem Brief von unterwegs steht Merles Frage mit zwei Antworten (`reisefrage`); private Briefe (Merle, Halter, Stallbursche …) tragen keines. Bindungsmomente zeigt ein eigenes Fenster.

  Papier nach dem Ton des Briefs (`briefTon`, design/oberflaeche/texte-und-hilfen.md): Amtliche Briefe des Verbands
  stehen auf förmlichem Briefpapier mit gedrucktem Kopf (Siegel, Absender in Kapitälchen, Datum), Alltagspost auf
  schlichtem Pergament ohne Kopf, Urkunden und Ehrungen auf dem Urkundenblatt. Hinweise der Oberfläche im Duzton
  („Was du über … weißt“) liegen bei amtlichen Briefen als eigener Zettel neben dem Blatt, nicht im Brief.
-->
<script lang="ts">
  import {
    type BriefArt, type LocusId, type SchlupfbriefInfo, auftragInfo, aushaengeschildImBrief, beiGestuet, type BesuchsStatus, besuchInfo, briefTon, deckanfrageInfo,
    gebeAuftragAuf, lehneAuftragAb, lehneDeckanfrageAb, liefereAuftrag, markiereGelesen, nehmeAuftragAn, nehmeDeckanfrageAn,
    beantworteReisefrage, pruefeReiseantwort, reisefrage, schlupfbriefInfo, sichtbareInfo, stallDrachen, kalender, preiseAmFesttag, preiseDerEhrung, ungelesenePost, urkundeVon, veranstaltung,
  } from '@drachen/kern';
  import WappenBild from '../lib/komponenten/WappenBild.svelte';
  import { untrack } from 'svelte';
  import Urkunde from '../lib/komponenten/Urkunde.svelte';
  import Siegel from '../lib/komponenten/Siegel.svelte';
  import { type SiegelName, rivalenSiegel } from '../lib/komponenten/siegel.ts';
  import { kapKlasse } from '../lib/komponenten/kapitaelchen.ts';
  import Fenster from './Fenster.svelte';
  import Portraet from './Portraet.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import DrachenKopf from '../lib/komponenten/DrachenKopf.svelte';
  import EintragTeil from './EintragTeil.svelte';
  import GeneListe from '../lib/komponenten/GeneListe.svelte';
  import ArtAngabe from '../lib/komponenten/ArtAngabe.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { drachenAussehen, kurzname } from '../raeume/hilfen.ts';
  import { briefAbsaetze } from './hilfen.ts';
  import { attributName, datumText, formatGold, geschlechtText, geschlechtZeichen } from '../lib/texte.ts';

  interface Props {
    briefId: string;
    schliessen: () => void;
  }

  interface BriefAnzeige {
    /** Zeigt das Tierbild (`drache`), sofern kein Schlupfbrief. */
    readonly tierBild: boolean;
    /** Urkundenblatt statt Briefpapier (Überschrift und Siegelfarbe). */
    readonly urkunde: { readonly titel: string; readonly farbe: 'rot' | 'gold' | 'hof' } | null;
    /** Bericht über einen Zeitraum (Finanzen, „Was jetzt ansteht“). */
    readonly zeitraum: boolean;
    /** Nennt unbenannte Jungtiere mit „Namen geben“. */
    readonly namenHinweis: boolean;
    /** Schlupfbrief eines Halters (`schlupfbriefInfo`). */
    readonly schlupf: boolean;
    /** Ehrung der Jahreswertung (Jahreswertung, Preisverleihung). */
    readonly ehrung: boolean;
    /** Führt zum Anschlagbrett in der Stadt. */
    readonly anschlagbrett: boolean;
    /** Kündigt einen Besuch an und führt zu ihm, solange er der jüngste ist (`besuchInfo`). */
    readonly besuch: boolean;
    /** Alltagspost mit dem roten Siegel: nur, was Verband oder Festkomitee schickt. Private Briefe tragen keines. */
    readonly rotesSiegel: boolean;
  }

  const STANDARD: BriefAnzeige = {
    tierBild: false, urkunde: null, zeitraum: false, namenHinweis: false, schlupf: false, ehrung: false, anschlagbrett: false, besuch: false, rotesSiegel: false,
  };

  /** Darstellung und Zusatzaktionen je Briefart – vollständig, damit eine neue BriefArt hier einen Typfehler meldet. */
  const BRIEF_ANZEIGE = {
    zeitraum: { ...STANDARD, zeitraum: true, namenHinweis: true },
    einladung: { ...STANDARD, anschlagbrett: true, rotesSiegel: true },
    urkunde: { ...STANDARD, tierBild: true, urkunde: { titel: 'Urkunde', farbe: 'rot' } },
    verband: { ...STANDARD, tierBild: true },
    ehrung: { ...STANDARD, urkunde: { titel: 'Ehrung', farbe: 'gold' }, ehrung: true },
    abschied: { ...STANDARD, tierBild: true },
    mitteilung: STANDARD,
    schlupfbrief: { ...STANDARD, schlupf: true },
    halterbrief: { ...STANDARD, tierBild: true },
    bindungsmoment: STANDARD,
    unterwegs: STANDARD,
    rueckkehr: STANDARD,
    rivale: STANDARD,
    auftrag: STANDARD,
    deckanfrage: { ...STANDARD, tierBild: true },
    abenteuerbrief: STANDARD,
    besuch: { ...STANDARD, besuch: true },
    vorhaben: { ...STANDARD, tierBild: true },
    ehreneinladung: { ...STANDARD, tierBild: true, urkunde: { titel: 'Einladung an den Hof', farbe: 'hof' } },
    atelier: STANDARD,
  } as const satisfies Readonly<Record<BriefArt, BriefAnzeige>>;

  let { briefId, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const brief = $derived(s.post.find((b) => b.id === briefId));
  const art = $derived(brief ? BRIEF_ANZEIGE[brief.art] : null);
  /** Folgen für das Spiel („Preisgeld 190 Gold“, „Ruf +1“) – eigene Zeilen unter dem Brief (Kern-Feld, optional). */
  const folgen = $derived(brief?.folgen ?? []);

  $effect(() => {
    if (brief && !brief.gelesen) untrack(() => spiel.tue((st) => markiereGelesen(st, briefId)));
  });

  const bericht = $derived(art?.zeitraum && spiel.bericht && spiel.bericht.briefId === brief?.id ? spiel.bericht : null);
  const aktuell = $derived(!!art?.zeitraum && brief?.woche === s.woche);
  const posten = $derived(
    bericht
      ? ([['Futter', bericht.finanzen.futter], ['Unterhalt', bericht.finanzen.unterhalt], ['Personal', bericht.finanzen.personal], ['Notunterbringung', bericht.finanzen.notunterbringung], ['Verbandsgebühr', bericht.finanzen.verbandsgebuehr]] as [string, number][]).filter(([, b]) => b > 0)
      : [],
  );
  /** Frisch geschlüpfte bzw. noch unbenannte Drachen: Namensgebung anbieten. */
  const unbenannt = $derived(stallDrachen(s).filter((d) => !d.benannt));
  const naechster = $derived([...s.post].reverse().find((b) => !b.gelesen && b.id !== briefId));
  const drache = $derived(brief?.drachenId ? s.drachen[brief.drachenId] : undefined);
  /** Schlupfbrief: Halter, Bild beim Schlupf bzw. taubes Ei. */
  const schlupf = $derived.by((): SchlupfbriefInfo | null => {
    if (!brief || !art?.schlupf) return null;
    try {
      return schlupfbriefInfo(s, brief.id);
    } catch {
      return null;
    }
  });
  /** Was über den Schlüpfling bekannt ist (Geräte im Ei, Zertifikate, Notizbuch) – nur über `sichtbareInfo`. */
  const bekannt = $derived(schlupf?.drache ? sichtbareInfo(s, schlupf.drache.id) : null);
  const gene = $derived(bekannt ? (Object.entries(bekannt.genotyp) as [LocusId, (typeof bekannt.genotyp)[string]][]) : []);
  /** Andere Briefe über ein Tier (Erfolg beim Halter, Abschied, Verband, Urkunde): das Tier zeigen. */
  const tierBild = $derived(!schlupf && drache && art?.tierBild ? drache : undefined);
  /** Brief eines Rivalen: das Aushängeschild, von dem er erzählt. */
  const schild = $derived(brief ? aushaengeschildImBrief(s.zufall.seed, brief) : null);
  /** Siegel am Fuß der Alltagspost: Rivalen siegeln mit dem ihres Gestüts, das Festkomitee rot; private Briefe tragen keines. */
  const absenderSiegel = $derived<SiegelName | null>(brief?.rivale ? rivalenSiegel(brief.rivale.id) : art?.rotesSiegel ? 'siegel-rot' : null);
  /** Wiederkehrende Briefabsender mit eigenem Porträt (Daten statt Fallunterscheidung). */
  const ABSENDER_PORTRAET: Readonly<Record<string, { readonly bild: string; readonly name: string; readonly rolle: string }>> = {
    'Odila vom Bergsee': { bild: 'portraets/odila', name: 'Odila vom Bergsee', rolle: 'Chronistin' },
    'Die Malerin': { bild: 'portraets/malerin', name: 'Malerin Flora', rolle: 'Atelier in der Stadt' },
  };
  const absenderPortraet = $derived(brief ? (ABSENDER_PORTRAET[brief.absender] ?? null) : null);
  /** Urkunden und Ehrungen stehen als Urkundenblatt mit Rahmen, Überschrift und Siegel im Brief. */
  const urkunde = $derived(art?.urkunde ?? null);
  /** Amtliche Post außer Urkunden: förmliches Briefpapier mit Kopf. */
  const amtlich = $derived(!!brief && briefTon(brief) === 'amtlich' && !urkunde);
  /** Ehrung der Jahreswertung: das Jahr, wenn es Preise gibt (Ehrenteller, Ligapokal; Preisverleihung). */
  const ehrungsJahr = $derived.by((): number | null => {
    if (!brief || !art?.ehrung) return null;
    const jahr = kalender(brief.woche).jahr;
    return preiseDerEhrung(s, jahr).length > 0 ? jahr : null;
  });
  /** Siegerurkunde eines Wettbewerbs: der Festtag, wenn er Preise für die Preisverleihung hat (Spieltest 2, Nr. 24). */
  const urkundenFesttag = $derived.by((): string | null => {
    if (!brief || brief.art !== 'urkunde' || !brief.veranstaltungId) return null;
    try {
      const festtagId = veranstaltung(brief.veranstaltungId).festtag;
      return preiseAmFesttag(s, festtagId).length > 0 ? festtagId : null;
    } catch {
      return null;
    }
  });
  const urkundeInfo = $derived(urkundeVon(s));
  /** Lebt als Halter-Tier: im Zuchtbuch nachschlagen. */
  const inDerLinie = $derived(drache && drache.status !== 'verkauft' && drache.status !== 'fremd' ? drache : undefined);
  /** Lieferauftrag (ADR 0035): Details, Status, passende Drachen. */
  /** Angekündigter Besuch: Knopf zu seinem Fenster, nur solange es etwas zu tun oder zu sehen gibt. */
  const BESUCH_KNOPF = {
    offen: 'Drachen zeigen', gezeigt: 'Moment ansehen', abgesagt: null, verstrichen: null,
  } as const satisfies Readonly<Record<BesuchsStatus, string | null>>;
  const besuchKnopf = $derived.by(() => {
    const b = art?.besuch ? besuchInfo(s) : null;
    return b && b.woche === brief?.woche ? BESUCH_KNOPF[b.status] : null;
  });
  const auftrag = $derived(brief?.auftragId ? auftragInfo(s, brief.auftragId) : null);
  /** Deckanfrage (ADR 0035): Details, Status, Prüfgrund. */
  const deckanfrage = $derived(brief?.deckanfrageId ? deckanfrageInfo(s, brief.deckanfrageId) : null);

  /** Merles Frage von unterwegs (ADR 0071), solange die Reise läuft. */
  const frage = $derived(reisefrage(s, briefId));

  function liefere(auftragId: string, drachenId: string): void {
    let meldung = '';
    if (spiel.tue((st) => {
      const r = liefereAuftrag(st, auftragId, drachenId);
      meldung = r.meldung;
      return r.stand;
    }) && meldung) {
      spiel.melde(meldung, 'erfolg');
    }
  }
</script>

{#snippet briefPortraet()}
  {#if absenderPortraet}
    <Portraet bild={absenderPortraet.bild} name={absenderPortraet.name} rolle={absenderPortraet.rolle} />
  {/if}
{/snippet}

{#if brief}
  <Fenster art="pergament" klasse={amtlich ? 'amtlich' : urkunde ? 'urkundenblatt' : absenderSiegel ? 'alltag gesiegelt' : 'alltag'} titel={brief.betreff} untertitel={amtlich ? datumText(brief.woche) : undefined} portraet={absenderPortraet ? briefPortraet : undefined} aufnahmen={[...(brief.aufnahmen ?? []), ...(frage?.aufnahmen ?? [])]} onschliessen={schliessen}>
    {#snippet briefkopf()}
      {#if amtlich}
        <Siegel groesse="3.2rem" baender={false} />
        <span class="absender-kopf {kapKlasse(brief.absender)}">{brief.absender}</span>
        <span class="empfaenger-kopf klein" data-empfaenger-wappen><WappenBild wappen={urkundeInfo.wappen} groesse="1.5rem" /> an {urkundeInfo.zuechter ? `${urkundeInfo.zuechter}, ` : 'das '}Gestüt {s.gestuet.name}</span>
      {/if}
    {/snippet}
    {#if urkunde}
      <Urkunde titel={urkunde.titel} aussteller="{brief.absender} · {datumText(brief.woche)}" farbe={urkunde.farbe}>
        {#if tierBild}
          <div class="urkundenbild"><DrachenBild aussehen={drachenAussehen(s, tierBild.id)} alt={tierBild.rufname} groesse="klein" /></div>
        {/if}
        {#each briefAbsaetze(brief.text) as a, i (i)}
          {#if a.art === 'absatz'}<p class:gross={i === 0 && a.zeilen.join(' ').length <= 60}>{#each a.zeilen as z, j (j)}{#if j > 0}<br />{/if}{z}{/each}</p>
          {:else}
            {#if a.kopf}<p>{a.kopf}</p>{/if}
            {#each a.punkte as p, k (k)}<p>{p}</p>{/each}
          {/if}
        {/each}
      </Urkunde>
    {:else}
    {#if !amtlich}<p class="kopf klein">{brief.absender} · {datumText(brief.woche)}</p>{/if}
    {#if schlupf?.drache}
      <figure class="briefbild" data-briefbild>
        <DrachenBild aussehen={schlupf.drache.aussehenBeimSchlupf} alt="{schlupf.drache.rufname} kurz nach dem Schlupf" groesse="klein" />
        <figcaption><strong>{schlupf.drache.rufname}</strong>, {geschlechtZeichen(schlupf.drache.geschlecht)} {geschlechtText(schlupf.drache.geschlecht)}<br /><span class="leise">beim Schlupf · {schlupf.drache.kennzeichen}</span></figcaption>
      </figure>
    {:else if schlupf}
      <p class="klein"><Piktogramm name="ei" /> Das Ei war taub.</p>
    {:else if schild}
      <figure class="briefbild" data-briefbild data-aushaengeschild={schild.schild.rivale}>
        <DrachenBild aussehen={schild.aussehen} alt={schild.schild.name} groesse="klein" />
        <figcaption><strong>{schild.schild.name}</strong> <span class="leise">· {schild.schild.gestuet}</span></figcaption>
      </figure>
    {:else if tierBild}
      <figure class="briefbild" data-briefbild>
        <DrachenBild aussehen={drachenAussehen(s, tierBild.id)} alt={tierBild.rufname} groesse="klein" />
        <figcaption><strong>{tierBild.rufname}</strong> <span class="leise">· {tierBild.kennzeichen}</span></figcaption>
      </figure>
    {/if}
    {#each briefAbsaetze(brief.text) as a, i (i)}
      {#if a.art === 'absatz'}<p>{#each a.zeilen as z, j (j)}{#if j > 0}<br />{/if}{z}{/each}</p>
      {:else}
        {#if a.kopf}<p>{a.kopf}</p>{/if}
        <ul>{#each a.punkte as p, k (k)}<li>{p}</li>{/each}</ul>
      {/if}
    {/each}
    {/if}
    {#if folgen.length > 0}
      <ul class="folgen" aria-label="Folgen">{#each folgen as f, i (i)}<li>{f}</li>{/each}</ul>
    {/if}
    {#if bericht && posten.length && folgen.length === 0}
      <table class="finanzen">
        <tbody>
          {#each posten as [name, betrag] (name)}<tr><th scope="row">{name}</th><td>− {formatGold(betrag)}</td></tr>{/each}
          <tr class="summe"><th scope="row">Ausgaben</th><td>− {formatGold(bericht.finanzen.ausgaben)}</td></tr>
          <tr class="summe"><th scope="row">In der Truhe</th><td>{formatGold(bericht.finanzen.kontostand)}</td></tr>
        </tbody>
      </table>
    {/if}
    {#if schlupf?.drache && bekannt}
      {@const d = schlupf.drache}
      <section class="bekannt" class:beilage={amtlich}>
        <h3><Piktogramm name="buch" /> Was du über {d.rufname} weißt</h3>
        <dl class="steckbrief klein">
          {#if schlupf.halter}<dt>Halter<Info von="halter" /></dt><dd><strong>{schlupf.halter.name}</strong> in {schlupf.halter.ort} – {schlupf.halter.profil}</dd>{/if}
          <dt>Art</dt><dd><ArtAngabe artanteile={bekannt.artanteile} />, {geschlechtText(d.geschlecht)}</dd>
          {#if schlupf.besonderheit}<dt>Besonderheit</dt><dd><Piktogramm name="stern" /> {schlupf.besonderheit.name}: {schlupf.besonderheit.text}</dd>{/if}
          <dt>Gene</dt>
          <dd>
            {#if gene.length === 0}<span class="leise">noch keines bekannt</span>
            {:else}<GeneListe {gene} klappbar />{/if}
          </dd>
          {#if bekannt.potenzial}<dt>Potenzial<Info von="potenzial" /></dt><dd>{Object.entries(bekannt.potenzial).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([a, w]) => `${attributName(a)} ${Math.round(w)}`).join(', ')}</dd>{/if}
          <dt>Zuchtbuch<Info von="zuchtbuch" /></dt><dd>{d.eingetragen ? 'eingetragen' : d.lebt ? 'nicht eingetragen' : 'lebt nicht mehr'}</dd>
        </dl>
        {#if d.lebt && !d.eingetragen && drache?.status === 'halter'}<EintragTeil drachenId={d.id} />{/if}
      </section>
    {/if}
    {#if frage}
      <section class="bekannt" data-reisefrage={frage.gewaehlt ?? 'offen'}>
        <h3><Piktogramm name="brief" /> Merle fragt<Info von="reisefrage" /></h3>
        <p>„{frage.frage}“</p>
        <div class="reise-antworten">
          {#each frage.antworten as a (a.id)}
            {#if frage.gewaehlt === null}
              <div>
                <Aktionsknopf art="leise" grund={pruefeReiseantwort(s, briefId)} onclick={() => spiel.tue((st) => beantworteReisefrage(st, briefId, a.id))}>{a.text}</Aktionsknopf>
                <span class="klein leise">{a.folge}</span>
              </div>
            {:else if frage.gewaehlt === a.id}
              <div>
                <span class="abzeichen moos vorn"><Piktogramm name="haken" /> {a.text}</span>
                <span class="klein leise">{a.folge}</span>
              </div>
            {/if}
          {/each}
        </div>
      </section>
    {/if}
    {#if auftrag}
      {@const a = auftrag.auftrag}
      <section class="bekannt" data-lieferauftrag={a.status}>
        <h3><Piktogramm name="buch" /> Lieferauftrag</h3>
        <dl class="steckbrief klein">
          <dt>Wünsche</dt><dd>{auftrag.wuenscheText}</dd>
          <dt>Frist</dt><dd>{datumText(a.fristWoche).split(' · ')[0]}{a.status === 'angenommen' ? ` (noch ${auftrag.restWochen} ${auftrag.restWochen === 1 ? 'Woche' : 'Wochen'})` : ''}</dd>
          <dt>Lohn</dt><dd>{auftrag.lohnText}</dd>
        </dl>
        {#if a.status === 'offen'}
          <div class="auftrag-aktionen">
            <Aktionsknopf grund={auftrag.annehmenGrund} onclick={() => spiel.tue((st) => nehmeAuftragAn(st, a.id))}>Auftrag annehmen</Aktionsknopf>
            <button class="knopf leise" type="button" onclick={() => spiel.tue((st) => lehneAuftragAb(st, a.id))}>Ablehnen</button>
          </div>
        {:else if a.status === 'angenommen'}
          {#if auftrag.kandidaten.length > 0}
            <p class="klein"><strong>Passende Drachen im Stall:</strong></p>
            <ul class="auftrag-kandidaten">
              {#each auftrag.kandidaten as k (k.drachenId)}
                <li>
                  <DrachenKopf aussehen={drachenAussehen(s, k.drachenId)} groesse={44} />
                  <span><strong>{k.rufname}</strong><br /><span class="klein leise">{k.art}</span></span>
                  <Aktionsknopf art={auftrag.kandidaten.length === 1 ? '' : 'leise'} grund={k.grund} onclick={() => liefere(a.id, k.drachenId)}>Liefern</Aktionsknopf>
                </li>
              {/each}
            </ul>
          {:else}
            <p class="klein leise">Kein passender Drache im Stall.</p>
          {/if}
          <div class="auftrag-aktionen">
            <button class="knopf leise" type="button" onclick={() => spiel.tue((st) => gebeAuftragAuf(st, a.id))}>Auftrag aufgeben</button>
          </div>
        {:else if a.status === 'erfuellt'}
          <p class="klein"><span class="abzeichen moos"><Piktogramm name="haken" /> Erfüllt</span></p>
        {:else if a.status === 'abgelehnt'}
          <p class="klein leise">Abgelehnt.</p>
        {:else}
          <p class="klein leise">Frist abgelaufen.</p>
        {/if}
      </section>
    {/if}
    {#if deckanfrage}
      {@const q = deckanfrage.anfrage}
      <section class="bekannt" data-deckanfrage={q.status}>
        <h3><Piktogramm name="herz" /> Deckanfrage</h3>
        <dl class="steckbrief klein">
          <dt>Drache</dt><dd><strong>{deckanfrage.drachenName}</strong></dd>
          <dt>Deckgebühr</dt><dd>{formatGold(q.gebuehr)} (+1 Ruf bei Rückkehr)</dd>
          <dt>Dauer</dt><dd>1 Woche {beiGestuet(q.gestuet)}</dd>
        </dl>
        {#if q.status === 'offen'}
          <div class="auftrag-aktionen">
            <Aktionsknopf grund={deckanfrage.annehmenGrund} onclick={() => { if (spiel.tue((st) => nehmeDeckanfrageAn(st, q.id))) spiel.melde(`${deckanfrage.drachenName} bricht zum Deckdienst auf (${formatGold(q.gebuehr)}).`, 'erfolg'); }}>Annehmen</Aktionsknopf>
            <button class="knopf leise" type="button" onclick={() => spiel.tue((st) => lehneDeckanfrageAb(st, q.id))}>Ablehnen</button>
          </div>
        {:else if q.status === 'unterwegs'}
          <p class="klein"><span class="abzeichen moos">{deckanfrage.drachenName} ist derzeit {beiGestuet(q.gestuet)}.</span></p>
        {:else if q.status === 'erfuellt'}
          <p class="klein"><span class="abzeichen moos"><Piktogramm name="haken" /> Abgeschlossen</span></p>
        {:else if q.status === 'abgelehnt'}
          <p class="klein leise">Abgelehnt.</p>
        {:else}
          <p class="klein leise">Anfrage abgelaufen.</p>
        {/if}
      </section>
    {/if}
    {#if art?.namenHinweis && unbenannt.length > 0}
      <p class="namen" class:beilage={amtlich}><Piktogramm name="ei" /> {unbenannt.length === 1 ? 'Ein Jungtier wartet' : `${unbenannt.length} Jungtiere warten`} auf einen Namen.</p>
    {/if}
    {#snippet fuss()}
      {#if absenderSiegel && !amtlich && !urkunde}
        <span class="absender-siegel" data-briefsiegel={absenderSiegel}><Siegel siegel={absenderSiegel} groesse="100%" /></span>
      {/if}
      {#if inDerLinie && (schlupf?.drache || tierBild)}
        <button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'zuchtbuch', drachenId: inDerLinie.id })}><Piktogramm name="buch" /> Im Zuchtbuch</button>
      {/if}
      {#if aktuell}<button class="knopf leise" type="button" onclick={() => oberflaeche.ersetze({ art: 'halt' })}>Was jetzt ansteht</button>{/if}
      {#if brief.rivale}<button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'rivale', rivaleId: brief.rivale!.id })}><Piktogramm name="person" /> Dossier</button>{/if}
      {#if besuchKnopf}<button class="knopf leise" type="button" data-zum-besuch onclick={() => oberflaeche.oeffne({ art: 'besuch' })}><Piktogramm name="person" /> {besuchKnopf}</button>{/if}
      {#if art?.ehrung}<button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'jahreswertung' })}>Jahreswertung</button>{/if}
      {#if ehrungsJahr !== null}{@const jahr = ehrungsJahr}<button class="knopf leise" type="button" data-zur-preisverleihung onclick={() => oberflaeche.oeffne({ art: 'preisverleihung', anlass: { art: 'ehrung', jahr } })}>Preisverleihung</button>{/if}
      {#if urkundenFesttag}{@const festtagId = urkundenFesttag}<button class="knopf leise" type="button" data-zur-preisverleihung onclick={() => oberflaeche.oeffne({ art: 'preisverleihung', anlass: { art: 'festtag', festtagId } })}>Preisverleihung</button>{/if}
      {#if art?.namenHinweis}
        {#each unbenannt.slice(0, 3) as d (d.id)}
          <button class="knopf" class:leise={unbenannt.length > 1} type="button" onclick={() => oberflaeche.oeffne({ art: 'name', drachenId: d.id })}><Piktogramm name="stift" /> {kurzname(d)}: Namen geben</button>
        {/each}
      {/if}
      {#if brief.atelier}{@const ziel = brief.atelier}<button class="knopf leise" type="button" data-ins-atelier onclick={() => oberflaeche.ersetze({ art: 'atelier', ziel })}>Ins Atelier</button>{/if}
      {#if art?.anschlagbrett}<button class="knopf leise" type="button" onclick={() => { oberflaeche.betrete('stadt'); oberflaeche.oeffne({ art: 'anschlagbrett' }); }}>Zum Anschlagbrett</button>{/if}
      {#if drache && (drache.status === 'stall' || drache.status === 'ruhestand')}<button class="knopf leise" type="button" onclick={() => oberflaeche.betrete('box', drache.id)}>Zu {kurzname(drache)}</button>{/if}
      {#if naechster}<button class="knopf leise" type="button" onclick={() => { oberflaeche.schliesse(); oberflaeche.oeffneBrief(naechster); }}>Nächster Brief ({ungelesenePost(s)})</button>{/if}
      <button class="knopf leise" type="button" onclick={schliessen}>Weglegen</button>
    {/snippet}
  </Fenster>
{:else}
  <Fenster titel="Brief" breite="schmal" onschliessen={schliessen}><p>Diesen Brief gibt es nicht mehr.</p></Fenster>
{/if}

<style>
  .empfaenger-kopf {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    color: var(--tinte-leise);
  }
  /* Den Platz links im Fuß hält spiel.css frei (`.fenster.alltag.gesiegelt .fenster-fuss`) */
  .absender-siegel {
    position: absolute;
    left: 0;
    top: -0.5rem;
    width: 3.6rem;
    pointer-events: none;
  }
  .urkundenbild {
    display: grid;
    justify-items: center;
    margin-bottom: 0.3rem;
  }
  .kopf {
    color: var(--tinte-leise);
    font-family: var(--schrift-text);
    font-style: italic;
  }
  p {
    max-width: 60ch;
  }
  .finanzen {
    width: min(100%, 24rem);
    border-collapse: collapse;
    font-family: var(--schrift-text);
    font-size: 0.92em;
    margin: 0.6rem 0;
  }
  .finanzen th {
    text-align: left;
    font-weight: 500;
    color: var(--tinte-leise);
  }
  .finanzen td {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  .finanzen th,
  .finanzen td {
    padding: 0.15rem 0;
    border-bottom: 1px solid rgb(110 80 40 / 0.18);
  }
  .summe th,
  .summe td {
    font-weight: 700;
    color: var(--tinte);
  }
  .namen {
    font-family: var(--schrift-text);
    font-size: 0.95em;
  }
  /* Folgen für das Spiel: eigene kurze Zeilen unter dem Brief */
  .folgen {
    list-style: none;
    margin: 0.8rem 0 0.4rem;
    padding: 0.4rem 0 0;
    border-top: 1px dashed rgb(110 80 40 / 0.35);
    font-family: var(--schrift-text);
    font-size: 0.92em;
    font-weight: 600;
    display: flex;
    flex-wrap: wrap;
    gap: 0.2rem 1.2rem;
  }
  .briefbild {
    float: right;
    margin: 0 0 0.6rem 1rem;
    display: grid;
    justify-items: center;
    gap: 0.2rem;
    padding: 0.4rem 0.4rem 0.5rem;
    background: #fbf4e2;
    box-shadow: 0 0 0 1px #b49a70, 0 4px 10px rgb(60 30 0 / 0.25);
    transform: rotate(1.2deg);
    max-width: 45%;
  }
  .briefbild figcaption {
    font-family: var(--schrift-text);
    font-size: var(--groesse-klein);
    text-align: center;
  }
  /* Hinweise der Oberfläche (Duzton) als eigener Zettel neben dem Brief, nicht im Brieftext */
  .bekannt {
    clear: both;
    margin-top: 1rem;
    padding: 0.6rem 0.9rem;
    background: #fff9e6 var(--koernung);
    border-left: 3px double var(--rand-rot);
    box-shadow: 0 1px 2px rgb(40 25 10 / 0.35), 0 4px 10px rgb(40 25 10 / 0.18);
    font-family: var(--schrift-text);
    transform: rotate(0.3deg);
  }
  .namen.beilage {
    margin-top: 1rem;
    padding: 0.5rem 0.9rem;
    background: #fff9e6 var(--koernung);
    border-left: 3px double var(--rand-rot);
    box-shadow: 0 1px 2px rgb(40 25 10 / 0.35);
  }
  .bekannt h3 {
    display: flex;
    gap: 0.4rem;
    align-items: center;
    margin-top: 0;
    font-size: 1.05rem;
  }
  .bekannt dl {
    margin: 0 0 0.5rem;
  }
  .reise-antworten {
    display: flex;
    flex-wrap: wrap;
    gap: 0.6rem 1.6rem;
    margin-top: 0.5rem;
  }
  .reise-antworten > div {
    display: grid;
    justify-items: start;
    gap: 0.2rem;
  }
  .auftrag-aktionen {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    align-items: center;
    margin-top: 0.5rem;
  }
  .auftrag-kandidaten {
    list-style: none;
    margin: 0.3rem 0 0.5rem;
    padding: 0;
    display: grid;
    gap: 0.4rem;
  }
  .auftrag-kandidaten li {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 0.6rem;
    align-items: center;
    padding: 0.3rem 0.5rem;
    background: var(--papier-hell);
    border: 1px solid var(--rand-fein);
  }
</style>
