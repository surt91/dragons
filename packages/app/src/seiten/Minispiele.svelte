<!--
  Entwicklerseite: alle Minispiele mit den eigenen Drachen oder den Referenzarten ausprobieren,
  Ergebnis ansehen (Rennzeit, Punkte, Richterpunkte). Wertet keine Starts aus (dafür: Wettbewerbe), deshalb ohne Gegnerfeld (außer zur Messung: `feld=`).
  Wird erst bei Bedarf geladen.

  URL-Parameter (hinter dem Hash, z. B. #/minispiele?spiel=rennen&drache=ref:wyvern&seed=7):
  - spiel=schau|schau-meister|rennen|bodenrennen|scheiben|weite|kruege|ziel-meister|karte-<Schatzsuche>, drache=<Drachen-Id> oder ref:<ArtId>,
    seed=<Zahl> (Zielschießen: Ziele und Wind aus dem Seed, der Wind nach der Jahreszeit des Spielstands; Karte lesen:
    die Karte der Schatzsuche aus dem Seed wie im Spiel)
  - Kampf (spiel=kampf|kampf-ko): gegner=<Art> (Gegnerart), koennen=<0–1> (wie gut er geführt wird), finte=<0–0,45> (wie oft er
    fintet; sonst aus dem Seed), auge=1 (der eigene Drache hat das Ruhige Auge)
  - Karte lesen: hinweise=sicher (nur die Hinweise, die jeder an der Grabungsstelle hat; sonst alle), spuernase=<n>
    (so viele falsche Stellen sind gestrichen). Das Protokoll sagt, ob die Grabung getroffen hätte.
  - assistenz=1 – Assistenzmodus (sofort p = 0,5)
  - test=gut|mittel|schwach – simulierte Eingaben, startet sofort
  - halt=<Sekunden> – im Testmodus bei dieser Spielzeit anhalten (Bildschirmfotos)
  Auf dem Smartphone füllt ein laufendes Spiel den Bildschirm wie im Fenster des Spiels, damit Fotos und Bildraten dort dasselbe zeigen.
  - feld=<2–8> – Flug- und Bodenrennen als Feldrennen mit so vielen Startern (Referenzdrachen; Leistungsmessung)
-->
<script lang="ts">
  import {
    type ArtId, type Aussehen, type AttributId, ARTEN, type Disziplin, type Rennklasse, REFERENZ_AUSSEHEN, SCHATZSUCHEN, type SchatzsucheId, type Zielbahn,
    type Zielschiessaufgabe, auspraegung, aussehenVon, ergebnisText, kalender, kartelesen, phaenotypVon, quellenName, rennlauf, rennwert, schatzkarte,
    sichereHinweise, stallDrachen, zielfuehrung, zielscheiben, zielwind, meisterschaftsWoche, schiessMeisterschaftsGegner, stellwerte, veranstaltungenInWoche, type Kampfart, SPIEL_ARTEN, type SpielArt, probeEchtzeitaufgabe, probeKampfaufgabe,
  } from '@drachen/kern';
  import Seitenkopf from '../lib/komponenten/Seitenkopf.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import Minispiel from '../minispiele/Minispiel.svelte';
  import { Ausstieg, ausstiegBereitstellen } from '../minispiele/ausstieg.svelte.ts';
  import type { Einsatz, SpielId } from '../minispiele/laden.ts';
  import { feldName } from '../minispiele/kartelesen/ansicht.ts';
  import { kampfGegner } from '../minispiele/kampf/gegner.ts';
  import { spiel as spielstand } from '../lib/spiel.svelte.ts';
  import { attributName } from '../lib/texte.ts';
  import { formatP } from '../lib/format.ts';
  import { aufTelefon } from '../lib/geraet.ts';
  import { type Grabungsstelle, type MinispielErgebnis, type Testmodus, istTestmodus } from '../minispiele/typen.ts';

  interface Props {
    abfrage: Record<string, string>;
  }

  let { abfrage }: Props = $props();

  /**
   * Welches Minispiel mit welcher Klasse, Zielbahn bzw. Karte: je Spiel, was es zusätzlich wählt. Die Tabelle ist über
   * `SpielId` vollständig, ein neues Spiel meldet hier und in `einsatz` einen Typfehler.
   */
  type JeSpiel<T extends Record<SpielId, object>> = T;
  type SpielartZusatz = JeSpiel<{
    schau: { readonly meisterschaft?: true }; rennen: { readonly rennklasse: Rennklasse }; zielschiessen: { readonly bahn: Zielbahn; readonly meisterschaft?: true };
    kampf: { readonly kampfart: Kampfart };
    kartelesen: { readonly schatzsuche: SchatzsucheId };
  }>;
  type Spielart = { [S in SpielId]: { readonly spiel: S } & SpielartZusatz[S] }[SpielId];
  const ZIEL_REGLER: readonly AttributId[] = ['praezision', 'gelassenheit', 'odemKraft', 'odemReichweite', 'wendigkeit', 'ausdauer'];
  const KAMPF_REGLER: readonly AttributId[] = ['staerke', 'masse', 'panzerung', 'wendigkeit', 'odemKraft', 'ausdauer', 'konstitution', 'mut', 'aggression', 'gelassenheit'];
  const KARTE = (schatzsuche: SchatzsucheId) => ({ name: `Karte lesen: ${SCHATZSUCHEN[schatzsuche].name}`, art: { spiel: 'kartelesen', schatzsuche }, regler: [] }) as const;
  const SPIELE = {
    schau: { name: 'Ringvorführung (Schau)', art: { spiel: 'schau' }, regler: ['gelassenheit', 'mut'] },
    'schau-meister': { name: 'Schaumeisterschaft (Große Kür)', art: { spiel: 'schau', meisterschaft: true }, regler: ['gelassenheit', 'mut'] },
    rennen: { name: 'Flugrennen', art: { spiel: 'rennen', rennklasse: 'flug' }, regler: rennlauf.RENN_EIGENSCHAFTEN.flug },
    bodenrennen: { name: 'Bodenrennen', art: { spiel: 'rennen', rennklasse: 'boden' }, regler: rennlauf.RENN_EIGENSCHAFTEN.boden },
    scheiben: { name: 'Zielschießen: Scheiben', art: { spiel: 'zielschiessen', bahn: 'scheiben' }, regler: ZIEL_REGLER },
    weite: { name: 'Zielschießen: Weitziele', art: { spiel: 'zielschiessen', bahn: 'weite' }, regler: ZIEL_REGLER },
    kruege: { name: 'Zielschießen: Tonkrüge', art: { spiel: 'zielschiessen', bahn: 'kruege' }, regler: ZIEL_REGLER },
    'ziel-meister': { name: 'Zielschieß-Meisterschaft (Duell)', art: { spiel: 'zielschiessen', bahn: 'scheiben', meisterschaft: true }, regler: ZIEL_REGLER },
    kampf: { name: 'Bänderkampf', art: { spiel: 'kampf', kampfart: 'baender' }, regler: KAMPF_REGLER },
    'kampf-ko': { name: 'Kampf bis zum K. o.', art: { spiel: 'kampf', kampfart: 'ko' }, regler: KAMPF_REGLER },
    'karte-koehlerin': KARTE('koehlerin'),
    'karte-wrack': KARTE('wrack'),
    'karte-drachenreiter': KARTE('drachenreiter'),
    'karte-nebelkrone': KARTE('nebelkrone'),
  } as const satisfies Record<string, { name: string; art: Spielart; regler: readonly AttributId[] }>;
  /** Zwei Probegegner für Vorrunden-Cut und Finalring der Schaumeisterschaft. */
  const PROBE_SCHAUGEGNER = ([['Moosglanz', 'wyvern', 61, 63], ['Silberhorn', 'funkendrache', 57, 58], ['Ackerwind', 'glutdrache', 40, 40]] as const).map(
    ([name, art, vorrunde, ergebnis]) => ({ name, gestuet: 'Entwicklerseite', gast: false, art, vorrunde, ergebnis, aussehen: REFERENZ_AUSSEHEN[art] }),
  );
  type Spiel = keyof typeof SPIELE;
  const SPIEL_IDS = Object.keys(SPIELE) as Spiel[];
  const istSpiel = (x: string | undefined): x is Spiel => x !== undefined && x in SPIELE;

  /** Was das Minispiel ohne Start bekommt: Strecke, Ziele und Fahrwerte aus Seed und Reglern, die Karte aus dem Seed. */
  function einsatz(art: Spielart, s: number, w: Partial<Record<AttributId, number>>): Einsatz {
    switch (art.spiel) {
      case 'schau': return {
        spiel: art.spiel, seed: s, onergebnis: (e) => ergebnis('schau', e),
        ...(art.meisterschaft ? { schauformat: 'meisterschaft' as const, schauGegner: PROBE_SCHAUGEGNER } : {}),
      };
      case 'rennen': return { spiel: art.spiel, seed: s, rennklasse: art.rennklasse, ...probeRennen(art.rennklasse, s, w), ...probeFeld(s, w, art.rennklasse), onergebnis: (e) => ergebnis('rennen', e) };
      case 'zielschiessen': {
        if (!art.meisterschaft) return { spiel: art.spiel, seed: s, aufgabe: probeAufgabe(art.bahn, s, w), onergebnis: (e) => ergebnis('zielschiessen', e) };
        // Die echte Meisterschaft der Dorfliga im ersten Jahr: Ziele und Gegner wie im Spiel, die eigenen Werte aus den Reglern
        const v = veranstaltungenInWoche(meisterschaftsWoche('zielschiessen') - 1).find((x) => x.disziplin === 'zielschiessen' && x.liga === 'dorf')!;
        const schiessGegner = schiessMeisterschaftsGegner(s, v, stellwerte(spielstand.stand)).map((g) => ({ ...g, aussehen: REFERENZ_AUSSEHEN[g.art] }));
        return {
          spiel: art.spiel, seed: s, aufgabe: { ...probeAufgabe(art.bahn, s, w), ziele: zielscheiben(s, v), schiessformat: 'meisterschaft' }, schiessformat: 'meisterschaft' as const, schiessGegner,
          onergebnis: (e) => ergebnis('zielschiessen', e),
        };
      }
      case 'kampf': return {
        spiel: art.spiel, seed: s, aufgabe: probeKampf(art.kampfart, s, w),
        gegner: kampfGegner({ name: 'Probegegner', gestuet: 'Entwicklerseite', art: gegnerart }), onergebnis: (e) => ergebnis('kampf', e),
      };
      case 'kartelesen': {
        const k = probeKarte(art.schatzsuche, s);
        return { spiel: art.spiel, aufgabe: k.aufgabe, quellen: k.quellen, onergebnis: (e) => gegraben(art.schatzsuche, s, e) };
      }
      default: return art satisfies never;
    }
  }

  /**
   * Karte lesen ohne Ausflug: die Karte der Schatzsuche wie im Spiel (aus dem Seed), alle oder nur die sicheren Hinweise,
   * und so viele gestrichene Stellen, wie `spuernase` sagt.
   */
  function probeKarte(id: SchatzsucheId, s: number) {
    const karte = schatzkarte(s, id);
    const def = SCHATZSUCHEN[id];
    const zahl = nurSichere ? sichereHinweise(def) : def.karte.hinweise.length;
    return {
      aufgabe: kartelesen.kartenAufgabe(karte, Array.from({ length: zahl }, (_, i) => i), spuernase),
      quellen: def.karte.hinweise.map((h) => quellenName(h.quelle)),
    };
  }

  /** Kampf ohne Start: der eigene Drache mit den Werten der Regler gegen einen Gegner der gewählten Art (Kern). */
  function probeKampf(kampfart: Kampfart, s: number, w: Partial<Record<AttributId, number>>) {
    const x = (id: AttributId) => w[id] ?? 50;
    const kampf = {
      seed: s, gegnerart, fuehrung: koennen, finte: finte ?? undefined,
      eigen: {
        staerke: x('staerke'), masse: x('masse'), panzerung: x('panzerung'), wendigkeit: x('wendigkeit'), geschwindigkeit: x('geschwindigkeit'),
        odemKraft: x('odemKraft'), odemReichweite: x('odemReichweite'), ausdauer: x('ausdauer'), konstitution: x('konstitution'), mut: x('mut'),
        aggression: x('aggression'), gelassenheit: x('gelassenheit'),
      },
      handhabung: { vorstossKosten: 0, odemKosten: 0, ausweichenKosten: 0, ruhigesAuge: mitAuge ? 1 : 0 },
    };
    switch (kampfart) {
      case 'baender': return probeKampfaufgabe(kampf);
      case 'ko': return probeEchtzeitaufgabe(kampf);
      default: return kampfart satisfies never;
    }
  }

  /** Strecke (Sprint) und Fahrwerte ohne Start: Rennwert aus den Reglern wie im Kern. */
  function probeRennen(klasse: Rennklasse, s: number, w: Partial<Record<AttributId, number>>) {
    const x = (id: AttributId) => w[id] ?? 50;
    const rw = rennwert({ geschwindigkeit: x('geschwindigkeit'), wendigkeit: x('wendigkeit'), ausdauer: x('ausdauer'), masse: 30, staerke: x('staerke'), panzerung: x('panzerung') }, 'sprint', klasse);
    return { strecke: rennlauf.erzeugeStrecke(s, 'sprint', start.feld < 2 ? 'mit' : 'ohne', klasse, 'mit'), fahrwerte: rennlauf.fahrwerte(w, rw, klasse) };
  }

  /** Gegnerfeld aus Referenzdrachen (`feld=<n>`, dann ohne Schrittmacher), alle mit den Fahrwerten der Regler; ohne Parameter kein Feld. */
  function probeFeld(s: number, w: Partial<Record<AttributId, number>>, klasse: Rennklasse) {
    if (start.feld < 2) return {};
    const { fahrwerte, strecke } = probeRennen(klasse, s, w);
    const gegnerFeld = Array.from({ length: start.feld - 1 }, (_, i) => SPIEL_ARTEN[i % SPIEL_ARTEN.length]!).map((art, i) => ({
      name: `${ARTEN[art].name} ${i + 1}`, gestuet: `probe-${i}`, gast: false, art, fahrwerte, fuehrung: 0.5, seed: s + i + 1, startY: rennlauf.gegnerStartY(strecke, i), aussehen: REFERENZ_AUSSEHEN[art],
    }));
    return { gegnerFeld };
  }

  /** Aufgabe des Zielschießens ohne Start: Ziele und Wind aus dem Seed, Führung aus den Reglern. */
  function probeAufgabe(bahn: Zielbahn, s: number, w: Partial<Record<AttributId, number>>): Zielschiessaufgabe {
    const v = { id: `probe-${bahn}-${s}`, zielbahn: bahn, woche: spielstand.stand.woche };
    const x = (id: AttributId) => w[id] ?? 50;
    return {
      bahn, aufstellung: 'nacheinander', ziele: zielscheiben(s, v), wind: zielwind(s, v),
      fuehrung: zielfuehrung({
        praezision: x('praezision'), gelassenheit: x('gelassenheit'), odemKraft: x('odemKraft'), odemReichweite: x('odemReichweite'),
        wendigkeit: x('wendigkeit'), ausdauer: x('ausdauer'),
      }),
    };
  }

  interface Auswahl {
    id: string;
    name: string;
    aussehen: Aussehen;
    werte: Partial<Record<AttributId, number>>;
  }

  /** Eigene Drachen (mit ihren Werten) und die Referenzarten (mittlere Werte). */
  const auswahl = $derived.by((): Auswahl[] => {
    const st = spielstand.stand;
    const eigene = stallDrachen(st).map((d) => {
      const ph = phaenotypVon(d);
      const a = auspraegung(d, st.woche, ph);
      return {
        id: d.id,
        name: d.name,
        aussehen: aussehenVon(d, st.woche, ph),
        werte: {
          geschwindigkeit: a.geschwindigkeit, wendigkeit: a.wendigkeit, ausdauer: a.ausdauer, staerke: a.staerke, panzerung: a.panzerung,
          praezision: a.praezision, odemKraft: a.odemKraft, odemReichweite: a.odemReichweite, masse: a.masse, konstitution: a.konstitution,
          gelassenheit: ph.potenzial.gelassenheit, mut: ph.potenzial.mut, aggression: ph.potenzial.aggression,
        },
      };
    });
    const referenz = (Object.keys(REFERENZ_AUSSEHEN) as ArtId[]).map((art) => ({
      id: `ref:${art}`,
      name: `${ARTEN[art].name} (Referenz)`,
      aussehen: REFERENZ_AUSSEHEN[art],
      werte: {
        geschwindigkeit: 50, wendigkeit: 50, ausdauer: 50, staerke: 50, panzerung: 50, praezision: 50, odemKraft: 50, odemReichweite: 50,
        masse: 50, konstitution: 50, gelassenheit: 50, mut: 50, aggression: 50,
      },
    }));
    return [...eigene, ...referenz];
  });
  const finde = (id: string | undefined): Auswahl => auswahl.find((x) => x.id === id) ?? auswahl[0]!;

  // Startwerte aus der URL (einmalig übernommen)
  const start = (() => {
    const a = abfrage;
    return {
      spiel: istSpiel(a['spiel']) ? a['spiel'] : 'schau',
      drache: finde(a['drache']).id,
      seed: Number.isFinite(Number(a['seed'])) && a['seed'] ? Number(a['seed']) : 1,
      assistenz: a['assistenz'] === '1' ? true : a['assistenz'] === '0' ? false : undefined,
      test: istTestmodus(a['test']) ? a['test'] : undefined,
      halt: a['halt'] && Number.isFinite(Number(a['halt'])) ? Number(a['halt']) : undefined,
      nurSichere: a['hinweise'] === 'sicher',
      spuernase: Number.isInteger(Number(a['spuernase'])) && Number(a['spuernase']) > 0 ? Number(a['spuernase']) : 0,
      gegnerart: (SPIEL_ARTEN as readonly string[]).includes(a['gegner'] ?? '') ? (a['gegner'] as SpielArt) : 'glutdrache',
      finte: a['finte'] !== undefined && Number.isFinite(Number(a['finte'])) ? Number(a['finte']) : null,
      koennen: a['koennen'] !== undefined && Number.isFinite(Number(a['koennen'])) ? Math.min(1, Math.max(0, Number(a['koennen']))) : 0.5,
      auge: a['auge'] === '1',
      feld: Math.min(8, Math.max(1, Math.trunc(Number(a['feld'])) || 1)),
    };
  })();

  let spiel = $state<Spiel>(start.spiel);
  let drachenId = $state(start.drache);
  let seed = $state(start.seed);
  let assistenzLokal = $state<boolean | undefined>(start.assistenz);
  let testmodus = $state<Testmodus | undefined>(start.test);
  const haltBei: number | undefined = start.halt;
  let neuladen = $state(0);
  /** Smartphone: Mit einem Ausstieg füllt die Bühne den Bildschirm wie im Spiel. Er führt zur Einführung zurück, auch aus dem Testmodus. */
  const aus = aufTelefon() ? ausstiegBereitstellen(new Ausstieg('Aufhören', () => {
    testmodus = undefined;
    neuladen++;
  })) : null;
  let nurSichere = $state(start.nurSichere);
  let spuernase = $state(start.spuernase);
  let gegnerart = $state<SpielArt>(start.gegnerart);
  /** Wie oft der Gegner fintet; `null`: aus dem Seed. */
  let finte = $state<number | null>(start.finte);
  /** Führungsgüte des Gegners (0–1). */
  let koennen = $state(start.koennen);
  let mitAuge = $state(start.auge);

  const drache = $derived(finde(drachenId));
  let werte = $state<Partial<Record<AttributId, number>>>({ ...finde(start.drache).werte });
  const assistenz = $derived(assistenzLokal ?? spielstand.stand.einstellungen.assistenzmodus);

  /** Beim Drachenwechsel die Werte des neuen Drachen übernehmen. */
  function drachenWechsel(id: string): void {
    werte = { ...finde(id).werte };
  }

  interface Eintrag {
    nr: number;
    spiel: string;
    drache: string;
    /** Ergebnis in Worten (Einheit der Disziplin bzw. Grabung) und die Kennzahl darunter. */
    text: string;
    zusatz: string;
  }
  let protokoll = $state<Eintrag[]>([]);
  let nr = 0;

  function eintragen(text: string, zusatz: string): void {
    nr++;
    protokoll = [{ nr, spiel: SPIELE[spiel].name, drache: drache.name, text, zusatz }, ...protokoll].slice(0, 12);
  }

  function ergebnis(d: Disziplin, e: MinispielErgebnis): void {
    const text = e.ergebnis === null ? 'Assistenz' : ergebnisText(d, e.ergebnis);
    eintragen(text, typeof e.ausfuehrung === 'number' ? `p = ${formatP(e.ausfuehrung)} · ` : '');
  }

  /** Karte lesen: Die Entwicklerseite darf wissen, wo der Schatz liegt (nur hier, nicht im Spiel). */
  function gegraben(id: SchatzsucheId, s: number, e: MinispielErgebnis<Grabungsstelle>): void {
    const trifft = kartelesen.trifft(schatzkarte(s, id), e.ausfuehrung.grabung);
    eintragen(`${feldName(e.ausfuehrung.grabung)}: ${trifft ? 'getroffen' : 'daneben'}`, `${Math.round(e.dauer)} s · `);
  }

  const schluessel = $derived(`${spiel}|${drachenId}|${seed}|${assistenz}|${neuladen}|${nurSichere}|${spuernase}|${gegnerart}|${finte}|${koennen}|${mitAuge}|${JSON.stringify(werte)}`);
</script>

<Seitenkopf titel="Minispiele ausprobieren" symbol="wuerfel">
  <p>Entwicklerseite: alle Spiele mit deinen Drachen testen, ohne Start; p ist die Lage im Leistungskorridor.</p>
</Seitenkopf>

<div class="aufbau">
  <aside class="stapel seitenleiste">
    <form class="blatt stapel" onsubmit={(e) => e.preventDefault()} aria-label="Einstellungen für das Minispiel">
      <fieldset>
        <legend>Spiel</legend>
        <div class="stapel eng">
          {#each SPIEL_IDS as id (id)}
            <label class="schalter"><input type="radio" name="spiel" value={id} bind:group={spiel} /> <span>{SPIELE[id].name}</span></label>
          {/each}
        </div>
      </fieldset>

      <label class="feld">
        <span>Drache</span>
        <select bind:value={drachenId} onchange={(e) => drachenWechsel(e.currentTarget.value)}>
          {#each auswahl as d (d.id)}<option value={d.id}>{d.name}</option>{/each}
        </select>
      </label>

      {#each SPIELE[spiel].regler as id (id)}
        <label class="feld">
          <span class="regler-kopf">{attributName(id)} <output class="ziffern">{werte[id] ?? 50}</output></span>
          <input type="range" min="0" max="100" step="1" bind:value={() => werte[id] ?? 50, (v) => (werte[id] = v)} />
        </label>
      {/each}

      {#if 'schatzsuche' in SPIELE[spiel].art}
        <label class="schalter"><input type="checkbox" bind:checked={nurSichere} /> <span>Nur sichere Hinweise</span></label>
        <label class="feld">
          <span>Spürnase: gestrichene Stellen</span>
          <input type="number" min="0" max="6" step="1" bind:value={spuernase} />
        </label>
      {/if}

      {#if SPIELE[spiel].art.spiel === 'kampf'}
        <label class="feld">
          <span>Gegnerart</span>
          <select bind:value={gegnerart} data-gegnerart>
            {#each SPIEL_ARTEN as a (a)}<option value={a}>{ARTEN[a].name}</option>{/each}
          </select>
        </label>
        <label class="feld">
          <span class="regler-kopf">Finten-Neigung <output class="ziffern">{finte === null ? 'aus dem Seed' : `${Math.round(finte * 100)} %`}</output></span>
          <input type="range" min="0" max="0.45" step="0.05" bind:value={() => finte ?? 0.18, (v) => (finte = v)} data-finte-regler />
        </label>
        <label class="regler">
          <span class="regler-kopf">Können des Gegners <output class="ziffern">{Math.round(koennen * 100)} %</output></span>
          <input type="range" min="0" max="1" step="0.05" bind:value={koennen} data-koennen-regler />
        </label>
        <label class="schalter"><input type="checkbox" bind:checked={mitAuge} /> <span>Ruhiges Auge</span></label>
      {/if}

      <label class="feld">
        <span>Seed</span>
        <input type="number" min="0" step="1" bind:value={seed} />
      </label>

      <label class="schalter">
        <input type="checkbox" bind:checked={() => assistenz, (v) => (assistenzLokal = v)} />
        <span>Assistenzmodus <span class="leise klein">(sofort p = 0,5)</span></span>
      </label>

      <button class="knopf leise" type="button" onclick={() => neuladen++}><Piktogramm name="neu" /> Spiel neu laden</button>
      {#if testmodus}
        <p class="abzeichen see">Testmodus: {testmodus}{haltBei !== undefined ? `, Halt bei ${haltBei} s` : ''}</p>
      {/if}
    </form>

    <section class="blatt protokoll" aria-labelledby="protokoll-titel" aria-live="polite">
      <h2 id="protokoll-titel" class="zier">Ergebnisse</h2>
      {#if protokoll.length === 0}
        <p class="leise">Noch keine Ergebnisse.</p>
      {:else}
        <ol>
          {#each protokoll as e (e.nr)}
            <li>
              <strong class="ziffern" data-protokoll>{e.text}</strong>
              <span class="leise klein">{e.zusatz}{e.spiel} · {e.drache}</span>
            </li>
          {/each}
        </ol>
      {/if}
    </section>
  </aside>

  <!-- Füllt das Spiel, gelten die Stile des füllenden Fensters (spiel.css) -->
  <div class={['spielflaeche', aus?.fuellt && 'fensterschicht fuellend']}>
    <div class={{ fenster: aus?.fuellt }}>
    {#if aus?.fuellt}<button type="button" class="schliessen tippflaeche" aria-label="Schließen" onclick={() => aus.verlassen()}><span aria-hidden="true">×</span></button>{/if}
    {#key schluessel}
      <Minispiel einsatz={einsatz(SPIELE[spiel].art, seed, werte)} jahreszeit={kalender(spielstand.stand.woche).jahreszeit} aussehen={drache.aussehen} {werte} {assistenz} {testmodus} {haltBei} wiederholbar />
    {/key}
    {#if aus?.start}<div class="reihe">{@render aus.start()}</div>{/if}
    </div>
  </div>
</div>

<style>
  .aufbau {
    display: grid;
    grid-template-columns: 18.5rem minmax(0, 1fr);
    gap: var(--a5);
    align-items: start;
  }
  @media (max-width: 980px) {
    .aufbau {
      grid-template-columns: 1fr;
    }
    .spielflaeche {
      order: -1;
    }
  }
  .seitenleiste,
  .spielflaeche {
    min-width: 0;
  }
  /* Der Seitenkopf steht über dem Spiel: die Bühne so viel kleiner, dass Steuerung und Bericht im Bild bleiben */
  .spielflaeche {
    --spielbuehne-abzug: 40rem;
    --spielbuehne-mitte-min: min-content;
  }
  .seitenleiste .blatt {
    padding: var(--a4);
  }
  .seitenleiste select,
  .seitenleiste input[type='number'] {
    width: 100%;
    min-width: 0;
  }
  .stapel.eng {
    gap: var(--a2);
  }
  fieldset {
    border: 0;
    padding: 0;
  }
  legend {
    padding: 0;
    margin-bottom: var(--a2);
    font-size: var(--groesse-text);
    font-family: var(--schrift-text);
  }
  .regler-kopf {
    display: flex;
    justify-content: space-between;
  }
  .protokoll ol {
    margin: 0;
    padding-left: 1.4rem;
    display: grid;
    gap: var(--a2);
  }
  .protokoll li {
    display: grid;
  }
  .protokoll h2 {
    font-size: var(--groesse-h3);
  }
</style>
