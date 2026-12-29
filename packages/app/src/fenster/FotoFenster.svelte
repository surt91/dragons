<!--
  Fotomodus (ADR 0063): links das Foto, rechts in drei Schritten Ort und Pose, Feinheiten der Pose und der Bildausschnitt.
  Kopf, Schweif und Flügel lassen sich im Bild an Griffen ziehen, daneben verschiebt Ziehen den Drachen; alles geht auch
  über die Regler. Der Kern sagt, welche Orte offen sind, und klebt das Foto als Rezept ins Album. Das Fenster ändert bis
  dahin nichts am Spielstand.
  Haken: `data-foto` (Leinwand), `data-foto-gemalt` (Nummer des zuletzt gemalten Bilds, 0 = noch keins), `data-foto-schritt`,
  `data-foto-griff`, `data-foto-regler`, `data-foto-wahl`, `data-foto-einkleben`, `data-foto-datei`.
-->
<script lang="ts">
  import { BEWEGUNGEN, FOTO_AUSGAENGE, FOTO_GRIFFE, FOTO_REGLER_TEXT, type FotoGriff, fotoHaltung, fotoReglerFuer } from '@drachen/darstellung';
  import {
    ALBUM, FOTO_GRENZEN, type FotoAugen, type FotoEinstellung, type FotoFormat, type FotoOrtId, type FotoPose, type FotoRegler, album,
    fotoOrte, fotoPosen, macheFoto, pruefeFoto, sichtbareInfo,
  } from '@drachen/kern';
  import { untrack } from 'svelte';
  import Fenster from './Fenster.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import BildFehler from '../lib/komponenten/BildFehler.svelte';
  import Buchseite from '../lib/komponenten/Buchseite.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { bildAuftrag } from '../lib/bild-auftrag.svelte.ts';
  import { bieteAn } from '../lib/datei.ts';
  import { FORMATE, type GemaltesFoto, alsBilddatei, fotoDateiname, ladeFotoset, maleFoto, passendeGroesse } from '../lib/foto.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { anzahl, groessenFaktor } from '../lib/texte.ts';

  let { drachenId, schliessen }: { drachenId: string; schliessen: () => void } = $props();

  const s = $derived(spiel.stand);
  const info = $derived(sichtbareInfo(s, drachenId));
  const orte = $derived(fotoOrte(s));

  const SCHRITTE = { szene: 'Ort und Pose', fein: 'Feinheiten', bild: 'Bild' } as const;
  type Schritt = keyof typeof SCHRITTE;
  const AUGEN = { pose: 'wie in der Pose', auf: 'offen', zu: 'geschlossen' } as const satisfies Readonly<Record<FotoAugen, string>>;
  const schluessel = <T extends object>(o: T): (keyof T & string)[] => Object.keys(o) as (keyof T & string)[];

  /** Fliegende Drachen hängen über dem Boden. */
  const hoeheFuer = (p: FotoPose): number => (fotoHaltung(p) === 'fliegend' ? 0.25 : 0);
  /** Jungtiere sind auch auf dem Foto kleiner, aber groß genug, um sie zu erkennen. */
  const startGroesse = (): number => 0.8 * Math.max(0.5, Math.min(1, groessenFaktor(s.drachen[drachenId]!, s.woche)));

  let schritt = $state<Schritt>('szene');
  let ort = $state<FotoOrtId>(untrack(() => orte.offen.at(-1)?.id ?? 'box'));
  let pose = $state<FotoPose>('stehen');
  let t = $state<number>(FOTO_AUSGAENGE.stehen.t);
  let regler = $state<Partial<Record<FotoRegler, number>>>({});
  let augen = $state<FotoAugen>('pose');
  let format = $state<FotoFormat>('quer');
  let platz = $state({ x: 0.5, hoehe: 0, groesse: untrack(startGroesse), gespiegelt: false });
  let kamera = $state({ zoom: 1, x: 0.5, y: 0.5 });
  const einstellung: FotoEinstellung = $derived({ pose, t, regler: { ...regler }, augen, format, platz: { ...platz }, kamera: { ...kamera } });

  let leinwand = $state<HTMLCanvasElement | null>(null);
  let gemalt = $state(0);
  let bild = $state.raw<GemaltesFoto | null>(null);
  const set = bildAuftrag(() => {
    const a = info.aussehen, p = pose, o = ort, w = s.woche;
    return { laden: () => ladeFotoset(a, p, o, w) };
  }, { behalten: true });
  /** Passt das Geladene schon zur Pose? Stand und Flug sind verschiedene Figuren. */
  const bereit = $derived(set.wert && fotoHaltung(set.wert.pose) === fotoHaltung(pose) ? set.wert : null);

  // höchstens ein Bild je Bildschirmtakt, auch wenn ein Regler schneller läuft
  $effect(() => {
    const c = leinwand, f = bereit, e = einstellung;
    if (!c || !f) return;
    const takt = requestAnimationFrame(() => {
      bild = maleFoto(c, f, e);
      gemalt = untrack(() => gemalt) + 1;
    });
    return () => cancelAnimationFrame(takt);
  });

  const verfuegbar = $derived(bereit ? fotoReglerFuer(bereit.figur.figur.glieder) : []);
  const dauer = $derived(BEWEGUNGEN.find((b) => b.id === FOTO_AUSGAENGE[pose].bewegung)!.dauer);
  const mass = $derived(FORMATE[format]);
  const grund = $derived(pruefeFoto(s, drachenId, ort));

  function stellePose(p: FotoPose): void {
    pose = p;
    t = FOTO_AUSGAENGE[p].t;
    platz.hoehe = hoeheFuer(p);
  }
  /** Größe vor dem Einpassen in ein schmaleres Format; `null`, sobald man sie selbst stellt. */
  let vorher: number | null = null;
  /** Ein schmaleres Format soll den Drachen nicht abschneiden; zurück im breiten bekommt er seine Größe wieder. */
  function stelleFormat(f: FotoFormat): void {
    format = f;
    vorher ??= platz.groesse;
    platz.groesse = bereit ? klemme(Math.min(vorher, passendeGroesse(bereit, f)), FOTO_GRENZEN.groesse) : vorher;
  }
  function stelleGroesse(g: number): void {
    vorher = null;
    platz.groesse = g;
  }
  function zuruecksetzen(): void {
    regler = {};
    augen = 'pose';
    t = FOTO_AUSGAENGE[pose].t;
  }
  function kopfNah(): void {
    if (bild?.auge) kamera = { zoom: 2.2, x: bild.auge[0], y: bild.auge[1] };
  }
  const ganzesBild = (): void => { kamera = { zoom: 1, x: 0.5, y: 0.5 }; };

  // ------------------------------------------------ Ziehen im Bild
  /** So viel der Bildhöhe zieht einen Regler von der Mitte bis zum Anschlag. */
  const ZIEHWEG = 0.28;
  const GRIFF_NAME = { kopf: 'Kopf', schweif: 'Schweif', fluegel: 'Flügel' } as const satisfies Readonly<Record<FotoGriff, string>>;
  const klemme = (x: number, [von, bis]: readonly [number, number]): number => Math.max(von, Math.min(bis, x));

  /** Beginnt ein Ziehen: am Griff stellt es dessen Regler, sonst verschiebt es den Drachen. */
  function ziehe(e: PointerEvent & { currentTarget: HTMLElement }, griff: FotoGriff | null): void {
    if (e.button !== 0 || !leinwand || !bild) return;
    e.preventDefault();
    e.stopPropagation();
    const el = e.currentTarget, r = leinwand.getBoundingClientRect(), weg = bild.weg;
    const von = { x: e.clientX, y: e.clientY, wert: griff ? (regler[FOTO_GRIFFE[griff]] ?? 0) : 0, platzX: platz.x, hoehe: platz.hoehe };
    el.setPointerCapture(e.pointerId);
    const bewegt = (m: PointerEvent): void => {
      const dx = (m.clientX - von.x) / r.width, dy = (m.clientY - von.y) / r.height;
      if (griff) {
        regler[FOTO_GRIFFE[griff]] = klemme(von.wert - dy / ZIEHWEG, [-1, 1]);
      } else {
        platz.x = klemme(von.platzX + dx * weg[0], FOTO_GRENZEN.x);
        // wer am Boden steht, hebt nicht bei jedem Zittern ab
        const hoehe = klemme(von.hoehe - dy * weg[1], FOTO_GRENZEN.hoehe);
        platz.hoehe = hoehe < 0.03 ? 0 : hoehe;
      }
    };
    const fertig = (): void => {
      el.removeEventListener('pointermove', bewegt);
      el.removeEventListener('pointerup', fertig);
      el.removeEventListener('pointercancel', fertig);
    };
    el.addEventListener('pointermove', bewegt);
    el.addEventListener('pointerup', fertig);
    el.addEventListener('pointercancel', fertig);
  }

  // ------------------------------------------------ Festhalten
  function einkleben(): void {
    const r = spiel.tueMit((st) => macheFoto(st, drachenId, ort, einstellung), () => `Das Foto von ${info.rufname} klebt im Album.`);
    if (r) oberflaeche.ersetze({ art: 'album', fotoId: r.foto.id });
  }
  async function alsDatei(): Promise<void> {
    if (!leinwand) return;
    try {
      bieteAn(fotoDateiname(info.rufname, s.woche), await alsBilddatei(leinwand));
    } catch (e) {
      console.error(e);
      spiel.melde(e instanceof Error ? e.message : String(e), 'fehler');
    }
  }
</script>

{#snippet schieber(name: string, wert: number, setze: (v: number) => void, [von, bis]: readonly [number, number], haken: string, enden?: readonly [string, string])}
  <label class="feld foto-feld">
    <span class="foto-reglerkopf">{name}{#if enden}<span class="leise klein">{enden[0]} – {enden[1]}</span>{/if}</span>
    <input type="range" min={von} max={bis} step="0.01" value={wert} oninput={(e) => setze(e.currentTarget.valueAsNumber)} data-foto-regler={haken} />
  </label>
{/snippet}

<Fenster art="buch" breite="breit" klasse="seitenweise" titel="{info.rufname} fotografieren" onschliessen={schliessen}>
  <div class="seiten">
    <section class="foto-seite" aria-label="Das Foto">
      <!-- Ziehen ist eine Abkürzung für die Regler rechts; Tastatur und Vorleser nehmen die Regler -->
      <div class="foto-rahmen" style:--verhaeltnis={mass.breite / mass.hoehe} role="presentation" onpointerdown={(e) => ziehe(e, null)}>
        {#if set.stand === 'fehler'}<BildFehler meldung={set.meldung} />{/if}
        <span class="foto-blatt" role="img" aria-label="Foto von {info.rufname}"><canvas bind:this={leinwand} aria-hidden="true" data-foto data-foto-gemalt={bereit ? gemalt : 0}></canvas></span>
        {#if bereit && bild}
          {#each Object.entries(bild.griffe) as [g, p] (g)}
            {#if p[0] > 0 && p[0] < 1 && p[1] > 0 && p[1] < 1}
              <span class="foto-griff tippflaeche" role="presentation" title="{GRIFF_NAME[g as FotoGriff]}: hoch oder runter ziehen" style:left="{p[0] * 100}%" style:top="{p[1] * 100}%"
                data-foto-griff={g} onpointerdown={(e) => ziehe(e, g as FotoGriff)}></span>
            {/if}
          {/each}
        {/if}
      </div>
      <p class="klein leise">Zieh an den Punkten für die Pose, daneben für den Platz im Bild.</p>
    </section>

    <Buchseite name="Einstellungen">
      <div class="foto-schritte" role="group" aria-label="Einstellungen">
        {#each schluessel(SCHRITTE) as x (x)}
          <button class="knopf umschalter" type="button" aria-pressed={schritt === x} data-foto-schritt={x} onclick={() => (schritt = x)}>{SCHRITTE[x]}</button>
        {/each}
        <Info von="foto" />
      </div>
      {#if schritt === 'szene'}
        <h3>Ort</h3>
        <div class="foto-auswahl" role="group" aria-label="Ort" data-foto-wahl="ort">
          {#each orte.offen as o (o.id)}<button class="knopf umschalter" type="button" aria-pressed={ort === o.id} data-foto-ort={o.id} onclick={() => (ort = o.id)}>{o.name}</button>{/each}
        </div>
        {#if orte.unentdeckt > 0}<p class="klein leise" data-foto-unentdeckt>{anzahl(orte.unentdeckt, 'weiteren Ort', 'weitere Orte')} entdeckst du auf Ausflügen.</p>{/if}
        <h3>Pose</h3>
        <div class="foto-auswahl" role="group" aria-label="Pose" data-foto-wahl="pose">
          {#each fotoPosen(s.drachen[drachenId]!) as p (p)}<button class="knopf umschalter" type="button" aria-pressed={pose === p} data-foto-pose={p} onclick={() => stellePose(p)}>{FOTO_AUSGAENGE[p].name}</button>{/each}
        </div>
        <label class="schalter"><input type="checkbox" bind:checked={platz.gespiegelt} data-foto-spiegeln /> <span>Andersherum hinstellen</span></label>
      {:else if schritt === 'fein'}
        {#each verfuegbar as r (r)}
          {@const text = FOTO_REGLER_TEXT[r]}
          {@render schieber(text.name, regler[r] ?? 0, (v) => (regler[r] = v), [-1, 1], r, [text.minus, text.plus])}
        {/each}
        <!-- eine ruhige Pose bewegt sich kaum: Der Augenblick zählt nur, wo etwas geschieht -->
        {@render schieber('Augenblick der Bewegung', t, (v) => (t = v), [0, dauer], 't')}
        <label class="feld foto-feld">
          <span>Augen</span>
          <select value={augen} onchange={(e) => (augen = e.currentTarget.value as FotoAugen)} data-foto-wahl="augen">
            {#each schluessel(AUGEN) as a (a)}<option value={a}>{AUGEN[a]}</option>{/each}
          </select>
        </label>
        <button class="knopf leise" type="button" onclick={zuruecksetzen} data-foto-zuruecksetzen>Pose zurücksetzen</button>
      {:else if schritt === 'bild'}
        <h3>Format</h3>
        <div class="foto-auswahl" role="group" aria-label="Format" data-foto-wahl="format">
          {#each schluessel(FORMATE) as f (f)}<button class="knopf umschalter" type="button" aria-pressed={format === f} data-foto-format={f} onclick={() => stelleFormat(f)}>{FORMATE[f].name}</button>{/each}
        </div>
        <h3>{info.rufname}</h3>
        {@render schieber('Größe', platz.groesse, stelleGroesse, FOTO_GRENZEN.groesse, 'groesse')}
        {@render schieber('Links – rechts', platz.x, (v) => (platz.x = v), FOTO_GRENZEN.x, 'x')}
        {@render schieber('Über dem Boden', platz.hoehe, (v) => (platz.hoehe = v), FOTO_GRENZEN.hoehe, 'hoehe')}
        <h3>Ausschnitt</h3>
        <div class="foto-auswahl">
          <button class="knopf leise" type="button" onclick={ganzesBild}>Ganzes Bild</button>
          <button class="knopf leise" type="button" onclick={kopfNah} disabled={!bild?.auge} data-foto-kopf>Kopf nah</button>
        </div>
        {@render schieber('Nähe', kamera.zoom, (v) => (kamera.zoom = v), FOTO_GRENZEN.zoom, 'zoom')}
        {@render schieber('Ausschnitt links – rechts', kamera.x, (v) => (kamera.x = v), FOTO_GRENZEN.kameraX, 'kx')}
        {@render schieber('Ausschnitt oben – unten', kamera.y, (v) => (kamera.y = v), FOTO_GRENZEN.kameraY, 'ky')}
      {:else}{schritt satisfies never}{/if}
    </Buchseite>
  </div>
  {#snippet fuss()}
    <div class="fussseiten">
      <div>
        <span data-foto-einkleben><Aktionsknopf grund={gemalt === 0 ? 'Das Foto ist gleich fertig.' : grund} onclick={einkleben}><Piktogramm name="foto" /> Ins Album kleben</Aktionsknopf></span>
        <button class="knopf leise" type="button" disabled={gemalt === 0} data-foto-datei onclick={alsDatei}><Piktogramm name="herunterladen" /> Herunterladen</button>
      </div>
      <div>
        {#if album(s).length > 0}<button class="knopf leise" type="button" onclick={() => oberflaeche.oeffne({ art: 'album' })}>Album ({album(s).length} von {ALBUM.plaetze})</button>{/if}
        <button class="knopf leise wie-kreuz" type="button" onclick={schliessen}>Schließen</button>
      </div>
    </div>
  {/snippet}
</Fenster>

<style>
  .foto-seite {
    display: flex;
    flex-direction: column;
    gap: var(--a2);
    min-width: 0;
    /* feste Höhe: Das Buch springt nicht, wenn man den Reiter wechselt */
    min-height: min(32rem, 62vh);
    container-type: size;
  }
  .foto-rahmen {
    position: relative;
    /* so groß wie möglich, ohne die Seite zu sprengen (darunter bleibt Platz für den Hinweis) */
    width: min(100cqw, (100cqh - 4.5rem) * var(--verhaeltnis));
    aspect-ratio: var(--verhaeltnis);
    margin: 0 auto;
    border: 1px solid var(--linie);
    cursor: var(--zeiger-ziehen);
    touch-action: none;
    user-select: none;
  }
  .foto-rahmen :is(.foto-blatt, canvas) {
    display: block;
    width: 100%;
    height: 100%;
  }
  .foto-griff {
    position: absolute;
    width: 1.5rem;
    height: 1.5rem;
    translate: -50% -50%;
    border: 2px solid var(--rote-tinte);
    border-radius: 50%;
    background: rgb(from var(--papier-hell) r g b / 0.55);
    box-shadow: 0 0 0 2px var(--papier-hell);
    cursor: var(--zeiger-hoehe);
    touch-action: none;
  }
  .foto-schritte,
  .foto-auswahl {
    display: flex;
    flex-wrap: wrap;
    gap: var(--a2);
    align-items: center;
  }
  .foto-schritte {
    margin-bottom: var(--a3);
  }
  .foto-feld {
    display: block;
    margin-bottom: var(--a3);
  }
  .foto-feld :is(select, input) {
    width: 100%;
    min-width: 0;
  }
  .foto-reglerkopf {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: var(--a2);
  }
</style>
