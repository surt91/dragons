import { describe, expect, it } from 'vitest';
import { DEKO_RAEUME, baueAus, neuesSpiel } from '@drachen/kern';
import {
  QWEN_MODELLE, baueQwenWorkflow, baueUmdekorierPrompt, berechneZielgroesse, pruefeQwenFaehigkeit,
} from '../src/lib/comfyui.ts';
import { DEKO_PRUEFUNG, pruefeEntwurfPixel } from '../src/lib/deko-pruefung.ts';
import { DEKO_RAUM_META, STIL_VORSCHLAEGE, dekoZieleFuerRaum, erzeugeDekoEntwuerfe, stilNachHauptdrache } from '../src/lib/umdekorieren.ts';

function schachbrettRgba(w: number, h: number, farbeA: [number, number, number], farbeB: [number, number, number]): Uint8ClampedArray {
  const buf = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const c = (Math.floor(x / 6) + Math.floor(y / 6)) % 2 === 0 ? farbeA : farbeB;
      buf[i] = c[0];
      buf[i + 1] = c[1];
      buf[i + 2] = c[2];
      buf[i + 3] = 255;
    }
  }
  return buf;
}

describe('Atelier: ComfyUI-Workflow, Prüfung & Umdekorieren (ADR 0010)', () => {
  it('baut Qwen-Image-2.1-Workflows für Text-zu-Bild und Bearbeitung mit Referenzbild', () => {
    const t2i = baueQwenWorkflow({ prompt: 'Drache', breite: 768, hoehe: 896, seed: 42, turbo: true });
    expect(t2i.unet?.inputs.unet_name).toBe(QWEN_MODELLE.turbo);
    expect(t2i.sampler?.class_type).toBe('SamplerCustomAdvanced');
    expect(t2i.ref1).toBeUndefined();

    const edit = baueQwenWorkflow({
      prompt: baueUmdekorierPrompt('stud office', 'Kupfer und buntes Glas'),
      breite: 1536, hoehe: 864, seed: 7, turbo: false, referenzen: ['vorlage.webp'],
    });
    expect(edit.unet?.inputs.unet_name).toBe(QWEN_MODELLE.basis);
    expect(edit.sampler?.class_type).toBe('KSampler');
    expect(edit.ref1?.inputs.image).toBe('vorlage.webp');
    expect(edit.text?.inputs['images.image_1']).toEqual(['ref1', 0]);
    expect(edit.text?.inputs.vae).toEqual(['vae', 0]);
  });

  it('rundet Zielgrößen sauber auf Vielfache von 16 unter Beibehaltung des Seitenverhältnisses', () => {
    const g1 = berechneZielgroesse(2844, 900, 1536);
    expect(g1.breite % 16).toBe(0);
    expect(g1.hoehe % 16).toBe(0);
    expect(g1.breite).toBe(1536);
    expect(g1.hoehe).toBeCloseTo(480, -1);

    const g2 = berechneZielgroesse(1000, 900, 1536);
    expect(g2.breite % 16).toBe(0);
    expect(g2.hoehe % 16).toBe(0);
    expect(g2.breite).toBeLessThanOrEqual(1008);
  });

  it('erkennt Nieten (zu ähnlich), strukturlose Entwürfe und gültige Umfärbungen', () => {
    const w = 32;
    const h = 24;
    const orig = schachbrettRgba(w, h, [210, 195, 170], [90, 75, 60]);

    // Fast identisch → Niete
    const identisch = pruefeEntwurfPixel(orig, new Uint8ClampedArray(orig), w, h);
    expect(identisch.ok).toBe(false);
    expect(identisch.grund).toBe('zuAehnlich');

    // Gleiche Kantenstruktur, aber deutlich neue Farben (z. B. Kupfer & Tiefgrün) → ok!
    const umgefaerbt = schachbrettRgba(w, h, [120, 230, 170], [30, 110, 40]);
    const gut = pruefeEntwurfPixel(orig, umgefaerbt, w, h);
    expect(gut.ok).toBe(true);
    expect(gut.grund).toBeNull();
    expect(gut.aenderung).toBeGreaterThan(0.05);
    expect(gut.strukturKorrelation).toBeGreaterThan(DEKO_PRUEFUNG.minStruktur);

    // Völlig zerstörte Struktur (glatte Farbfläche ohne Kanten) → strukturVerloren
    const flach = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h * 4; i += 4) {
      flach[i] = 40; flach[i + 1] = 120; flach[i + 2] = 200; flach[i + 3] = 255;
    }
    const kaputt = pruefeEntwurfPixel(orig, flach, w, h);
    expect(kaputt.ok).toBe(false);
    expect(kaputt.grund).toBe('strukturVerloren');

    // Hell und dunkel vertauscht (etwa zugewachsene dunkle Boxöffnungen, Wände dunkel) → strukturVerloren, auch wenn
    // die Kanten an denselben Stellen liegen
    const vertauscht = pruefeEntwurfPixel(orig, schachbrettRgba(w, h, [90, 75, 60], [210, 195, 170]), w, h);
    expect(vertauscht.ok).toBe(false);
    expect(vertauscht.grund).toBe('strukturVerloren');
  });

  it('liefert für alle sieben Haupträume die passenden Bild-Ziele und Stil-Vorschläge', () => {
    let stand = neuesSpiel(7);
    stand = { ...stand, gestuet: { ...stand.gestuet, geld: 10000 } };
    // Ungebautes Labor liefert keine Ziele; nach Bau schon
    expect(dekoZieleFuerRaum(stand, 'labor')).toEqual([]);
    stand = baueAus(stand, 'labor');
    for (const r of DEKO_RAEUME) {
      expect(DEKO_RAUM_META[r].name.length).toBeGreaterThan(2);
      const ziele = dekoZieleFuerRaum(stand, r);
      expect(ziele.length).toBeGreaterThan(0);
    }
    expect(STIL_VORSCHLAEGE.length).toBeGreaterThanOrEqual(5);
    expect(stilNachHauptdrache(stand)).not.toBeNull();
  });

  it('prüft Server-Fähigkeit und wiederholt verworfene Entwürfe bis zur Zielanzahl', async () => {
    const konfig = { adresse: 'http://bildserver.local:8188' };
    let promptZaehler = 0;
    let groesse: unknown = null;

    const mockFetch: typeof fetch = async (input, init) => {
      const url = String(input);
      if (url.includes('/object_info/TextEncodeQwenImage21')) {
        return new Response(JSON.stringify({ TextEncodeQwenImage21: {} }), { status: 200 });
      }
      if (url.includes('/upload/image')) {
        return new Response(JSON.stringify({ name: 'hochgeladen.webp' }), { status: 200 });
      }
      if (url.endsWith('/prompt')) {
        groesse = (JSON.parse(String(init?.body)) as { prompt: { latent: { inputs: unknown } } }).prompt.latent.inputs;
        promptZaehler++;
        return new Response(JSON.stringify({ prompt_id: `p-${promptZaehler}` }), { status: 200 });
      }
      if (url.includes('/history/')) {
        const id = url.split('/').at(-1)!;
        return new Response(JSON.stringify({ [id]: { outputs: { speichern: { images: [{ filename: `${id}.png` }] } } } }), { status: 200 });
      }
      return new Response(new Blob(['bilddaten'], { type: 'image/webp' }), { status: 200 });
    };

    const qwen = await pruefeQwenFaehigkeit(konfig, mockFetch);
    expect(qwen.ok).toBe(true);

    const stand = neuesSpiel(8);
    const ziel = dekoZieleFuerRaum(stand, 'kontor')[0]!;
    let pruefLauf = 0;
    const ergebnis = await erzeugeDekoEntwuerfe(konfig, ziel, 'Kupfer und buntes Glas', {
      anzahl: 2,
      packeFn: async (b) => b,
      basisSeed: 100,
      fetchFn: mockFetch,
      // 1. Lauf = Niete, 2. und 3. Lauf = gültig
      pruefeFn: async () => {
        pruefLauf++;
        if (pruefLauf === 1) return { ok: false, grund: 'zuAehnlich', aenderung: 0.005, strukturKorrelation: 0.99 };
        return { ok: true, grund: null, aenderung: 0.14, strukturKorrelation: 0.78 };
      },
    });
    expect(ergebnis.entwuerfe).toHaveLength(2);
    expect(ergebnis.verworfen).toBe(1);
    expect(promptZaehler).toBe(3);
    // Gemalt wird in der vollen Größe des Raumbilds (2844 × 900), auf Vielfache von 16 gerundet
    expect(groesse).toMatchObject({ width: 2848, height: 896 });
  });
});
