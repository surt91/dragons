/**
 * Dezenter Sound für die Oberfläche (Roadmap Phase 6): Raumklang je Raum und taktile Klick-/Papiergeräusche
 * über WebAudio (0 KB Assets, vollständig offline). Ohne Ton-Einstellung, vor der ersten Benutzergeste oder
 * ohne `AudioContext` bleiben alle Aufrufe wirkungslos und erzeugen keine Konsolenmeldungen.
 */
import type { RaumId } from './fenster.ts';

/**
 * K.-o.-Kampf (ADR 0061): `anlaufVorstoss` (dumpfes Scharren) und `anlaufOdem` (Einatmen) lassen den Angriff auch hören,
 * bevor er trifft.
 */
export const KAMPFKLAENGE = ['anlaufVorstoss', 'anlaufOdem', 'finte', 'konter', 'treffer', 'ko'] as const;
export type Kampfklang = (typeof KAMPFKLAENGE)[number];

export const KLANG_ARTEN = ['klick', 'blatt', 'zu', 'raum', 'weiter', 'erfolg', 'fehler', ...KAMPFKLAENGE] as const;
type KlangArt = (typeof KLANG_ARTEN)[number];

export interface RaumklangProfil {
  /** Filterart für das Grundrauschen. */
  readonly filter: BiquadFilterType;
  /** Mitten- bzw. Grenzfrequenz in Hz. */
  readonly frequenz: number;
  /** Filtergüte Q. */
  readonly guete: number;
  /** Sehr dezente Lautstärke (0 … 0,05). */
  readonly pegel: number;
  /** Langsame Atem-Modulation (Hz; 0 = ruhig). */
  readonly modulation: number;
  /** Im Winter etwas kühler/gedämpfter. */
  readonly winterFaktor: number;
}

/** Raumklang je Raum – vollständig über alle `RaumId` (Regel 2). */
export const RAUMKLANG = {
  hof: { filter: 'bandpass', frequenz: 420, guete: 0.7, pegel: 0.022, modulation: 0.14, winterFaktor: 0.72 },
  stall: { filter: 'lowpass', frequenz: 240, guete: 0.6, pegel: 0.02, modulation: 0.08, winterFaktor: 0.9 },
  box: { filter: 'lowpass', frequenz: 210, guete: 0.5, pegel: 0.018, modulation: 0.06, winterFaktor: 0.95 },
  bruthaus: { filter: 'lowpass', frequenz: 310, guete: 0.9, pegel: 0.024, modulation: 0.22, winterFaktor: 1.0 },
  labor: { filter: 'bandpass', frequenz: 290, guete: 1.2, pegel: 0.015, modulation: 0.05, winterFaktor: 1.0 },
  kontor: { filter: 'lowpass', frequenz: 190, guete: 0.5, pegel: 0.012, modulation: 0.0, winterFaktor: 1.0 },
  trophaeenzimmer: { filter: 'lowpass', frequenz: 175, guete: 0.6, pegel: 0.011, modulation: 0.0, winterFaktor: 1.0 },
  waechterhalle: { filter: 'lowpass', frequenz: 155, guete: 0.8, pegel: 0.013, modulation: 0.04, winterFaktor: 1.0 },
  stadt: { filter: 'bandpass', frequenz: 520, guete: 0.6, pegel: 0.024, modulation: 0.18, winterFaktor: 0.78 },
  haendlerhof: { filter: 'bandpass', frequenz: 480, guete: 0.65, pegel: 0.022, modulation: 0.16, winterFaktor: 0.8 },
  trainingsplatz: { filter: 'bandpass', frequenz: 450, guete: 0.65, pegel: 0.023, modulation: 0.16, winterFaktor: 0.74 },
} as const satisfies Readonly<Record<RaumId, RaumklangProfil>>;

/** Erzeugt einen 2-Sekunden-Puffer mit warmem Rosa-Rauschen (Paul-Kellet-Annäherung). */
function rosaRauschen(ctx: AudioContext): AudioBuffer {
  const laenge = ctx.sampleRate * 2;
  const puffer = ctx.createBuffer(1, laenge, ctx.sampleRate);
  const daten = puffer.getChannelData(0);
  let b0 = 0; let b1 = 0; let b2 = 0; let b3 = 0; let b4 = 0; let b5 = 0; let b6 = 0;
  for (let i = 0; i < laenge; i++) {
    const weiss = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + weiss * 0.0555179;
    b1 = 0.99332 * b1 + weiss * 0.0750759;
    b2 = 0.96900 * b2 + weiss * 0.1538520;
    b3 = 0.86650 * b3 + weiss * 0.3104856;
    b4 = 0.55000 * b4 + weiss * 0.5329522;
    b5 = -0.7616 * b5 - weiss * 0.0168980;
    daten[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + weiss * 0.5362) * 0.08;
    b6 = weiss * 0.115926;
  }
  return puffer;
}

/** So viel bleibt von der Musik, solange jemand spricht. */
const MUSIK_UNTER_STIMME = 0.3;

class Klangwerk {
  private ctx: AudioContext | null = null;
  private rauschPuffer: AudioBuffer | null = null;
  private raumQuelle: AudioBufferSourceNode | null = null;
  private raumFilter: BiquadFilterNode | null = null;
  private raumPegel: GainNode | null = null;
  private lfo: OscillatorNode | null = null;
  private lfoPegel: GainNode | null = null;
  private letzterKlick = 0;
  /** Alle Musik läuft hier durch; unter einer Stimme wird sie leiser. */
  private musikbus: GainNode | null = null;
  private stimmen = 0;
  private aktiverRaum: RaumId | null = null;
  private aktiverWinter = false;
  private raumklangAn = false;

  /** Schaltet WebAudio nach der ersten Benutzergeste frei (ohne Fehler bei fehlender Unterstützung). */
  async freischalten(): Promise<void> {
    if (typeof window === 'undefined' || typeof AudioContext === 'undefined') return;
    try {
      if (!this.ctx) this.ctx = new AudioContext();
      if (this.ctx.state === 'suspended') await this.ctx.resume();
      if (this.raumklangAn && this.aktiverRaum) this.aktualisiereRaumklang();
    } catch {
      this.ctx = null;
    }
  }

  /** Spielt ein kurzes Oberflächen-Geräusch, falls `aktiv` wahr und WebAudio bereit ist. */
  spiele(art: KlangArt, aktiv: boolean): void {
    if (!aktiv) return;
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const jetzt = ctx.currentTime;
    // Doppelte Klicks innerhalb von 35 ms (z. B. Knopf + Fenster öffnen) bündeln
    if (art === 'klick' && jetzt - this.letzterKlick < 0.035) return;
    if (art === 'klick') this.letzterKlick = jetzt;

    switch (art) {
      case 'klick':
        this.ton(ctx, jetzt, 'triangle', 520, 310, 0.04, 0.045);
        break;
      case 'blatt':
        this.rauschImpuls(ctx, jetzt, 1400, 0.9, 0.035, 0.075);
        break;
      case 'zu':
        this.ton(ctx, jetzt, 'sine', 240, 145, 0.045, 0.065);
        break;
      case 'raum':
        this.rauschImpuls(ctx, jetzt, 680, 0.8, 0.03, 0.09);
        this.ton(ctx, jetzt, 'sine', 190, 150, 0.03, 0.07);
        break;
      case 'weiter':
        this.ton(ctx, jetzt, 'sine', 440, 440, 0.05, 0.14);
        this.ton(ctx, jetzt + 0.06, 'triangle', 660, 660, 0.035, 0.18);
        break;
      case 'erfolg':
        this.ton(ctx, jetzt, 'triangle', 523.25, 523.25, 0.05, 0.16);
        this.ton(ctx, jetzt + 0.09, 'triangle', 659.25, 659.25, 0.055, 0.22);
        this.ton(ctx, jetzt + 0.18, 'triangle', 783.99, 783.99, 0.05, 0.3);
        break;
      case 'fehler':
        this.ton(ctx, jetzt, 'sine', 210, 165, 0.06, 0.12);
        break;
      case 'anlaufVorstoss':
        this.rauschImpuls(ctx, jetzt, 260, 1.4, 0.16, 0.12);
        this.ton(ctx, jetzt, 'triangle', 95, 150, 0.12, 0.26);
        break;
      case 'anlaufOdem':
        this.rauschImpuls(ctx, jetzt, 900, 1.1, 0.07, 0.4);
        this.rauschImpuls(ctx, jetzt + 0.16, 1700, 1.3, 0.09, 0.36);
        break;
      case 'finte':
        this.ton(ctx, jetzt, 'triangle', 620, 260, 0.07, 0.1);
        break;
      case 'konter':
        this.ton(ctx, jetzt, 'triangle', 880, 860, 0.09, 0.16);
        this.ton(ctx, jetzt + 0.02, 'sine', 1320, 1300, 0.06, 0.22);
        break;
      case 'treffer':
        this.rauschImpuls(ctx, jetzt, 340, 0.8, 0.2, 0.14);
        this.ton(ctx, jetzt, 'sine', 150, 60, 0.16, 0.2);
        break;
      case 'ko':
        this.ton(ctx, jetzt + 0.05, 'sine', 196, 98, 0.12, 0.7);
        break;
      default:
        art satisfies never;
    }
  }

  /** Ist der Ton freigeschaltet? */
  get bereit(): boolean {
    return this.ctx?.state === 'running';
  }

  /** Schließt ein Musikstück an, anfangs stumm. Liefert, womit man seinen Pegel blendet; `null`, solange es noch keine Geste gab. */
  verbindeMusik(element: HTMLAudioElement): ((ziel: number, dauer: number) => void) | null {
    const ctx = this.ctx;
    if (!ctx) return null;
    if (!this.musikbus) {
      this.musikbus = ctx.createGain();
      this.musikbus.gain.value = this.stimmen > 0 ? MUSIK_UNTER_STIMME : 1;
      this.musikbus.connect(ctx.destination);
    }
    const pegel = ctx.createGain();
    pegel.gain.value = 0;
    ctx.createMediaElementSource(element).connect(pegel).connect(this.musikbus);
    return (ziel, dauer) => {
      pegel.gain.cancelScheduledValues(ctx.currentTime);
      pegel.gain.setTargetAtTime(ziel, ctx.currentTime, dauer / 4);
    };
  }

  private stimme(beginnt: boolean): void {
    this.stimmen += beginnt ? 1 : -1;
    if (this.ctx) this.musikbus?.gain.setTargetAtTime(this.stimmen > 0 ? MUSIK_UNTER_STIMME : 1, this.ctx.currentTime, beginnt ? 0.15 : 0.6);
  }

  /** Liest eine Tondatei ein; `null`, solange es noch keine Geste gab. */
  async dekodiere(daten: ArrayBuffer): Promise<AudioBuffer | null> {
    return this.ctx ? this.ctx.decodeAudioData(daten) : null;
  }

  /** Spielt einen eingelesenen Klang, einmal oder als Schleife. Liefert, womit man ihn nachregelt und beendet. */
  spielePuffer(puffer: AudioBuffer, { pegel, nach = 0, tempo = 1, schleife = false }: {
    readonly pegel: number; readonly nach?: number; readonly tempo?: number; readonly schleife?: boolean;
  }): { pegel(ziel: number): void; stoppe(): void } | null {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return null;
    const quelle = ctx.createBufferSource();
    const huelle = ctx.createGain();
    quelle.buffer = puffer;
    quelle.loop = schleife;
    quelle.playbackRate.value = tempo;
    huelle.gain.value = pegel;
    quelle.connect(huelle).connect(ctx.destination);
    quelle.start(ctx.currentTime + nach);
    return {
      pegel: (ziel) => huelle.gain.setTargetAtTime(ziel, ctx.currentTime, 0.15),
      stoppe: () => {
        huelle.gain.setTargetAtTime(0, ctx.currentTime, 0.1);
        quelle.stop(ctx.currentTime + 0.5);
      },
    };
  }

  /**
   * Spielt eine Sprachaufnahme ab (`vorleser.ts`) und wartet, bis sie zu Ende oder abgebrochen ist. Ohne vorherige
   * Benutzergeste bleibt es still, wie bei jedem Klang.
   */
  async sprich(daten: ArrayBuffer, abbruch: AbortSignal): Promise<void> {
    const ctx = this.ctx;
    if (!ctx) return;
    const puffer = await ctx.decodeAudioData(daten);
    if (abbruch.aborted || ctx.state !== 'running') return;
    const quelle = ctx.createBufferSource();
    const pegel = ctx.createGain();
    quelle.buffer = puffer;
    quelle.connect(pegel).connect(ctx.destination);
    await new Promise<void>((fertig) => {
      this.stimme(true);
      quelle.onended = () => {
        this.stimme(false);
        fertig();
      };
      // kurz ausblenden statt abreißen
      abbruch.addEventListener('abort', () => {
        pegel.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
        quelle.stop(ctx.currentTime + 0.15);
      }, { once: true });
      quelle.start();
    });
  }

  /** Stellt den leisen Raumklang für den aktuellen Raum ein (oder blendet ihn sanft aus). */
  setzeRaum(raum: RaumId | null, winter: boolean, aktiv: boolean): void {
    this.aktiverRaum = raum;
    this.aktiverWinter = winter;
    this.raumklangAn = aktiv;
    this.aktualisiereRaumklang();
  }

  /** Blendet den Raumklang sofort aus und gibt Knoten frei. */
  stoppeRaumklang(): void {
    this.raumklangAn = false;
    this.aktualisiereRaumklang();
  }

  private aktualisiereRaumklang(): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const jetzt = ctx.currentTime;

    if (!this.raumklangAn || !this.aktiverRaum) {
      if (this.raumPegel) {
        this.raumPegel.gain.cancelScheduledValues(jetzt);
        this.raumPegel.gain.setTargetAtTime(0.0001, jetzt, 0.18);
      }
      return;
    }

    const profil = RAUMKLANG[this.aktiverRaum];
    if (!this.raumQuelle) {
      if (!this.rauschPuffer) this.rauschPuffer = rosaRauschen(ctx);
      const quelle = ctx.createBufferSource();
      quelle.buffer = this.rauschPuffer;
      quelle.loop = true;

      const filter = ctx.createBiquadFilter();
      const pegel = ctx.createGain();
      pegel.gain.setValueAtTime(0.0001, jetzt);

      const lfo = ctx.createOscillator();
      const lfoPegel = ctx.createGain();
      lfo.type = 'sine';
      lfo.connect(lfoPegel).connect(filter.frequency);

      quelle.connect(filter).connect(pegel).connect(ctx.destination);
      quelle.start(jetzt);
      lfo.start(jetzt);

      this.raumQuelle = quelle;
      this.raumFilter = filter;
      this.raumPegel = pegel;
      this.lfo = lfo;
      this.lfoPegel = lfoPegel;
    }

    const freq = profil.frequenz * (this.aktiverWinter ? profil.winterFaktor : 1);
    const zielPegel = profil.pegel * (this.aktiverWinter ? 0.9 : 1);
    this.raumFilter!.type = profil.filter;
    this.raumFilter!.frequency.setTargetAtTime(freq, jetzt, 0.35);
    this.raumFilter!.Q.setTargetAtTime(profil.guete, jetzt, 0.35);
    this.lfo!.frequency.setTargetAtTime(Math.max(0.01, profil.modulation), jetzt, 0.4);
    this.lfoPegel!.gain.setTargetAtTime(profil.modulation > 0 ? freq * 0.14 : 0, jetzt, 0.4);
    this.raumPegel!.gain.cancelScheduledValues(jetzt);
    this.raumPegel!.gain.setTargetAtTime(zielPegel, jetzt, 0.4);
  }

  private ton(
    ctx: AudioContext,
    start: number,
    typ: OscillatorType,
    vonHz: number,
    bisHz: number,
    pegel: number,
    dauer: number,
  ): void {
    const osz = ctx.createOscillator();
    const huelle = ctx.createGain();
    osz.type = typ;
    osz.frequency.setValueAtTime(vonHz, start);
    if (bisHz !== vonHz) osz.frequency.exponentialRampToValueAtTime(Math.max(40, bisHz), start + dauer);
    huelle.gain.setValueAtTime(0.0001, start);
    huelle.gain.exponentialRampToValueAtTime(pegel, start + 0.004);
    huelle.gain.exponentialRampToValueAtTime(0.0001, start + dauer);
    osz.connect(huelle).connect(ctx.destination);
    osz.start(start);
    osz.stop(start + dauer + 0.02);
  }

  private rauschImpuls(
    ctx: AudioContext,
    start: number,
    frequenz: number,
    guete: number,
    pegel: number,
    dauer: number,
  ): void {
    if (!this.rauschPuffer) this.rauschPuffer = rosaRauschen(ctx);
    const quelle = ctx.createBufferSource();
    quelle.buffer = this.rauschPuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(frequenz, start);
    filter.Q.setValueAtTime(guete, start);
    const huelle = ctx.createGain();
    huelle.gain.setValueAtTime(0.0001, start);
    huelle.gain.exponentialRampToValueAtTime(pegel, start + 0.008);
    huelle.gain.exponentialRampToValueAtTime(0.0001, start + dauer);
    quelle.connect(filter).connect(huelle).connect(ctx.destination);
    quelle.start(start, Math.random() * 1.2, dauer + 0.02);
  }
}

export const klang = new Klangwerk();
