/**
 * ComfyUI-Client und Qwen-Image-2.1-Workflows für das Atelier der Malerin (ADR 0010, kuenstler.md).
 *
 * Portiert aus `werkzeuge/comfyui/qwen.py` (offizielle Qwen-Image-2.1-Vorlagen für Text-zu-Bild und Bearbeitung mit
 * Referenzbild). Rein auf `fetch` aufgebaut, daher direkt gegen einen Mock-Server testbar.
 */
import type { BildserverKonfig } from './bildserver.ts';

export const QWEN_MODELLE = {
  turbo: 'qwen_image_2.1_turbo_int8_convrot.safetensors',
  basis: 'qwen_image_2.1_int8_convrot.safetensors',
  textencoder: 'qwen3vl_8b_int8_convrot.safetensors',
  vae: 'qwen_image_2.1_vae_bf16.safetensors',
  turboSigmas: '1.0, 0.978453, 0.95418, 0.926626, 0.89508, 0.845148, 0.704534, 0.414568, 0',
} as const;

export interface QwenWorkflowOptionen {
  readonly prompt: string;
  readonly breite: number;
  readonly hoehe: number;
  readonly seed: number;
  readonly turbo?: boolean;
  readonly referenzen?: readonly string[];
  readonly schritte?: number;
  /** Stärke der Prompt-Führung; über 1 wirkt auch der negative Prompt (Vorgabe 1). */
  readonly cfg?: number;
  readonly negativ?: string;
  readonly praefix?: string;
}

export function serverBasisUrl(adresse: string): string {
  return adresse.trim().replace(/\/+$/, '');
}

export function serverHeader(konfig: BildserverKonfig): Record<string, string> {
  const h: Record<string, string> = {};
  const zeile = konfig.kopfzeile?.trim();
  if (zeile) {
    const idx = zeile.indexOf(':');
    if (idx > 0) h[zeile.slice(0, idx).trim()] = zeile.slice(idx + 1).trim();
  }
  return h;
}

/**
 * Skaliert eine Original-Raumgröße unter Beibehaltung des Seitenverhältnisses auf Vielfache von 16
 * (maximal `maxKante` px an der langen Kante).
 */
export function berechneZielgroesse(breite: number, hoehe: number, maxKante: number): { readonly breite: number; readonly hoehe: number } {
  if (!(breite > 0 && hoehe > 0)) return { breite: 1024, hoehe: 1024 };
  const skala = Math.min(1, maxKante / Math.max(breite, hoehe));
  const runde16 = (v: number) => Math.max(256, Math.round((v * skala) / 16) * 16);
  return { breite: runde16(breite), hoehe: runde16(hoehe) };
}

/**
 * Baut den ComfyUI-API-Workflow für Qwen-Image 2.1 (Text-zu-Bild ohne Referenzen oder Bildbearbeitung mit
 * hochgeladenen Referenzen), identisch zu `werkzeuge/comfyui/qwen.py`.
 */
export function baueQwenWorkflow(o: QwenWorkflowOptionen): Record<string, { class_type: string; inputs: Record<string, unknown> }> {
  const turbo = o.turbo ?? true;
  const wf: Record<string, { class_type: string; inputs: Record<string, unknown> }> = {
    unet: { class_type: 'UNETLoader', inputs: { unet_name: turbo ? QWEN_MODELLE.turbo : QWEN_MODELLE.basis, weight_dtype: 'default' } },
    cache: { class_type: 'QwenImage21Cache', inputs: { model: ['unet', 0], device: 'auto', dtype: 'default' } },
    clip: { class_type: 'CLIPLoader', inputs: { clip_name: QWEN_MODELLE.textencoder, type: 'qwen_image', device: 'default' } },
    vae: { class_type: 'VAELoader', inputs: { vae_name: QWEN_MODELLE.vae } },
    text: {
      class_type: 'TextEncodeQwenImage21',
      inputs: { clip: ['clip', 0], prompt: o.prompt, negative_prompt: o.negativ ?? '', resolution: 1024 },
    },
    latent: { class_type: 'EmptyLatentImage', inputs: { width: o.breite, height: o.hoehe, batch_size: 1 } },
    dekodieren: { class_type: 'VAEDecode', inputs: { samples: ['sampler', 0], vae: ['vae', 0] } },
    speichern: { class_type: 'SaveImage', inputs: { images: ['dekodieren', 0], filename_prefix: o.praefix ?? 'drachen-atelier' } },
  };
  if (o.referenzen && o.referenzen.length > 0) {
    wf.text!.inputs.vae = ['vae', 0];
    o.referenzen.forEach((name, idx) => {
      const n = idx + 1;
      wf[`ref${n}`] = { class_type: 'LoadImage', inputs: { image: name } };
      wf.text!.inputs[`images.image_${n}`] = [`ref${n}`, 0];
    });
  }
  if (turbo) {
    wf.sigmas = { class_type: 'ManualSigmas', inputs: { sigmas: QWEN_MODELLE.turboSigmas } };
    wf.sampler_wahl = { class_type: 'KSamplerSelect', inputs: { sampler_name: 'euler' } };
    wf.rauschen = { class_type: 'RandomNoise', inputs: { noise_seed: o.seed } };
    wf.guider = {
      class_type: 'CFGGuider',
      inputs: { model: ['cache', 0], positive: ['text', 0], negative: ['text', 1], cfg: o.cfg ?? 1 },
    };
    wf.sampler = {
      class_type: 'SamplerCustomAdvanced',
      inputs: {
        noise: ['rauschen', 0], guider: ['guider', 0], sampler: ['sampler_wahl', 0],
        sigmas: ['sigmas', 0], latent_image: ['latent', 0],
      },
    };
  } else {
    wf.sampler = {
      class_type: 'KSampler',
      inputs: {
        model: ['cache', 0], positive: ['text', 0], negative: ['text', 1], latent_image: ['latent', 0],
        seed: o.seed, steps: o.schritte ?? 25, cfg: o.cfg ?? 1, sampler_name: 'euler', scheduler: 'simple', denoise: 1,
      },
    };
  }
  return wf;
}

/**
 * Einstellungen des Umdekorierens: Grundmodell mit Prompt-Führung über 1, sonst bleibt der Entwurf beim Vorbild (mit
 * Turbo und cfg 1 kamen nur Ranken dazu, Möbel, Wände und Farben blieben gleich; Versuche 2026-12-11 in
 * `design/beobachtungen/bild-pipeline.md`). `maxKante`: volle Größe der Raumbilder (der breiteste Raum misst 3802 px); mit
 * 1536 px zog das Spiel den Entwurf auf das 2,5-Fache auf, er war unscharf (Auftraggeber 2026-12-27). Bei cfg 2,5 gestaltet es die Möbel stärker um, verliert aber öfter die
 * Raumaufteilung (zugewachsene Boxöffnungen im Stall).
 */
export const UMDEKORIEREN = {
  turbo: false,
  schritte: 30,
  cfg: 2,
  maxKante: 4096,
  negativ: 'identical copy of the reference image, unchanged room, changed perspective, corridor, vanishing point, extra furniture, objects standing on the open floor, people, dragons, text, picture frame, white border, paper edge around the picture',
} as const;

/** Bettet den Wunsch des Spielers in den Papiertheater-Hausstil ein und schützt Struktur & Ankerplätze. */
export function baueUmdekorierPrompt(raumName: string, beschreibung: string): string {
  const wunsch = beschreibung.trim();
  return [
    `Reimagine this room (${raumName}) in a new theme: ${wunsch}.`,
    'Transform the look to fit the theme: wall surfaces, floor, colour palette, lighting, decorations and the materials and ornaments of every piece of furniture, so the room is unmistakably a different place.',
    'Keep the layout exactly: the same frontal camera and perspective, the same floor line, every wall, door, window, opening and large piece of furniture at the same place with the same outline, dark openings stay dark, and the open floor areas stay empty.',
    'Style: warm brown ink pen linework and transparent watercolour washes on cream paper, paper toy theatre storybook illustration, soft daylight from upper left.',
    'The room fills the whole picture up to all four edges, without frame, border or margin.',
    'No dragons, people, animals, readable text or logos.',
  ].join(' ');
}

/** Lädt ein Referenzbild per `POST /upload/image` auf den ComfyUI-Server hoch und gibt seinen Server-Dateinamen zurück. */
export async function ladeReferenzHoch(
  konfig: BildserverKonfig, blob: Blob, dateiname: string, fetchFn: typeof fetch = fetch,
): Promise<string> {
  const url = serverBasisUrl(konfig.adresse);
  const form = new FormData();
  form.append('image', blob, dateiname);
  form.append('overwrite', 'true');
  const antwort = await fetchFn(`${url}/upload/image`, { method: 'POST', headers: serverHeader(konfig), body: form });
  if (!antwort.ok) throw new Error(`Referenzbild konnte nicht hochgeladen werden (Status ${antwort.status}).`);
  const daten = (await antwort.json()) as { name?: string };
  if (!daten.name) throw new Error('Bildserver lieferte keinen Dateinamen für das Referenzbild.');
  return daten.name;
}

/** Prüft, ob der ComfyUI-Server den benötigten Qwen-Image-2.1-Knoten (`TextEncodeQwenImage21`) anbietet. */
export async function pruefeQwenFaehigkeit(
  konfig: BildserverKonfig, fetchFn: typeof fetch = fetch,
): Promise<{ readonly ok: boolean; readonly hinweis: string }> {
  const url = serverBasisUrl(konfig.adresse);
  try {
    const antwort = await fetchFn(`${url}/object_info/TextEncodeQwenImage21`, { headers: serverHeader(konfig) });
    if (!antwort.ok) return { ok: false, hinweis: 'Qwen-Image-2.1-Knoten nicht gefunden.' };
    const daten = (await antwort.json()) as Record<string, unknown>;
    if ('TextEncodeQwenImage21' in daten) return { ok: true, hinweis: 'Qwen-Image 2.1 (Text-zu-Bild & Umdekorieren) bereit.' };
    return { ok: false, hinweis: 'Server erreichbar, aber der Knoten TextEncodeQwenImage21 fehlt.' };
  } catch {
    return { ok: false, hinweis: 'Fähigkeiten des Bildservers konnten nicht abgefragt werden.' };
  }
}

/** Geduld je Bild (Schritte zu 1,2 s, gut 15 Minuten): Der Server malt vielleicht erst anderes, und niemand muss davor warten. */
const WARTESCHRITTE = 800;

/** Führt einen ComfyUI-Workflow aus und liefert das erzeugte Bild als `Blob`. */
export async function fuehreComfyWorkflowAus(
  konfig: BildserverKonfig,
  workflow: Record<string, unknown>,
  clientId: string,
  optionen: { readonly fetchFn?: typeof fetch; readonly warteMs?: number; readonly maxSchritte?: number; readonly signal?: AbortSignal } = {},
): Promise<Blob> {
  const fetchFn = optionen.fetchFn ?? fetch;
  const warteMs = optionen.warteMs ?? 1200;
  const maxSchritte = optionen.maxSchritte ?? WARTESCHRITTE;
  const url = serverBasisUrl(konfig.adresse);
  const headers = { ...serverHeader(konfig), 'Content-Type': 'application/json' };

  const start = await fetchFn(`${url}/prompt`, {
    method: 'POST', headers, body: JSON.stringify({ prompt: workflow, client_id: clientId }),
  });
  if (!start.ok) throw new Error(`Auftrag vom Bildserver abgelehnt (Status ${start.status}).`);
  const daten = (await start.json()) as { prompt_id?: string };
  if (!daten.prompt_id) throw new Error('Bildserver lieferte keine Auftragsnummer.');

  const h = serverHeader(konfig);
  for (let i = 0; i < maxSchritte; i++) {
    if (warteMs > 0) await new Promise((r) => setTimeout(r, warteMs));
    optionen.signal?.throwIfAborted();
    const hist = await fetchFn(`${url}/history/${daten.prompt_id}`, { headers: h });
    if (!hist.ok) continue;
    const eintrag = (await hist.json()) as Record<string, {
      status?: { status_str?: string };
      outputs?: Record<string, { images?: { filename: string; subfolder?: string; type?: string }[] }>;
    }>;
    if (eintrag[daten.prompt_id]?.status?.status_str === 'error') throw new Error('Der Bildserver konnte das Bild nicht malen.');
    const ausgabe = eintrag[daten.prompt_id]?.outputs;
    if (!ausgabe) continue;
    for (const knoten of Object.values(ausgabe)) {
      const bild = knoten.images?.[0];
      if (!bild) continue;
      const params = new URLSearchParams({ filename: bild.filename, subfolder: bild.subfolder ?? '', type: bild.type ?? 'output' });
      const res = await fetchFn(`${url}/view?${params.toString()}`, { headers: h });
      if (!res.ok) throw new Error('Erzeugtes Bild konnte nicht geladen werden.');
      return await res.blob();
    }
  }
  throw new Error('Die Farbe ist noch nicht trocken – bitte später erneut versuchen.');
}
